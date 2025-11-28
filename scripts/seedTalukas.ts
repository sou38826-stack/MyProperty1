import dotenv from 'dotenv';
import mongoose from 'mongoose';
import fs from 'fs';
import path from 'path';

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const MONGO_URI = process.env.MONGO_URI || process.env.MONGO_URL || '';

if (!MONGO_URI) {
  console.error('MONGO_URI not set in environment');
  process.exit(1);
}

const districtsFile = path.resolve(__dirname, '../data/districts.json');

async function seed() {
  try {
    const raw = fs.readFileSync(districtsFile, 'utf-8');
    const districts = JSON.parse(raw);

    await mongoose.connect(MONGO_URI, { dbName: process.env.DB_NAME || undefined });

    const DistrictSchema = new mongoose.Schema({
      district: { type: String, required: true },
      talukas: { type: [String], default: [] }
    });

    const District = mongoose.models.District || mongoose.model('District', DistrictSchema, 'districts');

    await District.deleteMany({});
    await District.insertMany(districts);

    console.log(`Inserted ${districts.length} districts with talukas`);
    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error('Seeding error:', err);
    process.exit(1);
  }
}

seed();