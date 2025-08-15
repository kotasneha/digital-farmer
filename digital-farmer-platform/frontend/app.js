(() => {
  const $ = (sel, el = document) => el.querySelector(sel);
  const $$ = (sel, el = document) => Array.from(el.querySelectorAll(sel));

  const views = $$('.nav__link');
  const sections = $$('.view');
  const setView = (name) => {
    sections.forEach(s => s.classList.toggle('view--active', s.dataset.view === name));
    views.forEach(b => b.setAttribute('aria-current', b.dataset.view === name ? 'page' : 'false'));
    // Move focus to main for accessibility
    $('#main').focus();
    // Persist
    localStorage.setItem('view', name);
  };

  // Nav
  views.forEach(b => b.addEventListener('click', () => setView(b.dataset.view)));

  // Year
  $('#year').textContent = new Date().getFullYear();

  // Toast
  const toast = $('#toast');
  function showToast(msg) {
    toast.textContent = msg;
    toast.hidden = false;
    setTimeout(() => (toast.hidden = true), 2200);
  }

  // Auth
  const authArea = $('#auth-area');
  const accountInfo = $('#account-info');
  const currentUser = $('#current-user');

  function getToken() { return localStorage.getItem('token'); }
  function setToken(t) { localStorage.setItem('token', t); }
  function isAuthed() { return Boolean(getToken()); }
  function setAuthedUI(username) {
    if (username) currentUser.textContent = username;
    authArea.classList.toggle('hidden', isAuthed());
    accountInfo.classList.toggle('hidden', !isAuthed());
    $('#accountLink').textContent = isAuthed() ? 'Account ✓' : 'Account';
  }

  async function api(path, opts = {}) {
    const headers = { 'Content-Type': 'application/json', ...(opts.headers || {}) };
    const token = getToken();
    if (token) headers['Authorization'] = `Bearer ${token}`;
    const res = await fetch(path, { ...opts, headers });
    if (!res.ok) {
      let detail = 'Request failed';
      try { const t = await res.json(); detail = t.error || JSON.stringify(t); } catch {}
      throw new Error(detail);
    }
    return res.json();
  }

  // Register
  $('#form-register').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const payload = Object.fromEntries(fd.entries());
    try {
      await api('/api/auth/register', { method: 'POST', body: JSON.stringify(payload) });
      showToast('Account created. You can now log in.');
      e.target.reset();
    } catch (err) {
      showToast(err.message);
    }
  });

  // Login
  $('#form-login').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const payload = Object.fromEntries(fd.entries());
    try {
      const { token, user } = await api('/api/auth/login', { method: 'POST', body: JSON.stringify(payload) });
      setToken(token);
      setAuthedUI(user.username);
      showToast('Logged in!');
      setView('forum');
    } catch (err) {
      showToast(err.message);
    }
  });

  // Logout
  $('#btn-logout').addEventListener('click', () => {
    localStorage.removeItem('token');
    setAuthedUI();
    showToast('Logged out');
  });

  // Forum
  const postsEl = $('#posts');
  const postModal = $('#modal-post');
  const commentsModal = $('#modal-comments');
  const postDetailEl = $('#post-detail');
  const commentsEl = $('#comments');
  let openPostId = null;

  async function loadPosts() {
    postsEl.setAttribute('aria-busy', 'true');
    postsEl.innerHTML = '';
    try {
      const posts = await api('/api/posts');
      if (!posts.length) {
        postsEl.innerHTML = '<p class="muted">No posts yet. Be the first to ask a question!</p>';
      }
      for (const p of posts) {
        const art = document.createElement('article');
        art.setAttribute('role', 'listitem');
        art.innerHTML = `
          <h3>${escapeHtml(p.title)}</h3>
          <p>${escapeHtml(p.body)}</p>
          <p><small>by <strong>${escapeHtml(p.author)}</strong> • ${new Date(p.created_at).toLocaleString()} • ${p.comment_count} comments</small></p>
          <div class="actions">
            <button class="btn btn--primary" data-open="${p.id}">Open</button>
          </div>
        `;
        postsEl.appendChild(art);
      }
    } catch (err) {
      postsEl.innerHTML = `<p class="muted">Failed to load posts: ${escapeHtml(err.message)}</p>`;
    } finally {
      postsEl.setAttribute('aria-busy', 'false');
    }
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  postsEl.addEventListener('click', async (e) => {
    const id = e.target?.dataset?.open;
    if (!id) return;
    openPostId = id;
    await openComments(id);
  });

  async function openComments(id) {
    try {
      const posts = await api('/api/posts');
      const p = posts.find(x => String(x.id) === String(id));
      if (!p) return;
      postDetailEl.innerHTML = `
        <h3>${escapeHtml(p.title)}</h3>
        <p>${escapeHtml(p.body)}</p>
        <p><small>by <strong>${escapeHtml(p.author)}</strong> • ${new Date(p.created_at).toLocaleString()}</small></p>
      `;
      commentsEl.innerHTML = '';
      const comments = await api(`/api/posts/${id}/comments`);
      for (const c of comments) {
        const li = document.createElement('li');
        li.className = 'comment';
        li.innerHTML = `<p>${escapeHtml(c.body)}</p><p><small>by <strong>${escapeHtml(c.author)}</strong> • ${new Date(c.created_at).toLocaleString()}</small></p>`;
        commentsEl.appendChild(li);
      }
      commentsModal.showModal();
    } catch (err) {
      showToast(err.message);
    }
  }

  $('#form-comment').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const payload = Object.fromEntries(fd.entries());
    try {
      await api(`/api/posts/${openPostId}/comments`, {
        method: 'POST', body: JSON.stringify(payload)
      });
      e.target.reset();
      await openComments(openPostId);
      await loadPosts();
    } catch (err) {
      showToast(isAuthed() ? err.message : 'Login required to comment');
    }
  });

  // New Post
  $('#btn-new-post').addEventListener('click', () => {
    if (!isAuthed()) { showToast('Please login to post'); setView('account'); return; }
    postModal.showModal();
    $('#form-post input[name="title"]').focus();
  });
  $('#close-post').addEventListener('click', () => postModal.close());
  $('#form-post').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const payload = Object.fromEntries(fd.entries());
    try {
      await api('/api/posts', { method: 'POST', body: JSON.stringify(payload) });
      showToast('Post published');
      postModal.close();
      e.target.reset();
      await loadPosts();
    } catch (err) {
      showToast(isAuthed() ? err.message : 'Login required to post');
    }
  });

  // Events
  const eventsEl = $('#events');
  const eventModal = $('#modal-event');

  async function loadEvents() {
    eventsEl.setAttribute('aria-busy', 'true');
    eventsEl.innerHTML = '';
    try {
      const events = await api('/api/events');
      if (!events.length) {
        eventsEl.innerHTML = '<p class="muted">No events yet. Create one!</p>';
      }
      for (const ev of events) {
        const art = document.createElement('article');
        art.setAttribute('role', 'listitem');
        art.innerHTML = `
          <h3>${escapeHtml(ev.title)}</h3>
          <p>${escapeHtml(ev.description)}</p>
          <p><small>📍 ${escapeHtml(ev.location)} • 🗓 ${escapeHtml(ev.event_date)} • by <strong>${escapeHtml(ev.organizer)}</strong></small></p>
        `;
        eventsEl.appendChild(art);
      }
    } catch (err) {
      eventsEl.innerHTML = `<p class="muted">Failed to load events: ${escapeHtml(err.message)}</p>`;
    } finally {
      eventsEl.setAttribute('aria-busy', 'false');
    }
  }

  $('#btn-new-event').addEventListener('click', () => {
    if (!isAuthed()) { showToast('Please login to create events'); setView('account'); return; }
    eventModal.showModal();
    $('#form-event input[name="title"]').focus();
  });
  $('#close-event').addEventListener('click', () => eventModal.close());
  $('#form-event').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const payload = Object.fromEntries(fd.entries());
    try {
      await api('/api/events', { method: 'POST', body: JSON.stringify(payload) });
      showToast('Event created');
      eventModal.close();
      e.target.reset();
      await loadEvents();
      setView('events');
    } catch (err) {
      showToast(isAuthed() ? err.message : 'Login required to create events');
    }
  });

  $('#btn-refresh-posts').addEventListener('click', loadPosts);
  $('#btn-refresh-events').addEventListener('click', loadEvents);
  $('#close-comments').addEventListener('click', () => commentsModal.close());

  // Init
  setAuthedUI(localStorage.getItem('username') || '');
  setView(localStorage.getItem('view') || 'learn');
  loadPosts();
  loadEvents();
})();
