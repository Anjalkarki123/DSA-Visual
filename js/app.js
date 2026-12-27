/* ===========================================================
   app.js — routing, home page, lesson layout, progress, theme.
   Chapters register themselves with DSA.chapter({...}).
   =========================================================== */
(function () {
  'use strict';
  const h = V.h;
  const DSA = (window.DSA = { chapters: [], problems: [], lib: {} });

  DSA.chapter = function (ch) {
    DSA.chapters.push(ch);
    DSA.chapters.sort((a, b) => a.num - b.num);
  };

  /* ---------- practice problems ---------- */
  DSA.CATS = [
    { id: 'arrays-hashing', title: 'Arrays & hashing', chapter: 'hash-tables' },
    { id: 'two-pointers', title: 'Two pointers', chapter: 'arrays' },
    { id: 'sliding-window', title: 'Sliding window', chapter: 'arrays' },
    { id: 'stack', title: 'Stack', chapter: 'stacks-queues' },
    { id: 'binary-search', title: 'Binary search', chapter: 'binary-search' },
    { id: 'linked-list', title: 'Linked list', chapter: 'linked-lists' },
    { id: 'trees', title: 'Trees', chapter: 'trees' },
    { id: 'heap', title: 'Heap / priority queue', chapter: 'heaps' },
    { id: 'backtracking', title: 'Backtracking', chapter: 'recursion' },
    { id: 'tries', title: 'Tries', chapter: 'trees' },
    { id: 'graphs', title: 'Graphs', chapter: 'graphs' },
    { id: 'advanced-graphs', title: 'Advanced graphs', chapter: 'graphs' },
    { id: 'dp-1d', title: '1-D dynamic programming', chapter: 'dynamic-programming' },
    { id: 'dp-2d', title: '2-D dynamic programming', chapter: 'dynamic-programming' },
    { id: 'greedy', title: 'Greedy', chapter: 'arrays' },
    { id: 'intervals', title: 'Intervals', chapter: 'sorting' },
    { id: 'math-geometry', title: 'Math & geometry', chapter: 'arrays' },
    { id: 'bit-manipulation', title: 'Bit manipulation', chapter: 'intro' },
  ];
  const PROBLEM_LEARN = ['The problem in plain words', 'The slow but simple way', 'The key idea', 'Watch the solution run', 'Check yourself'];
  DSA.problem = function (p) {
    p.id = 'p:' + p.slug;
    p.isProblem = true;
    p.learn = p.learn || PROBLEM_LEARN;
    p.steps.forEach((st, i) => { if (st.learn == null) st.learn = Math.min(i, p.learn.length - 1); });
    const cat = DSA.CATS.find((c) => c.id === p.cat);
    p.catTitle = cat ? cat.title : p.cat;
    p.blurb = p.blurb || '';
    DSA.problems.push(p);
    const order = (x) => DSA.CATS.findIndex((c) => c.id === x.cat) * 1000 + (x.n || 0);
    DSA.problems.sort((a, b) => order(a) - order(b));
  };

  /* ---------- storage ---------- */
  const store = {
    get(k, d) { try { const v = localStorage.getItem('dsa.' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('dsa.' + k, JSON.stringify(v)); } catch (e) { /* private mode */ } },
  };
  function markSeen(ch, i) {
    const p = store.get('progress', {});
    p[ch.id] = Math.max(p[ch.id] == null ? -1 : p[ch.id], i);
    store.set('progress', p);
    store.set('last', { id: ch.id, step: i + 1 });
  }
  function seenUpTo(ch) { const p = store.get('progress', {}); return p[ch.id] == null ? -1 : p[ch.id]; }

  /* ---------- theme ---------- */
  function applyTheme(t) {
    document.documentElement.setAttribute('data-theme', t);
    const b = document.getElementById('themeBtn');
    if (b) {
      b.innerHTML = t === 'dark'
        ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>'
        : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>';
      b.setAttribute('aria-label', t === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
      b.title = b.getAttribute('aria-label');
    }
  }

  /* ---------- shell (top bar + drawer) ---------- */
  function buildShell() {
    const app = document.getElementById('app');
    const top = h('header', { class: 'topbar' },
      h('button', { class: 'icon-btn', 'aria-label': 'Open chapter list', title: 'Chapters', onclick: () => document.body.classList.add('drawer-open'),
        html: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 6h16M4 12h16M4 18h16"/></svg>' }),
      h('a', { class: 'brand', href: '#/' }, h('span', { class: 'brand-mark' }, '{ }'), h('span', null, 'DSA, Step by Step', h('small', null, 'data structures & algorithms, visualized'))),
      h('span', { class: 'spacer' }),
      h('button', { id: 'themeBtn', class: 'icon-btn', onclick: () => {
        const t = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
        store.set('theme', t); applyTheme(t);
      } }));
    const drawer = h('aside', { class: 'drawer', 'aria-label': 'Chapters' },
      h('header', null, h('span', null, 'Chapters'), h('button', { class: 'icon-btn', 'aria-label': 'Close', onclick: closeDrawer, html: '✕' })),
      h('nav', { id: 'drawerNav' }));
    const back = h('div', { class: 'drawer-backdrop', onclick: closeDrawer });
    const main = h('main', { id: 'main' });
    app.append(top, back, drawer, main);
    applyTheme(document.documentElement.getAttribute('data-theme') || 'light');
  }
  function closeDrawer() { document.body.classList.remove('drawer-open'); }
  function fillDrawer(currentId) {
    const nav = document.getElementById('drawerNav');
    nav.innerHTML = '';
    nav.appendChild(h('a', { href: '#/', onclick: closeDrawer, class: currentId ? '' : 'current' }, h('span', { class: 'num' }, '⌂'), h('span', null, 'Home')));
    nav.appendChild(h('a', { href: '#/problems', onclick: closeDrawer, class: currentId === 'problems' ? 'current' : '' }, h('span', { class: 'num' }, '★'), h('span', null, 'Practice problems', h('div', { class: 'meta' }, `${DSA.problems.length} visual solutions`))));
    DSA.chapters.forEach((ch) => {
      const seen = seenUpTo(ch) + 1;
      nav.appendChild(h('a', { href: `#/${ch.id}/1`, onclick: closeDrawer, class: ch.id === currentId ? 'current' : '' },
        h('span', { class: 'num' }, String(ch.num)),
        h('span', null, ch.title, h('div', { class: 'meta' }, `${ch.steps.length} steps${seen ? ` · ${Math.round((seen / ch.steps.length) * 100)}% seen` : ''}`))));
    });
  }

  /* ---------- home page ---------- */
  function renderHome() {
    V.clearAll();
    document.title = 'DSA, Step by Step — learn data structures & algorithms visually';
    const main = document.getElementById('main');
    main.innerHTML = '';
    const last = store.get('last', null);
    const lastCh = last && DSA.chapters.find((c) => c.id === last.id);
    const first = DSA.chapters[0];
    const demoBox = h('div', { class: 'hero-card' });
    const hero = h('section', { class: 'hero' },
      h('div', null,
        h('h1', { html: 'Learn data structures &amp; algorithms <em>one small step</em> at a time.' }),
        h('p', { class: 'lead' }, 'Every idea gets its own step, an everyday picture, and an animation you can pause, rewind and run on your own numbers. The C++ code lights up line by line as it runs.'),
        h('div', { class: 'chips' }, ['12 chapters', 'Plain English', 'C++ code', 'Try-it-yourself steppers', 'Quiz at the end of each chapter'].map((t) => h('span', { class: 'chip' }, t))),
        h('div', { class: 'btn-row' },
          lastCh ? h('a', { class: 'btn primary', href: `#/${lastCh.id}/${last.step}` }, `Continue: ${lastCh.title} →`) : h('a', { class: 'btn primary', href: `#/${first.id}/1` }, 'Start from the beginning →'),
          h('a', { class: 'btn', href: '#/binary-search/1' }, 'Jump to binary search'))),
      demoBox);
    const how = h('section', { class: 'how' },
      h('div', null, h('b', null, '1 · Read one idea'), h('span', null, 'Short text on the right. One new idea per step, with a real-life picture.')),
      h('div', null, h('b', null, '2 · Watch it move'), h('span', null, 'Press Play or step forward and back. Pointers and colours show what the code is doing.')),
      h('div', null, h('b', null, '3 · Try your own input'), h('span', null, 'Type your own numbers, run it again, then check yourself with the quiz.')));
    const grid = h('div', { class: 'chapter-grid' });
    DSA.chapters.forEach((ch) => {
      const seen = seenUpTo(ch) + 1;
      grid.appendChild(h('a', { class: 'ch-card', href: `#/${ch.id}/1` },
        h('div', { class: 'top' }, h('span', { class: 'num' }, 'Chapter ' + ch.num), h('span', { class: 'glyph', 'aria-hidden': 'true' }, ch.icon || '')),
        h('h3', null, ch.title),
        h('p', null, ch.blurb),
        h('span', { class: 'steps' }, `${ch.steps.length} steps`),
        h('div', { class: 'progress', title: `${seen} of ${ch.steps.length} steps seen` }, h('i', { style: { width: (seen / ch.steps.length) * 100 + '%' } }))));
    });
    const doneP = DSA.problems.filter((p) => seenUpTo(p) >= p.steps.length - 1).length;
    const practice = h('a', { class: 'practice-banner', href: '#/problems' },
      h('div', null, h('h2', null, `Practice: ${DSA.problems.length} interview problems, visualized`),
        h('p', null, 'Classic interview questions grouped by pattern. Each one: the problem in plain words, the slow way, the key idea, then an animated C++ solution you can run on your own input.'),
        h('div', { class: 'chips', style: { margin: '0' } }, DSA.CATS.slice(0, 8).map((c) => h('span', { class: 'chip' }, c.title)), h('span', { class: 'chip' }, '+ more'))),
      h('div', { class: 'pb-side' }, h('div', { class: 'big' }, `${doneP}/${DSA.problems.length}`), h('div', { class: 'muted small' }, 'problems finished'), h('span', { class: 'btn primary' }, 'Open practice →')));
    main.appendChild(h('div', { class: 'home' }, hero, how,
      h('div', { class: 'section-title' }, h('h2', null, 'Chapters, in learning order'), h('span', null, 'Your progress is saved in this browser.')),
      grid,
      DSA.problems.length ? practice : null,
      h('p', { class: 'footer-note' }, 'Tip: use the ← and → keys to move between steps.')));
    // live demo in the hero
    if (DSA.lib.bsFrames) {
      const arr = [3, 8, 12, 17, 21, 26, 30, 34, 41];
      V.player(demoBox, {
        bare: true, loop: true, speed: 1300,
        build: () => DSA.lib.bsFrames(arr, 30),
        view: (box) => V.arrayView(box, { cellW: 44 }),
      });
      demoBox.appendChild(h('div', { class: 'cap' }, 'Binary search finding 30. Each guess throws away half of what is left.'));
    }
    fillDrawer(null);
    window.scrollTo(0, 0);
  }

  /* ---------- practice index ---------- */
  function renderProblems() {
    V.clearAll();
    document.title = 'Practice problems — DSA, Step by Step';
    const main = document.getElementById('main');
    main.innerHTML = '';
    const state = { q: '', diff: 'All' };
    const search = h('input', { type: 'search', placeholder: 'Search problems or patterns…', 'aria-label': 'Search problems', class: 'pf-search' });
    const diffSel = h('select', { 'aria-label': 'Difficulty', class: 'pf-select' }, ['All', 'Easy', 'Medium', 'Hard'].map((d) => h('option', { value: d }, d === 'All' ? 'All levels' : d)));
    const listEl = h('div', { class: 'plist' });
    const total = DSA.problems.length;
    const done = DSA.problems.filter((p) => seenUpTo(p) >= p.steps.length - 1).length;
    function draw() {
      listEl.innerHTML = '';
      const q = state.q.toLowerCase();
      let shown = 0;
      DSA.CATS.forEach((cat) => {
        const items = DSA.problems.filter((p) => p.cat === cat.id && (state.diff === 'All' || p.diff === state.diff) && (!q || (p.title + ' ' + (p.pattern || '') + ' ' + cat.title).toLowerCase().includes(q)));
        if (!items.length) return;
        shown += items.length;
        const all = DSA.problems.filter((p) => p.cat === cat.id);
        const catDone = all.filter((p) => seenUpTo(p) >= p.steps.length - 1).length;
        const chap = DSA.chapters.find((c) => c.id === cat.chapter);
        listEl.appendChild(h('section', { class: 'pcat', id: 'cat-' + cat.id },
          h('div', { class: 'pcat-head' }, h('h2', null, cat.title), h('span', { class: 'muted small' }, `${catDone}/${all.length} done`), chap ? h('a', { class: 'small', href: `#/${chap.id}/1` }, 'Learn first: ' + chap.title) : null),
          h('div', { class: 'prows' }, items.map((p) => {
            const seen = seenUpTo(p);
            const fin = seen >= p.steps.length - 1;
            return h('a', { class: 'prow' + (fin ? ' fin' : ''), href: `#/p/${p.slug}/1` },
              h('span', { class: 'pcheck', 'aria-label': fin ? 'finished' : seen >= 0 ? 'started' : 'not started' }, fin ? '✓' : seen >= 0 ? '•' : ''),
              h('span', { class: 'ptitle' }, p.title),
              h('span', { class: 'ppat' }, p.pattern || ''),
              h('span', { class: 'diff d-' + (p.diff || 'Medium').toLowerCase() }, p.diff || 'Medium'));
          }))));
      });
      if (!shown) listEl.appendChild(h('p', { class: 'muted center' }, 'No problems match that search.'));
    }
    search.addEventListener('input', () => { state.q = search.value; draw(); });
    search.addEventListener('keydown', (e) => e.stopPropagation());
    diffSel.addEventListener('change', () => { state.diff = diffSel.value; draw(); });
    const jump = h('div', { class: 'chips' }, DSA.CATS.filter((c) => DSA.problems.some((p) => p.cat === c.id)).map((c) => h('a', { class: 'chip', href: '#/problems', onclick: (e) => { e.preventDefault(); const t = document.getElementById('cat-' + c.id); if (t) t.scrollIntoView({ behavior: 'smooth' }); } }, c.title)));
    main.appendChild(h('div', { class: 'home' },
      h('div', { class: 'crumbs' }, h('a', { href: '#/' }, 'Home'), h('span', null, '›'), h('span', null, 'Practice')),
      h('div', { class: 'section-title' }, h('h1', { style: { margin: '0', fontSize: 'clamp(26px,3.4vw,38px)', letterSpacing: '-.02em' } }, `${total} interview problems, visualized`), h('span', null, `${done} of ${total} finished`)),
      h('p', { class: 'lead', style: { color: 'var(--ink-2)', maxWidth: '46em', margin: '0 0 14px' } }, 'Grouped by pattern, in a good order to study. Each problem walks you from the plain-English question to an animated C++ solution. If a pattern is new to you, open the matching chapter first.'),
      h('div', { class: 'progress', style: { marginBottom: '16px' } }, h('i', { style: { width: (total ? (done / total) * 100 : 0) + '%' } })),
      h('div', { class: 'pfilters' }, search, diffSel),
      jump, listEl));
    draw();
    fillDrawer('problems');
    window.scrollTo(0, 0);
  }

  /* ---------- lesson page ---------- */
  let lastRendered = null;
  function renderLesson(ch, si) {
    V.clearAll();
    const step = ch.steps[si];
    document.title = `${step.title} · ${ch.title} — DSA, Step by Step`;
    markSeen(ch, si);
    const main = document.getElementById('main');
    main.innerHTML = '';
    const list = ch.isProblem ? DSA.problems : DSA.chapters;
    const base = (u) => (u.isProblem ? `#/p/${u.slug}` : `#/${u.id}`);
    const chIdx = list.indexOf(ch);
    const nextCh = list[chIdx + 1];
    const prevCh = list[chIdx - 1];
    const unitWord = ch.isProblem ? 'problem' : 'chapter';

    const tagCls = { Analogy: 't-analogy', 'Try it': 't-try', Code: 't-code', Quiz: 't-quiz' }[step.tag] || '';
    const head = h('div', { class: 'lesson-head' },
      ch.isProblem
        ? h('div', { class: 'crumbs' }, h('a', { href: '#/' }, 'Home'), h('span', null, '›'), h('a', { href: '#/problems' }, 'Practice'), h('span', null, '›'), h('span', null, `${ch.catTitle} · problem ${chIdx + 1} of ${list.length}`))
        : h('div', { class: 'crumbs' }, h('a', { href: '#/' }, 'Home'), h('span', null, '›'), h('span', null, `Chapter ${ch.num} of ${list.length}`)),
      h('h1', null, ch.title, ch.isProblem ? h('span', { class: 'diff d-' + (ch.diff || 'Medium').toLowerCase() }, ch.diff || 'Medium') : null),
      ch.isProblem ? h('div', { class: 'chips', style: { margin: '6px 0 0' } }, h('span', { class: 'chip' }, 'Pattern: ' + (ch.pattern || ch.catTitle)), ch.chapter ? h('a', { class: 'chip', href: `#/${ch.chapter}/1` }, 'Review: ' + ((DSA.chapters.find((c) => c.id === ch.chapter) || {}).title || ch.chapter)) : null) : h('p', null, ch.blurb));
    const stepCard = h('section', { class: 'card step-card', 'aria-live': 'polite' },
      h('div', { class: 'meta' }, h('span', null, `Step ${si + 1} of ${ch.steps.length}`), h('span', { class: 'tag ' + tagCls }, step.tag || 'Idea')),
      h('h2', null, step.title),
      h('div', { class: 'text', html: step.text || '' }));
    // "you'll learn" checklist
    const curLearn = step.learn;
    const isLast = si === ch.steps.length - 1;
    const doneSet = new Set();
    for (let k = 0; k < si; k++) if (ch.steps[k].learn != null && ch.steps[k].learn !== curLearn) doneSet.add(ch.steps[k].learn);
    if (isLast) ch.learn.forEach((_, k) => doneSet.add(k));
    const learnCard = h('section', { class: 'card learn-card' },
      h('h3', null, "You'll learn", h('span', null, `${doneSet.size}/${ch.learn.length}`)),
      h('ul', null, ch.learn.map((t, k) => {
        const done = doneSet.has(k);
        const now = k === curLearn && !isLast;
        return h('li', { class: done ? 'done' : now ? 'now' : '' }, h('i', null, done ? '✓' : ''), h('span', null, t));
      })));
    const stage = h('section', { class: 'stage', 'aria-label': 'Visual' });
    const side = h('div', { class: 'side' }, stepCard, learnCard);
    main.appendChild(h('div', { class: 'lesson' }, h('div', { class: 'lesson-grid' }, head, side, stage)));

    // stage content
    if (step.quiz) {
      V.quiz(stage, step.quiz, (r, n) => { const q = store.get('quiz', {}); q[ch.id] = Math.max(q[ch.id] || 0, r); store.set('quiz', q); });
      const endRow = h('div', { class: 'btn-row', style: { justifyContent: 'center', marginTop: '6px' } },
        nextCh ? h('a', { class: 'btn primary', href: `${base(nextCh)}/1` }, `Next ${unitWord}: ${nextCh.title} →`) : h('a', { class: 'btn primary', href: ch.isProblem ? '#/problems' : '#/' }, 'All done 🎉'),
        h('a', { class: 'btn', href: `${base(ch)}/1` }, 'Review this ' + unitWord),
        ch.isProblem ? h('a', { class: 'btn', href: '#/problems' }, 'All problems') : null);
      stage.appendChild(endRow);
    } else if (step.visual) {
      try { step.visual(stage); } catch (e) { console.error(e); stage.appendChild(h('p', { class: 'muted' }, 'Oops, this animation hit an error: ' + e.message)); }
    }

    // bottom step bar
    const pills = h('div', { class: 'pills', role: 'tablist', 'aria-label': 'Steps' });
    const seen = seenUpTo(ch);
    ch.steps.forEach((st, k) => {
      const p = h('button', { class: 'pill' + (k === si ? ' current' : k <= seen ? ' seen' : ''), role: 'tab', 'aria-selected': k === si ? 'true' : 'false', title: st.title, onclick: () => (location.hash = `${base(ch)}/${k + 1}`) },
        h('span', { class: 'pill-num' }, String(k + 1)), k === si ? h('span', null, st.title) : null);
      pills.appendChild(p);
    });
    const home = ch.isProblem ? '#/problems' : '#/';
    const prevHref = si > 0 ? `${base(ch)}/${si}` : prevCh ? `${base(prevCh)}/${prevCh.steps.length}` : home;
    const nextHref = si < ch.steps.length - 1 ? `${base(ch)}/${si + 2}` : nextCh ? `${base(nextCh)}/1` : home;
    const nextLbl = si < ch.steps.length - 1 ? 'Next' : nextCh ? 'Next ' + unitWord : 'Finish';
    const bar = h('nav', { class: 'stepbar', 'aria-label': 'Step navigation' }, h('div', { class: 'stepbar-inner' }, pills,
      h('div', { class: 'nav-btns' },
        h('a', { class: 'btn', href: prevHref, 'aria-label': 'Previous step', html: '‹ <span class="lbl">Back</span>' }),
        h('a', { class: 'btn primary', id: 'nextBtn', href: nextHref, 'aria-label': nextLbl, html: `<span class="lbl">${nextLbl}</span> ›` }))));
    main.appendChild(bar);
    const cur = pills.querySelector('.current');
    if (cur) cur.scrollIntoView({ block: 'nearest', inline: 'center' });
    DSA.nav = { prev: prevHref, next: nextHref };
    fillDrawer(ch.isProblem ? 'problems' : ch.id);
    const key = ch.id;
    if (lastRendered !== key || window.innerWidth < 860) window.scrollTo(0, 0);
    lastRendered = key;
  }

  /* ---------- router ---------- */
  function route() {
    if (/^#\/stats/.test(location.hash)) { DSA.nav = null; lastRendered = null; return DSA.renderStats(); }
    if (/^#\/problems/.test(location.hash)) { DSA.nav = null; lastRendered = null; return renderProblems(); }
    const pm = location.hash.match(/^#\/p\/([\w-]+)(?:\/(\d+))?/);
    if (pm) {
      const pr = DSA.problems.find((x) => x.slug === pm[1]);
      if (!pr) { location.hash = '#/problems'; return; }
      const si = Math.max(0, Math.min(pr.steps.length - 1, (parseInt(pm[2] || '1', 10) || 1) - 1));
      return renderLesson(pr, si);
    }
    const m = location.hash.match(/^#\/([\w-]+)(?:\/(\d+))?/);
    if (!m) { DSA.nav = null; lastRendered = null; return renderHome(); }
    const ch = DSA.chapters.find((c) => c.id === m[1]);
    if (!ch) { location.hash = '#/'; return; }
    let si = (parseInt(m[2] || '1', 10) || 1) - 1;
    si = Math.max(0, Math.min(ch.steps.length - 1, si));
    renderLesson(ch, si);
  }

  document.addEventListener('keydown', (e) => {
    const t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'SELECT' || t.tagName === 'TEXTAREA')) return;
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'Escape') closeDrawer();
    if (!DSA.nav) return;
    if (e.key === 'ArrowRight') { location.hash = DSA.nav.next; }
    if (e.key === 'ArrowLeft') { location.hash = DSA.nav.prev; }
  });
  window.addEventListener('hashchange', route);
  document.addEventListener('DOMContentLoaded', () => { buildShell(); route(); });

  /* ---------- small shared helpers for chapter files ---------- */
  // quick way to show a looping concept animation with no inputs
  DSA.scene = function (stage, opts) {
    return V.player(stage, Object.assign({ autoplay: true, speed: 1500 }, opts));
  };
})();
