/* Chapter 11 — Graphs: what they are, how to store them, BFS, DFS, flood fill and Dijkstra */
(function () {
  const h = V.h;

  /* =========================================================
     Shared data: two hand-placed graphs (8 nodes, 600 x 340)
     ========================================================= */
  const PRESETS = {
    town: {
      name: 'Town map',
      pos: [[70, 170], [190, 70], [190, 270], [320, 70], [320, 270], [440, 170], [550, 70], [550, 270]],
      edges: [[0, 1, 4], [0, 2, 1], [1, 2, 2], [1, 3, 5], [2, 4, 10], [3, 4, 2], [3, 5, 3], [4, 7, 4], [5, 6, 2], [5, 7, 6], [6, 7, 1]],
    },
    friends: {
      name: 'Friend circle (+ a loner)',
      pos: [[80, 90], [220, 60], [160, 230], [330, 170], [460, 70], [470, 270], [560, 170], [300, 295]],
      edges: [[0, 1, 2], [0, 2, 6], [1, 2, 3], [1, 3, 7], [2, 3, 2], [3, 4, 4], [3, 5, 1], [4, 6, 3], [5, 6, 5]],
    },
  };
  const PRESET_OPTS = Object.keys(PRESETS).map((k) => [k, PRESETS[k].name]);
  const START_OPTS = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [String(i), 'node ' + i]);

  function makeGraph(P, weighted, extra) {
    return Object.assign({
      nodes: P.pos.map((p, i) => ({ id: i, x: p[0], y: p[1], label: P.labels ? P.labels[i] : null })),
      edges: P.edges.map((e) => (weighted ? { a: e[0], b: e[1], w: e[2] } : { a: e[0], b: e[1] })),
      weighted: !!weighted, width: 600, height: 340,
    }, extra || {});
  }
  // neighbours in increasing order, so every run is predictable
  function adjOf(P) {
    const adj = P.pos.map(() => []);
    P.edges.forEach(([a, b]) => { adj[a].push(b); adj[b].push(a); });
    adj.forEach((l) => l.sort((x, y) => x - y));
    return adj;
  }
  function wadjOf(P) {
    const adj = P.pos.map(() => []);
    P.edges.forEach(([a, b, w]) => { adj[a].push([b, w]); adj[b].push([a, w]); });
    adj.forEach((l) => l.sort((x, y) => x[0] - y[0]));
    return adj;
  }
  const ek = (a, b) => a + '-' + b;
  function parseGraphInputs(v) {
    const P = PRESETS[v.g];
    if (!P) throw new Error('Please pick one of the graphs.');
    const s = V.parseInt1(v.s, 'the start node', 0, P.pos.length - 1);
    return { P, key: v.g, s };
  }

  /* =========================================================
     Small custom views (CSS variables only, so dark mode works)
     ========================================================= */
  function colorStyle(cls) {
    if (!cls || cls === 'dim') return { borderColor: 'var(--line)', background: 'var(--surface)', opacity: cls === 'dim' ? '0.35' : '1' };
    return { borderColor: `var(--c-${cls})`, background: `var(--c-${cls}-soft)`, opacity: '1' };
  }
  // vertical strip of chips: a queue, a stack or a priority queue
  function sidePanel(box, title, foot) {
    const el = h('div', { style: { width: '132px', flex: 'none', display: 'flex', flexDirection: 'column', gap: '6px' } });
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
              border: '2px solid', borderRadius: '8px', padding: '4px 8px', fontFamily: 'var(--mono)', fontWeight: '700', fontSize: '14px',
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
  // graph drawing + a strip beside it. frame: graph fields + panel [{id, main, sub, cls}] + panelNote
  function graphPanelView(box, g, title, foot) {
    const wrap = h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '12px', width: '100%', alignItems: 'center', justifyContent: 'center' } });
    const gBox = h('div', { style: { flex: '1 1 320px', minWidth: '0', maxWidth: '600px' } });
    const pBox = h('div', { style: { display: 'flex', justifyContent: 'center' } });
    wrap.append(gBox, pBox);
    box.appendChild(wrap);
    const gv = V.graphView(gBox, g);
    const pv = sidePanel(pBox, title, foot);
    return { update(f) { gv.update(f); pv.update(f.panel || [], f.panelNote); } };
  }
  // adjacency list drawn as rows of chips. rows [[...]], marks {'r': cls, 'r,i': cls}
  function adjListView(box) {
    const el = h('div', { style: { display: 'flex', flexDirection: 'column', gap: '6px', fontFamily: 'var(--mono)', minWidth: '150px' } });
    box.appendChild(el);
    let prev = [];
    return {
      update(rows, marks, title) {
        el.innerHTML = '';
        el.appendChild(h('div', { class: 'small muted', style: { fontFamily: 'inherit' } }, title || 'adjacency list'));
        rows.forEach((row, r) => {
          const rm = marks && marks[String(r)];
          const line = h('div', { style: { display: 'flex', alignItems: 'center', gap: '5px', minHeight: '30px' } },
            h('span', { style: Object.assign({ width: '34px', textAlign: 'center', border: '2px solid', borderRadius: '8px', padding: '3px 0', fontWeight: '700', fontSize: '13px' }, colorStyle(rm)) }, String(r)),
            h('span', { style: { color: 'var(--muted)', fontSize: '12px' } }, '→'));
          if (!row.length) line.appendChild(h('span', { class: 'small muted', style: { fontStyle: 'italic' } }, 'none'));
          row.forEach((v, i) => {
            const m = marks && marks[r + ',' + i];
            const chipEl = h('span', { style: Object.assign({ border: '2px solid', borderRadius: '8px', padding: '2px 8px', fontWeight: '700', fontSize: '13px', transition: 'background .3s, border-color .3s' }, colorStyle(m)) }, String(v));
            if (!(prev[r] && prev[r].length > i)) chipEl.style.animation = 'pop .35s ease';
            line.appendChild(chipEl);
          });
          el.appendChild(line);
        });
        prev = rows.map((x) => x.slice());
      },
    };
  }

  /* =========================================================
     1. BFS
     ========================================================= */
  const BFS_CODE = `
vector<int> bfs(vector<vector<int>>& adj, int start) {
    int n = adj.size();
    vector<int> dist(n, -1);      // -1 = not visited yet
    queue<int> q;
    dist[start] = 0;
    q.push(start);
    while (!q.empty()) {
        int u = q.front(); q.pop();   // oldest in line
        for (int v : adj[u]) {        // each neighbor
            if (dist[v] == -1) {      // first time seen?
                dist[v] = dist[u] + 1;
                q.push(v);
            }
        }
    }
    return dist;
}`;
  function bfsFrames(P, s) {
    const n = P.pos.length, adj = adjOf(P);
    const dist = Array(n).fill(-1), done = new Set(), tree = {};
    const q = [];
    let u = null;
    const F = [];
    const push = (o) => {
      const marks = {}, badges = {};
      for (let i = 0; i < n; i++) if (dist[i] >= 0) { badges[i] = 'd=' + dist[i]; marks[i] = done.has(i) ? 'done' : 'cmp'; }
      if (u != null && !done.has(u)) marks[u] = 'active';
      Object.assign(marks, o.mk || {});
      F.push({
        line: o.line, msg: o.msg, wait: o.wait, marks, badges: Object.assign(badges, o.bd || {}),
        emarks: Object.assign({}, tree, o.em || {}), labels: { [s]: 'start' },
        panel: q.map((x) => ({ id: 'q' + x, main: String(x), sub: 'd=' + dist[x], cls: o.newQ === x ? 'active' : '' })),
        vars: { u: u == null ? '—' : u, v: o.v == null ? '—' : o.v, 'queue size': q.length },
      });
    };
    push({ line: 3, msg: 'Every <b>dist</b> starts at -1. Nobody has been visited yet.' });
    dist[s] = 0; q.push(s);
    push({ line: [5, 6], newQ: s, msg: `Start at <b>${s}</b>. Its distance is <b>0</b>. Put it in the queue.` });
    while (q.length) {
      u = q.shift();
      push({ line: 8, msg: `Take <b>${u}</b> from the front of the queue. It has waited the longest.` });
      for (const v of adj[u]) {
        const k = ek(u, v);
        if (dist[v] === -1) {
          dist[v] = dist[u] + 1;
          tree[k] = 'done';
          q.push(v);
          push({ line: [11, 12], v, em: { [k]: 'active' }, newQ: v, msg: `Neighbor <b>${v}</b> is new. dist = ${dist[u]} + 1 = <b>${dist[v]}</b>. It joins the back of the queue.` });
        } else {
          push({ line: 10, v, em: { [k]: 'active' }, wait: 0.7, msg: `Neighbor <b>${v}</b> already has a distance. Skip it.` });
        }
      }
      done.add(u);
      push({ line: 7, wait: 0.8, msg: `<b>${u}</b> is done (green). ${q.length ? 'The queue is not empty, so keep going.' : 'The queue is <b>empty</b>, so we stop.'}` });
    }
    u = null;
    const lost = [];
    for (let i = 0; i < n; i++) if (dist[i] < 0) lost.push(i);
    const mk = {}, bd = {};
    lost.forEach((i) => { mk[i] = 'no'; bd[i] = '-1'; });
    push({ line: 16, mk, bd, wait: 2, msg: lost.length ? `Done! Node ${lost.join(', ')} was never reached (no road leads there), so its dist stays <b>-1</b>.` : 'Done! Every badge now shows the <b>fewest roads</b> from the start. 🎉' });
    F.result = dist.slice();
    return F;
  }

  /* =========================================================
     2. DFS (recursive, with the call stack shown)
     ========================================================= */
  const DFS_CODE = `
vector<bool> visited;
vector<int> order;

void dfs(vector<vector<int>>& adj, int u) {
    visited[u] = true;            // drop a breadcrumb
    order.push_back(u);
    for (int v : adj[u]) {        // try each hallway
        if (!visited[v]) {
            dfs(adj, v);          // go deeper
        }
    }
    // no new hallways: backtrack
}`;
  function dfsFrames(P, s) {
    const n = P.pos.length, adj = adjOf(P);
    const visited = Array(n).fill(false), order = [], stack = [], tree = {}, done = new Set();
    const F = [];
    const push = (o) => {
      const marks = {}, badges = {};
      order.forEach((x, i) => { badges[x] = '#' + (i + 1); marks[x] = done.has(x) ? 'done' : 'cmp'; });
      const top = stack[stack.length - 1];
      if (top != null && !done.has(top)) marks[top] = 'active';
      Object.assign(marks, o.mk || {});
      F.push({
        line: o.line, msg: o.msg, wait: o.wait, marks, badges, emarks: Object.assign({}, tree, o.em || {}), labels: { [s]: 'start' },
        panel: stack.slice().reverse().map((x, i) => ({ id: 's' + x, main: `dfs(${x})`, cls: i === 0 ? (done.has(x) ? 'done' : 'active') : 'cmp' })),
        vars: { u: top == null ? '—' : top, v: o.v == null ? '—' : o.v, 'stack depth': stack.length },
      });
    };
    function go(u) {
      stack.push(u);
      push({ line: 4, msg: stack.length === 1 ? `Call <b>dfs(${u})</b>. It goes on the call stack.` : `Call <b>dfs(${u})</b>. It goes on <b>top</b> of the call stack.` });
      visited[u] = true; order.push(u);
      push({ line: [5, 6], msg: `Mark <b>${u}</b> as visited (drop a breadcrumb). Visit #${order.length}.` });
      for (const v of adj[u]) {
        const k = ek(u, v);
        if (visited[v]) {
          push({ line: 8, v, em: { [k]: 'active' }, wait: 0.7, msg: `Hallway to <b>${v}</b>: already has a breadcrumb. Skip.` });
        } else {
          tree[k] = 'done';
          push({ line: 9, v, em: { [k]: 'active' }, msg: `<b>${v}</b> is new. Go deeper: call dfs(${v}).` });
          go(v);
          push({ line: 7, wait: 0.7, msg: `Back in <b>dfs(${u})</b>. Try its next hallway.` });
        }
      }
      done.add(u);
      push({ line: 12, msg: `No new hallways from <b>${u}</b>. Backtrack: dfs(${u}) leaves the stack.` });
      stack.pop();
    }
    push({ line: 1, msg: `No breadcrumbs yet. We will start exploring at <b>${s}</b>.` });
    go(s);
    const mk = {};
    for (let i = 0; i < n; i++) if (!visited[i]) mk[i] = 'no';
    push({ line: 13, mk, wait: 2, msg: `Stack is empty. Visit order: <b>${order.join(' → ')}</b>.${Object.keys(mk).length ? ' Red nodes were never reached.' : ''}` });
    F.result = order.slice();
    return F;
  }

  /* =========================================================
     3. Dijkstra
     ========================================================= */
  const DIJ_CODE = `
vector<int> dijkstra(vector<vector<pair<int,int>>>& adj, int s) {
    vector<int> dist(adj.size(), INT_MAX);   // all ∞
    priority_queue<pair<int,int>, vector<pair<int,int>>, greater<>> pq;
    dist[s] = 0;
    pq.push({0, s});                     // {distance, node}
    while (!pq.empty()) {
        auto [d, u] = pq.top(); pq.pop();   // closest first
        if (d > dist[u]) continue;       // old entry, skip
        for (auto [v, w] : adj[u]) {
            if (dist[u] + w < dist[v]) {    // shorter way?
                dist[v] = dist[u] + w;      // relax the edge
                pq.push({dist[v], v});
            }
        }
    }
    return dist;
}`;
  const fmtD = (d) => (d === Infinity ? '∞' : String(d));
  function dijkstraFrames(P, s) {
    const n = P.pos.length, adj = wadjOf(P);
    const dist = Array(n).fill(Infinity), parent = Array(n).fill(-1), done = new Set();
    let pq = [], seq = 0, u = null;
    const F = [];
    const sortPQ = () => pq.sort((a, b) => a.d - b.d || a.u - b.u);
    const push = (o) => {
      const marks = {}, badges = {}, emarks = {};
      for (let i = 0; i < n; i++) {
        badges[i] = fmtD(dist[i]);
        if (done.has(i)) marks[i] = 'done';
        else if (dist[i] < Infinity) marks[i] = 'cmp';
        if (parent[i] >= 0) emarks[ek(parent[i], i)] = done.has(i) ? 'done' : 'cmp';
      }
      if (u != null) marks[u] = 'active';
      Object.assign(marks, o.mk || {});
      F.push({
        line: o.line, msg: o.msg, wait: o.wait, marks, badges, emarks: Object.assign(emarks, o.em || {}), labels: { [s]: 'start' },
        panel: pq.map((e) => ({ id: e.id, main: String(e.u), sub: 'd=' + e.d, cls: (o.pqc && o.pqc[e.id]) || '' })),
        vars: { u: u == null ? '—' : u, 'dist[u]': u == null ? '—' : fmtD(dist[u]), 'in queue': pq.length },
      });
    };
    push({ line: 2, msg: 'We know nothing yet, so every distance is <b>∞</b>.' });
    dist[s] = 0;
    pq.push({ d: 0, u: s, id: 'p0' });
    push({ line: [4, 5], pqc: { p0: 'active' }, msg: `The start <b>${s}</b> is 0 away from itself. Push it into the queue.` });
    while (pq.length) {
      const top = pq[0];
      if (top.d > dist[top.u]) {
        push({ line: 8, pqc: { [top.id]: 'no' }, wait: 0.9, msg: `Top entry says node ${top.u} at d=${top.d}, but we already know <b>${dist[top.u]}</b>. Old news: skip it.` });
        pq.shift();
        continue;
      }
      push({ line: 7, pqc: { [top.id]: 'active' }, mk: { [top.u]: 'active' }, msg: `The smallest in the queue is node <b>${top.u}</b> (d=${top.d}). Pop it.` });
      pq.shift();
      u = top.u; done.add(u);
      push({ line: 7, msg: `Lock in <b>${u}</b>: its shortest distance is <b>${dist[u]}</b>. Nothing can beat it now.` });
      for (const [v, w] of adj[u]) {
        const k = ek(u, v), cand = dist[u] + w;
        if (done.has(v)) {
          push({ line: 10, em: { [k]: 'active' }, wait: 0.6, msg: `Road ${u}–${v}: ${v} is already locked in. No change.` });
        } else if (cand < dist[v]) {
          const old = dist[v];
          dist[v] = cand; parent[v] = u;
          const id = 'p' + ++seq;
          pq.push({ d: cand, u: v, id });
          sortPQ();
          push({ line: [11, 12], em: { [k]: 'active' }, mk: { [v]: 'swap' }, pqc: { [id]: 'active' }, msg: `Road ${u}–${v} (${w}): ${dist[u]} + ${w} = <b>${cand}</b>, better than ${fmtD(old)}. Update it and push.` });
        } else {
          push({ line: 10, em: { [k]: 'active' }, wait: 0.8, msg: `Road ${u}–${v} (${w}): ${dist[u]} + ${w} = ${cand}. Not better than <b>${dist[v]}</b>. Keep it.` });
        }
      }
    }
    u = null;
    const mk = {};
    for (let i = 0; i < n; i++) if (dist[i] === Infinity) mk[i] = 'no';
    push({ line: 16, mk, wait: 2, msg: `Queue empty. Green roads form the shortest routes from ${s}.${Object.keys(mk).length ? ' ∞ means no route at all.' : ' 🎉'}` });
    F.result = dist.slice();
    return F;
  }

  /* =========================================================
     4. Counting islands (flood fill on a grid)
     ========================================================= */
  const ISL_CODE = `
int countIslands(vector<vector<int>>& g) {
    int count = 0;
    for (int r = 0; r < g.size(); r++)
        for (int c = 0; c < g[0].size(); c++)
            if (g[r][c] == 1) {      // unvisited land
                count++;             // a new island!
                fill(g, r, c);       // color all of it
            }
    return count;
}

void fill(vector<vector<int>>& g, int r, int c) {
    if (r < 0 || c < 0 || r >= g.size() || c >= g[0].size()) return;
    if (g[r][c] != 1) return;        // water or visited
    g[r][c] = 2;                     // mark visited
    fill(g, r + 1, c); fill(g, r - 1, c);   // down, up
    fill(g, r, c + 1); fill(g, r, c - 1);   // right, left
}`;
  const GRIDS = {
    a: { name: 'Map A', g: ['1100011', '1001001', '0011100', '0001001', '1100011'] },
    b: { name: 'Map B', g: ['0110000', '0100110', '0000100', '1100001', '1001101'] },
  };
  const ISL_PAL = ['done', 'purple', 'cmp', 'swap'];
  function islandFrames(grid) {
    const R = grid.length, C = grid[0].length;
    const g = grid.map((r) => r.slice());
    const own = grid.map((r) => r.map(() => 0));
    let count = 0;
    const F = [];
    const push = (o) => {
      const view = [], marks = {};
      for (let r = 0; r < R; r++) {
        view.push([]);
        for (let c = 0; c < C; c++) {
          if (g[r][c] === 0) view[r].push(null);
          else if (own[r][c]) { view[r].push(own[r][c]); marks[r + ',' + c] = ISL_PAL[(own[r][c] - 1) % ISL_PAL.length]; }
          else view[r].push(1);
        }
      }
      if (o.cell) marks[o.cell[0] + ',' + o.cell[1]] = 'active';
      F.push({ grid: view, marks, line: o.line, msg: o.msg, wait: o.wait, vars: { r: o.cell ? o.cell[0] : '—', c: o.cell ? o.cell[1] : '—', islands: count } });
    };
    push({ line: 2, msg: '<b>1</b> = land, <b>·</b> = water. Scan the map row by row, looking for land we have not colored yet.' });
    function fill(r, c) {
      if (r < 0 || c < 0 || r >= R || c >= C) return;
      if (g[r][c] !== 1) return;
      g[r][c] = 2; own[r][c] = count;
      push({ line: 15, cell: [r, c], wait: 0.7, msg: `Color (${r},${c}) as island <b>${count}</b>. Then spread down, up, right, left.` });
      fill(r + 1, c); fill(r - 1, c); fill(r, c + 1); fill(r, c - 1);
    }
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
      if (g[r][c] === 1) {
        count++;
        push({ line: [5, 6], cell: [r, c], msg: `The scan finds uncolored land at (${r},${c}). That starts island <b>#${count}</b>.` });
        fill(r, c);
        push({ line: 7, wait: 0.9, msg: `No more land touches island ${count}. Keep scanning.` });
      }
    }
    push({ line: 9, wait: 2, msg: `Scan finished. There are <b>${count}</b> island${count === 1 ? '' : 's'}. Each fill started one island.` });
    F.result = count;
    return F;
  }
  function randomGrid() {
    return Array.from({ length: 5 }, () => Array.from({ length: 7 }, () => (Math.random() < 0.42 ? 1 : 0)));
  }

  DSA.lib.graphs = { PRESETS, bfsFrames, dfsFrames, dijkstraFrames, islandFrames, GRIDS };

  /* ---------- small fixed graphs used by concept steps ---------- */
  const CITY_NAMES = ['Ashby', 'Brookton', 'Cedarfield', 'Dunmore', 'Elmwood', 'Fairhaven', 'Glenrock', 'Hillcrest'];
  const FRIEND_NAMES = ['Ava', 'Ben', 'Cara', 'Dev', 'Eli', 'Fay', 'Gus', 'Hana'];
  const LETTERS = 'ABCDEFGH'.split('');
  const allMarks = (n, cls) => { const m = {}; for (let i = 0; i < n; i++) m[i] = cls; return m; };
  const allEdges = (P, cls) => { const m = {}; P.edges.forEach(([a, b]) => (m[ek(a, b)] = cls)); return m; };
  const namesOf = (arr) => { const m = {}; arr.forEach((x, i) => (m[i] = x)); return m; };

  const STORE_G = {
    nodes: [{ id: 0, x: 70, y: 70 }, { id: 1, x: 220, y: 45 }, { id: 2, x: 70, y: 215 }, { id: 3, x: 230, y: 205 }, { id: 4, x: 345, y: 125 }],
    edges: [{ a: 0, b: 1 }, { a: 0, b: 2 }, { a: 1, b: 3 }, { a: 2, b: 3 }, { a: 1, b: 4 }, { a: 3, b: 4 }],
    width: 410, height: 260, maxWidth: 290,
  };
  const STORE_CODE = `
int n = 5;
vector<vector<int>> adj(n);          // one list per vertex
vector<vector<int>> mat(n, vector<int>(n, 0));

void addEdge(int a, int b) {
    adj[a].push_back(b);             // list: a knows b
    adj[b].push_back(a);             //       b knows a
    mat[a][b] = 1;                   // matrix: tick both
    mat[b][a] = 1;
}`;

  const SP_CODE = `
// during BFS, also remember who found each node
if (dist[v] == -1) {
    dist[v] = dist[u] + 1;
    parent[v] = u;              // v was found from u
    q.push(v);
}
// later: walk back from target to start
vector<int> path;
for (int x = target; x != -1; x = parent[x])
    path.push_back(x);
reverse(path.begin(), path.end());`;

  const VIS_CODE = `
// WITHOUT visited: never ends on a loop
while (!q.empty()) {
    int u = q.front(); q.pop();
    for (int v : adj[u]) q.push(v);
}
// WITH visited: each vertex joins once
while (!q.empty()) {
    int u = q.front(); q.pop();
    for (int v : adj[u])
        if (!visited[v]) { visited[v] = true; q.push(v); }
}`;

  DSA.chapter({
    id: 'graphs',
    num: 11,
    icon: '🕸️',
    title: 'Graphs: BFS, DFS & Dijkstra',
    blurb: 'Dots joined by lines describe maps, friendships and the web. Learn to store a graph, explore it with BFS and DFS, and find the cheapest route with Dijkstra.',
    learn: [
      'What a graph is: vertices, edges and their kinds',
      'Storing a graph: adjacency list vs matrix',
      'BFS: ripples, queues and shortest paths',
      'DFS: go deep, backtrack, and the visited array',
      'Connected components and flood fill',
      'Dijkstra: shortest paths with weights',
    ],
    steps: [
      {
        title: 'Towns, roads and friends',
        tag: 'Analogy', learn: 0,
        text: `<p>Picture a map: some <b>towns</b>, and <b>roads</b> joining some pairs of them. Now picture a group of people, where a line means "these two are friends".</p>
<p>Very different stories, but the <b>same picture</b>: dots joined by lines. That picture is called a <span class="key">graph</span>.</p>
<p>Graphs answer questions like "can I get from here to there?" and "what is the quickest way?"</p>`,
        visual(stage) {
          const P = PRESETS.town;
          const g = makeGraph(Object.assign({}, P, { labels: LETTERS }));
          DSA.scene(stage, {
            speed: 1800,
            build: () => [
              { marks: allMarks(8, 'dim'), emarks: allEdges(P, 'dim'), msg: 'Here is a little region on a map.' },
              { emarks: allEdges(P, 'dim'), labels: namesOf(CITY_NAMES), msg: 'It has <b>8 towns</b>. Each circle is one town.' },
              { labels: namesOf(CITY_NAMES), msg: 'Some towns have a <b>road</b> between them. Each line is one road.' },
              { labels: namesOf(CITY_NAMES), marks: { 0: 'active', 6: 'active' }, msg: 'Question: can you drive from <b>Ashby</b> to <b>Glenrock</b>? What is the shortest way?' },
              { labels: namesOf(CITY_NAMES), marks: { 0: 'done', 1: 'done', 3: 'done', 5: 'done', 6: 'done' }, emarks: { '0-1': 'done', '1-3': 'done', '3-5': 'done', '5-6': 'done' }, msg: 'Yes: Ashby → Brookton → Dunmore → Fairhaven → Glenrock. This chapter teaches the computer to find that.' },
              { labels: namesOf(FRIEND_NAMES), msg: 'Same picture, new story: now each circle is a <b>person</b> and each line is a <b>friendship</b>.' },
              { labels: namesOf(FRIEND_NAMES), marks: { 3: 'active', 1: 'cmp', 4: 'cmp', 5: 'cmp' }, emarks: { '3-1': 'cmp', '3-4': 'cmp', '3-5': 'cmp' }, msg: '<b>Dev</b> is friends with Ben, Eli and Fay.' },
              { labels: namesOf(FRIEND_NAMES), msg: 'Towns or friends, it is the same idea: a <b>graph</b>. 🕸️', wait: 1.5 },
            ],
            view: (b) => V.graphView(b, g),
          });
        },
      },
      {
        title: 'Vertices and edges',
        tag: 'Idea', learn: 0,
        text: `<p>Two words to know:</p>
<ul><li><b>Vertex</b> (or node): one dot. We number them 0, 1, 2, …</li><li><b>Edge</b>: one line joining two vertices.</li></ul>
<p>Two vertices joined by an edge are <b>neighbors</b>. The number of neighbors is the vertex's <b>degree</b>.</p>
<p>A <b>path</b> is a chain of edges. A path that comes back to where it started is a <b>cycle</b>.</p>
<div class="tip">We write <b>V</b> for the number of vertices and <b>E</b> for the number of edges. Speeds are measured with them.</div>`,
        visual(stage) {
          const P = PRESETS.town;
          DSA.scene(stage, {
            speed: 1700,
            build: () => [
              { msg: 'A graph with numbered vertices.', vars: { V: 8, E: 11 } },
              { marks: { 3: 'active' }, msg: 'This dot is <b>vertex 3</b>.', vars: { V: 8, E: 11 } },
              { marks: { 3: 'cmp', 5: 'cmp' }, emarks: { '3-5': 'active' }, msg: 'This line is an <b>edge</b>. It joins vertex 3 and vertex 5.', vars: { V: 8, E: 11 } },
              { marks: { 3: 'active', 1: 'cmp', 4: 'cmp', 5: 'cmp' }, emarks: { '3-1': 'cmp', '3-4': 'cmp', '3-5': 'cmp' }, msg: 'The <b>neighbors</b> of 3 are 1, 4 and 5.', vars: { V: 8, E: 11 } },
              { marks: { 3: 'active', 1: 'cmp', 4: 'cmp', 5: 'cmp' }, emarks: { '3-1': 'cmp', '3-4': 'cmp', '3-5': 'cmp' }, badges: { 3: 'deg 3' }, msg: 'Three neighbors, so vertex 3 has <b>degree 3</b>.', vars: { V: 8, E: 11 } },
              { marks: { 0: 'done', 1: 'done', 3: 'done', 5: 'done', 6: 'done' }, emarks: { '0-1': 'done', '1-3': 'done', '3-5': 'done', '5-6': 'done' }, msg: 'A <b>path</b> from 0 to 6: 0 → 1 → 3 → 5 → 6.', vars: { V: 8, E: 11 } },
              { marks: { 1: 'purple', 3: 'purple', 4: 'purple', 2: 'purple' }, emarks: { '1-3': 'active', '3-4': 'active', '4-2': 'active', '2-1': 'active' }, msg: 'A <b>cycle</b>: 1 → 3 → 4 → 2 → back to 1. Loops like this will matter soon!', vars: { V: 8, E: 11 }, wait: 1.5 },
            ],
            view: (b) => V.graphView(b, makeGraph(P)),
          });
        },
      },
      {
        title: 'Directed, undirected, weighted',
        tag: 'Idea', learn: 0,
        text: `<p>Edges come in a few flavors:</p>
<ul><li><b>Undirected</b>: a two-way street. Friendship works like this.</li>
<li><b>Directed</b>: a one-way street, drawn with an arrow. "Follows" on social apps works like this.</li>
<li><b>Weighted</b>: each edge has a number, like kilometers or minutes.</li></ul>
<div class="tip blue">A graph can be both: a map of one-way streets with travel times is <b>directed and weighted</b>.</div>`,
        visual(stage) {
          const tri = [{ id: 0, x: 110, y: 30, label: 'A' }, { id: 1, x: 35, y: 150, label: 'B' }, { id: 2, x: 185, y: 150, label: 'C' }];
          const kinds = [
            { key: 'u', title: 'undirected', g: { nodes: tri, edges: [{ a: 0, b: 1 }, { a: 1, b: 2 }, { a: 0, b: 2 }] } },
            { key: 'd', title: 'directed', g: { nodes: tri, edges: [{ a: 0, b: 1 }, { a: 1, b: 2 }, { a: 2, b: 0 }], directed: true } },
            { key: 'w', title: 'weighted', g: { nodes: tri, edges: [{ a: 0, b: 1, w: 5 }, { a: 1, b: 2, w: 2 }, { a: 0, b: 2, w: 9 }], weighted: true } },
          ];
          DSA.scene(stage, {
            speed: 1800,
            build: () => [
              { msg: 'Three tiny graphs, three kinds of edges.' },
              { focus: 'u', gm: { u: { emarks: { '0-1': 'active' }, marks: { 0: 'cmp', 1: 'cmp' } } }, msg: '<b>Undirected</b>: A–B works both ways. If A knows B, B knows A.' },
              { focus: 'd', gm: { d: { emarks: { '0-1': 'active' }, marks: { 0: 'cmp', 1: 'cmp' } } }, msg: '<b>Directed</b>: the arrow goes A → B. You may go from A to B…' },
              { focus: 'd', gm: { d: { emarks: { '1-2': 'active', '2-0': 'active' }, marks: { 1: 'cmp', 2: 'cmp', 0: 'cmp' } } }, msg: '…but to get back from B to A you must follow arrows: B → C → A.' },
              { focus: 'w', gm: { w: { emarks: { '0-2': 'active' }, marks: { 0: 'cmp', 2: 'cmp' } } }, msg: '<b>Weighted</b>: going A–C directly costs <b>9</b>.' },
              { focus: 'w', gm: { w: { emarks: { '0-1': 'done', '1-2': 'done' }, marks: { 0: 'done', 1: 'done', 2: 'done' } } }, msg: 'Going A–B–C costs 5 + 2 = <b>7</b>. More edges, yet cheaper! Weights change what "shortest" means.', wait: 1.6 },
            ],
            view(box) {
              const wrap = h('div', { class: 'row', style: { width: '100%', gap: '14px' } });
              box.appendChild(wrap);
              const cols = kinds.map((k) => {
                const col = h('div', { style: { width: '190px', transition: 'opacity .35s' } });
                const gBox = h('div');
                col.append(gBox, h('div', { class: 'center small', style: { fontWeight: '650' } }, k.title));
                wrap.appendChild(col);
                const gv = V.graphView(gBox, Object.assign({ width: 220, height: 180, maxWidth: 190, r: 20 }, k.g));
                return { k, col, gv };
              });
              return {
                update(f) {
                  cols.forEach(({ k, col, gv }) => {
                    col.style.opacity = !f.focus || f.focus === k.key ? '1' : '0.35';
                    gv.update((f.gm && f.gm[k.key]) || {});
                  });
                },
              };
            },
          });
        },
      },
      {
        title: 'Storing a graph: list vs matrix',
        tag: 'Idea', learn: 1,
        text: `<p>A computer cannot "see" the drawing. We store it in one of two ways:</p>
<ul><li><b>Adjacency list</b>: for each vertex, a list of its neighbors. In C++: <code>vector&lt;vector&lt;int&gt;&gt; adj</code>. Like each person keeping their own contact list.</li>
<li><b>Adjacency matrix</b>: a V × V table. <code>mat[a][b] = 1</code> means "edge from a to b". Like a big seating chart with a tick in every pair that knows each other.</li></ul>
<p>Watch both fill in as we add the 6 edges.</p>
<div class="tip good">Interviews almost always use the <b>list</b>: it uses O(V + E) memory. The matrix uses O(V²) even when there are few edges, but it answers "is there an edge a–b?" in O(1).</div>`,
        visual(stage) {
          const pairs = STORE_G.edges.map((e) => [e.a, e.b]);
          DSA.scene(stage, {
            speed: 1500,
            code: STORE_CODE, codeTitle: 'store_graph.cpp',
            build() {
              const F = [], n = 5;
              const adj = Array.from({ length: n }, () => []);
              const mat = Array.from({ length: n }, () => Array(n).fill(0));
              const done = {};
              const snap = (o) => F.push(Object.assign({ adj: adj.map((r) => r.slice()), mat: mat.map((r) => r.slice()), emarks: Object.assign({}, done, o.em || {}) }, o));
              snap({ line: [2, 3], msg: 'Start empty: 5 empty lists, and a 5 × 5 table full of 0.' });
              pairs.forEach(([a, b]) => {
                adj[a].push(b); adj[b].push(a);
                snap({ line: [6, 7], em: { [ek(a, b)]: 'active' }, marks: { [a]: 'active', [b]: 'active' }, am: { [a]: 'active', [b]: 'active', [a + ',' + (adj[a].length - 1)]: 'active', [b + ',' + (adj[b].length - 1)]: 'active' }, msg: `Edge <b>${a}–${b}</b>: add ${b} to list ${a}, and ${a} to list ${b}.` });
                mat[a][b] = 1; mat[b][a] = 1;
                done[ek(a, b)] = 'done';
                snap({ line: [8, 9], em: { [ek(a, b)]: 'active' }, marks: { [a]: 'active', [b]: 'active' }, mm: { [a + ',' + b]: 'active', [b + ',' + a]: 'active' }, msg: `In the matrix, tick <b>mat[${a}][${b}]</b> and <b>mat[${b}][${a}]</b>.` });
              });
              snap({ marks: { 1: 'active', 0: 'cmp', 3: 'cmp', 4: 'cmp' }, am: { 1: 'active' }, mm: { '1,0': 'active', '1,3': 'active', '1,4': 'active' }, msg: 'Neighbors of 1? The list hands them over directly: <b>0, 3, 4</b>. The matrix must scan a whole row.' });
              const zeros = {};
              for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (!mat[r][c]) zeros[r + ',' + c] = 'dim';
              snap({ mm: zeros, msg: `The matrix has 25 cells but only 12 ticks. With 1,000,000 vertices it would need a trillion cells. The list grows with V + E.`, wait: 2 });
              return F;
            },
            view(box) {
              const wrap = h('div', { class: 'row', style: { width: '100%', gap: '14px', alignItems: 'flex-start' } });
              const gBox = h('div', { style: { flex: '1 1 220px', maxWidth: '290px', minWidth: '0' } });
              const lBox = h('div');
              const mBox = h('div');
              wrap.append(gBox, lBox, mBox);
              box.appendChild(wrap);
              const gv = V.graphView(gBox, STORE_G);
              const lv = adjListView(lBox);
              const mv = V.gridView(mBox, { rowLabels: [0, 1, 2, 3, 4], colLabels: [0, 1, 2, 3, 4] });
              return {
                update(f) {
                  gv.update(f);
                  lv.update(f.adj, f.am, 'adjacency list');
                  const mk = {};
                  f.mat.forEach((row, r) => row.forEach((v, c) => { if (v) mk[r + ',' + c] = 'done'; }));
                  mv.update({ grid: f.mat, marks: Object.assign(mk, f.mm || {}), title: 'adjacency matrix' });
                },
              };
            },
          });
        },
      },
      {
        title: 'BFS: ripples in a pond',
        tag: 'Analogy', learn: 2,
        text: `<p>Drop a stone in a pond. The ripple reaches everything <b>1 step</b> away first, then everything <b>2 steps</b> away, then 3…</p>
<p><span class="key">Breadth-First Search</span> (BFS) explores a graph exactly like that: <b>layer by layer</b>, nearest first.</p>
<p>The number on each vertex is how many edges the ripple needed to reach it.</p>`,
        visual(stage) {
          const P = PRESETS.town;
          DSA.scene(stage, {
            speed: 1600,
            build() {
              const dist = bfsFrames(P, 0).result;
              const maxD = Math.max(...dist);
              const F = [{ labels: { 0: 'stone' }, msg: 'Drop the stone at vertex <b>0</b>.' }];
              const adj = adjOf(P);
              for (let L = 0; L <= maxD; L++) {
                const marks = {}, badges = {}, emarks = {};
                dist.forEach((d, i) => { if (d >= 0 && d <= L) { badges[i] = 'd=' + d; marks[i] = d === L ? 'active' : 'done'; } });
                if (L > 0) adj.forEach((l, a) => l.forEach((b) => { if (dist[a] === L - 1 && dist[b] === L) emarks[ek(a, b)] = 'active'; }));
                const ring = dist.map((d, i) => (d === L ? i : -1)).filter((i) => i >= 0);
                F.push({ marks, badges, emarks, labels: { 0: 'stone' }, msg: L === 0 ? 'Ring 0: just the start. Distance 0.' : `Ring ${L}: the ripple reaches <b>${ring.join(', ')}</b>. Each is ${L} step${L > 1 ? 's' : ''} away.` });
              }
              const badges = {};
              dist.forEach((d, i) => (badges[i] = 'd=' + d));
              F.push({ marks: allMarks(8, 'done'), badges, labels: { 0: 'stone' }, msg: 'Everyone is reached, <b>closest first</b>. Next: how a queue makes this happen.', wait: 1.6 });
              return F;
            },
            view: (b) => V.graphView(b, makeGraph(P)),
          });
        },
      },
      {
        title: 'BFS step by step',
        tag: 'Try it', learn: 2,
        text: `<p>BFS keeps a <span class="key">queue</span>: a line at a shop. New people join at the <b>back</b>; we always serve the <b>front</b>.</p>
<ol><li>Put the start in the queue with distance 0.</li><li>Take the front vertex <code>u</code>.</li><li>Every neighbor not seen yet gets <code>dist[u] + 1</code> and joins the back.</li><li>Repeat until the queue is empty.</li></ol>
<p>Because the queue is first-in, first-out, all of ring 1 is served before ring 2. Pick a graph and a start, then press <b>Play</b>.</p>
<div class="tip good">Each vertex enters the queue once and each edge is checked from both ends, so BFS is <b>O(V + E)</b>.</div>`,
        visual(stage) {
          V.player(stage, {
            code: BFS_CODE, codeTitle: 'bfs.cpp', speed: 1000,
            inputs: [{ name: 'g', label: 'Graph', type: 'select', value: 'town', options: PRESET_OPTS }, { name: 's', label: 'Start', type: 'select', value: '0', options: START_OPTS }],
            hint: 'Try the friend circle: one person has no friends, so BFS never reaches them.',
            parse: parseGraphInputs,
            build: (d) => bfsFrames(d.P, d.s),
            view: (b, d) => graphPanelView(b, makeGraph(d.P), 'Queue (front ↑)', 'join at the bottom'),
            legend: [['active', 'taken from queue (u)'], ['cmp', 'seen, waiting in queue'], ['done', 'finished']],
          });
        },
      },
      {
        title: 'BFS finds the shortest path',
        tag: 'Code', learn: 2,
        text: `<p>When every edge counts the same (no weights), BFS gives the <b>shortest path</b>: the fewest edges.</p>
<p>Why? A vertex is first reached by the earliest ripple that touches it, so nothing can reach it with fewer steps.</p>
<p>To get the actual route, store a <b>parent</b> for each vertex: who discovered it. Then walk backwards from the target, and reverse.</p>
<div class="tip">Only for <b>unweighted</b> graphs. With weights, fewer edges can cost more. That is Dijkstra's job.</div>`,
        visual(stage) {
          const P = PRESETS.town;
          DSA.scene(stage, {
            speed: 1700,
            code: SP_CODE, codeTitle: 'shortest_path.cpp',
            build() {
              const n = 8, adj = adjOf(P), dist = Array(n).fill(-1), parent = Array(n).fill(-1);
              const q = [0]; dist[0] = 0;
              while (q.length) { const u = q.shift(); for (const v of adj[u]) if (dist[v] < 0) { dist[v] = dist[u] + 1; parent[v] = u; q.push(v); } }
              const badges = {}, labels = {}, tree = {};
              dist.forEach((d, i) => (badges[i] = 'd=' + d));
              parent.forEach((p, i) => { if (p >= 0) { labels[i] = 'from ' + p; tree[ek(p, i)] = 'cmp'; } });
              const target = 6;
              const F = [
                { badges, marks: allMarks(n, 'done'), msg: 'Run BFS from <b>0</b>. Every vertex gets its distance.', line: 2 },
                { badges, labels, marks: allMarks(n, 'done'), emarks: tree, line: 4, msg: 'Also save <b>parent[v]</b>: the vertex that found v. Blue edges show who found whom.' },
              ];
              let x = target;
              const path = [];
              const pm = {}, pe = Object.assign({}, tree);
              while (x !== -1) {
                path.push(x); pm[x] = 'active';
                if (parent[x] >= 0) pe[ek(parent[x], x)] = 'active';
                F.push({ badges, labels, marks: Object.assign(allMarks(n, 'dim'), pm), emarks: Object.assign({}, pe), line: [9, 10], vars: { x, path: path.join(',') }, msg: parent[x] >= 0 ? `At <b>${x}</b>. Its parent is ${parent[x]}, so step back to ${parent[x]}.` : `At <b>${x}</b>, the start. Its parent is -1, so we stop.` });
                x = parent[x];
              }
              const rev = path.slice().reverse();
              const dm = {}; rev.forEach((i) => (dm[i] = 'done'));
              const de = {}; for (let i = 1; i < rev.length; i++) de[ek(rev[i - 1], rev[i])] = 'done';
              F.push({ badges, marks: Object.assign(allMarks(n, 'dim'), dm), emarks: de, line: 11, vars: { path: rev.join(' → ') }, msg: `Reverse it: <b>${rev.join(' → ')}</b>. That is ${rev.length - 1} roads, the fewest possible.`, wait: 2 });
              return F;
            },
            view: (b) => V.graphView(b, makeGraph(P)),
            legend: [['cmp', 'parent links'], ['active', 'walking back'], ['done', 'shortest path']],
          });
        },
      },
      {
        title: 'DFS: exploring a maze',
        tag: 'Try it', learn: 3,
        text: `<p>Lost in a maze, a classic trick: pick a hallway and <b>keep going as deep as you can</b>. At a dead end, <b>walk back</b> to the last fork and try a hallway you have not tried yet. Drop breadcrumbs so you never redo a room.</p>
<p>That is <span class="key">Depth-First Search</span> (DFS). Recursion does the walking back for us: each call waits on the <b>call stack</b> until its child calls finish.</p>
<p>The badge <b>#k</b> shows the order rooms were first visited.</p>
<div class="tip blue">BFS uses a <b>queue</b> (wide first). DFS uses a <b>stack</b> (deep first). Both are O(V + E).</div>`,
        visual(stage) {
          V.player(stage, {
            code: DFS_CODE, codeTitle: 'dfs.cpp', speed: 1000,
            inputs: [{ name: 'g', label: 'Graph', type: 'select', value: 'town', options: PRESET_OPTS }, { name: 's', label: 'Start', type: 'select', value: '0', options: START_OPTS }],
            hint: 'Compare the visit order with BFS from the same start.',
            parse: parseGraphInputs,
            build: (d) => dfsFrames(d.P, d.s),
            view: (b, d) => graphPanelView(b, makeGraph(d.P), 'Call stack (top ↑)', 'newest call on top'),
            legend: [['active', 'current call (top of stack)'], ['cmp', 'waiting on the stack'], ['done', 'finished, backtracked']],
          });
        },
      },
      {
        title: 'Why the visited array matters',
        tag: 'Idea', learn: 3,
        text: `<p>Graphs can have <b>cycles</b>. If you forget which vertices you have already seen, you walk the circle again… and again… forever.</p>
<p>Watch BFS on a triangle with <b>no visited check</b>: the queue keeps growing. Then watch the fix.</p>
<div class="tip">Rule of thumb: mark a vertex visited <b>when you push it</b>, not when you pop it. Otherwise the same vertex can sit in the queue many times.</div>`,
        visual(stage) {
          const tg = { nodes: [{ id: 0, x: 300, y: 55 }, { id: 1, x: 165, y: 280 }, { id: 2, x: 435, y: 280 }], edges: [{ a: 0, b: 1 }, { a: 1, b: 2 }, { a: 0, b: 2 }], width: 600, height: 340 };
          const adj = [[1, 2], [0, 2], [0, 1]];
          DSA.scene(stage, {
            speed: 1500,
            code: VIS_CODE, codeTitle: 'visited.cpp',
            build() {
              const F = [];
              let q = [], id = 0, pushes = 0;
              const it = (v, cls) => ({ id: 'x' + id++, main: String(v), v, cls });
              q.push(it(0, 'active')); pushes++;
              F.push({ panel: q.slice(), line: 2, vars: { pushes }, marks: { 0: 'cmp' }, msg: 'A triangle: 0, 1 and 2 all touch each other. Start with 0 in the queue.' });
              for (let k = 0; k < 6; k++) {
                const u = q.shift();
                q = q.map((x) => Object.assign({}, x, { cls: '' }));
                adj[u.v].forEach((v) => { q.push(it(v, 'no')); pushes++; });
                const em = {}; adj[u.v].forEach((v) => (em[ek(u.v, v)] = 'active'));
                F.push({ panel: q.slice(), line: [4, 5], vars: { pushes }, marks: { [u.v]: 'active' }, emarks: em, msg: k === 0 ? `Pop 0, push both neighbors: 1 and 2.` : `Pop ${u.v}, push ${adj[u.v].join(' and ')} again (red = repeat). Queue: <b>${q.length}</b> items.`, wait: k > 2 ? 0.7 : 1 });
              }
              F.push({ panel: q.slice(), panelNote: 'never empties!', line: 3, vars: { pushes }, marks: { 0: 'no', 1: 'no', 2: 'no' }, msg: '😵 The queue only grows. This loop would <b>never stop</b> (and eat all memory).', wait: 1.6 });
              // with visited
              const vis = [true, false, false];
              id = 100; pushes = 1;
              q = [it(0, 'active')];
              F.push({ panel: q.slice(), panelNote: '', line: 7, vars: { pushes, visited: '1 0 0' }, marks: { 0: 'cmp' }, msg: 'Fix: a <b>visited</b> array. Start again: 0 is visited and queued.' });
              const done = {};
              while (q.length) {
                const u = q.shift();
                q = q.map((x) => Object.assign({}, x, { cls: '' }));
                const added = [], skipped = [];
                adj[u.v].forEach((v) => { if (!vis[v]) { vis[v] = true; q.push(it(v, 'active')); pushes++; added.push(v); } else skipped.push(v); });
                const marks = {}; [0, 1, 2].forEach((v) => { if (vis[v]) marks[v] = done[v] ? 'done' : 'cmp'; });
                marks[u.v] = 'active';
                F.push({ panel: q.slice(), line: [9, 10], vars: { pushes, visited: vis.map(Number).join(' ') }, marks, msg: `Pop ${u.v}. ${added.length ? `Push ${added.join(' and ')}.` : ''} ${skipped.length ? `Skip ${skipped.join(' and ')}: already visited.` : ''}` });
                done[u.v] = true;
              }
              F.push({ panel: [], panelNote: 'empty: done!', line: 7, vars: { pushes, visited: '1 1 1' }, marks: allMarks(3, 'done'), msg: 'Each vertex joined the queue <b>once</b>: 3 pushes in total, and the loop ends. ✅', wait: 1.6 });
              return F;
            },
            view: (b) => graphPanelView(b, tg, 'Queue (front ↑)', ''),
          });
        },
      },
      {
        title: 'Counting islands (flood fill)',
        tag: 'Try it', learn: 4,
        text: `<p>A <b>connected component</b> is a group of vertices that can all reach each other. How many groups are there?</p>
<p>A grid is a graph too: each land cell is a vertex, joined to the land cells <b>up, down, left and right</b>. A group of touching land cells is an <b>island</b>.</p>
<ol><li>Scan every cell.</li><li>Found land that is not colored yet? That is a <b>new island</b>: count it.</li><li><b>Flood fill</b> from there (DFS) to color the whole island, so we never count it again.</li></ol>
<p>Like a paint bucket tool in a drawing app!</p>
<div class="tip good">Each cell is colored once, so this is <b>O(rows × cols)</b>.</div>`,
        visual(stage) {
          V.player(stage, {
            code: ISL_CODE, codeTitle: 'islands.cpp', speed: 900,
            inputs: [{ name: 'm', label: 'Map', type: 'select', value: 'a', options: Object.keys(GRIDS).map((k) => [k, GRIDS[k].name]) }],
            hint: 'Diagonal cells do not count as touching.',
            parse: (v) => ({ grid: GRIDS[v.m].g.map((row) => row.split('').map(Number)) }),
            actions: [{ label: '🎲 Random map', run: () => ({ grid: randomGrid() }) }],
            build: (d) => islandFrames(d.grid),
            view: (b) => V.gridView(b, { rowLabels: [0, 1, 2, 3, 4], colLabels: [0, 1, 2, 3, 4, 5, 6] }),
            legend: [['active', 'cell being filled'], ['done', 'island 1'], ['purple', 'island 2'], ['cmp', 'island 3'], ['swap', 'island 4']],
          });
        },
      },
      {
        title: 'Dijkstra: the GPS algorithm',
        tag: 'Try it', learn: 5,
        text: `<p>Now roads have <b>lengths</b>. A GPS wants the route with the smallest total, not the fewest roads.</p>
<p><span class="key">Dijkstra</span>'s idea: always settle the <b>closest place you have not settled yet</b>.</p>
<ol><li>All distances start at <b>∞</b>; the start is 0.</li>
<li>Pop the smallest distance from a <b>min priority queue</b>. Its distance is now final (green).</li>
<li><b>Relax</b> each road: if going through it is shorter, update the neighbor and push it.</li></ol>
<p>The strip shows the queue, smallest on top. Watch node 1 in the town map: its distance drops from 4 to 3!</p>
<div class="tip blue">Old entries can stay in the queue. When one pops with a bigger distance than we know, we just skip it.</div>`,
        visual(stage) {
          V.player(stage, {
            code: DIJ_CODE, codeTitle: 'dijkstra.cpp', speed: 1100,
            inputs: [{ name: 'g', label: 'Graph', type: 'select', value: 'town', options: PRESET_OPTS }, { name: 's', label: 'Start', type: 'select', value: '0', options: START_OPTS }],
            hint: 'Numbers on the roads are lengths. Badges show the best distance known so far.',
            parse: parseGraphInputs,
            build: (d) => dijkstraFrames(d.P, d.s),
            view: (b, d) => graphPanelView(b, makeGraph(d.P, true), 'Min queue (smallest ↑)', 'node · distance'),
            legend: [['active', 'current node / road'], ['swap', 'distance just improved'], ['cmp', 'best so far, not final'], ['done', 'final (locked in)']],
          });
        },
      },
      {
        title: 'Negative edges break Dijkstra',
        tag: 'Idea', learn: 5,
        text: `<p>Dijkstra trusts that a longer route can never become shorter later. A <b>negative</b> edge breaks that promise, so a node can be locked in with the wrong answer.</p>
<div class="tip">If some weights are negative, use <b>Bellman-Ford</b> instead (slower, but correct).</div>`,
        visual(stage) {
          const g = {
            nodes: [{ id: 0, x: 90, y: 175, label: 'S' }, { id: 1, x: 320, y: 70, label: 'A' }, { id: 2, x: 320, y: 285, label: 'B' }, { id: 3, x: 530, y: 70, label: 'T' }],
            edges: [{ a: 0, b: 1, w: 2 }, { a: 0, b: 2, w: 5 }, { a: 2, b: 1, w: -4 }, { a: 1, b: 3, w: 1 }],
            directed: true, weighted: true, width: 600, height: 340,
          };
          DSA.scene(stage, {
            speed: 1900,
            build: () => [
              { badges: { 0: '0', 1: '∞', 2: '∞', 3: '∞' }, marks: { 0: 'cmp' }, msg: 'One-way roads. The road B → A has weight <b>-4</b> (a toll that pays you).' },
              { badges: { 0: '0', 1: '2', 2: '5', 3: '∞' }, marks: { 0: 'done', 1: 'cmp', 2: 'cmp' }, emarks: { '0-1': 'active', '0-2': 'active' }, msg: 'Settle S. Relax: A = <b>2</b>, B = <b>5</b>.' },
              { badges: { 0: '0', 1: '2', 2: '5', 3: '3' }, marks: { 0: 'done', 1: 'done', 2: 'cmp', 3: 'cmp' }, emarks: { '0-1': 'done', '1-3': 'active' }, msg: 'Closest is A (2). <b>Lock A in</b> forever. Relax A → T: T = 3.' },
              { badges: { 0: '0', 1: '2', 2: '5', 3: '3' }, marks: { 0: 'done', 1: 'done', 2: 'cmp', 3: 'done' }, emarks: { '0-1': 'done', '1-3': 'done' }, msg: 'Next closest is T (3). Lock it in.' },
              { badges: { 0: '0', 1: '2', 2: '5', 3: '3' }, marks: { 0: 'done', 1: 'done', 2: 'active', 3: 'done' }, emarks: { '0-1': 'done', '1-3': 'done', '0-2': 'done', '2-1': 'active' }, msg: 'Settle B (5). Road B → A: 5 + (-4) = <b>1</b>. That beats 2!' },
              { badges: { 0: '0', 1: '2', 2: '5', 3: '3' }, labels: { 1: 'real: 1', 3: 'real: 2' }, marks: { 0: 'done', 1: 'no', 2: 'done', 3: 'no' }, emarks: { '0-2': 'done', '2-1': 'active', '1-3': 'active' }, msg: '…but A was already locked in, and T was built on it. Both answers are <b>wrong</b>.', wait: 1.4 },
              { badges: { 0: '0', 1: '1', 2: '5', 3: '2' }, marks: { 0: 'done', 1: 'done', 2: 'done', 3: 'done' }, emarks: { '0-2': 'done', '2-1': 'done', '1-3': 'done' }, msg: 'True shortest: S → B → A → T = 5 - 4 + 1 = <b>2</b>. Negative weights need Bellman-Ford.', wait: 1.6 },
            ],
            view: (b) => V.graphView(b, g),
          });
        },
      },
      {
        title: 'Cheat sheet: which tool, how fast',
        tag: 'Idea', learn: 5,
        text: `<p>One table to remember. <b>V</b> = vertices, <b>E</b> = edges.</p>
<ul><li>"Fewest steps", unweighted → <b>BFS</b></li>
<li>"Explore everything / count groups / find a cycle" → <b>DFS</b> (or BFS)</li>
<li>"Cheapest route", weights ≥ 0 → <b>Dijkstra</b></li></ul>
<div class="tip">Always keep a <b>visited</b> array (or dist = -1 / ∞ as a marker) so no vertex is processed twice.</div>`,
        visual(stage) {
          const rows = [
            ['Adjacency list', 'memory O(V + E)', 'neighbors of u: O(degree)'],
            ['Adjacency matrix', 'memory O(V²)', 'edge a–b? O(1)'],
            ['BFS', 'O(V + E)', 'shortest path, unweighted'],
            ['DFS', 'O(V + E)', 'explore, components, cycles'],
            ['Flood fill (grid)', 'O(rows × cols)', 'islands, paint bucket'],
            ['Dijkstra (heap)', 'O((V + E) log V)', 'shortest path, weights ≥ 0'],
          ];
          const notes = [
            'The usual way to store a graph: memory grows with V + E.',
            'A V × V table: fast edge checks, but heavy for big graphs.',
            'Each vertex is queued once, each edge looked at a constant number of times.',
            'Same cost as BFS; it just goes deep instead of wide.',
            'Every cell is colored at most once.',
            'Each push or pop on the heap costs log V.',
          ];
          DSA.scene(stage, {
            speed: 1700,
            build: () => rows.map((_, i) => ({ row: i, msg: `<b>${rows[i][0]}</b>: ${notes[i]}` })).concat([{ row: -1, msg: 'That is the whole toolbox for this chapter. Quiz time!', wait: 1.4 }]),
            view(box) {
              const trs = rows.map((r) => h('tr', { style: { transition: 'background .3s' } }, r.map((c) => h('td', null, c))));
              box.appendChild(h('table', { class: 'big-o-table', style: { maxWidth: '620px' } }, h('tr', null, h('th', null, 'Tool'), h('th', null, 'Cost'), h('th', null, 'Use it for')), trs));
              return { update(f) { trs.forEach((tr, i) => { tr.style.background = i === f.row ? 'var(--c-active-soft)' : ''; }); } };
            },
          });
        },
      },
      {
        title: 'Check yourself',
        tag: 'Quiz', learn: 5,
        text: `<p>Five quick questions. Pick an answer to see if you are right and why.</p><p>You can always go back to any step.</p>`,
        quiz: [
          { q: 'Which data structure does BFS use to decide who to visit next?', options: ['A stack', 'A queue', 'A sorted array', 'A hash map'], answer: 1, why: 'BFS serves vertices first-in, first-out, so everything 1 step away is handled before anything 2 steps away.' },
          { q: 'You need the fewest number of moves between two cells in a maze where every move costs the same. Best choice?', options: ['DFS', 'BFS', 'Dijkstra with a matrix', 'Sort the cells first'], answer: 1, why: 'With equal costs, BFS reaches each cell first by the shortest number of moves. DFS may find a long, winding path first.' },
          { q: 'What can happen if BFS or DFS skips the visited check on a graph with a cycle?', options: ['It gets faster', 'It may loop forever', 'It finds weighted shortest paths', 'Nothing changes'], answer: 1, why: 'Without visited, the search keeps walking around the cycle and re-adding the same vertices.' },
          { q: 'A graph has 100,000 vertices and 200,000 edges. How should you store it?', options: ['Adjacency matrix', 'Adjacency list', 'One big string', 'It does not matter'], answer: 1, why: 'A matrix would need 10 billion cells. A list needs about V + E entries, which is tiny in comparison.' },
          { q: 'Why can Dijkstra give wrong answers when an edge weight is negative?', options: ['It cannot store negative numbers', 'It locks in a node as final, but a negative edge could later make it shorter', 'Priority queues reject negatives', 'It only works on directed graphs'], answer: 1, why: 'Dijkstra assumes a settled distance can never improve. A negative edge can break that, so use Bellman-Ford instead.' },
        ],
      },
    ],
  });
})();
