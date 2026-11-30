const $ = s => document.querySelector(s);
const app = $('#app');
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const S = { get token() { return localStorage.token || ''; }, get me() { return localStorage.me || ''; } };
const ini = n => n.split(' ').filter(Boolean).map(w => w[0]).slice(0, 2).join('').toUpperCase();
const when = s => new Date(s + 'Z').toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
let tab = 'following';

function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('show'); setTimeout(() => t.classList.remove('show'), 2200); }

async function api(url, opts = {}) {
  const res = await fetch(url, {
    ...opts,
    headers: { 'Content-Type': 'application/json', ...(S.token && { Authorization: 'Bearer ' + S.token }) },
    body: opts.body && JSON.stringify(opts.body)
  });
  const d = await res.json();
  if (!res.ok) throw new Error(d.error || 'Something went wrong.');
  return d;
}

function nav() {
  $('#nav').innerHTML = S.token
    ? `<a href="#/">Home</a><a href="#/u/${S.me}">My profile</a><button id="out">Log out</button>`
    : `<a href="#/login">Log in</a><a href="#/register">Sign up</a>`;
  const o = $('#out');
  if (o) o.onclick = () => { localStorage.clear(); location.hash = '#/'; route(); };
}

const postHTML = p => `
<article class="post" data-id="${p.id}">
  <div class="avatar">${esc(ini(p.name))}</div>
  <div class="body">
    <div class="meta"><a href="#/u/${esc(p.username)}"><strong>${esc(p.name)}</strong> <span class="muted">@${esc(p.username)}</span></a><span class="muted">${when(p.created_at)}</span></div>
    <p>${esc(p.content)}</p>
    <div class="actions">
      <button class="act ${p.liked ? 'on' : ''}" data-like>${p.liked ? 'Liked' : 'Like'} (${p.likes})</button>
      <button class="act" data-cm>Comments (${p.comments})</button>
      ${p.username === S.me ? '<button class="act" data-del>Delete</button>' : ''}
    </div>
    <div class="comments" hidden></div>
  </div>
</article>`;

function bindPosts(box, reload) {
  box.querySelectorAll('.post').forEach(el => {
    const id = el.dataset.id, cbox = el.querySelector('.comments');
    el.querySelector('[data-like]').onclick = async e => {
      if (!S.token) return toast('Log in to like posts');
      try { const r = await api(`/api/posts/${id}/like`, { method: 'POST' });
        e.target.textContent = `${r.liked ? 'Liked' : 'Like'} (${r.likes})`; e.target.classList.toggle('on', r.liked);
      } catch (err) { toast(err.message); }
    };
    const del = el.querySelector('[data-del]');
    if (del) del.onclick = async () => { if (confirm('Delete this post?')) { await api('/api/posts/' + id, { method: 'DELETE' }); reload(); } };
    const loadComments = async () => {
      const list = await api(`/api/posts/${id}/comments`);
      cbox.innerHTML = (list.length ? list.map(c => `<div class="comment"><a href="#/u/${esc(c.username)}"><strong>${esc(c.name)}</strong></a> ${esc(c.content)}</div>`).join('') : '<p class="muted">No comments yet.</p>') +
        (S.token ? '<div class="right"><input placeholder="Write a comment" maxlength="200"><button class="btn sm">Reply</button></div>' : '');
      const inp = cbox.querySelector('input');
      if (inp) cbox.querySelector('button').onclick = async () => {
        try { await api(`/api/posts/${id}/comments`, { method: 'POST', body: { content: inp.value } });
          await loadComments(); const b = el.querySelector('[data-cm]'); b.textContent = `Comments (${+b.textContent.match(/\d+/)[0] + 1})`;
        } catch (err) { toast(err.message); }
      };
    };
    el.querySelector('[data-cm]').onclick = async () => { cbox.hidden = !cbox.hidden; if (!cbox.hidden) loadComments(); };
  });
}

async function home() {
  if (!S.token) tab = 'all';
  app.innerHTML = `<div class="layout"><section>
    ${S.token ? `<div class="compose"><textarea id="txt" rows="3" maxlength="280" placeholder="What is on your mind?"></textarea>
      <div class="right"><span class="muted" id="cnt">0 / 280</span><button class="btn" id="post">Post</button></div></div>
      <div class="tabs"><button class="tab" data-t="following">Following</button><button class="tab" data-t="all">Everyone</button></div>`
      : `<div class="panel" style="margin-bottom:14px"><h3>Welcome to Circle</h3><p class="muted">Log in or sign up to post, follow people and join conversations.</p></div>`}
    <div id="posts"></div></section>
    <aside class="panel"><h3>People</h3><input id="find" placeholder="Search people" style="margin-bottom:8px"><div id="people"></div></aside></div>`;
  const load = async () => {
    const list = await api('/api/feed?scope=' + tab);
    $('#posts').innerHTML = list.length ? list.map(postHTML).join('') : '<p class="muted">Nothing here yet. Follow people or write the first post.</p>';
    bindPosts($('#posts'), load);
    document.querySelectorAll('.tab').forEach(t => t.classList.toggle('on', t.dataset.t === tab));
  };
  document.querySelectorAll('.tab').forEach(t => t.onclick = () => { tab = t.dataset.t; load(); });
  if (S.token) {
    $('#txt').oninput = e => $('#cnt').textContent = `${e.target.value.length} / 280`;
    $('#post').onclick = async () => { try { await api('/api/posts', { method: 'POST', body: { content: $('#txt').value } }); $('#txt').value = ''; $('#cnt').textContent = '0 / 280'; load(); } catch (e) { toast(e.message); } };
  }
  const people = async q => {
    const us = await api('/api/users?q=' + encodeURIComponent(q || ''));
    $('#people').innerHTML = us.length ? us.map(u => `<div class="row"><a href="#/u/${esc(u.username)}"><span class="avatar">${esc(ini(u.name))}</span><span><strong>${esc(u.name)}</strong><br><span class="muted">@${esc(u.username)}</span></span></a>
      ${S.token ? `<button class="btn sm ${u.is_following ? 'ghost' : ''}" data-f="${esc(u.username)}">${u.is_following ? 'Following' : 'Follow'}</button>` : ''}</div>`).join('') : '<p class="muted">No people found.</p>';
    document.querySelectorAll('[data-f]').forEach(b => b.onclick = async () => { await api(`/api/users/${b.dataset.f}/follow`, { method: 'POST' }); people($('#find').value); load(); });
  };
  $('#find').oninput = e => people(e.target.value);
  load(); people('');
}

async function profile(username) {
  try {
    const d = await api('/api/users/' + username), own = d.user.username === S.me;
    app.innerHTML = `<div class="panel profile"><div class="avatar big">${esc(ini(d.user.name))}</div><div style="flex:1;min-width:200px">
      <h1 style="margin:0">${esc(d.user.name)}</h1><div class="muted">@${esc(d.user.username)}</div>
      <p>${d.user.bio ? esc(d.user.bio) : '<span class="muted">No bio yet.</span>'}</p>
      <div class="stats"><span><strong>${d.posts.length}</strong> posts</span><span><strong>${d.followers}</strong> followers</span><span><strong>${d.following}</strong> following</span></div>
      ${own ? '<button class="btn ghost sm" id="edit">Edit profile</button>' : S.token ? `<button class="btn sm ${d.is_following ? 'ghost' : ''}" id="fol">${d.is_following ? 'Following' : 'Follow'}</button>` : ''}
      </div></div><div id="edit-box"></div><div id="posts">${d.posts.length ? d.posts.map(postHTML).join('') : '<p class="muted">No posts yet.</p>'}</div>`;
    bindPosts($('#posts'), () => profile(username));
    const f = $('#fol'); if (f) f.onclick = async () => { await api(`/api/users/${username}/follow`, { method: 'POST' }); profile(username); };
    const e = $('#edit'); if (e) e.onclick = () => {
      $('#edit-box').innerHTML = `<form class="box panel" id="ef" style="margin-bottom:14px"><input name="name" value="${esc(d.user.name)}" required maxlength="50"><textarea name="bio" rows="3" maxlength="160" placeholder="Short bio">${esc(d.user.bio || '')}</textarea><button class="btn">Save changes</button></form>`;
      $('#ef').onsubmit = async ev => { ev.preventDefault(); try { await api('/api/me', { method: 'PUT', body: Object.fromEntries(new FormData(ev.target)) }); profile(username); } catch (er) { toast(er.message); } };
    };
  } catch (e) { app.innerHTML = `<p>${esc(e.message)}</p>`; }
}

function authForm(mode) {
  const reg = mode === 'register';
  app.innerHTML = `<h1>${reg ? 'Create account' : 'Log in'}</h1><form class="box" id="f">
    ${reg ? '<input name="name" placeholder="Full name" required maxlength="50">' : ''}
    <input name="username" placeholder="Username" required maxlength="20">
    <input name="password" type="password" placeholder="Password (6+ characters)" required minlength="6">
    <button class="btn">${reg ? 'Sign up' : 'Log in'}</button></form>`;
  $('#f').onsubmit = async e => {
    e.preventDefault();
    try { const d = await api('/api/' + mode, { method: 'POST', body: Object.fromEntries(new FormData(e.target)) });
      localStorage.token = d.token; localStorage.me = d.username; tab = 'following'; location.hash = '#/'; route();
    } catch (err) { toast(err.message); }
  };
}

function route() {
  nav();
  const [, page, id] = location.hash.split('/');
  if (page === 'u' && id) profile(id);
  else if (page === 'login') authForm('login');
  else if (page === 'register') authForm('register');
  else home();
}
window.addEventListener('hashchange', route);
route();
