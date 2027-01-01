import { Router } from 'express';
import Attendance from '../models/Attendance.js';
import User from '../models/User.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();
const TIMEZONE = process.env.APP_TIMEZONE || 'Asia/Colombo';

function todayKey() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

function calcTotalHours(sessions = []) {
  const now = Date.now();
  const totalMs = sessions.reduce((sum, s) => {
    const start = new Date(s.checkIn).getTime();
    const end = s.checkOut ? new Date(s.checkOut).getTime() : now;
    return end > start ? sum + (end - start) : sum;
  }, 0);
  return Number((totalMs / (1000 * 60 * 60)).toFixed(2));
}

function flattenHistoryRecords(docs = []) {
  const rows = [];
  for (const doc of docs) {
    const sessions = doc.sessions || [];
    if (sessions.length === 0) continue;

    sessions.forEach((s, idx) => {
      const start = new Date(s.checkIn).getTime();
      const endMs = s.checkOut ? new Date(s.checkOut).getTime() : null;
      const durationMinutes =
        endMs && endMs > start ? Math.round((endMs - start) / (1000 * 60)) : 0;

      rows.push({
        _id: s._id ? `${doc._id}-${s._id}` : `${doc._id}-${idx}`,
        attendanceId: doc._id,
        date: doc.date,
        checkIn: s.checkIn,
        checkOut: s.checkOut || null,
        durationMinutes,
      });
    });
  }
  return rows;
}

router.post('/check-in', requireAuth, async (req, res) => {
  try {
    if (req.user.isActive === false) {
      return res.status(403).json({ message: 'Account is inactive' });
    }

    const date = todayKey();
    let doc = await Attendance.findOne({ userId: req.user._id, date });

    if (!doc) {
      doc = await Attendance.create({
        userId: req.user._id,
        date,
        sessions: [{ checkIn: new Date(), checkOut: null }],
      });
      return res.status(201).json({ attendance: doc });
    }

    const last = doc.sessions[doc.sessions.length - 1];
    if (last && last.checkOut === null) {
      return res.status(409).json({ message: 'Already checked in' });
    }

    doc.sessions.push({ checkIn: new Date(), checkOut: null });
    await doc.save();
    return res.json({ attendance: doc });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Check-in failed' });
  }
});

router.post('/check-out', requireAuth, async (req, res) => {
  try {
    const date = todayKey();
    const doc = await Attendance.findOne({ userId: req.user._id, date });
    if (!doc || doc.sessions.length === 0) {
      return res.status(400).json({ message: 'No active check-in found' });
    }

    const last = doc.sessions[doc.sessions.length - 1];
    if (last.checkOut !== null) {
      return res.status(400).json({ message: 'Already checked out' });
    }

    last.checkOut = new Date();
    await doc.save();
    return res.json({ attendance: doc });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Check-out failed' });
  }
});

router.get('/today', requireAuth, async (req, res) => {
  try {
    const date = todayKey();
    const attendance = await Attendance.findOne({ userId: req.user._id, date });
    const sessions = attendance?.sessions || [];
    const last = sessions[sessions.length - 1] || null;
    const activeSession = last && last.checkOut === null ? last : null;

    return res.json({
      date,
      isCheckedIn: Boolean(activeSession),
      activeSession,
      totalHours: calcTotalHours(sessions),
      sessions,
      attendance,
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Failed to load today attendance' });
  }
});

async function handleHistory(req, res) {
  try {
    const month = String(req.query.month || '').trim();
    const filter = { userId: req.user._id };

    if (month) {
      if (!/^\d{4}-\d{2}$/.test(month)) {
        return res.status(400).json({ message: 'Invalid month format (use YYYY-MM)' });
      }
      filter.date = new RegExp(`^${month}`);
    }

    const docs = await Attendance.find(filter).sort({ date: -1 });
    const records = flattenHistoryRecords(docs);
    const dailyRecords = docs.map((d) => ({
      _id: d._id,
      date: d.date,
      sessions: d.sessions,
      totalHours: calcTotalHours(d.sessions),
    }));

    return res.json({ records, history: records, dailyRecords });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Failed to load attendance history' });
  }
}

router.get('/me', requireAuth, handleHistory);
router.get('/history', requireAuth, handleHistory);

router.get('/summary', requireAuth, requireRole('admin'), async (req, res) => {
  try {
    const date = String(req.query.date || todayKey()).trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return res.status(400).json({ message: 'Invalid date format (use YYYY-MM-DD)' });
    }

    const users = await User.find({ role: 'employee' })
      .select('name fullName employeeId department email role isActive')
      .sort({ fullName: 1, name: 1 });

    const records = await Attendance.find({ date });
    const byUser = new Map(records.map((r) => [r.userId.toString(), r]));

    const rows = users.map((u) => {
      const rec = byUser.get(u._id.toString());
      const sessions = rec?.sessions || [];
      const active = sessions.some((s) => s.checkOut === null);
      const displayName = u.fullName || u.name;

      return {
        userId: u._id.toString(),
        employeeId: u.employeeId || `EMP-${u._id.toString().slice(-4).toUpperCase()}`,
        name: displayName,
        fullName: displayName,
        department: u.department || '',
        email: u.email,
        isActive: u.isActive !== false,
        date,
        status: active ? 'checked-in' : sessions.length > 0 ? 'completed' : 'absent',
        totalHours: calcTotalHours(sessions),
        sessions,
      };
    });

    return res.json({ date, rows });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Failed to load attendance summary' });
  }
});

export default router;
