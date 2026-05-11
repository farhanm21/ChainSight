const express = require('express');
const { getNotifications, markRead, addNotification } = require('../utils/sqsConsumer');

const router = express.Router();

// GET /api/v1/notifications — list notifications (polled by React dashboard)
router.get('/', (req, res) => {
  const { limit = 50, unread } = req.query;
  const data = getNotifications({ limit: parseInt(limit), unreadOnly: unread === 'true' });
  res.json({ data, total: data.length, unreadCount: getNotifications({ unreadOnly: true }).length });
});

// PATCH /api/v1/notifications/:id/read
router.patch('/:id/read', (req, res) => {
  markRead(req.params.id);
  res.json({ success: true });
});

// POST /api/v1/notifications/test — inject a test notification (dev only)
router.post('/test', (req, res) => {
  if (process.env.NODE_ENV === 'production') return res.status(403).json({ error: 'Not available in production' });
  const { v4: uuidv4 } = require('uuid');
  const notification = {
    id: uuidv4(), eventType: req.body.eventType || 'TEST',
    severity: req.body.severity || 'INFO',
    title: req.body.title || 'Test notification',
    message: req.body.message || 'This is a test',
    payload: req.body, read: false,
    createdAt: new Date().toISOString(),
  };
  addNotification(notification);
  res.status(201).json({ data: notification });
});

// GET /api/v1/notifications/stats
router.get('/stats', (req, res) => {
  const all = getNotifications({ limit: 200 });
  const bySeverity = all.reduce((acc, n) => {
    acc[n.severity] = (acc[n.severity] || 0) + 1; return acc;
  }, {});
  const byType = all.reduce((acc, n) => {
    acc[n.eventType] = (acc[n.eventType] || 0) + 1; return acc;
  }, {});
  res.json({ data: { total: all.length, unread: all.filter(n => !n.read).length, bySeverity, byType } });
});

module.exports = router;
