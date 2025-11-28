import express from 'express';
import mongoose from 'mongoose';
import propertyRoutes from './routes/propertyRoutes';
import userRoutes from './routes/userRoutes';
import dotenv from 'dotenv';
import cors from 'cors';
import path from 'path';
import fs from 'fs/promises';
import adminRoutes from "./routes/adminRoutes";

dotenv.config();

const app = express();

// CORS - allow configured frontend origin (default localhost:3000)
app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:3000', credentials: true }));

// Use built-in JSON parser
app.use(express.json());

// Auth routes (register/login) - keep mounted at /api/auth
app.use("/api/auth", userRoutes);

// file storage / uploads locations (used when running JSON-file mode)
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, '..', '..', 'data');
const UPLOADS_DIR = process.env.UPLOAD_DIR || path.join(__dirname, '..', '..', 'uploads');

// Middleware / API routes
app.use('/uploads', express.static(UPLOADS_DIR));
app.use('/api/properties', propertyRoutes);
app.use('/api/users', userRoutes);
app.use("/admin", adminRoutes);

// Mount admin routes if app exists
try {
  if (typeof app !== "undefined" && adminRoutes) {
    app.use(express.json());
    app.use("/api/admin", adminRoutes);
    console.log("Mounted /api/admin routes from src/index.ts");
  }
} catch (e) {
  console.warn("Failed to mount admin routes in src/index.ts:", e && e.message ? e.message : e);
}

// Database connection (optional)
// Support either MONGODB_URI or MONGO_URI env names
const mongoUri = process.env.MONGODB_URI || process.env.MONGO_URI || '';

// sanitize paths helper (keeps existing behavior)
async function sanitizePaths(rootDir: string) {
  const wrong = 'Sarita\\MyProperty';
  const correct = 'Sample project\\MyProperty';
  const exts = ['.ts', '.js', '.json', '.env', '.html', '.tsx', '.jsx'];

  async function walk(dir: string) {
    const entries = await fs.readdir(dir, { withFileTypes: true });
    for (const entry of entries) {
      if (entry.name === 'node_modules' || entry.name === '.git') continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        await walk(full);
        continue;
      }
      if (!exts.some(e => entry.name.endsWith(e))) continue;
      try {
        const raw = await fs.readFile(full, 'utf8');
        if (raw.includes(wrong)) {
          const updated = raw.split(wrong).join(correct);
          await fs.writeFile(full, updated, 'utf8');
          console.log('Sanitized path in', full);
        }
      } catch {
        // ignore read errors
      }
    }
  }

  try {
    await walk(rootDir);
  } catch (err) {
    console.error('Path sanitizer error:', err);
  }
}

async function init() {
  try {
    // ensure data and uploads directories exist for JSON-file mode and multer
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.mkdir(UPLOADS_DIR, { recursive: true });

    // run sanitizer to fix any hard-coded Sarita paths
    const PROJECT_ROOT = path.join(__dirname, '..', '..');
    await sanitizePaths(PROJECT_ROOT);

    // If frontend built files are present, serve them (but don't override /api routes)
    const FRONTEND_PUBLIC = path.join(__dirname, '..', '..', 'frontend', 'public');
    try {
      await fs.access(FRONTEND_PUBLIC);
      app.use(express.static(FRONTEND_PUBLIC));
      // Serve index.html for non-API routes only
      app.get(/^(?!\/api).*/, (req, res) => res.sendFile(path.join(FRONTEND_PUBLIC, 'index.html')));
      console.log('Serving frontend from', FRONTEND_PUBLIC);
    } catch {
      // frontend not present — continue without serving static files
    }

    if (mongoUri) {
      // attempt Mongo connection
      await mongoose.connect(mongoUri);
      console.log('Connected to MongoDB');
    } else {
      console.log('No MongoDB URI provided — running in JSON file storage mode');
    }

    const PORT = Number(process.env.PORT) || 5000;
    app.listen(PORT, () => {
      console.log(`Server is running on http://localhost:${PORT}`);
      console.log(`Backend mode: ${mongoUri ? 'MongoDB' : 'JSON files'} (DATA_DIR=${DATA_DIR})`);
    });
  } catch (error) {
    console.error('Startup error:', error);
    process.exit(1);
  }
}

// Runtime guard: validate route handlers to catch 'Route.* requires a callback function but got undefined'
// This wraps Router prototype methods and throws a helpful error when a non-function is supplied.
(function applyRouterHandlerValidation() {
  try {
    const methodsToWrap = ["get", "post", "put", "delete", "patch", "options", "head", "all"] as const;
    const sampleRouter = express.Router();
    const proto = Object.getPrototypeOf(sampleRouter);
    methodsToWrap.forEach((method) => {
      const orig = proto[method];
      if (!orig || typeof orig !== "function") return;
      proto[method] = function (path: any, ...handlers: any[]) {
        for (const h of handlers) {
          if (typeof h !== "function") {
            const pathInfo = typeof path === "string" ? path : JSON.stringify(path);
            throw new Error(`Router.${method} called for path ${pathInfo} with a non-function handler (type: ${typeof h}). This likely means a missing import or export in a controller/middleware.`);
          }
        }
        return orig.call(this, path, ...handlers);
      };
    });
  } catch (err) {
    // don't prevent app startup if something goes wrong here; log for diagnostics
    // eslint-disable-next-line no-console
    console.warn("Router handler validation not applied:", err);
  }
})();

// lightweight debug endpoint
app.get('/api/debug', async (req, res) => {
  try {
    const mongoConnected = mongoose.connection && mongoose.connection.readyState === 1;

    let jsonCount = 0;
    try {
      const raw = await fs.readFile(path.join(DATA_DIR, 'properties.json'), 'utf8');
      const arr = JSON.parse(raw || '[]');
      jsonCount = Array.isArray(arr) ? arr.length : 0;
    } catch {
      jsonCount = 0;
    }

    let mongoCount: number | null = null;
    if (mongoConnected) {
      try {
        const coll = mongoose.connection.db.collection('properties');
        mongoCount = await coll.countDocuments();
      } catch {
        mongoCount = null;
      }
    }

    res.json({ mongoUri: mongoUri || null, mongoConnected, jsonCount, mongoCount });
  } catch (err) {
    res.status(500).json({ error: 'debug failed', details: String(err) });
  }
});

app.get('/api/districts', async (req, res) => {
  try {
    if (mongoose.connection && mongoose.connection.readyState === 1) {
      const coll = mongoose.connection.db.collection('districts');
      const docs = await coll.find({}).toArray();
      return res.json(docs.map((d: any) => ({ district: d.district, talukas: Array.isArray(d.talukas) ? d.talukas : [] })));
    }

    try {
      const raw = await fs.readFile(path.join(DATA_DIR, 'districts.json'), 'utf8');
      const arr = JSON.parse(raw || '[]');
      return res.json(arr);
    } catch {
      return res.status(500).json({ error: 'Failed to read districts (file missing)' });
    }
  } catch (err) {
    console.error('Failed to load districts', err);
    res.status(500).json({ error: 'Failed to load districts' });
  }
});

init();

export default app;