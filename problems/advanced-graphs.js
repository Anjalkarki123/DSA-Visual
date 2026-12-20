/* Practice — Advanced graphs
   Each DSA.problem() is one small lesson: problem → slow way → key idea → watch it run → check yourself.
   Problem statements, examples, explanations and code are written in our own words. */
(function () {
  const h = V.h, s = V.s;

  /* =========================================================
     Shared helpers (local to this file)
     ========================================================= */
  // line number (1-based, as shown in the code panel) of the first line containing `needle`
  const lineOf = (code) => {
    const lines = code.replace(/^\n/, '').split('\n');
    return (needle) => {
      const i = lines.findIndex((l) => l.includes(needle));
      if (i < 0) throw new Error('lineOf: no line with ' + needle);
      return i + 1;
    };
  };
  const PAL = ['done', 'purple', 'cmp', 'swap', 'no'];
  const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const DIR_NAME = ['down', 'up', 'right', 'left'];
  const idxLabels = (n) => Array.from({ length: n }, (_, i) => i);

  function colorStyle(cls) {
    if (!cls || cls === 'dim') return { borderColor: 'var(--line)', background: 'var(--surface)', opacity: cls === 'dim' ? '0.35' : '1' };
    return { borderColor: `var(--c-${cls})`, background: `var(--c-${cls}-soft)`, opacity: '1' };
  }
  // vertical strip of chips: a queue, a stack or a list
  function sidePanel(box, title, foot) {
    const el = h('div', { style: { width: '138px', flex: 'none', display: 'flex', flexDirection: 'column', gap: '6px' } });
    const head = h('div', { class: 'small muted center', style: { fontWeight: '650' } }, title);
    const list = h('div', { style: { display: 'flex', flexDirection: 'column', gap: '5px', minHeight: '44px', padding: '6px', border: '2px dashed var(--line)', borderRadius: '10px', background: 'var(--surface-2)' } });
    const footEl = h('div', { class: 'small muted center' }, foot || '');
    el.append(head, list, footEl);
    box.appendChild(el);
    let seen = new Set();
    const MAX = 8;
    return {
      update(items, note) {
        list.innerHTML = '';
        if (!items.length) list.appendChild(h('div', { class: 'small muted center', style: { padding: '8px 0', fontStyle: 'italic' } }, 'empty'));
        items.slice(0, MAX).forEach((it) => {
          const c = h('div', {
            style: Object.assign({
              border: '2px solid', borderRadius: '8px', padding: '4px 8px', fontFamily: 'var(--mono)', fontWeight: '700', fontSize: '13px',
              display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px', transition: 'background .3s, border-color .3s',
            }, colorStyle(it.cls)),
          }, h('span', null, it.main), it.sub != null ? h('span', { style: { fontSize: '11px', color: 'var(--muted)', fontWeight: '600' } }, it.sub) : null);
          if (!seen.has(it.id)) c.style.animation = 'pop .35s ease';
          list.appendChild(c);
        });
        if (items.length > MAX) list.appendChild(h('div', { class: 'small muted center' }, `+${items.length - MAX} more…`));
        seen = new Set(items.map((it) => it.id));
        footEl.textContent = note != null ? note : foot || '';
      },
    };
  }
  // any view + a strip beside it. frame: view fields + panel [{id, main, sub, cls}] + panelNote
  function withPanel(box, makeView, title, foot) {
    const wrap = h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '12px', width: '100%', alignItems: 'center', justifyContent: 'center' } });
    const vBox = h('div', { style: { flex: '1 1 300px', minWidth: '0', maxWidth: '600px' } });
    const pBox = h('div', { style: { display: 'flex', justifyContent: 'center' } });
    wrap.append(vBox, pBox);
    box.appendChild(wrap);
    const v = makeView(vBox);
    const p = sidePanel(pBox, title, foot);
    return { update(f, i, fr) { v.update(f, i, fr); p.update(f.panel || [], f.panelNote); } };
  }

  /* Graph drawing that also handles one-way edges in both directions (drawn as two curves).
     g: {nodes:[{id,x,y,label}], edges:[{a,b,w,key,hidden}], directed, width, height, r}
     frame: marks {id: cls}, emarks {key: cls | 'hide' | 'show'}, badges {id: text}, labels {id: text}
     ('show' reveals a hidden edge without colouring it)
     An edge's key is 'a-b' unless given. Undirected edges also answer to 'b-a'. */
  let netCount = 0;
  function netView(box, g) {
    const W = g.width || 600, H = g.height || 340, R = g.r || 22;
    const svg = s('svg', { class: 'sv', viewBox: `0 0 ${W} ${H}` });
    svg.style.maxWidth = (g.maxWidth || 600) + 'px';
    const mid = 'gpArrow' + ++netCount;
    svg.appendChild(s('defs', null, s('marker', { id: mid, viewBox: '0 0 10 10', refX: '9', refY: '5', markerWidth: '6', markerHeight: '6', orient: 'auto' }, s('path', { d: 'M0,0 L10,5 L0,10 z', style: { fill: 'var(--muted)' } }))));
    const pos = {};
    g.nodes.forEach((n) => (pos[n.id] = n));
    const pairs = new Set(g.edges.map((e) => e.a + '>' + e.b));
    const edgeEls = [];
    const byKey = {};
    g.edges.forEach((e) => {
      const a = pos[e.a], b = pos[e.b];
      const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1;
      const curved = g.directed && pairs.has(e.b + '>' + e.a);
      const off = curved ? 22 : 0;
      const cx = (a.x + b.x) / 2 + (-dy / L) * off, cy = (a.y + b.y) / 2 + (dx / L) * off;
      const u1x = cx - a.x, u1y = cy - a.y, l1 = Math.hypot(u1x, u1y) || 1;
      const u2x = cx - b.x, u2y = cy - b.y, l2 = Math.hypot(u2x, u2y) || 1;
      const end = R + (g.directed ? 3 : 0);
      const x1 = a.x + (u1x / l1) * R, y1 = a.y + (u1y / l1) * R;
      const x2 = b.x + (u2x / l2) * end, y2 = b.y + (u2y / l2) * end;
      const grp = s('g');
      const path = s('path', { d: `M${x1},${y1} Q${cx},${cy} ${x2},${y2}`, class: 'edge', style: { fill: 'none' }, 'marker-end': g.directed ? `url(#${mid})` : null });
      grp.appendChild(path);
      if (e.w != null) {
        const mx = 0.25 * x1 + 0.5 * cx + 0.25 * x2, my = 0.25 * y1 + 0.5 * cy + 0.25 * y2;
        grp.appendChild(s('rect', { x: mx - 12, y: my - 10, width: 24, height: 20, rx: 6, class: 'ewbg' }));
        grp.appendChild(s('text', { x: mx, y: my, class: 'ew', text: e.w }));
      }
      svg.appendChild(grp);
      const key = e.key != null ? String(e.key) : e.a + '-' + e.b;
      const ent = { grp, path, key, rev: !g.directed && e.key == null ? e.b + '-' + e.a : null, hidden: !!e.hidden };
      edgeEls.push(ent);
      byKey[key] = ent;
    });
    const nodeEls = {};
    g.nodes.forEach((n) => {
      const label = String(n.label != null ? n.label : n.id);
      const grp = s('g', { class: 'nd', transform: `translate(${n.x},${n.y})` },
        s('circle', { r: R }), s('text', { text: label, style: label.length > 3 ? { fontSize: '11px' } : null }),
        s('g', { class: 'badge', style: { display: 'none' } }, s('rect', { x: -24, y: -R - 26, width: 48, height: 18, rx: 6 }), s('text', { y: -R - 17 })),
        s('text', { class: 'nlabel', y: R + 14 }));
      svg.appendChild(grp);
      nodeEls[n.id] = grp;
    });
    box.appendChild(svg);
    return {
      update(f) {
        for (const id in nodeEls) {
          const m = f.marks && f.marks[id];
          nodeEls[id].setAttribute('class', 'nd' + (m ? ' m-' + m : ''));
          const b = f.badges && f.badges[id];
          const bg = nodeEls[id].querySelector('.badge');
          bg.style.display = b == null ? 'none' : '';
          bg.querySelector('text').textContent = b == null ? '' : b;
          nodeEls[id].querySelector('.nlabel').textContent = (f.labels && f.labels[id]) || '';
        }
        edgeEls.forEach((en) => {
          const em = f.emarks || {};
          const m = em[en.key] || (en.rev && em[en.rev]) || '';
          const hide = m === 'hide' || (en.hidden && !m);
          en.grp.style.display = hide ? 'none' : '';
          en.path.setAttribute('class', 'edge' + (m && m !== 'hide' && m !== 'show' ? ' m-' + m : ''));
        });
      },
    };
  }
  // nodes placed evenly on an oval
  function circlePos(n, W, H) {
    W = W || 600; H = H || 340;
    const cx = W / 2, cy = H / 2 + 6, rx = Math.min(W / 2 - 70, 220), ry = H / 2 - 60;
    return Array.from({ length: n }, (_, i) => {
      const t = -Math.PI / 2 + (2 * Math.PI * i) / n;
      return [Math.round(cx + rx * Math.cos(t)), Math.round(cy + ry * Math.sin(t))];
    });
  }

  /* ---------- input parsing ---------- */
  function parseCharGrid(str, allowed, example) {
    const rows = String(str).trim().split(/[\s,;]+/).filter(Boolean);
    if (!rows.length) throw new Error(`Please type the grid, one row per word. Example: ${example}`);
    if (rows.length > 6) throw new Error('Please use at most 6 rows so the grid fits on screen.');
    const C = rows[0].length;
    if (C > 6) throw new Error('Please use at most 6 cells per row so the grid fits on screen.');
    rows.forEach((r, i) => {
      if (r.length !== C) throw new Error(`Row ${i + 1} has ${r.length} cells but row 1 has ${C}. All rows need the same length.`);
      for (const ch of r) if (!allowed.includes(ch)) throw new Error(`"${ch}" is not allowed. Use only: ${allowed.split('').join('  ')}`);
    });
    return rows.map((r) => r.split(''));
  }
  function parseNumGrid(str, lo, hi) {
    const rows = String(str).trim().split(/[;\n]+/).map((r) => r.trim()).filter(Boolean);
    if (!rows.length) throw new Error('Please type the grid: rows separated by ; and numbers by spaces.');
    if (rows.length > 5) throw new Error('Please use at most 5 rows so the grid fits on screen.');
    const g = rows.map((r) => V.parseNums(r, { min: 1, max: 5, lo, hi }));
    g.forEach((r, i) => { if (r.length !== g[0].length) throw new Error(`Row ${i + 1} has ${r.length} numbers but row 1 has ${g[0].length}. All rows need the same length.`); });
    return g;
  }
  // "0-1, 1-2" or "0>1, 1>2" → [[a, b]]
  function parseEdges(str, lo, hi, opts) {
    opts = opts || {};
    const parts = String(str).split(/[,;]+/).map((p) => p.trim()).filter(Boolean);
    if (!parts.length && !opts.allowEmpty) throw new Error('Please type at least one edge, like 0-1.');
    if (parts.length > (opts.max || 10)) throw new Error(`Please use at most ${opts.max || 10} edges so it fits on screen.`);
    const seen = new Set();
    return parts.map((p) => {
      const m = /^(\d+)\s*(?:-|>|\s)\s*(\d+)$/.exec(p);
      if (!m) throw new Error(`"${p}" is not an edge. Write two numbers joined by ${opts.arrow ? '>' : '-'}, like ${opts.arrow ? '0>1' : '0-1'}.`);
      const a = +m[1], b = +m[2];
      if (a < lo || a > hi || b < lo || b > hi) throw new Error(`In "${p}", nodes must be between ${lo} and ${hi}.`);
      if (a === b) throw new Error(`"${p}" joins a node to itself. Please remove it.`);
      const k = opts.directed ? a + '>' + b : Math.min(a, b) + '-' + Math.max(a, b);
      if (seen.has(k)) throw new Error(`"${p}" is listed twice.`);
      seen.add(k);
      return [a, b];
    });
  }
  const gridStr = (g) => g.map((r) => r.join('')).join(' ');
  const randCharGrid = (R, C, pick) => Array.from({ length: R }, (_, r) => Array.from({ length: C }, (_, c) => pick(r, c)));
  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  // random tree on nodes lo..lo+n-1 (as edge list)
  function randomTree(n, lo) {
    const E = [];
    for (let i = 1; i < n; i++) E.push([lo + Math.floor(Math.random() * i), lo + i]);
    return E;
  }
  const edgesStr = (E, sep) => E.map(([a, b]) => a + (sep || '-') + b).join(', ');
  const INF_TXT = '∞';
  const fmt = (x) => (x === Infinity ? INF_TXT : String(x));
  // min-priority-queue simulation: keep entries sorted by key (then by tiebreak)
  const pqPush = (pq, e, cmp) => { pq.push(e); pq.sort(cmp); };

  /* ===================== 1. Network Delay Time ===================== */
  const ND_CODE = `
int networkDelayTime(vector<vector<int>>& times, int n, int k) {
    vector<vector<pair<int, int>>> adj(n + 1);     // u -> (v, travel time)
    for (auto& t : times) adj[t[0]].push_back({t[1], t[2]});
    vector<int> dist(n + 1, INT_MAX);
    // min-heap of (time, node): smallest time on top
    priority_queue<pair<int, int>, vector<pair<int, int>>, greater<>> pq;
    dist[k] = 0;
    pq.push({0, k});
    while (!pq.empty()) {
        auto [d, u] = pq.top(); pq.pop();
        if (d > dist[u]) continue;                 // outdated entry, skip
        for (auto [v, w] : adj[u]) {
            if (dist[u] + w < dist[v]) {           // a faster way to reach v
                dist[v] = dist[u] + w;
                pq.push({dist[v], v});
            }
        }
    }
    int ans = 0;
    for (int i = 1; i <= n; i++) {
        if (dist[i] == INT_MAX) return -1;         // never reached
        ans = max(ans, dist[i]);
    }
    return ans;
}`;
  const NDL = lineOf(ND_CODE);
  const ND_PRESETS = {
    office: {
      name: 'Office network (6)',
      pos: [[70, 170], [200, 70], [200, 275], [350, 70], [350, 275], [500, 170]],
      edges: [[1, 2, 4], [1, 3, 1], [3, 2, 2], [2, 4, 1], [3, 5, 7], [4, 5, 2], [4, 6, 6], [5, 6, 1]],
    },
    streets: {
      name: 'One-way streets (7)',
      pos: [[70, 80], [70, 270], [210, 170], [350, 70], [350, 270], [480, 170], [545, 295]],
      edges: [[2, 1, 2], [1, 3, 3], [2, 3, 6], [3, 4, 2], [3, 5, 4], [4, 6, 5], [5, 6, 1], [6, 7, 1], [7, 5, 2]],
    },
  };
  function ndData(P) {
    return { nodes: P.pos.map(([x, y], i) => ({ id: i + 1, x, y })), edges: P.edges.map(([a, b, w]) => ({ a, b, w })), directed: true, width: 600, height: 340 };
  }
  function ndFrames(P, k) {
    const n = P.pos.length;
    const adj = Array.from({ length: n + 1 }, () => []);
    P.edges.forEach(([a, b, w]) => adj[a].push([b, w]));
    const dist = Array(n + 1).fill(Infinity);
    const settled = new Set(), tree = {};
    const pq = [];
    const cmp = (x, y) => x[0] - y[0] || x[1] - y[1];
    let u = null;
    const F = [];
    const push = (o) => {
      const marks = {}, badges = {};
      for (let i = 1; i <= n; i++) {
        badges[i] = fmt(dist[i]);
        marks[i] = settled.has(i) ? 'done' : dist[i] < Infinity ? 'cmp' : '';
      }
      if (u != null) marks[u] = 'active';
      Object.assign(marks, o.mk || {});
      F.push({
        line: o.line, msg: o.msg, wait: o.wait, marks, badges, labels: { [k]: 'start' },
        emarks: Object.assign({}, tree, o.em || {}),
        panel: pq.map((e, i) => ({ id: 'p' + e[1] + '_' + e[0], main: 'node ' + e[1], sub: 't=' + e[0], cls: o.newP && o.newP[0] === e[0] && o.newP[1] === e[1] ? 'active' : i === 0 ? 'cmp' : '' })),
        vars: { u: u == null ? '—' : u, 'dist[u]': u == null ? '—' : fmt(dist[u]), 'heap size': pq.length },
      });
    };
    push({ line: NDL('vector<int> dist'), msg: `A signal starts at node <b>${k}</b>. Badges show the fastest arrival time known so far (∞ = not reached).` });
    dist[k] = 0; pqPush(pq, [0, k], cmp);
    push({ line: [NDL('dist[k] = 0'), NDL('pq.push({0, k})')], newP: [0, k], msg: `dist[${k}] = 0. Put (0, ${k}) in the min-heap.` });
    while (pq.length) {
      const [d, x] = pq.shift();
      u = x;
      if (d > dist[u]) {
        push({ line: NDL('if (d > dist[u]) continue'), wait: 0.8, msg: `Pop (${d}, ${u}), but we already know a faster time ${dist[u]} for ${u}. This entry is old: skip.` });
        u = null;
        continue;
      }
      settled.add(u);
      push({ line: NDL('auto [d, u] = pq.top()'), msg: `Pop the smallest: node <b>${u}</b> at time <b>${d}</b>. Nothing can reach it faster, so its time is final.` });
      for (const [v, w] of adj[u]) {
        const k2 = u + '-' + v;
        if (dist[u] + w < dist[v]) {
          const old = dist[v];
          dist[v] = dist[u] + w;
          for (const key in tree) if (key.endsWith('-' + v)) delete tree[key];
          tree[k2] = 'done';
          pqPush(pq, [dist[v], v], cmp);
          push({ line: [NDL('dist[v] = dist[u] + w'), NDL('pq.push({dist[v], v})')], em: { [k2]: 'active' }, newP: [dist[v], v], msg: `Wire ${u} → ${v} takes ${w}: ${dist[u]} + ${w} = <b>${dist[v]}</b> < ${fmt(old)}. Update ${v} and push it.` });
        } else {
          push({ line: NDL('if (dist[u] + w < dist[v])'), em: { [k2]: 'cmp' }, wait: 0.7, msg: `Wire ${u} → ${v}: ${dist[u]} + ${w} = ${dist[u] + w}, not better than ${fmt(dist[v])}. Skip.` });
        }
      }
      u = null;
    }
    const lost = [];
    let ans = 0;
    for (let i = 1; i <= n; i++) { if (dist[i] === Infinity) lost.push(i); else ans = Math.max(ans, dist[i]); }
    if (lost.length) {
      push({ line: NDL('if (dist[i] == INT_MAX) return -1'), mk: Object.fromEntries(lost.map((i) => [i, 'no'])), wait: 2.2, msg: `Node${lost.length === 1 ? '' : 's'} ${lost.join(', ')} never got the signal (no wires lead there). Answer: <b>-1</b>.` });
      F.result = -1;
    } else {
      const last = [];
      for (let i = 1; i <= n; i++) if (dist[i] === ans) last.push(i);
      push({ line: NDL('ans = max(ans, dist[i])'), mk: Object.fromEntries(last.map((i) => [i, 'purple'])), wait: 2.2, msg: `Everyone is reached. The last node${last.length === 1 ? '' : 's'} (${last.join(', ')}) hear${last.length === 1 ? 's' : ''} it at time <b>${ans}</b>. Answer: <b>${ans}</b>.` });
      F.result = ans;
    }
    return F;
  }

  DSA.problem({
    slug: 'network-delay', cat: 'advanced-graphs', n: 1,
    title: 'Network Delay Time', diff: 'Medium', pattern: 'Dijkstra (min-heap)', chapter: 'graphs',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>There are <b>n</b> computers (1 to n) and one-way wires. Each wire u → v has a travel time w.</p>
<p>A signal is sent from computer <b>k</b>. How long until <b>every</b> computer has received it? If some computer can never get it, return <b>-1</b>.</p>
<p>The answer is the arrival time of the computer that hears it <b>last</b>.</p>`,
        visual(stage) {
          const P = ND_PRESETS.office, D = ndData(P);
          const fr = ndFrames(P, 1), last = fr[fr.length - 1];
          DSA.scene(stage, {
            build: () => [
              { labels: { 1: 'start' }, msg: 'Numbers on the arrows are travel times. The signal starts at 1.' },
              { labels: last.labels, badges: last.badges, emarks: last.emarks, marks: last.marks, msg: `Badges show the fastest arrival time at each node. The slowest is <b>${fr.result}</b>, so the answer is ${fr.result}.` },
            ],
            view: (b) => netView(b, D),
          });
        },
      },
      {
        title: 'The slow way: try every route', tag: 'Idea',
        text: `<p>For each computer, list every route from k and take the fastest. The number of routes can grow <b>exponentially</b>.</p>
<p>Simply relaxing all wires over and over (Bellman-Ford) works too, but costs <b>O(V × E)</b>.</p>`,
        visual(stage) {
          const P = ND_PRESETS.office, D = ndData(P);
          const routes = [[[1, 2], [2, 4], [4, 6]], [[1, 2], [2, 4], [4, 5], [5, 6]], [[1, 3], [3, 2], [2, 4], [4, 5], [5, 6]], [[1, 3], [3, 5], [5, 6]]];
          const cost = { '1-2': 4, '1-3': 1, '3-2': 2, '2-4': 1, '3-5': 7, '4-5': 2, '4-6': 6, '5-6': 1 };
          DSA.scene(stage, {
            speed: 1100,
            build: () => routes.map((r, i) => { const em = {}; let t = 0; r.forEach(([a, b]) => { em[a + '-' + b] = 'cmp'; t += cost[a + '-' + b]; }); return { emarks: em, vars: { 'routes to 6 tried': i + 1, 'this route': t }, msg: `Route ${[r[0][0]].concat(r.map((e) => e[1])).join(' → ')} takes ${t}. Keep listing routes…` }; }),
            view: (b) => netView(b, D),
          });
        },
      },
      {
        title: 'The key idea: always settle the closest one', tag: 'Analogy',
        text: `<p>Imagine the signal as a wave of runners leaving k. The runner who arrives <b>first</b> anywhere can't be beaten there: every other route is already longer.</p>
<p><b>Dijkstra</b> does exactly this with a <b>min-heap</b>: pop the smallest time, make it final, and offer better times to its neighbors. Cost: <b>O(E log V)</b>. The answer is the largest final time.</p>`,
        visual(stage) {
          const P = { pos: [[90, 170], [260, 70], [260, 270], [430, 170]], edges: [[1, 2, 5], [1, 3, 1], [3, 2, 2], [2, 4, 1], [3, 4, 6]] };
          const D = ndData(P);
          DSA.scene(stage, { speed: 1100, build: () => ndFrames(P, 1), view: (b) => withPanel(b, (x) => netView(x, D), 'Min-heap (top ↑)', 'node · time') });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<ol><li>dist[k] = 0, everything else ∞. Push (0, k).</li><li>Pop the smallest (time, node). If it's outdated, skip it.</li><li>For each wire u → v, if <code>dist[u] + w &lt; dist[v]</code>, update and push.</li><li>Answer: the biggest dist, or -1 if any is still ∞.</li></ol>
<p>Try the one-way streets with start 1: node 2 can't be reached.</p>`,
        visual(stage) {
          V.player(stage, {
            code: ND_CODE, codeTitle: 'network_delay.cpp', speed: 1100,
            inputs: [{ name: 'g', label: 'Network', type: 'select', value: 'office', options: Object.keys(ND_PRESETS).map((x) => [x, ND_PRESETS[x].name]) }, { name: 'k', label: 'start k', value: '1', small: true }],
            hint: 'Pick a network and a start node. Green = final time, blue = time can still improve.',
            parse: (v) => { const P = ND_PRESETS[v.g]; if (!P) throw new Error('Please pick a network.'); const k = V.parseInt1(v.k, 'the start node', 1, P.pos.length); return { P, k, D: ndData(P) }; },
            build: (d) => ndFrames(d.P, d.k),
            view: (b, d) => withPanel(b, (x) => netView(x, d.D), 'Min-heap (top ↑)', 'node · time'),
            legend: [['active', 'popped now'], ['cmp', 'reached, may improve'], ['done', 'final time'], ['no', 'never reached']],
            random: () => { const keys = Object.keys(ND_PRESETS); const g = keys[Math.floor(Math.random() * keys.length)]; return { g, k: String(1 + Math.floor(Math.random() * ND_PRESETS[g].pos.length)) }; },
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'Time and extra space with a binary heap?', options: ['O(E log V) time, O(V + E) space', 'O(V + E) time, O(1) space', 'O(V × E) time', 'O(V!) time'], answer: 0, why: 'Each wire can push one heap entry (O(log) each). The graph and heap take O(V + E).' },
          { q: 'Why can we skip a popped entry when d > dist[u]?', options: ['It is a bug', 'A faster time for u was found after this entry was pushed, so this one is out of date', 'Heaps store duplicates on purpose', 'To save memory'], answer: 1, why: 'We never delete old entries from the heap; we just ignore them when they come out.' },
          { q: 'Why is the answer the MAXIMUM of the distances?', options: ['Because the signal travels in parallel: everyone has it once the slowest one does', 'Because we add all times', 'Because the heap is a max-heap', 'It should be the minimum'], answer: 0, why: 'All paths run at the same time. The moment the last computer hears it, everyone has.' },
        ],
      },
    ],
  });

  /* ===================== 2. Reconstruct Itinerary ===================== */
  const RI_CODE = `
// airport -> its outgoing tickets, smallest name on top
unordered_map<string, priority_queue<string, vector<string>, greater<string>>> out;
vector<string> route;

void visit(const string& at) {
    auto& next = out[at];
    while (!next.empty()) {
        string to = next.top(); next.pop();   // use the smallest ticket first
        visit(to);
    }
    route.push_back(at);                      // stuck here: add it on the way back
}

vector<string> findItinerary(vector<vector<string>>& tickets, string start) {
    for (auto& t : tickets) out[t[0]].push(t[1]);
    visit(start);
    reverse(route.begin(), route.end());      // we built it backwards
    return route;
}`;
  const RIL = lineOf(RI_CODE);
  function riSim(T, start) {
    const out = {};
    T.forEach(([a, b], i) => (out[a] = out[a] || []).push([b, i]));
    for (const a in out) out[a].sort((x, y) => (x[0] < y[0] ? -1 : x[0] > y[0] ? 1 : x[1] - y[1]));
    return out;
  }
  function riFrames(T, start, airports) {
    const out = riSim(T, start);
    const used = new Set(), route = [], stack = [];
    const F = [];
    let cur = null;
    const push = (o) => {
      const marks = {}, emarks = {};
      airports.forEach((a) => { const left = (out[a] || []).length; marks[a] = stack.includes(a) ? 'cmp' : left === 0 && route.includes(a) ? 'done' : ''; });
      if (stack.length) marks[stack[stack.length - 1]] = 'active';
      T.forEach((_, i) => (emarks['t' + i] = used.has(i) ? 'done' : ''));
      Object.assign(emarks, o.em || {});
      Object.assign(marks, o.mk || {});
      F.push({
        line: o.line, msg: o.msg, wait: o.wait, marks, emarks, labels: { [start]: 'start' },
        badges: Object.fromEntries(airports.map((a) => [a, (out[a] || []).length + ' left'])),
        panel: stack.slice().reverse().map((a, i) => ({ id: 'v' + (stack.length - 1 - i) + a, main: `visit(${a})`, cls: i === 0 ? 'active' : '' })),
        vars: { 'tickets used': `${used.size}/${T.length}`, 'route (backwards)': route.join(' ') || '—' },
      });
    };
    push({ line: RIL('for (auto& t : tickets)'), msg: `Each arrow is one ticket. Badges show how many tickets leave each airport. We must use <b>every</b> ticket once, starting at ${start}.` });
    function visit(at) {
      stack.push(at);
      push({ line: RIL('auto& next = out[at]'), wait: 0.8, msg: `visit(${at}): ${(out[at] || []).length ? 'tickets leave from here: ' + out[at].map((x) => x[0]).join(', ') + '.' : 'no tickets left from here.'}` });
      while ((out[at] || []).length) {
        const [to, ti] = out[at].shift();
        used.add(ti);
        push({ line: RIL('string to = next.top()'), em: { ['t' + ti]: 'active' }, msg: `The smallest destination from ${at} is <b>${to}</b>. Use that ticket and fly there.` });
        visit(to);
      }
      route.push(at);
      push({ line: RIL('route.push_back(at)'), wait: 0.9, msg: `${at} has no unused tickets left, so we are stuck here. Add <b>${at}</b> to the route (we are building it from the end).` });
      stack.pop();
    }
    visit(start);
    route.reverse();
    push({ line: RIL('reverse(route.begin()'), wait: 2.4, msg: `Reverse it. Itinerary: <b>${route.join(' → ')}</b>. Every ticket is used exactly once.` });
    F.result = route.slice();
    return F;
  }
  function riData(airports, T) {
    const pos = circlePos(airports.length);
    return { nodes: airports.map((a, i) => ({ id: a, x: pos[i][0], y: pos[i][1] })), edges: T.map(([a, b], i) => ({ a, b, key: 't' + i })), directed: true, width: 600, height: 340 };
  }
  function parseTickets(v) {
    const start = String(v.s).trim().toUpperCase();
    const parts = String(v.t).toUpperCase().split(/[,;]+/).map((p) => p.trim()).filter(Boolean);
    if (!parts.length) throw new Error('Please type some tickets, like ABE-BOX.');
    if (parts.length > 8) throw new Error('Please use at most 8 tickets so it fits on screen.');
    const seen = new Set();
    const T = parts.map((p) => {
      const m = /^([A-Z]{3})\s*(?:-|>|\s)\s*([A-Z]{3})$/.exec(p);
      if (!m) throw new Error(`"${p}" is not a ticket. Write two 3-letter airport codes, like ABE-BOX.`);
      if (m[1] === m[2]) throw new Error(`"${p}" flies to the same airport.`);
      if (seen.has(m[1] + m[2])) throw new Error(`"${p}" is listed twice. Please keep tickets different here.`);
      seen.add(m[1] + m[2]);
      return [m[1], m[2]];
    });
    const airports = [...new Set(T.flat())].sort();
    if (airports.length > 7) throw new Error('Please use at most 7 different airports.');
    if (!airports.includes(start)) throw new Error(`The start "${start}" must appear in the tickets.`);
    // all tickets must form one trip from start
    const out = riSim(T, start), route = [];
    (function go(a) { while ((out[a] || []).length) go(out[a].shift()[0]); route.push(a); })(start);
    if (route.length !== T.length + 1) throw new Error(`These tickets can't all be used in one trip starting at ${start}. Try changing one.`);
    return { T, start, airports, D: riData(airports, T) };
  }
  const RI_RANDOM = [
    { s: 'ABE', t: 'ABE-BOX, ABE-CAT, CAT-DOT, DOT-ABE, BOX-ELK' },
    { s: 'MOO', t: 'MOO-ZAP, MOO-KIT, KIT-MOO, ZAP-RIO, RIO-KIT, KIT-ZAP' },
    { s: 'SUN', t: 'SUN-ICE, ICE-SUN, SUN-FOG, FOG-ICE, ICE-RAY' },
    { s: 'OAK', t: 'OAK-PIE, PIE-OAK, OAK-JAM, JAM-PIE, PIE-HEN, HEN-JAM' },
  ];

  DSA.problem({
    slug: 'reconstruct-itinerary', cat: 'advanced-graphs', n: 2,
    title: 'Reconstruct Itinerary', diff: 'Hard', pattern: 'Euler path (Hierholzer\'s DFS)', chapter: 'graphs',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>You find a pile of plane tickets, each "from → to". They all belong to <b>one trip</b> that starts at a known airport.</p>
<p>Put them back in order so that <b>every ticket is used exactly once</b>. If more than one order works, return the one that is smallest alphabetically (compare airport by airport).</p>
<p>Example from ABE with tickets ABE→BOX, ABE→CAT, CAT→ABE → <b>ABE CAT ABE BOX</b>.</p>`,
        visual(stage) {
          const T = [['ABE', 'BOX'], ['ABE', 'CAT'], ['CAT', 'ABE']];
          const D = riData(['ABE', 'BOX', 'CAT'], T);
          DSA.scene(stage, {
            build: () => [
              { labels: { ABE: 'start' }, msg: 'Three tickets. Each arrow must be flown once.' },
              { labels: { ABE: 'start' }, emarks: { t1: 'done', t2: 'done', t0: 'done' }, marks: { ABE: 'done', BOX: 'done', CAT: 'done' }, msg: 'ABE → CAT → ABE → BOX uses all three. (ABE → BOX first would leave us stuck at BOX.)' },
            ],
            view: (b) => netView(b, D),
          });
        },
      },
      {
        title: 'The slow way: try every order', tag: 'Idea',
        text: `<p>Backtracking: always try the smallest ticket first; if you get stuck before using every ticket, undo and try the next one.</p>
<p>It works, but in the worst case it explores a huge number of orders: <b>exponential</b> time.</p>`,
        visual(stage) {
          const T = [['ABE', 'BOX'], ['ABE', 'CAT'], ['CAT', 'ABE']];
          const D = riData(['ABE', 'BOX', 'CAT'], T);
          DSA.scene(stage, {
            speed: 1100,
            build: () => [
              { emarks: { t0: 'active' }, marks: { ABE: 'active' }, msg: 'Smallest first: ABE → BOX.' },
              { emarks: { t0: 'no' }, marks: { BOX: 'no' }, msg: 'Stuck at BOX with 2 tickets unused. Undo!' },
              { emarks: { t1: 'done', t2: 'done', t0: 'done' }, marks: { ABE: 'done' }, msg: 'Try ABE → CAT → ABE → BOX instead. Works, but undoing can repeat a lot of work.' },
            ],
            view: (b) => netView(b, D),
          });
        },
      },
      {
        title: 'The key idea: write the route on the way back', tag: 'Analogy',
        text: `<p>Picture walking a trail and dropping each ticket as you use it. Always take the smallest ticket. When you are <b>stuck</b> (no tickets left where you stand), that place must be the <b>end</b> of what remains, so write it down and step back.</p>
<p>Places are written in reverse finishing order; reverse the list at the end. This is <b>Hierholzer's algorithm</b> for an Euler path. No undoing is needed. Each ticket is used once: <b>O(E log E)</b> for keeping tickets sorted.</p>`,
        visual(stage) {
          const T = [['ABE', 'BOX'], ['ABE', 'CAT'], ['CAT', 'ABE']];
          const D = riData(['ABE', 'BOX', 'CAT'], T);
          DSA.scene(stage, { speed: 1100, build: () => riFrames(T, 'ABE', ['ABE', 'BOX', 'CAT']), view: (b) => withPanel(b, (x) => netView(x, D), 'Call stack (top ↑)', '') });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<ol><li>Group tickets by start airport, smallest destination first.</li><li><code>visit(at)</code>: while <code>at</code> has tickets, take the smallest and visit its destination.</li><li>When none are left, push <code>at</code> onto <code>route</code>.</li><li>Reverse <code>route</code>.</li></ol>
<p>Watch the early dead end: it lands at the <b>end</b> of the itinerary.</p>`,
        visual(stage) {
          V.player(stage, {
            code: RI_CODE, codeTitle: 'reconstruct_itinerary.cpp', speed: 1000,
            inputs: [{ name: 's', label: 'start', value: 'ABE', small: true }, { name: 't', label: 'tickets', value: RI_RANDOM[0].t }],
            hint: 'Tickets like ABE-BOX (3-letter codes), separated by commas. Up to 8 tickets.',
            parse: parseTickets,
            build: (d) => riFrames(d.T, d.start, d.airports),
            view: (b, d) => withPanel(b, (x) => netView(x, d.D), 'Call stack (top ↑)', 'newest call on top'),
            legend: [['active', 'current airport / ticket'], ['cmp', 'on the call stack'], ['done', 'ticket used / airport finished']],
            random: () => RI_RANDOM[Math.floor(Math.random() * RI_RANDOM.length)],
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'Time and extra space for E tickets?', options: ['O(E log E) time, O(E) space', 'O(E!) time', 'O(E²) time, O(1) space', 'O(log E) time'], answer: 0, why: 'Each ticket is pushed and popped from a heap once (log E each). The heaps, route and recursion hold O(E) items.' },
          { q: 'Why add an airport to the route only when we are stuck?', options: ['To save memory', 'A place with no tickets left must be the end of the remaining trip, so it belongs at the back', 'Because the heap is empty', 'It is a style choice'], answer: 1, why: 'Building from the back lets detours (dead ends) settle at the end automatically, without backtracking.' },
          { q: 'Why is a min-heap (smallest first) used for each airport?', options: ['To get the alphabetically smallest valid itinerary', 'To make it faster', 'Because tickets are numbers', 'To find the shortest trip'], answer: 0, why: 'Trying destinations in alphabetical order produces the smallest itinerary among the valid ones.' },
        ],
      },
    ],
  });

  /* ===================== 3. Min Cost to Connect All Points ===================== */
  const MC_CODE = `
int minCostConnectPoints(vector<vector<int>>& pts) {
    int n = pts.size(), total = 0;
    vector<int> best(n, INT_MAX);       // cheapest link from the tree to each point
    vector<bool> inTree(n, false);
    best[0] = 0;                        // start the tree at point 0
    for (int round = 0; round < n; round++) {
        int u = -1;
        for (int i = 0; i < n; i++)     // pick the cheapest point still outside
            if (!inTree[i] && (u == -1 || best[i] < best[u])) u = i;
        inTree[u] = true;
        total += best[u];
        for (int v = 0; v < n; v++) {   // u may offer cheaper links to others
            if (inTree[v]) continue;
            int d = abs(pts[u][0] - pts[v][0]) + abs(pts[u][1] - pts[v][1]);
            if (d < best[v]) best[v] = d;
        }
    }
    return total;
}`;
  const MCL = lineOf(MC_CODE);
  const manhattan = (p, q) => Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]);
  function mcData(pts) {
    const nodes = pts.map(([x, y], i) => ({ id: i, x: 60 + x * 48, y: 300 - y * 25 }));
    const edges = [];
    for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) edges.push({ a: i, b: j, w: manhattan(pts[i], pts[j]), hidden: true });
    return { nodes, edges, width: 600, height: 340, r: 18 };
  }
  function mcFrames(pts) {
    const n = pts.length;
    const best = Array(n).fill(Infinity), via = Array(n).fill(-1), inTree = Array(n).fill(false);
    const tree = {};
    let total = 0, u = null;
    const F = [];
    const push = (o) => {
      const marks = {}, emarks = Object.assign({}, tree), badges = {}, labels = {};
      for (let i = 0; i < n; i++) {
        marks[i] = inTree[i] ? 'done' : best[i] < Infinity ? 'cmp' : '';
        badges[i] = inTree[i] ? null : fmt(best[i]);
        if (badges[i] == null) delete badges[i];
        labels[i] = `(${pts[i][0]},${pts[i][1]})`;
        if (!inTree[i] && via[i] >= 0) emarks[Math.min(i, via[i]) + '-' + Math.max(i, via[i])] = 'cmp';
      }
      if (u != null) marks[u] = 'active';
      Object.assign(marks, o.mk || {});
      Object.assign(emarks, o.em || {});
      F.push({ line: o.line, msg: o.msg, wait: o.wait, marks, emarks, badges, labels, vars: { u: u == null ? '—' : u, total, 'in tree': inTree.filter(Boolean).length + '/' + n } });
    };
    push({ line: MCL('vector<int> best'), msg: 'Linking two points costs their <b>Manhattan distance</b> |x1−x2| + |y1−y2|. Badges show the cheapest known link from the tree to each point.' });
    best[0] = 0;
    push({ line: MCL('best[0] = 0'), msg: 'Start the tree at point 0 (cost 0).' });
    for (let round = 0; round < n; round++) {
      let pick = -1;
      for (let i = 0; i < n; i++) if (!inTree[i] && (pick === -1 || best[i] < best[pick])) pick = i;
      u = pick;
      const link = via[u] >= 0 ? Math.min(u, via[u]) + '-' + Math.max(u, via[u]) : null;
      push({ line: MCL('if (!inTree[i] && (u == -1'), em: link ? { [link]: 'active' } : {}, msg: round === 0 ? 'The cheapest point outside the tree is point 0 itself.' : `The cheapest point outside is <b>${u}</b>, linked to ${via[u]} for <b>${best[u]}</b>.` });
      inTree[u] = true; total += best[u];
      if (link) tree[link] = 'done';
      push({ line: [MCL('inTree[u] = true'), MCL('total += best[u]')], msg: `Add point ${u} to the tree. total = <b>${total}</b>.` });
      let any = false;
      for (let v = 0; v < n; v++) {
        if (inTree[v]) continue;
        const d = manhattan(pts[u], pts[v]);
        const key = Math.min(u, v) + '-' + Math.max(u, v);
        if (d < best[v]) {
          const old = best[v];
          best[v] = d; via[v] = u; any = true;
          push({ line: MCL('if (d < best[v]) best[v] = d'), em: { [key]: 'active' }, wait: 0.8, msg: `From ${u} to point ${v} costs ${d}, cheaper than ${fmt(old)}. best[${v}] = <b>${d}</b>.` });
        }
      }
      if (!any && round < n - 1) push({ line: MCL('int d = abs('), wait: 0.7, msg: `Point ${u} offers no cheaper links.` });
    }
    u = null;
    push({ line: MCL('return total'), wait: 2.4, msg: `All points are connected by the green links. Minimum total cost: <b>${total}</b>.` });
    F.result = total;
    return F;
  }
  function parsePoints(str) {
    const parts = String(str).split(/[,;]+/).map((p) => p.trim()).filter(Boolean);
    if (parts.length < 2) throw new Error('Please type at least 2 points, like 0 0, 3 4.');
    if (parts.length > 7) throw new Error('Please use at most 7 points so it fits on screen.');
    const seen = new Set();
    return parts.map((p) => {
      const m = /^(\d+)\s+(\d+)$/.exec(p);
      if (!m) throw new Error(`"${p}" is not a point. Write x and y separated by a space, like 3 4.`);
      const x = +m[1], y = +m[2];
      if (x > 10 || y > 10) throw new Error('Please keep x and y between 0 and 10.');
      if (seen.has(x + ',' + y)) throw new Error(`Point (${x}, ${y}) is listed twice.`);
      seen.add(x + ',' + y);
      return [x, y];
    });
  }

  DSA.problem({
    slug: 'min-cost-connect-points', cat: 'advanced-graphs', n: 3,
    title: 'Min Cost to Connect All Points', diff: 'Medium', pattern: 'Minimum spanning tree (Prim\'s)', chapter: 'graphs',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>You get points on a grid. Linking two points costs their <b>Manhattan distance</b>: |x1 − x2| + |y1 − y2| (like walking city blocks).</p>
<p>Connect <b>all</b> points (directly or through others) for the smallest total cost.</p>
<p>The cheapest set of links never contains a loop, so it is a <b>minimum spanning tree</b>.</p>`,
        visual(stage) {
          const pts = [[0, 0], [2, 2], [5, 2], [7, 0], [3, 8]];
          const D = mcData(pts);
          const fr = mcFrames(pts), last = fr[fr.length - 1];
          DSA.scene(stage, {
            build: () => [
              { labels: last.labels, msg: 'Five points. How do we join them all as cheaply as possible?' },
              { labels: last.labels, emarks: last.emarks, marks: last.marks, msg: `These green links connect everyone for a total of <b>${fr.result}</b>. No cheaper set exists.` },
            ],
            view: (b) => netView(b, D),
          });
        },
      },
      {
        title: 'The slow way: try every set of links', tag: 'Idea',
        text: `<p>With n points there are n(n−1)/2 possible links. You could try every set of n − 1 links, keep those that connect everyone, and pick the cheapest.</p>
<p>The number of such sets explodes: <b>exponential</b> time.</p>`,
        visual(stage) {
          const pts = [[0, 0], [2, 2], [5, 2], [7, 0]];
          const D = mcData(pts);
          const sets = [[['0-1', '1-2', '2-3'], 10], [['0-1', '0-2', '0-3'], 18], [['0-3', '1-3', '2-3'], 16], [['0-2', '1-2', '2-3'], 14]];
          DSA.scene(stage, {
            speed: 1100,
            build: () => sets.map(([s2, c], i) => ({ emarks: Object.fromEntries(s2.map((k) => [k, i === 0 ? 'done' : 'cmp'])), labels: Object.fromEntries(pts.map((p, j) => [j, `(${p[0]},${p[1]})`])), vars: { 'sets tried': i + 1, cost: c }, msg: `Try links ${s2.join(', ')}: cost ${c}. There are many more sets to try…` })),
            view: (b) => netView(b, D),
          });
        },
      },
      {
        title: 'The key idea: grow a tree by the cheapest link', tag: 'Analogy',
        text: `<p>Picture building a road network from one town. At each step, build the <b>cheapest road</b> that reaches a town not yet connected. Never build a road between two connected towns.</p>
<p>This is <b>Prim's algorithm</b>. Keep <code>best[v]</code> = cheapest link from the tree to v. Pick the smallest, add it, and let it offer cheaper links. With all pairs possible, the simple array version is <b>O(n²)</b>.</p>`,
        visual(stage) {
          const pts = [[0, 0], [3, 3], [6, 0], [1, 6]];
          const D = mcData(pts);
          DSA.scene(stage, { speed: 1000, build: () => mcFrames(pts), view: (b) => netView(b, D) });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<ol><li>best[0] = 0, all others ∞.</li><li>n times: pick the point outside the tree with the smallest <code>best</code>, add it, add its cost to <code>total</code>.</li><li>Update <code>best[v]</code> for every outside point using the new point.</li></ol>
<p>Blue dashed-in links are the current cheapest offers; green links are built.</p>`,
        visual(stage) {
          V.player(stage, {
            code: MC_CODE, codeTitle: 'min_cost_connect.cpp', speed: 1000,
            inputs: [{ name: 'p', label: 'points (x y)', value: '0 0, 2 2, 3 9, 5 2, 7 0, 9 6' }],
            hint: 'Up to 7 points, x and y from 0 to 10, separated by commas.',
            parse: (v) => { const pts = parsePoints(v.p); return { pts, D: mcData(pts) }; },
            build: (d) => mcFrames(d.pts),
            view: (b, d) => netView(b, d.D),
            legend: [['active', 'picked / being checked'], ['cmp', 'best offer so far'], ['done', 'in the tree']],
            random: () => {
              const n = 5 + Math.floor(Math.random() * 2), seen = new Set(), P = [];
              while (P.length < n) { const x = Math.floor(Math.random() * 11), y = Math.floor(Math.random() * 11); if (!seen.has(x + ',' + y)) { seen.add(x + ',' + y); P.push(x + ' ' + y); } }
              return { p: P.join(', ') };
            },
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'Time and extra space of this Prim version?', options: ['O(n²) time, O(n) space', 'O(n log n) time', 'O(2ⁿ) time', 'O(n³) time'], answer: 0, why: 'n rounds, each scanning all n points twice. Only best[] and inTree[] are stored.' },
          { q: 'How many links does the final answer use for n points?', options: ['n', 'n − 1', 'n(n−1)/2', 'It varies a lot'], answer: 1, why: 'A spanning tree on n points always has exactly n − 1 edges.' },
          { q: 'Cost to link (1, 2) and (4, 6)?', options: ['5', '7', '25', '3'], answer: 1, why: '|1 − 4| + |2 − 6| = 3 + 4 = 7.' },
        ],
      },
    ],
  });

  /* ===================== 4. Swim in Rising Water ===================== */
  const SW_CODE = `
int swimInWater(vector<vector<int>>& g) {
    int n = g.size();
    // min-heap of {time needed so far, r, c}
    priority_queue<array<int, 3>, vector<array<int, 3>>, greater<>> pq;
    vector<vector<bool>> seen(n, vector<bool>(n, false));
    pq.push({g[0][0], 0, 0});
    seen[0][0] = true;
    int dr[] = {1, -1, 0, 0}, dc[] = {0, 0, 1, -1};
    while (!pq.empty()) {
        auto [t, r, c] = pq.top(); pq.pop();     // the lowest water level we can manage
        if (r == n - 1 && c == n - 1) return t;
        for (int k = 0; k < 4; k++) {
            int nr = r + dr[k], nc = c + dc[k];
            if (nr < 0 || nc < 0 || nr >= n || nc >= n || seen[nr][nc]) continue;
            seen[nr][nc] = true;
            pq.push({max(t, g[nr][nc]), nr, nc}); // wait for the taller cell
        }
    }
    return -1;
}`;
  const SWL = lineOf(SW_CODE);
  function swFrames(G) {
    const n = G.length;
    const seen = G.map((r) => r.map(() => false)), popped = G.map((r) => r.map(() => false));
    const par = {};
    const pq = [];
    const cmp = (a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
    let cur = null;
    const F = [];
    const push = (o) => {
      const marks = {};
      for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
        const k = r + ',' + c;
        if (popped[r][c]) marks[k] = 'done';
        else if (seen[r][c]) marks[k] = 'cmp';
      }
      (o.path || []).forEach((k) => (marks[k] = 'purple'));
      if (cur) marks[cur.join(',')] = 'active';
      (o.nw || []).forEach((k) => (marks[k] = 'swap'));
      F.push({
        grid: G.map((r) => r.slice()), marks, rowLabels: idxLabels(n), colLabels: idxLabels(n), title: 'start (0,0) → goal (' + (n - 1) + ',' + (n - 1) + ')',
        line: o.line, msg: o.msg, wait: o.wait,
        panel: pq.slice(0, 8).map((e, i) => ({ id: 'h' + e[1] + '_' + e[2], main: `(${e[1]},${e[2]})`, sub: 't=' + e[0], cls: (o.nw || []).includes(e[1] + ',' + e[2]) ? 'swap' : i === 0 ? 'cmp' : '' })),
        panelNote: pq.length > 8 ? `${pq.length} entries` : null,
        vars: { t: o.t == null ? '—' : o.t, 'r,c': cur ? cur.join(',') : '—', 'heap size': pq.length },
      });
    };
    push({ line: SWL('int n = g.size()'), msg: 'Each number is a height. At time t the water level is t, and you may swim into a cell only if its height ≤ t. What is the earliest t to get from the top-left to the bottom-right?' });
    pqPush(pq, [G[0][0], 0, 0], cmp); seen[0][0] = true;
    push({ line: [SWL('pq.push({g[0][0], 0, 0})'), SWL('seen[0][0] = true')], nw: ['0,0'], msg: `Even the start needs t ≥ ${G[0][0]}. Push (t=${G[0][0]}, 0, 0).` });
    while (pq.length) {
      const [t, r, c] = pq.shift();
      cur = [r, c]; popped[r][c] = true;
      if (r === n - 1 && c === n - 1) {
        const path = []; let k = r + ',' + c; while (k) { path.push(k); k = par[k]; }
        cur = null;
        push({ line: SWL('if (r == n - 1 && c == n - 1) return t'), t, path, wait: 2.4, msg: `The goal comes out of the heap with t = <b>${t}</b>. The purple route never climbs above ${t}. Answer: <b>${t}</b>.` });
        F.result = t;
        return F;
      }
      const nw = [];
      DIRS.forEach(([dr, dc]) => {
        const nr = r + dr, nc = c + dc;
        if (nr < 0 || nc < 0 || nr >= n || nc >= n || seen[nr][nc]) return;
        seen[nr][nc] = true;
        par[nr + ',' + nc] = r + ',' + c;
        pqPush(pq, [Math.max(t, G[nr][nc]), nr, nc], cmp);
        nw.push(nr + ',' + nc);
      });
      push({ line: nw.length ? [SWL('pq.push({max(t, g[nr][nc])'), SWL('auto [t, r, c] = pq.top()')] : SWL('auto [t, r, c] = pq.top()'), t, nw, wait: 0.9, msg: `Pop (${r},${c}) needing t = <b>${t}</b>, the smallest in the heap. ${nw.length ? 'Push its new neighbors with t = max(' + t + ', their height): ' + nw.map((k) => '(' + k + ')').join(' ') + '.' : 'No new neighbors.'}` });
    }
    F.result = -1;
    return F;
  }

  DSA.problem({
    slug: 'swim-rising-water', cat: 'advanced-graphs', n: 4,
    title: 'Swim in Rising Water', diff: 'Hard', pattern: 'Dijkstra on a grid (minimize the max)', chapter: 'graphs',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>An n × n grid holds heights. It is raining: at time <b>t</b>, the water is at level t everywhere. You can swim from a cell to a neighbor (up/down/left/right) instantly, but only if <b>both</b> heights are ≤ t.</p>
<p>What is the <b>smallest t</b> at which you can get from the top-left to the bottom-right?</p>
<p>In other words: find a route whose <b>highest cell</b> is as low as possible.</p>`,
        visual(stage) {
          const G = [[0, 2, 4], [6, 1, 5], [7, 8, 3]];
          const fr = swFrames(G), last = fr[fr.length - 1];
          DSA.scene(stage, {
            build: () => [
              Object.assign({}, fr[0], { marks: {}, panel: undefined, msg: 'Heights. You start at 0 (top-left) and want to reach 3 (bottom-right).' }),
              { grid: G, marks: last.marks, rowLabels: last.rowLabels, colLabels: last.colLabels, msg: `The purple route never climbs above <b>${fr.result}</b>, and no route does better. Answer: <b>${fr.result}</b>.` },
            ],
            view: (b) => V.gridView(b),
          });
        },
      },
      {
        title: 'The slow way: test every t', tag: 'Idea',
        text: `<p>Try t = 0, 1, 2, … and for each one run a flood fill to see if the goal is reachable using only cells ≤ t.</p>
<p>Up to n² values of t, each needing an O(n²) search: <b>O(n⁴)</b>. (Binary searching t brings it to O(n² log n), but there is a neater way.)</p>`,
        visual(stage) {
          const G = [[0, 2, 4], [6, 1, 5], [7, 8, 3]];
          DSA.scene(stage, {
            speed: 1000,
            build: () => [2, 3, 4, 5].map((t) => {
              const m = {}; const ok = new Set();
              const st = G[0][0] <= t ? [[0, 0]] : [];
              st.forEach(([r, c]) => ok.add(r + ',' + c));
              while (st.length) { const [r, c] = st.pop(); DIRS.forEach(([dr, dc]) => { const nr = r + dr, nc = c + dc; if (nr >= 0 && nc >= 0 && nr < 3 && nc < 3 && G[nr][nc] <= t && !ok.has(nr + ',' + nc)) { ok.add(nr + ',' + nc); st.push([nr, nc]); } }); }
              ok.forEach((k) => (m[k] = 'cmp'));
              const reach = ok.has('2,2');
              if (reach) m['2,2'] = 'done';
              return { grid: G, marks: m, vars: { t }, msg: `t = ${t}: flood fill from the start over cells ≤ ${t}… ${reach ? '<b>reaches the goal!</b>' : 'goal not reached.'}` };
            }),
            view: (b) => V.gridView(b),
          });
        },
      },
      {
        title: 'The key idea: always swim to the lowest edge', tag: 'Analogy',
        text: `<p>Think of the water slowly rising around your reachable area. The next cell you can enter is always the <b>lowest</b> one on the edge of that area.</p>
<p>That is Dijkstra with a twist: a route's cost is its <b>highest cell</b>, so moving to a neighbor costs <code>max(t, height)</code>. Pop the smallest from a min-heap; when the goal pops, that t is the answer. <b>O(n² log n)</b>.</p>`,
        visual(stage) {
          DSA.scene(stage, { speed: 1000, build: () => swFrames([[0, 2, 4], [6, 1, 5], [7, 8, 3]]), view: (b) => withPanel(b, (x) => V.gridView(x), 'Min-heap (top ↑)', '') });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<ol><li>Push the start with t = its height.</li><li>Pop the entry with the smallest t. If it is the goal, return t.</li><li>Push each unseen neighbor with <code>max(t, height)</code>.</li></ol>
<p>Type a square grid: rows separated by <code>;</code>.</p>`,
        visual(stage) {
          V.player(stage, {
            code: SW_CODE, codeTitle: 'swim_rising_water.cpp', speed: 950,
            inputs: [{ name: 'g', label: 'heights', value: '3 2 9 10; 4 8 1 11; 5 6 7 12; 14 13 15 0' }],
            hint: 'A square grid up to 5 × 5, heights 0–99.',
            parse: (v) => { const G = parseNumGrid(v.g, 0, 99); if (G.length !== G[0].length) throw new Error(`The grid must be square: you typed ${G.length} rows of ${G[0].length}.`); if (G.length < 2) throw new Error('Please use at least a 2 × 2 grid.'); return { G }; },
            build: (d) => swFrames(d.G),
            view: (b) => withPanel(b, (x) => V.gridView(x), 'Min-heap (top ↑)', 'cell · t'),
            legend: [['active', 'popped now'], ['swap', 'just pushed'], ['cmp', 'in the heap'], ['done', 'popped'], ['purple', 'best route']],
            random: () => { const n = 4; const a = shuffle(Array.from({ length: n * n }, (_, i) => i)); return { g: Array.from({ length: n }, (_, r) => a.slice(r * n, r * n + n).join(' ')).join('; ') }; },
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'Time and extra space for an n × n grid?', options: ['O(n² log n) time, O(n²) space', 'O(n²) time, O(1) space', 'O(n⁴) time', 'O(2ⁿ) time'], answer: 0, why: 'Each of the n² cells is pushed and popped once, each heap operation costing O(log n²) = O(log n).' },
          { q: 'What is pushed for a neighbor with height h when the current time is t?', options: ['t + h', 'max(t, h)', 'min(t, h)', 'h'], answer: 1, why: 'The route\'s cost is its highest cell. Entering a taller cell raises it to h; a lower cell keeps it at t.' },
          { q: 'Why can we return as soon as the goal is popped?', options: ['Because it was pushed last', 'The heap pops the smallest t first, so no later route can need a lower level', 'Because the grid is square', 'We cannot; we must empty the heap'], answer: 1, why: 'Like Dijkstra: everything still in the heap needs at least this t.' },
        ],
      },
    ],
  });

  /* ===================== 5. Alien Dictionary ===================== */
  const AD_CODE = `
string alienOrder(vector<string>& words) {
    unordered_map<char, unordered_set<char>> after;   // a -> letters that come after a
    unordered_map<char, int> need;                    // arrows pointing into each letter
    for (auto& w : words)
        for (char ch : w) need[ch] += 0;              // make sure every letter is listed
    for (int i = 0; i + 1 < words.size(); i++) {
        const string& a = words[i];
        const string& b = words[i + 1];
        int len = min(a.size(), b.size());
        if (a.size() > b.size() && a.compare(0, len, b) == 0) return "";   // "abc" before "ab"
        for (int j = 0; j < len; j++) {
            if (a[j] != b[j]) {                       // the first difference decides
                if (!after[a[j]].count(b[j])) {
                    after[a[j]].insert(b[j]);
                    need[b[j]]++;
                }
                break;                                // later letters tell us nothing
            }
        }
    }
    queue<char> q;
    for (auto& [ch, k] : need)
        if (k == 0) q.push(ch);                       // nothing must come before ch
    string order;
    while (!q.empty()) {
        char c = q.front(); q.pop();
        order += c;
        for (char nx : after[c])
            if (--need[nx] == 0) q.push(nx);
    }
    return order.size() == need.size() ? order : "";  // leftovers are stuck in a loop
}`;
  const ADL = lineOf(AD_CODE);
  // graph + several side strips. specs: [{key, title, foot}], frame[key] = items, frame[key + 'Note']
  function withPanels(box, makeView, specs) {
    const wrap = h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '12px', width: '100%', alignItems: 'center', justifyContent: 'center' } });
    const vBox = h('div', { style: { flex: '1 1 300px', minWidth: '0', maxWidth: '560px' } });
    const pBox = h('div', { style: { display: 'flex', gap: '10px', justifyContent: 'center', alignItems: 'flex-start' } });
    wrap.append(vBox, pBox);
    box.appendChild(wrap);
    const v = makeView(vBox);
    const ps = specs.map((sp) => ({ sp, p: sidePanel(pBox, sp.title, sp.foot) }));
    return { update(f, i, fr) { v.update(f, i, fr); ps.forEach(({ sp, p }) => p.update(f[sp.key] || [], f[sp.key + 'Note'])); } };
  }
  function adAnalyze(words) {
    const letters = [...new Set(words.join(''))].sort();
    const E = [];
    let bad = null;
    for (let i = 0; i + 1 < words.length; i++) {
      const a = words[i], b = words[i + 1], len = Math.min(a.length, b.length);
      if (a.length > b.length && a.slice(0, len) === b) { bad = i; break; }
      for (let j = 0; j < len; j++) if (a[j] !== b[j]) { if (!E.some(([x, y]) => x === a[j] && y === b[j])) E.push([a[j], b[j]]); break; }
    }
    return { letters, E, bad };
  }
  function adData(words) {
    const A = adAnalyze(words);
    const pos = circlePos(A.letters.length);
    return { letters: A.letters, D: { nodes: A.letters.map((c, i) => ({ id: c, x: pos[i][0], y: pos[i][1] })), edges: A.E.map(([a, b]) => ({ a, b, hidden: true })), directed: true, width: 600, height: 340 } };
  }
  function adFrames(words, letters) {
    const after = {}, need = {};
    letters.forEach((c) => { after[c] = []; need[c] = 0; });
    const shown = {};
    const q = [], order = [];
    let phase = 1, cur = null;
    const F = [];
    const push = (o) => {
      const marks = {}, emarks = {};
      letters.forEach((c) => (marks[c] = order.includes(c) ? 'done' : q.includes(c) ? 'cmp' : ''));
      if (cur) marks[cur] = 'active';
      for (const k in shown) emarks[k] = phase === 2 && order.includes(k[0]) ? 'dim' : 'show';
      Object.assign(marks, o.mk || {});
      Object.assign(emarks, o.em || {});
      F.push({
        line: o.line, msg: o.msg, wait: o.wait, marks, emarks,
        badges: Object.fromEntries(letters.map((c) => [c, 'need ' + need[c]])),
        words: words.map((w, i) => ({ id: 'w' + i, main: w, cls: (o.pair || []).includes(i) ? (o.badPair ? 'no' : 'active') : '' })),
        queue: q.map((c) => ({ id: 'q' + c, main: c, cls: o.newQ && o.newQ.includes(c) ? 'active' : '' })),
        vars: { phase: phase === 1 ? '1: compare neighbors' : '2: topological sort', order: '"' + order.join('') + '"' },
      });
    };
    push({ line: ADL('need[ch] += 0'), msg: `The words are sorted in the alien alphabet. Letters used: <b>${letters.join(' ')}</b>. Compare each word with the next one to learn which letter comes first.` });
    for (let i = 0; i + 1 < words.length; i++) {
      const a = words[i], b = words[i + 1], len = Math.min(a.length, b.length);
      if (a.length > b.length && a.slice(0, len) === b) {
        push({ line: ADL('a.compare(0, len, b) == 0'), pair: [i, i + 1], badPair: true, wait: 2.4, msg: `"${a}" comes before "${b}", but "${b}" is the start of "${a}". In any alphabet the shorter one must come first, so the list is impossible. Return <b>""</b>.` });
        F.result = '';
        return F;
      }
      let j = 0;
      while (j < len && a[j] === b[j]) j++;
      if (j === len) { push({ line: ADL('for (int j = 0; j < len; j++)'), pair: [i, i + 1], wait: 0.9, msg: `"${a}" and "${b}" agree on every shared letter. No new rule.` }); continue; }
      const x = a[j], y = b[j], k = x + '-' + y;
      if (after[x].includes(y)) { push({ line: ADL('if (!after[a[j]].count(b[j]))'), pair: [i, i + 1], em: { [k]: 'active' }, wait: 0.9, msg: `"${a}" vs "${b}": first difference ${x} vs ${y}. We already know ${x} → ${y}.` }); continue; }
      after[x].push(y); need[y]++; shown[k] = true;
      push({ line: [ADL('after[a[j]].insert(b[j])'), ADL('need[b[j]]++')], pair: [i, i + 1], em: { [k]: 'active' }, msg: `"${a}" vs "${b}": they first differ at position ${j}: <b>${x}</b> vs <b>${y}</b>. So ${x} comes before ${y}. Add arrow ${x} → ${y}.` });
    }
    phase = 2;
    letters.forEach((c) => { if (need[c] === 0) q.push(c); });
    push({ line: ADL('if (k == 0) q.push(ch)'), newQ: q.slice(), msg: q.length ? `Now a topological sort. Letters with need 0 (nothing before them): <b>${q.join(', ')}</b>. Queue them.` : 'Every letter has an arrow pointing into it, so none can go first.' });
    while (q.length) {
      cur = q.shift(); order.push(cur);
      push({ line: [ADL('char c = q.front()'), ADL('order += c')], msg: `Take <b>${cur}</b>: it is next in the alphabet. order = "${order.join('')}".` });
      for (const nx of after[cur]) {
        need[nx]--;
        const ready = need[nx] === 0;
        if (ready) q.push(nx);
        push({ line: ADL('if (--need[nx] == 0)'), em: { [cur + '-' + nx]: 'active' }, newQ: ready ? [nx] : null, wait: 0.85, msg: `Arrow ${cur} → ${nx}: need[${nx}] drops to ${need[nx]}.${ready ? ` ${nx} is ready: queue it.` : ''}` });
      }
    }
    cur = null;
    if (order.length < letters.length) {
      const mk = {}; letters.forEach((c) => { if (!order.includes(c)) mk[c] = 'no'; });
      push({ line: ADL('return order.size() == need.size()'), mk, wait: 2.4, msg: `Only ${order.length} of ${letters.length} letters were placed. The red ones form a loop of rules that contradict each other. Return <b>""</b>.` });
      F.result = '';
    } else {
      push({ line: ADL('return order.size() == need.size()'), wait: 2.4, msg: `Every letter is placed. One valid alien alphabet: <b>"${order.join('')}"</b>.` });
      F.result = order.join('');
    }
    return F;
  }
  function parseAlien(v) {
    const words = String(v.w).trim().toLowerCase().split(/[\s,]+/).filter(Boolean);
    if (words.length < 2) throw new Error('Please type at least 2 words.');
    if (words.length > 7) throw new Error('Please use at most 7 words so they fit on screen.');
    words.forEach((w) => { if (!/^[a-z]{1,5}$/.test(w)) throw new Error(`"${w}" should be 1–5 letters a–z.`); });
    const A = adData(words);
    if (A.letters.length > 8) throw new Error('Please use at most 8 different letters.');
    return { words, letters: A.letters, D: A.D };
  }

  DSA.problem({
    slug: 'alien-dictionary', cat: 'advanced-graphs', n: 5,
    title: 'Alien Dictionary', diff: 'Hard', pattern: 'Build a graph from neighbors + topological sort', chapter: 'graphs',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>Aliens use our letters, but in a <b>different order</b>. You get a list of alien words that is already <b>sorted</b> in their alphabet.</p>
<p>Work out an order of the letters that fits. If the list is impossible, return <b>""</b>. If several orders fit, any one is fine.</p>
<p>Example: <code>cat, cab, ac, at, ta, bat</code> → <b>"catb"</b>.</p>`,
        visual(stage) {
          const words = ['cat', 'cab', 'ac', 'at', 'ta', 'bat'];
          const A = adData(words);
          const fr = adFrames(words, A.letters), last = fr[fr.length - 1];
          DSA.scene(stage, {
            build: () => [
              { words: last.words, msg: 'These words are in alien dictionary order. What is their alphabet?' },
              { words: last.words, marks: last.marks, emarks: Object.fromEntries(A.D.edges.map((e) => [e.a + '-' + e.b, 'done'])), msg: `Each arrow is a rule we can read from the list. Following them gives <b>"${fr.result}"</b>.` },
            ],
            view: (b) => withPanels(b, (x) => netView(x, A.D), [{ key: 'words', title: 'Sorted words', foot: '' }]),
          });
        },
      },
      {
        title: 'The slow way: test every alphabet', tag: 'Idea',
        text: `<p>Try every ordering of the letters and check whether the list is sorted under it.</p>
<p>With k letters there are k! orderings, each checked against all the words: <b>O(k! × total letters)</b>. For 26 letters, impossible.</p>`,
        visual(stage) {
          const words = ['ba', 'bc', 'ac'];
          const A = adData(words);
          const tries = ['abc', 'acb', 'bac', 'bca'];
          DSA.scene(stage, {
            speed: 1100,
            build: () => tries.map((t, i) => {
              const ok = t === 'bac';
              return { words: words.map((w, j) => ({ id: 'w' + j, main: w, cls: ok ? 'done' : 'no' })), marks: Object.fromEntries(t.split('').map((c) => [c, ok ? 'done' : 'cmp'])), labels: Object.fromEntries(t.split('').map((c, k) => [c, '#' + (k + 1)])), vars: { 'alphabet tried': t, tries: i + 1 }, msg: ok ? `Alphabet "${t}" keeps the list sorted! But we had to test them one by one.` : `Alphabet "${t}": the list would not be sorted. Next…` };
            }),
            view: (b) => withPanels(b, (x) => netView(x, A.D), [{ key: 'words', title: 'Sorted words', foot: '' }]),
          });
        },
      },
      {
        title: 'The key idea: neighbors give rules', tag: 'Analogy',
        text: `<p>In a real dictionary, "cart" comes before "cast" because at the <b>first different letter</b>, r comes before s. Everything after that tells you nothing.</p>
<p>So compare each word only with the <b>next</b> one and record one rule (an arrow) per pair. Then any order that obeys all arrows is a <b>topological sort</b> (the course-schedule trick). Cost: <b>O(total letters)</b>.</p>
<div class="tip">Watch for "abc" before "ab": that can never be sorted, so return "".</div>`,
        visual(stage) {
          const words = ['ba', 'bc', 'ac', 'cab'];
          const A = adData(words);
          DSA.scene(stage, { speed: 1100, build: () => adFrames(words, A.letters), view: (b) => withPanels(b, (x) => netView(x, A.D), [{ key: 'words', title: 'Sorted words', foot: '' }, { key: 'queue', title: 'Ready queue', foot: '' }]) });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<ol><li>For each pair of neighbors, find the first different letter: arrow <code>a[j] → b[j]</code>. (A longer word before its own prefix → return "".)</li><li>Count incoming arrows (<code>need</code>) and queue letters with need 0.</li><li>Pop letters into <code>order</code>, lowering <code>need</code> of the letters they point to.</li><li>If some letters are never placed, the rules loop: return "".</li></ol>`,
        visual(stage) {
          V.player(stage, {
            code: AD_CODE, codeTitle: 'alien_dictionary.cpp', speed: 1000,
            inputs: [{ name: 'w', label: 'sorted words', value: 'to, tk, ok, kit, kim, mi' }],
            hint: 'Up to 7 words, 1–5 letters each. Letters with need 0 are queued in a–z order here; any valid order is accepted. Try <code>ab, a</code> or <code>ab, ba, a</code> to see impossible lists.',
            parse: parseAlien,
            build: (d) => adFrames(d.words, d.letters),
            view: (b, d) => withPanels(b, (x) => netView(x, d.D), [{ key: 'words', title: 'Sorted words', foot: 'compare neighbors' }, { key: 'queue', title: 'Ready queue', foot: 'need = 0' }]),
            legend: [['active', 'comparing / taking now'], ['cmp', 'ready (need 0)'], ['done', 'placed in the order'], ['no', 'impossible']],
            random: () => {
              const alpha = shuffle('abcdefgkmot'.split('')).slice(0, 5);
              const rank = Object.fromEntries(alpha.map((c, i) => [c, i]));
              const set = new Set();
              while (set.size < 6) { const L = 1 + Math.floor(Math.random() * 3); let w = ''; for (let i = 0; i < L; i++) w += alpha[Math.floor(Math.random() * alpha.length)]; set.add(w); }
              const cmpA = (x, y) => { for (let i = 0; i < Math.min(x.length, y.length); i++) if (x[i] !== y[i]) return rank[x[i]] - rank[y[i]]; return x.length - y.length; };
              return { w: [...set].sort(cmpA).join(', ') };
            },
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'Time and extra space? (C = total letters in all words, k = distinct letters)', options: ['O(C) time, O(k + rules) space', 'O(k!) time', 'O(C²) time', 'O(C log C) time, O(1) space'], answer: 0, why: 'Each pair of neighbors is scanned once (at most C letters overall). The graph has k letters and at most one rule per pair.' },
          { q: 'Words "tea" then "ted". What rule do we learn?', options: ['t before e', 'a before d', 'e before d', 'Nothing'], answer: 1, why: 'They match on t and e; the first difference is a vs d, so a comes before d.' },
          { q: 'Why do we only compare neighbors, not every pair of words?', options: ['To save time; rules between far-apart words follow from the neighbor rules', 'Because far-apart words have no letters in common', 'It is a guess that sometimes fails', 'C++ limits it'], answer: 0, why: 'Sorting is transitive: if w1 ≤ w2 and w2 ≤ w3, the rule between w1 and w3 is already implied.' },
        ],
      },
    ],
  });

  /* ===================== 6. Cheapest Flights Within K Stops ===================== */
  const CF_CODE = `
int findCheapestPrice(int n, vector<vector<int>>& flights, int src, int dst, int k) {
    vector<int> price(n, INT_MAX);      // cheapest known cost to reach each city
    price[src] = 0;
    for (int round = 0; round <= k; round++) {     // k stops = at most k + 1 flights
        vector<int> next = price;       // copy: read only last round's prices
        for (auto& f : flights) {
            int from = f[0], to = f[1], cost = f[2];
            if (price[from] == INT_MAX) continue;  // can't reach 'from' yet
            if (price[from] + cost < next[to])
                next[to] = price[from] + cost;     // cheaper with one more flight
        }
        price = next;
    }
    return price[dst] == INT_MAX ? -1 : price[dst];
}`;
  const CFL = lineOf(CF_CODE);
  const CF_PRESETS = {
    islands: {
      name: 'Island hops (5)',
      pos: [[70, 170], [220, 65], [220, 280], [380, 170], [530, 170]],
      flights: [[0, 1, 100], [1, 3, 100], [3, 4, 100], [0, 2, 50], [2, 3, 300], [0, 3, 500], [1, 4, 600]],
    },
    ring: {
      name: 'Ring route (6)',
      pos: [[80, 170], [190, 60], [370, 60], [480, 170], [190, 285], [370, 285]],
      flights: [[0, 1, 40], [1, 2, 40], [2, 3, 40], [3, 5, 40], [0, 4, 150], [4, 5, 20], [0, 3, 200], [2, 5, 150]],
    },
  };
  function cfData(P) {
    return { nodes: P.pos.map(([x, y], i) => ({ id: i, x, y })), edges: P.flights.map(([a, b, w]) => ({ a, b, w })), directed: true, width: 600, height: 340 };
  }
  function cfFrames(P, src, dst, k) {
    const n = P.pos.length;
    let price = Array(n).fill(Infinity);
    let next = null, round = -1;
    const F = [];
    const push = (o) => {
      const marks = {}, badges = {}, labels = {};
      for (let i = 0; i < n; i++) {
        badges[i] = fmt(price[i]);
        marks[i] = price[i] < Infinity ? 'cmp' : '';
        const tag = i === src ? 'src' : i === dst ? 'dst' : '';
        const nx = next && next[i] !== price[i] ? 'next=' + fmt(next[i]) : '';
        labels[i] = [tag, nx].filter(Boolean).join(' · ');
      }
      Object.assign(marks, o.mk || {});
      F.push({ line: o.line, msg: o.msg, wait: o.wait, marks, badges, labels, emarks: o.em || {}, vars: { round: round < 0 ? '—' : round, 'flights allowed': round < 0 ? '—' : round + 1, k } });
    };
    push({ line: CFL('vector<int> price'), msg: `Fly from <b>${src}</b> to <b>${dst}</b> with at most <b>${k}</b> stop${k === 1 ? '' : 's'} in between, i.e. at most ${k + 1} flight${k === 0 ? '' : 's'}. Badges show the cheapest known price.` });
    price[src] = 0;
    push({ line: CFL('price[src] = 0'), mk: { [src]: 'done' }, msg: `Reaching ${src} costs 0. Every other city: ∞ for now.` });
    for (round = 0; round <= k; round++) {
      next = price.slice();
      push({ line: [CFL('for (int round = 0'), CFL('vector<int> next = price')], wait: 1.1, msg: `Round ${round}: routes with up to <b>${round + 1}</b> flight${round === 0 ? '' : 's'}. Copy prices into <b>next</b>; we read old prices and write new ones.` });
      P.flights.forEach(([a, b, w]) => {
        const key = a + '-' + b;
        if (price[a] === Infinity) { push({ line: CFL("if (price[from] == INT_MAX) continue"), em: { [key]: 'cmp' }, wait: 0.45, msg: `Flight ${a} → ${b}: we can't reach ${a} yet (in earlier rounds). Skip.` }); return; }
        if (price[a] + w < next[b]) {
          const old = next[b];
          next[b] = price[a] + w;
          push({ line: CFL('next[to] = price[from] + cost'), em: { [key]: 'active' }, mk: { [b]: 'active' }, msg: `Flight ${a} → ${b} (${w}): ${price[a]} + ${w} = <b>${next[b]}</b> < ${fmt(old)}. next[${b}] = ${next[b]}.` });
        } else {
          push({ line: CFL('if (price[from] + cost < next[to])'), em: { [key]: 'cmp' }, wait: 0.6, msg: `Flight ${a} → ${b} (${w}): ${price[a]} + ${w} = ${price[a] + w}, not cheaper than ${fmt(next[b])}.` });
        }
      });
      price = next; next = null;
      push({ line: CFL('price = next'), mk: { [dst]: price[dst] < Infinity ? 'purple' : 'no' }, wait: 1.1, msg: `End of round ${round}: price[${dst}] = <b>${fmt(price[dst])}</b> using at most ${round + 1} flight${round === 0 ? '' : 's'}.` });
    }
    round = k;
    const ans = price[dst] === Infinity ? -1 : price[dst];
    push({ line: CFL('return price[dst]'), mk: { [dst]: ans < 0 ? 'no' : 'done' }, wait: 2.4, msg: ans < 0 ? `${dst} can't be reached with at most ${k} stop${k === 1 ? '' : 's'}. Answer: <b>-1</b>.` : `Cheapest price to ${dst} with at most ${k} stop${k === 1 ? '' : 's'}: <b>${ans}</b>.` });
    F.result = ans;
    return F;
  }

  DSA.problem({
    slug: 'cheapest-flights-k-stops', cat: 'advanced-graphs', n: 6,
    title: 'Cheapest Flights Within K Stops', diff: 'Medium', pattern: 'Bellman-Ford limited to k + 1 rounds', chapter: 'graphs',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>There are <b>n</b> cities and one-way flights, each with a price. Find the <b>cheapest</b> way from <b>src</b> to <b>dst</b> using <b>at most k stops</b> in between (so at most k + 1 flights).</p>
<p>No such route → return <b>-1</b>.</p>
<p>Example (map on the right), 0 to 4: with 1 stop the best is 0 → 3 → 4 = <b>600</b>; with 2 stops, 0 → 1 → 3 → 4 = <b>300</b>.</p>`,
        visual(stage) {
          const P = CF_PRESETS.islands, D = cfData(P);
          DSA.scene(stage, {
            speed: 1700,
            build: () => [
              { labels: { 0: 'src', 4: 'dst' }, msg: 'Prices are on the arrows. Go from 0 to 4.' },
              { labels: { 0: 'src', 4: 'dst' }, emarks: { '0-3': 'active', '3-4': 'active' }, marks: { 0: 'done', 3: 'done', 4: 'done' }, msg: 'k = 1 (one stop): 0 → 3 → 4 costs <b>600</b>.' },
              { labels: { 0: 'src', 4: 'dst' }, emarks: { '0-1': 'active', '1-3': 'active', '3-4': 'active' }, marks: { 0: 'done', 1: 'done', 3: 'done', 4: 'done' }, msg: 'k = 2 (two stops): 0 → 1 → 3 → 4 costs only <b>300</b>.' },
            ],
            view: (b) => netView(b, D),
          });
        },
      },
      {
        title: 'The slow way: list every route', tag: 'Idea',
        text: `<p>Try every route with at most k + 1 flights (DFS), keeping the cheapest that ends at dst.</p>
<p>Each city can branch to many flights, so the number of routes grows like <b>O(branches^(k+1))</b>.</p>`,
        visual(stage) {
          const P = CF_PRESETS.islands, D = cfData(P);
          const routes = [[[0, 1], [1, 3]], [[0, 1], [1, 4]], [[0, 2], [2, 3]], [[0, 3], [3, 4]]];
          DSA.scene(stage, {
            speed: 1000,
            build: () => routes.map((r, i) => ({ labels: { 0: 'src', 4: 'dst' }, emarks: Object.fromEntries(r.map(([a, b]) => [a + '-' + b, 'cmp'])), vars: { 'routes tried': i + 1 }, msg: `Route ${[0].concat(r.map((e) => e[1])).join(' → ')}${r[r.length - 1][1] === 4 ? ' reaches dst' : ' does not reach dst'}. Keep listing…` })),
            view: (b) => netView(b, D),
          });
        },
      },
      {
        title: 'The key idea: one round per allowed flight', tag: 'Analogy',
        text: `<p>Plain Dijkstra finds the cheapest route but ignores the stop limit. Instead, think in <b>rounds</b>: after round r, <code>price[v]</code> is the cheapest way to reach v using at most r + 1 flights.</p>
<p>Each round tries every flight once (<b>Bellman-Ford</b>). Do exactly k + 1 rounds. <b>O((k + 1) × E)</b>.</p>
<div class="tip">Read from last round's <code>price</code> and write into a copy <code>next</code>. Otherwise one round could chain two flights together and break the limit.</div>`,
        visual(stage) {
          const P = { pos: [[90, 170], [270, 70], [270, 270], [450, 170]], flights: [[0, 1, 10], [1, 3, 10], [0, 2, 5], [2, 3, 30], [0, 3, 60]] };
          const D = cfData(P);
          DSA.scene(stage, { speed: 1000, build: () => cfFrames(P, 0, 3, 1), view: (b) => netView(b, D) });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<ol><li>price[src] = 0, others ∞.</li><li>Repeat k + 1 times: copy <code>price</code> to <code>next</code>; for every flight from a reachable city, see if it gives a cheaper <code>next[to]</code>; then <code>price = next</code>.</li><li>Return price[dst], or -1.</li></ol>
<p>Labels show <b>next</b> values that changed this round. Change k and watch the answer move.</p>`,
        visual(stage) {
          V.player(stage, {
            code: CF_CODE, codeTitle: 'cheapest_flights.cpp', speed: 950,
            inputs: [
              { name: 'g', label: 'Map', type: 'select', value: 'islands', options: Object.keys(CF_PRESETS).map((x) => [x, CF_PRESETS[x].name]) },
              { name: 's', label: 'src', value: '0', small: true }, { name: 'd', label: 'dst', value: '4', small: true }, { name: 'k', label: 'k', value: '1', small: true },
            ],
            hint: 'k is the number of stops allowed (0–4). Try k = 0, 1 and 2.',
            parse: (v) => {
              const P = CF_PRESETS[v.g]; if (!P) throw new Error('Please pick a map.');
              const n = P.pos.length;
              const src = V.parseInt1(v.s, 'src', 0, n - 1), dst = V.parseInt1(v.d, 'dst', 0, n - 1), k = V.parseInt1(v.k, 'k', 0, 4);
              return { P, src, dst, k, D: cfData(P) };
            },
            build: (d) => cfFrames(d.P, d.src, d.dst, d.k),
            view: (b, d) => netView(b, d.D),
            legend: [['active', 'price just improved'], ['cmp', 'reachable so far'], ['done', 'answer'], ['no', 'not reachable']],
            random: () => { const keys = Object.keys(CF_PRESETS); const g = keys[Math.floor(Math.random() * keys.length)]; const n = CF_PRESETS[g].pos.length; return { g, s: '0', d: String(n - 1), k: String(Math.floor(Math.random() * 4)) }; },
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'Time and extra space?', options: ['O((k + 1) × E) time, O(n) space', 'O(E log n) time', 'O(n!) time', 'O(n² × E) time'], answer: 0, why: 'k + 1 rounds, each looking at every flight once. Two price arrays of size n.' },
          { q: 'Why do we update a copy (next) instead of price directly?', options: ['It is faster', 'So one round adds at most one flight to any route; updating in place could chain several flights in one round', 'C++ needs it', 'To save memory'], answer: 1, why: 'If 0→1 updated price[1] and then 1→3 used it in the same round, that would be 2 flights counted as 1.' },
          { q: 'k = 0 means…', options: ['No flights allowed', 'Only direct flights from src to dst', 'Any number of stops', 'One stop'], answer: 1, why: '0 stops in between = exactly one flight, so only one round runs.' },
        ],
      },
    ],
  });
})();
