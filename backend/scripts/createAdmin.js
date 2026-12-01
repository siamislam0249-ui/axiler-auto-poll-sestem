import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { connectDatabase } from '../config/database.js';
import { Admin } from '../models/Admin.js';

async function run() {
  await connectDatabase();
  const email = process.env.ADMIN_EMAIL || 'admin@axiler.com';
  const password = process.env.ADMIN_PASSWORD || 'admin123';
  const name = process.env.ADMIN_NAME || 'Axiler Admin';

  const existing = await Admin.findOne({ email });
  if (existing) {
    console.log(`Admin already exists: ${email}`);
    process.exit(0);
  }

  const passwordHash = await bcrypt.hash(password, 12);
  await Admin.create({ name, email, passwordHash, role: 'superadmin' });
  console.log(`Created admin: ${email} / ${password}`);
  process.exit(0);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
