import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { connectDB } from './config/db.js';
import User from './models/User.js';

async function run() {
  await connectDB();

  const accounts = [
    { name: 'Admin User', email: 'admin@hr.local', role: 'admin', pass: 'Admin@123' },
    { name: 'Employee User', email: 'emp@hr.local', role: 'employee', pass: 'Emp@123' },
  ];

  for (const acc of accounts) {
    const exists = await User.findOne({ email: acc.email });
    if (!exists) {
      await User.create({
        name: acc.name,
        email: acc.email,
        role: acc.role,
        passwordHash: await bcrypt.hash(acc.pass, 10),
        mustChangePassword: false,
      });
      console.log(`Seeded ${acc.role}: ${acc.email}`);
    }
  }
  process.exit(0);
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
