// ...existing code...
import { Request, Response } from "express";
import { readFile, writeFile } from "fs/promises";
import path from "path";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { v4 as uuidv4 } from "uuid";
import crypto from "crypto";


const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, "..", "..", "data");
const JWT_SECRET = process.env.JWT_SECRET || "dev_jwt_secret";

async function readJSON(file: string) {
  try {
    const p = path.join(DATA_DIR, file);
    const raw = await readFile(p, "utf8");
    return JSON.parse(raw || "null");
  } catch {
    return null;
  }
}
async function writeJSON(file: string, data: any) {
  const p = path.join(DATA_DIR, file);
  await writeFile(p, JSON.stringify(data, null, 2), "utf8");
}

function sanitizeUser(u: any) {
  const { password, ...rest } = u;
  return rest;
}

export async function register(req: Request, res: Response) {
  try {
    const { name, email, password } = req.body;
    if (!email || !password || password.length < 6) {
      return res.status(400).json({ error: "Email and password (min 6 chars) required" });
    }

    const users = (await readJSON("users.json")) || [];
    if (users.find((u: any) => u.email === email)) {
      return res.status(409).json({ error: "Email already registered" });
    }

    const hashed = await bcrypt.hash(password, 10);
    const newUser = {
      id: uuidv4(),
      name: name || "",
      email,
      password: hashed,
      role: "user",
      createdAt: new Date().toISOString()
    };

    users.push(newUser);
    await writeJSON("users.json", users);

    const token = jwt.sign({ id: newUser.id, role: newUser.role }, JWT_SECRET, { expiresIn: "7d" });
    return res.json({ user: sanitizeUser(newUser), token });
  } catch (err) {
    return res.status(500).json({ error: "Registration failed" });
  }
}

export async function login(req: Request, res: Response) {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: "Email and password required" });

    const users = (await readJSON("users.json")) || [];
    const user = users.find((u: any) => u.email === email);
    if (!user) return res.status(401).json({ error: "Invalid credentials" });

    const ok = await bcrypt.compare(password, user.password);
    if (!ok) return res.status(401).json({ error: "Invalid credentials" });

    const token = jwt.sign({ id: user.id, role: user.role }, JWT_SECRET, { expiresIn: "7d" });
    return res.json({ user: sanitizeUser(user), token });
  } catch (err) {
    return res.status(500).json({ error: "Login failed" });
  }
}

// OTP helpers and endpoints
export async function sendOtp(req: Request, res: Response) {
  try {
    const { mobile } = req.body;
    if (!mobile || !/^\d{10}$/.test(String(mobile))) return res.status(400).json({ error: "Invalid mobile number" });

    const code = Math.floor(100000 + Math.random() * 900000).toString();
    const codeHash = crypto.createHash("sha256").update(code).digest("hex");
    const otps = (await readJSON("otps.json")) || [];

    const record = {
      mobile: String(mobile),
      codeHash,
      expiresAt: Date.now() + 5 * 60 * 1000, // 5 minutes
      attempts: 0,
    };

    const idx = (otps as any[]).findIndex((o) => o.mobile === String(mobile));
    if (idx === -1) (otps as any[]).push(record);
    else (otps as any[])[idx] = record;

    await writeJSON("otps.json", otps);

    // In production you would send via SMS provider (Twilio etc.). For dev, log the OTP.
    // eslint-disable-next-line no-console
    console.log(`OTP for ${mobile}: ${code}`);

    const dev = process.env.NODE_ENV !== "production";
    return res.json({ ok: true, ...(dev ? { otp: code } : {}) });
  } catch (err) {
    return res.status(500).json({ error: "Failed to send OTP" });
  }
}

export async function verifyOtp(req: Request, res: Response) {
  try {
    const { mobile, code } = req.body;
    if (!mobile || !/^\d{10}$/.test(String(mobile)) || !code) return res.status(400).json({ error: "Invalid parameters" });

    const otps = (await readJSON("otps.json")) || [];
    const idx = (otps as any[]).findIndex((o) => o.mobile === String(mobile));
    if (idx === -1) return res.status(400).json({ error: "No OTP requested for this number" });

    const rec = (otps as any[])[idx];
    if (Date.now() > rec.expiresAt) {
      // remove expired
      const remaining = (otps as any[]).filter((_, i) => i !== idx);
      await writeJSON("otps.json", remaining);
      return res.status(400).json({ error: "OTP expired" });
    }

    if (rec.attempts >= 5) return res.status(429).json({ error: "Too many attempts" });

    const codeHash = crypto.createHash("sha256").update(String(code)).digest("hex");
    if (codeHash !== rec.codeHash) {
      (otps as any[])[idx].attempts = (rec.attempts || 0) + 1;
      await writeJSON("otps.json", otps);
      return res.status(400).json({ error: "Invalid OTP" });
    }

    // success — remove OTP record and return ok
    const remaining = (otps as any[]).filter((_, i) => i !== idx);
    await writeJSON("otps.json", remaining);

    return res.json({ ok: true });
  } catch (err) {
    return res.status(500).json({ error: "OTP verification failed" });
  }
}

// ...existing code...