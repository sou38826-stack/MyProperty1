import { Request, Response } from "express";
import { readFile, writeFile } from "fs/promises";
import path from "path";
import fs from "fs";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";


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
async function writeJSON(file: string, data: any) {
  const p = path.join(DATA_DIR, file);
  await writeFile(p, JSON.stringify(data, null, 2), "utf8");
}

export async function getPendingProperties(req: Request, res: Response) {
  const props = (await readJSON("properties.json")) || [];
  return res.json((props as any[]).filter(p => p.status === "pending"));
}

export async function approveProperty(req: Request, res: Response) {
  const id = req.params.id;
  const props = (await readJSON("properties.json")) || [];
  const idx = (props as any[]).findIndex(p => p.id === id);
  if (idx === -1) return res.status(404).json({ error: "Property not found" });
  (props as any[])[idx].status = "approved";
  (props as any[])[idx].approvedAt = new Date().toISOString();
  await writeJSON("properties.json", props);
  return res.json((props as any[])[idx]);
}

export async function rejectProperty(req: Request, res: Response) {
  const id = req.params.id;
  const reason = req.body.reason || "Rejected by admin";
  const props = (await readJSON("properties.json")) || [];
  const idx = (props as any[]).findIndex(p => p.id === id);
  if (idx === -1) return res.status(404).json({ error: "Property not found" });
  (props as any[])[idx].status = "rejected";
  (props as any[])[idx].rejectionReason = reason;
  (props as any[])[idx].rejectedAt = new Date().toISOString();
  await writeJSON("properties.json", props);
  return res.json((props as any[])[idx]);
}

export async function verifyProperty(req: Request, res: Response) {
  const id = req.params.id;
  const props = (await readJSON("properties.json")) || [];
  const idx = (props as any[]).findIndex(p => p.id === id);
  if (idx === -1) return res.status(404).json({ error: "Property not found" });
  (props as any[])[idx].verified = true;
  (props as any[])[idx].verifiedAt = new Date().toISOString();
  await writeJSON("properties.json", props);
  return res.json((props as any[])[idx]);
}

export async function deleteProperty(req: Request, res: Response) {
  const id = req.params.id;
  const props = (await readJSON("properties.json")) || [];
  const filtered = (props as any[]).filter(p => p.id !== id);
  if (filtered.length === (props as any[]).length) return res.status(404).json({ error: "Property not found" });
  await writeJSON("properties.json", filtered);
  return res.json({ success: true });
}

export async function listUsers(req: Request, res: Response) {
  const users = (await readJSON("users.json")) || [];
  return res.json(users);
}

export async function deleteUser(req: Request, res: Response) {
  const id = req.params.id;
  const users = (await readJSON("users.json")) || [];
  const filtered = (users as any[]).filter(u => u.id !== id);
  if (filtered.length === (users as any[]).length) return res.status(404).json({ error: "User not found" });
  await writeJSON("users.json", filtered);

  // remove their properties
  const props = (await readJSON("properties.json")) || [];
  const remaining = (props as any[]).filter(p => p.ownerId !== id);
  await writeJSON("properties.json", remaining);

  return res.json({ success: true });
}

export const adminLogin = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }

    const dataPath = path.join(process.cwd(), "data", "users.json");
    if (!fs.existsSync(dataPath)) {
      return res.status(500).json({ message: "Users data not available on server" });
    }

    const raw = fs.readFileSync(dataPath, "utf-8");
    const users = JSON.parse(raw || "[]");

    const user = users.find((u: any) => String(u.email).toLowerCase() === String(email).toLowerCase() && (u.role === "admin" || u.isAdmin));

    if (!user) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    let passwordMatches = false;
    if (user.password) {
      // detect bcrypt hash (starts with $2a$, $2b$, $2y$, etc.)
      const isBcryptHash = typeof user.password === "string" && /^\$2[abyx]?\$/.test(user.password);
      if (isBcryptHash && bcrypt) {
        try {
          passwordMatches = await bcrypt.compare(password, user.password);
        } catch (e) {
          // fallback to plain comparison if bcrypt fails
          passwordMatches = user.password === password;
        }
      } else {
        // stored password is plain text
        passwordMatches = user.password === password;
      }
    }

    if (!passwordMatches) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const secret = process.env.JWT_SECRET || "dev_jwt_secret";
    const token = jwt.sign(
      {
        id: user.id || user._id || user.email,
        role: "admin",
        email: user.email,
      },
      secret,
      { expiresIn: "7d" }
    );

    // safe admin data to return
    const safeAdmin = {
      id: user.id || user._id || user.email,
      name: user.name || user.fullName || user.email,
      email: user.email,
    };

    return res.json({ token, admin: safeAdmin });
  } catch (err) {
    console.error("adminLogin error:", err);
    return res.status(500).json({ message: "Internal server error" });
  }
};

export async function seedAdmin(req: Request, res: Response) {
  try {
    const { email, password, name } = req.body || {};
    if (!email || !password) return res.status(400).json({ message: "email and password required" });

    const users = (await readJSON("users.json")) || [];
    const existing = (users as any[]).find(u => String(u.email).toLowerCase() === String(email).toLowerCase());

    const hashed = await bcrypt.hash(password, 10);

    if (existing) {
      existing.password = hashed;
      existing.role = existing.role || "admin";
      existing.name = name || existing.name;
      existing.updatedAt = new Date().toISOString();
    } else {
      const newUser = {
        id: (Math.random().toString(36).slice(2, 10)) + Date.now().toString(36),
        name: name || "Admin",
        email: email,
        password: hashed,
        role: "admin",
        createdAt: new Date().toISOString()
      };
      (users as any[]).push(newUser);
    }

    await writeJSON("users.json", users);

    return res.json({ success: true, email });
  } catch (err) {
    console.error("seedAdmin error:", err);
    return res.status(500).json({ message: "Internal server error" });
  }
}

export default { adminLogin };