
require("dotenv").config();

const express = require("express");
const path = require("path");

const app = express();
const PORT = 3000;

app.use(express.static(__dirname));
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

// Menyimpan token agar tidak login berulang kali
let magmaToken = null;
let magmaTokenRequest = null;

async function getMagmaToken() {
  if (magmaToken) {
    return magmaToken;
  }

  if (magmaTokenRequest) {
    return magmaTokenRequest;
  }

  magmaTokenRequest = (async () => {
    const appId = process.env.APP_ID;
    const secretKey = process.env.SECRET_KEY;

    if (!appId || !secretKey) {
      throw new Error("APP_ID atau SECRET_KEY belum diatur di .env");
    }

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
      throw new Error("Token MAGMA tidak ditemukan dalam respons");
    }

    magmaToken = result.token;
    return magmaToken;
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
      "https://vsi.esdm.go.id/data/api/v2/volcano/list",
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

app.listen(PORT, () => {
  console.log(`SIGAP GEO berjalan di http://localhost:${PORT}`);
});
