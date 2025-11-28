// Simple Express backend for SMS OTP
// - POST /api/send-sms-otp  { mobile, name }
// - POST /api/verify-otp    { mobile, otp }

const express = require('express');
const path = require('path');
const cors = require('cors');
const bodyParser = require('body-parser');
require('dotenv').config();

const app = express();
// Allow Authorization header and handle preflight for cross-origin requests
app.use(cors({
  origin: process.env.FRONTEND_ORIGIN || true,
  allowedHeaders: ['Content-Type', 'Authorization', 'Accept'],
  exposedHeaders: ['Authorization'],
  methods: ['GET','POST','PUT','DELETE','OPTIONS']
}));
// respond to preflight requests
app.options('*', cors());
app.use(express.json());

// direct admin login handlers (plain JS) for dev/debug — read data/admins.json and return JWT
const fs = require('fs');
const jwtLib = require('jsonwebtoken');
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
// MongoDB support: save properties to Mongo when MONGO_URI is configured
const { MongoClient, ObjectId } = require('mongodb');
// default to local Mongo if env var not provided
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017';
const MONGO_DB = process.env.MONGO_DB || 'myproperty';
let mongoClient = null;
let mongoDb = null;
async function initMongo(retries = 0) {
  try {
    console.log('Attempting MongoDB connect to', MONGO_URI, 'db=', MONGO_DB);
    mongoClient = new MongoClient(MONGO_URI);
    await mongoClient.connect();
    mongoDb = mongoClient.db(MONGO_DB);
    console.log('Connected to MongoDB', MONGO_URI, 'db=', MONGO_DB);
  } catch (err) {
    console.warn('Failed to connect to MongoDB:', err && err.message ? err.message : err);
    mongoClient = null; mongoDb = null;
    if (retries < 3) {
      const next = retries + 1;
      console.log(`Retrying MongoDB connection in 5s (attempt ${next})`);
      setTimeout(() => initMongo(next), 5000);
    }
  }
}
initMongo();

app.post('/admin/login', (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) return res.status(400).json({ error: 'Email and password required' });
  try {
    const p = path.join(DATA_DIR, 'admins.json');
    const raw = fs.readFileSync(p, 'utf8');
    const admins = JSON.parse(raw || '[]');
    const admin = (admins || []).find((a) => String(a.email || '').toLowerCase() === String(email).toLowerCase());
    if (!admin) return res.status(401).json({ error: 'Invalid credentials' });
    const stored = String(admin.password || admin.password_hash || '');
    if (stored !== String(password)) return res.status(401).json({ error: 'Invalid credentials' });
    const token = jwtLib.sign({ id: admin.id || admin._id, role: 'admin' }, process.env.JWT_SECRET || 'dev_jwt_secret', { expiresIn: '7d' });
    return res.json({ token });
  } catch (err) {
    console.error('admin login error', err);
    return res.status(500).json({ error: 'Server error' });
  }
});

app.get('/admin/login', (req, res) => {
  const email = req.query.email;
  const password = req.query.password;
  if (!email || !password) return res.status(400).json({ error: 'email and password query params required for GET' });
  try {
    const p = path.join(DATA_DIR, 'admins.json');
    const raw = fs.readFileSync(p, 'utf8');
    const admins = JSON.parse(raw || '[]');
    const admin = (admins || []).find((a) => String(a.email || '').toLowerCase() === String(email).toLowerCase());
    if (!admin) return res.status(401).json({ error: 'Invalid credentials' });
    const stored = String(admin.password || admin.password_hash || '');
    if (stored !== String(password)) return res.status(401).json({ error: 'Invalid credentials' });
    const token = jwtLib.sign({ id: admin.id || admin._id, role: 'admin' }, process.env.JWT_SECRET || 'dev_jwt_secret', { expiresIn: '7d' });
    return res.json({ token });
  } catch (err) {
    console.error('admin login GET error', err);
    return res.status(500).json({ error: 'Server error' });
  }
});

// log incoming content-length for debugging large payloads
app.use((req, res, next) => {
  try { console.log('Incoming', req.method, req.url, 'content-length:', req.headers['content-length']); } catch(e){}
  next();
});

// NOTE: Do NOT use a global bodyParser.json() middleware because it will try to
// parse multipart/form-data or very large JSON payloads before multer runs.
// Use route-specific parsers for small JSON endpoints (OTP routes).
const jsonSmall = bodyParser.json({ limit: '200kb' });
const urlencodedSmall = bodyParser.urlencoded({ limit: '200kb', extended: true });

const PORT = process.env.PORT || 5000;

// In-memory OTP store: mobile -> { otp, expiresAt }
const otpStore = new Map();

function generateOtp() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

async function sendSmsViaTwilio(mobile, message) {
  // Expect mobile without country code (10 digits). Adjust as needed.
  if (!process.env.TWILIO_ACCOUNT_SID || !process.env.TWILIO_AUTH_TOKEN || !process.env.TWILIO_FROM) {
    console.log('Twilio not configured — skipping real SMS. Message:', message);
    return false;
  }
  const client = require('twilio')(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
  // Add country code if necessary. Here we assume India (+91). Change if needed.
  const to = (mobile.startsWith('+')) ? mobile : `+91${mobile}`;
  await client.messages.create({ body: message, from: process.env.TWILIO_FROM, to });
  return true;
}

app.post('/api/send-sms-otp', jsonSmall, async (req, res) => {
  try {
    const { mobile, name } = req.body || {};
    if (!mobile || !/^\d{10}$/.test(mobile)) return res.status(400).json({ error: 'Invalid mobile number' });

    const otp = generateOtp();
    const expiresAt = Date.now() + 5 * 60 * 1000; // 5 minutes
    otpStore.set(mobile, { otp, expiresAt });

    const message = `Hi ${name || ''}. Your verification code is ${otp}. It expires in 5 minutes.`.trim();

    let sent = false;
    try {
      sent = await sendSmsViaTwilio(mobile, message);
    } catch (err) {
      console.error('Twilio send error:', err && err.message ? err.message : err);
    }

    console.log(`OTP generated for ${mobile}. sent=${sent}. otp=${otp}`);

    const payload = { ok: true };
    if (process.env.NODE_ENV !== 'production') payload.otp = otp; // helpful during dev

    return res.json(payload);
  } catch (err) {
    console.error('send-sms-otp error', err);
    return res.status(500).json({ error: 'Failed to send SMS OTP' });
  }
});

// simple authentication middleware to protect routes
function authenticateToken(req, res, next) {
  try {
    // permissive middleware: do not reject requests — just populate req.user when token valid
    let auth = req.headers['authorization'] || req.headers['Authorization'];
    // fallback: accept x-access-token header or ?token= query param
    if (!auth) {
      const alt = req.headers['x-access-token'] || req.headers['X-Access-Token'] || req.query && req.query.token;
      if (alt) auth = `Bearer ${alt}`;
    }
    console.log('authenticateToken: incoming Authorization header =', auth);

    if (!auth || String(auth).indexOf('Bearer ') !== 0) {
      // No token provided — do not block, but set user null
      req.user = null;
      return next();
    }

    const token = String(auth).split(' ')[1];
    try {
      const decoded = jwtLib.verify(token, process.env.JWT_SECRET || 'dev_jwt_secret');
      req.user = decoded;
    } catch (err) {
      console.warn('authenticateToken: token verify failed', err && err.message ? err.message : err);
      req.user = null;
    }
    return next();
  } catch (err) {
    console.error('authenticateToken error', err && err.message ? err.message : err);
    req.user = null;
    return next();
  }
}

app.post('/api/verify-otp', jsonSmall, (req, res) => {
  try {
    const { mobile, otp } = req.body || {};
    if (!mobile || !otp) return res.status(400).json({ error: 'Missing mobile or otp' });

    const rec = otpStore.get(mobile);
    if (!rec) return res.status(400).json({ error: 'No OTP found for this number' });
    if (Date.now() > rec.expiresAt) { otpStore.delete(mobile); return res.status(400).json({ error: 'OTP expired' }); }
    if (rec.otp !== String(otp)) return res.status(400).json({ error: 'Invalid OTP' });

    otpStore.delete(mobile);
    // create a JWT for the user (mobile as identifier)
    const token = jwtLib.sign({ mobile, role: 'user' }, process.env.JWT_SECRET || 'dev_jwt_secret', { expiresIn: '30d' });
    return res.json({ ok: true, token });
  } catch (err) {
    console.error('verify-otp error', err);
    return res.status(500).json({ error: 'OTP verification failed' });
  }
});

const fsp = require('fs').promises;
const fsSync = require('fs');
const multer = require('multer');

const DATA_FILE = path.join(DATA_DIR, 'properties.json');
const UPLOADS_DIR = path.join(__dirname, 'uploads');

// ensure uploads directory exists (synchronous during startup)
try { fsSync.mkdirSync(UPLOADS_DIR, { recursive: true }); } catch (e) { /* ignore */ }

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, UPLOADS_DIR);
  },
  filename: function (req, file, cb) {
    const ext = path.extname(file.originalname) || '';
    cb(null, `${Date.now()}-${Math.random().toString(36).substring(2,8)}${ext}`);
  }
});
// raise multer file size limit to 20MB
const upload = multer({ storage, limits: { fileSize: 20 * 1024 * 1024 } }); // 20 MB

// serve uploaded files
app.use('/uploads', express.static(UPLOADS_DIR));
 
async function ensureDataFile() {
   try {
    await fsp.mkdir(DATA_DIR, { recursive: true });
    try {
      await fsp.access(DATA_FILE);
    } catch (e) {
      await fsp.writeFile(DATA_FILE, '[]', 'utf8');
    }
   } catch (err) {
     console.error('Failed to ensure data file', err);
   }
 }
 
 async function readProperties() {
  await ensureDataFile();
  const content = await fsp.readFile(DATA_FILE, 'utf8');
  return JSON.parse(content || '[]');
 }
 
 async function writeProperties(arr) {
   await ensureDataFile();
   await fsp.writeFile(DATA_FILE, JSON.stringify(arr, null, 2), 'utf8');
 }

app.get('/api/properties', async (req, res) => {
  try {
    // If MongoDB is connected, read from 'properties' collection
    if (mongoDb) {
      try {
        const coll = mongoDb.collection('properties');
        const docs = await coll.find({}).sort({ date_added: -1 }).toArray();
        const normalized = (docs || []).map((d) => {
          const copy = Object.assign({}, d);
          // ensure id field exists and is string
          copy.id = d._id ? String(d._id) : (d.id || null);
          if (d._id) delete copy._id;
          // coerce numeric fields
          if (copy.price !== undefined) copy.price = Number(copy.price) || 0;
          if (copy.area_sqft !== undefined) copy.area_sqft = Number(copy.area_sqft) || 0;
          return copy;
        });
        return res.json({ ok: true, properties: normalized });
      } catch (mErr) {
        console.warn('Mongo read properties failed, falling back to file:', mErr && mErr.message ? mErr.message : mErr);
        // fall back to file
      }
    }

    // fallback: read from JSON file
    const props = await readProperties();
    res.json({ ok: true, properties: props });
  } catch (err) {
    console.error(err);
    res.status(500).json({ ok: false, error: 'Failed to read properties' });
  }
});

// Return districts.json (use MongoDB when available)
app.get('/api/districts', async (req, res) => {
  try {
    if (mongoDb) {
      try {
        const coll = mongoDb.collection('districts');
        const docs = await coll.find({}, { projection: { _id: 0, district: 1, name: 1, talukas: 1 } }).toArray();
        if (docs && docs.length) {
          // normalize: if document has name use it as district
          const normalized = docs.map(d => ({
            district: String(d.district || d.name || '').trim(),
            talukas: Array.isArray(d.talukas) ? d.talukas.map(String) : []
          }));
          return res.json({ ok: true, districts: normalized });
        }
        // if Mongo returned empty, fall through to file fallback
      } catch (merr) {
        console.warn('Mongo read districts failed:', merr && merr.message ? merr.message : merr);
        // fall back to file
      }
    }

    const p = path.join(DATA_DIR, 'districts.json');
    const raw = await fsp.readFile(p, 'utf8');
    const districts = JSON.parse(raw || '[]');
    return res.json({ ok: true, districts });
  } catch (err) {
    console.error('Failed to read districts', err);
    return res.status(500).json({ ok: false, error: 'Failed to read districts' });
  }
});

// Return talukas.json; optional ?district=DistrictName to filter (use Mongo when available)
app.get('/api/talukas', async (req, res) => {
  try {
    const { district } = req.query || {};
    const q = district ? String(district).trim() : '';

    if (mongoDb) {
      try {
        const coll = mongoDb.collection('districts');
        if (q) {
          // case-insensitive match on district or name
          const doc = await coll.findOne({ $or: [ { district: { $regex: `^${q}$`, $options: 'i' } }, { name: { $regex: `^${q}$`, $options: 'i' } } ] });
          const talukas = (doc && Array.isArray(doc.talukas)) ? doc.talukas.map(String) : [];
          return res.json({ ok: true, talukas: Array.from(new Set(talukas.filter(Boolean))).sort() });
        } else {
          const docs = await coll.find({}).project({ talukas: 1 }).toArray();
          const names = [];
          for (const d of docs) {
            if (Array.isArray(d.talukas)) names.push(...d.talukas.map(String));
          }
          return res.json({ ok: true, talukas: Array.from(new Set(names.filter(Boolean))).sort() });
        }
      } catch (merr) {
        console.warn('Mongo read talukas failed:', merr && merr.message ? merr.message : merr);
        // fall back to file
      }
    }

    // fallback to file-based behavior
    const p = path.join(DATA_DIR, 'talukas.json');
    const raw = await fsp.readFile(p, 'utf8');
    const list = JSON.parse(raw || '[]');
    const qLower = q.toLowerCase();

    let talukaNames = [];
    if (qLower) {
      for (const t of list) {
        if (typeof t === 'string') {
          if (t.toLowerCase().includes(qLower)) talukaNames.push(t);
        } else if (t && typeof t === 'object') {
          const td = (t.district || t.District || '').toString().toLowerCase();
          const name = (t.taluka || t.name || t.Taluka || '').toString();
          if (td.includes(qLower) || name.toLowerCase().includes(qLower)) talukaNames.push(name || t.taluka || t.name);
        }
      }
    } else {
      for (const t of list) {
        if (typeof t === 'string') talukaNames.push(t);
        else if (t && typeof t === 'object') {
          const name = (t.taluka || t.name || t.Taluka || '').toString();
          if (name) talukaNames.push(name);
        }
      }
    }

    talukaNames = Array.from(new Set(talukaNames.filter(Boolean))).sort();
    return res.json({ ok: true, talukas: talukaNames });
  } catch (err) {
    console.error('Failed to read talukas', err);
    return res.status(500).json({ ok: false, error: 'Failed to read talukas' });
  }
});

// Accept new property submissions (multipart/form-data with optional images[])
// If authenticated, owner_id and owner_name will be set from the token/user record.
app.post('/api/properties', authenticateToken, upload.array('images', 6), async (req, res) => {
  try {
    // Debug: log auth/header/body/files for troubleshooting 401
    try {
      console.log('=== POST /api/properties debug ===');
      console.log('headers.authorization =', req.headers['authorization']);
      console.log('?token =', req.query && req.query.token);
      console.log('body keys =', req.body ? Object.keys(req.body) : null);
      console.log('files length =', req.files ? req.files.length : 0);
    } catch (dE) { console.warn('debug log error', dE); }

    const body = req.body || {};
    // Coerce possible array fields from multipart/form-data into strings
    let body_owner_name = body.owner_name;
    if (Array.isArray(body_owner_name)) body_owner_name = body_owner_name[0];
    body_owner_name = body_owner_name == null ? '' : String(body_owner_name);

    let body_owner_id = body.owner_id;
    if (Array.isArray(body_owner_id)) body_owner_id = body_owner_id[0];
    body_owner_id = body_owner_id == null ? '' : String(body_owner_id);

    let body_contact_number = body.contact_number;
    if (Array.isArray(body_contact_number)) body_contact_number = body_contact_number[0];
    body_contact_number = body_contact_number == null ? '' : String(body_contact_number);

    const title = body.title;
    const description = body.description;
    const listing_type = body.listing_type;
    const district = body.district;
    const taluka = body.taluka;
    const city = body.city;
    const price = body.price;
    const area_sqft = body.area_sqft;

    // Determine owner info: prefer authenticated user (req.user)
    let owner_id = body_owner_id || null;
    let owner_name = (body_owner_name || '').trim();

    // If still missing owner_id, try to lookup users.json by owner_name or contact_number
    if (!owner_id) {
      try {
        const users = await readUsers();
        // match by exact name or email or mobile
        let found = null;
        if (owner_name) {
          found = users.find(u => String(u.name || '').toLowerCase() === String(owner_name).toLowerCase());
        }
        if (!found && body_contact_number) {
          found = users.find(u => String(u.mobile || u.phone || '').replace(/\D/g,'') === String(body_contact_number).replace(/\D/g,''));
        }
        if (!found && owner_name && owner_name.indexOf('@') !== -1) {
          found = users.find(u => String(u.email || '').toLowerCase() === String(owner_name).toLowerCase());
        }
        if (found) {
          owner_id = owner_id || found.id;
          owner_name = owner_name || found.name;
        }
      } catch (e) { /* ignore */ }
    }

    // basic validation
    if (!title || !owner_name || !(body_contact_number || contact_number) || !district || !taluka) {
      return res.status(400).json({ ok: false, error: 'Missing required fields: title, owner_name, contact_number, district, taluka' });
    }

    const props = await readProperties();
    const now = new Date().toISOString();
    const id = `P_${Date.now()}_${Math.random().toString(36).slice(2,8)}`;

    const files = req.files || [];
    const images = Array.isArray(files) ? files.map(f => `/uploads/${f.filename}`) : [];

    const priceNum = price ? Number(price) : 0;
    const areaNum = area_sqft ? Number(area_sqft) : 0;

    const newProp = {
      id,
      title,
      owner_name: owner_name || '',
      listing_type: listing_type || '',
      owner_id: owner_id || null,
      description: description || '',
      district,
      taluka,
      city: city || '',
      contact_number: body_contact_number || contact_number,
      price: priceNum,
      area_sqft: areaNum,
      images,
      status: 'pending',
      verified_by_admin: false,
      date_added: now
    };

    // If MongoDB available, insert into collection and return the inserted document
    if (mongoDb) {
      try {
        const coll = mongoDb.collection('properties');
        const insertRes = await coll.insertOne(Object.assign({}, newProp));
        const inserted = Object.assign({}, newProp, { _id: insertRes.insertedId });
        return res.json({ ok: true, property: inserted });
      } catch (mErr) {
        console.error('Mongo insert failed, falling back to file storage', mErr && mErr.message ? mErr.message : mErr);
        // continue to file fallback
      }
    }

    props.unshift(newProp);
    await writeProperties(props);

    return res.json({ ok: true, property: newProp });
  } catch (err) {
    console.error('save property error', err);
    return res.status(500).json({ ok: false, error: 'Failed to save property' });
  }
});

// Update a property (owner only). Supports multipart/form-data (images[]) or JSON body.
app.put('/api/properties/:id', authenticateToken, upload.array('images', 6), async (req, res) => {
  try {
    const pid = req.params.id;
    const body = req.body || {};
    const files = req.files || [];

    // helper to check owner: user.id == owner_id OR user.mobile == contact_number
    const user = req.user || null;
    function isOwner(prop) {
      if (!user) return false;
      try {
        if (prop.owner_id && String(user.id) && String(prop.owner_id) && String(user.id) === String(prop.owner_id)) return true;
      } catch (e) {}
      try {
        if (prop.contact_number && user.mobile && String(prop.contact_number) === String(user.mobile)) return true;
      } catch (e) {}
      return false;
    }

    // Try Mongo first
    if (mongoDb) {
      try {
        const coll = mongoDb.collection('properties');
        let filter = null;
        let isObjId = false;
        try { if (ObjectId && ObjectId.isValid(pid)) { filter = { _id: new ObjectId(pid) }; isObjId = true; } } catch (e) { }
        if (!filter) filter = { id: pid };
        const existing = await coll.findOne(filter);
        if (!existing) return res.status(404).json({ ok: false, error: 'Property not found' });
        if (!isOwner(existing)) return res.status(403).json({ ok: false, error: 'Not authorized to edit this property' });

        const allowed = ['title','description','district','taluka','city','contact_number','price','area_sqft','listing_type','status'];
        const updateDoc = {};
        for (const k of allowed) {
          if (body[k] !== undefined) updateDoc[k] = body[k];
        }
        // append new images if provided
        if (files && files.length) {
          const imgs = files.map(f => `/uploads/${f.filename}`);
          updateDoc.images = Array.isArray(existing.images) ? existing.images.concat(imgs) : imgs;
        }
        if (Object.keys(updateDoc).length) {
          await coll.updateOne(filter, { $set: updateDoc });
        }
        const updated = await coll.findOne(filter);
        if (updated && updated._id) { updated.id = String(updated._id); delete updated._id; }
        return res.json({ ok: true, property: updated });
      } catch (mErr) {
        console.warn('Mongo update properties failed, falling back to file:', mErr && mErr.message ? mErr.message : mErr);
        // fall through to file fallback
      }
    }

    // File fallback
    const props = await readProperties();
    const idx = props.findIndex(p => String(p.id) === String(pid));
    if (idx === -1) return res.status(404).json({ ok: false, error: 'Property not found' });
    const prop = props[idx];
    if (!isOwner(prop)) return res.status(403).json({ ok: false, error: 'Not authorized to edit this property' });

    const allowed = ['title','description','district','taluka','city','contact_number','price','area_sqft','listing_type','status'];
    for (const k of allowed) {
      if (body[k] !== undefined) prop[k] = body[k];
    }
    if (files && files.length) {
      const imgs = files.map(f => `/uploads/${f.filename}`);
      prop.images = Array.isArray(prop.images) ? prop.images.concat(imgs) : imgs;
    }

    props[idx] = prop;
    await writeProperties(props);
    return res.json({ ok: true, property: prop });
  } catch (err) {
    console.error('update property error', err && err.stack ? err.stack : err);
    return res.status(500).json({ ok: false, error: 'Failed to update property' });
  }
});

// Delete a property (owner only)
app.delete('/api/properties/:id', authenticateToken, async (req, res) => {
  try {
    const pid = req.params.id;
    const user = req.user || null;
    function isOwner(prop) {
      if (!user) return false;
      try { if (prop.owner_id && String(user.id) && String(prop.owner_id) && String(user.id) === String(prop.owner_id)) return true; } catch (e) {}
      try { if (prop.contact_number && user.mobile && String(prop.contact_number) === String(user.mobile)) return true; } catch (e) {}
      return false;
    }

    if (mongoDb) {
      try {
        const coll = mongoDb.collection('properties');
        let filter = null;
        try { if (ObjectId && ObjectId.isValid(pid)) filter = { _id: new ObjectId(pid) }; } catch (e) {}
        if (!filter) filter = { id: pid };
        const existing = await coll.findOne(filter);
        if (!existing) return res.status(404).json({ ok: false, error: 'Property not found' });
        if (!isOwner(existing)) return res.status(403).json({ ok: false, error: 'Not authorized to delete this property' });
        await coll.deleteOne(filter);
        return res.json({ ok: true });
      } catch (mErr) {
        console.warn('Mongo delete property failed, falling back to file:', mErr && mErr.message ? mErr.message : mErr);
        // fall through
      }
    }

    const props = await readProperties();
    const idx = props.findIndex(p => String(p.id) === String(pid));
    if (idx === -1) return res.status(404).json({ ok: false, error: 'Property not found' });
    const prop = props[idx];
    if (!isOwner(prop)) return res.status(403).json({ ok: false, error: 'Not authorized to delete this property' });
    props.splice(idx, 1);
    await writeProperties(props);
    return res.json({ ok: true });
  } catch (err) {
    console.error('delete property error', err && err.stack ? err.stack : err);
    return res.status(500).json({ ok: false, error: 'Failed to delete property' });
  }
});

// Debug: report MongoDB connection status and collection counts
app.get('/_debug/mongo', async (req, res) => {
  try {
    const connected = !!mongoDb;
    const info = { connected };
    if (mongoDb) {
      try {
        const districtsCount = await mongoDb.collection('districts').countDocuments();
        const propertiesCount = await mongoDb.collection('properties').countDocuments();
        info.districtsCount = districtsCount;
        info.propertiesCount = propertiesCount;
      } catch (e) {
        info.error = String(e.message || e);
      }
    }
    return res.json({ ok: true, info });
  } catch (err) {
    return res.status(500).json({ ok: false, error: String(err && err.message ? err.message : err) });
  }
});

// error handler: handle multer / body-parser payload size errors and generic failures
app.use(function (err, req, res, next) {
  if (!err) return next();
  // common multer limits
  if (err.code === 'LIMIT_FILE_SIZE' || err.code === 'LIMIT_PART_COUNT' || err.code === 'LIMIT_FILE_COUNT' || err.code === 'LIMIT_FIELD_KEY') {
    return res.status(413).json({ ok: false, error: 'File or payload too large' });
  }
  // bodyParser payload too large
  if (err.type === 'entity.too.large' || err.message && err.message.indexOf('too large') !== -1) {
    return res.status(413).json({ ok: false, error: 'Payload too large' });
  }
  if (err instanceof multer.MulterError) {
    return res.status(400).json({ ok: false, error: err.message });
  }
  console.error('Unhandled error:', err && err.stack ? err.stack : err);
  return res.status(500).json({ ok: false, error: 'Server error' });
});

app.listen(PORT, () => console.log(`SMS OTP server listening on http://localhost:${PORT}`));

// Removed duplicated endpoints and adminRoutes mount (they could introduce auth checks).

// --- Added user OTP endpoints and file persistence helpers ---

const USERS_FILE = path.join(DATA_DIR, 'users.json');

async function ensureUsersFile() {
  try {
    await fsp.mkdir(DATA_DIR, { recursive: true });
    try { await fsp.access(USERS_FILE); } catch (e) { await fsp.writeFile(USERS_FILE, '[]', 'utf8'); }
  } catch (err) { console.error('Failed to ensure users file', err); }
}

async function readUsers() {
  await ensureUsersFile();
  const content = await fsp.readFile(USERS_FILE, 'utf8');
  return JSON.parse(content || '[]');
}

async function writeUsers(arr) {
  await ensureUsersFile();
  await fsp.writeFile(USERS_FILE, JSON.stringify(arr, null, 2), 'utf8');
}

// POST /api/users/send-otp  { mobile, name }
app.post('/api/users/send-otp', jsonSmall, async (req, res) => {
  try {
    const { mobile, name } = req.body || {};
    if (!mobile || !/^\d{10}$/.test(String(mobile))) return res.status(400).json({ ok: false, error: 'Invalid mobile' });

    const otp = generateOtp();
    const expiresAt = Date.now() + 5 * 60 * 1000;
    otpStore.set(String(mobile), { otp, expiresAt });

    let sent = false;
    try {
      sent = await sendSmsViaTwilio(String(mobile), `Hi ${name || ''}. Your verification code is ${otp}. It expires in 5 minutes.`);
    } catch (err) {
      console.warn('send-otp sms failed', err && err.message ? err.message : err);
    }

    const payload = { ok: true };
    if (process.env.NODE_ENV !== 'production') payload.otp = otp;
    return res.json(payload);
  } catch (err) {
    console.error('users/send-otp error', err);
    return res.status(500).json({ ok: false, error: 'Failed to send OTP' });
  }
});

// POST /api/users/verify-otp  { mobile, otp, name?, gender? }
app.post('/api/users/verify-otp', jsonSmall, async (req, res) => {
  try {
    const { mobile, otp, name, gender } = req.body || {};
    if (!mobile || !otp) return res.status(400).json({ ok: false, error: 'Missing mobile or otp' });

    const rec = otpStore.get(String(mobile));
    if (!rec) return res.status(400).json({ ok: false, error: 'No OTP found for this number' });
    if (Date.now() > rec.expiresAt) { otpStore.delete(String(mobile)); return res.status(400).json({ ok: false, error: 'OTP expired' }); }
    if (rec.otp !== String(otp)) return res.status(400).json({ ok: false, error: 'Invalid OTP' });

    // valid OTP
    otpStore.delete(String(mobile));

    // create or update user record
    const users = await readUsers();
    let user = users.find(u => String(u.mobile) === String(mobile));
    if (!user) {
      user = {
        id: `U_${Date.now()}_${Math.random().toString(36).slice(2,6)}`,
        name: (name && String(name).trim()) || `User_${mobile}`,
        mobile: String(mobile),
        gender: gender || '',
        date_created: new Date().toISOString()
      };
      users.unshift(user);
      await writeUsers(users);
    } else {
      // update name/gender if provided
      if (name) user.name = String(name).trim();
      if (gender) user.gender = gender;
      await writeUsers(users);
    }

    // save to Mongo when available
    if (mongoDb) {
      try {
        const coll = mongoDb.collection('users');
        await coll.updateOne({ mobile: String(mobile) }, { $set: Object.assign({}, user) }, { upsert: true });
      } catch (mErr) {
        console.warn('Mongo users upsert failed', mErr && mErr.message ? mErr.message : mErr);
      }
    }

    // create token
    const token = jwtLib.sign({ id: user.id, mobile: user.mobile, name: user.name || '', role: 'user' }, process.env.JWT_SECRET || 'dev_jwt_secret', { expiresIn: '30d' });

    return res.json({ ok: true, token, user });
  } catch (err) {
    console.error('users/verify-otp error', err);
    return res.status(500).json({ ok: false, error: 'OTP verification failed' });
  }
});

// POST /api/users/login  { username, password }
app.post('/api/users/login', jsonSmall, async (req, res) => {
  try {
    const { username, password } = req.body || {};
    if (!username || !password) return res.status(400).json({ ok: false, error: 'username and password required' });

    const users = await readUsers();
    const uname = String(username || '').toLowerCase().trim();
    // match by email, mobile, id or name
    const user = (users || []).find(u => {
      try {
        if (u.email && String(u.email).toLowerCase() === uname) return true;
        if (u.mobile && String(u.mobile) === String(username)) return true;
        if (u.id && String(u.id).toLowerCase() === uname) return true;
        if (u.name && String(u.name).toLowerCase() === uname) return true;
      } catch (e) {}
      return false;
    });

    if (!user) return res.status(401).json({ ok: false, error: 'Invalid credentials' });

    const stored = String(user.password || user.password_hash || '');
    let ok = false;
    if (stored && stored.startsWith('$2')) {
      // bcrypt hash
      try {
        const bcrypt = require('bcryptjs');
        ok = await bcrypt.compare(String(password), stored);
      } catch (e) { ok = false; }
    } else {
      // plain compare
      ok = stored === String(password);
    }

    if (!ok) return res.status(401).json({ ok: false, error: 'Invalid credentials' });

    // create token with id, mobile, name and role
    const token = jwtLib.sign({ id: user.id || user._id, mobile: user.mobile || user.phone || '', name: user.name || '', role: user.role || 'user' }, process.env.JWT_SECRET || 'dev_jwt_secret', { expiresIn: '30d' });

    const safeUser = Object.assign({}, user);
    delete safeUser.password;
    delete safeUser.password_hash;

    return res.json({ ok: true, token, user: safeUser });
  } catch (err) {
    console.error('users/login error', err && err.stack ? err.stack : err);
    return res.status(500).json({ ok: false, error: 'Login failed' });
  }
});

// POST /api/users/login-by-name  { name, mobile }
app.post('/api/users/login-by-name', jsonSmall, async (req, res) => {
  try {
    const { name, mobile } = req.body || {};
    if (!name || !mobile) return res.status(400).json({ ok: false, error: 'name and mobile required' });

    const needleMobile = String(mobile).replace(/\D/g, '');
    const needleName = String(name || '').trim().toLowerCase();

    // Try Mongo first when available
    if (mongoDb) {
      try {
        const coll = mongoDb.collection('users');
        const doc = await coll.findOne({ mobile: needleMobile });
        if (doc) {
          const docName = String(doc.name || '').trim().toLowerCase();
          if (docName === needleName) {
            const token = jwtLib.sign({ id: doc.id || doc._id, mobile: doc.mobile || '', name: doc.name || '', role: doc.role || 'user' }, process.env.JWT_SECRET || 'dev_jwt_secret', { expiresIn: '30d' });
            const safeUser = Object.assign({}, doc);
            delete safeUser.password; delete safeUser.password_hash; if (safeUser._id) delete safeUser._id;
            return res.json({ ok: true, token, user: safeUser });
          }
          return res.status(401).json({ ok: false, error: 'Name does not match for this mobile' });
        }
      } catch (mErr) {
        console.warn('Mongo users lookup failed in login-by-name:', mErr && mErr.message ? mErr.message : mErr);
        // fall back to file
      }
    }

    // Fallback to users.json
    const users = await readUsers();
    const user = (users || []).find(u => String(u.mobile || u.phone || '').replace(/\D/g,'') === needleMobile);
    if (!user) return res.status(401).json({ ok: false, error: 'User not found' });
    const userName = String(user.name || '').trim().toLowerCase();
    if (userName !== needleName) return res.status(401).json({ ok: false, error: 'Name does not match for this mobile' });

    const token = jwtLib.sign({ id: user.id || user._id, mobile: user.mobile || '', name: user.name || '', role: user.role || 'user' }, process.env.JWT_SECRET || 'dev_jwt_secret', { expiresIn: '30d' });
    const safeUser = Object.assign({}, user);
    delete safeUser.password; delete safeUser.password_hash;
    return res.json({ ok: true, token, user: safeUser });
  } catch (err) {
    console.error('users/login-by-name error', err && err.stack ? err.stack : err);
    return res.status(500).json({ ok: false, error: 'Login failed' });
  }
});

// admin-only middleware
function requireAdmin(req, res, next) {
  try {
    // ensure token processed
    authenticateToken(req, res, () => {});
    if (!req.user || req.user.role !== 'admin') return res.status(403).json({ ok: false, error: 'Admin access required' });
    return next();
  } catch (err) {
    return res.status(403).json({ ok: false, error: 'Admin access required' });
  }
}

// GET all properties for admin
app.get('/api/admin/properties', requireAdmin, async (req, res) => {
  try {
    if (mongoDb) {
      const coll = mongoDb.collection('properties');
      const docs = await coll.find({}).sort({ date_added: -1 }).toArray();
      const normalized = (docs || []).map((d) => {
        const copy = Object.assign({}, d);
        copy.id = d._id ? String(d._id) : (d.id || null);
        if (d._id) delete copy._id;
        return copy;
      });
      return res.json({ ok: true, properties: normalized });
    }
    const props = await readProperties();
    return res.json({ ok: true, properties: props });
  } catch (err) {
    console.error('admin get properties error', err);
    return res.status(500).json({ ok: false, error: 'Failed to read properties' });
  }
});

// Admin update property status (approve/reject)
app.post('/api/admin/properties/:id/status', requireAdmin, jsonSmall, async (req, res) => {
  try {
    const pid = req.params.id;
    const { status } = req.body || {};
    if (!status) return res.status(400).json({ ok: false, error: 'status required' });

    if (mongoDb) {
      const coll = mongoDb.collection('properties');
      let filter = null;
      try { if (ObjectId && ObjectId.isValid(pid)) filter = { _id: new ObjectId(pid) }; } catch (e) {}
      if (!filter) filter = { id: pid };
      const existing = await coll.findOne(filter);
      if (!existing) return res.status(404).json({ ok: false, error: 'Property not found' });
      const update = { status, verified_by_admin: status === 'approved' };
      await coll.updateOne(filter, { $set: update });
      const updated = await coll.findOne(filter);
      if (updated && updated._id) { updated.id = String(updated._id); delete updated._id; }
      return res.json({ ok: true, property: updated });
    }

    const props = await readProperties();
    const idx = props.findIndex(p => String(p.id) === String(pid));
    if (idx === -1) return res.status(404).json({ ok: false, error: 'Property not found' });
    props[idx].status = status;
    props[idx].verified_by_admin = status === 'approved';
    await writeProperties(props);
    return res.json({ ok: true, property: props[idx] });
  } catch (err) {
    console.error('admin update property status error', err);
    return res.status(500).json({ ok: false, error: 'Failed to update property' });
  }
});

// GET users (admin)
app.get('/api/admin/users', requireAdmin, async (req, res) => {
  try {
    if (mongoDb) {
      const coll = mongoDb.collection('users');
      const docs = await coll.find({}).toArray();
      return res.json({ ok: true, users: docs });
    }
    const users = await readUsers();
    return res.json({ ok: true, users });
  } catch (err) {
    console.error('admin get users error', err);
    return res.status(500).json({ ok: false, error: 'Failed to read users' });
  }
});

// PUT update user (admin) - allows role changes or deletion flag
app.put('/api/admin/users/:id', requireAdmin, jsonSmall, async (req, res) => {
  try {
    const uid = req.params.id;
    const body = req.body || {};
    if (mongoDb) {
      const coll = mongoDb.collection('users');
      const filter = { $or: [{ id: uid }, { _id: ObjectId.isValid(uid) ? new ObjectId(uid) : null }] };
      // normalize filter
      const q = { $or: [] };
      if (ObjectId.isValid(uid)) q.$or.push({ _id: new ObjectId(uid) });
      q.$or.push({ id: uid });
      const updateDoc = {};
      if (body.role) updateDoc.role = body.role;
      if (Object.keys(updateDoc).length === 0) return res.status(400).json({ ok: false, error: 'No valid fields to update' });
      await coll.updateOne(q, { $set: updateDoc });
      const updated = await coll.findOne(q);
      return res.json({ ok: true, user: updated });
    }

    const users = await readUsers();
    const idx = users.findIndex(u => String(u.id) === String(uid));
    if (idx === -1) return res.status(404).json({ ok: false, error: 'User not found' });
    if (body.role) users[idx].role = body.role;
    await writeUsers(users);
    return res.json({ ok: true, user: users[idx] });
  } catch (err) {
    console.error('admin update user error', err);
    return res.status(500).json({ ok: false, error: 'Failed to update user' });
  }
});
