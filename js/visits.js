/* Anonymous visitor counter + the #/stats page.
   Only adds 1 to a few numbers on a free counter service (abacus.jasoncameron.dev).
   No cookies, names or page history are sent. Only counts on the live site. */
(function () {
  const API = 'https://abacus.jasoncameron.dev';
  const NS = 'v56e74201f444e5bc';
  const LIVE = /\.github\.io$/.test(location.hostname);
  const h = V.h;
  const get = (k) => { try { return localStorage.getItem('dsa.' + k); } catch (e) { return null; } };
  const set = (k, v) => { try { v == null ? localStorage.removeItem('dsa.' + k) : localStorage.setItem('dsa.' + k, v); } catch (e) { /* private mode */ } };
  const day = (d) => (d || new Date()).toISOString().slice(0, 10); // UTC day

  function hit(key) {
    return fetch(`${API}/hit/${NS}/${key}`).then((r) => { if (!r.ok) throw new Error('counter ' + r.status); });
  }
  function read(key) {
    return fetch(`${API}/get/${NS}/${key}`).then((r) => {
      if (r.status === 404) return 0; // nobody counted yet
      if (!r.ok) throw new Error('counter ' + r.status);
      return r.json().then((j) => j.value);
    });
  }

  /* One browser counts once as a visitor, and at most once per day as a visit. */
  function record() {
    if (!LIVE || get('nocount') === '1' || navigator.webdriver || /^#\/stats/.test(location.hash)) return;
    const today = day();
    if (!get('visitor')) hit('visitors').then(() => set('visitor', '1')).catch(() => {});
    if (get('visitDay') !== today) hit('day-' + today).then(() => set('visitDay', today)).catch(() => {});
  }

  DSA.renderStats = function () {
    if (get('nocount') == null) set('nocount', '1'); // the owner opens this page, so stop counting this browser
    V.clearAll();
    document.title = 'Visitors — DSA, Step by Step';
    const main = document.getElementById('main');
    main.innerHTML = '';
    const body = h('div', null, h('p', { class: 'muted' }, 'Loading…'));
    const meBtn = h('button', { class: 'btn' });
    const label = () => { meBtn.textContent = get('nocount') === '1' ? 'My visits here are not counted ✓ (click to count them)' : "Don't count my visits on this browser"; };
    meBtn.addEventListener('click', () => { set('nocount', get('nocount') === '1' ? '0' : '1'); label(); });
    label();
    main.appendChild(h('div', { class: 'home' },
      h('div', { class: 'crumbs' }, h('a', { href: '#/' }, 'Home'), h('span', null, '›'), h('span', null, 'Visitors')),
      h('h1', { style: { margin: '0 0 14px' } }, 'Website visitors'), body, meBtn,
      h('p', { class: 'muted small', style: { marginTop: '14px' } }, 'One browser counts as one visitor, so the same person on a phone and a laptop counts twice. Days use UTC time. Numbers are approximate: ad blockers can hide some visits.')));
    window.scrollTo(0, 0);

    const days = [];
    for (let i = 13; i >= 0; i--) days.push(day(new Date(Date.now() - i * 864e5)));
    Promise.all([read('visitors')].concat(days.map((d) => read('day-' + d)))).then((v) => {
      const per = v.slice(1), max = Math.max(1, ...per), sum = (a) => a.reduce((x, y) => x + y, 0);
      const tile = (n, t) => h('div', { class: 'vs-tile' }, h('div', { class: 'big' }, String(n)), h('div', { class: 'muted small' }, t));
      body.innerHTML = '';
      body.appendChild(h('div', { class: 'vs-tiles' }, tile(v[0], 'visitors in total'), tile(per[13], 'today'), tile(sum(per.slice(7)), 'visits, last 7 days')));
      body.appendChild(h('h2', { style: { fontSize: '18px' } }, 'Visits per day, last 14 days'));
      body.appendChild(h('div', { class: 'vs-days' }, days.map((d, i) => h('div', { class: 'vs-row' },
        h('span', { class: 'small' }, d.slice(5)),
        h('span', { class: 'vs-track' }, h('i', { style: { width: (per[i] / max) * 100 + '%' } })),
        h('b', null, String(per[i]))))));
    }).catch(() => {
      body.innerHTML = '';
      body.appendChild(h('p', null, 'The counter service is not answering right now. Please try again in a few minutes.'));
    });
  };

  record();
})();
