// seedAdmin.ts
import bcrypt from 'bcrypt';
import { writeFile, mkdir } from 'fs/promises';
import path from 'path';

(async () => {
  const dataDir = path.join(__dirname, '..', '..', 'data');
  await mkdir(dataDir, { recursive: true });
  const adminPath = path.join(dataDir, 'admin.json');
  const usersPath = path.join(dataDir, 'users.json');
  const propertiesPath = path.join(dataDir, 'properties.json');
  const districtsPath = path.join(dataDir, 'districts.json');
  const talukasPath = path.join(dataDir, 'talukas.json');

  const adminPass = process.env.ADMIN_PASS || 'ChangeMe123!';
  const hash = await bcrypt.hash(adminPass, 10);
  await writeFile(adminPath, JSON.stringify([{ id: 'ADMIN001', email: 'admin@example.com', password_hash: hash }], null, 2), 'utf8');
  await writeFile(usersPath, JSON.stringify([], null, 2), 'utf8');
  await writeFile(propertiesPath, JSON.stringify([], null, 2), 'utf8');
  await writeFile(districtsPath, JSON.stringify([
    { "district": "Bengaluru Urban", "talukas": ["Bengaluru North", "Yelahanka", "Bengaluru South"] },
    { "district": "Mysuru", "talukas": ["Mysuru", "Nanjangud", "Hunsur"] },
    { "district": "Belagavi", "talukas": ["Belagavi", "Chikodi", "Gokak"] }
  ], null, 2), 'utf8');
  await writeFile(talukasPath, JSON.stringify([
    { "district": "Bengaluru Urban", "talukas": ["Bengaluru North", "Yelahanka", "Bengaluru South"] },
    { "district": "Mysuru", "talukas": ["Mysuru", "Nanjangud", "Hunsur"] },
    { "district": "Belagavi", "talukas": ["Belagavi", "Chikodi", "Gokak"] }
  ], null, 2), 'utf8');

  // create uploads folder
  const uploadsDir = path.join(__dirname, '..', '..', 'uploads');
  await mkdir(uploadsDir, { recursive: true });
  console.log('Seeded admin and starter data');
})();
