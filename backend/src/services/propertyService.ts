import path from 'path';
import { readFile, writeFile, mkdir } from 'fs/promises';
import mongoose from 'mongoose';

const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, '..', '..', 'data');
const PROPERTIES_PATH = path.join(DATA_DIR, 'properties.json');

export interface IProperty {
  id: string;
  owner_id: string;
  owner_name?: string;
  district: string;
  taluka: string;
  type: string;
  price: number;
  description?: string;
  images?: string[];
  status: 'pending' | 'approved' | 'rejected';
  verified_by_admin?: boolean;
  date_added: string;
}

function isMongoConnected() {
  return mongoose.connection && mongoose.connection.readyState === 1;
}

async function readPropertiesJson(): Promise<IProperty[]> {
  try {
    const raw = await readFile(PROPERTIES_PATH, 'utf8');
    return JSON.parse(raw || '[]');
  } catch (err: any) {
    if (err.code === 'ENOENT') return [];
    throw err;
  }
}

async function writePropertiesJson(items: IProperty[]) {
  await mkdir(path.dirname(PROPERTIES_PATH), { recursive: true });
  await writeFile(PROPERTIES_PATH, JSON.stringify(items, null, 2), 'utf8');
}

export async function getAllProperties(): Promise<IProperty[]> {
  if (isMongoConnected()) {
    const coll = mongoose.connection.db.collection('properties');
    const docs = await coll.find({}).toArray();
    return docs.map((d: any) => ({ ...d, id: d.id || d._id?.toString() } as IProperty));
  }
  return await readPropertiesJson();
}

export async function getPropertyById(id: string): Promise<IProperty | null> {
  if (isMongoConnected()) {
    const coll = mongoose.connection.db.collection('properties');
    const doc = await coll.findOne({ id });
    if (!doc) return null;
    return { ...doc, id: doc.id || doc._id?.toString() } as IProperty;
  }
  const items = await readPropertiesJson();
  return items.find(p => p.id === id) || null;
}

export async function addProperty(prop: IProperty): Promise<IProperty> {
  if (isMongoConnected()) {
    const coll = mongoose.connection.db.collection('properties');
    await coll.insertOne(prop);
    return prop;
  }
  const items = await readPropertiesJson();
  items.push(prop);
  await writePropertiesJson(items);
  return prop;
}

export async function updateProperty(id: string, changes: Partial<IProperty>): Promise<IProperty | null> {
  if (isMongoConnected()) {
    const coll = mongoose.connection.db.collection('properties');
    const res = await coll.findOneAndUpdate({ id }, { $set: changes }, { returnDocument: 'after' as any });
    return res.value ? (res.value as IProperty) : null;
  }
  const items = await readPropertiesJson();
  const idx = items.findIndex(p => p.id === id);
  if (idx === -1) return null;
  items[idx] = { ...items[idx], ...changes };
  await writePropertiesJson(items);
  return items[idx];
}

export async function deleteProperty(id: string): Promise<boolean> {
  if (isMongoConnected()) {
    const coll = mongoose.connection.db.collection('properties');
    const res = await coll.deleteOne({ id });
    return res.deletedCount && res.deletedCount > 0 ? true : false;
  }
  const items = await readPropertiesJson();
  const filtered = items.filter(p => p.id !== id);
  if (filtered.length === items.length) return false;
  await writePropertiesJson(filtered);
  return true;
}