const express = require('express');
const db = require('../db');
const { authRequired } = require('../middleware/auth');

const router = express.Router();

// List upcoming events (ascending by event_date)
router.get('/', (req, res) => {
  const events = db.prepare(`
    SELECT e.id, e.title, e.description, e.event_date, e.location, e.created_at, u.username AS organizer
    FROM events e JOIN users u ON u.id = e.user_id
    ORDER BY e.event_date ASC
    LIMIT 200
  `).all();
  res.json(events);
});

// Create event
router.post('/', authRequired, (req, res) => {
  const { title, description, event_date, location } = req.body || {};
  if (!title || !description || !event_date || !location) {
    return res.status(400).json({ error: 'title, description, event_date (YYYY-MM-DD), location required' });
  }
  // Basic validation of date
  if (!/^\d{4}-\d{2}-\d{2}$/.test(event_date)) {
    return res.status(400).json({ error: 'event_date must be YYYY-MM-DD' });
  }
  const info = db.prepare(`
    INSERT INTO events (user_id, title, description, event_date, location)
    VALUES (?, ?, ?, ?, ?)
  `).run(req.user.id, String(title).trim(), String(description).trim(), event_date, String(location).trim());
  const event = db.prepare(`
    SELECT e.id, e.title, e.description, e.event_date, e.location, e.created_at, u.username AS organizer
    FROM events e JOIN users u ON u.id = e.user_id
    WHERE e.id = ?
  `).get(info.lastInsertRowid);
  res.status(201).json(event);
});

module.exports = router;
