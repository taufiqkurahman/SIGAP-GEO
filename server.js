
require("dotenv").config();

const express = require("express");
const path = require("path");
const { Redis } = require("@upstash/redis");
const multer = require("multer");
const fs = require("fs");

const redis = new Redis({
  url: process.env.KV_REST_API_URL,
  token: process.env.KV_REST_API_TOKEN
});
console.log("Redis tersedia:", Boolean(process.env.KV_REST_API_URL));
console.log("Redis token tersedia:", Boolean(process.env.KV_REST_API_TOKEN));
const app = express();

// Folder penyimpanan foto laporan
const uploadDir = path.join(__dirname, "public", "uploads");

if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}

app.use(express.json({ limit: "10mb" }));

const PORT = process.env.PORT || 3000;

const storageFoto = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, uploadDir);
    },
    filename: function (req, file, cb) {
        const ekstensi = path.extname(file.originalname).toLowerCase();
        const namaFile = "laporan-" + Date.now() + ekstensi;
        cb(null, namaFile);
    }
});

const uploadFoto = multer({
    storage: storageFoto,
    limits: {
        fileSize: 5 * 1024 * 1024
    },
    fileFilter: function (req, file, cb) {
        if (!file.mimetype.startsWith("image/")) {
            return cb(new Error("File harus berupa gambar"));
        }
        cb(null, true);
    }
});


app.use(express.static(path.join(__dirname, "public")));

app.get("/geo-game-illustration.png", (req, res) => {
    res.sendFile(path.join(__dirname, "public", "geo-game-illustration.png"));
});

app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "index.html"));
});
app.get("/style.css", (req, res) => {
    res.sendFile(path.join(__dirname, "public", "style.css"));
});
app.get("/api/cek-ip-server", async (req, res) => {
  try {
    const response = await fetch("https://api.ipify.org?format=json");
    const data = await response.json();
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: "Gagal memeriksa IP server" });
  }
});


// Menyimpan token MAGMA secara permanen di Redis
const MAGMA_TOKEN_KEY = "sigapgeo:magma:token";
const MAGMA_LOGIN_LOCK_KEY = "sigapgeo:magma:login-lock";

let magmaTokenRequest = null;

async function getMagmaToken() {
  // 1. Periksa token yang tersimpan di Redis
  const tokenTersimpan = await redis.get(MAGMA_TOKEN_KEY);

  if (tokenTersimpan) {
    return tokenTersimpan;
  }

  // 2. Cegah beberapa permintaan login bersamaan
  if (magmaTokenRequest) {
    return magmaTokenRequest;
  }

  magmaTokenRequest = (async () => {
    const appId = process.env.APP_ID;
    const secretKey = process.env.SECRET_KEY;

    if (!appId || !secretKey) {
      throw new Error("APP_ID atau SECRET_KEY belum diatur");
    }

    // 3. Ambil izin login hanya sekali dalam satu jam
    const izinLogin = await redis.set(
      MAGMA_LOGIN_LOCK_KEY,
      "1",
      { nx: true, ex: 3600 }
    );

    if (izinLogin !== "OK") {
      const tokenBaru = await redis.get(MAGMA_TOKEN_KEY);

      if (tokenBaru) {
        return tokenBaru;
      }

      throw new Error(
        "Login MAGMA dibatasi satu kali per jam. Gunakan token tersimpan atau tunggu batas waktu."
      );
    }

    // 4. Login ke MAGMA
    const loginUrl = new URL(
      "https://vsi.esdm.go.id/data/api/login/stakeholder"
    );

    loginUrl.searchParams.set("app_id", appId);
    loginUrl.searchParams.set("secret_key", secretKey);

    const response = await fetch(loginUrl, {
      method: "POST"
    });

    if (!response.ok) {
      throw new Error("Login MAGMA gagal: HTTP " + response.status);
    }

    const result = await response.json();

    if (!result.token) {
      throw new Error("Token MAGMA tidak ditemukan");
    }

    // 5. Simpan token di Redis tanpa TTL
    await redis.set(MAGMA_TOKEN_KEY, result.token);

    return result.token;
  })();

  try {
    return await magmaTokenRequest;
  } finally {
    magmaTokenRequest = null;
  }
}


// API daftar gunung api
app.get("/api/gunung-api", async (req, res) => {
  try {
    const token = await getMagmaToken();

    const response = await fetch(
     "https://vsi.esdm.go.id/data/api/v2/volcano/var",
      {
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    );

    if (!response.ok) {
      throw new Error("Gagal mengambil data gunung api: HTTP " + response.status);
    }

    const data = await response.json();

    res.json({
      sumber: "MAGMA Indonesia - PVMBG",
      waktu_pengambilan: new Date().toISOString(),
      data: data
    });

  } catch (error) {
    console.error("Kesalahan MAGMA:", error.message);

    res.status(500).json({
      message: "Data gunung api belum dapat diambil",
      detail: error.message
    });
  }
});
// Mengambil data gempa bumi terkini dari MAGMA
app.get("/api/gempa-terkini", async (req, res) => {
  try {
    const token = await getMagmaToken();

    const response = await fetch(
      "https://vsi.esdm.go.id/data/api/v2/earthquake-tsunami/latest",
      {
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    );

    if (!response.ok) {
      throw new Error("Gagal mengambil data gempa: HTTP " + response.status);
    }

    const hasil = await response.json();

    res.json({
      sumber: "MAGMA Indonesia - PVMBG",
      waktu_pengambilan: new Date().toISOString(),
      data: hasil.data
    });

  } catch (error) {
    console.error("Kesalahan data gempa:", error.message);

    res.status(500).json({
      message: "Data gempa belum dapat diambil",
      detail: error.message
    });
  }
});

// Mengambil data gerakan tanah terbaru dari MAGMA
app.get("/api/gerakan-tanah", async (req, res) => {
  try {
    const token = await getMagmaToken();

    const response = await fetch(
      "https://vsi.esdm.go.id/data/api/v2/ground-movement/latest",
      {
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    );

    if (!response.ok) {
      throw new Error(
        "Gagal mengambil data gerakan tanah: HTTP " + response.status
      );
    }

    const hasil = await response.json();

    res.json({
      sumber: "MAGMA Indonesia - PVMBG",
      waktu_pengambilan: new Date().toISOString(),
      data: hasil.data
    });

  } catch (error) {
    console.error("Kesalahan data gerakan tanah:", error.message);

    res.status(500).json({
      message: "Data gerakan tanah belum dapat diambil",
      detail: error.message
    });
  }
});


// Mengambil daftar gempa dari BMKG
app.get("/api/gempa-bmkg", async (req, res) => {
  try {
    const [responseM5, responseDirasakan] = await Promise.all([
      fetch("https://data.bmkg.go.id/DataMKG/TEWS/gempaterkini.json"),
      fetch("https://data.bmkg.go.id/DataMKG/TEWS/gempadirasakan.json")
    ]);

    if (!responseM5.ok || !responseDirasakan.ok) {
      throw new Error("Gagal mengambil data BMKG");
    }

    const hasilM5 = await responseM5.json();
    const hasilDirasakan = await responseDirasakan.json();

    const daftarM5 = hasilM5.Infogempa?.gempa || [];
    const daftarDirasakan = hasilDirasakan.Infogempa?.gempa || [];

    const ubahFormat = (daftar, kategori) => {
      return daftar.map((item) => {
        const koordinat = (item.Coordinates || "").split(",");

        return {
          tanggal: item.Tanggal,
          jam: item.Jam,
          magnitude: Number(item.Magnitude),
          kedalaman: item.Kedalaman,
          latitude: Number(koordinat[0]),
          longitude: Number(koordinat[1]),
          wilayah: item.Wilayah,
          potensi: item.Potensi,
          dirasakan: item.Dirasakan,
          kategori: kategori,
          sumber: "BMKG"
        };
      }).filter(item =>
        Number.isFinite(item.latitude) &&
        Number.isFinite(item.longitude)
      );
    };

    const gempa = [
      ...ubahFormat(daftarM5, "Magnitudo 5,0 ke atas"),
      ...ubahFormat(daftarDirasakan, "Dirasakan masyarakat")
    ];

    res.json({
      sumber: "BMKG - Badan Meteorologi, Klimatologi, dan Geofisika",
      jumlah: gempa.length,
      data: gempa
    });

  } catch (error) {
    console.error("Kesalahan data BMKG:", error.message);

    res.status(500).json({
      message: "Data gempa BMKG belum dapat diambil",
      detail: error.message
    });
  }
});

// ===================================
// GEO REPORT CENTER
// ===================================

const GEO_REPORT_KEY = "sigapgeo:community-reports";

// Mengambil seluruh laporan masyarakat
app.get("/api/geo-report", async (req, res) => {
    try {
        const laporan = await redis.get(GEO_REPORT_KEY) || [];

        res.json({
            success: true,
            total: laporan.length,
            data: laporan
        });
    } catch (error) {
        console.error("Geo Report GET error:", error);

        res.status(500).json({
            success: false,
            message: "Gagal mengambil laporan"
        });
    }
});


// Menyimpan laporan masyarakat
app.post(
    "/api/geo-report",
    uploadFoto.single("foto"),
    async (req, res) => {
        try {
            const {
                nama,
                jenis,
                lokasi,
                waktu,
                deskripsi
            } = req.body || {};

            if (
                typeof nama !== "string" || !nama.trim() ||
                typeof jenis !== "string" || !jenis.trim() ||
                typeof lokasi !== "string" || !lokasi.trim() ||
                typeof waktu !== "string" || !waktu.trim() ||
                typeof deskripsi !== "string" || !deskripsi.trim()
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Semua kolom wajib diisi"
                });
            }

            if (
                nama.length > 60 ||
                lokasi.length > 180 ||
                deskripsi.length > 1500
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Ada isian yang melebihi batas karakter"
                });
            }

            const laporanLama =
                await redis.get(GEO_REPORT_KEY) || [];

            const laporanBaru = {
                id: Date.now().toString(),
                nama: nama.trim(),
                jenis: jenis.trim(),
                lokasi: lokasi.trim(),
                waktu,
                deskripsi: deskripsi.trim(),
                foto: req.file ? "/uploads/" + req.file.filename : null,
                status: "Menunggu Verifikasi",
                dibuat: new Date().toISOString()
            };

            laporanLama.unshift(laporanBaru);

            await redis.set(GEO_REPORT_KEY, laporanLama);

            res.status(201).json({
                success: true,
                message: "Laporan berhasil dikirim",
                data: laporanBaru
            });

        } catch (error) {
            console.error("Geo Report POST error:", error);

            res.status(500).json({
                success: false,
                message: "Gagal menyimpan laporan"
            });
        }
    }
);


// ===================================
// LEADERBOARD SIGAP-GEO TOP 10
// ===================================

// Tanggal berdasarkan zona waktu Indonesia
function tanggalLeaderboard() {
    const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Jakarta",
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    }).formatToParts(new Date());

    const p = Object.fromEntries(
        parts.map(item => [item.type, item.value])
    );

    return `${p.year}-${p.month}-${p.day}`;
}

// API menyimpan skor pemain
app.post("/api/leaderboard", async (req, res) => {
    try {
        const { nama, skor } = req.body;

        if (
            typeof nama !== "string" ||
            !nama.trim() ||
            nama.trim().length > 25 ||
            !Number.isInteger(skor) ||
            skor < 0 ||
            skor > 100
        ) {
            return res.status(400).json({
                message: "Nama atau skor tidak valid"
            });
        }

        const tanggal = tanggalLeaderboard();
        const key = `sigapgeo:leaderboard:${tanggal}`;
        const namaPemain = nama.trim();

        // Pertahankan skor terbaik pemain pada hari tersebut
        const skorLama = await redis.zscore(key, namaPemain);

        if (skorLama === null || skor > Number(skorLama)) {
            await redis.zadd(key, {
                score: skor,
                member: namaPemain
            });
        }

        res.json({
            success: true,
            message: "Skor berhasil disimpan",
            tanggal
        });

    } catch (error) {
        console.error("Leaderboard error:", error);

        res.status(500).json({
            message: "Gagal menyimpan skor"
        });
    }
});

// API mengambil 10 pemain terbaik
app.get("/api/leaderboard", async (req, res) => {
    console.log("ROUTE LEADERBOARD DIPANGGIL");
    try {
        const tanggal = tanggalLeaderboard();
        const key = `sigapgeo:leaderboard:${tanggal}`;

        const hasil = await redis.zrange(
            key,
            0,
            9,
            {
                rev: true,
                withScores: true
            }
        );
        console.log("HASIL REDIS:", hasil);

        const pemain = [];

for (let i = 0; i < hasil.length; i += 2) {
    pemain.push({
        peringkat: pemain.length + 1,
        nama: hasil[i],
        skor: Number(hasil[i + 1])
    });
}
console.log("DATA PEMAIN SETELAH DIPETAKAN:", pemain);
        res.json({
            tanggal,
            total: pemain.length,
            data: pemain
        });

    } catch (error) {
        console.error("Leaderboard error:", error);

        res.status(500).json({
            message: "Gagal mengambil leaderboard"
        });
    }
});

console.log(
  "RUTE TERDAFTAR:",
  (app._router?.stack || app.router?.stack || [])
    .filter(layer => layer.route)
    .map(layer =>
      Object.keys(layer.route.methods).join(",").toUpperCase()
      + " " + layer.route.path
    )
);


const server = app.listen(PORT);

server.on("listening", () => {
    console.log("SERVER AKTIF:", server.address());
});

server.on("error", (error) => {
    console.error("SERVER ERROR:", error);
});