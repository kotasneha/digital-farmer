# Digital Farmer Education & Engagement Platform (MVP)

This is a minimal, mobile‑first, accessible web app with:
- Forum (posts + comments)
- Events (create + list)
- Auth (register/login with JWT)
- Secure backend (parameterized queries, rate‑limit, Helmet)
- SQLite database (no setup)

## Prereqs
- [Node.js](https://nodejs.org) 18+ installed

## 1) Install
```bash
cd server
npm install
```

## 2) Run the app
```bash
# (optional) set a stronger JWT secret
# Linux/macOS: export JWT_SECRET="change-me"
# Windows (Powershell): setx JWT_SECRET "change-me"

npm start
```

Open http://localhost:3000 in your browser.

## 3) Use it
1. Go to **Account** → Register, then Login.
2. Create a **New Post** in Forum; add **Comments**.
3. Create an **Event** with title, description, date, and location.

## Project structure
```
digital-farmer-platform/
  server/               # Node/Express API
    data.sqlite         # auto-created database
    routes/             # auth, posts, events endpoints
    middleware/         # auth middleware (JWT)
    db.js               # SQLite setup
    server.js           # server entry
    package.json
  frontend/             # HTML/CSS/JS (mobile-first, accessible)
    index.html
    styles.css
    app.js
```

## Security notes
- All DB writes use parameter binding (prevents SQL injection)
- Rate limiting on `/api/*`
- Helmet sets safe HTTP headers
- JWT tokens are stored in `localStorage` (simple demo). For production, prefer HTTP-only SameSite cookies.

## Accessibility
- Semantic headings, labels, and ARIA live regions
- Keyboard focus management
- Skip link for fast navigation
```

