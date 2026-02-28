import fs from "fs";
import path from "path";
import express from "express";
import cors from "cors";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

const __dirname = path.resolve();
const app = express();

const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || "dev-secret-change-me";

const DB_PATH = path.join(__dirname, "db.json");

function readDB() {
  try { return JSON.parse(fs.readFileSync(DB_PATH, "utf-8")); }
  catch { return { users: [] }; }
}
function writeDB(db) {
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), "utf-8");
}

function makeToken(userId) {
  return jwt.sign({ uid: userId }, JWT_SECRET, { expiresIn: "30d" });
}

function auth(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: "missing_token" });
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    req.userId = payload.uid;
    next();
  } catch (e) {
    return res.status(401).json({ error: "invalid_token" });
  }
}

app.use(cors());
app.use(express.json({ limit: "2mb" }));
app.use(express.static(path.join(__dirname, "public")));

// -------- Auth API --------
app.post("/api/register", (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) return res.status(400).json({ error: "missing_fields" });
  if (String(password).length < 6) return res.status(400).json({ error: "password_too_short" });

  const db = readDB();
  const uname = String(username).trim().toLowerCase();
  if (db.users.some(u => u.username === uname)) return res.status(409).json({ error: "user_exists" });

  const id = "u_" + Math.random().toString(36).slice(2, 10);
  const pwHash = bcrypt.hashSync(String(password), 10);

  const user = {
    id,
    username: uname,
    pwHash,
    createdAt: Date.now(),
    // game state (single-player)
    state: {
      // World
      pos: { x: 0.50, y: 0.58 },
      discovered: [{ x: 0.50, y: 0.58, r: 0.14 }],
      visited: [],
      notebook: "",
      inventory: [null,null,null,null,null,null,null,null,null],
      money: 0,

      // Character (filled during P01)
      race: null,
      faction: null,
      name: null,

      // Campaign
      campaign: { p01: { node: "n0", completed: false } },

      // Combat settings (scripted combats)
      combatSettings: { turnSeconds: 3.0, bpm: null, beatsPerTurn: 1 },

      traveling: null
    }
  };
  db.users.push(user);
  writeDB(db);

  const token = makeToken(id);
  res.json({ token });
});

app.post("/api/login", (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) return res.status(400).json({ error: "missing_fields" });

  const db = readDB();
  const uname = String(username).trim().toLowerCase();
  const user = db.users.find(u => u.username === uname);
  if (!user) return res.status(401).json({ error: "bad_login" });
  if (!bcrypt.compareSync(String(password), user.pwHash)) return res.status(401).json({ error: "bad_login" });

  const token = makeToken(user.id);
  res.json({ token });
});

app.get("/api/me", auth, (req, res) => {
  const db = readDB();
  const user = db.users.find(u => u.id === req.userId);
  if (!user) return res.status(401).json({ error: "bad_user" });
  res.json({ username: user.username, id: user.id });
});

// -------- Game State API --------
app.get("/api/state", auth, (req, res) => {
  const db = readDB();
  const user = db.users.find(u => u.id === req.userId);
  if (!user) return res.status(404).json({ error: "not_found" });
  res.json(user.state);
});

app.post("/api/state", auth, (req, res) => {
  const patch = req.body || {};
  const db = readDB();
  const user = db.users.find(u => u.id === req.userId);
  if (!user) return res.status(404).json({ error: "not_found" });

  user.state = { ...user.state, ...patch };
  writeDB(db);
  res.json({ ok: true });
});

// Serve default
app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.listen(PORT, () => {
  console.log(`Soara web running on http://localhost:${PORT}`);
});