const express = require('express');
const db = require('../db');
const { authRequired } = require('../middleware/auth');

const router = express.Router();

// List posts with author and comment count
router.get('/', (req, res) => {
  const posts = db.prepare(`
    SELECT p.id, p.title, p.body, p.created_at,
           u.username AS author,
           (SELECT COUNT(*) FROM comments c WHERE c.post_id = p.id) AS comment_count
    FROM posts p
    JOIN users u ON u.id = p.user_id
    ORDER BY p.created_at DESC
    LIMIT 100
  `).all();
  res.json(posts);
});

// Create post (auth)
router.post('/', authRequired, (req, res) => {
  const { title, body } = req.body || {};
  if (!title || !body) return res.status(400).json({ error: 'title and body required' });
  if (title.length > 150) return res.status(400).json({ error: 'title too long (max 150 chars)' });
  const stmt = db.prepare('INSERT INTO posts (user_id, title, body) VALUES (?, ?, ?)');
  const info = stmt.run(req.user.id, String(title).trim(), String(body).trim());
  const post = db.prepare(`
    SELECT p.id, p.title, p.body, p.created_at, u.username AS author, 0 as comment_count
    FROM posts p JOIN users u ON u.id = p.user_id WHERE p.id = ?
  `).get(info.lastInsertRowid);
  res.status(201).json(post);
});

// Get comments for a post
router.get('/:id/comments', (req, res) => {
  const { id } = req.params;
  const post = db.prepare('SELECT id FROM posts WHERE id = ?').get(id);
  if (!post) return res.status(404).json({ error: 'Post not found' });
  const comments = db.prepare(`
    SELECT c.id, c.body, c.created_at, u.username AS author
    FROM comments c JOIN users u ON u.id = c.user_id
    WHERE c.post_id = ?
    ORDER BY c.created_at ASC
  `).all(id);
  res.json(comments);
});

// Add comment to a post (auth)
router.post('/:id/comments', authRequired, (req, res) => {
  const { id } = req.params;
  const { body } = req.body || {};
  if (!body) return res.status(400).json({ error: 'body required' });
  const post = db.prepare('SELECT id FROM posts WHERE id = ?').get(id);
  if (!post) return res.status(404).json({ error: 'Post not found' });
  const info = db.prepare('INSERT INTO comments (post_id, user_id, body) VALUES (?, ?, ?)')
                 .run(id, req.user.id, String(body).trim());
  const comment = db.prepare(`
    SELECT c.id, c.body, c.created_at, u.username AS author
    FROM comments c JOIN users u ON u.id = c.user_id WHERE c.id = ?
  `).get(info.lastInsertRowid);
  res.status(201).json(comment);
});

module.exports = router;
