// import { Router } from 'express';
// import bcrypt from 'bcryptjs';
// import jwt from 'jsonwebtoken';
// import User from '../models/User.js';
// import { requireAuth } from '../middleware/auth.js';

// const router = Router();

// router.post('/login', async (req, res) => {
//   try {
//     const { email, password } = req.body || {};
//     if (!email || !password) {
//       return res.status(400).json({ message: 'Email and password are required' });
//     }

//     const user = await User.findOne({ email: String(email).toLowerCase().trim() });
//     if (!user) {
//       return res.status(401).json({ message: 'Invalid email or password' });
//     }

//     if (user.isActive === false) {
//       return res.status(403).json({ message: 'Your account is deactivated. Contact Admin.' });
//     }

//     const ok = await bcrypt.compare(String(password), user.passwordHash);
//     if (!ok) {
//       return res.status(401).json({ message: 'Invalid email or password' });
//     }

//     const token = jwt.sign(
//       { sub: user._id.toString(), role: user.role },
//       process.env.JWT_SECRET,
//       { expiresIn: '7d' }
//     );

//     return res.json({ token, user: user.toSafeJSON() });
//   } catch (err) {
//     console.error(err);
//     return res.status(500).json({ message: 'Login failed' });
//   }
// });

// router.get('/me', requireAuth, (req, res) => {
//   return res.json({ user: req.user.toSafeJSON() });
// });

// router.post('/change-password', requireAuth, async (req, res) => {
//   try {
//     const { currentPassword, newPassword } = req.body || {};
//     if (!currentPassword || !newPassword || String(newPassword).length < 6) {
//       return res.status(400).json({ message: 'New password must be at least 6 characters' });
//     }

//     if (String(currentPassword) === String(newPassword)) {
//       return res.status(400).json({
//         message: 'New password must be different from the current password',
//       });
//     }

//     const ok = await bcrypt.compare(String(currentPassword), req.user.passwordHash);
//     if (!ok) {
//       return res.status(401).json({ message: 'Current password is incorrect' });
//     }

//     req.user.passwordHash = await bcrypt.hash(String(newPassword), 10);
//     req.user.mustChangePassword = false;
//     await req.user.save();

//     return res.json({ user: req.user.toSafeJSON() });
//   } catch (err) {
//     console.error(err);
//     return res.status(500).json({ message: 'Failed to change password' });
//   }
// });

// export default router;


import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { requireAuth } from '../middleware/auth.js';
import {
  validateBody,
  loginBodySchema,
  changePasswordBodySchema,
} from '../middleware/validate.js';

const router = Router();

router.post('/login', validateBody(loginBodySchema), async (req, res) => {
  try {
    const { email, password } = req.validatedBody;

    const user = await User.findOne({ email: String(email).toLowerCase().trim() });
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    if (user.isActive === false) {
      return res.status(403).json({
        message: 'Your account is deactivated. Contact Admin.',
      });
    }

    const ok = await bcrypt.compare(String(password), user.passwordHash);
    if (!ok) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const token = jwt.sign(
      { sub: user._id.toString(), role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    return res.json({ token, user: user.toSafeJSON() });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Login failed' });
  }
});

router.get('/me', requireAuth, (req, res) => {
  return res.json({ user: req.user.toSafeJSON() });
});

router.post(
  '/change-password',
  requireAuth,
  validateBody(changePasswordBodySchema),
  async (req, res) => {
    try {
      const { currentPassword, newPassword } = req.validatedBody;

      if (String(currentPassword) === String(newPassword)) {
        return res.status(400).json({
          message: 'New password must be different from the current password',
        });
      }

      const ok = await bcrypt.compare(String(currentPassword), req.user.passwordHash);
      if (!ok) {
        return res.status(401).json({ message: 'Current password is incorrect' });
      }

      req.user.passwordHash = await bcrypt.hash(String(newPassword), 10);
      req.user.mustChangePassword = false;
      await req.user.save();

      return res.json({
        message: 'Password changed successfully',
        user: req.user.toSafeJSON(),
      });
    } catch (err) {
      console.error(err);
      return res.status(500).json({ message: 'Failed to change password' });
    }
  }
);

export default router;
