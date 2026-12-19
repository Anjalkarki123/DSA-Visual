/* ===========================================================
   app.js — routing, home page, lesson layout, progress, theme.
   Chapters register themselves with DSA.chapter({...}).
   =========================================================== */
(function () {
  'use strict';
  const h = V.h;
  const DSA = (window.DSA = { chapters: [], lib: {} });

  DSA.chapter = function (ch) {
    DSA.chapters.push(ch);
    DSA.chapters.sort((a, b) => a.num - b.num);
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
    main.appendChild(h('div', { class: 'home' }, hero, how,
      h('div', { class: 'section-title' }, h('h2', null, 'Chapters, in learning order'), h('span', null, 'Your progress is saved in this browser.')),
      grid,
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

  /* ---------- lesson page ---------- */
  let lastRendered = null;
  function renderLesson(ch, si) {
    V.clearAll();
    const step = ch.steps[si];
    document.title = `${step.title} · ${ch.title} — DSA, Step by Step`;
    markSeen(ch, si);
    const main = document.getElementById('main');
    main.innerHTML = '';
    const nChapters = DSA.chapters.length;
    const chIdx = DSA.chapters.indexOf(ch);
    const nextCh = DSA.chapters[chIdx + 1];
    const prevCh = DSA.chapters[chIdx - 1];

    const tagCls = { Analogy: 't-analogy', 'Try it': 't-try', Code: 't-code', Quiz: 't-quiz' }[step.tag] || '';
    const head = h('div', { class: 'lesson-head' },
      h('div', { class: 'crumbs' }, h('a', { href: '#/' }, 'Home'), h('span', null, '›'), h('span', null, `Chapter ${ch.num} of ${nChapters}`)),
      h('h1', null, ch.title),
      h('p', null, ch.blurb));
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
        nextCh ? h('a', { class: 'btn primary', href: `#/${nextCh.id}/1` }, `Next chapter: ${nextCh.title} →`) : h('a', { class: 'btn primary', href: '#/' }, 'All done — back to home 🎉'),
        h('a', { class: 'btn', href: `#/${ch.id}/1` }, 'Review this chapter'));
      stage.appendChild(endRow);
    } else if (step.visual) {
      try { step.visual(stage); } catch (e) { console.error(e); stage.appendChild(h('p', { class: 'muted' }, 'Oops, this animation hit an error: ' + e.message)); }
    }

    // bottom step bar
    const pills = h('div', { class: 'pills', role: 'tablist', 'aria-label': 'Steps' });
    const seen = seenUpTo(ch);
    ch.steps.forEach((st, k) => {
      const p = h('button', { class: 'pill' + (k === si ? ' current' : k <= seen ? ' seen' : ''), role: 'tab', 'aria-selected': k === si ? 'true' : 'false', title: st.title, onclick: () => (location.hash = `#/${ch.id}/${k + 1}`) },
        h('span', { class: 'pill-num' }, String(k + 1)), k === si ? h('span', null, st.title) : null);
      pills.appendChild(p);
    });
    const prevHref = si > 0 ? `#/${ch.id}/${si}` : prevCh ? `#/${prevCh.id}/${prevCh.steps.length}` : '#/';
    const nextHref = si < ch.steps.length - 1 ? `#/${ch.id}/${si + 2}` : nextCh ? `#/${nextCh.id}/1` : '#/';
    const nextLbl = si < ch.steps.length - 1 ? 'Next' : nextCh ? 'Next chapter' : 'Finish';
    const bar = h('nav', { class: 'stepbar', 'aria-label': 'Step navigation' }, h('div', { class: 'stepbar-inner' }, pills,
      h('div', { class: 'nav-btns' },
        h('a', { class: 'btn', href: prevHref, 'aria-label': 'Previous step', html: '‹ <span class="lbl">Back</span>' }),
        h('a', { class: 'btn primary', id: 'nextBtn', href: nextHref, 'aria-label': nextLbl, html: `<span class="lbl">${nextLbl}</span> ›` }))));
    main.appendChild(bar);
    const cur = pills.querySelector('.current');
    if (cur) cur.scrollIntoView({ block: 'nearest', inline: 'center' });
    DSA.nav = { prev: prevHref, next: nextHref };
    fillDrawer(ch.id);
    const key = ch.id;
    if (lastRendered !== key || window.innerWidth < 860) window.scrollTo(0, 0);
    lastRendered = key;
  }

  /* ---------- router ---------- */
  function route() {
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
