// import crypto from 'crypto';
// import { Router } from 'express';
// import bcrypt from 'bcryptjs';
// import User from '../models/User.js';
// import { requireAuth, requireRole } from '../middleware/auth.js';
// import { sendWelcomeEmail } from '../utils/mailer.js';

// const router = Router();

// router.use(requireAuth, requireRole('admin'));

// async function nextEmployeeId() {
//   const count = await User.countDocuments({ role: 'employee' });
//   let candidate = `EMP-${String(count + 1).padStart(3, '0')}`;
//   let offset = 1;

//   while (await User.exists({ employeeId: candidate })) {
//     candidate = `EMP-${String(count + 1 + offset).padStart(3, '0')}`;
//     offset += 1;
//   }

//   return candidate;
// }

// router.get('/', async (req, res) => {
//   try {
//     const search = String(req.query.search || '').trim();
//     const filter = { role: 'employee' };

//     if (search) {
//       const rx = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
//       filter.$or = [
//         { fullName: rx },
//         { name: rx },
//         { email: rx },
//         { employeeId: rx },
//         { department: rx },
//       ];
//     }

//     const users = await User.find(filter).sort({ createdAt: -1 });
//     return res.json({ employees: users.map((u) => u.toSafeJSON()) });
//   } catch (err) {
//     console.error(err);
//     return res.status(500).json({ message: 'Failed to load employees' });
//   }
// });

// router.post('/', async (req, res) => {
//   try {
//     const body = req.body || {};
//     const displayName = String(body.fullName || body.name || '').trim();
//     const email = String(body.email || '').toLowerCase().trim();

//     if (!displayName || !email) {
//       return res.status(400).json({ message: 'Full name and email are required' });
//     }

//     const exists = await User.findOne({ email });
//     if (exists) {
//       return res.status(409).json({ message: 'Email already exists' });
//     }

//     const tempPassword = body.password
//       ? String(body.password)
//       : crypto.randomBytes(6).toString('hex');

//     const employeeId = String(body.employeeId || '').trim() || (await nextEmployeeId());

//     const user = await User.create({
//       employeeId,
//       name: displayName,
//       fullName: displayName,
//       email,
//       phone: String(body.phone || '').trim(),
//       department: String(body.department || '').trim(),
//       designation: String(body.designation || '').trim(),
//       isActive: body.isActive !== undefined ? Boolean(body.isActive) : true,
//       passwordHash: await bcrypt.hash(tempPassword, 10),
//       role: 'employee',
//       mustChangePassword: true,
//     });

//     let emailSent = false;
//     try {
//       await sendWelcomeEmail({
//         to: email,
//         fullName: displayName,
//         employeeId,
//         tempPassword,
//       });
//       emailSent = true;
//     } catch (mailErr) {
//       console.error('Welcome email failed:', mailErr?.message || mailErr);
//     }

//     return res.status(201).json({
//       employee: user.toSafeJSON(),
//       temporaryPassword: tempPassword,
//       emailSent,
//     });
//   } catch (err) {
//     console.error(err);
//     if (err?.code === 11000) {
//       return res.status(409).json({ message: 'Employee ID or email already exists' });
//     }
//     return res.status(500).json({ message: 'Failed to create employee' });
//   }
// });

// router.put('/:id', async (req, res) => {
//   try {
//     const body = req.body || {};
//     const user = await User.findOne({ _id: req.params.id, role: 'employee' });
//     if (!user) {
//       return res.status(404).json({ message: 'Employee not found' });
//     }

//     const displayName = String(body.fullName || body.name || user.fullName || user.name).trim();
//     user.name = displayName;
//     user.fullName = displayName;

//     if (body.email) {
//       const normalizedEmail = String(body.email).toLowerCase().trim();
//       const emailTaken = await User.findOne({
//         email: normalizedEmail,
//         _id: { $ne: user._id },
//       });
//       if (emailTaken) {
//         return res.status(409).json({ message: 'Email already exists' });
//       }
//       user.email = normalizedEmail;
//     }
//     if (body.employeeId !== undefined) {
//       user.employeeId = String(body.employeeId).trim();
//     }
//     if (body.phone !== undefined) {
//       user.phone = String(body.phone).trim();
//     }
//     if (body.department !== undefined) {
//       user.department = String(body.department).trim();
//     }
//     if (body.designation !== undefined) {
//       user.designation = String(body.designation).trim();
//     }
//     if (body.isActive !== undefined) {
//       user.isActive = Boolean(body.isActive);
//     }

//     await user.save();
//     return res.json({ employee: user.toSafeJSON() });
//   } catch (err) {
//     console.error(err);
//     if (err?.code === 11000) {
//       return res.status(409).json({ message: 'Employee ID or email already exists' });
//     }
//     return res.status(400).json({ message: 'Failed to update employee' });
//   }
// });

// router.patch('/:id/status', async (req, res) => {
//   try {
//     const { isActive } = req.body || {};
//     const user = await User.findOneAndUpdate(
//       { _id: req.params.id, role: 'employee' },
//       { isActive: Boolean(isActive) },
//       { new: true }
//     );
//     if (!user) {
//       return res.status(404).json({ message: 'Employee not found' });
//     }
//     return res.json({ employee: user.toSafeJSON() });
//   } catch (err) {
//     console.error(err);
//     return res.status(400).json({ message: 'Failed to update status' });
//   }
// });

// router.delete('/:id', async (req, res) => {
//   try {
//     const deleted = await User.findOneAndDelete({ _id: req.params.id, role: 'employee' });
//     if (!deleted) {
//       return res.status(404).json({ message: 'Employee not found' });
//     }
//     return res.json({ ok: true });
//   } catch (err) {
//     console.error(err);
//     return res.status(400).json({ message: 'Invalid employee ID' });
//   }
// });

// export default router;


import crypto from 'crypto';
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { sendWelcomeEmail } from '../utils/mailer.js';
import {
  validateBody,
  employeeCreateSchema,
  employeeUpdateSchema,
} from '../middleware/validate.js';

const router = Router();

router.use(requireAuth, requireRole('admin'));

async function nextEmployeeId() {
  const count = await User.countDocuments({ role: 'employee' });
  let candidate = `EMP-${String(count + 1).padStart(3, '0')}`;
  let offset = 1;

  while (await User.exists({ employeeId: candidate })) {
    candidate = `EMP-${String(count + 1 + offset).padStart(3, '0')}`;
    offset += 1;
  }

  return candidate;
}

router.get('/', async (req, res) => {
  try {
    const search = String(req.query.search || '').trim();
    const filter = { role: 'employee' };

    if (search) {
      const rx = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [
        { fullName: rx },
        { name: rx },
        { email: rx },
        { employeeId: rx },
        { department: rx },
      ];
    }

    const users = await User.find(filter).sort({ createdAt: -1 });
    return res.json({ employees: users.map((u) => u.toSafeJSON()) });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Failed to load employees' });
  }
});

router.post('/', validateBody(employeeCreateSchema), async (req, res) => {
  try {
    const body = req.validatedBody;
    const displayName = String(body.fullName || body.name || '').trim();
    const email = String(body.email).toLowerCase().trim();

    if (!displayName) {
      return res.status(400).json({ message: 'Full name is required' });
    }

    const exists = await User.findOne({ email });
    if (exists) {
      return res.status(409).json({ message: 'Email already exists' });
    }

    const tempPassword = body.password
      ? String(body.password)
      : crypto.randomBytes(6).toString('hex');

    const employeeId = String(body.employeeId || '').trim() || (await nextEmployeeId());

    const user = await User.create({
      employeeId,
      name: displayName,
      fullName: displayName,
      email,
      phone: String(body.phone || '').trim(),
      department: String(body.department || '').trim(),
      designation: String(body.designation || '').trim(),
      isActive: body.isActive !== undefined ? Boolean(body.isActive) : true,
      passwordHash: await bcrypt.hash(tempPassword, 10),
      role: 'employee',
      mustChangePassword: true,
    });

    let emailSent = false;
    try {
      await sendWelcomeEmail({
        to: email,
        fullName: displayName,
        employeeId,
        tempPassword,
      });
      emailSent = true;
    } catch (mailErr) {
      console.error('Welcome email failed:', mailErr?.message || mailErr);
    }

    return res.status(201).json({
      employee: user.toSafeJSON(),
      temporaryPassword: tempPassword,
      emailSent,
    });
  } catch (err) {
    console.error(err);
    if (err?.code === 11000) {
      return res.status(409).json({ message: 'Employee ID or email already exists' });
    }
    return res.status(500).json({ message: 'Failed to create employee' });
  }
});

router.put('/:id', validateBody(employeeUpdateSchema), async (req, res) => {
  try {
    const body = req.validatedBody;
    const user = await User.findOne({ _id: req.params.id, role: 'employee' });
    if (!user) {
      return res.status(404).json({ message: 'Employee not found' });
    }

    const displayName = String(body.fullName || body.name || user.fullName || user.name).trim();
    user.name = displayName;
    user.fullName = displayName;

    if (body.email) {
      const normalizedEmail = String(body.email).toLowerCase().trim();
      const emailTaken = await User.findOne({
        email: normalizedEmail,
        _id: { $ne: user._id },
      });
      if (emailTaken) {
        return res.status(409).json({ message: 'Email already exists' });
      }
      user.email = normalizedEmail;
    }
    if (body.employeeId !== undefined) {
      user.employeeId = String(body.employeeId).trim();
    }
    if (body.phone !== undefined) {
      user.phone = String(body.phone).trim();
    }
    if (body.department !== undefined) {
      user.department = String(body.department).trim();
    }
    if (body.designation !== undefined) {
      user.designation = String(body.designation).trim();
    }
    if (body.isActive !== undefined) {
      user.isActive = Boolean(body.isActive);
    }

    await user.save();
    return res.json({ employee: user.toSafeJSON() });
  } catch (err) {
    console.error(err);
    if (err?.code === 11000) {
      return res.status(409).json({ message: 'Employee ID or email already exists' });
    }
    return res.status(400).json({ message: 'Failed to update employee' });
  }
});

router.patch('/:id/status', async (req, res) => {
  try {
    const { isActive } = req.body || {};
    const user = await User.findOneAndUpdate(
      { _id: req.params.id, role: 'employee' },
      { isActive: Boolean(isActive) },
      { new: true }
    );
    if (!user) {
      return res.status(404).json({ message: 'Employee not found' });
    }
    return res.json({ employee: user.toSafeJSON() });
  } catch (err) {
    console.error(err);
    return res.status(400).json({ message: 'Failed to update status' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const deleted = await User.findOneAndDelete({ _id: req.params.id, role: 'employee' });
    if (!deleted) {
      return res.status(404).json({ message: 'Employee not found' });
    }
    return res.json({ ok: true });
  } catch (err) {
    console.error(err);
    return res.status(400).json({ message: 'Invalid employee ID' });
  }
});

export default router;
