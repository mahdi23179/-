const express = require("express");
const multer = require("multer");
const path = require("path");
const sqlite3 = require("sqlite3").verbose();
const { open } = require("sqlite");

const app = express();
const PORT = process.env.PORT || 3000;

// اتصال دیتابیس
let db;
(async () => {
  db = await open({
    filename: "./backend/eitory.sqlite",
    driver: sqlite3.Database
  });

  await db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE
    );

    CREATE TABLE IF NOT EXISTS stories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      file_path TEXT,
      type TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(user_id) REFERENCES users(id)
    );
  `);
})();

app.use(express.static(path.join(__dirname, "../frontend")));
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, "backend/uploads/"),
  filename: (req, file, cb) =>
    cb(null, Date.now() + path.extname(file.originalname))
});
const upload = multer({ storage });

app.get("/api/register/:username", async (req, res) => {
  try {
    const username = req.params.username;
    let user = await db.get("SELECT * FROM users WHERE username = ?", username);
    if (!user) {
      await db.run("INSERT INTO users (username) VALUES (?)", username);
      user = await db.get("SELECT * FROM users WHERE username = ?", username);
    }
    res.json({ success: true, user });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/story/:username", upload.single("story"), async (req, res) => {
  try {
    const { username } = req.params;
    const user = await db.get("SELECT * FROM users WHERE username = ?", username);
    if (!user) return res.status(404).json({ error: "User not found" });

    const type = req.file.mimetype.startsWith("video") ? "video" : "image";
    await db.run(
      "INSERT INTO stories (user_id, file_path, type) VALUES (?, ?, ?)",
      [user.id, "/uploads/" + req.file.filename, type]
    );
    res.json({ success: true, file: "/uploads/" + req.file.filename });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get("/api/stories/:username", async (req, res) => {
  try {
    const { username } = req.params;
    const user = await db.get("SELECT * FROM users WHERE username = ?", username);
    if (!user) return res.status(404).json({ error: "User not found" });

    const stories = await db.all(
      "SELECT * FROM stories WHERE user_id = ? AND created_at >= datetime('now', '-1 day') ORDER BY created_at DESC",
      [user.id]
    );
    res.json({ success: true, stories });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () => console.log(`Server running on port ${PORT}`));