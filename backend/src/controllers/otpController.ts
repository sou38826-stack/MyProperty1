import { Request, Response } from 'express';
import { readFile, writeFile } from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import dotenv from 'dotenv';
dotenv.config();

const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, '..', '..', 'data');
const OTPS_FILE = 'otps.json';

let twilioClient: any = null;
if (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN) {
  try {
    // require here so package.json change isn't mandatory when not using Twilio
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const twilio = require('twilio');
    twilioClient = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
    console.log('Twilio client initialized');
  } catch (err) {
    console.warn('Failed to initialize Twilio client:', err);
  }
}

async function readJSON(file: string) {
  try {
    const p = path.join(DATA_DIR, file);
    const raw = await readFile(p, 'utf8');
    return JSON.parse(raw || 'null');
  } catch {
    return null;
  }
}
async function writeJSON(file: string, data: any) {
  const p = path.join(DATA_DIR, file);
  await writeFile(p, JSON.stringify(data, null, 2), 'utf8');
}

async function readOtps() {
  const arr = (await readJSON(OTPS_FILE)) || [];
  return Array.isArray(arr) ? arr : [];
}

async function writeOtps(arr: any[]) {
  await writeJSON(OTPS_FILE, arr);
}

export async function sendOtp(req: Request, res: Response) {
  try {
    const mobile = String(req.body.mobile || req.body.mobileNumber || '').replace(/\D/g, '');
    if (!/^\d{10}$/.test(mobile)) return res.status(400).json({ error: 'Invalid mobile number' });

    const code = Math.floor(100000 + Math.random() * 900000).toString();
    const codeHash = crypto.createHash('sha256').update(code).digest('hex');
    const expiresAt = Date.now() + 5 * 60 * 1000; // 5 minutes

    const otps = await readOtps();
    const filtered = (otps as any[]).filter((o: any) => o.mobile !== mobile);
    filtered.push({ mobile, codeHash, expiresAt, attempts: 0 });
    await writeOtps(filtered);

    // In production integrate with SMS provider (Twilio, etc.). For dev, log the code.
    // eslint-disable-next-line no-console
    console.log(`OTP for ${mobile}: ${code}`);

    const message = `Hi. Your verification code is ${code}. It expires in 5 minutes.`;

    let sent = false;
    if (twilioClient && process.env.TWILIO_FROM) {
      try {
        const to = mobile.startsWith('+') ? mobile : `+91${mobile}`;
        await twilioClient.messages.create({ body: message, from: process.env.TWILIO_FROM, to });
        sent = true;
      } catch (err) {
        console.error('Twilio send error:', (err as any)?.message ?? err);
      }
    } else {
      console.log('Twilio not configured, skipping real SMS. Message:', message);
    }

    const resp: any = { ok: true, message: 'OTP sent' };
    if (process.env.NODE_ENV !== 'production') resp.debugCode = code;
    return res.json(resp);
  } catch (err) {
    return res.status(500).json({ error: 'Failed to send OTP', details: String(err) });
  }
}

export async function verifyOtp(req: Request, res: Response) {
  try {
    const mobile = String(req.body.mobile || req.body.mobileNumber || '').replace(/\D/g, '');
    const code = String(req.body.code || '');
    if (!/^\d{10}$/.test(mobile) || !/^\d{6}$/.test(code)) return res.status(400).json({ error: 'Invalid input' });

    const otps = await readOtps();
    const rec = (otps as any[]).find(o => o.mobile === mobile);
    if (!rec) return res.status(400).json({ error: 'No OTP requested' });
    if (Date.now() > rec.expiresAt) return res.status(400).json({ error: 'OTP expired' });
    if ((rec.attempts || 0) >= 5) return res.status(429).json({ error: 'Too many attempts' });

    const codeHash = crypto.createHash('sha256').update(code).digest('hex');
    if (codeHash !== rec.codeHash) {
      rec.attempts = (rec.attempts || 0) + 1;
      await writeOtps(otps);
      return res.status(400).json({ error: 'Invalid OTP' });
    }

    // success — remove record
    const remaining = (otps as any[]).filter(o => o.mobile !== mobile);
    await writeOtps(remaining);

    return res.json({ ok: true, message: 'OTP verified' });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to verify OTP', details: String(err) });
  }
}
