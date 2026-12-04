const express = require("express");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, "ranking.json");

app.use(express.json());
app.use(express.static(__dirname));

function readRanking() {
  try {
    if (!fs.existsSync(DATA_FILE)) {
      fs.writeFileSync(DATA_FILE, "[]", "utf8");
      return [];
    }
    const raw = fs.readFileSync(DATA_FILE, "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.error("Error leyendo ranking.json:", err);
    return [];
  }
}

function writeRanking(list) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(list, null, 2), "utf8");
}

function sortRanking(entries) {
  return [...entries].sort((a, b) => {
    if ((b.score || 0) !== (a.score || 0)) return (b.score || 0) - (a.score || 0);
    if ((b.accuracy || 0) !== (a.accuracy || 0)) return (b.accuracy || 0) - (a.accuracy || 0);
    return (a.durationSeconds || 9999) - (b.durationSeconds || 9999);
  });
}

// Obtener ranking en vivo (celulares y computadoras)
app.get("/api/ranking", (req, res) => {
  const list = sortRanking(readRanking()).slice(0, 50);
  res.json({ ok: true, scores: list });
});

// Guardar nuevo puntaje en la API local
app.post("/api/ranking", (req, res) => {
  const { name, score, correct, total, accuracy, maxStreak, durationSeconds } = req.body || {};

  if (!name || typeof name !== "string" || !name.trim()) {
    return res.status(400).json({ ok: false, error: "Nombre requerido" });
  }

  const entry = {
    id: `entry_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    name: name.trim().slice(0, 40),
    score: Number(score) || 0,
    correct: Number(correct) || 0,
    total: Number(total) || 16,
    accuracy: Number(accuracy) || 0,
    maxStreak: Number(maxStreak) || 0,
    durationSeconds: Number(durationSeconds) || 1,
    createdAt: Date.now()
  };

  const currentList = readRanking();
  currentList.push(entry);
  const sorted = sortRanking(currentList).slice(0, 100);
  writeRanking(sorted);

  res.status(201).json({ ok: true, entry, scores: sorted.slice(0, 50) });
});

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

app.listen(PORT, () => {
  console.log(`Servidor y API local activos en http://localhost:${PORT}`);
});