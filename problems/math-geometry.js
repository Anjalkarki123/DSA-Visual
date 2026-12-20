/* Practice — Math & geometry
   Each DSA.problem() is one small lesson: problem → slow way → key idea → watch it run → check yourself.
   Problem statements and explanations are written in our own words. */
(function () {
  const h = V.h;

  /* ---------- small shared helpers ---------- */
  // "1, 2, 3; 4, 5, 6" -> [[1,2,3],[4,5,6]]
  function parseMatrix(str, { square = false, maxR = 5, maxC = 6, lo = -99, hi = 99 } = {}) {
    const rows = String(str).split(/[;|\/\n]/).map((r) => r.trim()).filter(Boolean);
    if (!rows.length) throw new Error('Please type a matrix. Separate rows with ";" e.g. 1, 2; 3, 4');
    if (rows.length > maxR) throw new Error(`Please use at most ${maxR} rows so everything fits on screen.`);
    const m = rows.map((r) => V.parseNums(r, { min: 1, max: maxC, lo, hi }));
    if (m.some((r) => r.length !== m[0].length)) throw new Error('Every row needs the same number of values.');
    if (square && m.length !== m[0].length) throw new Error(`This needs a square grid (same number of rows and columns). You typed ${m.length} rows of ${m[0].length}.`);
    return m;
  }
  const matStr = (m) => m.map((r) => r.join(', ')).join('; ');
  const copyM = (m) => m.map((r) => r.slice());
  const randMatrix = (R, C, lo, hi) => Array.from({ length: R }, () => V.randInts(C, lo, hi));

  // two grids side by side: frame { grid, marks, title, grid2, marks2, title2, arrow }
  function twoGridView(box) {
    const wrap = h('div', { style: { display: 'flex', gap: '22px', alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap', width: '100%' } });
    const a = h('div'), arrow = h('div', { style: { fontSize: '26px', color: 'var(--muted)', fontWeight: '700' } }, '→'), b = h('div');
    wrap.append(a, arrow, b);
    box.appendChild(wrap);
    const ga = V.gridView(a), gb = V.gridView(b);
    return {
      update(f) {
        ga.update({ grid: f.grid, marks: f.marks, title: f.title });
        gb.update({ grid: f.grid2, marks: f.marks2, title: f.title2 });
        arrow.textContent = f.arrow || '→';
      },
    };
  }

  // several arrays stacked, each with a name: frame { [name]: {arr, marks, ptrs, ids} }
  function stackedArrays(box, names, cellW) {
    const col = h('div', { style: { display: 'flex', flexDirection: 'column', gap: '2px', width: '100%', alignItems: 'stretch' } });
    box.appendChild(col);
    const views = names.map((nm) => {
      const row = h('div', { style: { display: 'flex', alignItems: 'center', gap: '10px', width: '100%' } });
      const lab = h('div', { class: 'mono', style: { minWidth: '52px', textAlign: 'right', fontWeight: '700', color: 'var(--muted)' } }, nm);
      const b = h('div', { style: { flex: '1', display: 'flex', justifyContent: 'center', minWidth: '0' } });
      row.append(lab, b);
      col.appendChild(row);
      return V.arrayView(b, { cellW: cellW || 40, gap: 5 });
    });
    return { update(f) { names.forEach((nm, k) => views[k].update(f[nm] || { arr: [] })); } };
  }

  /* ===================== 1. Rotate Image ===================== */
  const ROT_CODE = `
void rotate(vector<vector<int>>& m) {
    int n = m.size();
    // 1) transpose: flip over the main diagonal
    for (int r = 0; r < n; r++)
        for (int c = r + 1; c < n; c++)
            swap(m[r][c], m[c][r]);
    // 2) mirror: reverse every row
    for (int r = 0; r < n; r++)
        reverse(m[r].begin(), m[r].end());
}`;
  function rotFrames(m0) {
    const m = copyM(m0), n = m.length, F = [];
    const diag = () => { const mk = {}; for (let k = 0; k < n; k++) mk[k + ',' + k] = 'purple'; return mk; };
    const snap = (o) => F.push(Object.assign({ grid: copyM(m) }, o));
    snap({ marks: diag(), vars: { n }, line: 2, msg: `A ${n}×${n} grid. The purple cells are the <b>main diagonal</b>. Plan: (1) flip over that diagonal, (2) reverse each row.` });
    for (let r = 0; r < n; r++) for (let c = r + 1; c < n; c++) {
      snap({ marks: Object.assign(diag(), { [r + ',' + c]: 'swap', [c + ',' + r]: 'swap' }), vars: { n, r, c }, line: [6, 5], msg: `Swap m[${r}][${c}] = <b>${m[r][c]}</b> with its mirror m[${c}][${r}] = <b>${m[c][r]}</b>.`, wait: 0.8 });
      const t = m[r][c]; m[r][c] = m[c][r]; m[c][r] = t;
      snap({ marks: Object.assign(diag(), { [r + ',' + c]: 'done', [c + ',' + r]: 'done' }), vars: { n, r, c }, line: 6, msg: `Swapped. Now m[${r}][${c}] = ${m[r][c]} and m[${c}][${r}] = ${m[c][r]}.`, wait: 0.6 });
    }
    snap({ marks: diag(), vars: { n }, line: 7, msg: 'Transpose done: <b>row 0 became column 0</b>, row 1 became column 1, and so on. Now mirror it left↔right.' });
    const doneRows = {};
    for (let r = 0; r < n; r++) {
      const mk = Object.assign({}, doneRows); for (let c = 0; c < n; c++) mk[r + ',' + c] = 'active';
      snap({ marks: mk, vars: { n, r }, line: [9, 8], msg: `Row ${r} is [${m[r].join(', ')}]. Reverse it…` });
      m[r].reverse();
      for (let c = 0; c < n; c++) doneRows[r + ',' + c] = 'done';
      snap({ marks: Object.assign({}, doneRows), vars: { n, r }, line: 9, msg: `…now it is [${m[r].join(', ')}].`, wait: 0.7 });
    }
    snap({ marks: Object.assign({}, doneRows), vars: { n }, line: 10, msg: 'Done! The grid is turned <b>90° clockwise</b>, using no second grid.' });
    return F;
  }

  DSA.problem({
    slug: 'rotate-image', cat: 'math-geometry', n: 1,
    title: 'Rotate Image', diff: 'Medium', pattern: 'Transpose, then reverse rows', chapter: 'arrays',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>You get a <b>square grid</b> of numbers (n rows, n columns), like a photo made of pixels. Turn it <b>90° clockwise</b>, changing the grid itself (no second grid allowed).</p>
<p>Example: <code>[[1,2],[3,4]]</code> → <code>[[3,1],[4,2]]</code>. The left column, read bottom to top, becomes the new top row.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            build: () => [
              { grid: [['A', 'B', 'C'], ['D', 'E', 'F'], ['G', 'H', 'I']], msg: 'A 3×3 grid. Imagine turning the paper a quarter turn to the right.' },
              { grid: [['A', 'B', 'C'], ['D', 'E', 'F'], ['G', 'H', 'I']], marks: { '0,0': 'active', '1,0': 'active', '2,0': 'active' }, msg: 'Watch the left column: A, D, G.' },
              { grid: [['G', 'D', 'A'], ['H', 'E', 'B'], ['I', 'F', 'C']], marks: { '0,0': 'active', '0,1': 'active', '0,2': 'active' }, msg: 'After turning, it is the <b>top row</b>, read as G, D, A.' },
              { grid: [['G', 'D', 'A'], ['H', 'E', 'B'], ['I', 'F', 'C']], marks: { '0,0': 'done', '0,1': 'done', '0,2': 'done', '1,0': 'done', '1,1': 'done', '1,2': 'done', '2,0': 'done', '2,1': 'done', '2,2': 'done' }, msg: 'The whole grid, turned 90° clockwise.' },
            ],
            view: (b) => V.gridView(b),
          });
        },
      },
      {
        title: 'The simple way: copy into a new grid', tag: 'Idea',
        text: `<p>Make an empty n×n grid. Each cell <code>old[r][c]</code> moves to <code>new[c][n−1−r]</code>. Then copy the new grid back.</p>
<p>That is <b>O(n²)</b> time, which is fine, but it needs a whole second grid: <b>O(n²) extra memory</b>. The task says to rotate <b>in place</b>, so we need a smarter trick.</p>`,
        visual(stage) {
          const old = [['A', 'B', 'C'], ['D', 'E', 'F'], ['G', 'H', 'I']], n = 3;
          DSA.scene(stage, {
            speed: 750,
            build() {
              const F = [], nw = [[null, null, null], [null, null, null], [null, null, null]];
              for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
                nw[c][n - 1 - r] = old[r][c];
                F.push({ grid: old, marks: { [r + ',' + c]: 'active' }, title: 'old grid', grid2: copyM(nw), marks2: { [c + ',' + (n - 1 - r)]: 'active' }, title2: 'new grid (extra memory!)', msg: `old[${r}][${c}] = ${old[r][c]} goes to new[${c}][${n - 1 - r}].` });
              }
              F.push({ grid: old, title: 'old grid', grid2: copyM(nw), title2: 'new grid', msg: 'It works, but we used a <b>second n×n grid</b>.' });
              return F;
            },
            view: (b) => twoGridView(b),
          });
        },
      },
      {
        title: 'The key idea: flip, then mirror', tag: 'Analogy',
        text: `<p>A quarter turn is the same as two simple flips you can do by <b>swapping cells</b>:</p>
<ol><li><b>Transpose</b>: flip over the diagonal from top-left to bottom-right (swap <code>m[r][c]</code> with <code>m[c][r]</code>). Rows become columns.</li>
<li><b>Mirror</b>: reverse each row (left ↔ right).</li></ol>
<p>Think of a playing card: flip it over its diagonal, then flip it left-to-right, and it ends up turned a quarter. Swaps need no extra grid: <b>O(1) extra memory</b>.</p>`,
        visual(stage) {
          const all = (cls) => { const mk = {}; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) mk[r + ',' + c] = cls; return mk; };
          DSA.scene(stage, {
            speed: 1500,
            build: () => [
              { grid: [['A', 'B', 'C'], ['D', 'E', 'F'], ['G', 'H', 'I']], marks: { '0,0': 'purple', '1,1': 'purple', '2,2': 'purple' }, msg: 'Start. The purple diagonal stays put during the flip.' },
              { grid: [['A', 'D', 'G'], ['B', 'E', 'H'], ['C', 'F', 'I']], marks: { '0,1': 'swap', '1,0': 'swap', '0,2': 'swap', '2,0': 'swap', '1,2': 'swap', '2,1': 'swap' }, msg: '<b>Transpose</b>: each cell swapped with its mirror across the diagonal. Rows are now columns.' },
              { grid: [['G', 'D', 'A'], ['H', 'E', 'B'], ['I', 'F', 'C']], marks: all('done'), msg: '<b>Reverse each row</b>: [A,D,G] → [G,D,A], and so on. That is the rotated grid!' },
            ],
            view: (b) => V.gridView(b),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>Two passes over the grid:</p>
<ol><li>For every cell <b>above</b> the diagonal (<code>c &gt; r</code>), swap it with <code>m[c][r]</code>.</li><li>Reverse every row.</li></ol>
<p>We only swap cells above the diagonal; swapping all of them would undo each swap!</p>`,
        visual(stage) {
          V.player(stage, {
            code: ROT_CODE, codeTitle: 'rotate_image.cpp',
            inputs: [{ name: 'm', label: 'grid', value: '1, 2, 3, 4; 5, 6, 7, 8; 9, 10, 11, 12; 13, 14, 15, 16' }],
            hint: 'Separate rows with <b>;</b> — the grid must be square (2×2 up to 5×5).',
            parse: (v) => { const m = parseMatrix(v.m, { square: true, maxR: 5, maxC: 5 }); if (m.length < 2) throw new Error('Please use at least a 2×2 grid.'); return { m }; },
            build: (d) => rotFrames(d.m),
            view: (b) => V.gridView(b),
            legend: [['purple', 'diagonal'], ['swap', 'being swapped'], ['active', 'row to reverse'], ['done', 'finished']],
            random: () => { const n = 3 + Math.floor(Math.random() * 2); return { m: matStr(randMatrix(n, n, 1, 9)) }; },
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'What are the time and extra space of transpose + reverse?', options: ['O(n) time, O(1) space', 'O(n²) time, O(1) space', 'O(n²) time, O(n²) space', 'O(n log n) time, O(n) space'], answer: 1, why: 'Each of the n² cells is touched a constant number of times, and swaps need no extra grid.' },
          { q: 'In the transpose loop, why does c start at r + 1?', options: ['To go faster only', 'So each pair is swapped once; swapping twice would put it back', 'Because the diagonal is zero', 'It is a mistake'], answer: 1, why: 'If we visited both (r,c) and (c,r), the second swap would undo the first.' },
          { q: 'How would you rotate 90° counter-clockwise instead?', options: ['Transpose, then reverse each column (or reverse rows first, then transpose)', 'Reverse rows twice', 'Transpose twice', 'Impossible in place'], answer: 0, why: 'Flipping the other way round turns the grid the other direction: transpose + flip top↔bottom.' },
        ],
      },
    ],
  });

  /* ===================== 2. Spiral Matrix ===================== */
  const SPI_CODE = `
vector<int> spiralOrder(vector<vector<int>>& m) {
    vector<int> out;
    int top = 0, bottom = m.size() - 1;
    int left = 0, right = m[0].size() - 1;
    while (top <= bottom && left <= right) {
        for (int c = left; c <= right; c++) out.push_back(m[top][c]);    // →
        top++;                                     // top row used up
        for (int r = top; r <= bottom; r++) out.push_back(m[r][right]);  // ↓
        right--;                                   // right column used up
        if (top <= bottom) {
            for (int c = right; c >= left; c--) out.push_back(m[bottom][c]);  // ←
            bottom--;
        }
        if (left <= right) {
            for (int r = bottom; r >= top; r--) out.push_back(m[r][left]);    // ↑
            left++;
        }
    }
    return out;
}`;
  function spiralFrames(m) {
    const R = m.length, C = m[0].length, F = [], out = [], vis = {};
    let top = 0, bottom = R - 1, left = 0, right = C - 1;
    const labels = () => ({
      rowLabels: m.map((_, r) => [r === top ? 'top' : '', r === bottom ? 'bot' : ''].filter(Boolean).join('/') || String(r)),
      colLabels: m[0].map((_, c) => [c === left ? 'L' : '', c === right ? 'R' : ''].filter(Boolean).join('/') || String(c)),
    });
    const snap = (line, msg, cur, wait) => {
      const mk = {}; for (const k in vis) mk[k] = 'done';
      for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) if (!vis[r + ',' + c] && (r < top || r > bottom || c < left || c > right)) mk[r + ',' + c] = 'dim';
      if (cur) mk[cur] = 'active';
      F.push(Object.assign({ grid: m, marks: mk, vars: { top, bottom, left, right, out: '[' + out.join(', ') + ']' }, line, msg, wait }, labels()));
    };
    const take = (r, c, line, dir) => { out.push(m[r][c]); vis[r + ',' + c] = 1; snap(line, `${dir} Add m[${r}][${c}] = <b>${m[r][c]}</b>.`, r + ',' + c, 0.7); };
    snap([3, 4], 'Four walls: <b>top</b>, <b>bottom</b>, <b>left</b> (L), <b>right</b> (R). Walk along each wall, then push it inward.');
    while (top <= bottom && left <= right) {
      snap(5, `top ≤ bottom and left ≤ right: there are still cells inside the walls.`);
      for (let c = left; c <= right; c++) take(top, c, 6, '→ Along the top row.');
      top++; snap(7, 'Top row used up: move the <b>top</b> wall down.');
      for (let r = top; r <= bottom; r++) take(r, right, 8, '↓ Down the right column.');
      right--; snap(9, 'Right column used up: move the <b>right</b> wall left.');
      if (top <= bottom) {
        for (let c = right; c >= left; c--) take(bottom, c, 11, '← Along the bottom row.');
        bottom--; snap(12, 'Bottom row used up: move the <b>bottom</b> wall up.');
      } else snap(10, 'No rows left between top and bottom, so skip the bottom row (we would repeat cells).');
      if (left <= right) {
        for (let r = bottom; r >= top; r--) take(r, left, 15, '↑ Up the left column.');
        left++; snap(16, 'Left column used up: move the <b>left</b> wall right.');
      } else snap(14, 'No columns left between left and right, so skip the left column.');
    }
    const mk = {}; for (const k in vis) mk[k] = 'done';
    F.push(Object.assign({ grid: m, marks: mk, vars: { top, bottom, left, right, out: '[' + out.join(', ') + ']' }, line: 19, msg: `The walls crossed, so every cell is used. Answer: <b>[${out.join(', ')}]</b>.` }, labels()));
    return F;
  }

  DSA.problem({
    slug: 'spiral-matrix', cat: 'math-geometry', n: 2,
    title: 'Spiral Matrix', diff: 'Medium', pattern: 'Shrinking boundaries', chapter: 'arrays',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>You get a grid with R rows and C columns. List all its numbers in <b>spiral order</b>: go right along the top, down the right side, left along the bottom, up the left side, then repeat on the inside.</p>
<p>Example: <code>[[10,20,30],[40,50,60],[70,80,90]]</code> → <b>[10,20,30,60,90,80,70,40,50]</b>.</p>`,
        visual(stage) {
          const g = [[10, 20, 30], [40, 50, 60], [70, 80, 90]];
          const order = [[0, 0], [0, 1], [0, 2], [1, 2], [2, 2], [2, 1], [2, 0], [1, 0], [1, 1]];
          DSA.scene(stage, {
            speed: 700,
            build() {
              const F = [{ grid: g, msg: 'Walk the grid like a snail shell, from the outside in.' }], mk = {}, out = [];
              order.forEach(([r, c]) => { const m = Object.assign({}, mk, { [r + ',' + c]: 'active' }); out.push(g[r][c]); F.push({ grid: g, marks: m, msg: 'Spiral so far: <b>' + out.join(', ') + '</b>' }); mk[r + ',' + c] = 'done'; });
              F.push({ grid: g, marks: mk, msg: 'Answer: <b>[10, 20, 30, 60, 90, 80, 70, 40, 50]</b>' });
              return F;
            },
            view: (b) => V.gridView(b),
          });
        },
      },
      {
        title: 'The simple way: walk and turn', tag: 'Idea',
        text: `<p>Pretend you are a robot. Walk forward; when you hit the edge or a cell you already visited, <b>turn right</b>. Keep a second grid of "visited" flags.</p>
<p>It visits each cell once, <b>O(R·C)</b> time, but the visited grid costs <b>O(R·C) extra memory</b>, and the turning logic is easy to get wrong. We can do it with just four numbers.</p>`,
        visual(stage) {
          const g = [[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12]];
          DSA.scene(stage, {
            speed: 650,
            build() {
              const R = 3, C = 4, seen = g.map((r) => r.map(() => '·')), F = [];
              const dr = [0, 1, 0, -1], dc = [1, 0, -1, 0], nm = ['→', '↓', '←', '↑'];
              let r = 0, c = 0, d = 0;
              for (let k = 0; k < R * C; k++) {
                seen[r][c] = '✓';
                F.push({ grid: g, marks: { [r + ',' + c]: 'active' }, title: 'the grid', grid2: copyM(seen), marks2: { [r + ',' + c]: 'active' }, title2: 'visited (extra memory)', msg: `Visit ${g[r][c]}, heading ${nm[d]}.` });
                let nr = r + dr[d], nc = c + dc[d];
                if (nr < 0 || nr >= R || nc < 0 || nc >= C || seen[nr][nc] === '✓') { d = (d + 1) % 4; nr = r + dr[d]; nc = c + dc[d]; }
                r = nr; c = nc;
              }
              return F;
            },
            view: (b) => twoGridView(b),
          });
        },
      },
      {
        title: 'The key idea: peel the onion', tag: 'Analogy',
        text: `<p>Think of peeling an onion one layer at a time. Keep four <b>walls</b>: <code>top</code>, <code>bottom</code>, <code>left</code>, <code>right</code>.</p>
<p>Walk along the top wall, then move it down. Walk down the right wall, then move it left. Same for bottom and left. When the walls cross, you are done. Only <b>O(1) extra memory</b> (besides the answer).</p>`,
        visual(stage) {
          const g = [[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12]];
          const lab = (t, b, l, r) => ({ rowLabels: [0, 1, 2].map((k) => (k === t && k === b ? 'top/bot' : k === t ? 'top' : k === b ? 'bot' : String(k))), colLabels: [0, 1, 2, 3].map((k) => (k === l && k === r ? 'L/R' : k === l ? 'L' : k === r ? 'R' : String(k))) });
          const done = (cells) => Object.fromEntries(cells.map((x) => [x, 'done']));
          DSA.scene(stage, {
            speed: 1500,
            build: () => [
              Object.assign({ grid: g, msg: 'Walls start at the edges.' }, lab(0, 2, 0, 3)),
              Object.assign({ grid: g, marks: done(['0,0', '0,1', '0,2', '0,3']), msg: 'Top row done (1,2,3,4) → top wall moves down.' }, lab(1, 2, 0, 3)),
              Object.assign({ grid: g, marks: done(['0,0', '0,1', '0,2', '0,3', '1,3', '2,3']), msg: 'Right column (8,12) → right wall moves left.' }, lab(1, 2, 0, 2)),
              Object.assign({ grid: g, marks: done(['0,0', '0,1', '0,2', '0,3', '1,3', '2,3', '2,2', '2,1', '2,0']), msg: 'Bottom row (11,10,9) → bottom wall moves up.' }, lab(1, 1, 0, 2)),
              Object.assign({ grid: g, marks: done(['0,0', '0,1', '0,2', '0,3', '1,3', '2,3', '2,2', '2,1', '2,0', '1,0']), msg: 'Left column (5) → left wall moves right. The inner layer is just 6, 7.' }, lab(1, 1, 1, 2)),
            ],
            view: (b) => V.gridView(b),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>While the walls have not crossed:</p>
<ol><li>→ along <code>top</code>, then <code>top++</code>.</li><li>↓ down <code>right</code>, then <code>right--</code>.</li><li>← along <code>bottom</code> (if a row is left), then <code>bottom--</code>.</li><li>↑ up <code>left</code> (if a column is left), then <code>left++</code>.</li></ol>
<p>The two <code>if</code> checks stop us from reading the same row or column twice in thin grids. Try a single row like <code>1, 2, 3</code>.</p>`,
        visual(stage) {
          V.player(stage, {
            code: SPI_CODE, codeTitle: 'spiral_matrix.cpp',
            inputs: [{ name: 'm', label: 'grid', value: '1, 2, 3; 4, 5, 6; 7, 8, 9; 10, 11, 12' }],
            hint: 'Separate rows with <b>;</b> — up to 5 rows and 6 columns. Dim cells are outside the walls.',
            parse: (v) => ({ m: parseMatrix(v.m, { maxR: 5, maxC: 6 }) }),
            build: (d) => spiralFrames(d.m),
            view: (b) => V.gridView(b),
            legend: [['active', 'adding now'], ['done', 'already in out'], ['dim', 'outside the walls']],
            random: () => { const R = 2 + Math.floor(Math.random() * 3), C = 2 + Math.floor(Math.random() * 4); let k = 1; return { m: matStr(Array.from({ length: R }, () => Array.from({ length: C }, () => k++))) }; },
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'Time and extra space (not counting the answer)?', options: ['O(R·C) time, O(1) space', 'O(R·C) time, O(R·C) space', 'O(R + C) time, O(1) space', 'O((R·C)²) time'], answer: 0, why: 'Each cell is added exactly once and we only keep four wall numbers.' },
          { q: 'Why is there an "if (top <= bottom)" before walking the bottom row?', options: ['For speed', 'In a grid with one row left, the bottom row is the same row we just walked — it would be added twice', 'To avoid negative indexes only', 'It is not needed'], answer: 1, why: 'After top++ the walls may have crossed; walking the "bottom" row again would repeat numbers.' },
          { q: 'Spiral order of [[1,2],[3,4]]?', options: ['1,2,3,4', '1,2,4,3', '1,3,4,2', '4,3,2,1'], answer: 1, why: '→ 1,2 then ↓ 4 then ← 3.' },
        ],
      },
    ],
  });

  /* ===================== 3. Set Matrix Zeroes ===================== */
  const ZERO_CODE = `
void setZeroes(vector<vector<int>>& m) {
    int R = m.size(), C = m[0].size();
    bool firstRowZero = false, firstColZero = false;
    for (int c = 0; c < C; c++) if (m[0][c] == 0) firstRowZero = true;
    for (int r = 0; r < R; r++) if (m[r][0] == 0) firstColZero = true;
    // use row 0 and column 0 as a notebook
    for (int r = 1; r < R; r++)
        for (int c = 1; c < C; c++)
            if (m[r][c] == 0) { m[r][0] = 0; m[0][c] = 0; }
    // fill the inside using the notes
    for (int r = 1; r < R; r++)
        for (int c = 1; c < C; c++)
            if (m[r][0] == 0 || m[0][c] == 0) m[r][c] = 0;
    // finally the notebook row / column themselves
    if (firstRowZero) for (int c = 0; c < C; c++) m[0][c] = 0;
    if (firstColZero) for (int r = 0; r < R; r++) m[r][0] = 0;
}`;
  function zeroFrames(m0) {
    const m = copyM(m0), R = m.length, C = m[0].length, F = [];
    let frz = false, fcz = false;
    const base = () => { const mk = {}; for (let c = 0; c < C; c++) mk['0,' + c] = 'purple'; for (let r = 0; r < R; r++) mk[r + ',0'] = 'purple'; return mk; };
    const snap = (line, msg, marks, wait) => F.push({ grid: copyM(m), marks, vars: { firstRowZero: frz, firstColZero: fcz }, line, msg, wait });
    snap(2, `A ${R}×${C} grid. Row 0 and column 0 (purple) will be our <b>notebook</b>.`, base());
    frz = m[0].includes(0);
    const z0 = base(); for (let c = 0; c < C; c++) if (m[0][c] === 0) z0['0,' + c] = 'no';
    snap(4, `Before writing notes, ask: does row 0 already have a 0? <b>${frz ? 'Yes' : 'No'}</b>. Save that answer.`, z0);
    fcz = m.some((row) => row[0] === 0);
    const z1 = base(); for (let r = 0; r < R; r++) if (m[r][0] === 0) z1[r + ',0'] = 'no';
    snap(5, `Does column 0 already have a 0? <b>${fcz ? 'Yes' : 'No'}</b>. Save that too.`, z1);
    let any = false;
    for (let r = 1; r < R; r++) for (let c = 1; c < C; c++) {
      if (m[r][c] === 0) {
        any = true;
        m[r][0] = 0; m[0][c] = 0;
        snap(9, `m[${r}][${c}] is 0. Write notes: <b>m[${r}][0] = 0</b> (row ${r} must be cleared) and <b>m[0][${c}] = 0</b> (column ${c} must be cleared).`, Object.assign(base(), { [r + ',' + c]: 'no', [r + ',0']: 'active', ['0,' + c]: 'active' }));
      }
    }
    if (!any) snap(8, 'There is no 0 inside (outside the notebook), so no notes to write.', base());
    snap(10, 'Notes are written. Now fill the inside: a cell becomes 0 if its row note <b>or</b> its column note is 0.', base());
    for (let r = 1; r < R; r++) {
      const changed = [], mk = base();
      for (let c = 1; c < C; c++) if (m[r][0] === 0 || m[0][c] === 0) { if (m[r][c] !== 0) changed.push(c); m[r][c] = 0; mk[r + ',' + c] = 'swap'; }
      if (m[r][0] === 0) mk[r + ',0'] = 'active';
      for (let c = 1; c < C; c++) if (m[0][c] === 0) mk['0,' + c] = 'active';
      snap([13, 11], changed.length ? `Row ${r}: cells in column${changed.length > 1 ? 's' : ''} <b>${changed.join(', ')}</b> become 0 (their row or column has a note).` : `Row ${r}: nothing new changes.`, mk, 0.9);
    }
    const mk2 = {};
    if (frz) { for (let c = 0; c < C; c++) { m[0][c] = 0; mk2['0,' + c] = 'swap'; } snap(15, 'Row 0 had a 0 at the start, so clear all of row 0.', mk2); }
    else snap(15, 'Row 0 had no 0 at the start, so leave it as it is.', {});
    const mk3 = {};
    if (fcz) { for (let r = 0; r < R; r++) { m[r][0] = 0; mk3[r + ',0'] = 'swap'; } snap(16, 'Column 0 had a 0 at the start, so clear all of column 0.', mk3); }
    else snap(16, 'Column 0 had no 0 at the start, so leave it as it is.', {});
    const fin = {}; for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) fin[r + ',' + c] = m[r][c] === 0 ? 'no' : 'done';
    snap(17, 'Done! Every row and column that held a 0 is now all zeros, using only <b>two extra booleans</b>.', fin);
    return F;
  }

  DSA.problem({
    slug: 'set-matrix-zeroes', cat: 'math-geometry', n: 3,
    title: 'Set Matrix Zeroes', diff: 'Medium', pattern: 'Use the first row/column as markers', chapter: 'arrays',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>You get a grid of numbers. Wherever there is a <b>0</b>, its <b>whole row and whole column</b> must become 0. Change the grid in place.</p>
<p>Example: <code>[[1,2,3],[4,0,6],[7,8,9]]</code> → <code>[[1,0,3],[0,0,0],[7,0,9]]</code>.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            build: () => [
              { grid: [[1, 2, 3], [4, 0, 6], [7, 8, 9]], marks: { '1,1': 'no' }, msg: 'There is a 0 in the middle.' },
              { grid: [[1, 2, 3], [4, 0, 6], [7, 8, 9]], marks: { '1,1': 'no', '0,1': 'swap', '2,1': 'swap', '1,0': 'swap', '1,2': 'swap' }, msg: 'Its row and its column must be cleared.' },
              { grid: [[1, 0, 3], [0, 0, 0], [7, 0, 9]], marks: { '1,1': 'no', '0,1': 'no', '2,1': 'no', '1,0': 'no', '1,2': 'no' }, msg: 'Result: a "plus sign" of zeros.' },
            ],
            view: (b) => V.gridView(b),
          });
        },
      },
      {
        title: 'The simple way: a copy (or two lists)', tag: 'Idea',
        text: `<p>Trap: if you clear rows <b>while</b> scanning, the new zeros you write look like original zeros, and soon everything is 0!</p>
<p>Simple fix: scan a <b>copy</b> of the grid (O(R·C) extra memory), or remember which rows and columns need clearing in two lists (O(R + C) memory). Can we use <b>no extra memory</b>?</p>`,
        visual(stage) {
          const g = [[1, 2, 3], [4, 0, 6], [7, 8, 9]];
          DSA.scene(stage, {
            speed: 1300,
            build: () => [
              { grid: g, marks: { '1,1': 'no' }, title: 'original (only read)', grid2: copyM(g), title2: 'copy we write into', msg: 'Read zeros from the original, write zeros into a copy.' },
              { grid: g, marks: { '1,1': 'no' }, title: 'original (only read)', grid2: [[1, 0, 3], [0, 0, 0], [7, 0, 9]], marks2: { '0,1': 'swap', '1,0': 'swap', '1,2': 'swap', '2,1': 'swap', '1,1': 'swap' }, title2: 'copy we write into', msg: 'Correct answer, but the copy costs <b>O(R·C)</b> extra memory.' },
            ],
            view: (b) => twoGridView(b),
          });
        },
      },
      {
        title: 'The key idea: sticky notes on the edges', tag: 'Analogy',
        text: `<p>Use the grid's own <b>first row and first column as a notebook</b>. Found a 0 at (r, c)? Put a "sticky note" 0 at the start of its row (<code>m[r][0]</code>) and the top of its column (<code>m[0][c]</code>).</p>
<p>Then clear inner cells using the notes. The notebook row/column might have had their own zeros, so we save two booleans first and handle them <b>last</b>.</p>`,
        visual(stage) {
          const P = { '0,0': 'purple', '0,1': 'purple', '0,2': 'purple', '0,3': 'purple', '1,0': 'purple', '2,0': 'purple' };
          DSA.scene(stage, {
            speed: 1500,
            build: () => [
              { grid: [[1, 2, 3, 4], [5, 6, 0, 8], [9, 1, 2, 3]], marks: P, msg: 'The purple cells are the notebook.' },
              { grid: [[1, 2, 0, 4], [0, 6, 0, 8], [9, 1, 2, 3]], marks: Object.assign({}, P, { '1,2': 'no', '0,2': 'active', '1,0': 'active' }), msg: 'Found 0 at (1, 2): note it at m[1][0] and m[0][2].' },
              { grid: [[1, 2, 0, 4], [0, 0, 0, 0], [9, 1, 0, 3]], marks: Object.assign({}, P, { '1,1': 'swap', '1,3': 'swap', '2,2': 'swap' }), msg: 'Clear the inside using the notes: row 1 and column 2.' },
            ],
            view: (b) => V.gridView(b),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>Four phases:</p>
<ol><li>Remember if row 0 / column 0 have a 0 of their own.</li><li>For every inner 0, write notes into row 0 and column 0.</li><li>Clear inner cells whose row note or column note is 0.</li><li>Finally clear row 0 and/or column 0 if needed.</li></ol>`,
        visual(stage) {
          V.player(stage, {
            code: ZERO_CODE, codeTitle: 'set_matrix_zeroes.cpp',
            inputs: [{ name: 'm', label: 'grid', value: '1, 2, 3, 4; 5, 0, 7, 8; 9, 1, 2, 0; 3, 4, 5, 6' }],
            hint: 'Separate rows with <b>;</b> — up to 5 rows and 6 columns.',
            parse: (v) => ({ m: parseMatrix(v.m, { maxR: 5, maxC: 6 }) }),
            build: (d) => zeroFrames(d.m),
            view: (b) => V.gridView(b),
            legend: [['purple', 'notebook row/column'], ['no', 'a zero'], ['active', 'note used'], ['swap', 'just set to 0']],
            random: () => { const R = 3 + Math.floor(Math.random() * 2), C = 3 + Math.floor(Math.random() * 2); const g = randMatrix(R, C, 1, 9); const k = 1 + Math.floor(Math.random() * 2); for (let t = 0; t < k; t++) g[Math.floor(Math.random() * R)][Math.floor(Math.random() * C)] = 0; return { m: matStr(g) }; },
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'Time and extra space of the notebook solution?', options: ['O(R·C) time, O(1) space', 'O(R·C) time, O(R + C) space', 'O(R + C) time, O(1) space', 'O(R·C·(R + C)) time'], answer: 0, why: 'We pass over the grid a few times and only keep two booleans.' },
          { q: 'Why do we save firstRowZero BEFORE writing notes?', options: ['Style only', 'Notes write zeros into row 0, so afterwards we could not tell if row 0 had a real zero', 'To skip the first row', 'Because C++ requires it'], answer: 1, why: 'After writing notes, a 0 in row 0 might be a note, not an original zero.' },
          { q: 'Why handle row 0 and column 0 last?', options: ['They are the notebook; clearing them early would erase the notes we still need', 'They are always zero', 'For speed', 'No reason'], answer: 0, why: 'The inner fill reads the notes, so the notebook must stay intact until the end.' },
        ],
      },
    ],
  });

  /* ===================== 4. Happy Number ===================== */
  const HAPPY_CODE = `
int nextNum(int n) {          // sum of squares of digits
    int sum = 0;
    while (n > 0) {
        int d = n % 10;       // last digit
        sum += d * d;
        n /= 10;              // drop the last digit
    }
    return sum;
}
bool isHappy(int n) {
    unordered_set<int> seen;
    while (n != 1 && !seen.count(n)) {
        seen.insert(n);
        n = nextNum(n);
    }
    return n == 1;            // 1 = happy, repeat = stuck in a loop
}`;
  const sqDigits = (n) => String(n).split('').reduce((s, d) => s + d * d, 0);
  function happyFrames(n0) {
    const F = [], chain = [n0], seen = [];
    let n = n0;
    const snap = (line, msg, marks, wait) => F.push({ arr: chain.slice(), marks, vars: { n, seen: '{ ' + seen.join(', ') + ' }' }, line, msg, wait });
    const base = () => { const mk = {}; for (let k = 0; k < chain.length - 1; k++) mk[k] = 'cmp'; return mk; };
    snap(11, `Start with n = <b>${n}</b> and an empty set <b>seen</b>.`, { 0: 'active' });
    while (n !== 1 && !seen.includes(n)) {
      seen.push(n);
      snap(13, `${n} is not 1 and not seen before. Add it to seen.`, Object.assign(base(), { [chain.length - 1]: 'cmp' }), 0.7);
      const digits = String(n).split('');
      const nx = sqDigits(n);
      n = nx; chain.push(n);
      snap(14, `Next: ${digits.map((d) => d + '²').join(' + ')} = <b>${nx}</b>.`, Object.assign(base(), { [chain.length - 1]: 'active' }));
      if (chain.length > 40) break; // safety, never reached for valid inputs
    }
    if (n === 1) snap(16, `We reached <b>1</b>! So ${n0} is a happy number → return <b>true</b>.`, Object.assign(base(), { [chain.length - 1]: 'found' }));
    else {
      const j = chain.indexOf(n);
      snap(16, `<b>${n}</b> is already in seen (first at position ${j}). From here it repeats forever and never hits 1 → return <b>false</b>.`, Object.assign(base(), { [j]: 'no', [chain.length - 1]: 'no' }));
    }
    return F;
  }
  // the famous loop for scene 3
  const LOOP = [4, 16, 37, 58, 89, 145, 42, 20];

  DSA.problem({
    slug: 'happy-number', cat: 'math-geometry', n: 4,
    title: 'Happy Number', diff: 'Easy', pattern: 'Cycle detection with a set', chapter: 'hash-tables',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>Take a positive number. Replace it with the <b>sum of the squares of its digits</b>. Repeat. If you eventually reach <b>1</b>, the number is "happy" → return true. Otherwise return false.</p>
<p>Example: 7 → 7² = 49 → 4²+9² = 97 → 9²+7² = 130 → 1²+3²+0² = 10 → 1²+0² = <b>1</b>. So 7 is happy.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1300,
            build: () => [
              { arr: [7], marks: { 0: 'active' }, msg: 'Start at 7.' },
              { arr: [7, 49], marks: { 1: 'active' }, msg: '7² = <b>49</b>' },
              { arr: [7, 49, 97], marks: { 2: 'active' }, msg: '4² + 9² = 16 + 81 = <b>97</b>' },
              { arr: [7, 49, 97, 130], marks: { 3: 'active' }, msg: '9² + 7² = 81 + 49 = <b>130</b>' },
              { arr: [7, 49, 97, 130, 10], marks: { 4: 'active' }, msg: '1² + 3² + 0² = <b>10</b>' },
              { arr: [7, 49, 97, 130, 10, 1], marks: { 5: 'found' }, msg: '1² + 0² = <b>1</b>. Happy!' },
            ],
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'The naive way: just keep going', tag: 'Idea',
        text: `<p>The obvious loop is <code>while (n != 1) n = next(n);</code>. But for an unhappy number like 2 it <b>never stops</b>: the numbers go round and round forever.</p>
<p>A hack like "give up after 1000 steps" is a guess, wastes work, and is hard to defend in an interview. We need a real way to notice we are stuck.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 600,
            build() {
              const F = []; let n = 2; const chain = [2];
              for (let k = 0; k < 18; k++) { n = sqDigits(n); chain.push(n); const show = chain.slice(-8); F.push({ arr: show, marks: { [show.length - 1]: 'active' }, vars: { steps: k + 1 }, msg: `Step ${k + 1}: n = <b>${n}</b>. Still not 1… keep going?` }); }
              F.push({ arr: chain.slice(-8), marks: { 0: 'no', 7: 'no' }, vars: { steps: 18 }, msg: 'It never ends! (We stopped the demo by hand.)' });
              return F;
            },
            view: (b) => V.arrayView(b, { noIdx: true }),
          });
        },
      },
      {
        title: 'The key idea: notice when you walk in a circle', tag: 'Analogy',
        text: `<p>Lost in a park? If you pass the <b>same bench twice</b>, you are walking in circles. Every number has exactly one "next" number, so once a number repeats, the path repeats forever.</p>
<p>So keep a <b>hash set</b> of numbers seen. Stop when you hit 1 (happy) or a number you've seen (stuck in a loop). Numbers shrink quickly (a 3-digit number goes to at most 243), so this is fast.</p>
<div class="tip">Every unhappy number falls into the same loop: 4 → 16 → 37 → 58 → 89 → 145 → 42 → 20 → 4.</div>`,
        visual(stage) {
          const cx = 300, cy = 170, rad = 120;
          const nodes = LOOP.map((v, k) => ({ id: String(v), x: cx + rad * Math.sin((2 * Math.PI * k) / 8), y: cy - rad * Math.cos((2 * Math.PI * k) / 8) }));
          const edges = LOOP.map((v, k) => ({ a: String(v), b: String(LOOP[(k + 1) % 8]) }));
          DSA.scene(stage, {
            speed: 750,
            build() {
              const F = [{ marks: {}, msg: 'Each number points to its next number. These 8 form a circle.' }];
              const mk = {}, em = {};
              for (let k = 0; k <= 8; k++) {
                const v = String(LOOP[k % 8]);
                if (k > 0) em[LOOP[k - 1] + '-' + v] = 'active';
                const m = Object.assign({}, mk, { [v]: k === 8 ? 'no' : 'active' });
                F.push({ marks: m, emarks: Object.assign({}, em), msg: k === 8 ? '<b>4 again!</b> We have seen it, so we know we are in a loop → not happy.' : `At ${v}. Add it to seen.` });
                mk[v] = 'cmp';
              }
              return F;
            },
            view: (b) => V.graphView(b, { nodes, edges, directed: true, width: 600, height: 340 }),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>Repeat while n is not 1 and not in <code>seen</code>:</p>
<ol><li>Put n in <code>seen</code>.</li><li>Replace n with the sum of squares of its digits.</li></ol>
<p>At the end, n is either 1 (happy) or a repeat (not happy). Try 23, 7, 2 or 4.</p>`,
        visual(stage) {
          V.player(stage, {
            code: HAPPY_CODE, codeTitle: 'happy_number.cpp',
            inputs: [{ name: 'n', label: 'n', value: '23', small: true, numeric: true }],
            parse: (v) => ({ n: V.parseInt1(v.n, 'n', 1, 9999) }),
            build: (d) => happyFrames(d.n),
            view: (b) => V.arrayView(b),
            legend: [['active', 'current n'], ['cmp', 'in seen'], ['found', 'reached 1'], ['no', 'repeat → loop']],
            random: () => ({ n: String(1 + Math.floor(Math.random() * 99)) }),
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'What is next(23)?', options: ['5', '13', '25', '49'], answer: 1, why: '2² + 3² = 4 + 9 = 13.' },
          { q: 'Why does the loop always stop?', options: ['Numbers always get bigger', 'Numbers quickly become small, so eventually one repeats or we hit 1', 'Because of the 1000-step limit', 'It does not always stop'], answer: 1, why: 'A number with d digits maps to at most 81·d, so values shrink to a small range, where some value must repeat.' },
          { q: 'How could you avoid the set and use O(1) memory?', options: ['Sort the digits', 'Slow and fast pointers: move one by 1 step and one by 2 steps until they meet', 'Binary search', 'Use recursion'], answer: 1, why: 'Like finding a loop in a linked list: if fast and slow meet at a value other than 1, there is a cycle.' },
        ],
      },
    ],
  });

  /* ===================== 5. Plus One ===================== */
  const PLUS_CODE = `
vector<int> plusOne(vector<int>& digits) {
    for (int i = digits.size() - 1; i >= 0; i--) {
        if (digits[i] < 9) {
            digits[i]++;              // no carry needed
            return digits;
        }
        digits[i] = 0;                // 9 + 1 = 10: write 0, carry 1
    }
    digits.insert(digits.begin(), 1); // all were 9s: 999 -> 1000
    return digits;
}`;
  function plusFrames(d0) {
    const d = d0.slice(), ids = d.map((_, i) => 'd' + i), F = [], zeroed = {};
    const snap = (line, msg, marks, ptrs, wait) => F.push({ arr: d.slice(), ids: ids.slice(), marks: Object.assign({}, zeroed, marks), ptrs, vars: { digits: '[' + d.join(', ') + ']' }, line, msg, wait });
    snap(2, `The number is <b>${d.join('')}</b>. Start at the last digit (the ones place).`, {}, { i: d.length - 1 });
    for (let i = d.length - 1; i >= 0; i--) {
      snap(3, `digits[${i}] = <b>${d[i]}</b>. Is it less than 9?`, { [i]: 'active' }, { i }, 0.8);
      if (d[i] < 9) {
        d[i]++;
        snap([4, 5], `Yes, so just add 1: it becomes <b>${d[i]}</b>. No carry, so we stop. Answer: <b>${d.join('')}</b>.`, { [i]: 'found' }, { i });
        return F;
      }
      d[i] = 0; zeroed[i] = 'swap';
      snap(7, 'It is 9, and 9 + 1 = 10. Write <b>0</b> here and carry 1 to the digit on the left.', {}, { i });
    }
    d.unshift(1); ids.unshift('new');
    // every old digit shifted one place right; they are all rolled-over zeros
    Object.keys(zeroed).forEach((k) => delete zeroed[k]);
    for (let k = 1; k < d.length; k++) zeroed[k] = 'swap';
    snap(9, 'Every digit was 9, so the carry falls off the left end. Put a new <b>1</b> in front.', { 0: 'found' }, {});
    snap(10, `Answer: <b>${d.join('')}</b>.`, { 0: 'found' }, {});
    return F;
  }

  DSA.problem({
    slug: 'plus-one', cat: 'math-geometry', n: 5,
    title: 'Plus One', diff: 'Easy', pattern: 'Carry from the right', chapter: 'arrays',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>A big number is stored as a list of its digits, most important digit first. <b>Add 1</b> to the number and return the new list of digits.</p>
<p>Examples: <code>[5, 0, 7]</code> → <b>[5, 0, 8]</b>. <code>[1, 9, 9]</code> → <b>[2, 0, 0]</b>. <code>[9, 9]</code> → <b>[1, 0, 0]</b>.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            build: () => [
              { arr: [5, 0, 7], msg: 'The digits of 507.' },
              { arr: [5, 0, 8], marks: { 2: 'found' }, msg: '507 + 1 = <b>508</b>. Only the last digit changed.' },
              { arr: [1, 9, 9], msg: 'Now 199.' },
              { arr: [2, 0, 0], marks: { 0: 'found', 1: 'swap', 2: 'swap' }, msg: '199 + 1 = <b>200</b>. The 9s rolled over to 0.' },
            ],
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'The naive way: turn it into a number', tag: 'Idea',
        text: `<p>Glue the digits into an <code>int</code> or <code>long long</code>, add 1, then split it back into digits.</p>
<p>Problem: the list can have <b>100 digits</b>. Even <code>long long</code> only holds about 19 digits, so it <b>overflows</b> and gives garbage. We must work on the digits directly.</p>`,
        visual(stage) {
          const big = [9, 2, 2, 3, 3, 7, 2, 0, 3, 6, 8, 5, 4, 7, 7];
          DSA.scene(stage, {
            speed: 1500,
            build: () => [
              { arr: [5, 2, 9], msg: '[5, 2, 9] → 529 → 530 → [5, 3, 0]. Works for small lists.' },
              { arr: big, marks: Object.fromEntries(big.map((_, k) => [k, 'cmp'])), msg: 'But real inputs can be far longer than this…' },
              { arr: big, marks: Object.fromEntries(big.map((_, k) => [k, 'no'])), msg: 'A list with 20+ digits does not fit in <b>long long</b> (max ≈ 9.2 × 10¹⁸). Overflow!' },
            ],
            view: (b) => V.arrayView(b, { noIdx: true }),
          });
        },
      },
      {
        title: 'The key idea: add like you do on paper', tag: 'Analogy',
        text: `<p>Think of a car's <b>odometer</b>. When a wheel shows 9 and ticks up, it rolls to 0 and pushes the next wheel to the left.</p>
<p>So walk from the right: a digit below 9 just goes up by 1 and we are <b>done</b>. A 9 becomes 0 and the carry moves left. If every digit was 9, add a <b>1 in front</b>. Time <b>O(n)</b>.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1300,
            build: () => [
              { arr: [2, 9, 9], ptrs: { i: 2 }, marks: { 2: 'active' }, msg: '299 + 1. The last wheel shows 9…' },
              { arr: [2, 9, 0], ptrs: { i: 1 }, marks: { 2: 'swap', 1: 'active' }, msg: '…rolls to 0 and pushes the next wheel. That one is 9 too…' },
              { arr: [2, 0, 0], ptrs: { i: 0 }, marks: { 2: 'swap', 1: 'swap', 0: 'active' }, msg: '…rolls to 0 as well. Next wheel shows 2.' },
              { arr: [3, 0, 0], ptrs: { i: 0 }, marks: { 2: 'swap', 1: 'swap', 0: 'found' }, msg: '2 < 9, so it becomes 3 and we stop: <b>300</b>.' },
            ],
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>From the last digit to the first:</p>
<ol><li>If the digit is less than 9 → add 1 and return right away.</li><li>Otherwise set it to 0 and keep going left (the carry).</li></ol>
<p>If the loop ends, every digit was 9: insert a 1 at the front. Try <code>9, 9, 9</code>.</p>`,
        visual(stage) {
          V.player(stage, {
            code: PLUS_CODE, codeTitle: 'plus_one.cpp',
            inputs: [{ name: 'd', label: 'digits', value: '1, 2, 9, 9' }],
            parse: (v) => {
              const d = V.parseNums(v.d, { min: 1, max: 11, lo: 0, hi: 9 });
              if (d.length > 1 && d[0] === 0) throw new Error('The first digit cannot be 0 (unless the number is just 0).');
              return { d };
            },
            build: (d) => plusFrames(d.d),
            view: (b) => V.arrayView(b),
            legend: [['active', 'current digit'], ['swap', '9 rolled to 0'], ['found', 'final change']],
            random: () => { const n = 2 + Math.floor(Math.random() * 5); const d = [1 + Math.floor(Math.random() * 9)]; for (let k = 1; k < n; k++) d.push(Math.random() < 0.55 ? 9 : Math.floor(Math.random() * 9)); if (Math.random() < 0.2) d.fill(9); return { d: d.join(', ') }; },
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'Time and extra space (worst case)?', options: ['O(1) time', 'O(n) time, O(1) extra space (O(n) only when we must add a digit)', 'O(n²) time', 'O(n log n) time'], answer: 1, why: 'At most one pass; the only extra memory is the new leading digit when all digits were 9.' },
          { q: 'What is plusOne([8, 9, 9])?', options: ['[8, 9, 10]', '[9, 0, 0]', '[1, 0, 0, 0]', '[8, 0, 0]'], answer: 1, why: 'The two 9s roll to 0, and 8 becomes 9: 899 + 1 = 900.' },
          { q: 'When do we return early?', options: ['Never', 'As soon as a digit is less than 9', 'Only at index 0', 'When we see a 0'], answer: 1, why: 'Once a digit absorbs the +1 without reaching 10, nothing to its left changes.' },
        ],
      },
    ],
  });

  /* ===================== 6. Pow(x, n) ===================== */
  const POW_CODE = `
double myPow(double x, int n) {
    long long e = n;                  // long long: -n can't overflow
    if (e < 0) { x = 1 / x; e = -e; } // x^-n = (1/x)^n
    double result = 1;
    while (e > 0) {
        if (e % 2 == 1)               // odd exponent: use one x
            result *= x;
        x *= x;                       // square the base
        e /= 2;                       // halve the exponent
    }
    return result;
}`;
  const fmt = (v) => { if (!isFinite(v)) return String(v); const r = +v.toPrecision(6); return String(r); };
  function powFrames(x0, n) {
    const F = [], rows = [];
    let x = x0, e = n, result = 1;
    const cols = ['e', 'odd?', 'x', 'result'];
    const snap = (line, msg, marks, wait) => F.push({ grid: rows.map((r) => r.slice()), colLabels: cols, marks, vars: { x: fmt(x), e, result: fmt(result) }, line, msg, wait });
    snap(2, `Compute <b>${x0}<sup>${n}</sup></b>. The table will show one row per loop.`, {});
    if (e < 0) { x = 1 / x; e = -e; snap(3, `n is negative. x<sup>−k</sup> = (1/x)<sup>k</sup>, so now x = <b>${fmt(x)}</b> and e = <b>${e}</b>.`, {}); }
    snap(4, 'result starts at 1 (multiplying by 1 changes nothing).', {});
    while (e > 0) {
      rows.push([e, e % 2 === 1 ? 'yes' : 'no', fmt(x), fmt(result)]);
      const r = rows.length - 1;
      snap([6, 5], `e = ${e}. Is it odd?`, { [r + ',0']: 'active' }, 0.7);
      if (e % 2 === 1) {
        result *= x; rows[r][3] = fmt(result);
        snap(7, `Odd → take one x into the result: result = <b>${fmt(result)}</b>.`, { [r + ',1']: 'done', [r + ',3']: 'done' });
      } else snap(6, 'Even → nothing to take; the result stays the same.', { [r + ',1']: 'no' }, 0.7);
      x *= x; e = Math.floor(e / 2);
      snap([8, 9], `Square x → <b>${fmt(x)}</b>, halve e → <b>${e}</b>.`, { [r + ',2']: 'cmp' }, 0.8);
    }
    const mk = {}; if (rows.length) mk[(rows.length - 1) + ',3'] = 'done';
    snap(11, `e is 0, so we stop. Answer: <b>${fmt(result)}</b>, after only ${rows.length} loop${rows.length === 1 ? '' : 's'} instead of ${Math.abs(n)} multiplications.`, mk);
    return F;
  }

  DSA.problem({
    slug: 'pow-x-n', cat: 'math-geometry', n: 6,
    title: 'Pow(x, n)', diff: 'Medium', pattern: 'Fast power by squaring', chapter: 'recursion',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>Write your own function that computes <b>x to the power n</b> (x<sup>n</sup>). x is a decimal number; n is a whole number that can be <b>negative</b> and very large (up to about 2 billion).</p>
<p>Examples: 3<sup>4</sup> = <b>81</b>. 2<sup>−3</sup> = 1/8 = <b>0.125</b>.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            build: () => [
              { arr: [2, 2, 2, 2, 2], msg: '2<sup>5</sup> means five 2s multiplied together…' },
              { arr: [2, 2, 2, 2, 2], marks: { 0: 'done', 1: 'done', 2: 'done', 3: 'done', 4: 'done' }, msg: '…2 × 2 × 2 × 2 × 2 = <b>32</b>.' },
              { arr: ['1/2', '1/2', '1/2'], marks: { 0: 'cmp', 1: 'cmp', 2: 'cmp' }, msg: 'A negative power flips it: 2<sup>−3</sup> = (1/2) × (1/2) × (1/2) = <b>0.125</b>.' },
            ],
            view: (b) => V.arrayView(b, { noIdx: true }),
          });
        },
      },
      {
        title: 'The slow way: multiply n times', tag: 'Idea',
        text: `<p>Start at 1 and multiply by x, n times. That is <b>O(n)</b> multiplications.</p>
<p>With n = 2,000,000,000 that is two billion steps: <b>far too slow</b>.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 500,
            build() {
              const F = []; let r = 1; const arr = Array(10).fill(2);
              for (let k = 0; k < 10; k++) { r *= 2; const m = {}; for (let j = 0; j <= k; j++) m[j] = 'done'; m[k] = 'active'; F.push({ arr, marks: m, vars: { multiplications: k + 1, result: r }, msg: `result × 2 = <b>${r}</b>` }); }
              F.push({ arr, marks: Object.fromEntries(arr.map((_, k) => [k, 'done'])), vars: { multiplications: 10, result: r }, msg: '2<sup>10</sup> took <b>10</b> multiplications. 2<sup>1000000</sup> would take a million.' });
              return F;
            },
            view: (b) => V.arrayView(b, { noIdx: true }),
          });
        },
      },
      {
        title: 'The key idea: square and halve', tag: 'Analogy',
        text: `<p>You do not need six 3s to get 3<sup>6</sup>. Note that <b>3<sup>6</sup> = (3<sup>2</sup>)<sup>3</sup> = 9<sup>3</sup></b>. Squaring the base halves the exponent!</p>
<p>When the exponent is odd, peel off one copy into the result: 9<sup>3</sup> = 9 × 9<sup>2</sup>. The exponent halves each loop, so only <b>O(log n)</b> steps: about 31 loops even for 2 billion.</p>
<div class="tip">This is the same as reading n in binary: each 1 bit tells you to multiply in the current square.</div>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1700,
            build: () => [
              { grid: [['3', '6', '1']], colLabels: ['base', 'exp', 'result'], msg: 'Want 3<sup>6</sup>. Exponent 6 is even: nothing to take.' },
              { grid: [['3', '6', '1'], ['9', '3', '1']], colLabels: ['base', 'exp', 'result'], marks: { '1,0': 'cmp' }, msg: 'Square the base, halve the exponent: 9<sup>3</sup>. Odd!' },
              { grid: [['3', '6', '1'], ['9', '3', '1'], ['81', '1', '9']], colLabels: ['base', 'exp', 'result'], marks: { '2,2': 'done' }, msg: 'Odd: result × 9 = 9. Then square/halve: 81<sup>1</sup>. Odd again!' },
              { grid: [['3', '6', '1'], ['9', '3', '1'], ['81', '1', '9'], ['', '0', '729']], colLabels: ['base', 'exp', 'result'], marks: { '3,2': 'done' }, msg: 'result × 81 = <b>729</b>. Exponent hits 0. Only 3 loops!' },
            ],
            view: (b) => V.gridView(b),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>First, if n is negative, use 1/x and a positive exponent. Then while <code>e &gt; 0</code>:</p>
<ol><li>If e is odd → <code>result *= x</code>.</li><li><code>x *= x</code> (square), <code>e /= 2</code> (halve).</li></ol>
<p>We copy n into a <code>long long</code> because −n of the smallest <code>int</code> does not fit in an <code>int</code>.</p>`,
        visual(stage) {
          V.player(stage, {
            code: POW_CODE, codeTitle: 'pow.cpp',
            inputs: [{ name: 'x', label: 'x', value: '2', small: true }, { name: 'n', label: 'n', value: '13', small: true }],
            hint: 'x between −10 and 10 (decimals OK, e.g. 1.5), n between −40 and 40.',
            parse: (v) => {
              const xs = String(v.x).trim();
              if (!/^-?\d+(\.\d+)?$/.test(xs)) throw new Error('Please type a number for x, e.g. 2 or 1.5');
              const x = parseFloat(xs);
              if (Math.abs(x) > 10) throw new Error('Please keep x between −10 and 10.');
              const n = V.parseInt1(v.n, 'n', -40, 40);
              if (x === 0 && n < 0) throw new Error('0 to a negative power means dividing by 0. Pick another x or n.');
              return { x, n };
            },
            build: (d) => powFrames(d.x, d.n),
            view: (b) => V.gridView(b),
            legend: [['active', 'checking e'], ['done', 'multiplied into result'], ['no', 'even: skip'], ['cmp', 'x gets squared']],
            random: () => ({ x: String([2, 3, 1.5, 0.5, -2, 1.1][Math.floor(Math.random() * 6)]), n: String(Math.floor(Math.random() * 41) - 10) }),
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'Time and extra space of fast power?', options: ['O(n) time, O(1) space', 'O(log n) time, O(1) space', 'O(√n) time', 'O(1) time'], answer: 1, why: 'The exponent halves every loop, and we keep only a few variables.' },
          { q: 'How many loops for n = 16?', options: ['16', '8', '5', '4'], answer: 2, why: 'e goes 16 → 8 → 4 → 2 → 1 → 0: five loops.' },
          { q: 'Why store n in a long long before negating it?', options: ['For speed', 'The smallest int (−2147483648) has no positive int partner, so −n would overflow', 'Doubles need it', 'No reason'], answer: 1, why: 'int goes up to 2147483647 only, so 2147483648 needs a wider type.' },
        ],
      },
    ],
  });

  /* ===================== 7. Multiply Strings ===================== */
  const MUL_CODE = `
string multiply(string a, string b) {
    int n = a.size(), m = b.size();
    vector<int> pos(n + m, 0);            // one slot per answer digit
    for (int i = n - 1; i >= 0; i--) {
        for (int j = m - 1; j >= 0; j--) {
            int mul = (a[i] - '0') * (b[j] - '0');
            int sum = mul + pos[i + j + 1];
            pos[i + j + 1] = sum % 10;    // keep one digit here
            pos[i + j] += sum / 10;       // carry to the left
        }
    }
    string out;
    for (int d : pos)                     // skip leading zeros
        if (!(out.empty() && d == 0)) out += char('0' + d);
    return out.empty() ? "0" : out;
}`;
  function mulFrames(a, b) {
    const n = a.length, m = b.length, pos = Array(n + m).fill(0), F = [];
    const A = a.split(''), B = b.split('');
    const snap = (line, msg, am, bm, pm, vars, wait) => F.push({ a: { arr: A, marks: am }, b: { arr: B, marks: bm }, pos: { arr: pos.slice(), marks: pm }, vars, line, msg, wait });
    snap(3, `Make <b>pos</b> with ${n} + ${m} = ${n + m} slots, all 0. The answer never has more digits than that.`, {}, {}, {}, {});
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) {
      const mul = (+A[i]) * (+B[j]), old = pos[i + j + 1], sum = mul + old;
      snap([6, 7], `${A[i]} × ${B[j]} = ${mul}. Add what slot ${i + j + 1} already holds (${old}): sum = <b>${sum}</b>.`, { [i]: 'active' }, { [j]: 'active' }, { [i + j + 1]: 'cmp' }, { i, j, mul, sum }, 0.9);
      pos[i + j + 1] = sum % 10;
      pos[i + j] += Math.floor(sum / 10);
      snap([8, 9], `Keep <b>${sum % 10}</b> in slot ${i + j + 1}; carry <b>${Math.floor(sum / 10)}</b> into slot ${i + j}.`, { [i]: 'active' }, { [j]: 'active' }, { [i + j + 1]: 'done', [i + j]: 'swap' }, { i, j, mul, sum }, 0.7);
    }
    let out = '';
    const pm = {};
    pos.forEach((d, k) => { if (!(out === '' && d === 0)) { out += d; pm[k] = 'found'; } else pm[k] = 'dim'; });
    if (out === '') out = '0';
    snap([13, 14, 15], `Read the slots left to right, skipping leading zeros (dim). Answer: <b>"${out}"</b>.`, {}, {}, pm, { out: '"' + out + '"' });
    return F;
  }
  const parseDigits = (s, name) => {
    const t = String(s).trim();
    if (!/^\d+$/.test(t)) throw new Error(`${name} must contain only digits 0–9.`);
    if (t.length > 5) throw new Error(`Please keep ${name} to at most 5 digits so it fits on screen.`);
    if (t.length > 1 && t[0] === '0') throw new Error(`${name} should not start with 0.`);
    return t;
  };

  DSA.problem({
    slug: 'multiply-strings', cat: 'math-geometry', n: 7,
    title: 'Multiply Strings', diff: 'Medium', pattern: 'Grade-school multiplication', chapter: 'arrays',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>Two non-negative whole numbers are given as <b>strings</b> of digits, maybe hundreds of digits long. Return their <b>product</b>, also as a string. You may not convert the whole strings into numbers (they would overflow).</p>
<p>Example: <code>"12"</code> × <code>"34"</code> → <b>"408"</b>.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            build: () => [
              { a: { arr: ['1', '2'] }, b: { arr: ['3', '4'] }, pos: { arr: [] }, msg: 'Two numbers written as text: "12" and "34".' },
              { a: { arr: ['1', '2'] }, b: { arr: ['3', '4'] }, pos: { arr: ['4', '0', '8'], marks: { 0: 'found', 1: 'found', 2: 'found' } }, msg: '12 × 34 = <b>"408"</b>, built digit by digit.' },
            ],
            view: (bx) => stackedArrays(bx, ['a', 'b', 'pos']),
          });
        },
      },
      {
        title: 'The naive way: convert or add repeatedly', tag: 'Idea',
        text: `<p>Idea 1: convert both strings to <code>long long</code> and multiply. It <b>overflows</b> past about 19 digits.</p>
<p>Idea 2: add a to itself b times. With b = 10<sup>100</sup>, that is way <b>too slow</b>. We need the method from school, which takes <b>O(n·m)</b> digit steps.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 900,
            build() {
              const F = []; let s = 0;
              for (let k = 1; k <= 7; k++) { s += 23; F.push({ arr: Array(k).fill(23), marks: { [k - 1]: 'active' }, vars: { additions: k, total: s }, msg: `23 × 7 by adding: total = <b>${s}</b>` }); }
              F.push({ arr: Array(7).fill(23), marks: Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map((k) => [k, 'no'])), vars: { additions: 7, total: s }, msg: 'Fine for × 7, hopeless for × 98765432109876543210.' });
              return F;
            },
            view: (bx) => V.arrayView(bx, { noIdx: true }),
          });
        },
      },
      {
        title: 'The key idea: every digit pair has a home slot', tag: 'Analogy',
        text: `<p>Do it like on paper, but organised: digit <code>a[i]</code> times digit <code>b[j]</code> always lands in <b>answer slot i + j + 1</b> (and its carry goes to slot i + j).</p>
<p>So make an array <code>pos</code> of n + m slots, add every product into its slot, and push carries left. Below, each cell is a digit product; cells with the same colour share the same home slot.</p>`,
        visual(stage) {
          const a = '271', b = '36';
          const grid = a.split('').map((x) => b.split('').map((y) => x * y));
          const rl = a.split('').map((x) => 'a:' + x), cl = b.split('').map((y) => 'b:' + y);
          const cls = ['cmp', 'purple', 'active', 'swap', 'done'];
          DSA.scene(stage, {
            speed: 1500,
            build() {
              const F = [{ grid, rowLabels: rl, colLabels: cl, msg: 'Every digit of "271" times every digit of "36".' }];
              for (let s = 4; s >= 1; s--) {
                const mk = {};
                for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) if (i + j + 1 === s) mk[i + ',' + j] = cls[s];
                F.push({ grid, rowLabels: rl, colLabels: cl, marks: mk, msg: `Cells with i + j + 1 = <b>${s}</b> all add into slot ${s} of the answer.` });
              }
              F.push({ grid, rowLabels: rl, colLabels: cl, msg: 'Add each group, carry the tens left, and you get 271 × 36 = <b>9756</b>.' });
              return F;
            },
            view: (bx) => V.gridView(bx),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>For every pair (i, j), from the right:</p>
<ol><li><code>sum = a[i]·b[j] + pos[i+j+1]</code></li><li><code>pos[i+j+1] = sum % 10</code> (the ones digit stays)</li><li><code>pos[i+j] += sum / 10</code> (the tens carry left)</li></ol>
<p>Finally, read <code>pos</code> and skip zeros at the front.</p>`,
        visual(stage) {
          V.player(stage, {
            code: MUL_CODE, codeTitle: 'multiply_strings.cpp',
            inputs: [{ name: 'a', label: 'a', value: '271', small: true, numeric: true }, { name: 'b', label: 'b', value: '36', small: true, numeric: true }],
            hint: 'Up to 5 digits each.',
            parse: (v) => ({ a: parseDigits(v.a, 'a'), b: parseDigits(v.b, 'b') }),
            build: (d) => mulFrames(d.a, d.b),
            view: (bx) => stackedArrays(bx, ['a', 'b', 'pos']),
            legend: [['active', 'digits being multiplied'], ['cmp', 'home slot'], ['done', 'digit kept'], ['swap', 'carry added'], ['found', 'answer digits']],
            random: () => ({ a: String(10 + Math.floor(Math.random() * 990)), b: String(2 + Math.floor(Math.random() * 98)) }),
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'Time and extra space (n and m digits)?', options: ['O(n + m) time', 'O(n·m) time, O(n + m) space', 'O((n·m)²) time', 'O(n log m) time, O(1) space'], answer: 1, why: 'Every digit pair is multiplied once; pos holds n + m digits.' },
          { q: 'a[1] × b[2] goes into which slot?', options: ['slot 2', 'slot 3', 'slot 4', 'slot 1'], answer: 2, why: 'Its home is i + j + 1 = 1 + 2 + 1 = 4 (and its carry goes to slot 3).' },
          { q: 'What does "0" × "999" return?', options: ['"0000"', '"0"', '""', '"999"'], answer: 1, why: 'All slots are 0, so after skipping leading zeros the string is empty; we return "0".' },
        ],
      },
    ],
  });

  /* ===================== 8. Detect Squares ===================== */
  const DS_CODE = `
class DetectSquares {
    map<pair<int,int>, int> cnt;      // point -> times added
    int get(int x, int y) {           // 0 if never added
        auto it = cnt.find({x, y});
        return it == cnt.end() ? 0 : it->second;
    }
public:
    void add(int x, int y) {
        cnt[{x, y}]++;
    }
    int count(int x, int y) {
        int total = 0;
        for (auto& [pt, k] : cnt) {
            int px = pt.first, py = pt.second;
            // pt must be the opposite (diagonal) corner
            if (abs(px - x) != abs(py - y) || px == x) continue;
            total += k * get(x, py) * get(px, y);   // other 2 corners
        }
        return total;
    }
};`;
  const GS = 10; // coordinates 0..9
  // custom view: a small coordinate grid with points
  // frame: pts [{x,y,k}], marks {'x,y': cls}, q {x,y}, square {x1,y1,x2,y2,cls}, ghosts [[x,y]]
  function pointView(box) {
    const CS = 32, P = 30, W = P * 2 + (GS - 1) * CS;
    const S = V.s;
    const svg = S('svg', { class: 'sv', viewBox: `0 0 ${W} ${W}` });
    svg.style.maxWidth = '340px';
    const X = (x) => P + x * CS, Y = (y) => P + (GS - 1 - y) * CS;
    const g0 = S('g');
    for (let k = 0; k < GS; k++) {
      g0.appendChild(S('line', { x1: X(k), y1: Y(0), x2: X(k), y2: Y(GS - 1), style: { stroke: 'var(--line)', strokeWidth: '1' } }));
      g0.appendChild(S('line', { x1: X(0), y1: Y(k), x2: X(GS - 1), y2: Y(k), style: { stroke: 'var(--line)', strokeWidth: '1' } }));
      g0.appendChild(S('text', { x: X(k), y: Y(0) + 18, text: String(k), style: { fontSize: '10px', fill: 'var(--muted)', fontWeight: '400' } }));
      g0.appendChild(S('text', { x: X(0) - 16, y: Y(k), text: String(k), style: { fontSize: '10px', fill: 'var(--muted)', fontWeight: '400' } }));
    }
    const gD = S('g');
    svg.append(g0, gD);
    box.appendChild(svg);
    const col = (c) => `var(--c-${c})`, soft = (c) => `var(--c-${c}-soft)`;
    return {
      update(f) {
        gD.innerHTML = '';
        if (f.square) {
          const q = f.square, x = Math.min(X(q.x1), X(q.x2)), y = Math.min(Y(q.y1), Y(q.y2));
          gD.appendChild(S('rect', { x, y, width: Math.abs(X(q.x1) - X(q.x2)), height: Math.abs(Y(q.y1) - Y(q.y2)), style: { fill: soft(q.cls || 'done'), fillOpacity: '0.6', stroke: col(q.cls || 'done'), strokeWidth: '3', strokeDasharray: q.cls === 'no' ? '6 4' : 'none' } }));
        }
        (f.ghosts || []).forEach(([x, y]) => gD.appendChild(S('circle', { cx: X(x), cy: Y(y), r: 10, style: { fill: 'none', stroke: col('no'), strokeWidth: '2.5', strokeDasharray: '4 3' } })));
        (f.pts || []).forEach((p) => {
          const m = (f.marks && f.marks[p.x + ',' + p.y]) || 'cmp';
          const c = m === 'dim' ? 'cmp' : m;
          const g = S('g', { style: { opacity: m === 'dim' ? '0.3' : '1' } });
          g.appendChild(S('circle', { cx: X(p.x), cy: Y(p.y), r: 10, style: { fill: soft(c), stroke: col(c), strokeWidth: '3' } }));
          if (p.k > 1) g.appendChild(S('text', { x: X(p.x) + 15, y: Y(p.y) - 12, text: '×' + p.k, style: { fontSize: '11px' } }));
          gD.appendChild(g);
        });
        if (f.q) {
          gD.appendChild(S('circle', { cx: X(f.q.x), cy: Y(f.q.y), r: 15, style: { fill: 'none', stroke: col('active'), strokeWidth: '3.5' } }));
          gD.appendChild(S('text', { x: X(f.q.x) - 17, y: Y(f.q.y) - 16, text: 'q', style: { fontSize: '12px', fill: col('active') } }));
        }
      },
    };
  }
  const ptsList = (cnt) => Object.keys(cnt).map((k) => { const [x, y] = k.split(',').map(Number); return { x, y, k: cnt[k] }; }).sort((a, b) => a.x - b.x || a.y - b.y);
  function countFrames(cnt, x, y) {
    const F = [], pts = ptsList(cnt), get = (a, b) => cnt[a + ',' + b] || 0;
    let total = 0;
    const q = { x, y };
    F.push({ pts, q, line: [12, 13], vars: { query: `(${x}, ${y})`, total }, msg: `count(${x}, ${y}): how many squares have q = (${x}, ${y}) as a corner? Check each stored point as the <b>diagonal corner</b>.` });
    for (const p of pts) {
      const dx = Math.abs(p.x - x), dy = Math.abs(p.y - y);
      if (dx !== dy || p.x === x) {
        F.push({ pts, q, marks: { [p.x + ',' + p.y]: 'no' }, line: 17, vars: { pt: `(${p.x}, ${p.y})`, total }, msg: `(${p.x}, ${p.y}): ${p.x === x && p.y === y ? 'that is q itself' : dx !== dy ? `sideways ${dx} ≠ up/down ${dy}, so not diagonal` : 'same column, no area'} → skip.`, wait: 0.6 });
        continue;
      }
      const c1 = get(x, p.y), c2 = get(p.x, y), add = p.k * c1 * c2;
      total += add;
      const ghosts = []; if (!c1) ghosts.push([x, p.y]); if (!c2) ghosts.push([p.x, y]);
      const mk = { [p.x + ',' + p.y]: 'purple' }; if (c1) mk[x + ',' + p.y] = 'done'; if (c2) mk[p.x + ',' + y] = 'done';
      F.push({ pts, q, marks: mk, ghosts, square: { x1: x, y1: y, x2: p.x, y2: p.y, cls: add ? 'done' : 'no' }, line: 18, vars: { pt: `(${p.x}, ${p.y})`, total },
        msg: `(${p.x}, ${p.y}) is diagonal (side ${dx}). Other corners: (${x}, ${p.y}) ×${c1} and (${p.x}, ${y}) ×${c2}. ${add ? `Adds ${p.k} × ${c1} × ${c2} = <b>${add}</b>.` : 'A corner is missing → adds 0.'}`, wait: 1.4 });
    }
    F.push({ pts, q, line: 20, vars: { query: `(${x}, ${y})`, total }, msg: `Checked every stored point. Answer: <b>${total}</b> square${total === 1 ? '' : 's'}.` });
    return F;
  }
  const parsePoints = (str) => {
    const parts = String(str).split(';').map((t) => t.trim()).filter(Boolean);
    if (parts.length > 14) throw new Error('Please start with at most 14 points.');
    const cnt = {};
    parts.forEach((p) => {
      const xy = p.split(/[\s,]+/).filter(Boolean);
      if (xy.length !== 2 || !xy.every((t) => /^\d+$/.test(t))) throw new Error(`"${p}" is not a point. Write points like 2,3; 5,3`);
      const [x, y] = xy.map(Number);
      if (x > 9 || y > 9) throw new Error('Please keep coordinates between 0 and 9.');
      cnt[x + ',' + y] = (cnt[x + ',' + y] || 0) + 1;
    });
    return cnt;
  };
  const cntStr = (cnt) => ptsList(cnt).flatMap((p) => Array(p.k).fill(p.x + ',' + p.y)).join('; ');

  DSA.problem({
    slug: 'detect-squares', cat: 'math-geometry', n: 8,
    title: 'Detect Squares', diff: 'Medium', pattern: 'Hash map of points + diagonal corner', chapter: 'hash-tables',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>Build a class with two operations on points in a grid:</p>
<ul><li><code>add(x, y)</code>: store a point (the same point may be added several times).</li>
<li><code>count(x, y)</code>: how many ways can you pick <b>3 stored points</b> that, together with (x, y), make a <b>square</b> with sides parallel to the axes and area above 0?</li></ul>
<p>A point added twice counts as two different choices.</p>`,
        visual(stage) {
          const pts = [{ x: 2, y: 2, k: 1 }, { x: 2, y: 6, k: 1 }, { x: 6, y: 6, k: 1 }, { x: 7, y: 3, k: 1 }];
          DSA.scene(stage, {
            build: () => [
              { pts, msg: 'Four stored points.' },
              { pts, q: { x: 6, y: 2 }, msg: 'Query: count(6, 2).' },
              { pts, q: { x: 6, y: 2 }, marks: { '2,2': 'done', '2,6': 'done', '6,6': 'done' }, square: { x1: 6, y1: 2, x2: 2, y2: 6, cls: 'done' }, msg: 'With (2,2), (2,6), (6,6) it forms one square → <b>1</b>.' },
            ],
            view: (b) => pointView(b),
          });
        },
      },
      {
        title: 'The slow way: try every group of three', tag: 'Idea',
        text: `<p>For a query, try every set of 3 stored points and test if they make a square with q.</p>
<p>With n points that is about n³ / 6 groups: <b>O(n³)</b> per query. With a few thousand points that is billions of checks.</p>`,
        visual(stage) {
          const P = [[2, 2], [2, 6], [6, 6], [7, 3], [4, 5]], q = [6, 2];
          const isSq = (A) => { const all = [q, ...A]; const xs = [...new Set(all.map((p) => p[0]))], ys = [...new Set(all.map((p) => p[1]))]; if (xs.length !== 2 || ys.length !== 2) return false; if (Math.abs(xs[0] - xs[1]) !== Math.abs(ys[0] - ys[1])) return false; return new Set(all.map((p) => p + '')).size === 4; };
          DSA.scene(stage, {
            speed: 650,
            build() {
              const F = [], pts = P.map(([x, y]) => ({ x, y, k: 1 })); let c = 0;
              for (let a = 0; a < 5; a++) for (let b = a + 1; b < 5; b++) for (let d = b + 1; d < 5; d++) {
                c++;
                const ok = isSq([P[a], P[b], P[d]]);
                const mk = {}; [a, b, d].forEach((k) => (mk[P[k] + ''] = ok ? 'done' : 'active'));
                F.push({ pts, q: { x: 6, y: 2 }, marks: mk, square: ok ? { x1: 6, y1: 2, x2: 2, y2: 6, cls: 'done' } : null, vars: { groups: c }, msg: ok ? 'This group makes a square!' : 'Not a square.' });
              }
              F.push({ pts, q: { x: 6, y: 2 }, vars: { groups: c }, msg: `${c} groups for only 5 points. It grows like n³.` });
              return F;
            },
            view: (b) => pointView(b),
          });
        },
      },
      {
        title: 'The key idea: pick the opposite corner', tag: 'Analogy',
        text: `<p>A square is fixed once you know <b>two opposite corners</b>. So for query q, only look for the corner <b>diagonally across</b>: a point p where the sideways distance equals the up/down distance (and is not 0).</p>
<p>Then the other two corners are <b>forced</b>: (q.x, p.y) and (p.x, q.y). Look up how many times each was added in a <b>hash map</b>. Multiply the counts. That is <b>O(n)</b> per query and <b>O(1)</b> per add.</p>`,
        visual(stage) {
          const pts = [{ x: 2, y: 2, k: 1 }, { x: 2, y: 6, k: 2 }, { x: 6, y: 6, k: 1 }, { x: 4, y: 4, k: 1 }];
          DSA.scene(stage, {
            speed: 1700,
            build: () => [
              { pts, q: { x: 6, y: 2 }, msg: 'Query q = (6, 2). Note (2, 6) was added <b>twice</b>.' },
              { pts, q: { x: 6, y: 2 }, marks: { '2,6': 'purple' }, msg: '(2, 6) is 4 left and 4 up: a diagonal corner!' },
              { pts, q: { x: 6, y: 2 }, marks: { '2,6': 'purple', '2,2': 'done', '6,6': 'done' }, square: { x1: 6, y1: 2, x2: 2, y2: 6, cls: 'done' }, msg: 'The other corners must be (6, 6) and (2, 2). Both exist: 2 × 1 × 1 = <b>2</b> squares.' },
              { pts, q: { x: 6, y: 2 }, marks: { '4,4': 'purple' }, ghosts: [[6, 4], [4, 2]], square: { x1: 6, y1: 2, x2: 4, y2: 4, cls: 'no' }, msg: '(4, 4) is also diagonal, but (6, 4) and (4, 2) are missing → 0.' },
            ],
            view: (b) => pointView(b),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>Type x and y, then press <b>Add point</b> or <b>Count squares</b>. <b>Reset</b> loads the starting points from the first box.</p>
<p>For a count, each stored point p is tested: is it diagonal to q? If yes, add <code>count(p) × count(q.x, p.y) × count(p.x, q.y)</code>.</p>
<div class="tip">Try: Count (2, 2), then Add (6, 2) and Count (2, 2) again.</div>`,
        visual(stage) {
          let P = null;
          P = V.player(stage, {
            code: DS_CODE, codeTitle: 'detect_squares.cpp',
            inputs: [{ name: 'pts', label: 'start points', value: '2,2; 2,6; 6,6; 5,2; 5,5; 2,5' }, { name: 'x', label: 'x', value: '2', small: true, numeric: true }, { name: 'y', label: 'y', value: '2', small: true, numeric: true }],
            runLabel: 'Reset',
            hint: 'Coordinates 0–9. Points are written as x,y separated by <b>;</b>',
            parse: (v) => ({ cnt: parsePoints(v.pts), op: null }),
            actions: [
              { label: 'Add point', run(v, prev) { const x = V.parseInt1(v.x, 'x', 0, 9), y = V.parseInt1(v.y, 'y', 0, 9); const d = prev ? V.clone(prev) : { cnt: parsePoints(v.pts) }; if (Object.values(d.cnt).reduce((s, k) => s + k, 0) >= 30) throw new Error('That is plenty of points for the demo. Press Reset to start again.'); d.cnt[x + ',' + y] = (d.cnt[x + ',' + y] || 0) + 1; d.op = { type: 'add', x, y }; return d; } },
              { label: 'Count squares', run(v, prev) { const x = V.parseInt1(v.x, 'x', 0, 9), y = V.parseInt1(v.y, 'y', 0, 9); const d = prev ? V.clone(prev) : { cnt: parsePoints(v.pts) }; d.op = { type: 'count', x, y }; return d; } },
            ],
            build(d) {
              const pts = ptsList(d.cnt);
              if (!d.op) return [{ pts, line: 2, vars: { points: pts.reduce((s, p) => s + p.k, 0) }, msg: 'The stored points (the hash map <b>cnt</b>). Type x, y and press <b>Add point</b> or <b>Count squares</b>.' }];
              const { x, y } = d.op;
              if (d.op.type === 'add') {
                const before = Object.assign({}, d.cnt); before[x + ',' + y]--; if (!before[x + ',' + y]) delete before[x + ',' + y];
                return [
                  { pts: ptsList(before), q: { x, y }, line: 9, vars: { point: `(${x}, ${y})` }, msg: `add(${x}, ${y})…` },
                  { pts, marks: { [x + ',' + y]: 'done' }, line: 10, vars: { point: `(${x}, ${y})`, 'cnt[point]': d.cnt[x + ',' + y] }, msg: `cnt[(${x}, ${y})] is now <b>${d.cnt[x + ',' + y]}</b>. Adding is O(1).` },
                ];
              }
              return countFrames(d.cnt, x, y);
            },
            view: (b) => pointView(b),
            legend: [['active', 'query point q'], ['purple', 'diagonal corner'], ['done', 'corner found'], ['no', 'skipped / missing']],
            random() {
              const s = 1 + Math.floor(Math.random() * 4), x1 = Math.floor(Math.random() * (10 - s)), y1 = Math.floor(Math.random() * (10 - s));
              const cnt = {}; const put = (x, y) => (cnt[x + ',' + y] = (cnt[x + ',' + y] || 0) + 1);
              put(x1, y1 + s); put(x1 + s, y1 + s); put(x1 + s, y1);
              if (Math.random() < 0.5) put(x1 + s, y1);
              for (let k = 0; k < 4; k++) put(Math.floor(Math.random() * 10), Math.floor(Math.random() * 10));
              setTimeout(() => { P.setInput('x', String(x1)); P.setInput('y', String(y1)); }, 0);
              return { pts: cntStr(cnt) };
            },
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'Cost of add and count with n distinct stored points?', options: ['add O(1), count O(n)', 'add O(n), count O(1)', 'both O(n³)', 'both O(log n)'], answer: 0, why: 'add just bumps a counter in the map; count loops over every stored point once.' },
          { q: 'Query (0, 0). Which stored point can be the diagonal corner?', options: ['(3, 0)', '(0, 3)', '(3, 3)', '(2, 3)'], answer: 2, why: 'It must move the same distance sideways and up/down, and not zero: (3, 3).' },
          { q: '(1, 1) was added 2 times, (1, 4) 3 times, (4, 4) once. count(4, 1)?', options: ['1', '3', '5', '6'], answer: 3, why: 'Diagonal corner (1, 4) ×3, other corners (4, 4) ×1 and (1, 1) ×2: 3 × 1 × 2 = 6.' },
        ],
      },
    ],
  });
})();
