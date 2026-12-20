/* Practice — Graphs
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

  /* ===================== 1. Number of Islands ===================== */
  const ISL_CODE = `
void sink(vector<vector<char>>& grid, int r, int c) {
    if (r < 0 || c < 0 || r >= grid.size() || c >= grid[0].size()) return;
    if (grid[r][c] != '1') return;   // water, or already visited
    grid[r][c] = '0';                // mark visited by sinking it
    sink(grid, r + 1, c);            // down
    sink(grid, r - 1, c);            // up
    sink(grid, r, c + 1);            // right
    sink(grid, r, c - 1);            // left
}

int numIslands(vector<vector<char>>& grid) {
    int islands = 0;
    for (int r = 0; r < grid.size(); r++)
        for (int c = 0; c < grid[0].size(); c++)
            if (grid[r][c] == '1') {  // land nobody has visited yet
                islands++;           // so it starts a new island
                sink(grid, r, c);    // visit the whole island
            }
    return islands;
}`;
  const IL = lineOf(ISL_CODE);
  function islandFrames(G) {
    const R = G.length, C = G[0].length;
    const g = G.map((r) => r.slice());
    const own = G.map((r) => r.map(() => 0));
    const stack = [];
    let count = 0;
    const F = [];
    const push = (o) => {
      const view = [], marks = {};
      for (let r = 0; r < R; r++) {
        view.push([]);
        for (let c = 0; c < C; c++) {
          if (own[r][c]) { view[r].push(own[r][c]); marks[r + ',' + c] = PAL[(own[r][c] - 1) % PAL.length]; }
          else if (g[r][c] === '1') view[r].push('1');
          else view[r].push(null);
        }
      }
      if (o.cell) marks[o.cell[0] + ',' + o.cell[1]] = 'active';
      F.push({
        grid: view, marks, rowLabels: idxLabels(R), colLabels: idxLabels(C), line: o.line, msg: o.msg, wait: o.wait,
        panel: stack.slice().reverse().map((p, i) => ({ id: 's' + p.join('_') + '_' + (stack.length - 1 - i), main: `sink(${p[0]},${p[1]})`, cls: i === 0 ? 'active' : '' })),
        vars: { r: o.cell ? o.cell[0] : '—', c: o.cell ? o.cell[1] : '—', islands: count },
      });
    };
    push({ line: IL('int islands = 0'), msg: '<b>1</b> = land, <b>·</b> = water. Scan every cell, row by row, looking for land nobody has visited.' });
    function sink(r, c, dir) {
      if (r < 0 || c < 0 || r >= R || c >= C) return;
      if (g[r][c] !== '1') return;
      g[r][c] = '0'; own[r][c] = count;
      stack.push([r, c]);
      push({ line: IL("grid[r][c] = '0'"), cell: [r, c], wait: 0.75, msg: `${dir ? 'Going ' + dir + ' finds land at ' : 'Visit '}(${r},${c}). Mark it as part of island <b>${count}</b>, then try down, up, right, left.` });
      DIRS.forEach(([dr, dc], k) => sink(r + dr, c + dc, DIR_NAME[k]));
      stack.pop();
    }
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
      if (g[r][c] === '1') {
        count++;
        push({ line: [IL('islands++'), IL("if (grid[r][c] == '1')")], cell: [r, c], msg: `The scan meets unvisited land at (${r},${c}). That is island <b>#${count}</b>!` });
        sink(r, c, null);
        push({ line: IL('sink(grid, r, c);'), wait: 0.8, msg: `Every cell of island ${count} is marked. No neighbor is unvisited land, so the calls return. Keep scanning.` });
      }
    }
    push({ line: IL('return islands'), wait: 2, msg: `Scan finished: <b>${count}</b> island${count === 1 ? '' : 's'}. Each new start in the scan was one island.` });
    F.result = count;
    return F;
  }
  const ISL_PRESETS = { a: '11000 11010 00100 00011', b: '10101 11001 00011 10000 11011' };

  DSA.problem({
    slug: 'number-of-islands', cat: 'graphs', n: 1,
    title: 'Number of Islands', diff: 'Medium', pattern: 'Grid DFS (flood fill)', chapter: 'graphs',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>You get a map made of <b>1</b>s (land) and <b>0</b>s (water). Land cells that touch <b>up, down, left or right</b> belong to the same island. Diagonals do not count.</p>
<p>Count the <b>islands</b>.</p>
<p>Example: the map on the right has <b>4</b> islands.</p>`,
        visual(stage) {
          const G = parseCharGrid('11000 11010 00100 00011', '01');
          const fr = islandFrames(G);
          const last = fr[fr.length - 1];
          DSA.scene(stage, {
            build: () => [
              { grid: fr[0].grid, rowLabels: last.rowLabels, colLabels: last.colLabels, msg: 'How many separate pieces of land are there?' },
              { grid: last.grid, marks: last.marks, rowLabels: last.rowLabels, colLabels: last.colLabels, msg: 'Four groups of touching land → answer <b>4</b>. (The 1 at (1,3) touches (2,2) only diagonally, so they are separate islands.)' },
            ],
            view: (b) => V.gridView(b),
          });
        },
      },
      {
        title: 'The slow way: ask about every pair', tag: 'Idea',
        text: `<p>A slow plan: for each land cell, search the map to see if it connects to some land cell you already counted. If not, count a new island.</p>
<p>Each search can cover the whole map, and you do one per cell: about <b>O((rows × cols)²)</b>. Lots of the same land is explored again and again.</p>`,
        visual(stage) {
          const base = [['1', '1', null], ['1', null, null], [null, null, '1']];
          DSA.scene(stage, {
            speed: 1100,
            build: () => [
              { grid: base, marks: { '0,0': 'active' }, msg: 'Cell (0,0): new island. Count 1.' },
              { grid: base, marks: { '0,1': 'active', '0,0': 'cmp' }, msg: 'Cell (0,1): search… it reaches (0,0), already counted. Not new.' },
              { grid: base, marks: { '1,0': 'active', '0,0': 'cmp', '0,1': 'cmp' }, msg: 'Cell (1,0): search the same land <b>again</b>… not new.' },
              { grid: base, marks: { '2,2': 'active' }, msg: 'Cell (2,2): search finds no counted land. Count 2. Many repeated searches!' },
            ],
            view: (b) => V.gridView(b),
          });
        },
      },
      {
        title: 'The key idea: paint each island once', tag: 'Analogy',
        text: `<p>Think of the <b>paint bucket</b> tool in a drawing app. Click one land cell and the paint spreads to all touching land.</p>
<p>Scan the map. When you meet land that is <b>not painted yet</b>, it must be a new island: count it and paint the whole thing (DFS). Painted land is skipped later, so every cell is handled <b>once</b>: <b>O(rows × cols)</b>.</p>`,
        visual(stage) {
          const G = parseCharGrid('110 100 001', '01');
          DSA.scene(stage, { speed: 900, build: () => islandFrames(G), view: (b) => V.gridView(b) });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>Scan every cell. When you hit a <code>'1'</code>:</p>
<ol><li>Add one to <code>islands</code>.</li><li>Call <code>sink</code>, which turns this cell to <code>'0'</code> and calls itself on the four neighbors.</li></ol>
<p>The strip shows the <b>recursion call stack</b>. Type your own map: rows separated by spaces.</p>`,
        visual(stage) {
          V.player(stage, {
            code: ISL_CODE, codeTitle: 'num_islands.cpp', speed: 900,
            inputs: [{ name: 'g', label: 'grid rows', value: ISL_PRESETS.a }],
            hint: 'Use 1 for land and 0 for water. Up to 6 rows of up to 6 cells.',
            parse: (v) => ({ G: parseCharGrid(v.g, '01', '1100 0110') }),
            build: (d) => islandFrames(d.G),
            view: (b) => withPanel(b, (x) => V.gridView(x), 'Call stack (top ↑)', 'newest call on top'),
            legend: [['active', 'cell being visited'], ['done', 'island 1'], ['purple', 'island 2'], ['cmp', 'island 3']],
            random: () => ({ g: gridStr(randCharGrid(5, 6, () => (Math.random() < 0.45 ? '1' : '0'))) }),
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'What are the time and extra space for a map with R rows and C columns?', options: ['O(R × C) time, O(R × C) space in the worst case', 'O(R + C) time, O(1) space', 'O((R × C)²) time, O(1) space', 'O(log(R × C)) time'], answer: 0, why: 'Each cell is visited a constant number of times. The recursion can go as deep as the number of land cells when the whole map is one long island.' },
          { q: 'Why do we change a visited cell to 0?', options: ['To save memory', 'So it is never visited or counted again', 'Because the problem asks us to', 'To make the recursion faster to write'], answer: 1, why: 'Without marking, two neighbors would keep calling each other forever, and the scan would count the same island again.' },
          { q: 'Map "11 / 01"? (rows 11 and 01)', options: ['1', '2', '3', '0'], answer: 0, why: '(0,0)–(0,1) touch, and (0,1)–(1,1) touch, so all three land cells are one island.' },
        ],
      },
    ],
  });

  /* ===================== 2. Max Area of Island ===================== */
  const AREA_CODE = `
int area(vector<vector<int>>& grid, int r, int c) {
    if (r < 0 || c < 0 || r >= grid.size() || c >= grid[0].size()) return 0;
    if (grid[r][c] != 1) return 0;   // water, or already counted
    grid[r][c] = 0;                  // mark so we count it once
    return 1 + area(grid, r + 1, c) + area(grid, r - 1, c)
             + area(grid, r, c + 1) + area(grid, r, c - 1);
}

int maxAreaOfIsland(vector<vector<int>>& grid) {
    int best = 0;
    for (int r = 0; r < grid.size(); r++)
        for (int c = 0; c < grid[0].size(); c++)
            if (grid[r][c] == 1)
                best = max(best, area(grid, r, c));   // size of this island
    return best;
}`;
  const AL = lineOf(AREA_CODE);
  function areaFrames(G) {
    const R = G.length, C = G[0].length;
    const g = G.map((r) => r.slice());
    const num = G.map((r) => r.map(() => 0));    // order of visit inside its island
    const isl = G.map((r) => r.map(() => 0));    // which island
    let best = 0, bestId = 0, id = 0, cur = 0;
    const F = [];
    const push = (o) => {
      const view = [], marks = {};
      for (let r = 0; r < R; r++) {
        view.push([]);
        for (let c = 0; c < C; c++) {
          if (isl[r][c]) { view[r].push(num[r][c]); marks[r + ',' + c] = isl[r][c] === id && o.live ? 'cmp' : isl[r][c] === bestId ? 'done' : 'dim'; }
          else if (g[r][c] === '1') view[r].push('1');
          else view[r].push(null);
        }
      }
      if (o.cell) marks[o.cell[0] + ',' + o.cell[1]] = 'active';
      F.push({ grid: view, marks, rowLabels: idxLabels(R), colLabels: idxLabels(C), line: o.line, msg: o.msg, wait: o.wait, vars: { r: o.cell ? o.cell[0] : '—', c: o.cell ? o.cell[1] : '—', 'this island': o.live ? cur : '—', best } });
    };
    push({ line: AL('int best = 0'), msg: '<b>1</b> = land. We want the <b>biggest</b> island, measured in cells. best starts at 0.' });
    function area(r, c) {
      if (r < 0 || c < 0 || r >= R || c >= C) return 0;
      if (g[r][c] !== '1') return 0;
      g[r][c] = '0'; cur++; num[r][c] = cur; isl[r][c] = id;
      push({ line: AL('grid[r][c] = 0'), cell: [r, c], live: true, wait: 0.7, msg: `Count (${r},${c}): it is cell number <b>${cur}</b> of this island. Then ask all four neighbors for their counts.` });
      let tot = 1;
      DIRS.forEach(([dr, dc]) => (tot += area(r + dr, c + dc)));
      return tot;
    }
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
      if (g[r][c] === '1') {
        id++; cur = 0;
        push({ line: AL('if (grid[r][c] == 1)'), cell: [r, c], live: true, msg: `New unvisited land at (${r},${c}). Measure its island with <code>area()</code>.` });
        const a = area(r, c);
        const better = a > best;
        if (better) { best = a; bestId = id; }
        push({ line: AL('best = max('), live: false, wait: 1.1, msg: `That island has <b>${a}</b> cell${a === 1 ? '' : 's'}. ${better ? `Bigger than before, so best = <b>${a}</b> (green).` : `Not bigger than ${best}, so best stays.`}` });
      }
    }
    push({ line: AL('return best'), wait: 2, msg: best ? `Done. The biggest island (green) has <b>${best}</b> cells.` : 'There is no land at all, so the answer is <b>0</b>.' });
    F.result = best;
    return F;
  }

  DSA.problem({
    slug: 'max-area-island', cat: 'graphs', n: 2,
    title: 'Max Area of Island', diff: 'Medium', pattern: 'Grid DFS that returns a count', chapter: 'graphs',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>Same kind of map: <b>1</b> = land, <b>0</b> = water, and land joins up/down/left/right.</p>
<p>This time return the <b>size of the biggest island</b> (how many cells it has). No land → 0.</p>
<p>Example: islands of size 3, 5 and 1 → answer <b>5</b>.</p>`,
        visual(stage) {
          const G = parseCharGrid('1100 1001 0011 1011', '01');
          const fr = areaFrames(G), last = fr[fr.length - 1];
          DSA.scene(stage, {
            build: () => [
              { grid: fr[0].grid, rowLabels: last.rowLabels, colLabels: last.colLabels, msg: 'Which island is the biggest?' },
              { grid: last.grid, marks: last.marks, rowLabels: last.rowLabels, colLabels: last.colLabels, msg: 'Each island is numbered as it is counted. The biggest (green) has <b>' + fr.result + '</b> cells.' },
            ],
            view: (b) => V.gridView(b),
          });
        },
      },
      {
        title: 'The slow way: measure from every cell', tag: 'Idea',
        text: `<p>You could start a fresh search from <b>every</b> land cell and count what it reaches, never marking anything permanently.</p>
<p>Every cell of a big island re-measures the same island: <b>O((rows × cols)²)</b>.</p>`,
        visual(stage) {
          const base = [['1', '1'], ['1', '1']];
          DSA.scene(stage, {
            speed: 1000,
            build: () => [0, 1, 2, 3].map((k) => {
              const r = k >> 1, c = k & 1, m = { '0,0': 'cmp', '0,1': 'cmp', '1,0': 'cmp', '1,1': 'cmp' };
              m[r + ',' + c] = 'active';
              return { grid: base, marks: m, vars: { 'searches so far': k + 1 }, msg: `Start at (${r},${c}) and measure: 4 cells. Same island, measured again!` };
            }),
            view: (b) => V.gridView(b),
          });
        },
      },
      {
        title: 'The key idea: each call reports its size', tag: 'Analogy',
        text: `<p>Think of a group of friends counting themselves: you say "I'm <b>1</b>, plus whatever each neighbor reports". Each neighbor does the same.</p>
<p>So <code>area(r, c) = 1 + area(down) + area(up) + area(right) + area(left)</code>. Water and visited cells report <b>0</b>. Mark cells as you count, so each cell is counted once: <b>O(rows × cols)</b>.</p>`,
        visual(stage) {
          const G = parseCharGrid('110 011 000', '01');
          DSA.scene(stage, { speed: 1000, build: () => areaFrames(G), view: (b) => V.gridView(b) });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>Scan the map. For each unvisited land cell, call <code>area()</code> and keep the biggest result in <code>best</code>.</p>
<p>The number in a cell is the order it was counted, so the last number in an island is its size.</p>`,
        visual(stage) {
          V.player(stage, {
            code: AREA_CODE, codeTitle: 'max_area_island.cpp', speed: 900,
            inputs: [{ name: 'g', label: 'grid rows', value: '11000 11011 00011 01000 11100' }],
            hint: 'Use 1 for land and 0 for water. Up to 6 × 6.',
            parse: (v) => ({ G: parseCharGrid(v.g, '01', '1100 0110') }),
            build: (d) => areaFrames(d.G),
            view: (b) => V.gridView(b),
            legend: [['active', 'cell being counted'], ['cmp', 'island being measured'], ['done', 'biggest so far']],
            random: () => ({ g: gridStr(randCharGrid(5, 6, () => (Math.random() < 0.5 ? '1' : '0'))) }),
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'Time and extra space?', options: ['O(R × C) time, O(R × C) space worst case (recursion)', 'O(R + C) time, O(1) space', 'O((R × C)²) time', 'O(R × C × log) time'], answer: 0, why: 'Every cell is counted once. The recursion stack can grow to the size of the largest island.' },
          { q: 'What does area() return for a water cell?', options: ['1', '0', '-1', 'The size of the map'], answer: 1, why: 'Water is not part of any island, so it adds nothing.' },
          { q: 'Why must a cell be marked before calling the neighbors?', options: ['So a neighbor does not count it a second time', 'To make the code shorter', 'Because of C++ rules', 'It does not matter'], answer: 0, why: 'The neighbor would call area() back on this cell. If it were still 1, it would be counted again (and loop forever).' },
        ],
      },
    ],
  });

  /* ===================== 3. Clone Graph ===================== */
  const CLONE_CODE = `
struct Node {
    int val;
    vector<Node*> neighbors;
    Node(int v) : val(v) {}
};

unordered_map<Node*, Node*> copyOf;    // original -> its copy

Node* cloneGraph(Node* node) {
    if (!node) return nullptr;
    if (copyOf.count(node)) return copyOf[node];   // copied already
    Node* copy = new Node(node->val);
    copyOf[node] = copy;               // save it BEFORE the neighbors
    for (Node* nb : node->neighbors)
        copy->neighbors.push_back(cloneGraph(nb));
    return copy;
}`;
  const CL = lineOf(CLONE_CODE);
  const CLONE_PRESETS = {
    square: { name: 'Square (4 nodes)', pos: [[70, 90], [220, 90], [220, 260], [70, 260]], edges: [[1, 2], [2, 3], [3, 4], [4, 1]] },
    kite: { name: 'Kite (5 nodes)', pos: [[145, 55], [65, 160], [225, 160], [65, 285], [225, 285]], edges: [[1, 2], [1, 3], [2, 3], [2, 4], [3, 5], [4, 5]] },
  };
  function cloneGraphData(P) {
    const n = P.pos.length;
    const nodes = [];
    P.pos.forEach(([x, y], i) => nodes.push({ id: 'o' + (i + 1), x, y, label: String(i + 1) }));
    P.pos.forEach(([x, y], i) => nodes.push({ id: 'c' + (i + 1), x: x + 310, y, label: (i + 1) + "'" }));
    const edges = P.edges.map(([a, b]) => ({ a: 'o' + a, b: 'o' + b }))
      .concat(P.edges.map(([a, b]) => ({ a: 'c' + a, b: 'c' + b, hidden: true })));
    return { nodes, edges, width: 600, height: 340, n };
  }
  function cloneFrames(P) {
    const n = P.pos.length;
    const adj = Array.from({ length: n + 1 }, () => []);
    P.edges.forEach(([a, b]) => { adj[a].push(b); adj[b].push(a); });
    adj.forEach((l) => l.sort((x, y) => x - y));
    const copied = new Set(), finished = new Set(), link = {};
    const stack = [];
    const F = [];
    const push = (o) => {
      const marks = {}, emarks = {}, labels = {};
      for (let v = 1; v <= n; v++) {
        marks['o' + v] = finished.has(v) ? 'done' : stack.includes(v) ? 'cmp' : '';
        marks['c' + v] = copied.has(v) ? (finished.has(v) ? 'done' : 'cmp') : 'dim';
      }
      if (stack.length) marks['o' + stack[stack.length - 1]] = 'active';
      for (const k in link) { const [a, b] = k.split('_').map(Number); if (a < b) { const both = link[a + '_' + b] && link[b + '_' + a]; emarks['c' + a + '-c' + b] = both ? 'done' : 'cmp'; } }
      for (const k in link) { const [a, b] = k.split('_').map(Number); if (a > b && !link[b + '_' + a]) emarks['c' + b + '-c' + a] = 'cmp'; }
      Object.assign(emarks, o.em || {});
      labels.o1 = 'original';
      labels.c1 = 'copy';
      F.push({
        line: o.line, msg: o.msg, wait: o.wait, marks: Object.assign(marks, o.mk || {}), emarks, labels,
        panel: stack.slice().reverse().map((v, i) => ({ id: 'k' + (stack.length - 1 - i) + '_' + v, main: `clone(${v})`, cls: i === 0 ? 'active' : '' })),
        vars: { node: stack.length ? stack[stack.length - 1] : '—', copyOf: '{ ' + [...copied].sort((a, b) => a - b).map((v) => `${v}→${v}'`).join(', ') + ' }' },
      });
    };
    push({ line: CL('unordered_map'), msg: 'Left: the original graph. Right: the copy we will build (faded = not made yet). The map <b>copyOf</b> starts empty.' });
    function clone(u, from) {
      stack.push(u);
      if (copied.has(u)) {
        push({ line: CL('if (copyOf.count(node))'), wait: 0.9, msg: `${u} is already in copyOf. Just return its copy <b>${u}'</b>. (This is what stops us looping around a cycle.)` });
        stack.pop();
        return;
      }
      copied.add(u);
      push({ line: [CL('new Node'), CL('copyOf[node] = copy')], msg: `${u} is new. Make node <b>${u}'</b> and save copyOf[${u}] = ${u}' right away.` });
      for (const nb of adj[u]) {
        push({ line: CL('for (Node* nb'), em: { ['o' + u + '-o' + nb]: 'active' }, wait: 0.8, msg: `Neighbor of ${u}: <b>${nb}</b>. Get its copy by calling clone(${nb}).` });
        clone(nb, u);
        link[u + '_' + nb] = true;
        push({ line: CL('push_back'), em: { ['o' + u + '-o' + nb]: 'active' }, msg: `Back in clone(${u}): add <b>${nb}'</b> to ${u}'.neighbors.` });
      }
      finished.add(u);
      push({ line: CL('return copy'), wait: 0.8, msg: `All neighbors of ${u} are linked. Return <b>${u}'</b>.` });
      stack.pop();
    }
    clone(1, null);
    push({ line: CL('return copy'), wait: 2, msg: `Done! Every node has exactly one copy and every edge is copied too. The answer is node <b>1'</b>.` });
    F.result = [...copied].length;
    return F;
  }

  DSA.problem({
    slug: 'clone-graph', cat: 'graphs', n: 3,
    title: 'Clone Graph', diff: 'Medium', pattern: 'DFS + hash map (old → new)', chapter: 'graphs',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>You get one node of a connected, undirected graph. Each node has a value and a list of neighbors.</p>
<p>Build a <b>deep copy</b>: brand-new nodes with the same values, linked in exactly the same way. Return the copy of the node you were given.</p>
<p>No copy may point back into the original graph.</p>`,
        visual(stage) {
          const D = cloneGraphData(CLONE_PRESETS.square);
          const all = { o1: '', o2: '', o3: '', o4: '' };
          DSA.scene(stage, {
            build: () => [
              { marks: { c1: 'dim', c2: 'dim', c3: 'dim', c4: 'dim' }, labels: { o1: 'original' }, msg: 'We are handed node 1 of this square graph.' },
              { marks: Object.assign({}, all, { c1: 'done', c2: 'done', c3: 'done', c4: 'done' }), emarks: { 'c1-c2': 'done', 'c2-c3': 'done', 'c3-c4': 'done', 'c4-c1': 'done' }, labels: { o1: 'original', c1: 'copy' }, msg: 'We must return node <b>1\'</b> of a new, separate graph that looks the same.' },
            ],
            view: (b) => netView(b, D),
          });
        },
      },
      {
        title: 'The slow way: copy without remembering', tag: 'Idea',
        text: `<p>The obvious idea: copy a node, then copy each neighbor, then each neighbor's neighbors…</p>
<p>But a graph has <b>cycles</b>. Without remembering what you already copied, you go 1 → 2 → 1 → 2 … forever, or make many copies of the same node.</p>`,
        visual(stage) {
          const D = cloneGraphData(CLONE_PRESETS.square);
          DSA.scene(stage, {
            speed: 900,
            build: () => [1, 2, 3, 4, 1, 2, 3].map((v, i) => ({
              marks: Object.assign({ c1: 'dim', c2: 'dim', c3: 'dim', c4: 'dim' }, { ['o' + v]: i >= 4 ? 'no' : 'active' }),
              vars: { 'copies made': i + 1 },
              msg: i < 4 ? `Copy node ${v}… then visit its next neighbor.` : `Back at ${v} again and copying it <b>again</b>. This never ends!`,
            })),
            view: (b) => netView(b, D),
          });
        },
      },
      {
        title: 'The key idea: a map from old to new', tag: 'Analogy',
        text: `<p>Think of a coat check. When a coat (an original node) arrives, you hang a ticket (its copy) and write it in a <b>book</b>: original → copy.</p>
<p>Before copying any node, look in the book. Already there? Use the copy you have. This <b>hash map</b> makes every node be copied exactly once, so the whole job is <b>O(V + E)</b>.</p>
<div class="tip">Save the copy in the map <b>before</b> visiting neighbors, or a cycle will lead back before it is saved.</div>`,
        visual(stage) {
          const P = { pos: [[90, 110], [230, 110], [160, 250]], edges: [[1, 2], [2, 3], [3, 1]] };
          const D = cloneGraphData(P);
          DSA.scene(stage, { speed: 1100, build: () => cloneFrames(P), view: (b) => withPanel(b, (x) => netView(x, D), 'Call stack (top ↑)', '') });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p><code>cloneGraph(node)</code>:</p>
<ol><li>If the node is already in <code>copyOf</code>, return that copy.</li><li>Otherwise make a new node and store it in <code>copyOf</code>.</li><li>For each neighbor, clone it (recursively) and add the result to the new node's neighbors.</li></ol>
<p>Blue copy edges are linked in one direction so far; green means both ends are linked.</p>`,
        visual(stage) {
          V.player(stage, {
            code: CLONE_CODE, codeTitle: 'clone_graph.cpp', speed: 1000,
            inputs: [{ name: 'g', label: 'Graph', type: 'select', value: 'kite', options: Object.keys(CLONE_PRESETS).map((k) => [k, CLONE_PRESETS[k].name]) }],
            hint: 'We start from node 1. Neighbors are visited in increasing order.',
            parse: (v) => { const P = CLONE_PRESETS[v.g]; if (!P) throw new Error('Please pick a graph.'); return { P, D: cloneGraphData(P) }; },
            build: (d) => cloneFrames(d.P),
            view: (b, d) => withPanel(b, (x) => netView(x, d.D), 'Call stack (top ↑)', 'newest call on top'),
            legend: [['active', 'current call'], ['cmp', 'waiting on the stack / partly linked'], ['done', 'finished']],
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'Time and extra space for V nodes and E edges?', options: ['O(V + E) time, O(V) space', 'O(V²) time, O(1) space', 'O(E log V) time', 'O(V × E) time'], answer: 0, why: 'Each node is copied once and each edge is followed a constant number of times. The map and the recursion hold up to V entries.' },
          { q: 'Why store the copy in the map before visiting neighbors?', options: ['It is faster to type', 'A cycle could lead back to this node before it is saved, making a second copy (or looping forever)', 'Maps must be filled in order', 'To free memory'], answer: 1, why: 'In a triangle 1-2-3, cloning 3 leads back to 1. If 1 were not in the map yet, we would start copying 1 again.' },
          { q: 'What would go wrong if the copy stored original neighbor pointers?', options: ['Nothing', 'It would not be a deep copy: changing the copy would change the original', 'It would crash immediately', 'It would be slower'], answer: 1, why: 'A deep copy must contain only new nodes. Mixing in old nodes links the two graphs together.' },
        ],
      },
    ],
  });

  /* ===================== 4. Walls and Gates ===================== */
  const WG_CODE = `
const int INF = INT_MAX;   // an empty room nobody has reached yet

void wallsAndGates(vector<vector<int>>& rooms) {
    int R = rooms.size(), C = rooms[0].size();
    queue<pair<int, int>> q;
    for (int r = 0; r < R; r++)
        for (int c = 0; c < C; c++)
            if (rooms[r][c] == 0) q.push({r, c});   // every gate starts
    int dr[] = {1, -1, 0, 0}, dc[] = {0, 0, 1, -1};
    while (!q.empty()) {
        auto [r, c] = q.front(); q.pop();
        for (int k = 0; k < 4; k++) {
            int nr = r + dr[k], nc = c + dc[k];
            if (nr < 0 || nc < 0 || nr >= R || nc >= C) continue;
            if (rooms[nr][nc] != INF) continue;   // wall, gate or already set
            rooms[nr][nc] = rooms[r][c] + 1;      // one step farther away
            q.push({nr, nc});
        }
    }
}`;
  const WL = lineOf(WG_CODE);
  // grid chars: '#' wall, 'G' gate, '.' empty room
  function wgFrames(G) {
    const R = G.length, C = G[0].length;
    const d = G.map((row) => row.map((ch) => (ch === '#' ? -1 : ch === 'G' ? 0 : Infinity)));
    const q = [];
    const F = [];
    const push = (o) => {
      const view = [], marks = {};
      for (let r = 0; r < R; r++) {
        view.push([]);
        for (let c = 0; c < C; c++) {
          const x = d[r][c], k = r + ',' + c;
          if (x === -1) { view[r].push('■'); marks[k] = 'dim'; }
          else if (x === 0) { view[r].push('G'); marks[k] = 'done'; }
          else if (x === Infinity) { view[r].push('∞'); marks[k] = 'empty'; }
          else { view[r].push(x); marks[k] = 'cmp'; }
        }
      }
      if (o.cell) marks[o.cell.join(',')] = 'active';
      if (o.nw) marks[o.nw.join(',')] = 'swap';
      Object.assign(marks, o.mk || {});
      F.push({
        grid: view, marks, rowLabels: idxLabels(R), colLabels: idxLabels(C), line: o.line, msg: o.msg, wait: o.wait,
        panel: q.map(([r, c]) => ({ id: 'q' + r + '_' + c, main: `(${r},${c})`, sub: 'd=' + d[r][c], cls: o.nw && o.nw[0] === r && o.nw[1] === c ? 'swap' : '' })),
        vars: { 'r,c': o.cell ? o.cell.join(',') : '—', 'queue size': q.length },
      });
    };
    push({ line: WL('const int INF'), msg: '<b>G</b> = gate, <b>■</b> = wall, <b>∞</b> = empty room. Fill each room with the number of steps to its <b>nearest</b> gate.' });
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) if (d[r][c] === 0) q.push([r, c]);
    push({ line: WL('if (rooms[r][c] == 0) q.push'), msg: q.length ? `Put <b>every gate</b> in the queue at the same time (${q.length} gate${q.length === 1 ? '' : 's'}). They all spread together.` : 'There are no gates, so no room can be reached. Nothing changes.' });
    while (q.length) {
      const [r, c] = q.shift();
      push({ line: WL('auto [r, c] = q.front()'), cell: [r, c], wait: 0.8, msg: `Take (${r},${c}) from the front. Its distance is <b>${d[r][c]}</b>. Check its four neighbors.` });
      DIRS.forEach(([dr, dc], k) => {
        const nr = r + dr, nc = c + dc;
        if (nr < 0 || nc < 0 || nr >= R || nc >= C) return;
        if (d[nr][nc] !== Infinity) return;
        d[nr][nc] = d[r][c] + 1;
        q.push([nr, nc]);
        push({ line: [WL('rooms[nr][nc] = rooms[r][c] + 1'), WL('q.push({nr, nc})')], cell: [r, c], nw: [nr, nc], wait: 0.8, msg: `The room ${DIR_NAME[k]} at (${nr},${nc}) was ∞. Set it to ${d[r][c]} + 1 = <b>${d[nr][nc]}</b> and add it to the queue.` });
      });
    }
    let left = 0;
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) if (d[r][c] === Infinity) left++;
    push({ line: WL('while (!q.empty())'), wait: 2, msg: `The queue is empty. Every reachable room holds its distance to the nearest gate.${left ? ` ${left} room${left === 1 ? ' is' : 's are'} walled off, so ${left === 1 ? 'it stays' : 'they stay'} <b>∞</b>.` : ''}` });
    F.result = d.map((row) => row.map((x) => (x === Infinity ? 'INF' : x)));
    return F;
  }

  DSA.problem({
    slug: 'walls-and-gates', cat: 'graphs', n: 4,
    title: 'Walls and Gates', diff: 'Medium', pattern: 'Multi-source BFS', chapter: 'graphs',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>A building plan is a grid. Each cell is a <b>wall</b> (-1), a <b>gate</b> (0), or an <b>empty room</b> (a huge number, INF).</p>
<p>Change every empty room to its <b>distance to the nearest gate</b>, moving up/down/left/right and never through walls. Rooms no gate can reach stay INF.</p>`,
        visual(stage) {
          const G = parseCharGrid('.#G. ...# G#..', '.#G');
          const fr = wgFrames(G), last = fr[fr.length - 1];
          DSA.scene(stage, {
            build: () => [
              Object.assign({}, fr[0], { msg: 'Gates G, walls ■, empty rooms ∞. How far is each room from its closest gate?' }),
              Object.assign({}, last, { msg: 'Every room now shows the number of steps to the <b>closest</b> gate.' }),
            ],
            view: (b) => V.gridView(b),
          });
        },
      },
      {
        title: 'The slow way: one search per room', tag: 'Idea',
        text: `<p>For every empty room, run a BFS to find the nearest gate.</p>
<p>That is one full search for each of the R × C rooms: <b>O((R × C)²)</b>. Rooms near each other repeat almost the same work.</p>`,
        visual(stage) {
          const G = parseCharGrid('G... .... ', '.#G');
          DSA.scene(stage, {
            speed: 900,
            build: () => {
              const F = [];
              [[0, 3], [1, 3], [1, 2]].forEach(([r, c]) => {
                const dist = (a, b) => Math.abs(a) + Math.abs(b);
                const m = {}; m['0,0'] = 'done';
                for (let rr = 0; rr < 2; rr++) for (let cc = 0; cc < 4; cc++) if (dist(rr - r, cc - c) <= dist(r, c) && !(rr === 0 && cc === 0)) m[rr + ',' + cc] = 'cmp';
                m[r + ',' + c] = 'active';
                F.push({ grid: G.map((row) => row.map((ch) => (ch === 'G' ? 'G' : '∞'))), marks: m, msg: `Room (${r},${c}) searches outward until it reaches the gate. Then the next room searches the same area again.` });
              });
              return F;
            },
            view: (b) => V.gridView(b),
          });
        },
      },
      {
        title: 'The key idea: start from all gates at once', tag: 'Analogy',
        text: `<p>Turn it around. Picture each gate as a lamp switched on at the same moment. Light spreads <b>one step per second</b> from every lamp together. A room is lit first by its <b>closest</b> lamp.</p>
<p>That is a <b>multi-source BFS</b>: put every gate in the queue first. The first time BFS reaches a room is its shortest distance, and each room is reached once: <b>O(R × C)</b>.</p>`,
        visual(stage) {
          const G = parseCharGrid('G... ..#. ...G', '.#G');
          DSA.scene(stage, { speed: 750, build: () => wgFrames(G), view: (b) => withPanel(b, (x) => V.gridView(x), 'Queue (front ↑)', '') });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<ol><li>Push every gate into the queue.</li><li>Pop a cell. For each neighbor that is still INF, set it to <code>this + 1</code> and push it.</li><li>Stop when the queue is empty.</li></ol>
<p>Walls and already-filled rooms are skipped by the INF check. Type your own plan below.</p>`,
        visual(stage) {
          V.player(stage, {
            code: WG_CODE, codeTitle: 'walls_and_gates.cpp', speed: 900,
            inputs: [{ name: 'g', label: 'grid rows', value: '.#G.. ...#. .#.#. G#...' }],
            hint: 'Use <b>G</b> for a gate, <b>#</b> for a wall and <b>.</b> for an empty room. Up to 6 × 6.',
            parse: (v) => ({ G: parseCharGrid(String(v.g).toUpperCase(), '.#G', '.#G. ...#') }),
            build: (d) => wgFrames(d.G),
            view: (b) => withPanel(b, (x) => V.gridView(x), 'Queue (front ↑)', 'join at the bottom'),
            legend: [['active', 'popped cell'], ['swap', 'just filled'], ['cmp', 'distance known'], ['done', 'gate']],
            random: () => {
              const g = randCharGrid(4, 5, () => { const x = Math.random(); return x < 0.2 ? '#' : x < 0.3 ? 'G' : '.'; });
              g[Math.floor(Math.random() * 4)][Math.floor(Math.random() * 5)] = 'G';
              return { g: gridStr(g) };
            },
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'Time and extra space?', options: ['O(R × C) time and O(R × C) space for the queue', 'O((R × C)²) time', 'O(R + C) time', 'O(log(R × C)) time'], answer: 0, why: 'Each room enters the queue at most once and checks four neighbors.' },
          { q: 'Why push all gates first instead of running BFS from each gate separately?', options: ['It uses less code only', 'All gates spread together, so the first time a room is reached is from its nearest gate, and each room is set once', 'BFS only works with one start', 'To avoid walls'], answer: 1, why: 'Running from each gate separately would revisit rooms again and again (and need min() updates). Together they finish in one pass.' },
          { q: 'Why does the check "rooms[nr][nc] != INF → skip" also skip walls and gates?', options: ['Walls and gates are -1 and 0, which are not INF', 'Because walls are INF', 'It does not skip them', 'Because of the bounds check'], answer: 0, why: 'Only untouched empty rooms hold INF, so one check handles walls, gates and rooms that already have a distance.' },
        ],
      },
    ],
  });

  /* ===================== 5. Rotting Oranges ===================== */
  const ROT_CODE = `
int orangesRotting(vector<vector<int>>& grid) {
    int R = grid.size(), C = grid[0].size(), fresh = 0;
    queue<pair<int, int>> q;
    for (int r = 0; r < R; r++)
        for (int c = 0; c < C; c++) {
            if (grid[r][c] == 2) q.push({r, c});   // rotten at minute 0
            if (grid[r][c] == 1) fresh++;
        }
    int minutes = 0;
    int dr[] = {1, -1, 0, 0}, dc[] = {0, 0, 1, -1};
    while (!q.empty() && fresh > 0) {
        int size = q.size();              // the oranges rotten right now
        for (int i = 0; i < size; i++) {
            auto [r, c] = q.front(); q.pop();
            for (int k = 0; k < 4; k++) {
                int nr = r + dr[k], nc = c + dc[k];
                if (nr < 0 || nc < 0 || nr >= R || nc >= C) continue;
                if (grid[nr][nc] != 1) continue;   // only fresh ones turn
                grid[nr][nc] = 2;
                fresh--;
                q.push({nr, nc});
            }
        }
        minutes++;                         // one minute has passed
    }
    return fresh == 0 ? minutes : -1;
}`;
  const RL = lineOf(ROT_CODE);
  function rotFrames(G) {
    const R = G.length, C = G[0].length;
    const g = G.map((row) => row.map(Number));
    const q = [];
    let fresh = 0, minutes = 0;
    const justTurned = new Set();
    const F = [];
    const push = (o) => {
      const view = [], marks = {};
      for (let r = 0; r < R; r++) {
        view.push([]);
        for (let c = 0; c < C; c++) {
          const k = r + ',' + c;
          if (g[r][c] === 0) view[r].push(null);
          else { view[r].push(g[r][c]); marks[k] = g[r][c] === 1 ? 'done' : justTurned.has(k) ? 'swap' : 'no'; }
        }
      }
      if (o.cell) marks[o.cell.join(',')] = 'active';
      Object.assign(marks, o.mk || {});
      F.push({ grid: view, marks, rowLabels: idxLabels(R), colLabels: idxLabels(C), line: o.line, msg: o.msg, wait: o.wait, vars: { minutes, fresh, 'queue size': q.length } });
    };
    push({ line: RL('int R = grid.size()'), msg: '<b>1</b> = fresh orange (green), <b>2</b> = rotten (red), <b>·</b> = empty. Each minute, rot spreads to fresh oranges next to a rotten one.' });
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) { if (g[r][c] === 2) q.push([r, c]); if (g[r][c] === 1) fresh++; }
    push({ line: [RL('if (grid[r][c] == 2) q.push'), RL('fresh++')], msg: `All ${q.length} rotten orange${q.length === 1 ? '' : 's'} go in the queue. Count the fresh ones: <b>${fresh}</b>.` });
    while (q.length && fresh > 0) {
      const size = q.length;
      justTurned.clear();
      push({ line: RL('int size = q.size()'), wait: 1.1, msg: `Minute ${minutes + 1} begins. The <b>${size}</b> orange${size === 1 ? '' : 's'} in the queue now will spread rot this minute.` });
      for (let i = 0; i < size; i++) {
        const [r, c] = q.shift();
        const turned = [];
        DIRS.forEach(([dr, dc]) => {
          const nr = r + dr, nc = c + dc;
          if (nr < 0 || nc < 0 || nr >= R || nc >= C) return;
          if (g[nr][nc] !== 1) return;
          g[nr][nc] = 2; fresh--; q.push([nr, nc]); justTurned.add(nr + ',' + nc); turned.push(`(${nr},${nc})`);
        });
        push({ line: turned.length ? [RL('grid[nr][nc] = 2'), RL('fresh--')] : RL('auto [r, c] = q.front()'), cell: [r, c], wait: 0.9, msg: turned.length ? `(${r},${c}) rots its fresh neighbor${turned.length === 1 ? '' : 's'} ${turned.join(', ')} (pink). fresh = <b>${fresh}</b>.` : `(${r},${c}) has no fresh neighbors. Nothing happens.` });
      }
      minutes++;
      push({ line: RL('minutes++'), msg: `End of minute <b>${minutes}</b>. ${fresh} fresh orange${fresh === 1 ? '' : 's'} left.` });
    }
    justTurned.clear();
    const ans = fresh === 0 ? minutes : -1;
    const mk = {};
    if (ans === -1) for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) if (g[r][c] === 1) mk[r + ',' + c] = 'purple';
    push({ line: RL('return fresh == 0'), mk, wait: 2, msg: ans === -1 ? `Rot can no longer spread, but ${fresh} fresh orange${fresh === 1 ? ' is' : 's are'} unreachable (purple). Answer: <b>-1</b>.` : `No fresh oranges left. Answer: <b>${ans}</b> minute${ans === 1 ? '' : 's'}.` });
    F.result = ans;
    return F;
  }

  DSA.problem({
    slug: 'rotting-oranges', cat: 'graphs', n: 5,
    title: 'Rotting Oranges', diff: 'Medium', pattern: 'Multi-source BFS by levels', chapter: 'graphs',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>A box of oranges is a grid: <b>0</b> empty, <b>1</b> fresh, <b>2</b> rotten. Every minute, each fresh orange <b>next to</b> a rotten one (up/down/left/right) becomes rotten.</p>
<p>How many minutes until <b>no fresh orange</b> is left? If some can never rot, return <b>-1</b>.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1300,
            build: () => { const fr = rotFrames(parseCharGrid('211 110 011', '012')); return fr.filter((f, i) => i === 0 || /End of minute|Answer/.test(f.msg)); },
            view: (b) => V.gridView(b),
          });
        },
      },
      {
        title: 'The slow way: rescan the whole box every minute', tag: 'Idea',
        text: `<p>Simulate minute by minute: scan <b>every cell</b>, find fresh oranges next to rotten ones, rot them, and repeat until nothing changes.</p>
<p>Each minute costs a full scan, and there can be up to R × C minutes (a long snake of oranges): <b>O((R × C)²)</b>.</p>`,
        visual(stage) {
          const G = parseCharGrid('2111', '012');
          DSA.scene(stage, {
            speed: 700,
            build: () => {
              const F = [], g = G[0].map(Number);
              for (let m = 1; m <= 3; m++) {
                for (let c = 0; c < 4; c++) F.push({ grid: [g.slice()], marks: Object.assign(Object.fromEntries(g.map((x, i) => [`0,${i}`, x === 2 ? 'no' : 'done'])), { ['0,' + c]: 'active' }), vars: { minute: m, 'cells scanned': (m - 1) * 4 + c + 1 }, msg: `Minute ${m}: scan cell ${c}…` });
                g[m] = 2;
              }
              F.push({ grid: [g.slice()], marks: { '0,0': 'no', '0,1': 'no', '0,2': 'no', '0,3': 'no' }, vars: { minute: 3, 'cells scanned': 12 }, msg: 'Most of every scan found nothing new. Wasted work!' });
              return F;
            },
            view: (b) => V.gridView(b),
          });
        },
      },
      {
        title: 'The key idea: BFS in waves', tag: 'Analogy',
        text: `<p>Rot spreads like ripples from <b>all</b> rotten oranges at once. So start a BFS with every rotten orange in the queue.</p>
<p>Process the queue <b>one level at a time</b>: everything in the queue right now is "this minute". The newly rotten ones form the next minute. Count the levels. Each cell enters the queue once: <b>O(R × C)</b>.</p>`,
        visual(stage) {
          DSA.scene(stage, { speed: 900, build: () => rotFrames(parseCharGrid('2110 0110 1012', '012')), view: (b) => V.gridView(b) });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<ol><li>Queue every rotten orange and count the fresh ones.</li><li>While fresh ones remain and the queue is not empty: take exactly <code>q.size()</code> oranges (one minute), rot their fresh neighbors and queue them.</li><li>Add one to <code>minutes</code> per round.</li></ol>
<p>At the end, if <code>fresh</code> is not 0, some oranges were unreachable: return -1.</p>`,
        visual(stage) {
          V.player(stage, {
            code: ROT_CODE, codeTitle: 'rotting_oranges.cpp', speed: 900,
            inputs: [{ name: 'g', label: 'grid rows', value: '2110 1100 0111 0012' }],
            hint: 'Use 0 (empty), 1 (fresh) and 2 (rotten). Up to 6 × 6.',
            parse: (v) => ({ G: parseCharGrid(v.g, '012', '2110 0111') }),
            build: (d) => rotFrames(d.G),
            view: (b) => V.gridView(b),
            legend: [['done', 'fresh'], ['no', 'rotten'], ['swap', 'rotted this minute'], ['active', 'spreading now'], ['purple', 'never rots']],
            random: () => {
              const g = randCharGrid(4, 5, () => { const x = Math.random(); return x < 0.2 ? '0' : x < 0.85 ? '1' : '2'; });
              g[Math.floor(Math.random() * 4)][Math.floor(Math.random() * 5)] = '2';
              return { g: gridStr(g) };
            },
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'Time and extra space?', options: ['O(R × C) time, O(R × C) space', 'O((R × C)²) time, O(1) space', 'O(R + C) time', 'O(log(R × C))'], answer: 0, why: 'Each orange enters the queue at most once, and the queue can hold many cells at once.' },
          { q: 'Why do we save q.size() before the inner loop?', options: ['To avoid a crash', 'So we only process the oranges that were rotten at the start of this minute; new ones belong to the next minute', 'Because queues have no size()', 'It does not matter'], answer: 1, why: 'New oranges are pushed during the loop. Using the saved size separates the minutes cleanly.' },
          { q: 'Grid "2 0 1" (one row): what is the answer?', options: ['1', '2', '0', '-1'], answer: 3, why: 'The empty cell blocks the rot, so the fresh orange never turns: -1.' },
        ],
      },
    ],
  });

  /* ===================== 6. Pacific Atlantic Water Flow ===================== */
  const PA_CODE = `
void climb(vector<vector<int>>& h, vector<vector<bool>>& ok, int r, int c) {
    if (ok[r][c]) return;              // reached already
    ok[r][c] = true;                   // this ocean's water can come from here
    int dr[] = {1, -1, 0, 0}, dc[] = {0, 0, 1, -1};
    for (int k = 0; k < 4; k++) {
        int nr = r + dr[k], nc = c + dc[k];
        if (nr < 0 || nc < 0 || nr >= h.size() || nc >= h[0].size()) continue;
        if (h[nr][nc] < h[r][c]) continue;   // lower cell can't flow up to us
        climb(h, ok, nr, nc);
    }
}

vector<vector<int>> pacificAtlantic(vector<vector<int>>& h) {
    int R = h.size(), C = h[0].size();
    vector<vector<bool>> pac(R, vector<bool>(C)), atl(R, vector<bool>(C));
    for (int r = 0; r < R; r++) {
        climb(h, pac, r, 0);           // left edge touches the Pacific
        climb(h, atl, r, C - 1);       // right edge touches the Atlantic
    }
    for (int c = 0; c < C; c++) {
        climb(h, pac, 0, c);           // top edge: Pacific
        climb(h, atl, R - 1, c);       // bottom edge: Atlantic
    }
    vector<vector<int>> both;
    for (int r = 0; r < R; r++)
        for (int c = 0; c < C; c++)
            if (pac[r][c] && atl[r][c]) both.push_back({r, c});
    return both;
}`;
  const PL = lineOf(PA_CODE);
  function paFrames(H) {
    const R = H.length, C = H[0].length;
    const pac = H.map((r) => r.map(() => false)), atl = H.map((r) => r.map(() => false));
    const F = [];
    const cnt = (g) => g.flat().filter(Boolean).length;
    const push = (o) => {
      const marks = {};
      for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
        const k = r + ',' + c;
        if (pac[r][c] && atl[r][c]) marks[k] = 'done';
        else if (pac[r][c]) marks[k] = 'cmp';
        else if (atl[r][c]) marks[k] = 'purple';
      }
      if (o.cell) marks[o.cell.join(',')] = 'active';
      F.push({ grid: H.map((r) => r.slice()), marks, rowLabels: idxLabels(R), colLabels: idxLabels(C), title: 'Pacific: top + left edges · Atlantic: bottom + right edges', line: o.line, msg: o.msg, wait: o.wait, vars: { ocean: o.ocean || '—', 'r,c': o.cell ? o.cell.join(',') : '—', 'pacific cells': cnt(pac), 'atlantic cells': cnt(atl) } });
    };
    push({ line: PL('vector<vector<bool>> pac'), msg: 'Numbers are heights. Rain flows to a neighbor that is <b>lower or equal</b>. Which cells can reach <b>both</b> oceans?' });
    function climb(ok, r, c, name, from, startLine) {
      if (ok[r][c]) return;
      ok[r][c] = true;
      push({ line: from ? PL('climb(h, ok, nr, nc)') : startLine, ocean: name, cell: [r, c], wait: 0.7, msg: from ? `From (${from.join(',')}) climb to (${r},${c}): height ${H[r][c]} ≥ ${H[from[0]][from[1]]}, so water here can flow down into the <b>${name}</b>.` : `(${r},${c}) is on the ${name} edge, so its water reaches the <b>${name}</b>. Climb uphill from here.` });
      DIRS.forEach(([dr, dc]) => {
        const nr = r + dr, nc = c + dc;
        if (nr < 0 || nc < 0 || nr >= R || nc >= C) return;
        if (H[nr][nc] < H[r][c]) return;
        climb(ok, nr, nc, name, [r, c]);
      });
    }
    for (let r = 0; r < R; r++) { climb(pac, r, 0, 'Pacific', null, PL('climb(h, pac, r, 0)')); climb(atl, r, C - 1, 'Atlantic', null, PL('climb(h, atl, r, C - 1)')); }
    push({ line: PL('for (int c = 0; c < C; c++) {'), msg: 'Left and right edges are done. Now start from the top and bottom edges.' });
    for (let c = 0; c < C; c++) { climb(pac, 0, c, 'Pacific', null, PL('climb(h, pac, 0, c)')); climb(atl, R - 1, c, 'Atlantic', null, PL('climb(h, atl, R - 1, c)')); }
    const both = [];
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) if (pac[r][c] && atl[r][c]) both.push([r, c]);
    push({ line: [PL('if (pac[r][c] && atl[r][c])'), PL('return both')], wait: 2.2, msg: `Green cells are reachable from both: <b>${both.map((p) => '(' + p.join(',') + ')').join(' ') || 'none'}</b>.` });
    F.result = both;
    return F;
  }

  DSA.problem({
    slug: 'pacific-atlantic', cat: 'graphs', n: 6,
    title: 'Pacific Atlantic Water Flow', diff: 'Medium', pattern: 'Reverse DFS from the borders', chapter: 'graphs',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>An island is a grid of heights. One ocean touches the <b>top and left</b> edges, another touches the <b>bottom and right</b> edges.</p>
<p>Rain on a cell flows to any neighbor (up/down/left/right) with height <b>less than or equal</b>. Edge cells drain straight into the ocean they touch.</p>
<p>List every cell whose water can reach <b>both</b> oceans.</p>`,
        visual(stage) {
          const fr = paFrames([[1, 2, 3], [2, 4, 2], [3, 1, 1]]), last = fr[fr.length - 1];
          DSA.scene(stage, {
            build: () => [
              Object.assign({}, fr[0], { marks: {}, msg: 'Heights of a small island. Water runs downhill or across flat ground.' }),
              Object.assign({}, last, { msg: 'Blue: only reaches the top/left ocean. Purple: only the bottom/right one. <b>Green: both.</b>' }),
            ],
            view: (b) => V.gridView(b),
          });
        },
      },
      {
        title: 'The slow way: pour water on every cell', tag: 'Idea',
        text: `<p>For each cell, run a search following water downhill and see which oceans it reaches.</p>
<p>That is one search per cell, and each search may cover the whole grid: <b>O((R × C)²)</b>.</p>`,
        visual(stage) {
          const H = [[1, 2, 3], [2, 4, 2], [3, 1, 1]];
          DSA.scene(stage, {
            speed: 1000,
            build: () => [
              { grid: H, marks: { '1,1': 'active' }, msg: 'Pour water on (1,1)…' },
              { grid: H, marks: { '1,1': 'active', '0,1': 'cmp', '1,0': 'cmp', '1,2': 'cmp', '2,1': 'cmp' }, msg: 'It flows to all four lower neighbors and on to the edges.' },
              { grid: H, marks: { '1,2': 'active' }, msg: 'Now pour on (1,2) and search again, over many of the same cells…' },
              { grid: H, marks: { '1,2': 'active', '2,2': 'cmp', '2,1': 'cmp' }, vars: { searches: '9 (one per cell)' }, msg: 'Nine cells, nine searches. On a big map this is far too slow.' },
            ],
            view: (b) => V.gridView(b),
          });
        },
      },
      {
        title: 'The key idea: walk uphill from the ocean', tag: 'Analogy',
        text: `<p>Flip the direction. Imagine a salmon swimming <b>up</b> from the ocean: it can move to a neighbor that is <b>higher or equal</b>. Every cell it can reach drains into that ocean.</p>
<p>So do two searches only: one from all Pacific edge cells, one from all Atlantic edge cells. Cells marked by both are the answer. Each search touches each cell once: <b>O(R × C)</b>.</p>`,
        visual(stage) {
          DSA.scene(stage, { speed: 800, build: () => paFrames([[1, 2, 3], [2, 4, 2], [3, 1, 1]]), view: (b) => V.gridView(b) });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p><code>climb(ok, r, c)</code> marks a cell for one ocean, then visits each neighbor that is <b>not lower</b>.</p>
<ol><li>Start <code>climb</code> from every left/top cell into <code>pac</code>, and every right/bottom cell into <code>atl</code>.</li><li>Return cells marked in both.</li></ol>
<p>Type rows separated by <code>;</code>.</p>`,
        visual(stage) {
          V.player(stage, {
            code: PA_CODE, codeTitle: 'pacific_atlantic.cpp', speed: 800,
            inputs: [{ name: 'g', label: 'heights', value: '1 2 2 3; 3 2 3 4; 2 4 5 3; 6 7 1 4' }],
            hint: 'Up to 5 rows of up to 5 heights (0–99). Rows split by ; numbers by spaces.',
            parse: (v) => ({ H: parseNumGrid(v.g, 0, 99) }),
            build: (d) => paFrames(d.H),
            view: (b) => V.gridView(b),
            legend: [['active', 'just reached'], ['cmp', 'reaches top/left ocean'], ['purple', 'reaches bottom/right ocean'], ['done', 'reaches both']],
            random: () => ({ g: Array.from({ length: 4 }, () => V.randInts(4, 1, 9).join(' ')).join('; ') }),
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'Time and extra space?', options: ['O(R × C) time, O(R × C) space', 'O((R × C)²) time', 'O(R + C) time, O(1) space', 'O(R × C × log)'], answer: 0, why: 'Two searches, each visiting every cell at most once; two boolean grids plus the recursion.' },
          { q: 'Searching uphill from the ocean, which neighbor may we step to?', options: ['Only lower ones', 'Only higher ones, never equal', 'Higher or equal ones', 'Any neighbor'], answer: 2, why: 'Water flows from a cell to a lower-or-equal neighbor, so the reverse walk goes to higher-or-equal neighbors.' },
          { q: 'Is the top-right corner cell always in the answer?', options: ['Yes: it touches the top edge (one ocean) and the right edge (the other)', 'No, never', 'Only if it is the highest cell', 'Only on square grids'], answer: 0, why: 'A corner touching both kinds of edge drains directly into both oceans. The bottom-left corner too.' },
        ],
      },
    ],
  });

  /* ===================== 7. Surrounded Regions ===================== */
  const SR_CODE = `
void keep(vector<vector<char>>& b, int r, int c) {
    if (r < 0 || c < 0 || r >= b.size() || c >= b[0].size()) return;
    if (b[r][c] != 'O') return;
    b[r][c] = 'S';                     // safe: connected to the border
    keep(b, r + 1, c);
    keep(b, r - 1, c);
    keep(b, r, c + 1);
    keep(b, r, c - 1);
}

void solve(vector<vector<char>>& b) {
    int R = b.size(), C = b[0].size();
    for (int r = 0; r < R; r++) { keep(b, r, 0); keep(b, r, C - 1); }
    for (int c = 0; c < C; c++) { keep(b, 0, c); keep(b, R - 1, c); }
    for (int r = 0; r < R; r++)
        for (int c = 0; c < C; c++) {
            if (b[r][c] == 'O') b[r][c] = 'X';        // trapped: capture
            else if (b[r][c] == 'S') b[r][c] = 'O';   // safe: put it back
        }
}`;
  const SL = lineOf(SR_CODE);
  function srFrames(G) {
    const R = G.length, C = G[0].length;
    const b = G.map((r) => r.slice());
    const captured = new Set();
    let phase = 1;
    const F = [];
    const push = (o) => {
      const view = [], marks = {};
      for (let r = 0; r < R; r++) {
        view.push([]);
        for (let c = 0; c < C; c++) {
          const ch = b[r][c], k = r + ',' + c;
          view[r].push(ch === 'S' ? 'O' : ch);
          if (ch === 'S') marks[k] = 'done';
          else if (ch === 'O') marks[k] = phase === 1 ? 'cmp' : 'done';
          else if (captured.has(k)) marks[k] = 'no';
        }
      }
      (o.row != null ? idxLabels(C).map((c) => [o.row, c]) : o.cell ? [o.cell] : []).forEach((p) => { if (!marks[p.join(',')] || o.cell) marks[p.join(',')] = (marks[p.join(',')] && o.row != null ? marks[p.join(',')] : 'active'); });
      if (o.cell) marks[o.cell.join(',')] = 'active';
      F.push({ grid: view, marks, rowLabels: idxLabels(R), colLabels: idxLabels(C), line: o.line, msg: o.msg, wait: o.wait, vars: { phase: phase === 1 ? '1: find safe O' : '2: flip', captured: captured.size } });
    };
    push({ line: SL('int R = b.size()'), msg: 'An <b>O</b> region is captured unless it touches the border. Step 1: from every border O, mark everything connected to it as <b>safe</b>.' });
    function keep(r, c, startLine, from) {
      if (r < 0 || c < 0 || r >= R || c >= C) return;
      if (b[r][c] !== 'O') return;
      b[r][c] = 'S';
      push({ line: from ? SL("b[r][c] = 'S'") : startLine, cell: [r, c], wait: 0.8, msg: from ? `(${r},${c}) touches safe cell (${from.join(',')}), so it is safe too (green).` : `Border cell (${r},${c}) is an O. It can never be surrounded: mark it <b>safe</b> and spread.` });
      DIRS.forEach(([dr, dc]) => keep(r + dr, c + dc, null, [r, c]));
    }
    for (let r = 0; r < R; r++) { keep(r, 0, SL('keep(b, r, 0)')); keep(r, C - 1, SL('keep(b, r, 0)')); }
    for (let c = 0; c < C; c++) { keep(0, c, SL('keep(b, 0, c)')); keep(R - 1, c, SL('keep(b, 0, c)')); }
    let blue = 0;
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) if (b[r][c] === 'O') blue++;
    push({ line: SL('keep(b, 0, c)'), wait: 1.3, msg: blue ? `Border search done. The ${blue} blue O${blue === 1 ? ' is' : "'s are"} not connected to the border: they are trapped.` : 'Border search done. Every O is connected to the border, so nothing is trapped.' });
    phase = 2;
    for (let r = 0; r < R; r++) {
      const caps = [];
      for (let c = 0; c < C; c++) {
        if (b[r][c] === 'O') { b[r][c] = 'X'; captured.add(r + ',' + c); caps.push(c); }
        else if (b[r][c] === 'S') b[r][c] = 'O';
      }
      push({ line: caps.length ? SL("b[r][c] = 'X'") : SL("b[r][c] = 'O'"), row: r, wait: 0.8, msg: caps.length ? `Row ${r}: trapped O at column${caps.length === 1 ? '' : 's'} ${caps.join(', ')} become <b>X</b> (red). Safe cells go back to O.` : `Row ${r}: nothing trapped here. Safe cells go back to O.` });
    }
    push({ line: SL("b[r][c] = 'O'"), wait: 2, msg: `Done. <b>${captured.size}</b> cell${captured.size === 1 ? ' was' : 's were'} captured; every O left is connected to the border.` });
    F.result = b.map((r) => r.join('')).join(' ');
    return F;
  }

  DSA.problem({
    slug: 'surrounded-regions', cat: 'graphs', n: 7,
    title: 'Surrounded Regions', diff: 'Medium', pattern: 'DFS from the border, then flip', chapter: 'graphs',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>A board has <b>X</b> and <b>O</b> cells. A group of touching O's (up/down/left/right) is <b>captured</b> if it is completely surrounded by X's, which means no cell of the group is on the edge of the board.</p>
<p>Turn every captured O into X, in place. Groups touching the edge stay.</p>`,
        visual(stage) {
          const G = parseCharGrid('XXXX XOOX XXOX XOXX', 'XO');
          DSA.scene(stage, {
            build: () => [
              { grid: G, marks: { '1,1': 'cmp', '1,2': 'cmp', '2,2': 'cmp', '3,1': 'swap' }, msg: 'Blue group: fully enclosed by X. Pink O at the bottom: on the edge.' },
              { grid: [['X', 'X', 'X', 'X'], ['X', 'X', 'X', 'X'], ['X', 'X', 'X', 'X'], ['X', 'O', 'X', 'X']], marks: { '1,1': 'no', '1,2': 'no', '2,2': 'no', '3,1': 'done' }, msg: 'The enclosed group is <b>captured</b> (now X). The edge O survives.' },
            ],
            view: (b) => V.gridView(b),
          });
        },
      },
      {
        title: 'The slow way: test each group for an escape', tag: 'Idea',
        text: `<p>For every O, search its group and check whether any cell reaches the edge. Without sharing results, cells of the same group repeat the same search.</p>
<p>Worst case: <b>O((R × C)²)</b>.</p>`,
        visual(stage) {
          const G = parseCharGrid('XXXX XOOX XOOX XXXX', 'XO');
          const grp = { '1,1': 'cmp', '1,2': 'cmp', '2,1': 'cmp', '2,2': 'cmp' };
          DSA.scene(stage, {
            speed: 900,
            build: () => [[1, 1], [1, 2], [2, 1], [2, 2]].map(([r, c], i) => ({ grid: G, marks: Object.assign({}, grp, { [r + ',' + c]: 'active' }), vars: { searches: i + 1 }, msg: `Search from (${r},${c}): the group has no edge cell. Same group, searched again.` })),
            view: (b) => V.gridView(b),
          });
        },
      },
      {
        title: 'The key idea: rescue from the edge', tag: 'Analogy',
        text: `<p>Think of a flood rescue that starts at the <b>shore</b>. Rescuers walk inland from every O on the edge and tag every O they can reach as <b>safe</b>.</p>
<p>Anyone not tagged is trapped. Then one pass flips trapped O → X and safe → O. Every cell is handled a constant number of times: <b>O(R × C)</b>.</p>`,
        visual(stage) {
          DSA.scene(stage, { speed: 800, build: () => srFrames(parseCharGrid('XXXX XOOX XXOX XOXX', 'XO')), view: (b) => V.gridView(b) });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<ol><li>Call <code>keep</code> on every border cell. It turns a connected O region into <code>'S'</code> (safe).</li><li>Scan the board: <code>'O'</code> → <code>'X'</code> (trapped), <code>'S'</code> → <code>'O'</code>.</li></ol>
<p>Type your own board: rows separated by spaces.</p>`,
        visual(stage) {
          V.player(stage, {
            code: SR_CODE, codeTitle: 'surrounded_regions.cpp', speed: 850,
            inputs: [{ name: 'g', label: 'board rows', value: 'XXXXX XOOXX XXOXO XOXXX XXOXX' }],
            hint: 'Use X and O only. Up to 6 × 6.',
            parse: (v) => ({ G: parseCharGrid(String(v.g).toUpperCase(), 'XO', 'XXX XOX XXX') }),
            build: (d) => srFrames(d.G),
            view: (b) => V.gridView(b),
            legend: [['cmp', 'O not yet proven safe'], ['done', 'safe O'], ['active', 'current cell'], ['no', 'captured']],
            random: () => ({ g: gridStr(randCharGrid(5, 5, () => (Math.random() < 0.45 ? 'O' : 'X'))) }),
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'Time and extra space?', options: ['O(R × C) time, O(R × C) space worst case (recursion)', 'O((R × C)²) time', 'O(R + C) time', 'O(1) time'], answer: 0, why: 'Each cell is marked at most once and scanned once more. The recursion can be as deep as a big safe region.' },
          { q: 'Why start from the border instead of from inside?', options: ['It is faster to type', 'A region is safe exactly when it touches the border, so searching from the border finds all safe cells in one go', 'Inside cells are always X', 'The border is sorted'], answer: 1, why: 'Every cell reached from a border O is safe. Whatever is left must be enclosed.' },
          { q: 'Why use a temporary mark like S?', options: ['To remember safe cells while we still need to tell them apart from trapped O cells', 'C++ needs it', 'It saves memory', 'To count islands'], answer: 0, why: 'After the border search, O means trapped and S means safe. The final pass converts both.' },
        ],
      },
    ],
  });

  /* ===================== shared: course graphs ===================== */
  function courseData(n, E) {
    const pos = circlePos(n);
    return { nodes: pos.map(([x, y], i) => ({ id: i, x, y })), edges: E.map(([a, b]) => ({ a, b })), directed: true, width: 600, height: 340 };
  }
  function parseCourses(v) {
    const n = V.parseInt1(v.n, 'the number of courses', 2, 8);
    const E = parseEdges(v.e, 0, n - 1, { directed: true, arrow: true, allowEmpty: true, max: 12 });
    return { n, E, D: courseData(n, E) };
  }
  function randomCourses(cycleChance) {
    const n = 5 + Math.floor(Math.random() * 2);
    const perm = shuffle(idxLabels(n));
    const E = [], seen = new Set();
    for (let t = 0; t < n + 1; t++) {
      let i = Math.floor(Math.random() * n), j = Math.floor(Math.random() * n);
      if (i === j) continue;
      if (i > j) [i, j] = [j, i];
      const a = perm[i], b = perm[j];
      if (seen.has(a + '>' + b)) continue;
      seen.add(a + '>' + b); E.push([a, b]);
    }
    if (Math.random() < cycleChance && E.length) { const [a, b] = E[Math.floor(Math.random() * E.length)]; if (!seen.has(b + '>' + a)) E.push([b, a]); }
    return { n: String(n), e: edgesStr(E, '>') };
  }

  /* ===================== 8. Course Schedule ===================== */
  const CS_CODE = `
// state: 0 = not visited, 1 = on the current path, 2 = fully checked
bool hasCycle(int u, vector<vector<int>>& adj, vector<int>& state) {
    state[u] = 1;
    for (int v : adj[u]) {
        if (state[v] == 1) return true;   // back on our own path: a loop!
        if (state[v] == 0 && hasCycle(v, adj, state)) return true;
    }
    state[u] = 2;                         // everything after u is fine
    return false;
}

bool canFinish(int n, vector<vector<int>>& prereq) {
    vector<vector<int>> adj(n);
    for (auto& p : prereq) adj[p[1]].push_back(p[0]);   // p[1] comes before p[0]
    vector<int> state(n, 0);
    for (int u = 0; u < n; u++)
        if (state[u] == 0 && hasCycle(u, adj, state)) return false;
    return true;
}`;
  const CSL = lineOf(CS_CODE);
  function csFrames(n, E) {
    const adj = Array.from({ length: n }, () => []);
    E.forEach(([a, b]) => adj[a].push(b));
    const state = Array(n).fill(0);
    const stack = [];
    const F = [];
    let cyc = null;
    const push = (o) => {
      const marks = {}, emarks = {};
      for (let i = 0; i < n; i++) marks[i] = state[i] === 2 ? 'done' : state[i] === 1 ? 'cmp' : '';
      if (stack.length) marks[stack[stack.length - 1]] = 'active';
      for (let i = 1; i < stack.length; i++) emarks[stack[i - 1] + '-' + stack[i]] = 'cmp';
      if (cyc) { cyc.nodes.forEach((x) => (marks[x] = 'no')); cyc.edges.forEach((k) => (emarks[k] = 'no')); }
      Object.assign(emarks, o.em || {});
      F.push({
        line: o.line, msg: o.msg, wait: o.wait, marks, emarks,
        badges: Object.fromEntries(state.map((s2, i) => [i, 'state ' + s2])),
        panel: stack.slice().reverse().map((u, i) => ({ id: 'h' + (stack.length - 1 - i) + '_' + u, main: `hasCycle(${u})`, cls: i === 0 ? 'active' : 'cmp' })),
        vars: { u: stack.length ? stack[stack.length - 1] : '—', 'path': stack.join(' → ') || '—' },
      });
    };
    push({ line: CSL('adj[p[1]].push_back'), msg: `Each arrow a → b means "take a before b". If the arrows ever form a <b>loop</b>, the courses in it can never be finished.` });
    function dfs(u) {
      state[u] = 1; stack.push(u);
      push({ line: CSL('state[u] = 1'), wait: 0.9, msg: `Visit course <b>${u}</b>. state = 1: it is on the current path.` });
      for (const v of adj[u]) {
        if (state[v] === 1) {
          const at = stack.indexOf(v);
          const loop = stack.slice(at);
          cyc = { nodes: loop, edges: loop.map((x, i) => x + '-' + (i + 1 < loop.length ? loop[i + 1] : v)) };
          push({ line: CSL('if (state[v] == 1)'), wait: 2, msg: `Arrow ${u} → ${v}, and ${v} is <b>on our path</b>! Loop: ${loop.join(' → ')} → ${v}. Return <b>true</b> (a cycle).` });
          return true;
        }
        if (state[v] === 2) { push({ line: CSL('if (state[v] == 0 &&'), em: { [u + '-' + v]: 'done' }, wait: 0.7, msg: `Arrow ${u} → ${v}: ${v} was fully checked before (state 2). Skip it.` }); continue; }
        push({ line: CSL('if (state[v] == 0 &&'), em: { [u + '-' + v]: 'active' }, wait: 0.7, msg: `Arrow ${u} → ${v}: ${v} is new. Go deeper.` });
        if (dfs(v)) return true;
      }
      state[u] = 2; stack.pop();
      push({ line: CSL('state[u] = 2'), wait: 0.8, msg: `Everything reachable from ${u} is loop-free. state = 2 (green). Return false.` });
      return false;
    }
    for (let u = 0; u < n; u++) {
      if (state[u] !== 0) continue;
      push({ line: CSL('if (state[u] == 0 && hasCycle'), msg: `Course ${u} has not been visited. Start a search from it.` });
      if (dfs(u)) {
        push({ line: CSL('return false'), wait: 2.2, msg: `A loop means those courses wait on each other forever. Answer: <b>false</b>.` });
        F.result = false;
        return F;
      }
    }
    push({ line: CSL('return true'), wait: 2.2, msg: 'Every course was checked and no loop was found. Answer: <b>true</b>, all courses can be finished.' });
    F.result = true;
    return F;
  }

  DSA.problem({
    slug: 'course-schedule', cat: 'graphs', n: 8,
    title: 'Course Schedule', diff: 'Medium', pattern: 'Cycle detection with DFS (3 states)', chapter: 'graphs',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>There are <b>n</b> courses, numbered 0 to n-1. Some pairs say "you must take course b before course a".</p>
<p>Can you finish <b>all</b> the courses? Answer true or false.</p>
<p>Example: 0 before 1, and 1 before 2 → <b>true</b>. But 0 before 1 <i>and</i> 1 before 0 → <b>false</b>: each waits for the other.</p>`,
        visual(stage) {
          const D = courseData(3, [[0, 1], [1, 2], [2, 0]]);
          DSA.scene(stage, {
            build: () => [
              { emarks: { '2-0': 'hide' }, marks: { 0: 'done', 1: 'done', 2: 'done' }, msg: '0 → 1 → 2: take 0, then 1, then 2. Possible: <b>true</b>.' },
              { marks: { 0: 'no', 1: 'no', 2: 'no' }, emarks: { '0-1': 'no', '1-2': 'no', '2-0': 'no' }, msg: 'Add 2 → 0: now 0 needs 2, 2 needs 1, 1 needs 0. A <b>loop</b>: <b>false</b>.' },
            ],
            view: (b) => netView(b, D),
          });
        },
      },
      {
        title: 'The slow way: try every order', tag: 'Idea',
        text: `<p>You could try every possible order of the courses and check if one obeys all the rules.</p>
<p>There are n! orders. With 10 courses that is 3,628,800 orders: <b>O(n! × E)</b>. Hopeless.</p>`,
        visual(stage) {
          const D = courseData(3, [[0, 1], [1, 2]]);
          const orders = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
          DSA.scene(stage, {
            speed: 800,
            build: () => orders.map((o, i) => ({ labels: Object.fromEntries(o.map((c, k) => [c, '#' + (k + 1)])), marks: i === 0 ? { 0: 'done', 1: 'done', 2: 'done' } : { 0: 'no', 1: 'no', 2: 'no' }, vars: { 'order tried': o.join(', '), tries: i + 1 }, msg: i === 0 ? 'Order 0,1,2 works…' : `Order ${o.join(',')} breaks a rule. Still trying all ${orders.length} orders.` })),
            view: (b) => netView(b, D),
          });
        },
      },
      {
        title: 'The key idea: look for a loop', tag: 'Analogy',
        text: `<p>Draw an arrow b → a for "b before a". All courses can be done exactly when the arrows have <b>no loop</b> (no cycle).</p>
<p>Walk the arrows with DFS like leaving breadcrumbs. Each course has a state: 0 = not visited, <b>1 = breadcrumb on my current path</b>, 2 = finished and safe. Bumping into a breadcrumb (state 1) means you walked in a circle. Each course and arrow is handled once: <b>O(V + E)</b>.</p>`,
        visual(stage) {
          const E = [[0, 1], [1, 2], [2, 3], [3, 1]];
          const D = courseData(4, E);
          DSA.scene(stage, { speed: 1000, build: () => csFrames(4, E), view: (b) => withPanel(b, (x) => netView(x, D), 'Call stack (top ↑)', '') });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<ol><li>Build the arrow list.</li><li>For each unvisited course, run <code>hasCycle</code>: mark it 1, explore its arrows, then mark it 2.</li><li>An arrow into a state-1 course = a loop → false.</li></ol>
<p>Write rules as <code>a&gt;b</code>, meaning "take a before b".</p>`,
        visual(stage) {
          V.player(stage, {
            code: CS_CODE, codeTitle: 'course_schedule.cpp', speed: 1000,
            inputs: [{ name: 'n', label: 'courses', value: '6', small: true }, { name: 'e', label: 'rules', value: '0>1, 0>2, 1>3, 2>3, 3>4, 4>2, 4>5' }],
            hint: 'Badges show each course\'s state. Try removing 4>2 to break the loop.',
            parse: parseCourses,
            build: (d) => csFrames(d.n, d.E),
            view: (b, d) => withPanel(b, (x) => netView(x, d.D), 'Call stack (top ↑)', 'newest call on top'),
            legend: [['active', 'current course'], ['cmp', 'on the current path (state 1)'], ['done', 'checked, safe (state 2)'], ['no', 'loop']],
            random: () => randomCourses(0.5),
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'Time and extra space for V courses and E rules?', options: ['O(V + E) time, O(V + E) space', 'O(V × E) time', 'O(V!) time', 'O(E log V) time'], answer: 0, why: 'Each course is finished once and each arrow followed once. The arrow list takes O(V + E).' },
          { q: 'Why are two "visited" states (1 and 2) needed instead of one?', options: ['To save memory', 'Reaching a state-2 course is fine (it was safe), but reaching a state-1 course means a loop', 'C++ has no bool', 'To print the order'], answer: 1, why: 'With a single visited flag, an arrow into an already-finished course would look like a loop by mistake.' },
          { q: 'Rules 0>1, 1>2, 0>2. Can all courses be finished?', options: ['Yes', 'No', 'Only 2 of them', 'Depends on n'], answer: 0, why: 'There is no loop: take 0, then 1, then 2.' },
        ],
      },
    ],
  });

  /* ===================== 9. Course Schedule II ===================== */
  const CS2_CODE = `
vector<int> findOrder(int n, vector<vector<int>>& prereq) {
    vector<vector<int>> adj(n);
    vector<int> need(n, 0);              // prerequisites still missing
    for (auto& p : prereq) {
        adj[p[1]].push_back(p[0]);       // p[1] unlocks p[0]
        need[p[0]]++;
    }
    queue<int> q;
    for (int u = 0; u < n; u++)
        if (need[u] == 0) q.push(u);     // can be taken right away
    vector<int> order;
    while (!q.empty()) {
        int u = q.front(); q.pop();
        order.push_back(u);              // take course u
        for (int v : adj[u])
            if (--need[v] == 0) q.push(v);   // v just became ready
    }
    if ((int)order.size() < n) return {};    // the rest are stuck in a loop
    return order;
}`;
  const C2L = lineOf(CS2_CODE);
  function cs2Frames(n, E) {
    const adj = Array.from({ length: n }, () => []);
    const need = Array(n).fill(0);
    const q = [], order = [];
    const F = [];
    let cur = null, built = 0;
    const push = (o) => {
      const marks = {}, emarks = {};
      for (let i = 0; i < n; i++) marks[i] = order.includes(i) ? 'done' : q.includes(i) ? 'cmp' : '';
      if (cur != null) marks[cur] = 'active';
      E.forEach(([a, b], i) => { if (i >= built) emarks[a + '-' + b] = 'dim'; else if (order.includes(a)) emarks[a + '-' + b] = 'dim'; });
      Object.assign(marks, o.mk || {});
      Object.assign(emarks, o.em || {});
      F.push({
        line: o.line, msg: o.msg, wait: o.wait, marks, emarks,
        badges: Object.fromEntries(need.map((x, i) => [i, 'need ' + x])),
        labels: Object.fromEntries(order.map((c, k) => [c, '#' + (k + 1)])),
        panel: q.map((u) => ({ id: 'q' + u, main: 'course ' + u, cls: o.newQ === u ? 'active' : '' })),
        vars: { u: cur == null ? '—' : cur, order: '[' + order.join(', ') + ']' },
      });
    };
    push({ line: C2L('vector<int> need'), msg: 'Arrow a → b means "a before b". Badge <b>need</b> = how many courses must come before this one.' });
    E.forEach(([a, b], i) => { adj[a].push(b); need[b]++; built = i + 1; });
    push({ line: [C2L('adj[p[1]].push_back'), C2L('need[p[0]]++')], msg: 'Count the incoming arrows of every course. A course with need 0 has nothing blocking it.' });
    for (let u = 0; u < n; u++) if (need[u] === 0) q.push(u);
    push({ line: C2L('if (need[u] == 0) q.push'), msg: q.length ? `Courses with need 0: <b>${q.join(', ')}</b>. Put them in the queue.` : 'No course has need 0. Every course waits on another, so nothing can start.' });
    while (q.length) {
      cur = q.shift();
      order.push(cur);
      push({ line: [C2L('int u = q.front()'), C2L('order.push_back')], msg: `Take course <b>${cur}</b> (it is ready). Add it to the order.` });
      for (const v of adj[cur]) {
        need[v]--;
        const ready = need[v] === 0;
        if (ready) q.push(v);
        push({ line: C2L('if (--need[v] == 0)'), em: { [cur + '-' + v]: 'active' }, newQ: ready ? v : null, wait: 0.85, msg: `Finishing ${cur} helps course ${v}: need drops to <b>${need[v]}</b>.${ready ? ` ${v} is ready now, so it joins the queue.` : ''}` });
      }
    }
    cur = null;
    if (order.length < n) {
      const mk = {};
      for (let i = 0; i < n; i++) if (!order.includes(i)) mk[i] = 'no';
      push({ line: C2L('if ((int)order.size() < n)'), mk, wait: 2.2, msg: `The queue is empty but only ${order.length} of ${n} courses were taken. The red ones wait on each other in a loop. Return <b>[ ]</b>.` });
      F.result = [];
    } else {
      push({ line: C2L('return order'), wait: 2.2, msg: `All ${n} courses taken. A valid order: <b>[${order.join(', ')}]</b>.` });
      F.result = order.slice();
    }
    return F;
  }

  DSA.problem({
    slug: 'course-schedule-ii', cat: 'graphs', n: 9,
    title: 'Course Schedule II', diff: 'Medium', pattern: 'Topological sort (Kahn\'s BFS)', chapter: 'graphs',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>Same courses and "b before a" rules as before, but now <b>return an order</b> to take all the courses. Any valid order is fine.</p>
<p>If it is impossible (there is a loop), return an <b>empty list</b>.</p>
<p>Example: 4 courses, rules 0→1, 0→2, 1→3, 2→3 → <b>[0, 1, 2, 3]</b> (or [0, 2, 1, 3]).</p>`,
        visual(stage) {
          const E = [[0, 1], [0, 2], [1, 3], [2, 3]];
          const D = courseData(4, E);
          DSA.scene(stage, {
            build: () => [
              { msg: 'Arrows show which course must come first.' },
              { marks: { 0: 'done', 1: 'done', 2: 'done', 3: 'done' }, labels: { 0: '#1', 1: '#2', 2: '#3', 3: '#4' }, msg: 'One valid order: <b>0, 1, 2, 3</b>. Every arrow points forward in the order.' },
            ],
            view: (b) => netView(b, D),
          });
        },
      },
      {
        title: 'The slow way: search again and again', tag: 'Idea',
        text: `<p>Repeat: scan <b>all</b> courses for one whose prerequisites are all taken, take it, and start the scan over.</p>
<p>Each scan checks every course and its rules, and you scan once per course: <b>O(V × (V + E))</b>.</p>`,
        visual(stage) {
          const E = [[0, 1], [0, 2], [1, 3], [2, 3]];
          const D = courseData(4, E);
          DSA.scene(stage, {
            speed: 650,
            build: () => {
              const F = [], taken = [];
              const ok = (c) => E.every(([a, b]) => b !== c || taken.includes(a));
              let scans = 0;
              while (taken.length < 4) {
                for (let c = 0; c < 4; c++) {
                  if (taken.includes(c)) continue;
                  scans++;
                  const m = Object.fromEntries(taken.map((x) => [x, 'done'])); m[c] = ok(c) ? 'active' : 'no';
                  F.push({ marks: m, vars: { 'checks': scans, order: taken.join(', ') }, msg: ok(c) ? `Course ${c} is ready: take it, then rescan from the start.` : `Course ${c} still waits on something.` });
                  if (ok(c)) { taken.push(c); break; }
                }
              }
              F.push({ marks: { 0: 'done', 1: 'done', 2: 'done', 3: 'done' }, vars: { checks: scans, order: taken.join(', ') }, msg: `Done, but we re-checked courses ${scans} times.` });
              return F;
            },
            view: (b) => netView(b, D),
          });
        },
      },
      {
        title: 'The key idea: count what blocks each course', tag: 'Analogy',
        text: `<p>Picture each course with a counter of <b>locks</b>: one lock per prerequisite. A course with 0 locks can be taken now.</p>
<p>Keep a queue of ready courses. Taking a course removes one lock from every course it unlocks; any that reach 0 join the queue. This is <b>Kahn's topological sort</b>: <b>O(V + E)</b>.</p>
<div class="tip">If the queue empties before every course is taken, the leftover courses are locked in a loop.</div>`,
        visual(stage) {
          const E = [[0, 1], [0, 2], [1, 3], [2, 3]];
          const D = courseData(4, E);
          DSA.scene(stage, { speed: 1000, build: () => cs2Frames(4, E), view: (b) => withPanel(b, (x) => netView(x, D), 'Ready queue', '') });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<ol><li>Build the arrows and count <code>need</code> (incoming arrows) for each course.</li><li>Queue every course with need 0.</li><li>Pop a course, add it to <code>order</code>, and lower <code>need</code> of each course it unlocks. Push those that hit 0.</li><li>If <code>order</code> has fewer than n courses, return empty.</li></ol>`,
        visual(stage) {
          V.player(stage, {
            code: CS2_CODE, codeTitle: 'course_schedule_ii.cpp', speed: 1000,
            inputs: [{ name: 'n', label: 'courses', value: '6', small: true }, { name: 'e', label: 'rules', value: '5>0, 5>2, 0>3, 2>3, 3>1, 4>1' }],
            hint: '<code>a&gt;b</code> means "take a before b". Labels #1, #2… show the order found.',
            parse: parseCourses,
            build: (d) => cs2Frames(d.n, d.E),
            view: (b, d) => withPanel(b, (x) => netView(x, d.D), 'Ready queue (front ↑)', 'need = 0'),
            legend: [['cmp', 'ready (in the queue)'], ['active', 'taking it now'], ['done', 'taken'], ['no', 'stuck in a loop']],
            random: () => randomCourses(0.3),
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'Time and extra space?', options: ['O(V + E) time, O(V + E) space', 'O(V²) time', 'O(V × E) time', 'O(E log E) time'], answer: 0, why: 'Each course enters the queue once and each arrow lowers one counter once.' },
          { q: 'What does need[v] count?', options: ['Courses that v unlocks', 'Prerequisites of v not taken yet', 'The position of v in the order', 'The number of loops'], answer: 1, why: 'It starts as the number of incoming arrows and drops each time one of those courses is taken.' },
          { q: 'How do we detect a loop here?', options: ['A course is pushed twice', 'The queue empties while some courses were never taken', 'need goes negative', 'order is sorted'], answer: 1, why: 'Courses in a loop always keep at least one lock, so they never reach the queue.' },
        ],
      },
    ],
  });

  /* ===================== shared: undirected graphs typed as edge lists ===================== */
  function ugData(ids, E) {
    const pos = circlePos(ids.length);
    return { nodes: ids.map((id, i) => ({ id, x: pos[i][0], y: pos[i][1] })), edges: E.map(([a, b]) => ({ a, b })), width: 600, height: 340 };
  }
  function connectedFrom(ids, E) {
    const adj = {}; ids.forEach((i) => (adj[i] = []));
    E.forEach(([a, b]) => { adj[a].push(b); adj[b].push(a); });
    const seen = new Set([ids[0]]), st = [ids[0]];
    while (st.length) { const u = st.pop(); adj[u].forEach((v) => { if (!seen.has(v)) { seen.add(v); st.push(v); } }); }
    return seen.size === ids.length;
  }

  /* ===================== 10. Graph Valid Tree ===================== */
  const VT_CODE = `
bool dfs(int u, int parent, vector<vector<int>>& adj, vector<bool>& seen) {
    seen[u] = true;
    for (int v : adj[u]) {
        if (v == parent) continue;      // the edge we just came along
        if (seen[v]) return false;      // reached a second way: a loop
        if (!dfs(v, u, adj, seen)) return false;
    }
    return true;                        // no loop below u
}

bool validTree(int n, vector<vector<int>>& edges) {
    if ((int)edges.size() != n - 1) return false;   // a tree has n-1 edges
    vector<vector<int>> adj(n);
    for (auto& e : edges) {
        adj[e[0]].push_back(e[1]);
        adj[e[1]].push_back(e[0]);
    }
    vector<bool> seen(n, false);
    if (!dfs(0, -1, adj, seen)) return false;
    for (bool s : seen)
        if (!s) return false;           // someone was never reached
    return true;                        // connected, no loop: a tree
}`;
  const VTL = lineOf(VT_CODE);
  function vtFrames(n, E) {
    const adj = Array.from({ length: n }, () => []);
    E.forEach(([a, b]) => { adj[a].push(b); adj[b].push(a); });
    const seen = Array(n).fill(false), stack = [], parents = [], tree = {};
    const F = [];
    let loop = null;
    const pushF = (o) => {
      const marks = {}, emarks = Object.assign({}, tree);
      for (let i = 0; i < n; i++) marks[i] = seen[i] ? (stack.includes(i) ? 'cmp' : 'done') : '';
      if (stack.length) marks[stack[stack.length - 1]] = 'active';
      if (loop) emarks[loop] = 'no';
      Object.assign(marks, o.mk || {});
      Object.assign(emarks, o.em || {});
      F.push({
        line: o.line, msg: o.msg, wait: o.wait, marks, emarks,
        panel: stack.slice().reverse().map((u, i) => ({ id: 'd' + (stack.length - 1 - i) + '_' + u, main: `dfs(${u}, ${parents[stack.length - 1 - i]})`, cls: i === 0 ? 'active' : '' })),
        vars: { n, edges: E.length, u: stack.length ? stack[stack.length - 1] : '—' },
      });
    };
    pushF({ line: VTL('bool validTree'), msg: `A <b>tree</b> is connected and has no loops. We have ${n} nodes and ${E.length} edges.` });
    if (E.length !== n - 1) {
      pushF({ line: VTL('if ((int)edges.size() != n - 1)'), mk: Object.fromEntries(idxLabels(n).map((i) => [i, 'no'])), wait: 2.2, msg: E.length > n - 1 ? `A tree with ${n} nodes has exactly ${n - 1} edges. ${E.length} is too many, so there must be a loop. Return <b>false</b>.` : `A tree with ${n} nodes needs exactly ${n - 1} edges. With only ${E.length}, some node is cut off. Return <b>false</b>.` });
      F.result = false;
      return F;
    }
    pushF({ line: VTL('if ((int)edges.size() != n - 1)'), msg: `${E.length} edges = n − 1. Good start. Now check that one search from node 0 reaches everyone without finding a loop.` });
    function dfs(u, p) {
      seen[u] = true; stack.push(u); parents.push(p);
      pushF({ line: VTL('seen[u] = true'), wait: 0.85, msg: p < 0 ? 'Start the search at node <b>0</b> (no parent).' : `Visit <b>${u}</b> (came from ${p}).` });
      for (const v of adj[u]) {
        if (v === p) { pushF({ line: VTL('if (v == parent) continue'), em: { [u + '-' + v]: 'cmp' }, wait: 0.6, msg: `${v} is the parent we came from. Skip that edge.` }); continue; }
        if (seen[v]) {
          loop = u + '-' + v;
          pushF({ line: VTL('if (seen[v]) return false'), mk: { [v]: 'no' }, wait: 2, msg: `${v} was already seen, and we did not come from it. A second path to ${v} means a <b>loop</b>. Return false.` });
          return false;
        }
        tree[u + '-' + v] = 'done';
        pushF({ line: VTL('if (!dfs(v, u, adj, seen))'), em: { [u + '-' + v]: 'active' }, wait: 0.7, msg: `Edge ${u}–${v}: ${v} is new. Go there.` });
        if (!dfs(v, u)) return false;
      }
      stack.pop(); parents.pop();
      pushF({ line: VTL('no loop below u'), wait: 0.6, msg: `All neighbors of ${u} done. Return true.` });
      return true;
    }
    if (!dfs(0, -1)) {
      pushF({ line: VTL('if (!dfs(0, -1, adj, seen)) return false'), wait: 2.2, msg: 'The search found a loop, so this is <b>not</b> a tree. Answer: <b>false</b>.' });
      F.result = false;
      return F;
    }
    const lost = idxLabels(n).filter((i) => !seen[i]);
    if (lost.length) {
      pushF({ line: VTL('if (!s) return false'), mk: Object.fromEntries(lost.map((i) => [i, 'no'])), wait: 2.2, msg: `Node${lost.length === 1 ? '' : 's'} ${lost.join(', ')} ${lost.length === 1 ? 'was' : 'were'} never reached. Not connected → <b>false</b>.` });
      F.result = false;
      return F;
    }
    pushF({ line: VTL('a tree'), wait: 2.2, msg: `Everyone was reached and no loop appeared. It is a tree: <b>true</b>.` });
    F.result = true;
    return F;
  }

  DSA.problem({
    slug: 'graph-valid-tree', cat: 'graphs', n: 10,
    title: 'Graph Valid Tree', diff: 'Medium', pattern: 'Edge count + DFS with parent', chapter: 'graphs',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>You get <b>n</b> nodes (0 to n-1) and a list of undirected edges. Do they form a <b>tree</b>?</p>
<p>A tree has two properties: it is <b>connected</b> (every node can reach every other) and it has <b>no loops</b>.</p>
<p>Example: n = 4, edges 0-1, 0-2, 2-3 → <b>true</b>. Add 1-3 → <b>false</b> (loop 0-1-3-2-0).</p>`,
        visual(stage) {
          const D = ugData([0, 1, 2, 3], [[0, 1], [0, 2], [2, 3], [1, 3]]);
          DSA.scene(stage, {
            build: () => [
              { emarks: { '1-3': 'hide', '0-1': 'done', '0-2': 'done', '2-3': 'done' }, marks: { 0: 'done', 1: 'done', 2: 'done', 3: 'done' }, msg: 'Connected, no loop: a tree → <b>true</b>.' },
              { emarks: { '1-3': 'no', '0-1': 'no', '0-2': 'no', '2-3': 'no' }, msg: 'Add edge 1-3 and a loop appears → <b>false</b>.' },
            ],
            view: (b) => netView(b, D),
          });
        },
      },
      {
        title: 'The slow way: check every pair', tag: 'Idea',
        text: `<p>To check "connected", you could test every pair of nodes for a path: n² pairs, each needing a search. That is <b>O(n² × (n + E))</b>, and you still have to look for loops.</p>`,
        visual(stage) {
          const D = ugData([0, 1, 2, 3], [[0, 1], [0, 2], [2, 3]]);
          const pairs = [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]];
          DSA.scene(stage, {
            speed: 750,
            build: () => pairs.map(([a, b], i) => ({ marks: { [a]: 'active', [b]: 'active' }, vars: { 'pairs checked': i + 1 }, msg: `Is there a path from ${a} to ${b}? Search… yes.` })),
            view: (b) => netView(b, D),
          });
        },
      },
      {
        title: 'The key idea: n − 1 edges and one search', tag: 'Analogy',
        text: `<p>Think of a family tree: every person except the oldest ancestor hangs from exactly one parent. So a tree with n nodes always has exactly <b>n − 1 edges</b>.</p>
<p>Check the count first. Then one DFS from node 0: if you meet an already-seen node that is not the one you came from, there is a <b>loop</b>. If someone is never reached, it is <b>not connected</b>. Total: <b>O(n + E)</b>.</p>`,
        visual(stage) {
          const E = [[0, 1], [0, 2], [1, 3], [3, 2]];
          const D = ugData([0, 1, 2, 3, 4], E);
          DSA.scene(stage, { speed: 1000, build: () => vtFrames(5, E), view: (b) => withPanel(b, (x) => netView(x, D), 'Call stack (top ↑)', '') });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<ol><li>If the number of edges is not n − 1, return false.</li><li>DFS from 0, passing the <b>parent</b> so we don't mistake the edge we came along for a loop.</li><li>Seen again (not the parent) → loop → false.</li><li>Anyone not seen → false. Otherwise true.</li></ol>`,
        visual(stage) {
          V.player(stage, {
            code: VT_CODE, codeTitle: 'graph_valid_tree.cpp', speed: 1000,
            inputs: [{ name: 'n', label: 'n', value: '6', small: true }, { name: 'e', label: 'edges', value: '0-1, 0-2, 1-3, 1-4, 2-5' }],
            hint: 'Edges like 0-1, separated by commas. Try adding 4-5 (makes a loop) or removing one.',
            parse: (v) => { const n = V.parseInt1(v.n, 'n', 2, 8); const E = parseEdges(v.e, 0, n - 1, { allowEmpty: true }); return { n, E, D: ugData(idxLabels(n), E) }; },
            build: (d) => vtFrames(d.n, d.E),
            view: (b, d) => withPanel(b, (x) => netView(x, d.D), 'Call stack (top ↑)', 'dfs(node, parent)'),
            legend: [['active', 'current node'], ['cmp', 'on the call stack'], ['done', 'visited'], ['no', 'problem found']],
            random: () => {
              const n = 5 + Math.floor(Math.random() * 3);
              const E = randomTree(n, 0);
              const x = Math.random();
              if (x < 0.35) { for (let t = 0; t < 20; t++) { const a = Math.floor(Math.random() * n), b = Math.floor(Math.random() * n); if (a !== b && !E.some(([p, q]) => (p === a && q === b) || (p === b && q === a))) { E.push([a, b]); E.shift(); break; } } }
              return { n: String(n), e: edgesStr(shuffle(E)) };
            },
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'Time and extra space?', options: ['O(n + E) time, O(n + E) space', 'O(n²) time, O(1) space', 'O(E log n) time', 'O(n × E) time'], answer: 0, why: 'One DFS over the adjacency list visits each node and edge a constant number of times.' },
          { q: 'Why do we pass the parent into dfs?', options: ['To print the path', 'In an undirected graph, the edge back to the parent always leads to a seen node; that is not a loop', 'To make it faster', 'It is required by C++'], answer: 1, why: 'Edge u–v is stored both ways. Without skipping the parent, every edge would look like a loop.' },
          { q: 'n = 4 with exactly 3 edges and no loop. Is it a tree?', options: ['Yes, always', 'No, never', 'Only if it is a straight line', 'Only if node 0 has 3 edges'], answer: 0, why: 'With n − 1 edges, "no loop" and "connected" go together: having one guarantees the other.' },
        ],
      },
    ],
  });

  /* ===================== shared: union-find simulation ===================== */
  const FIND_CODE = `
vector<int> parent;

int find(int x) {                        // the leader of x's group
    while (parent[x] != x) {
        parent[x] = parent[parent[x]];   // shortcut: skip a level
        x = parent[x];
    }
    return x;
}
`;
  function ufFrames(ids, E, L, mode) {
    const parent = {}; ids.forEach((i) => (parent[i] = i));
    const status = {};          // edge index → 'done' (joined) | 'cmp' (same group) | 'no' (redundant)
    const colorOf = {}; let nextColor = 0;
    let groups = ids.length;
    const F = [];
    const rootOf = (x) => { while (parent[x] !== x) x = parent[x]; return x; };
    const push = (o) => {
      const byRoot = {};
      ids.forEach((i) => { const r = rootOf(i); (byRoot[r] = byRoot[r] || []).push(i); });
      const marks = {};
      Object.values(byRoot).forEach((g) => {
        if (g.length < 2) return;
        const key = Math.min(...g);
        if (colorOf[key] == null) colorOf[key] = PAL[nextColor++ % PAL.length];
        g.forEach((i) => (marks[i] = colorOf[key]));
      });
      Object.assign(marks, o.mk || {});
      const emarks = {};
      E.forEach(([a, b], i) => (emarks[a + '-' + b] = status[i] || 'dim'));
      Object.assign(emarks, o.em || {});
      F.push({
        line: o.line, msg: o.msg, wait: o.wait, marks, emarks,
        badges: Object.fromEntries(ids.map((i) => [i, parent[i] === i ? 'leader' : 'p=' + parent[i]])),
        vars: Object.assign(mode === 'count' ? { groups } : {}, o.vars || {}),
      });
    };
    function find(x) {
      const path = [x];
      while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x]; path.push(x); }
      return { root: x, path };
    }
    push({ line: L('parent[i] = i'), msg: 'Every node starts as the <b>leader</b> of its own group (parent = itself). Edges (faded) will be added one by one.' });
    for (let i = 0; i < E.length; i++) {
      const [x, y] = E[i];
      const fa = find(x), fb = find(y);
      const a = fa.root, b = fb.root;
      const show = (f) => (f.path.length > 1 ? f.path.join(' → ') : String(f.path[0]));
      push({ line: L('int a = find(e[0])'), em: { [x + '-' + y]: 'active' }, mk: { [x]: 'active', [y]: 'active' }, vars: { edge: `${x}-${y}`, ['find(' + x + ')']: a, ['find(' + y + ')']: b }, msg: `Edge ${x}–${y}. Follow parents up to each leader: ${show(fa)} and ${show(fb)}. Leaders: <b>${a}</b> and <b>${b}</b>.` });
      if (a === b) {
        if (mode === 'redundant') {
          status[i] = 'no';
          push({ line: L('if (a == b) return e'), mk: { [x]: 'no', [y]: 'no' }, vars: { edge: `${x}-${y}` }, wait: 2.4, msg: `Same leader! ${x} and ${y} were already connected, so this edge closes a <b>loop</b>. Answer: <b>[${x}, ${y}]</b>.` });
          F.result = [x, y];
          return F;
        }
        status[i] = 'cmp';
        push({ line: L('if (a != b)'), vars: { edge: `${x}-${y}` }, wait: 0.9, msg: `Same leader: ${x} and ${y} are already in one group. Nothing changes.` });
      } else {
        parent[a] = b; status[i] = 'done';
        if (mode === 'count') groups--;
        push({ line: mode === 'count' ? [L('parent[a] = b'), L('groups--')] : L('parent[a] = b'), vars: { edge: `${x}-${y}` }, msg: `Different leaders, so join the groups: parent[${a}] = ${b}.${mode === 'count' ? ` Groups: <b>${groups}</b>.` : ''}` });
      }
    }
    if (mode === 'count') {
      push({ line: L('return groups'), wait: 2.2, msg: `All edges done. There ${groups === 1 ? 'is' : 'are'} <b>${groups}</b> connected component${groups === 1 ? '' : 's'} (each color, plus each lone node).` });
      F.result = groups;
    } else {
      push({ line: L('return {}'), wait: 2, msg: 'No edge made a loop.' });
      F.result = [];
    }
    return F;
  }

  /* ===================== 11. Number of Connected Components ===================== */
  const CC_CODE = FIND_CODE + `
int countComponents(int n, vector<vector<int>>& edges) {
    parent.resize(n);
    for (int i = 0; i < n; i++) parent[i] = i;   // everyone alone
    int groups = n;
    for (auto& e : edges) {
        int a = find(e[0]), b = find(e[1]);
        if (a != b) {
            parent[a] = b;               // merge the two groups
            groups--;
        }
    }
    return groups;
}`;
  const CCL = lineOf(CC_CODE);

  DSA.problem({
    slug: 'connected-components', cat: 'graphs', n: 11,
    title: 'Number of Connected Components', diff: 'Medium', pattern: 'Union-find (disjoint sets)', chapter: 'graphs',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>You get <b>n</b> nodes (0 to n-1) and a list of undirected edges. Count the <b>connected components</b>: groups where everyone can reach everyone else. A node with no edges is a group by itself.</p>
<p>Example: n = 5, edges 0-1, 1-2, 3-4 → <b>2</b> groups.</p>`,
        visual(stage) {
          const D = ugData([0, 1, 2, 3, 4], [[0, 1], [1, 2], [3, 4]]);
          DSA.scene(stage, {
            build: () => [
              { msg: 'Five nodes and three edges.' },
              { marks: { 0: 'done', 1: 'done', 2: 'done', 3: 'purple', 4: 'purple' }, msg: 'Two groups: {0, 1, 2} and {3, 4} → answer <b>2</b>.' },
            ],
            view: (b) => netView(b, D),
          });
        },
      },
      {
        title: 'The slow way: compare everybody', tag: 'Idea',
        text: `<p>Without a plan, you might check for each pair of nodes whether a path joins them, then group them. That needs a search per pair: <b>O(n² × (n + E))</b>.</p>
<p>(A plain DFS from each unvisited node is already fast: O(n + E). Below we learn another fast tool, <b>union-find</b>, which also shines when edges arrive one at a time.)</p>`,
        visual(stage) {
          const D = ugData([0, 1, 2, 3, 4], [[0, 1], [1, 2], [3, 4]]);
          const pairs = [[0, 1], [0, 2], [0, 3], [0, 4], [1, 2], [1, 3]];
          DSA.scene(stage, {
            speed: 700,
            build: () => pairs.map(([a, b], i) => ({ marks: { [a]: 'active', [b]: 'active' }, vars: { 'pairs checked': i + 1 }, msg: `Path between ${a} and ${b}? ${(a < 3) === (b < 3) ? 'Yes.' : 'No.'} (one search each)` })),
            view: (b) => netView(b, D),
          });
        },
      },
      {
        title: 'The key idea: every group has a leader', tag: 'Analogy',
        text: `<p>Think of clubs. Each club has a <b>leader</b>; every member knows someone who leads up to the leader. Two people are in the same club exactly when they have the same leader.</p>
<p>Start with n clubs of one person each. For each edge, find both leaders (<code>find</code>). Different leaders? Merge the clubs and do <b>groups--</b>. With the shortcut trick, each find is almost O(1): about <b>O(n + E)</b> in total.</p>`,
        visual(stage) {
          const E = [[0, 1], [2, 3], [1, 3], [0, 2]];
          const D = ugData([0, 1, 2, 3, 4], E);
          DSA.scene(stage, { speed: 1200, build: () => ufFrames([0, 1, 2, 3, 4], E, CCL, 'count'), view: (b) => netView(b, D) });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<ol><li>parent[i] = i for everyone. groups = n.</li><li>For each edge, find the two leaders.</li><li>If they differ, point one leader at the other and do <code>groups--</code>.</li></ol>
<p>Badges show each node's parent. Colors show groups of 2 or more.</p>`,
        visual(stage) {
          V.player(stage, {
            code: CC_CODE, codeTitle: 'connected_components.cpp', speed: 1100,
            inputs: [{ name: 'n', label: 'n', value: '7', small: true }, { name: 'e', label: 'edges', value: '0-1, 2-3, 1-2, 4-5, 0-3' }],
            hint: 'Edges like 0-1, separated by commas.',
            parse: (v) => { const n = V.parseInt1(v.n, 'n', 1, 8); const E = parseEdges(v.e, 0, n - 1, { allowEmpty: true }); return { n, E, D: ugData(idxLabels(n), E) }; },
            build: (d) => ufFrames(idxLabels(d.n), d.E, CCL, 'count'),
            view: (b, d) => netView(b, d.D),
            legend: [['active', 'edge being added'], ['done', 'joined two groups'], ['cmp', 'already same group']],
            random: () => {
              const n = 6 + Math.floor(Math.random() * 3);
              const E = [], seen = new Set();
              const m = 3 + Math.floor(Math.random() * 4);
              for (let t = 0; t < 30 && E.length < m; t++) { const a = Math.floor(Math.random() * n), b = Math.floor(Math.random() * n); const k = Math.min(a, b) + '-' + Math.max(a, b); if (a !== b && !seen.has(k)) { seen.add(k); E.push([a, b]); } }
              return { n: String(n), e: edgesStr(E) };
            },
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'Time and extra space with union-find?', options: ['About O(n + E) time (each find is nearly O(1)), O(n) space', 'O(n²) time', 'O(E log E) time, O(E) space', 'O(n × E) time'], answer: 0, why: 'Path shortcuts keep the trees very flat, so each find is nearly constant. parent[] uses O(n).' },
          { q: 'When does an edge NOT reduce the group count?', options: ['When both ends already have the same leader', 'When it is the first edge', 'When one end is node 0', 'Never'], answer: 0, why: 'Same leader means they were already in one group, so nothing merges.' },
          { q: 'n = 4, no edges. Answer?', options: ['0', '1', '4', '3'], answer: 2, why: 'Every node is alone, so there are 4 groups.' },
        ],
      },
    ],
  });

  /* ===================== 12. Redundant Connection ===================== */
  const RC_CODE = FIND_CODE + `
vector<int> findRedundantConnection(vector<vector<int>>& edges) {
    int n = edges.size();                // n nodes, n edges: one too many
    parent.resize(n + 1);
    for (int i = 1; i <= n; i++) parent[i] = i;
    for (auto& e : edges) {
        int a = find(e[0]), b = find(e[1]);
        if (a == b) return e;            // already connected: this edge makes a loop
        parent[a] = b;                   // otherwise join the groups
    }
    return {};
}`;
  const RCL = lineOf(RC_CODE);

  DSA.problem({
    slug: 'redundant-connection', cat: 'graphs', n: 12,
    title: 'Redundant Connection', diff: 'Medium', pattern: 'Union-find: first edge inside one group', chapter: 'graphs',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>A tree with nodes 1 to n had <b>one extra edge</b> added, so now there are n edges and exactly one loop.</p>
<p>Return an edge you can remove to get a tree again. If several work, return the one that appears <b>last</b> in the list.</p>
<p>Example: edges 1-2, 1-3, 2-3 → remove <b>[2, 3]</b>.</p>`,
        visual(stage) {
          const D = ugData([1, 2, 3, 4], [[1, 2], [2, 3], [3, 4], [2, 4]]);
          DSA.scene(stage, {
            build: () => [
              { emarks: { '2-3': 'cmp', '3-4': 'cmp', '2-4': 'cmp' }, msg: 'Edges in order: 1-2, 2-3, 3-4, 2-4. The loop is 2-3-4.' },
              { emarks: { '2-4': 'no' }, marks: { 2: 'no', 4: 'no' }, msg: 'Of the loop edges, <b>2-4</b> comes last in the list, so return <b>[2, 4]</b>.' },
            ],
            view: (b) => netView(b, D),
          });
        },
      },
      {
        title: 'The slow way: remove each edge and test', tag: 'Idea',
        text: `<p>Try removing each edge, starting from the end of the list, and check with a DFS whether what remains is a tree.</p>
<p>n tries × O(n) per check = <b>O(n²)</b>.</p>`,
        visual(stage) {
          const E = [[1, 2], [2, 3], [3, 4], [1, 4], [4, 5]];
          const D = ugData([1, 2, 3, 4, 5], E);
          DSA.scene(stage, {
            speed: 1100,
            build: () => [[4, 5, false], [1, 4, true]].map(([a, b, ok], i) => ({ emarks: { [a + '-' + b]: 'hide' }, marks: ok ? { 1: 'done', 2: 'done', 3: 'done', 4: 'done', 5: 'done' } : { 5: 'no' }, vars: { tries: i + 1 }, msg: ok ? `Remove ${a}-${b}: a tree again! But each try needed a full search.` : `Remove ${a}-${b}: node 5 is cut off, and the loop is still there. Not a tree.` })),
            view: (b) => netView(b, D),
          });
        },
      },
      {
        title: 'The key idea: the edge that joins a group to itself', tag: 'Analogy',
        text: `<p>Add edges one by one, keeping track of groups with <b>union-find</b> (leaders, like clubs).</p>
<p>Normally an edge joins two different groups. The first edge whose two ends <b>already share a leader</b> connects people who were already connected: it closes the loop. Every other loop edge came earlier, so this one is also the <b>last</b> loop edge in the list. Total: about <b>O(n)</b>.</p>`,
        visual(stage) {
          const E = [[1, 2], [1, 3], [2, 3]];
          const D = ugData([1, 2, 3], E);
          DSA.scene(stage, { speed: 1300, build: () => ufFrames([1, 2, 3], E, RCL, 'redundant'), view: (b) => netView(b, D) });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<ol><li>parent[i] = i for nodes 1…n.</li><li>For each edge, find both leaders.</li><li>Same leader → return this edge. Otherwise join the groups.</li></ol>
<p>Badges show parents; colors show groups.</p>`,
        visual(stage) {
          V.player(stage, {
            code: RC_CODE, codeTitle: 'redundant_connection.cpp', speed: 1100,
            inputs: [{ name: 'e', label: 'edges', value: '1-2, 2-3, 3-4, 1-5, 4-6, 5-6' }],
            hint: 'Nodes 1…n with exactly n edges that connect everyone (a tree plus one extra edge). n ≤ 8.',
            parse: (v) => {
              const parts = String(v.e).split(/[,;]+/).filter((p) => p.trim());
              const n = parts.length;
              if (n < 3) throw new Error('Please type at least 3 edges (a loop needs 3).');
              if (n > 8) throw new Error('Please use at most 8 edges so it fits on screen.');
              const E = parseEdges(v.e, 1, n, { max: 8 });
              const ids = idxLabels(n).map((i) => i + 1);
              if (!connectedFrom(ids, E)) throw new Error(`With ${n} edges, the nodes are 1…${n}, and they must all be connected.`);
              return { E, ids, D: ugData(ids, E) };
            },
            build: (d) => ufFrames(d.ids, d.E, RCL, 'redundant'),
            view: (b, d) => netView(b, d.D),
            legend: [['active', 'edge being added'], ['done', 'joined two groups'], ['no', 'closes the loop']],
            random: () => {
              const n = 5 + Math.floor(Math.random() * 3);
              const E = randomTree(n, 1);
              for (let t = 0; t < 50; t++) { const a = 1 + Math.floor(Math.random() * n), b = 1 + Math.floor(Math.random() * n); if (a !== b && !E.some(([p, q]) => (p === a && q === b) || (p === b && q === a))) { E.push([a, b]); break; } }
              return { e: edgesStr(shuffle(E)) };
            },
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'Time and extra space?', options: ['About O(n) time (nearly O(1) per find), O(n) space', 'O(n²) time', 'O(n log n) time, O(1) space', 'O(2ⁿ) time'], answer: 0, why: 'n edges, each needing two near-constant finds. parent[] holds n + 1 entries.' },
          { q: 'Why is the first "same leader" edge also the last loop edge in the list?', options: ['Luck', 'Before it, the other loop edges were all added without closing anything, so they appear earlier in the list', 'Because edges are sorted', 'It is not; we must keep searching'], answer: 1, why: 'The loop only closes when its final edge arrives. All its other edges came earlier.' },
          { q: 'Edges 1-2, 2-3, 3-1, 3-4. Which is returned?', options: ['[1, 2]', '[2, 3]', '[3, 1]', '[3, 4]'], answer: 2, why: 'After 1-2 and 2-3, nodes 1 and 3 share a leader, so 3-1 closes the loop.' },
        ],
      },
    ],
  });

  /* ===================== 13. Word Ladder ===================== */
  const WL_CODE = `
int ladderLength(string begin, string end, vector<string>& words) {
    unordered_set<string> dict(words.begin(), words.end());
    if (!dict.count(end)) return 0;      // the goal is not even allowed
    dict.erase(begin);                   // never step back to the start
    queue<string> q;
    q.push(begin);
    int steps = 1;                       // begin counts as word #1
    while (!q.empty()) {
        int size = q.size();             // all words at this distance
        for (int i = 0; i < size; i++) {
            string w = q.front(); q.pop();
            if (w == end) return steps;
            for (int p = 0; p < w.size(); p++) {
                char old = w[p];
                for (char ch = 'a'; ch <= 'z'; ch++) {   // try every letter
                    w[p] = ch;
                    if (dict.count(w)) {
                        dict.erase(w);   // erase = mark as visited
                        q.push(w);
                    }
                }
                w[p] = old;
            }
        }
        steps++;
    }
    return 0;                            // end can't be reached
}`;
  const WLL = lineOf(WL_CODE);
  const LADDER_SETS = [
    { b: 'cat', e: 'dog', w: ['cot', 'cut', 'dot', 'cog', 'dog', 'cap'] },
    { b: 'cold', e: 'warm', w: ['cord', 'card', 'ward', 'warm', 'word', 'worm', 'wore'] },
    { b: 'lead', e: 'gold', w: ['load', 'goad', 'gold', 'lend', 'bold', 'loan'] },
    { b: 'bed', e: 'cot', w: ['bad', 'bat', 'cad', 'cat', 'cot', 'bet'] },
    { b: 'fish', e: 'dish', w: ['dash', 'wish', 'dish', 'fist', 'mist'] },
  ];
  const oneApart = (a, b) => { let d = 0; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) d++; return d === 1; };
  function ladderData(begin, words) {
    const ids = [begin].concat(words.filter((w) => w !== begin));
    const E = [];
    for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) if (oneApart(ids[i], ids[j])) E.push([ids[i], ids[j]]);
    const pos = circlePos(ids.length);
    return { ids, D: { nodes: ids.map((id, i) => ({ id, x: pos[i][0], y: pos[i][1] })), edges: E.map(([a, b]) => ({ a, b })), width: 600, height: 340, r: 24 } };
  }
  function ladderFrames(begin, end, words, ids) {
    const dict = new Set(words);
    const q = [];
    const level = {}, from = {}, doneSet = new Set();
    let steps = 1, cur = null;
    const F = [];
    const push = (o) => {
      const marks = {}, emarks = {}, labels = { [begin]: 'begin' };
      if (ids.includes(end)) labels[end] = labels[end] ? labels[end] + ' / end' : 'end';
      ids.forEach((w) => { marks[w] = doneSet.has(w) ? 'done' : q.includes(w) ? 'cmp' : ''; });
      if (cur) marks[cur] = 'active';
      for (const w in from) emarks[from[w] + '-' + w] = 'done';
      Object.assign(marks, o.mk || {});
      Object.assign(emarks, o.em || {});
      F.push({
        line: o.line, msg: o.msg, wait: o.wait, marks, emarks, labels,
        badges: Object.fromEntries(Object.keys(level).map((w) => [w, '#' + level[w]])),
        panel: q.map((w) => ({ id: 'q' + w, main: w, sub: '#' + level[w], cls: o.newQ && o.newQ.includes(w) ? 'active' : '' })),
        vars: { steps, w: cur || '—', 'words left in dict': dict.size },
      });
    };
    push({ line: WLL('unordered_set<string> dict'), msg: `Go from <b>${begin}</b> to <b>${end}</b>, changing one letter at a time. Lines join words that differ by exactly one letter.` });
    if (!dict.has(end)) {
      push({ line: WLL('if (!dict.count(end)) return 0'), wait: 2.2, msg: `"${end}" is not in the word list, so it can never be reached. Answer: <b>0</b>.` });
      F.result = 0;
      return F;
    }
    dict.delete(begin);
    q.push(begin); level[begin] = 1;
    push({ line: [WLL('q.push(begin)'), WLL('int steps = 1')], newQ: [begin], msg: `Start the BFS with <b>${begin}</b>. It is word number 1 of the ladder (badge #1).` });
    while (q.length) {
      const size = q.length;
      push({ line: WLL('int size = q.size()'), wait: 0.9, msg: `Level ${steps}: ${size} word${size === 1 ? '' : 's'} in the queue, all ${steps} word${steps === 1 ? '' : 's'} into the ladder.` });
      for (let i = 0; i < size; i++) {
        cur = q.shift();
        if (cur === end) {
          const path = [end]; let x = end; while (from[x]) { x = from[x]; path.unshift(x); }
          const em = {}; for (let k = 1; k < path.length; k++) em[path[k - 1] + '-' + path[k]] = 'active';
          push({ line: WLL('if (w == end) return steps'), em, mk: Object.fromEntries(path.map((w) => [w, 'done'])), wait: 2.4, msg: `Popped <b>${end}</b>, the goal! Ladder: ${path.join(' → ')}. Answer: <b>${steps}</b> words.` });
          F.result = steps;
          return F;
        }
        push({ line: WLL('string w = q.front()'), wait: 0.8, msg: `Take <b>${cur}</b> from the queue. Try changing each of its letters to a…z.` });
        for (let p = 0; p < cur.length; p++) {
          const found = [];
          for (let c = 97; c <= 122; c++) {
            const cand = cur.slice(0, p) + String.fromCharCode(c) + cur.slice(p + 1);
            if (dict.has(cand)) { dict.delete(cand); q.push(cand); level[cand] = steps + 1; from[cand] = cur; found.push(cand); }
          }
          const pat = cur.slice(0, p) + '_' + cur.slice(p + 1);
          const em = {}; found.forEach((w) => (em[cur + '-' + w] = 'active'));
          push({ line: found.length ? [WLL('dict.erase(w)'), WLL('if (dict.count(w))')] : WLL("for (char ch = 'a'"), em, newQ: found, wait: found.length ? 0.9 : 0.55, msg: found.length ? `Pattern <b>${pat}</b> matches ${found.join(', ')} in the dict. Erase ${found.length === 1 ? 'it' : 'them'} (visited) and add to the queue as word #${steps + 1}.` : `Pattern <b>${pat}</b>: no new word in the dict.` });
        }
        doneSet.add(cur);
      }
      cur = null;
      steps++;
      push({ line: WLL('steps++'), wait: 0.8, msg: `Level done. Every word in the queue now is <b>${steps}</b> words into a ladder.` });
    }
    push({ line: WLL('return 0;'), wait: 2.2, msg: `The queue is empty and we never reached ${end}. Answer: <b>0</b>.` });
    F.result = 0;
    return F;
  }
  function parseLadder(v) {
    const begin = String(v.b).trim().toLowerCase(), end = String(v.e).trim().toLowerCase();
    const words = String(v.w).toLowerCase().split(/[\s,]+/).filter(Boolean);
    const all = [begin, end].concat(words);
    if (!/^[a-z]{3,4}$/.test(begin)) throw new Error('Please make the begin word 3 or 4 letters (a–z).');
    for (const w of all) {
      if (!/^[a-z]+$/.test(w)) throw new Error(`"${w}" should use only the letters a–z.`);
      if (w.length !== begin.length) throw new Error(`"${w}" must have ${begin.length} letters, like "${begin}".`);
    }
    if (!words.length) throw new Error('Please type a few words for the word list.');
    if (new Set(words).size !== words.length) throw new Error('Please do not repeat words in the list.');
    const L = ladderData(begin, words);
    if (L.ids.length > 8) throw new Error('Please keep the list to 7 words (plus begin) so it fits on screen.');
    return { begin, end, words, ids: L.ids, D: L.D };
  }

  DSA.problem({
    slug: 'word-ladder', cat: 'graphs', n: 13,
    title: 'Word Ladder', diff: 'Hard', pattern: 'BFS on an implicit graph of words', chapter: 'graphs',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>You get a <b>begin</b> word, an <b>end</b> word and a word list. Each move changes <b>exactly one letter</b>, and every word you land on must be in the list.</p>
<p>Return the number of words in the <b>shortest</b> ladder from begin to end (counting both), or <b>0</b> if there is none.</p>
<p>Example: cat → cot → dot → dog uses <b>4</b> words.</p>`,
        visual(stage) {
          const S = LADDER_SETS[0];
          const L = ladderData(S.b, S.w);
          DSA.scene(stage, {
            build: () => [
              { labels: { cat: 'begin', dog: 'end' }, msg: 'Words that differ by one letter are joined by a line.' },
              { labels: { cat: 'begin', dog: 'end' }, marks: { cat: 'done', cot: 'done', dot: 'done', dog: 'done' }, emarks: { 'cat-cot': 'active', 'cot-dot': 'active', 'dot-dog': 'active' }, msg: 'Shortest ladder: cat → cot → dot → dog = <b>4</b> words. (cot → cog → dog is also 4.)' },
            ],
            view: (b) => netView(b, L.D),
          });
        },
      },
      {
        title: 'The slow way: try every ladder', tag: 'Idea',
        text: `<p>You could explore every possible chain of changes with DFS and keep the shortest one that ends at the goal.</p>
<p>The number of chains grows <b>exponentially</b> with the list size, and DFS may wander down a long chain before finding a short one.</p>`,
        visual(stage) {
          const S = LADDER_SETS[0];
          const L = ladderData(S.b, S.w);
          const chains = [['cat', 'cut'], ['cat', 'cot', 'cog', 'dog'], ['cat', 'cot', 'dot', 'dog'], ['cat', 'cap']];
          DSA.scene(stage, {
            speed: 1100,
            build: () => chains.map((c, i) => { const em = {}; for (let k = 1; k < c.length; k++) em[c[k - 1] + '-' + c[k]] = 'cmp'; return { marks: Object.fromEntries(c.map((w) => [w, 'cmp'])), emarks: em, vars: { 'chains tried': i + 1 }, msg: `Try chain ${c.join(' → ')}${c[c.length - 1] === 'dog' ? ' (reaches the goal)' : ' (dead end)'}. Keep trying all of them…` }; }),
            view: (b) => netView(b, L.D),
          });
        },
      },
      {
        title: 'The key idea: BFS finds the shortest path', tag: 'Analogy',
        text: `<p>Treat each word as a <b>node</b>, with an edge between words one letter apart. Now the question is "fewest edges from begin to end", which is exactly what <b>BFS</b> answers: it explores 1 move away, then 2, then 3…</p>
<p>To find neighbors, change each position to every letter a–z and ask the set. Erasing a word from the set marks it visited. Cost: <b>O(N × L × 26)</b> set lookups (each lookup hashes an L-letter word).</p>`,
        visual(stage) {
          const S = LADDER_SETS[3];
          const L = ladderData(S.b, S.w);
          DSA.scene(stage, { speed: 900, build: () => ladderFrames(S.b, S.e, S.w, L.ids), view: (b) => withPanel(b, (x) => netView(x, L.D), 'Queue (front ↑)', '') });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<ol><li>Put the list in a set. If <code>end</code> isn't there, return 0.</li><li>BFS from <code>begin</code>, one level at a time, counting <code>steps</code>.</li><li>For each word, try every one-letter change; new words found in the set are erased and queued.</li><li>When <code>end</code> is popped, return <code>steps</code>.</li></ol>
<p>Badges #k show how many words into the ladder each word is.</p>`,
        visual(stage) {
          V.player(stage, {
            code: WL_CODE, codeTitle: 'word_ladder.cpp', speed: 1000,
            inputs: [{ name: 'b', label: 'begin', value: 'cold', small: true }, { name: 'e', label: 'end', value: 'warm', small: true }, { name: 'w', label: 'words', value: 'cord, card, ward, warm, word, worm, wore' }],
            hint: 'All words the same length (3–4 letters). Up to 7 words in the list.',
            parse: parseLadder,
            build: (d) => ladderFrames(d.begin, d.end, d.words, d.ids),
            view: (b, d) => withPanel(b, (x) => netView(x, d.D), 'Queue (front ↑)', 'word · ladder length'),
            legend: [['active', 'current word / new edge'], ['cmp', 'waiting in the queue'], ['done', 'expanded']],
            random: () => { const S = LADDER_SETS[Math.floor(Math.random() * LADDER_SETS.length)]; return { b: S.b, e: S.e, w: shuffle(S.w.slice()).join(', ') }; },
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'With N words of length L, what is the time?', options: ['O(N × L × 26 × L): every word tries 26 letters at L spots, and each lookup hashes L letters', 'O(N!)', 'O(log N)', 'O(26ᴺ)'], answer: 0, why: 'Each word is expanded once. For it we build 26 × L candidates, each costing O(L) to hash. Space is O(N × L) for the set and queue.' },
          { q: 'Why BFS instead of DFS?', options: ['BFS uses less code', 'BFS reaches words in order of distance, so the first time we pop end, the ladder is the shortest', 'DFS cannot use a set', 'DFS is wrong for strings'], answer: 1, why: 'BFS explores level by level. DFS could find a long ladder first.' },
          { q: 'Why erase a word from the set when we queue it?', options: ['To save memory only', 'It marks the word visited, so no one queues it again', 'C++ requires it', 'To sort the set'], answer: 1, why: 'Any later path to that word would be at least as long, so it never needs to be queued twice.' },
        ],
      },
    ],
  });
})();
