import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/myproperty';

const districts = [
  { district: 'Bengaluru Urban', talukas: ['Bengaluru North', 'Yelahanka', 'Bengaluru South', 'Anekal'] },
  { district: 'Bengaluru Rural', talukas: ['Devanahalli', 'Doddaballapur', 'Nelamangala', 'Hoskote'] },
  { district: 'Ballari', talukas: ['Ballari', 'Hosapete', 'Hona Ballari'] },
  { district: 'Belagavi', talukas: ['Belagavi', 'Gokak', 'Chikodi'] },
  { district: 'Bagalkot', talukas: ['Bagalkot', 'Mudhol', 'Badami'] },
  { district: 'Bidar', talukas: ['Bidar', 'Basavakalyan', 'Humnabad'] },
  { district: 'Chamarajanagar', talukas: ['Chamarajanagar', 'Kollegal', 'B.G. Nagara'] },
  { district: 'Chikkaballapur', talukas: ['Chikkaballapur', 'Gauribidanur', 'Bagepalli'] },
  { district: 'Chikkamagaluru', talukas: ['Chikkamagaluru', 'Kadur', 'Tarikere'] },
  { district: 'Chitradurga', talukas: ['Chitradurga', 'Hiriyur', 'Molakalmuru'] },
  { district: 'Dakshina Kannada', talukas: ['Mangaluru', 'Puttur', 'Bantwal'] },
  { district: 'Davanagere', talukas: ['Davanagere', 'Harihar', 'Channagiri'] },
  { district: 'Dharwad', talukas: ['Dharwad', 'Hubli', 'Kalghatgi'] },
  { district: 'Gadag', talukas: ['Gadag', 'Ron', 'Nargund'] },
  { district: 'Hassan', talukas: ['Hassan', 'Belur', 'Arsikere'] },
  { district: 'Haveri', talukas: ['Haveri', 'Byadagi', 'Shiggaon'] },
  { district: 'Kalaburagi', talukas: ['Kalaburagi', 'Chitapur', 'Sedam'] },
  { district: 'Kodagu', talukas: ['Madikeri', 'Virajpet'] },
  { district: 'Kolar', talukas: ['Kolar', 'Mulbagal', 'Bagepalli'] },
  { district: 'Koppal', talukas: ['Koppal', 'Gangavati'] },
  { district: 'Mandya', talukas: ['Mandya', 'Maddur', 'Nagamangala'] },
  { district: 'Mysuru', talukas: ['Mysuru', 'Nanjangud', 'Hunsur', 'Periyapatna'] },
  { district: 'Raichur', talukas: ['Raichur', 'Manvi', 'Sindhanur'] },
  { district: 'Ramanagara', talukas: ['Ramanagara', 'Kanakapura', 'Channapatna'] },
  { district: 'Shivamogga', talukas: ['Shivamogga', 'Hosanagara', 'Sagar'] },
  { district: 'Tumakuru', talukas: ['Tumakuru', 'Tiptur', 'Sira'] },
  { district: 'Udupi', talukas: ['Udupi', 'Karkala', 'Kundapura'] },
  { district: 'Uttara Kannada', talukas: ['Karwar', 'Honnavar', 'Sirsi'] },
  { district: 'Vijayapura', talukas: ['Vijayapura', 'Basavana Bagevadi'] },
  { district: 'Yadgir', talukas: ['Yadgir', 'Wadi'] }
];

async function seed() {
  try {
    await mongoose.connect(MONGODB_URI);
    const db = mongoose.connection.db;
    const coll = db.collection('districts');

    for (const d of districts) {
      await coll.updateOne(
        { district: d.district },
        { $set: { talukas: d.talukas } },
        { upsert: true }
      );
      console.log('Upserted', d.district);
    }

    console.log('Seed complete');
    process.exit(0);
  } catch (err) {
    console.error('Seed failed', err);
    process.exit(1);
  }
}

seed();
