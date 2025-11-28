import { Router } from "express";
import jwt from "jsonwebtoken";
import path from "path";
import { readFile } from "fs/promises";

const router = Router();
const JWT_SECRET = process.env.JWT_SECRET || "dev_jwt_secret";
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, "..", "..", "data");

async function readJSON(file: string) {
  try {
    const p = path.join(DATA_DIR, file);
    const raw = await readFile(p, "utf8");
    return JSON.parse(raw || "null");
  } catch {
    return null;
  }
}

async function findAdminByEmail(email: string) {
  if (!email) return null;
  const emailLower = String(email).toLowerCase();
  if (process.env.USE_DB === "mongo" && process.env.MONGO_URI) {
    try {
      const { MongoClient } = await import("mongodb");
      const client = new MongoClient(process.env.MONGO_URI);
      await client.connect();
      const db = client.db(process.env.MONGO_DB || "myproperty");
      const col = db.collection("admins");
      const a = await col.findOne({ email: emailLower }) || await col.findOne({ email: { $regex: `^${emailLower}$`, $options: 'i' } });
      await client.close();
      return a;
    } catch (err) {
      console.error('findAdminByEmail mongo error', err);
      // fallback
    }
  }
  const admins = (await readJSON("admins.json")) || [];
  return (admins as any[]).find((x) => String(x.email || "").toLowerCase() === emailLower || String(x.id) === email || String(x._id) === email);
}

router.post("/admin/login", async (req, res) => {
  // accept credentials from JSON body or query/form for easier testing
  const body = req.body || {};
  const email = body.email || req.query.email;
  const password = body.password || req.query.password;

  console.log('admin/login called', { emailProvided: !!email, passwordProvided: !!password });

  if (!email || !password) return res.status(400).json({ error: "Email and password required" });
  const admin = await findAdminByEmail(email);
  if (!admin) {
    console.log('admin not found for email', email);
    return res.status(401).json({ error: "Invalid credentials" });
  }
  // NOTE: this uses a plain password_hash for dev convenience. Replace with bcrypt in production.
  const stored = String(admin.password || admin.password_hash || "");
  if (stored !== String(password)) {
    console.log('password mismatch', { provided: String(password), stored: stored });
    return res.status(401).json({ error: "Invalid credentials" });
  }
  const token = jwt.sign({ id: admin.id || admin._id, role: "admin" }, JWT_SECRET, { expiresIn: "7d" });
  return res.json({ token });
});

// Debug-friendly GET endpoint for quick testing in browser
router.get("/admin/login", async (req, res) => {
  const email = req.query.email;
  const password = req.query.password;
  console.log('admin/login GET called', { emailProvided: !!email, passwordProvided: !!password });
  if (!email || !password) return res.status(400).json({ error: 'email and password query params required for GET' });
  const admin = await findAdminByEmail(String(email));
  console.log('found admin?', !!admin, admin ? { id: admin.id || admin._id, email: admin.email } : null);
  if (!admin) return res.status(401).json({ error: 'Invalid credentials' });
  const stored = String(admin.password || admin.password_hash || "");
  if (stored !== String(password)) {
    console.log('password mismatch GET', { provided: String(password), stored: stored });
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  const token = jwt.sign({ id: admin.id || admin._id, role: 'admin' }, JWT_SECRET, { expiresIn: '7d' });
  return res.json({ token });
});

export default router;
