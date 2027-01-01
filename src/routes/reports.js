import { Router } from 'express';
import Attendance from '../models/Attendance.js';
import User from '../models/User.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();

router.get('/attendance', requireAuth, requireRole('admin'), async (req, res) => {
  try {
    const employeeId = String(req.query.employeeId || '');
    const month = String(req.query.month || ''); // YYYY-MM

    if (!employeeId || !/^\d{4}-\d{2}$/.test(month)) {
      return res.status(400).json({ message: 'employeeId and month (YYYY-MM) are required' });
    }

    const employee = await User.findById(employeeId);
    if (!employee) {
      return res.status(404).json({ message: 'Employee not found' });
    }

    const records = await Attendance.find({
      userId: employee._id,
      date: new RegExp(`^${month}`),
    }).sort({ date: -1 });

    let monthlyTotalMs = 0;

    const days = records.map((rec) => {
      let dayMs = 0;
      const sessions = (rec.sessions || []).map((s, idx) => {
        const start = new Date(s.checkIn).getTime();
        const end = s.checkOut ? new Date(s.checkOut).getTime() : Date.now();
        if (end > start) {
          dayMs += end - start;
        }
        return {
          _id: s._id?.toString() || `${rec.date}-${idx}`,
          checkIn: s.checkIn,
          checkOut: s.checkOut,
        };
      });

      monthlyTotalMs += dayMs;
      return {
        date: rec.date,
        totalHours: dayMs / (1000 * 60 * 60),
        sessions,
      };
    });

    return res.json({
      employee: employee.toSafeJSON(),
      month,
      totalHours: monthlyTotalMs / (1000 * 60 * 60),
      days,
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Failed to generate report' });
  }
});

export default router;
