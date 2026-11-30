const express = require('express');
const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const path = require('path');

const app = express();
const db = new Database('social.db');
const SECRET = process.env.JWT_SECRET || 'change-me-in-production';
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

db.exec(`
CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY, name TEXT NOT NULL, username TEXT UNIQUE NOT NULL, password TEXT NOT NULL, bio TEXT DEFAULT '');
CREATE TABLE IF NOT EXISTS posts(id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL, content TEXT NOT NULL, created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS comments(id INTEGER PRIMARY KEY, post_id INTEGER NOT NULL, user_id INTEGER NOT NULL, content TEXT NOT NULL, created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS likes(user_id INTEGER, post_id INTEGER, PRIMARY KEY(user_id, post_id));
CREATE TABLE IF NOT EXISTS follows(follower_id INTEGER, following_id INTEGER, PRIMARY KEY(follower_id, following_id));
`);

const sign = u => jwt.sign({ id: u.id, username: u.username }, SECRET, { expiresIn: '7d' });
const verify = req => jwt.verify((req.headers.authorization || '').replace('Bearer ', ''), SECRET);
const auth = (req, res, next) => { try { req.user = verify(req); next(); } catch { res.status(401).json({ error: 'Please log in first.' }); } };
const opt = (req, res, next) => { try { req.user = verify(req); } catch { req.user = { id: 0 }; } next(); };

const POSTS = `SELECT p.id, p.content, p.created_at, u.username, u.name,
  (SELECT COUNT(*) FROM likes l WHERE l.post_id=p.id) likes,
  (SELECT COUNT(*) FROM comments c WHERE c.post_id=p.id) comments,
  EXISTS(SELECT 1 FROM likes l WHERE l.post_id=p.id AND l.user_id=@me) liked
  FROM posts p JOIN users u ON u.id=p.user_id`;
const clean = (s, max) => String(s || '').trim().slice(0, max);

// ---- Auth ----
app.post('/api/register', (req, res) => {
  const name = clean(req.body.name, 50), username = clean(req.body.username, 20).toLowerCase(), pw = req.body.password || '';
  if (!name || !/^[a-z0-9_]{3,20}$/.test(username) || pw.length < 6)
    return res.status(400).json({ error: 'Enter a name, a username (3-20 letters, numbers or _) and a password of 6+ characters.' });
  try {
    const r = db.prepare('INSERT INTO users(name,username,password) VALUES(?,?,?)').run(name, username, bcrypt.hashSync(pw, 10));
    res.json({ token: sign({ id: r.lastInsertRowid, username }), username });
  } catch { res.status(409).json({ error: 'That username is taken.' }); }
});

app.post('/api/login', (req, res) => {
  const u = db.prepare('SELECT * FROM users WHERE username=?').get(clean(req.body.username, 20).toLowerCase());
  if (!u || !bcrypt.compareSync(req.body.password || '', u.password)) return res.status(401).json({ error: 'Wrong username or password.' });
  res.json({ token: sign(u), username: u.username });
});

// ---- Posts ----
app.get('/api/feed', opt, (req, res) => {
  const where = req.query.scope === 'following' && req.user.id
    ? 'WHERE p.user_id=@me OR p.user_id IN (SELECT following_id FROM follows WHERE follower_id=@me)' : '';
  res.json(db.prepare(`${POSTS} ${where} ORDER BY p.id DESC LIMIT 50`).all({ me: req.user.id }));
});

app.post('/api/posts', auth, (req, res) => {
  const content = clean(req.body.content, 280);
  if (!content) return res.status(400).json({ error: 'Write something first.' });
  const r = db.prepare('INSERT INTO posts(user_id,content) VALUES(?,?)').run(req.user.id, content);
  res.json(db.prepare(`${POSTS} WHERE p.id=@id`).get({ me: req.user.id, id: r.lastInsertRowid }));
});

app.delete('/api/posts/:id', auth, (req, res) => {
  const r = db.prepare('DELETE FROM posts WHERE id=? AND user_id=?').run(req.params.id, req.user.id);
  if (r.changes) { db.prepare('DELETE FROM comments WHERE post_id=?').run(req.params.id); db.prepare('DELETE FROM likes WHERE post_id=?').run(req.params.id); }
  res.json({ deleted: r.changes > 0 });
});

app.post('/api/posts/:id/like', auth, (req, res) => {
  if (!db.prepare('SELECT 1 FROM posts WHERE id=?').get(req.params.id)) return res.status(404).json({ error: 'Post not found.' });
  const del = db.prepare('DELETE FROM likes WHERE user_id=? AND post_id=?').run(req.user.id, req.params.id);
  if (!del.changes) db.prepare('INSERT INTO likes(user_id,post_id) VALUES(?,?)').run(req.user.id, req.params.id);
  res.json({ liked: !del.changes, likes: db.prepare('SELECT COUNT(*) c FROM likes WHERE post_id=?').get(req.params.id).c });
});

// ---- Comments ----
app.get('/api/posts/:id/comments', (req, res) => {
  res.json(db.prepare('SELECT c.id,c.content,c.created_at,u.username,u.name FROM comments c JOIN users u ON u.id=c.user_id WHERE c.post_id=? ORDER BY c.id').all(req.params.id));
});

app.post('/api/posts/:id/comments', auth, (req, res) => {
  const content = clean(req.body.content, 200);
  if (!content) return res.status(400).json({ error: 'Write a comment first.' });
  if (!db.prepare('SELECT 1 FROM posts WHERE id=?').get(req.params.id)) return res.status(404).json({ error: 'Post not found.' });
  db.prepare('INSERT INTO comments(post_id,user_id,content) VALUES(?,?,?)').run(req.params.id, req.user.id, content);
  res.json({ ok: true });
});

// ---- Users, profiles, follows ----
app.get('/api/users', opt, (req, res) => {
  res.json(db.prepare(`SELECT u.username,u.name,
    EXISTS(SELECT 1 FROM follows f WHERE f.follower_id=@me AND f.following_id=u.id) is_following
    FROM users u WHERE u.id!=@me AND (u.username LIKE @q OR u.name LIKE @q) ORDER BY u.id DESC LIMIT 8`)
    .all({ me: req.user.id, q: `%${req.query.q || ''}%` }));
});

app.get('/api/users/:username', opt, (req, res) => {
  const u = db.prepare('SELECT id,name,username,bio FROM users WHERE username=?').get(req.params.username.toLowerCase());
  if (!u) return res.status(404).json({ error: 'User not found.' });
  const n = sql => db.prepare(sql).get(u.id).c;
  res.json({
    user: { name: u.name, username: u.username, bio: u.bio },
    followers: n('SELECT COUNT(*) c FROM follows WHERE following_id=?'),
    following: n('SELECT COUNT(*) c FROM follows WHERE follower_id=?'),
    is_following: !!db.prepare('SELECT 1 FROM follows WHERE follower_id=? AND following_id=?').get(req.user.id, u.id),
    posts: db.prepare(`${POSTS} WHERE p.user_id=@uid ORDER BY p.id DESC`).all({ me: req.user.id, uid: u.id })
  });
});

app.post('/api/users/:username/follow', auth, (req, res) => {
  const u = db.prepare('SELECT id FROM users WHERE username=?').get(req.params.username.toLowerCase());
  if (!u) return res.status(404).json({ error: 'User not found.' });
  if (u.id === req.user.id) return res.status(400).json({ error: 'You cannot follow yourself.' });
  const del = db.prepare('DELETE FROM follows WHERE follower_id=? AND following_id=?').run(req.user.id, u.id);
  if (!del.changes) db.prepare('INSERT INTO follows(follower_id,following_id) VALUES(?,?)').run(req.user.id, u.id);
  res.json({ following: !del.changes });
});

app.put('/api/me', auth, (req, res) => {
  const name = clean(req.body.name, 50);
  if (!name) return res.status(400).json({ error: 'Name cannot be empty.' });
  db.prepare('UPDATE users SET name=?, bio=? WHERE id=?').run(name, clean(req.body.bio, 160), req.user.id);
  res.json({ ok: true });
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`Social app running at http://localhost:${PORT}`));
