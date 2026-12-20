/* Practice — 2-D dynamic programming
   Each DSA.problem() is one small lesson: problem → slow way → key idea → watch it run → check yourself.
   Problem statements, explanations and code are written in our own words. */
(function () {
  /* ---------- small shared helpers (local to this file) ---------- */
  // find the 1-based line of `code` that contains `s` (keeps highlights correct if code changes)
  const lineOf = (code) => {
    const ls = code.replace(/^\n/, '').split('\n');
    return (s) => { const i = ls.findIndex((l) => l.includes(s)); if (i < 0) throw new Error('line not found: ' + s); return i + 1; };
  };
  const copy2 = (g) => g.map((r) => r.slice());
  const table = (R, C, v = null) => Array.from({ length: R }, () => Array(C).fill(v));
  const nums = (n, pre = '') => Array.from({ length: n }, (_, i) => pre + i);
  const EMPTY = '""';
  const prefixLabels = (w) => [EMPTY, ...w.split('')];
  const key = (r, c) => r + ',' + c;
  const TF = (b) => (b ? 'T' : 'F');

  function parseWord(str, name, { max = 6, min = 1, re = /^[a-z]+$/, what = 'lowercase letters a–z' } = {}) {
    const w = String(str).trim();
    if (w.length < min) throw new Error(`Please type ${name} (at least ${min} letter${min > 1 ? 's' : ''}).`);
    if (w.length > max) throw new Error(`Please keep ${name} to at most ${max} characters so the table fits on screen.`);
    if (w && !re.test(w)) throw new Error(`${name} should only use ${what}.`);
    return w;
  }
  const randWord = (len, letters) => Array.from({ length: len }, () => letters[Math.floor(Math.random() * letters.length)]).join('');
  const rint = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1));

  // Count how many times plain recursion (no memory) solves each cell.
  // run(visit) must call visit(r, c) every time the recursion enters state (r, c).
  function callFrames(R, C, rl, cl, run) {
    const cnt = table(R, C, 0);
    const snaps = [];
    let total = 0;
    run((r, c) => { cnt[r][c]++; total++; snaps.push({ g: copy2(cnt), r, c, total }); });
    const show = (g) => g.map((row) => row.map((v) => (v ? v : null)));
    const F = [];
    const K = Math.min(12, snaps.length);
    F.push({ grid: show(table(R, C, 0)), rowLabels: rl, colLabels: cl, vars: { calls: 0 }, msg: 'Each cell will count <b>how many times</b> plain recursion solves that same small question.' });
    for (let k = 1; k <= K; k++) {
      const s = snaps[Math.round((k * snaps.length) / K) - 1];
      F.push({ grid: show(s.g), rowLabels: rl, colLabels: cl, marks: { [key(s.r, s.c)]: 'active' }, vars: { calls: s.total }, msg: `Calls so far: <b>${s.total}</b>.`, wait: 0.6 });
    }
    const marks = {};
    let distinct = 0;
    cnt.forEach((row, r) => row.forEach((v, c) => { if (v) distinct++; if (v > 1) marks[key(r, c)] = 'no'; }));
    F.push({ grid: show(cnt), rowLabels: rl, colLabels: cl, marks, vars: { calls: total, 'different cells': distinct }, msg: `<b>${total}</b> calls for only <b>${distinct}</b> different questions. Red cells were solved again and again: <b>wasted work</b>.`, wait: 2.5 });
    return F;
  }

  // two grids side by side (used by Longest Increasing Path: values + memo)
  function twinGrid(box) {
    const wrap = V.h('div', { style: { display: 'flex', gap: '18px', justifyContent: 'center', flexWrap: 'wrap', alignItems: 'flex-start' } });
    const a = V.h('div'), b = V.h('div');
    wrap.append(a, b);
    box.appendChild(wrap);
    const ga = V.gridView(a), gb = V.gridView(b);
    return {
      update(f) {
        ga.update({ grid: f.mat, marks: f.marks, title: 'the numbers' });
        gb.update({ grid: f.memo, marks: f.marks, title: 'memo: longest path starting here' });
      },
    };
  }

  /* ===================== 1. Unique Paths ===================== */
  const UP_CODE = `
int uniquePaths(int m, int n) {
    // dp[r][c] = number of paths from the start to cell (r, c)
    vector<vector<int>> dp(m, vector<int>(n, 1));  // top row + left column = 1
    for (int r = 1; r < m; r++) {
        for (int c = 1; c < n; c++) {
            // we can only arrive from above or from the left
            dp[r][c] = dp[r - 1][c] + dp[r][c - 1];
        }
    }
    return dp[m - 1][n - 1];
}`;
  function upFrames(R, C) {
    const L = lineOf(UP_CODE), F = [];
    const dp = table(R, C);
    const rl = nums(R, 'r'), cl = nums(C, 'c');
    const fr = (o) => F.push(Object.assign({ grid: copy2(dp), rowLabels: rl, colLabels: cl }, o));
    fr({ line: 1, vars: { m: R, n: C }, msg: `A ${R} × ${C} grid. The robot starts top-left and wants the bottom-right. Each cell will hold <b>how many paths reach it</b>.` });
    const edge = {};
    for (let c = 0; c < C; c++) { dp[0][c] = 1; edge[key(0, c)] = 'purple'; }
    for (let r = 0; r < R; r++) { dp[r][0] = 1; edge[key(r, 0)] = 'purple'; }
    fr({ line: L('vector<vector<int>> dp'), marks: edge, vars: { m: R, n: C }, msg: 'The top row can only be reached by going straight right, and the left column only by going straight down. So they all hold <b>1</b>.' });
    for (let r = 1; r < R; r++) for (let c = 1; c < C; c++) {
      const a = dp[r - 1][c], b = dp[r][c - 1];
      dp[r][c] = a + b;
      fr({ line: L('dp[r][c] ='), marks: { [key(r, c)]: 'active', [key(r - 1, c)]: 'cmp', [key(r, c - 1)]: 'cmp' }, vars: { r, c, above: a, left: b, 'dp[r][c]': a + b }, msg: `Cell (${r}, ${c}): paths from above <b>${a}</b> + paths from the left <b>${b}</b> = <b>${a + b}</b>.`, wait: 0.8 });
    }
    const ans = dp[R - 1][C - 1];
    fr({ line: L('return'), marks: { [key(R - 1, C - 1)]: 'done' }, vars: { answer: ans }, msg: `The goal cell holds <b>${ans}</b>: that is how many different paths there are.`, ans });
    return F;
  }

  DSA.problem({
    slug: 'unique-paths', cat: 'dp-2d', n: 1,
    title: 'Unique Paths', diff: 'Medium', pattern: 'Grid DP: above + left', chapter: 'dynamic-programming',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>A robot stands in the <b>top-left</b> cell of an m × n grid. It may only move <b>right</b> or <b>down</b>. How many different routes take it to the <b>bottom-right</b> cell?</p>
<p>Example: a 2 × 3 grid has <b>3</b> routes: right-right-down, right-down-right, down-right-right.</p>`,
        visual(stage) {
          const g = [['S', '', ''], ['', '', 'E']];
          const path = (cells) => Object.fromEntries(cells.map(([r, c]) => [key(r, c), 'active']));
          DSA.scene(stage, {
            build: () => [
              { grid: g, msg: 'Start at S, finish at E. Only right or down moves.' },
              { grid: g, marks: path([[0, 0], [0, 1], [0, 2], [1, 2]]), msg: 'Route 1: right, right, down.' },
              { grid: g, marks: path([[0, 0], [0, 1], [1, 1], [1, 2]]), msg: 'Route 2: right, down, right.' },
              { grid: g, marks: path([[0, 0], [1, 0], [1, 1], [1, 2]]), msg: 'Route 3: down, right, right. That is all of them → answer <b>3</b>.' },
            ],
            view: (b) => V.gridView(b),
          });
        },
      },
      {
        title: 'The slow way: walk every route', tag: 'Idea',
        text: `<p>Plain recursion: the routes into a cell = routes into the cell above + routes into the cell on the left. Ask both, add.</p>
<p>But the two questions share most of their work. The same cells are solved <b>over and over</b>, and the number of calls grows <b>exponentially</b>.</p>`,
        visual(stage) {
          const R = 4, C = 4;
          DSA.scene(stage, {
            speed: 900,
            build: () => callFrames(R, C, nums(R, 'r'), nums(C, 'c'), (visit) => {
              const go = (r, c) => { visit(r, c); if (r === 0 || c === 0) return 1; return go(r - 1, c) + go(r, c - 1); };
              go(R - 1, C - 1);
            }),
            view: (b) => V.gridView(b),
          });
        },
      },
      {
        title: 'The key idea: you arrive from above or from the left', tag: 'Analogy',
        text: `<p>Think of the grid as city blocks. To step onto a corner, you just came <b>from the north</b> or <b>from the west</b>. Every route to this corner is a route to one of those two corners plus one step.</p>
<p>So <b>paths here = paths above + paths left</b>. Fill the table row by row and every cell needs only two numbers you already wrote down: <b>O(m·n)</b>.</p>`,
        visual(stage) {
          const g0 = [[1, 1, 1], [1, null, null], [1, null, null]];
          DSA.scene(stage, {
            speed: 1700,
            build: () => [
              { grid: g0, rowLabels: nums(3, 'r'), colLabels: nums(3, 'c'), marks: { '0,0': 'purple', '0,1': 'purple', '0,2': 'purple', '1,0': 'purple', '2,0': 'purple' }, msg: 'Edges: only one straight route each → 1.' },
              { grid: [[1, 1, 1], [1, 2, null], [1, null, null]], rowLabels: nums(3, 'r'), colLabels: nums(3, 'c'), marks: { '1,1': 'active', '0,1': 'cmp', '1,0': 'cmp' }, msg: '1 from above + 1 from the left = <b>2</b>.' },
              { grid: [[1, 1, 1], [1, 2, 3], [1, null, null]], rowLabels: nums(3, 'r'), colLabels: nums(3, 'c'), marks: { '1,2': 'active', '0,2': 'cmp', '1,1': 'cmp' }, msg: '1 + 2 = <b>3</b>.' },
              { grid: [[1, 1, 1], [1, 2, 3], [1, 3, 6]], rowLabels: nums(3, 'r'), colLabels: nums(3, 'c'), marks: { '2,2': 'done', '1,2': 'cmp', '2,1': 'cmp' }, msg: '… and the corner gets 3 + 3 = <b>6</b>. No route is ever walked twice.' },
            ],
            view: (b) => V.gridView(b),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>Build a table the size of the grid.</p>
<ol><li>Top row and left column = <b>1</b>.</li><li>Every other cell = <b>cell above + cell to the left</b>.</li><li>The answer is the bottom-right cell.</li></ol>
<p>Try a bigger grid and watch the numbers grow fast.</p>`,
        visual(stage) {
          V.player(stage, {
            code: UP_CODE, codeTitle: 'unique_paths.cpp',
            inputs: [{ name: 'm', label: 'rows m', value: '3', small: true, numeric: true }, { name: 'n', label: 'cols n', value: '5', small: true, numeric: true }],
            hint: 'Rows 1–6, columns 1–7.',
            speed: 1000,
            parse: (v) => ({ m: V.parseInt1(v.m, 'rows', 1, 6), n: V.parseInt1(v.n, 'columns', 1, 7) }),
            build: (d) => upFrames(d.m, d.n),
            view: (b) => V.gridView(b),
            legend: [['active', 'filling now'], ['cmp', 'above and left'], ['purple', 'edge = 1'], ['done', 'answer']],
            random: () => ({ m: String(rint(2, 6)), n: String(rint(2, 7)) }),
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'What is the time and space of the table solution?', options: ['O(m + n) time, O(1) space', 'O(m·n) time, O(m·n) space', 'O(2^(m+n)) time', 'O(m·n·log n) time'], answer: 1, why: 'We fill each of the m·n cells once with O(1) work, and store the whole table. (Keeping just one row gets space down to O(n).)' },
          { q: 'Cell above holds 4, cell to the left holds 6. What goes in this cell?', options: ['6', '24', '10', '11'], answer: 2, why: 'Every route arrives from above or from the left, so we add: 4 + 6 = 10.' },
          { q: 'Why is every cell in the top row 1?', options: ['Because the grid starts at 1', 'The only way to reach it is moving right the whole time', 'It is a rule of C++ vectors', 'They are never used'], answer: 1, why: 'You can never move up or left, so the top row is reached only by a straight run of right moves.' },
        ],
      },
    ],
  });

  /* ===================== 2. Longest Common Subsequence ===================== */
  const LCS_CODE = `
int longestCommonSubsequence(string a, string b) {
    int n = a.size(), m = b.size();
    // dp[i][j] = LCS length of a's first i letters and b's first j letters
    vector<vector<int>> dp(n + 1, vector<int>(m + 1, 0));
    for (int i = 1; i <= n; i++) {
        for (int j = 1; j <= m; j++) {
            if (a[i - 1] == b[j - 1]) {
                dp[i][j] = dp[i - 1][j - 1] + 1;              // same letter: extend
            } else {
                dp[i][j] = max(dp[i - 1][j], dp[i][j - 1]);   // drop a letter
            }
        }
    }
    return dp[n][m];
}`;
  function lcsFrames(a, b) {
    const L = lineOf(LCS_CODE), F = [];
    const n = a.length, m = b.length;
    const dp = table(n + 1, m + 1);
    const rl = prefixLabels(a), cl = prefixLabels(b);
    const fr = (o) => F.push(Object.assign({ grid: copy2(dp), rowLabels: rl, colLabels: cl }, o));
    fr({ line: 1, vars: { a, b }, msg: `Rows are letters of <b>${a}</b>, columns are letters of <b>${b}</b>. Cell (i, j) = longest common subsequence of the first i and first j letters.` });
    for (let i = 0; i <= n; i++) dp[i][0] = 0;
    for (let j = 0; j <= m; j++) dp[0][j] = 0;
    fr({ line: L('vector<vector<int>> dp'), vars: { a, b }, msg: `Row and column ${EMPTY} mean "no letters". Nothing in common with an empty word → <b>0</b>.` });
    for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) {
      const x = a[i - 1], y = b[j - 1];
      if (x === y) {
        dp[i][j] = dp[i - 1][j - 1] + 1;
        fr({ line: [L('dp[i - 1][j - 1] + 1'), L('if (a[i - 1]')], marks: { [key(i, j)]: 'active', [key(i - 1, j - 1)]: 'cmp' }, vars: { i, j, 'a[i-1]': x, 'b[j-1]': y, 'dp[i][j]': dp[i][j] }, msg: `'${x}' = '${y}': a match! Take the diagonal ${dp[i - 1][j - 1]} and add 1 → <b>${dp[i][j]}</b>.`, wait: 0.9 });
      } else {
        const up = dp[i - 1][j], lf = dp[i][j - 1];
        dp[i][j] = Math.max(up, lf);
        fr({ line: L('max(dp[i - 1][j]'), marks: { [key(i, j)]: 'active', [key(i - 1, j)]: 'cmp', [key(i, j - 1)]: 'cmp' }, vars: { i, j, 'a[i-1]': x, 'b[j-1]': y, 'dp[i][j]': dp[i][j] }, msg: `'${x}' ≠ '${y}'. Drop one letter: best of above <b>${up}</b> and left <b>${lf}</b> → <b>${dp[i][j]}</b>.`, wait: 0.7 });
      }
    }
    const ans = dp[n][m];
    // walk back to show one common subsequence
    const marks = {}; let i = n, j = m, word = '';
    while (i > 0 && j > 0) {
      if (a[i - 1] === b[j - 1]) { marks[key(i, j)] = 'done'; word = a[i - 1] + word; i--; j--; }
      else if (dp[i - 1][j] >= dp[i][j - 1]) i--; else j--;
    }
    fr({ line: L('return dp[n][m]'), marks: Object.assign({ [key(n, m)]: 'done' }, marks), vars: { answer: ans, example: word ? '"' + word + '"' : '""' }, msg: `The bottom-right cell says the longest common subsequence has length <b>${ans}</b>${word ? `. The green diagonal steps spell one of them: <b>"${word}"</b>` : ''}.`, ans });
    return F;
  }

  DSA.problem({
    slug: 'lcs', cat: 'dp-2d', n: 2,
    title: 'Longest Common Subsequence', diff: 'Medium', pattern: 'Two-string DP table', chapter: 'dynamic-programming',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>A <b>subsequence</b> keeps some letters of a word, in order, and throws the rest away ("ace" is a subsequence of "trace"). Given two words, how long is the <b>longest subsequence they share</b>?</p>
<p>Example: "trace" and "crate" → <b>3</b>, because both contain r…a…e in that order ("rae"). Nothing longer works: "race" is in "trace" but not in "crate".</p>`,
        visual(stage) {
          const w1 = 'trace'.split(''), w2 = 'crate'.split('');
          DSA.scene(stage, {
            build: () => [
              { arr: w1, msg: 'Word 1: <b>trace</b>' },
              { arr: w2, msg: 'Word 2: <b>crate</b>' },
              { arr: w1, marks: { 1: 'found', 2: 'found', 3: 'no', 4: 'found' }, msg: '"race" is inside "trace"… but "crate" has no c after its a. Too bad.' },
              { arr: w1, marks: { 1: 'found', 2: 'found', 4: 'found' }, msg: 'Keep <b>r, a, e</b> from "trace"…' },
              { arr: w2, marks: { 1: 'found', 2: 'found', 4: 'found' }, msg: '…and "crate" has r, a, e in the same order too. Length <b>3</b> is the answer.' },
            ],
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'The slow way: try every subsequence', tag: 'Idea',
        text: `<p>A word with n letters has <b>2ⁿ</b> subsequences. Listing all of them for both words and comparing is hopeless for long words.</p>
<p>Plain recursion ("letters match? extend : try dropping one letter from either word") is smaller, but still re-solves the same pairs of prefixes many times.</p>`,
        visual(stage) {
          const a = 'trace', b = 'crate';
          DSA.scene(stage, {
            speed: 900,
            build: () => callFrames(a.length + 1, b.length + 1, prefixLabels(a), prefixLabels(b), (visit) => {
              const go = (i, j) => { visit(i, j); if (!i || !j) return 0; if (a[i - 1] === b[j - 1]) return go(i - 1, j - 1) + 1; return Math.max(go(i - 1, j), go(i, j - 1)); };
              go(a.length, b.length);
            }),
            view: (bx) => V.gridView(bx),
          });
        },
      },
      {
        title: 'The key idea: look at the last letters', tag: 'Analogy',
        text: `<p>Compare the <b>last letter</b> of each prefix:</p>
<ul><li><b>Same letter</b>? It can end the common subsequence: answer = (both prefixes without it) + 1. That is the <b>diagonal</b> cell + 1.</li>
<li><b>Different</b>? One of them is useless at the end, so drop it: best of the cell <b>above</b> and the cell to the <b>left</b>.</li></ul>
<p>Each cell is O(1), so the table costs <b>O(n·m)</b>.</p>`,
        visual(stage) {
          const rl = prefixLabels('ab'), cl = prefixLabels('cb');
          DSA.scene(stage, {
            speed: 1800,
            build: () => [
              { grid: [[0, 0, 0], [0, 0, 0], [0, 1, null]], rowLabels: rl, colLabels: cl, msg: 'Words "ab" and "cb". Most cells are already filled.' },
              { grid: [[0, 0, 0], [0, 0, 0], [0, 1, 1]], rowLabels: rl, colLabels: cl, marks: { '2,2': 'active', '1,1': 'cmp' }, msg: 'Last letters b and b are the <b>same</b>: diagonal 0 + 1 = <b>1</b>.' },
              { grid: [[0, 0, 0], [0, 0, 0], [0, 0, 1]], rowLabels: rl, colLabels: cl, marks: { '2,1': 'active', '1,1': 'cmp', '2,0': 'cmp' }, msg: 'Cell ("ab", "c"): b ≠ c, so take the best of above and left.' },
            ],
            view: (b) => V.gridView(b),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>Fill the table row by row. For each cell compare <code>a[i-1]</code> and <code>b[j-1]</code>:</p>
<ol><li>Equal → <b>diagonal + 1</b>.</li><li>Different → <b>max(above, left)</b>.</li></ol>
<p>At the end we walk back along the matches to read one answer word.</p>`,
        visual(stage) {
          V.player(stage, {
            code: LCS_CODE, codeTitle: 'lcs.cpp',
            inputs: [{ name: 'a', label: 'a', value: 'trace', small: true }, { name: 'b', label: 'b', value: 'crate', small: true }],
            hint: 'Two words, 1–6 lowercase letters each.',
            speed: 1000,
            parse: (v) => ({ a: parseWord(v.a, 'word a'), b: parseWord(v.b, 'word b') }),
            build: (d) => lcsFrames(d.a, d.b),
            view: (b) => V.gridView(b),
            legend: [['active', 'filling now'], ['cmp', 'cells it uses'], ['done', 'matches in the answer']],
            random: () => ({ a: randWord(rint(3, 6), 'abcde'), b: randWord(rint(3, 6), 'abcde') }),
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'Time and space for words of length n and m?', options: ['O(n + m) and O(1)', 'O(n·m) and O(n·m)', 'O(2ⁿ) and O(n)', 'O(n log m) and O(m)'], answer: 1, why: 'There are (n+1)(m+1) cells, each filled in O(1). The table takes O(n·m) space (one row is enough if you only need the length).' },
          { q: 'a[i-1] equals b[j-1]. Which cell do we use?', options: ['The one above', 'The one to the left', 'The diagonal (up-left), plus 1', 'The maximum of all three'], answer: 2, why: 'A matching last letter can end the subsequence, so we take the answer without both letters (up-left) and add 1.' },
          { q: 'Why is the first row all zeros?', options: ['It stands for an empty prefix, which shares nothing', 'C++ fills vectors with 0', 'Because the strings start at index 0', 'It is never read'], answer: 0, why: `Row ${EMPTY} means "no letters taken from a". An empty word has nothing in common with anything.` },
        ],
      },
    ],
  });

  /* ===================== 3. Best Time to Buy and Sell Stock with Cooldown ===================== */
  const CD_CODE = `
int maxProfit(vector<int>& prices) {
    int n = prices.size();
    // best profit at the end of day i if we are ...
    vector<int> hold(n), sold(n), rest(n);   // holding / just sold / free
    hold[0] = -prices[0];                    // buy on day 0
    sold[0] = INT_MIN / 2;                   // impossible on day 0
    rest[0] = 0;
    for (int i = 1; i < n; i++) {
        hold[i] = max(hold[i - 1], rest[i - 1] - prices[i]); // keep, or buy today
        sold[i] = hold[i - 1] + prices[i];                   // sell today
        rest[i] = max(rest[i - 1], sold[i - 1]);             // idle or cooldown
    }
    return max(sold[n - 1], rest[n - 1]);
}`;
  function cdFrames(p) {
    const L = lineOf(CD_CODE), F = [];
    const n = p.length;
    const dp = table(3, n);  // rows: hold, sold, rest
    const rl = ['hold', 'sold', 'rest'], cl = p.map((x, i) => `d${i}:${x}`);
    const show = (v) => (v === null ? null : v === -Infinity ? '−∞' : v);
    const fr = (o) => F.push(Object.assign({ grid: dp.map((r) => r.map(show)), rowLabels: rl, colLabels: cl }, o));
    fr({ line: 1, vars: { n }, msg: 'Columns are days (with the price). Three rows: best profit if at the end of the day we <b>hold</b> a share, <b>just sold</b>, or are <b>resting</b> (free to buy).' });
    dp[0][0] = -p[0]; dp[1][0] = -Infinity; dp[2][0] = 0;
    fr({ line: [L('hold[0] ='), L('sold[0] ='), L('rest[0] =')], marks: { '0,0': 'active', '1,0': 'active', '2,0': 'active' }, vars: { 'hold[0]': -p[0], 'sold[0]': '−∞', 'rest[0]': 0 }, msg: `Day 0: holding means we bought for ${p[0]} → <b>${-p[0]}</b>. We can't have sold yet (−∞). Resting → <b>0</b>.` });
    for (let i = 1; i < n; i++) {
      const keep = dp[0][i - 1], buy = dp[2][i - 1] - p[i];
      dp[0][i] = Math.max(keep, buy);
      fr({ line: L('hold[i] ='), marks: { [key(0, i)]: 'active', [key(0, i - 1)]: 'cmp', [key(2, i - 1)]: 'cmp' }, vars: { i, price: p[i], keep, buy, 'hold[i]': dp[0][i] }, msg: `Hold on day ${i}: keep yesterday's share (<b>${keep}</b>) or buy today from rest (${dp[2][i - 1]} − ${p[i]} = <b>${buy}</b>) → <b>${dp[0][i]}</b>.`, wait: 0.9 });
      dp[1][i] = dp[0][i - 1] + p[i];
      fr({ line: L('sold[i] ='), marks: { [key(1, i)]: 'active', [key(0, i - 1)]: 'cmp' }, vars: { i, price: p[i], 'sold[i]': dp[1][i] }, msg: `Sold on day ${i}: we must have held yesterday (${dp[0][i - 1]}) and sell for ${p[i]} → <b>${dp[1][i]}</b>.`, wait: 0.9 });
      const a = dp[2][i - 1], b = dp[1][i - 1];
      dp[2][i] = Math.max(a, b);
      fr({ line: L('rest[i] ='), marks: { [key(2, i)]: 'active', [key(2, i - 1)]: 'cmp', [key(1, i - 1)]: 'cmp' }, vars: { i, 'rest[i]': dp[2][i] }, msg: `Rest on day ${i}: rested yesterday (${show(a)}) or sold yesterday and now cool down (${show(b)}) → <b>${dp[2][i]}</b>.`, wait: 0.9 });
    }
    const ans = Math.max(dp[1][n - 1], dp[2][n - 1]);
    const win = dp[1][n - 1] >= dp[2][n - 1] ? 1 : 2;
    fr({ line: L('return max'), marks: { [key(win, n - 1)]: 'done' }, vars: { answer: ans }, msg: `On the last day we should not still hold a share. Best of sold and rest = <b>${ans}</b>.`, ans });
    return F;
  }
  // all legal plans (for the slow-way scene)
  function allPlans(p) {
    const out = [];
    const go = (i, state, acts, profit) => {   // state: 0 free, 1 holding, 2 cooldown
      if (i === p.length) { out.push({ acts: acts.slice(), profit }); return; }
      acts.push('·'); go(i + 1, state === 2 ? 0 : state, acts, profit); acts.pop();
      if (state === 0) { acts.push('B'); go(i + 1, 1, acts, profit - p[i]); acts.pop(); }
      if (state === 1) { acts.push('S'); go(i + 1, 2, acts, profit + p[i]); acts.pop(); }
    };
    go(0, 0, [], 0);
    return out;
  }

  DSA.problem({
    slug: 'stock-cooldown', cat: 'dp-2d', n: 3,
    title: 'Best Time to Buy and Sell Stock with Cooldown', diff: 'Medium', pattern: 'State machine DP (3 states × days)', chapter: 'dynamic-programming',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>You know a share's price for each day. You may buy and sell <b>as many times as you like</b>, but you hold at most one share, and after you <b>sell</b> you must wait <b>one day</b> before buying again. What is the <b>most profit</b> you can make?</p>
<p>Example: prices <code>[1, 4, 2, 6]</code>. Buy at 1, sell at 4 (+3), rest a day, then you'd want to buy at 2 — but that's the cooldown day. Better: buy 1, sell 6 → <b>5</b>.</p>`,
        visual(stage) {
          const p = [1, 4, 2, 6];
          DSA.scene(stage, {
            build: () => [
              { arr: p, msg: 'Prices for 4 days.' },
              { arr: p, marks: { 0: 'cmp', 1: 'cmp', 2: 'no' }, labels: { 0: ['buy', 'yes'], 1: ['sell', 'yes'], 2: ['wait!', 'no'] }, msg: 'Buy 1, sell 4 (+3)… day 2 is a forced <b>cooldown</b>, so we cannot buy at 2.' },
              { arr: p, marks: { 0: 'done', 3: 'done' }, labels: { 0: ['buy', 'yes'], 3: ['sell', 'yes'] }, msg: 'Best plan: buy at 1, sell at 6 → profit <b>5</b>.' },
            ],
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'The slow way: try every plan', tag: 'Idea',
        text: `<p>Each day you choose: <b>buy</b>, <b>sell</b>, or <b>do nothing</b>. Trying every legal plan means up to about <b>3ⁿ</b> plans — it explodes for a long price list.</p>`,
        visual(stage) {
          const p = [1, 4, 2, 6];
          DSA.scene(stage, {
            speed: 650,
            build() {
              const plans = allPlans(p);
              let best = -Infinity, bi = 0;
              const F = plans.map((pl, k) => {
                if (pl.profit > best) { best = pl.profit; bi = k; }
                const labels = {}, marks = {};
                pl.acts.forEach((a, i) => { if (a !== '·') { labels[i] = [a === 'B' ? 'buy' : 'sell', 'yes']; marks[i] = 'cmp'; } });
                return { arr: p, labels, marks, vars: { plan: k + 1, profit: pl.profit, best }, msg: `Plan ${k + 1}: profit <b>${pl.profit}</b>.` };
              });
              F.push({ arr: p, vars: { plans: plans.length, best }, msg: `${plans.length} plans just for 4 days. The count multiplies with every extra day.`, wait: 2 });
              return F;
            },
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'The key idea: three moods per day', tag: 'Analogy',
        text: `<p>At the end of any day you are in exactly one <b>mood</b>:</p>
<ul><li><b>hold</b>: you own a share. You kept it, or bought today (only allowed if you were <b>resting</b> yesterday).</li>
<li><b>sold</b>: you sold today. You must have <b>held</b> yesterday.</li>
<li><b>rest</b>: no share, free to buy tomorrow. You rested yesterday, or sold yesterday (that's the cooldown).</li></ul>
<p>A table with 3 rows × n days, each cell from yesterday's column: <b>O(n)</b>.</p>`,
        visual(stage) {
          const rl = ['hold', 'sold', 'rest'], cl = ['yesterday', 'today'];
          DSA.scene(stage, {
            speed: 1800,
            build: () => [
              { grid: [['h', '?'], ['s', '?'], ['r', '?']], rowLabels: rl, colLabels: cl, msg: 'Today\'s three numbers come only from yesterday\'s three.' },
              { grid: [['h', '?'], ['s', ''], ['r', '']], rowLabels: rl, colLabels: cl, marks: { '0,1': 'active', '0,0': 'cmp', '2,0': 'cmp' }, msg: '<b>hold</b> today = max(hold yesterday, rest yesterday − price).' },
              { grid: [['h', ''], ['s', '?'], ['r', '']], rowLabels: rl, colLabels: cl, marks: { '1,1': 'active', '0,0': 'cmp' }, msg: '<b>sold</b> today = hold yesterday + price.' },
              { grid: [['h', ''], ['s', ''], ['r', '?']], rowLabels: rl, colLabels: cl, marks: { '2,1': 'active', '1,0': 'cmp', '2,0': 'cmp' }, msg: '<b>rest</b> today = max(rest yesterday, sold yesterday). Selling forces one rest day.' },
            ],
            view: (b) => V.gridView(b),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>Each column is a day. We fill the three moods from yesterday's column:</p>
<ol><li><code>hold = max(hold, rest − price)</code></li><li><code>sold = hold + price</code></li><li><code>rest = max(rest, sold)</code></li></ol>
<p>The answer is the better of <b>sold</b> and <b>rest</b> on the last day.</p>`,
        visual(stage) {
          V.player(stage, {
            code: CD_CODE, codeTitle: 'stock_cooldown.cpp',
            inputs: [{ name: 'p', label: 'prices', value: '2, 5, 1, 3, 7, 4' }],
            hint: '2–8 prices from 0 to 20.',
            speed: 1000,
            parse: (v) => ({ p: V.parseNums(v.p, { min: 2, max: 8, lo: 0, hi: 20 }) }),
            build: (d) => cdFrames(d.p),
            view: (b) => V.gridView(b),
            legend: [['active', 'filling now'], ['cmp', 'yesterday\'s cells it uses'], ['done', 'answer']],
            random: () => ({ p: V.randInts(rint(4, 8), 0, 12).join(', ') }),
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'Time and space of this solution?', options: ['O(n) time, O(n) space (O(1) with three variables)', 'O(n²) time', 'O(3ⁿ) time', 'O(n log n) time'], answer: 0, why: 'Three cells per day, each O(1). Since each column only needs the previous one, three variables are enough.' },
          { q: 'Why can "hold" today only come from "rest" yesterday when we buy?', options: ['Because buying costs money', 'If we sold yesterday we are in cooldown; "rest" means we are free to buy', 'Because hold must be negative', 'It can come from sold too'], answer: 1, why: '"sold" yesterday means today is the cooldown day. Only the "rest" mood allows a purchase.' },
          { q: 'Why is the answer max(sold, rest) and not hold?', options: ['hold is always 0', 'Ending while still holding a share means we paid for it but never cashed in', 'Because of the cooldown', 'It should include hold'], answer: 1, why: 'Holding at the end can never beat not having bought that share at all.' },
        ],
      },
    ],
  });

  /* ===================== 4. Coin Change II ===================== */
  const CC2_CODE = `
int change(int amount, vector<int>& coins) {
    int k = coins.size();
    // dp[i][a] = ways to make amount a using only the first i coin types
    vector<vector<int>> dp(k + 1, vector<int>(amount + 1, 0));
    for (int i = 0; i <= k; i++) dp[i][0] = 1;   // amount 0: take nothing
    for (int i = 1; i <= k; i++) {
        int c = coins[i - 1];
        for (int a = 1; a <= amount; a++) {
            dp[i][a] = dp[i - 1][a];                // never use coin c
            if (a >= c) dp[i][a] += dp[i][a - c];   // use coin c (maybe again)
        }
    }
    return dp[k][amount];
}`;
  function cc2Frames(coins, A) {
    const L = lineOf(CC2_CODE), F = [];
    const k = coins.length;
    const dp = table(k + 1, A + 1);
    const rl = ['{ }'].concat(coins.map((_, i) => '{' + coins.slice(0, i + 1).join(',') + '}'));
    const cl = nums(A + 1);
    const fr = (o) => F.push(Object.assign({ grid: copy2(dp), rowLabels: rl, colLabels: cl }, o));
    fr({ line: 1, vars: { amount: A }, msg: 'Rows: which coin types we may use (one more each row). Columns: amounts 0…' + A + '. Each cell counts the <b>ways</b>.' });
    for (let i = 0; i <= k; i++) dp[i][0] = 1;
    for (let a = 1; a <= A; a++) dp[0][a] = 0;
    const m0 = {}; for (let i = 0; i <= k; i++) m0[key(i, 0)] = 'purple';
    fr({ line: [L('dp[i][0] = 1'), L('vector<vector<int>> dp')], marks: m0, vars: { amount: A }, msg: 'Amount 0 can always be made one way: take <b>no coins</b>. With no coin types, every other amount has <b>0</b> ways.' });
    for (let i = 1; i <= k; i++) {
      const c = coins[i - 1];
      for (let a = 1; a <= A; a++) {
        const skip = dp[i - 1][a];
        const use = a >= c ? dp[i][a - c] : 0;
        dp[i][a] = skip + use;
        const marks = { [key(i, a)]: 'active', [key(i - 1, a)]: 'cmp' };
        if (a >= c) marks[key(i, a - c)] = 'cmp';
        fr({ line: a >= c ? [L('dp[i][a] +='), L('dp[i][a] = dp[i - 1][a]')] : L('dp[i][a] = dp[i - 1][a]'), marks, vars: { coin: c, a, skip, use, 'dp[i][a]': dp[i][a] },
          msg: a >= c ? `Amount ${a}: without coin ${c} → <b>${skip}</b> (above). Using a ${c} leaves ${a - c} → <b>${use}</b> (same row). Total <b>${dp[i][a]}</b>.` : `Amount ${a} is smaller than coin ${c}: copy the cell above → <b>${skip}</b>.`, wait: 0.8 });
      }
    }
    const ans = dp[k][A];
    fr({ line: L('return'), marks: { [key(k, A)]: 'done' }, vars: { answer: ans }, msg: `Using all coin types, amount ${A} can be made in <b>${ans}</b> way${ans === 1 ? '' : 's'}.`, ans });
    return F;
  }

  DSA.problem({
    slug: 'coin-change-ii', cat: 'dp-2d', n: 4,
    title: 'Coin Change II', diff: 'Medium', pattern: 'Unbounded knapsack: count ways', chapter: 'dynamic-programming',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>You have coin types (unlimited of each) and an amount. <b>How many different groups of coins</b> add up to the amount? Order doesn't matter: 1+2 and 2+1 are the <b>same</b> group.</p>
<p>Example: coins <code>{1, 2}</code>, amount 4 → <b>3</b> ways: 1+1+1+1, 1+1+2, 2+2.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            build: () => [
              { buckets: [[]], msg: 'Make 4 with coins 1 and 2.' },
              { buckets: [['1', '1', '1', '1']], marks: { 0: 'active' }, msg: 'Way 1: four 1s.' },
              { buckets: [['1', '1', '1', '1'], ['1', '1', '2']], marks: { 1: 'active' }, msg: 'Way 2: two 1s and a 2.' },
              { buckets: [['1', '1', '1', '1'], ['1', '1', '2'], ['2', '2']], marks: { 2: 'active' }, msg: 'Way 3: two 2s. Answer <b>3</b>.' },
            ],
            view: (b) => V.bucketView(b),
          });
        },
      },
      {
        title: 'The slow way (and a trap)', tag: 'Idea',
        text: `<p>A first try: "pick any coin, then make the rest". That counts <b>orders</b>, so 1+2 and 2+1 get counted twice — wrong answer.</p>
<p>Fixing it by recursion over "how many of each coin" works, but explores a huge tree of choices: <b>exponential</b> time.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1300,
            build: () => [
              { buckets: [['1', '1', '1']], msg: 'Make 3 with coins {1, 2}, picking any coin each time…' },
              { buckets: [['1', '1', '1'], ['1', '2']], msg: 'Pick 1, then 2.' },
              { buckets: [['1', '1', '1'], ['1', '2'], ['2', '1']], marks: { 2: 'no', 1: 'cmp' }, msg: 'Pick 2, then 1 — the <b>same group</b> as 1+2! Counted twice: 3 instead of the right answer 2.' },
            ],
            view: (b) => V.bucketView(b),
          });
        },
      },
      {
        title: 'The key idea: add one coin type at a time', tag: 'Analogy',
        text: `<p>Fill a jar coin type by coin type. Once you move on to 2s you never go back to 1s, so each group is built in only <b>one order</b>.</p>
<p>For each coin c and amount a: <b>ways = (ways without coin c) + (ways to make a − c, still allowed to use c)</b>.</p>
<p>That's the cell <b>above</b> plus the cell <b>c steps to the left</b> in the same row. Table size k × amount → <b>O(k · amount)</b>.</p>`,
        visual(stage) {
          const rl = ['{ }', '{1}', '{1,2}'];
          DSA.scene(stage, {
            speed: 1800,
            build: () => [
              { grid: [[1, 0, 0, 0], [1, 1, 1, 1], [1, 1, null, null]], rowLabels: rl, colLabels: nums(4), msg: 'Only 1s: one way for every amount. Now allow 2s too.' },
              { grid: [[1, 0, 0, 0], [1, 1, 1, 1], [1, 1, 2, null]], rowLabels: rl, colLabels: nums(4), marks: { '2,2': 'active', '1,2': 'cmp', '2,0': 'cmp' }, msg: 'Amount 2: skip the 2 → 1 way; use a 2 → amount 0 → 1 way. <b>2</b>.' },
              { grid: [[1, 0, 0, 0], [1, 1, 1, 1], [1, 1, 2, 2]], rowLabels: rl, colLabels: nums(4), marks: { '2,3': 'done', '1,3': 'cmp', '2,1': 'cmp' }, msg: 'Amount 3: 1 (no 2s) + 1 (a 2 then make 1) = <b>2</b>. No double counting.' },
            ],
            view: (b) => V.gridView(b),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>Row i = "may use the first i coin types". For every amount:</p>
<ol><li>Start with the cell <b>above</b> (don't use the new coin).</li><li>If the coin fits, add the cell <b>coin steps to the left</b> in this row (use it, maybe again).</li></ol>`,
        visual(stage) {
          V.player(stage, {
            code: CC2_CODE, codeTitle: 'coin_change_ii.cpp',
            inputs: [{ name: 'coins', label: 'coins', value: '1, 2, 5' }, { name: 'amt', label: 'amount', value: '7', small: true, numeric: true }],
            hint: 'Up to 4 different coins (1–10), amount 1–10.',
            speed: 900,
            parse(v) {
              const coins = V.parseNums(v.coins, { max: 4, lo: 1, hi: 10, unique: true });
              return { coins: coins.slice().sort((a, b) => a - b), amt: V.parseInt1(v.amt, 'the amount', 1, 10) };
            },
            build: (d) => cc2Frames(d.coins, d.amt),
            view: (b) => V.gridView(b),
            legend: [['active', 'filling now'], ['cmp', 'above (skip) / left (use)'], ['purple', 'amount 0 = 1 way'], ['done', 'answer']],
            random: () => { const s = new Set(); const k = rint(2, 3); while (s.size < k) s.add(rint(1, 6)); return { coins: [...s].join(', '), amt: String(rint(4, 10)) }; },
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'Time and space with k coin types?', options: ['O(k + amount)', 'O(k · amount) time, O(k · amount) space (or O(amount) with one row)', 'O(amount²)', 'O(2^amount)'], answer: 1, why: 'Each of the k × amount cells is O(1). A single 1-D row updated left to right also works.' },
          { q: 'Why does "use the coin" read from the same row, not the row above?', options: ['It is faster', 'Because we may use the same coin again', 'It avoids negative numbers', 'Rows above are empty'], answer: 1, why: 'Staying in row i means coin c is still allowed, so we can take it again and again.' },
          { q: 'Why does going coin type by coin type avoid counting 1+2 and 2+1 twice?', options: ['Coins are sorted', 'Each group is only ever built in one fixed order of coin types', 'Because of the +1', 'It does count them twice'], answer: 1, why: 'All 1s are decided before any 2s, so 2+1 is never built separately from 1+2.' },
        ],
      },
    ],
  });

  /* ===================== 5. Target Sum ===================== */
  const TS_CODE = `
int findTargetSumWays(vector<int>& nums, int target) {
    int total = 0;
    for (int x : nums) total += x;
    if (abs(target) > total) return 0;
    int n = nums.size(), W = 2 * total + 1;      // sums -total..total
    // dp[i][s + total] = ways to reach sum s using the first i numbers
    vector<vector<int>> dp(n + 1, vector<int>(W, 0));
    dp[0][total] = 1;                            // sum 0 before using any number
    for (int i = 1; i <= n; i++) {
        int x = nums[i - 1];
        for (int s = -total; s <= total; s++) {
            int ways = 0;
            if (s - x >= -total) ways += dp[i - 1][s - x + total]; // we used +x
            if (s + x <= total)  ways += dp[i - 1][s + x + total]; // we used -x
            dp[i][s + total] = ways;
        }
    }
    return dp[n][target + total];
}`;
  function tsFrames(nu, target) {
    const L = lineOf(TS_CODE), F = [];
    const T = nu.reduce((a, b) => a + b, 0), n = nu.length, W = 2 * T + 1;
    const rl = ['start'].concat(nu.map((x) => '±' + x));
    const cl = Array.from({ length: W }, (_, k) => String(k - T));
    if (Math.abs(target) > T) {
      return [{ grid: [Array(W).fill(null)], rowLabels: ['start'], colLabels: cl, line: L('abs(target)'), vars: { total: T, target }, msg: `All numbers add up to only ${T}, so ${target} can never be reached. Answer <b>0</b>.`, ans: 0 }];
    }
    const dp = table(n + 1, W);
    const dimZeros = () => { const m = {}; dp.forEach((r, i) => r.forEach((v, c) => { if (v === 0) m[key(i, c)] = 'dim'; })); return m; };
    const fr = (o) => F.push(Object.assign({ grid: copy2(dp), rowLabels: rl, colLabels: cl }, o, { marks: Object.assign(dimZeros(), o.marks || {}) }));
    fr({ line: [L('total += x'), L('int n = nums.size()')], vars: { total: T, target }, msg: `The numbers add up to ${T}, so any signed sum lies between <b>−${T}</b> and <b>${T}</b>. Those are the columns.` });
    for (let c = 0; c < W; c++) dp[0][c] = 0;
    dp[0][T] = 1;
    fr({ line: L('dp[0][total] = 1'), marks: { [key(0, T)]: 'purple' }, vars: { total: T, target }, msg: 'Before using any number the sum is <b>0</b>, reached in exactly 1 way.' });
    for (let i = 1; i <= n; i++) {
      const x = nu[i - 1];
      for (let s = -T; s <= T; s++) {
        let ways = 0; const marks = { [key(i, s + T)]: 'active' }; const parts = [];
        if (s - x >= -T) { const w = dp[i - 1][s - x + T]; ways += w; if (w) { marks[key(i - 1, s - x + T)] = 'cmp'; parts.push(`from ${s - x} adding +${x}: <b>${w}</b>`); } }
        if (s + x <= T) { const w = dp[i - 1][s + x + T]; ways += w; if (w) { marks[key(i - 1, s + x + T)] = 'cmp'; parts.push(`from ${s + x} adding −${x}: <b>${w}</b>`); } }
        dp[i][s + T] = ways;
        if (ways) fr({ line: [L('dp[i][s + total] = ways'), L('we used +x'), L('we used -x')], marks, vars: { i, x, s, 'dp[i][s]': ways }, msg: `Sum ${s} after ±${x}: ${parts.join(', ')} → <b>${ways}</b>.`, wait: 0.8 });
      }
      fr({ line: L('for (int s'), vars: { i, x }, msg: `Row ±${x} done. Every other sum in this row can't be reached (0, faded).`, wait: 0.6 });
    }
    const ans = dp[n][target + T];
    fr({ line: L('return'), marks: { [key(n, target + T)]: 'done' }, vars: { target, answer: ans }, msg: `In the last row, column ${target} holds <b>${ans}</b>: that many sign choices hit the target.`, ans });
    return F;
  }

  DSA.problem({
    slug: 'target-sum', cat: 'dp-2d', n: 5,
    title: 'Target Sum', diff: 'Medium', pattern: 'DP over (index, running sum)', chapter: 'dynamic-programming',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>Put a <b>+</b> or a <b>−</b> in front of every number in a list. In <b>how many ways</b> can you choose the signs so the total equals a target?</p>
<p>Example: <code>[2, 1, 1]</code>, target 2 → <b>2</b> ways: +2 +1 −1 and +2 −1 +1.</p>`,
        visual(stage) {
          const a = [2, 1, 1];
          DSA.scene(stage, {
            build: () => [
              { arr: a, msg: 'Signs to choose for 2, 1, 1. Target: <b>2</b>.' },
              { arr: a, labels: { 0: ['+', 'yes'], 1: ['+', 'yes'], 2: ['−', 'no'] }, marks: { 0: 'done', 1: 'done', 2: 'done' }, msg: '+2 +1 −1 = <b>2</b> ✓' },
              { arr: a, labels: { 0: ['+', 'yes'], 1: ['−', 'no'], 2: ['+', 'yes'] }, marks: { 0: 'done', 1: 'done', 2: 'done' }, msg: '+2 −1 +1 = <b>2</b> ✓. Answer <b>2</b>.' },
            ],
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'The slow way: try every sign pattern', tag: 'Idea',
        text: `<p>Every number has 2 choices, so n numbers have <b>2ⁿ</b> sign patterns. Trying them all is O(2ⁿ): 20 numbers already means a million patterns.</p>`,
        visual(stage) {
          const a = [1, 2, 1, 1], t = 1;
          DSA.scene(stage, {
            speed: 550,
            build() {
              const F = []; let hits = 0;
              for (let mask = 0; mask < 16; mask++) {
                let s = 0; const labels = {}, marks = {};
                a.forEach((x, i) => { const plus = !(mask >> (a.length - 1 - i) & 1); s += plus ? x : -x; labels[i] = [plus ? '+' : '−', plus ? 'yes' : 'no']; });
                const ok = s === t; if (ok) { hits++; a.forEach((_, i) => (marks[i] = 'done')); }
                F.push({ arr: a, labels, marks, vars: { pattern: mask + 1, sum: s, hits }, msg: `Sum = ${s}${ok ? ' = target ✓' : ''}` });
              }
              F.push({ arr: a, vars: { patterns: 16, hits }, msg: `16 patterns for 4 numbers, <b>${hits}</b> hit target ${t}. Double the work for every extra number.`, wait: 2 });
              return F;
            },
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'The key idea: only the running sum matters', tag: 'Analogy',
        text: `<p>Picture walking along a number line: each number moves you <b>left or right</b> by its size. Two different sign histories that land on the same spot will behave the same from now on.</p>
<p>So count, for each step i and each spot s, <b>how many ways land there</b>: <code>ways[i][s] = ways[i−1][s−x] + ways[i−1][s+x]</code>. The table is n × (2·total + 1): <b>O(n · total)</b>.</p>`,
        visual(stage) {
          const cl = ['-3', '-2', '-1', '0', '1', '2', '3'], rl = ['start', '±1', '±2'];
          const Z = (r) => r.map((v) => v);
          DSA.scene(stage, {
            speed: 1800,
            build: () => [
              { grid: [Z([0, 0, 0, 1, 0, 0, 0]), Array(7).fill(null), Array(7).fill(null)], rowLabels: rl, colLabels: cl, marks: { '0,3': 'purple' }, msg: 'Start at 0 with one way.' },
              { grid: [Z([0, 0, 0, 1, 0, 0, 0]), Z([0, 0, 1, 0, 1, 0, 0]), Array(7).fill(null)], rowLabels: rl, colLabels: cl, marks: { '1,2': 'active', '1,4': 'active', '0,3': 'cmp' }, msg: '±1: the one way splits to −1 and +1.' },
              { grid: [Z([0, 0, 0, 1, 0, 0, 0]), Z([0, 0, 1, 0, 1, 0, 0]), Z([1, 0, 1, 0, 1, 0, 1])], rowLabels: rl, colLabels: cl, marks: { '2,0': 'active', '2,2': 'active', '2,4': 'active', '2,6': 'active', '1,2': 'cmp', '1,4': 'cmp' }, msg: '±2: each spot moves 2 left and 2 right. Spots that collide would <b>add</b> their counts.' },
            ],
            view: (b) => V.gridView(b),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>Rows: after using the first i numbers. Columns: the running sum.</p>
<ol><li>Start: sum 0 has 1 way.</li><li>Each new number x: a cell for sum s collects the ways from <b>s − x</b> (we chose +x) and <b>s + x</b> (we chose −x) in the row above.</li></ol>
<p>Faded zeros are sums we can't reach.</p>`,
        visual(stage) {
          V.player(stage, {
            code: TS_CODE, codeTitle: 'target_sum.cpp',
            inputs: [{ name: 'nums', label: 'nums', value: '1, 2, 1, 1' }, { name: 't', label: 'target', value: '1', small: true }],
            hint: '1–5 numbers from 1 to 4, adding up to at most 7.',
            speed: 1000,
            parse(v) {
              const a = V.parseNums(v.nums, { max: 5, lo: 1, hi: 4 });
              if (a.reduce((x, y) => x + y, 0) > 7) throw new Error('Please keep the numbers adding up to at most 7 so the table fits.');
              return { nums: a, t: V.parseInt1(v.t, 'the target', -20, 20) };
            },
            build: (d) => tsFrames(d.nums, d.t),
            view: (b) => V.gridView(b),
            legend: [['active', 'filling now'], ['cmp', 'cells it adds up'], ['purple', 'start'], ['done', 'answer']],
            random() {
              const a = []; let s = 0;
              while (a.length < 5) { const x = rint(1, 3); if (s + x > 7) break; a.push(x); s += x; }
              let t = 0; a.forEach((x) => (t += Math.random() < 0.5 ? x : -x));
              return { nums: a.join(', '), t: String(t) };
            },
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'Time and space if the numbers add up to "total"?', options: ['O(2ⁿ)', 'O(n · total) time and space', 'O(n) time', 'O(total²)'], answer: 1, why: 'There are n + 1 rows and 2·total + 1 columns, each cell O(1). (One row at a time brings space to O(total).)' },
          { q: 'The number is 3 and we fill the cell for sum 1. Which cells above do we add?', options: ['Sum 1 and sum 3', 'Sum −2 and sum 4', 'Sum 0 and sum 2', 'Only sum 4'], answer: 1, why: 'We got here with +3 from −2, or with −3 from 4.' },
          { q: 'Why can we skip everything when |target| > total?', options: ['The table would overflow', 'Even all + signs (or all −) can\'t go that far', 'Because target must be positive', 'We can\'t skip it'], answer: 1, why: 'The biggest possible sum is total and the smallest is −total.' },
        ],
      },
    ],
  });

  /* ===================== 6. Interleaving String ===================== */
  const IL_CODE = `
bool isInterleave(string s1, string s2, string s3) {
    int n = s1.size(), m = s2.size();
    if (n + m != s3.size()) return false;           // lengths must add up
    // dp[i][j]: can s1's first i and s2's first j letters build s3's first i+j?
    vector<vector<bool>> dp(n + 1, vector<bool>(m + 1, false));
    dp[0][0] = true;                                // nothing builds nothing
    for (int i = 0; i <= n; i++) {
        for (int j = 0; j <= m; j++) {
            if (i == 0 && j == 0) continue;
            char want = s3[i + j - 1];                  // the next letter of s3
            bool fromTop  = i > 0 && dp[i - 1][j] && s1[i - 1] == want; // take from s1
            bool fromLeft = j > 0 && dp[i][j - 1] && s2[j - 1] == want; // take from s2
            dp[i][j] = fromTop || fromLeft;
        }
    }
    return dp[n][m];
}`;
  function ilFrames(s1, s2, s3) {
    const L = lineOf(IL_CODE), F = [];
    const n = s1.length, m = s2.length;
    const rl = prefixLabels(s1), cl = prefixLabels(s2);
    if (n + m !== s3.length) {
      return [{ grid: table(n + 1, m + 1), rowLabels: rl, colLabels: cl, line: L('n + m != s3.size()'), vars: { n, m, 's3 length': s3.length }, msg: `s1 and s2 have ${n + m} letters together but s3 has ${s3.length}. They can't match → <b>false</b>.`, ans: false }];
    }
    const dp = table(n + 1, m + 1);
    const dimF = () => { const mk = {}; dp.forEach((r, i) => r.forEach((v, j) => { if (v === 'F') mk[key(i, j)] = 'dim'; })); return mk; };
    const fr = (o) => F.push(Object.assign({ grid: copy2(dp), rowLabels: rl, colLabels: cl }, o, { marks: Object.assign(dimF(), o.marks || {}) }));
    fr({ line: 1, vars: { s3 }, msg: `Rows: letters of <b>${s1}</b>. Columns: letters of <b>${s2}</b>. Cell (i, j) asks: can we build the first i + j letters of <b>${s3}</b>?` });
    dp[0][0] = 'T';
    fr({ line: L('dp[0][0] = true'), marks: { '0,0': 'purple' }, vars: { s3 }, msg: 'Using no letters builds the empty start of s3: <b>T</b> (true).' });
    for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) {
      if (!i && !j) continue;
      const want = s3[i + j - 1];
      const top = i > 0 && dp[i - 1][j] === 'T' && s1[i - 1] === want;
      const left = j > 0 && dp[i][j - 1] === 'T' && s2[j - 1] === want;
      dp[i][j] = TF(top || left);
      const marks = { [key(i, j)]: 'active' };
      if (i > 0) marks[key(i - 1, j)] = 'cmp';
      if (j > 0) marks[key(i, j - 1)] = 'cmp';
      const bits = [];
      if (i > 0) bits.push(`from above (take s1's '${s1[i - 1]}'): ${top ? '<b>yes</b>' : 'no'}`);
      if (j > 0) bits.push(`from the left (take s2's '${s2[j - 1]}'): ${left ? '<b>yes</b>' : 'no'}`);
      fr({ line: [L('dp[i][j] = fromTop'), L('char want')], marks, vars: { i, j, want, fromTop: top, fromLeft: left }, msg: `Next letter of s3 is '<b>${want}</b>'. ${bits.join('; ')} → <b>${dp[i][j]}</b>.`, wait: 0.85 });
    }
    const ans = dp[n][m] === 'T';
    fr({ line: L('return dp[n][m]'), marks: { [key(n, m)]: ans ? 'done' : 'no' }, vars: { answer: ans }, msg: ans ? `The bottom-right cell is <b>T</b>: "${s3}" is an interleaving of "${s1}" and "${s2}".` : `The bottom-right cell is <b>F</b>: "${s3}" can't be made by weaving "${s1}" and "${s2}".`, ans });
    return F;
  }
  function weave(a, b) { let i = 0, j = 0, out = ''; while (i < a.length || j < b.length) { if (j >= b.length || (i < a.length && Math.random() < 0.5)) out += a[i++]; else out += b[j++]; } return out; }

  DSA.problem({
    slug: 'interleaving-string', cat: 'dp-2d', n: 6,
    title: 'Interleaving String', diff: 'Medium', pattern: 'Two-string DP: path through a grid', chapter: 'dynamic-programming',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>You get three words s1, s2, s3. Can s3 be made by <b>weaving</b> s1 and s2 together — taking letters from either one, but keeping each word's own letters <b>in order</b>?</p>
<p>Example: s1 = "tea", s2 = "cup", s3 = "tcueap" → <b>true</b> (t c u e a p: t from s1, c u from s2, e a from s1, p from s2).</p>`,
        visual(stage) {
          const s3 = 'tcueap'.split('');
          const from = [1, 2, 2, 1, 1, 2];
          DSA.scene(stage, {
            speed: 1000,
            build() {
              const F = [{ arr: s3, msg: 'Can "tcueap" be woven from "tea" and "cup"?' }];
              const marks = {}, labels = {};
              from.forEach((w, i) => { marks[i] = w === 1 ? 'cmp' : 'purple'; labels[i] = [w === 1 ? 's1' : 's2', 'yes']; F.push({ arr: s3, marks: Object.assign({}, marks), labels: Object.assign({}, labels), msg: `'${s3[i]}' comes from <b>${w === 1 ? 's1 = tea' : 's2 = cup'}</b>.` }); });
              F.push({ arr: s3, marks, labels, msg: 'Both words used fully and in order → <b>true</b>.', wait: 2 });
              return F;
            },
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'The slow way: try both choices every time', tag: 'Idea',
        text: `<p>At each letter of s3 we may take it from s1 or from s2 (when both fit). Exploring every choice is like a tree that doubles each step: up to <b>2^(n+m)</b> paths.</p>
<p>Many paths arrive at the same "used i of s1, j of s2" spot and redo the same work.</p>`,
        visual(stage) {
          const a = 'aab', b = 'aac', c = 'aaaacb';
          DSA.scene(stage, {
            speed: 900,
            build: () => callFrames(a.length + 1, b.length + 1, prefixLabels(a), prefixLabels(b), (visit) => {
              const go = (i, j) => { visit(i, j); if (i + j === c.length) return true; let ok = false; if (i < a.length && a[i] === c[i + j]) ok = go(i + 1, j) || ok; if (j < b.length && b[j] === c[i + j]) ok = go(i, j + 1) || ok; return ok; };
              go(0, 0);
            }),
            view: (bx) => V.gridView(bx),
          });
        },
      },
      {
        title: 'The key idea: walk down or right', tag: 'Analogy',
        text: `<p>Draw a grid with s1 down the side and s2 across the top. Taking a letter from s1 = one step <b>down</b>; from s2 = one step <b>right</b>. A weave is a path from the top-left to the bottom-right corner.</p>
<p>Cell (i, j) is reachable if we can step in from <b>above</b> (s1[i−1] equals the next s3 letter) or from the <b>left</b> (s2[j−1] equals it). <b>O(n·m)</b> cells.</p>`,
        visual(stage) {
          const rl = prefixLabels('ab'), cl = prefixLabels('c');
          DSA.scene(stage, {
            speed: 1700,
            build: () => [
              { grid: [['T', null], [null, null], [null, null]], rowLabels: rl, colLabels: cl, marks: { '0,0': 'purple' }, msg: 's1 = "ab", s2 = "c", s3 = "acb". Start top-left.' },
              { grid: [['T', null], ['T', null], [null, null]], rowLabels: rl, colLabels: cl, marks: { '1,0': 'active', '0,0': 'cmp' }, msg: 's3[0] = a: step <b>down</b> taking s1\'s a.' },
              { grid: [['T', null], ['T', 'T'], [null, null]], rowLabels: rl, colLabels: cl, marks: { '1,1': 'active', '1,0': 'cmp' }, msg: 's3[1] = c: step <b>right</b> taking s2\'s c.' },
              { grid: [['T', null], ['T', 'T'], [null, 'T']], rowLabels: rl, colLabels: cl, marks: { '2,1': 'done', '1,1': 'cmp' }, msg: 's3[2] = b: step <b>down</b> taking s1\'s b. Reached the corner → true.' },
            ],
            view: (b) => V.gridView(b),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>For each cell, the next letter we need is <code>s3[i + j − 1]</code>. The cell is <b>T</b> if:</p>
<ol><li>the cell above is T and <code>s1[i−1]</code> is that letter, <b>or</b></li><li>the cell to the left is T and <code>s2[j−1]</code> is that letter.</li></ol>
<p>F cells fade out.</p>`,
        visual(stage) {
          V.player(stage, {
            code: IL_CODE, codeTitle: 'interleaving_string.cpp',
            inputs: [{ name: 's1', label: 's1', value: 'tea', small: true }, { name: 's2', label: 's2', value: 'cup', small: true }, { name: 's3', label: 's3', value: 'tcueap', small: true }],
            hint: 's1 and s2: 1–6 lowercase letters. s3: up to 12.',
            speed: 1000,
            parse: (v) => ({ s1: parseWord(v.s1, 's1'), s2: parseWord(v.s2, 's2'), s3: parseWord(v.s3, 's3', { max: 12 }) }),
            build: (d) => ilFrames(d.s1, d.s2, d.s3),
            view: (b) => V.gridView(b),
            legend: [['active', 'filling now'], ['cmp', 'above / left'], ['purple', 'start'], ['done', 'answer']],
            random() {
              const a = randWord(rint(2, 4), 'ab'), b = randWord(rint(2, 4), 'abc');
              let c = weave(a, b);
              if (Math.random() < 0.4) { const arr = c.split(''); const x = rint(0, arr.length - 1), y = rint(0, arr.length - 1); [arr[x], arr[y]] = [arr[y], arr[x]]; c = arr.join(''); }
              return { s1: a, s2: b, s3: c };
            },
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'Time and space for |s1| = n, |s2| = m?', options: ['O(n + m)', 'O(n·m) time and space', 'O(2^(n+m))', 'O(n·m·(n+m))'], answer: 1, why: '(n+1)(m+1) cells, each O(1) work. One row is enough to cut space to O(m).' },
          { q: 'At cell (i, j), which letter of s3 are we trying to place?', options: ['s3[i]', 's3[j]', 's3[i + j − 1]', 's3[i·j]'], answer: 2, why: 'We have used i + j letters in total, so the newest one is at index i + j − 1.' },
          { q: 'What do we check first, before any table?', options: ['That s3 is sorted', 'That |s1| + |s2| equals |s3|', 'That s1 and s2 share no letters', 'Nothing'], answer: 1, why: 'Every letter must be used exactly once, so the lengths have to add up.' },
        ],
      },
    ],
  });

  /* ===================== 7. Longest Increasing Path in a Matrix ===================== */
  const LIP_CODE = `
int R, C;
vector<vector<int>> memo;                       // 0 = not solved yet
int dfs(vector<vector<int>>& g, int r, int c) {
    if (memo[r][c]) return memo[r][c];          // already know it
    int best = 1;                                // the cell on its own
    int dr[4] = {1, -1, 0, 0}, dc[4] = {0, 0, 1, -1};
    for (int k = 0; k < 4; k++) {
        int nr = r + dr[k], nc = c + dc[k];
        if (nr >= 0 && nr < R && nc >= 0 && nc < C && g[nr][nc] > g[r][c])
            best = max(best, 1 + dfs(g, nr, nc));   // step to a bigger neighbour
    }
    return memo[r][c] = best;                    // remember the answer
}
int longestIncreasingPath(vector<vector<int>>& g) {
    R = g.size(); C = g[0].size();
    memo.assign(R, vector<int>(C, 0));
    int ans = 0;
    for (int r = 0; r < R; r++)
        for (int c = 0; c < C; c++)
            ans = max(ans, dfs(g, r, c));        // try starting everywhere
    return ans;
}`;
  function parseMatrix(str) {
    const rows = String(str).split(/[\/;\n]+/).map((r) => r.trim()).filter(Boolean);
    if (!rows.length) throw new Error('Please type a matrix: rows separated by "/", numbers by spaces, e.g. 3 1 / 4 2');
    if (rows.length > 4) throw new Error('Please use at most 4 rows so it fits on screen.');
    const g = rows.map((r) => V.parseNums(r, { max: 4, lo: 0, hi: 99 }));
    if (g.some((r) => r.length !== g[0].length)) throw new Error('Every row needs the same number of values.');
    return g;
  }
  function lipFrames(g) {
    const L = lineOf(LIP_CODE), F = [];
    const R = g.length, C = g[0].length;
    const memo = table(R, C, 0);
    const stack = [];
    const showMemo = () => memo.map((r) => r.map((v) => (v ? v : null)));
    const base = () => { const m = {}; stack.forEach(([r, c]) => (m[key(r, c)] = 'swap')); return m; };
    const fr = (o) => F.push(Object.assign({ mat: g, memo: showMemo() }, o, { marks: Object.assign(base(), o.marks || {}) }));
    let ans = 0;
    fr({ line: L('memo.assign'), vars: { ans: 0 }, msg: 'From each cell we may step <b>up, down, left or right</b> to a <b>bigger</b> number. Memo starts empty.' });
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    function dfs(r, c) {
      if (memo[r][c]) {
        fr({ line: L('if (memo[r][c])'), marks: { [key(r, c)]: 'purple' }, vars: { r, c, 'memo[r][c]': memo[r][c], depth: stack.length }, msg: `(${r}, ${c}) = ${g[r][c]} is already solved: <b>${memo[r][c]}</b>. No need to search again.`, wait: 0.8 });
        return memo[r][c];
      }
      stack.push([r, c]);
      const big = dirs.map(([dr, dc]) => [r + dr, c + dc]).filter(([nr, nc]) => nr >= 0 && nr < R && nc >= 0 && nc < C && g[nr][nc] > g[r][c]);
      const bm = { [key(r, c)]: 'active' }; big.forEach(([nr, nc]) => (bm[key(nr, nc)] = 'cmp'));
      fr({ line: L('int best = 1'), marks: bm, vars: { r, c, value: g[r][c], best: 1, depth: stack.length }, msg: `Solve (${r}, ${c}) = <b>${g[r][c]}</b>. ` + (big.length ? `Bigger neighbours: ${big.map(([nr, nc]) => g[nr][nc]).join(', ')}.` : 'No bigger neighbour: the path is just this cell.'), wait: 0.9 });
      let best = 1;
      for (const [nr, nc] of big) {
        const sub = dfs(nr, nc);
        const was = best; best = Math.max(best, 1 + sub);
        fr({ line: L('best = max(best'), marks: { [key(r, c)]: 'active', [key(nr, nc)]: 'cmp' }, vars: { r, c, best, depth: stack.length }, msg: `Back at ${g[r][c]}: going to ${g[nr][nc]} gives 1 + ${sub} = ${1 + sub}. ${best > was ? `New best <b>${best}</b>.` : `best stays <b>${best}</b>.`}`, wait: 0.8 });
      }
      memo[r][c] = best;
      stack.pop();
      fr({ line: L('return memo[r][c] = best'), marks: { [key(r, c)]: 'done' }, vars: { r, c, 'memo[r][c]': best, depth: stack.length }, msg: `Write <b>${best}</b> into the memo for ${g[r][c]}.`, wait: 0.8 });
      return best;
    }
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
      if (!memo[r][c]) fr({ line: L('ans = max(ans, dfs'), marks: { [key(r, c)]: 'active' }, vars: { r, c, ans }, msg: `Start a search from (${r}, ${c}).`, wait: 0.6 });
      const v = dfs(r, c);
      if (v > ans) { ans = v; fr({ line: L('ans = max(ans, dfs'), marks: { [key(r, c)]: 'done' }, vars: { r, c, ans }, msg: `A path of length <b>${v}</b> starts here: new best answer.`, wait: 0.7 }); }
    }
    // trace one longest path
    let sr = 0, sc = 0;
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) if (memo[r][c] > memo[sr][sc]) { sr = r; sc = c; }
    const marks = {}, path = [];
    let cr = sr, cc = sc;
    while (true) {
      marks[key(cr, cc)] = 'done'; path.push(g[cr][cc]);
      const nx = dirs.map(([dr, dc]) => [cr + dr, cc + dc]).find(([nr, nc]) => nr >= 0 && nr < R && nc >= 0 && nc < C && g[nr][nc] > g[cr][cc] && memo[nr][nc] === memo[cr][cc] - 1);
      if (!nx) break; [cr, cc] = nx;
    }
    fr({ line: L('return ans'), marks, vars: { answer: ans }, msg: `Longest increasing path has length <b>${ans}</b>: ${path.join(' → ')}.`, ans });
    return F;
  }

  DSA.problem({
    slug: 'longest-increasing-path', cat: 'dp-2d', n: 7,
    title: 'Longest Increasing Path in a Matrix', diff: 'Hard', pattern: 'DFS + memo on a grid', chapter: 'dynamic-programming',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>You get a grid of numbers. A path moves <b>up, down, left or right</b> (no diagonals), and every step must go to a <b>strictly bigger</b> number. How many cells long is the <b>longest</b> such path?</p>
<p>Example: in the grid below, <b>1 → 2 → 5 → 6 → 7 → 8</b> is a climb of length <b>6</b>, and nothing is longer.</p>`,
        visual(stage) {
          const g = [[7, 8, 3], [6, 5, 4], [1, 2, 9]];
          const p = [[2, 0], [2, 1], [1, 1], [1, 0], [0, 0], [0, 1]];
          DSA.scene(stage, {
            speed: 1000,
            build() {
              const F = [{ grid: g, msg: 'Climb only to bigger neighbours. How long can a climb be?' }];
              const m = {};
              p.forEach(([r, c], k) => { m[key(r, c)] = 'active'; F.push({ grid: g, marks: Object.assign({}, m), msg: `Step ${k + 1}: <b>${g[r][c]}</b>` }); });
              F.push({ grid: g, marks: Object.fromEntries(p.map(([r, c]) => [key(r, c), 'done'])), msg: '1 → 2 → 5 → 6 → 7 → 8: length <b>6</b>. Spotting the best climb by eye is hard on bigger grids.', wait: 2 });
              return F;
            },
            view: (b) => V.gridView(b),
          });
        },
      },
      {
        title: 'The slow way: search from every cell, forgetting everything', tag: 'Idea',
        text: `<p>Start a search (DFS) from each cell, try every bigger neighbour, and keep the longest. Without memory, the <b>same cells get re-explored</b> from many starts — up to exponential work on bad grids.</p>`,
        visual(stage) {
          const g = [[1, 2, 3], [2, 3, 4], [3, 4, 5]];
          DSA.scene(stage, {
            speed: 900,
            build: () => callFrames(3, 3, nums(3, 'r'), nums(3, 'c'), (visit) => {
              const go = (r, c) => { visit(r, c); let b = 1; [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dr, dc]) => { const nr = r + dr, nc = c + dc; if (nr >= 0 && nr < 3 && nc >= 0 && nc < 3 && g[nr][nc] > g[r][c]) b = Math.max(b, 1 + go(nr, nc)); }); return b; };
              for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) go(r, c);
            }),
            view: (b) => V.gridView(b),
          });
        },
      },
      {
        title: 'The key idea: a cell\'s answer never changes', tag: 'Analogy',
        text: `<p>The longest climb starting at a cell depends only on that cell — not on how you got there (you can never come back down to it). So once you know it, <b>write it on a sticky note</b> (the memo).</p>
<p><code>best(cell) = 1 + max best(bigger neighbour)</code>. Each cell is solved once and looks at 4 neighbours: <b>O(R·C)</b>.</p>
<div class="tip">No "visited" set is needed: the path always goes up, so it can never loop.</div>`,
        visual(stage) {
          const g = [[3, 4], [2, 5]];
          DSA.scene(stage, {
            speed: 1700,
            build: () => [
              { mat: g, memo: [[null, null], [null, null]], msg: 'Empty memo.' },
              { mat: g, memo: [[null, null], [null, 1]], marks: { '1,1': 'done' }, msg: '5 has no bigger neighbour → <b>1</b>.' },
              { mat: g, memo: [[null, 2], [null, 1]], marks: { '0,1': 'done', '1,1': 'cmp' }, msg: '4 → 5: 1 + 1 = <b>2</b>.' },
              { mat: g, memo: [[3, 2], [null, 1]], marks: { '0,0': 'done', '0,1': 'cmp' }, msg: '3 → 4: 1 + 2 = <b>3</b>. We just read 4\'s note.' },
              { mat: g, memo: [[3, 2], [4, 1]], marks: { '1,0': 'done', '0,0': 'purple', '1,1': 'purple' }, msg: '2: neighbours 3 (note says 3) and 5 (note says 1) → 1 + 3 = <b>4</b>. Notes reused, nothing re-searched.' },
            ],
            view: (b) => twinGrid(b),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>Left: the numbers. Right: the memo.</p>
<ol><li>Start a DFS from every cell.</li><li>If the memo already has an answer, use it.</li><li>Otherwise try each bigger neighbour: 1 + its answer. Keep the best and write it down.</li></ol>
<p>Pink cells are the current chain of calls.</p>`,
        visual(stage) {
          V.player(stage, {
            code: LIP_CODE, codeTitle: 'longest_increasing_path.cpp',
            inputs: [{ name: 'g', label: 'grid', value: '7 8 3 / 6 5 4 / 1 2 9' }],
            hint: 'Rows separated by "/", up to 4 × 4, numbers 0–99.',
            speed: 1000,
            parse: (v) => ({ g: parseMatrix(v.g) }),
            build: (d) => lipFrames(d.g),
            view: (b) => twinGrid(b),
            legend: [['active', 'solving now'], ['cmp', 'bigger neighbour'], ['swap', 'waiting on the call stack'], ['purple', 'memo hit'], ['done', 'solved']],
            random: () => { const R = rint(2, 4), C = rint(2, 4); return { g: Array.from({ length: R }, () => V.randInts(C, 1, 20).join(' ')).join(' / ') }; },
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'Time and space with the memo, for an R × C grid?', options: ['O(R·C) time and space', 'O((R·C)²) time', 'O(4^(R·C)) time', 'O(R + C) time'], answer: 0, why: 'Each cell is fully solved once and checks 4 neighbours. The memo and the recursion stack are O(R·C).' },
          { q: 'Why don\'t we need a "visited" set like in a normal DFS?', options: ['The memo replaces it by accident', 'Every step goes to a strictly bigger number, so a path can never return to a cell', 'Because the grid is small', 'We do need one'], answer: 1, why: 'Values strictly increase along a path, so cycles are impossible.' },
          { q: 'A cell\'s bigger neighbours have memo values 2 and 4. What is its value?', options: ['4', '5', '6', '3'], answer: 1, why: '1 (the cell itself) + the best neighbour answer 4 = 5.' },
        ],
      },
    ],
  });

  /* ===================== 8. Distinct Subsequences ===================== */
  const DS_CODE = `
int numDistinct(string s, string t) {
    int n = s.size(), m = t.size();
    // dp[i][j] = ways to pick t's first j letters out of s's first i letters
    vector<vector<long long>> dp(n + 1, vector<long long>(m + 1, 0));
    for (int i = 0; i <= n; i++) dp[i][0] = 1;      // empty t: pick nothing
    for (int i = 1; i <= n; i++) {
        for (int j = 1; j <= m; j++) {
            dp[i][j] = dp[i - 1][j];                  // skip s[i-1]
            if (s[i - 1] == t[j - 1]) {
                dp[i][j] += dp[i - 1][j - 1];         // use s[i-1] as t[j-1]
            }
        }
    }
    return dp[n][m];
}`;
  function dsFrames(s, t) {
    const L = lineOf(DS_CODE), F = [];
    const n = s.length, m = t.length;
    const dp = table(n + 1, m + 1);
    const rl = prefixLabels(s), cl = prefixLabels(t);
    const fr = (o) => F.push(Object.assign({ grid: copy2(dp), rowLabels: rl, colLabels: cl }, o));
    fr({ line: 1, vars: { s, t }, msg: `Rows: letters of <b>${s}</b>. Columns: letters of <b>${t}</b>. Cell (i, j) counts the ways to find t's first j letters inside s's first i letters.` });
    const m0 = {};
    for (let i = 0; i <= n; i++) { dp[i][0] = 1; m0[key(i, 0)] = 'purple'; }
    for (let j = 1; j <= m; j++) dp[0][j] = 0;
    fr({ line: [L('dp[i][0] = 1'), L('vector<vector<long long>>')], marks: m0, vars: { s, t }, msg: 'An empty t can be found in exactly <b>1</b> way (pick nothing). From an empty s, a non-empty t: <b>0</b> ways.' });
    for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) {
      const skip = dp[i - 1][j], match = s[i - 1] === t[j - 1];
      const use = match ? dp[i - 1][j - 1] : 0;
      dp[i][j] = skip + use;
      const marks = { [key(i, j)]: 'active', [key(i - 1, j)]: 'cmp' };
      if (match) marks[key(i - 1, j - 1)] = 'cmp';
      fr({ line: match ? [L('dp[i][j] +='), L('dp[i][j] = dp[i - 1][j]')] : L('dp[i][j] = dp[i - 1][j]'), marks, vars: { i, j, 's[i-1]': s[i - 1], 't[j-1]': t[j - 1], 'dp[i][j]': dp[i][j] },
        msg: match ? `'${s[i - 1]}' = '${t[j - 1]}'. Skip it: <b>${skip}</b> (above) + use it: <b>${use}</b> (diagonal) = <b>${dp[i][j]}</b>.` : `'${s[i - 1]}' ≠ '${t[j - 1]}', so it can't be used here. Copy above → <b>${skip}</b>.`, wait: 0.8 });
    }
    const ans = dp[n][m];
    fr({ line: L('return'), marks: { [key(n, m)]: 'done' }, vars: { answer: ans }, msg: `"${t}" can be picked out of "${s}" in <b>${ans}</b> different way${ans === 1 ? '' : 's'}.`, ans });
    return F;
  }

  DSA.problem({
    slug: 'distinct-subsequences', cat: 'dp-2d', n: 8,
    title: 'Distinct Subsequences', diff: 'Hard', pattern: 'Two-string DP: skip or use', chapter: 'dynamic-programming',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>Given words s and t: in <b>how many ways</b> can you cross out letters of s so that what's left reads exactly t? Two ways are different if they keep different <b>positions</b>.</p>
<p>Example: s = "abab", t = "ab" → <b>3</b> ways (positions 0-1, 0-3, 2-3).</p>`,
        visual(stage) {
          const a = 'abab'.split('');
          DSA.scene(stage, {
            build: () => [
              { arr: a, msg: 'Find "ab" inside "abab", keeping order.' },
              { arr: a, marks: { 0: 'found', 1: 'found' }, msg: 'Way 1: positions 0 and 1.' },
              { arr: a, marks: { 0: 'found', 3: 'found' }, msg: 'Way 2: positions 0 and 3.' },
              { arr: a, marks: { 2: 'found', 3: 'found' }, msg: 'Way 3: positions 2 and 3. Answer <b>3</b>.' },
            ],
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'The slow way: try every choice of positions', tag: 'Idea',
        text: `<p>Every letter of s is either kept or crossed out: <b>2ⁿ</b> choices. Checking each one is far too slow for long words.</p>`,
        visual(stage) {
          const a = 'abab'.split(''), t = 'ab';
          DSA.scene(stage, {
            speed: 650,
            build() {
              const F = []; let hits = 0, tries = 0;
              for (let x = 0; x < a.length; x++) for (let y = x + 1; y < a.length; y++) {
                tries++;
                const ok = a[x] + a[y] === t; if (ok) hits++;
                F.push({ arr: a, marks: { [x]: ok ? 'found' : 'no', [y]: ok ? 'found' : 'no' }, vars: { tried: tries, hits }, msg: `Keep ${x} and ${y}: "${a[x]}${a[y]}"${ok ? ' ✓' : ''}` });
              }
              F.push({ arr: a, vars: { hits }, msg: 'Even only looking at pairs we had to try 6 choices. With all sizes it is 2ⁿ.', wait: 2 });
              return F;
            },
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'The key idea: skip it or use it', tag: 'Analogy',
        text: `<p>Look at the last letter of s's prefix. You can always <b>skip</b> it. If it equals the last letter of t's prefix, you can also <b>use</b> it to finish t.</p>
<p><code>ways[i][j] = ways[i−1][j]</code> (skip) <code>+ ways[i−1][j−1]</code> (use, only if letters match). <b>O(n·m)</b>.</p>`,
        visual(stage) {
          const rl = prefixLabels('aba'), cl = prefixLabels('a');
          DSA.scene(stage, {
            speed: 1700,
            build: () => [
              { grid: [[1, 0], [1, 1], [1, 1], [1, null]], rowLabels: rl, colLabels: cl, msg: 'Count "a" inside "aba".' },
              { grid: [[1, 0], [1, 1], [1, 1], [1, 2]], rowLabels: rl, colLabels: cl, marks: { '3,1': 'done', '2,1': 'cmp', '2,0': 'cmp' }, msg: 'Last \'a\' matches: skip it (1 way) + use it (1 way) = <b>2</b>.' },
            ],
            view: (b) => V.gridView(b),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>Fill row by row:</p>
<ol><li>Column ${EMPTY} is all 1.</li><li>Each cell starts with the cell <b>above</b> (skip s's letter).</li><li>If the letters match, add the <b>diagonal</b> (use it).</li></ol>`,
        visual(stage) {
          V.player(stage, {
            code: DS_CODE, codeTitle: 'distinct_subsequences.cpp',
            inputs: [{ name: 's', label: 's', value: 'banana', small: true }, { name: 't', label: 't', value: 'ban', small: true }],
            hint: 's: 1–6 letters, t: 1–4 letters (lowercase).',
            speed: 900,
            parse: (v) => ({ s: parseWord(v.s, 's'), t: parseWord(v.t, 't', { max: 4 }) }),
            build: (d) => dsFrames(d.s, d.t),
            view: (b) => V.gridView(b),
            legend: [['active', 'filling now'], ['cmp', 'skip (above) / use (diagonal)'], ['purple', 'empty t = 1 way'], ['done', 'answer']],
            random: () => ({ s: randWord(rint(4, 6), 'ab'), t: randWord(rint(2, 3), 'ab') }),
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'Time and space?', options: ['O(2ⁿ)', 'O(n·m) time and space', 'O(n + m)', 'O(n² · m)'], answer: 1, why: 'One O(1) cell per pair of prefix lengths. A single row reversed loop gets space to O(m).' },
          { q: 'Letters differ. What goes in the cell?', options: ['0', 'The cell above', 'The diagonal', 'Above + diagonal'], answer: 1, why: 'A mismatched letter can only be skipped, so we copy the count from above.' },
          { q: 'Why is column "" all 1s?', options: ['Because s is not empty', 'There is exactly one way to build an empty word: keep nothing', 'C++ starts counts at 1', 'It should be 0'], answer: 1, why: 'Crossing out every letter gives the empty word, and that is one way.' },
        ],
      },
    ],
  });

  /* ===================== 9. Edit Distance ===================== */
  const ED_CODE = `
int minDistance(string a, string b) {
    int n = a.size(), m = b.size();
    // dp[i][j] = fewest edits to turn a's first i letters into b's first j
    vector<vector<int>> dp(n + 1, vector<int>(m + 1));
    for (int i = 0; i <= n; i++) dp[i][0] = i;     // delete all i letters
    for (int j = 0; j <= m; j++) dp[0][j] = j;     // insert all j letters
    for (int i = 1; i <= n; i++) {
        for (int j = 1; j <= m; j++) {
            if (a[i - 1] == b[j - 1]) {
                dp[i][j] = dp[i - 1][j - 1];           // same letter: free
            } else {
                dp[i][j] = 1 + min({dp[i - 1][j - 1],  // replace
                                    dp[i - 1][j],      // delete from a
                                    dp[i][j - 1]});    // insert into a
            }
        }
    }
    return dp[n][m];
}`;
  function edFrames(a, b) {
    const L = lineOf(ED_CODE), F = [];
    const n = a.length, m = b.length;
    const dp = table(n + 1, m + 1);
    const rl = prefixLabels(a), cl = prefixLabels(b);
    const fr = (o) => F.push(Object.assign({ grid: copy2(dp), rowLabels: rl, colLabels: cl }, o));
    fr({ line: 1, vars: { a, b }, msg: `Turn <b>${a}</b> (rows) into <b>${b}</b> (columns). Cell (i, j) = fewest edits for the first i letters → the first j letters.` });
    const m0 = {};
    for (let i = 0; i <= n; i++) { dp[i][0] = i; m0[key(i, 0)] = 'purple'; }
    fr({ line: L('dp[i][0] = i'), marks: m0, vars: { a, b }, msg: 'Turning i letters into nothing: <b>delete</b> all i.' });
    const m1 = {};
    for (let j = 0; j <= m; j++) { dp[0][j] = j; m1[key(0, j)] = 'purple'; }
    fr({ line: L('dp[0][j] = j'), marks: m1, vars: { a, b }, msg: 'Turning nothing into j letters: <b>insert</b> all j.' });
    for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) {
      const x = a[i - 1], y = b[j - 1];
      if (x === y) {
        dp[i][j] = dp[i - 1][j - 1];
        fr({ line: [L('dp[i][j] = dp[i - 1][j - 1]'), L('if (a[i - 1]')], marks: { [key(i, j)]: 'active', [key(i - 1, j - 1)]: 'cmp' }, vars: { i, j, 'a[i-1]': x, 'b[j-1]': y, 'dp[i][j]': dp[i][j] }, msg: `'${x}' = '${y}': nothing to fix. Copy the diagonal → <b>${dp[i][j]}</b>.`, wait: 0.8 });
      } else {
        const rep = dp[i - 1][j - 1], del = dp[i - 1][j], ins = dp[i][j - 1];
        const lo = Math.min(rep, del, ins);
        dp[i][j] = 1 + lo;
        const pick = rep === lo ? key(i - 1, j - 1) : del === lo ? key(i - 1, j) : key(i, j - 1);
        const marks = { [key(i, j)]: 'active', [key(i - 1, j - 1)]: 'cmp', [key(i - 1, j)]: 'cmp', [key(i, j - 1)]: 'cmp', [pick]: 'purple' };
        fr({ line: L('dp[i][j] = 1 + min'), marks, vars: { i, j, replace: rep, delete: del, insert: ins, 'dp[i][j]': dp[i][j] }, msg: `'${x}' ≠ '${y}'. Replace ${rep}, delete ${del}, insert ${ins}. Cheapest + 1 = <b>${dp[i][j]}</b>.`, wait: 0.9 });
      }
    }
    const ans = dp[n][m];
    fr({ line: L('return'), marks: { [key(n, m)]: 'done' }, vars: { answer: ans }, msg: `Turning "${a}" into "${b}" takes <b>${ans}</b> edit${ans === 1 ? '' : 's'}.`, ans });
    return F;
  }

  DSA.problem({
    slug: 'edit-distance', cat: 'dp-2d', n: 9,
    title: 'Edit Distance', diff: 'Medium', pattern: 'Two-string DP: replace / delete / insert', chapter: 'dynamic-programming',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>You may <b>insert</b> a letter, <b>delete</b> a letter, or <b>replace</b> a letter, one edit at a time. What is the <b>fewest edits</b> that turn word a into word b?</p>
<p>Example: "dog" → "frog": replace d with f ("fog"), insert r ("frog") → <b>2</b>.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            build: () => [
              { arr: ['d', 'o', 'g'], msg: 'Start: <b>dog</b>. Goal: <b>frog</b>.' },
              { arr: ['f', 'o', 'g'], marks: { 0: 'swap' }, msg: 'Edit 1: <b>replace</b> d with f → fog.' },
              { arr: ['f', 'r', 'o', 'g'], marks: { 1: 'active' }, msg: 'Edit 2: <b>insert</b> r → frog. Answer <b>2</b>.' },
            ],
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'The slow way: try all three edits everywhere', tag: 'Idea',
        text: `<p>Recursion: if the last letters match, skip them; otherwise try replace, delete and insert, and take the best. That's up to <b>3 branches</b> per call — exponential — and the same prefix pairs come up again and again.</p>`,
        visual(stage) {
          const a = 'cat', b = 'act';
          DSA.scene(stage, {
            speed: 900,
            build: () => callFrames(a.length + 1, b.length + 1, prefixLabels(a), prefixLabels(b), (visit) => {
              const go = (i, j) => { visit(i, j); if (!i) return j; if (!j) return i; if (a[i - 1] === b[j - 1]) return go(i - 1, j - 1); return 1 + Math.min(go(i - 1, j - 1), go(i - 1, j), go(i, j - 1)); };
              go(a.length, b.length);
            }),
            view: (bx) => V.gridView(bx),
          });
        },
      },
      {
        title: 'The key idea: fix the last letter', tag: 'Analogy',
        text: `<p>Think of correcting a typo at the <b>end</b> of a word:</p>
<ul><li>Letters match → no edit; answer = the <b>diagonal</b>.</li>
<li><b>Replace</b> the last letter → diagonal + 1.</li>
<li><b>Delete</b> a's last letter → cell <b>above</b> + 1.</li>
<li><b>Insert</b> b's last letter → cell to the <b>left</b> + 1.</li></ul>
<p>Pick the cheapest. Each cell O(1) → <b>O(n·m)</b>.</p>`,
        visual(stage) {
          const rl = prefixLabels('ab'), cl = prefixLabels('ac');
          DSA.scene(stage, {
            speed: 1800,
            build: () => [
              { grid: [[0, 1, 2], [1, 0, 1], [2, 1, null]], rowLabels: rl, colLabels: cl, msg: '"ab" → "ac". Last letters b and c differ.' },
              { grid: [[0, 1, 2], [1, 0, 1], [2, 1, null]], rowLabels: rl, colLabels: cl, marks: { '2,2': 'active', '1,1': 'purple' }, msg: '<b>Replace</b> b with c: diagonal 0 + 1 = 1.' },
              { grid: [[0, 1, 2], [1, 0, 1], [2, 1, null]], rowLabels: rl, colLabels: cl, marks: { '2,2': 'active', '1,2': 'cmp' }, msg: '<b>Delete</b> b: above 1 + 1 = 2.' },
              { grid: [[0, 1, 2], [1, 0, 1], [2, 1, null]], rowLabels: rl, colLabels: cl, marks: { '2,2': 'active', '2,1': 'cmp' }, msg: '<b>Insert</b> c: left 1 + 1 = 2.' },
              { grid: [[0, 1, 2], [1, 0, 1], [2, 1, 1]], rowLabels: rl, colLabels: cl, marks: { '2,2': 'done', '1,1': 'purple' }, msg: 'Cheapest is <b>1</b> (replace).' },
            ],
            view: (b) => V.gridView(b),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>First row and column: insert or delete everything. Then each cell:</p>
<ol><li>Letters equal → <b>copy the diagonal</b>.</li><li>Otherwise → <b>1 + min(diagonal, above, left)</b>.</li></ol>
<p>The purple cell is the cheapest option.</p>`,
        visual(stage) {
          V.player(stage, {
            code: ED_CODE, codeTitle: 'edit_distance.cpp',
            inputs: [{ name: 'a', label: 'a', value: 'break', small: true }, { name: 'b', label: 'b', value: 'bake', small: true }],
            hint: 'Two words, 1–6 lowercase letters each.',
            speed: 1000,
            parse: (v) => ({ a: parseWord(v.a, 'word a'), b: parseWord(v.b, 'word b') }),
            build: (d) => edFrames(d.a, d.b),
            view: (b) => V.gridView(b),
            legend: [['active', 'filling now'], ['cmp', 'options'], ['purple', 'cheapest / base row'], ['done', 'answer']],
            random: () => ({ a: randWord(rint(3, 6), 'abcd'), b: randWord(rint(3, 6), 'abcd') }),
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'Time and space?', options: ['O(n·m) time and space', 'O(3^(n+m)) time', 'O(n + m) time', 'O(n·m·log m) time'], answer: 0, why: '(n+1)(m+1) cells with O(1) work each. Two rows are enough to reduce space to O(m).' },
          { q: 'Which neighbour stands for "delete a letter from a"?', options: ['Diagonal', 'Above (i−1, j)', 'Left (i, j−1)', 'None'], answer: 1, why: 'Deleting a\'s last letter leaves i − 1 letters of a to turn into the same j letters of b.' },
          { q: 'What is dp[3][0]?', options: ['0', '1', '3', 'It depends on the letters'], answer: 2, why: 'Turning 3 letters into an empty word needs 3 deletions.' },
        ],
      },
    ],
  });

  /* ===================== 10. Burst Balloons ===================== */
  const BB_CODE = `
int maxCoins(vector<int>& nums) {
    vector<int> a = {1};                         // pad with a 1 on each side
    for (int x : nums) a.push_back(x);
    a.push_back(1);
    int n = a.size();
    // dp[l][r] = most coins from bursting every balloon strictly between l and r
    vector<vector<int>> dp(n, vector<int>(n, 0));
    for (int len = 2; len < n; len++) {
        for (int l = 0; l + len < n; l++) {
            int r = l + len;
            for (int k = l + 1; k < r; k++) {    // k = the LAST balloon to burst
                int gain = a[l] * a[k] * a[r] + dp[l][k] + dp[k][r];
                dp[l][r] = max(dp[l][r], gain);
            }
        }
    }
    return dp[0][n - 1];
}`;
  function bbFrames(nu) {
    const L = lineOf(BB_CODE), F = [];
    const a = [1].concat(nu, [1]);
    const n = a.length;
    const dp = Array.from({ length: n }, (_, l) => Array.from({ length: n }, (_, r) => (r <= l ? '' : r === l + 1 ? 0 : null)));
    const lab = a.map((v, i) => `${i}:${v}`);
    const fr = (o) => F.push(Object.assign({ grid: copy2(dp), rowLabels: lab, colLabels: lab }, o));
    fr({ line: [L('vector<int> a'), L('a.push_back(1)')], vars: { a: '[' + a.join(', ') + ']' }, msg: `Add a pretend balloon worth <b>1</b> on each end: [${a.join(', ')}]. Labels show index:value.` });
    const z = {}; for (let l = 0; l + 1 < n; l++) z[key(l, l + 1)] = 'purple';
    fr({ line: L('vector<vector<int>> dp'), marks: z, vars: { n }, msg: 'Cell (l, r) = best coins from bursting everything <b>strictly between</b> l and r. Neighbours (r = l + 1) have nothing between them → <b>0</b>.' });
    for (let len = 2; len < n; len++) for (let l = 0; l + len < n; l++) {
      const r = l + len;
      dp[l][r] = 0;
      for (let k = l + 1; k < r; k++) {
        const gain = a[l] * a[k] * a[r] + dp[l][k] + dp[k][r];
        const was = dp[l][r];
        dp[l][r] = Math.max(was, gain);
        fr({ line: [L('int gain'), L('dp[l][r] = max')], marks: { [key(l, r)]: 'active', [key(l, k)]: 'cmp', [key(k, r)]: 'cmp' }, vars: { l, r, k, gain, 'dp[l][r]': dp[l][r] },
          msg: `Between ${l} and ${r}, burst balloon ${k} (worth ${a[k]}) <b>last</b>: ${a[l]}×${a[k]}×${a[r]} = ${a[l] * a[k] * a[r]}, + left part ${dp[l][k]} + right part ${dp[k][r]} = <b>${gain}</b>. ${gain > was ? 'New best.' : 'Not better.'}`, wait: 0.9 });
      }
    }
    const ans = dp[0][n - 1];
    fr({ line: L('return'), marks: { [key(0, n - 1)]: 'done' }, vars: { answer: ans }, msg: `The whole row of balloons sits between the two pretend 1s: cell (0, ${n - 1}) = <b>${ans}</b> coins.`, ans });
    return F;
  }
  // simulate one burst order (for scenes)
  function burstOrder(vals, order) {
    const live = vals.map((v, i) => ({ v, i })); let coins = 0; const steps = [];
    for (const idx of order) {
      const p = live.findIndex((x) => x.i === idx);
      const left = p > 0 ? live[p - 1].v : 1, right = p < live.length - 1 ? live[p + 1].v : 1;
      const got = left * live[p].v * right; coins += got;
      steps.push({ idx, left, mid: live[p].v, right, got, coins });
      live.splice(p, 1);
    }
    return steps;
  }

  DSA.problem({
    slug: 'burst-balloons', cat: 'dp-2d', n: 10,
    title: 'Burst Balloons', diff: 'Hard', pattern: 'Interval DP: choose the last one', chapter: 'dynamic-programming',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>Balloons in a row each have a number. When you burst one, you earn <b>left neighbour × it × right neighbour</b> (a missing neighbour counts as 1). Then the gap closes. In what order should you burst them all to earn the <b>most coins</b>?</p>
<p>Example: <code>[2, 4, 3]</code>. Burst 4 first (2·4·3 = 24), then 2 (1·2·3 = 6), then 3 (1·3·1 = 3) → 33. Best possible is <b>36</b>.</p>`,
        visual(stage) {
          const v = [2, 4, 3];
          DSA.scene(stage, {
            speed: 1500,
            build() {
              const F = [{ arr: v, msg: 'Balloons 2, 4, 3.' }];
              const done = {};
              burstOrder(v, [1, 0, 2]).forEach((s) => { done[s.idx] = 'dim'; F.push({ arr: v, marks: Object.assign({}, done, { [s.idx]: 'active' }), vars: { coins: s.coins }, msg: `Burst ${s.mid}: ${s.left} × ${s.mid} × ${s.right} = <b>${s.got}</b>.` }); });
              F.push({ arr: v, marks: { 0: 'dim', 1: 'dim', 2: 'dim' }, vars: { coins: 33 }, msg: 'Total 33. A different order does better (36) — which one?', wait: 2 });
              return F;
            },
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'The slow way: try every order', tag: 'Idea',
        text: `<p>n balloons can be burst in <b>n!</b> orders (3 balloons: 6 orders; 10 balloons: over 3 million). Trying them all is hopeless.</p>`,
        visual(stage) {
          const v = [2, 4, 3];
          const perms = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
          DSA.scene(stage, {
            speed: 1000,
            build() {
              let best = 0;
              const F = perms.map((p, k) => {
                const st = burstOrder(v, p); const tot = st[st.length - 1].coins; best = Math.max(best, tot);
                const labels = {}; p.forEach((idx, t) => (labels[idx] = ['#' + (t + 1), 'yes']));
                return { arr: v, labels, vars: { order: k + 1, coins: tot, best }, msg: `Order ${p.map((i) => v[i]).join(' → ')}: <b>${tot}</b> coins.` };
              });
              F.push({ arr: v, vars: { best }, msg: `Best of all 6 orders: <b>${best}</b>. Fine for 3 balloons, impossible for 20.`, wait: 2 });
              return F;
            },
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'The key idea: think about the LAST balloon', tag: 'Analogy',
        text: `<p>Thinking "which balloon first?" is messy: after it pops, the neighbours change. Flip it: in a stretch between two walls l and r, pick the balloon k you burst <b>last</b>.</p>
<p>When k goes last, everything else between l and r is gone, so k earns <b>a[l] × a[k] × a[r]</b>. And the parts left and right of k were burst separately — two smaller problems!</p>
<p><code>dp[l][r] = max over k of a[l]·a[k]·a[r] + dp[l][k] + dp[k][r]</code>. That's O(n²) cells × O(n) choices = <b>O(n³)</b>.</p>`,
        visual(stage) {
          const a = [1, 2, 4, 3, 1];
          DSA.scene(stage, {
            speed: 1900,
            build: () => [
              { arr: a, marks: { 0: 'purple', 4: 'purple' }, msg: 'Walls (pretend 1s) at both ends.' },
              { arr: a, marks: { 0: 'purple', 4: 'purple', 2: 'active' }, range: [1, 3], msg: 'Suppose <b>4</b> is burst last. When it pops, only the walls are its neighbours: 1 × 4 × 1.' },
              { arr: a, marks: { 0: 'purple', 4: 'purple', 2: 'active', 1: 'cmp' }, range: [0, 2], msg: 'Before that, balloon 2 was burst between walls 1 and 4: a smaller problem.' },
              { arr: a, marks: { 0: 'purple', 4: 'purple', 2: 'active', 3: 'cmp' }, range: [2, 4], msg: '…and balloon 3 between 4 and 1: another small problem. Solve small stretches first, then bigger ones.' },
            ],
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>Pad the balloons with 1s. Fill the table by <b>stretch length</b>, shortest first. For stretch (l, r), try each k in between as the last balloon:</p>
<p><code>a[l]·a[k]·a[r] + dp[l][k] + dp[k][r]</code></p>
<p>The two blue cells are the smaller stretches it reuses.</p>`,
        visual(stage) {
          V.player(stage, {
            code: BB_CODE, codeTitle: 'burst_balloons.cpp',
            inputs: [{ name: 'b', label: 'balloons', value: '2, 4, 3, 1' }],
            hint: '1–5 balloons, values 1–9.',
            speed: 1100,
            parse: (v) => ({ b: V.parseNums(v.b, { max: 5, lo: 1, hi: 9 }) }),
            build: (d) => bbFrames(d.b),
            view: (b) => V.gridView(b),
            legend: [['active', 'stretch (l, r) now'], ['cmp', 'left and right parts'], ['purple', 'nothing between = 0'], ['done', 'answer']],
            random: () => ({ b: V.randInts(rint(3, 5), 1, 9).join(', ') }),
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'Time and space of the interval DP?', options: ['O(n²) time', 'O(n³) time, O(n²) space', 'O(n!) time', 'O(2ⁿ) time'], answer: 1, why: 'O(n²) stretches, each trying O(n) choices of the last balloon; the table is n × n.' },
          { q: 'Why choose the LAST balloon instead of the first?', options: ['It is the same', 'When k is last, its neighbours are exactly the walls l and r, so the two sides are independent', 'It gives fewer coins', 'To avoid the padding'], answer: 1, why: 'Bursting a balloon first changes everyone\'s neighbours; bursting it last fixes them to the walls.' },
          { q: 'Why fill the table by stretch length?', options: ['To save memory', 'A stretch needs the answers of its shorter sub-stretches first', 'Because r > l', 'Any order works'], answer: 1, why: 'dp[l][k] and dp[k][r] are shorter than (l, r), so they must be computed earlier.' },
        ],
      },
    ],
  });

  /* ===================== 11. Regular Expression Matching ===================== */
  const RE_CODE = `
bool isMatch(string s, string p) {
    int n = s.size(), m = p.size();
    // dp[i][j]: do s's first i letters match p's first j characters?
    vector<vector<bool>> dp(n + 1, vector<bool>(m + 1, false));
    dp[0][0] = true;                                  // empty matches empty
    for (int i = 0; i <= n; i++) {
        for (int j = 1; j <= m; j++) {
            if (p[j - 1] == '*') {
                bool fits = i > 0 && (p[j - 2] == s[i - 1] || p[j - 2] == '.');
                dp[i][j] = dp[i][j - 2]                   // use "x*" zero times
                        || (fits && dp[i - 1][j]);        // or eat one more letter
            } else {
                bool fits = i > 0 && (p[j - 1] == s[i - 1] || p[j - 1] == '.');
                dp[i][j] = fits && dp[i - 1][j - 1];      // one letter matches one
            }
        }
    }
    return dp[n][m];
}`;
  function parsePattern(str) {
    const p = parseWord(str, 'the pattern', { re: /^[a-z.*]+$/, what: 'letters, "." and "*"' });
    if (p[0] === '*') throw new Error('A pattern can\'t start with "*" (it needs a letter before it).');
    if (p.includes('**')) throw new Error('Please don\'t put two "*" in a row.');
    return p;
  }
  function reFrames(s, p) {
    const L = lineOf(RE_CODE), F = [];
    const n = s.length, m = p.length;
    const dp = table(n + 1, m + 1);
    const rl = prefixLabels(s), cl = prefixLabels(p);
    const dimF = () => { const mk = {}; dp.forEach((r, i) => r.forEach((v, j) => { if (v === 'F') mk[key(i, j)] = 'dim'; })); return mk; };
    const fr = (o) => F.push(Object.assign({ grid: copy2(dp), rowLabels: rl, colLabels: cl }, o, { marks: Object.assign(dimF(), o.marks || {}) }));
    fr({ line: 1, vars: { s: s || '""', p }, msg: `Rows: letters of <b>${s || '(empty)'}</b>. Columns: pattern <b>${p}</b>. "." matches any letter; "x*" means zero or more x.` });
    dp[0][0] = 'T';
    for (let i = 1; i <= n; i++) dp[i][0] = 'F';
    fr({ line: L('dp[0][0] = true'), marks: { '0,0': 'purple' }, vars: { s: s || '""', p }, msg: 'Empty text matches empty pattern: <b>T</b>. Non-empty text vs empty pattern: F.' });
    for (let i = 0; i <= n; i++) for (let j = 1; j <= m; j++) {
      const ch = p[j - 1];
      if (ch === '*') {
        const x = p[j - 2];
        const fits = i > 0 && (x === s[i - 1] || x === '.');
        const zero = dp[i][j - 2] === 'T';
        const more = fits && dp[i - 1][j] === 'T';
        dp[i][j] = TF(zero || more);
        const marks = { [key(i, j)]: 'active', [key(i, j - 2)]: 'cmp' };
        if (fits) marks[key(i - 1, j)] = 'cmp';
        fr({ line: [L('dp[i][j] = dp[i][j - 2]'), L('bool fits = i > 0 && (p[j - 2]')], marks, vars: { i, j, 'p[j-1]': '*', zero, fits, 'dp[i][j]': dp[i][j] },
          msg: `"${x}*": use it zero times (2 columns left: ${zero ? '<b>T</b>' : 'F'})` + (i > 0 ? `; or let it eat '${s[i - 1]}' (${fits ? (more ? 'fits, and the row above is <b>T</b>' : 'fits, but the row above is F') : 'doesn\'t fit'})` : '') + ` → <b>${dp[i][j]}</b>.`, wait: 0.9 });
      } else {
        const fits = i > 0 && (ch === s[i - 1] || ch === '.');
        dp[i][j] = TF(fits && dp[i - 1][j - 1] === 'T');
        const marks = { [key(i, j)]: 'active' };
        if (i > 0) marks[key(i - 1, j - 1)] = 'cmp';
        fr({ line: [L('dp[i][j] = fits && dp[i - 1][j - 1]'), L('bool fits = i > 0 && (p[j - 1]')], marks, vars: { i, j, 'p[j-1]': ch, fits, 'dp[i][j]': dp[i][j] },
          msg: i === 0 ? `'${ch}' needs a letter, but the text is empty → <b>F</b>.` : `'${ch}' vs '${s[i - 1]}': ${fits ? 'fits' : 'no fit'}${fits ? `, and the diagonal is ${dp[i - 1][j - 1]}` : ''} → <b>${dp[i][j]}</b>.`, wait: 0.75 });
      }
    }
    const ans = dp[n][m] === 'T';
    fr({ line: L('return dp[n][m]'), marks: { [key(n, m)]: ans ? 'done' : 'no' }, vars: { answer: ans }, msg: ans ? `Bottom-right is <b>T</b>: the pattern matches the whole text.` : `Bottom-right is <b>F</b>: the pattern does not match the whole text.`, ans });
    return F;
  }

  DSA.problem({
    slug: 'regex-matching', cat: 'dp-2d', n: 11,
    title: 'Regular Expression Matching', diff: 'Hard', pattern: 'Two-string DP with a "zero or more" choice', chapter: 'dynamic-programming',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>Check if a pattern matches a <b>whole</b> text. The pattern has letters plus two special symbols:</p>
<ul><li><code>.</code> matches <b>any one letter</b>.</li><li><code>x*</code> matches <b>zero or more</b> copies of the letter before it.</li></ul>
<p>Example: pattern "b.a*" matches "bo", "bxa" and "baaa", but not "ba" (the "." needs a letter).</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1600,
            build: () => [
              { arr: ['b', 'a', 'a', 'a'], msg: 'Text <b>baaa</b>, pattern <b>b.a*</b>.' },
              { arr: ['b', 'a', 'a', 'a'], marks: { 0: 'done' }, labels: { 0: ['b', 'yes'] }, msg: '"b" matches b.' },
              { arr: ['b', 'a', 'a', 'a'], marks: { 0: 'done', 1: 'cmp' }, labels: { 0: ['b', 'yes'], 1: ['.', 'yes'] }, msg: '"." matches any letter: a.' },
              { arr: ['b', 'a', 'a', 'a'], marks: { 0: 'done', 1: 'cmp', 2: 'purple', 3: 'purple' }, labels: { 0: ['b', 'yes'], 1: ['.', 'yes'], 2: ['a*', 'yes'], 3: ['a*', 'yes'] }, msg: '"a*" eats the last two a\'s. Whole text matched → <b>true</b>.' },
            ],
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'The slow way: try every way to use each star', tag: 'Idea',
        text: `<p>Recursion: compare the front, and at every "x*" try both "skip it" and "eat one more letter". Many choices lead to the same (text position, pattern position) pair, which is re-checked again and again — exponential in the worst case.</p>`,
        visual(stage) {
          const s = 'aaaa', p = 'a*a*b';
          DSA.scene(stage, {
            speed: 900,
            build: () => callFrames(s.length + 1, p.length + 1, prefixLabels(s), prefixLabels(p), (visit) => {
              const go = (i, j) => {   // does s[i..] match p[j..]? (visit stored as prefix lengths)
                visit(i, j);
                if (j === p.length) return i === s.length;
                const first = i < s.length && (p[j] === s[i] || p[j] === '.');
                if (j + 1 < p.length && p[j + 1] === '*') { const a = go(i, j + 2); const b = first && go(i + 1, j); return a || b; }
                return first && go(i + 1, j + 1);
              };
              go(0, 0);
            }),
            view: (bx) => V.gridView(bx),
          });
        },
      },
      {
        title: 'The key idea: a star means "skip it" or "one more"', tag: 'Analogy',
        text: `<p>Think of "x*" as a little machine that can be <b>switched off</b> (match nothing) or <b>eat one more x</b> and stay on.</p>
<ul><li><b>Plain letter or "."</b>: it must match the text's last letter, and the rest must match: <b>diagonal</b>.</li>
<li><b>"x*" switched off</b>: ignore the two pattern characters: cell <b>2 to the left</b>.</li>
<li><b>"x*" eats one</b>: if x fits the text's last letter, the star can keep going: cell <b>above</b>.</li></ul>
<p>Each cell O(1) → <b>O(n·m)</b>.</p>`,
        visual(stage) {
          const rl = prefixLabels('aa'), cl = prefixLabels('a*');
          DSA.scene(stage, {
            speed: 1800,
            build: () => [
              { grid: [['T', 'F', 'T'], ['F', 'T', null], ['F', 'F', null]], rowLabels: rl, colLabels: cl, msg: 'Text "aa", pattern "a*". Row "" already says "a*" can match nothing (T).' },
              { grid: [['T', 'F', 'T'], ['F', 'T', 'T'], ['F', 'F', null]], rowLabels: rl, colLabels: cl, marks: { '1,2': 'active', '1,0': 'cmp', '0,2': 'cmp' }, msg: '"a" vs "a*": switched off → F; eat one a → above is T → <b>T</b>.' },
              { grid: [['T', 'F', 'T'], ['F', 'T', 'T'], ['F', 'F', 'T']], rowLabels: rl, colLabels: cl, marks: { '2,2': 'done', '2,0': 'cmp', '1,2': 'cmp' }, msg: '"aa" vs "a*": eat one more a → above is T → <b>T</b>. The star stretched over both letters.' },
            ],
            view: (b) => V.gridView(b),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>Row "" matters here: a pattern like "a*b*" can match empty text. For each cell:</p>
<ol><li><b>"*"</b> → T if 2 columns left is T, <b>or</b> (the letter before * fits and the cell above is T).</li>
<li><b>letter / "."</b> → T if it fits the text letter <b>and</b> the diagonal is T.</li></ol>`,
        visual(stage) {
          V.player(stage, {
            code: RE_CODE, codeTitle: 'regex_matching.cpp',
            inputs: [{ name: 's', label: 'text', value: 'baaa', small: true }, { name: 'p', label: 'pattern', value: 'b.a*', small: true }],
            hint: 'Text: 0–6 lowercase letters. Pattern: up to 6 of a–z, "." and "*".',
            speed: 1000,
            parse: (v) => ({ s: parseWord(v.s, 'the text', { min: 0 }), p: parsePattern(v.p) }),
            build: (d) => reFrames(d.s, d.p),
            view: (b) => V.gridView(b),
            legend: [['active', 'filling now'], ['cmp', 'cells it reads'], ['purple', 'start'], ['done', 'answer']],
            random() {
              const s = randWord(rint(2, 5), 'ab');
              const pieces = ['a', 'b', '.', 'a*', 'b*', '.*'];
              let p = '';
              while (p.length < 2 || (p.length < 5 && Math.random() < 0.7)) { const x = pieces[rint(0, pieces.length - 1)]; if (p.length + x.length <= 6) p += x; else break; }
              return { s, p };
            },
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'Time and space for text length n and pattern length m?', options: ['O(n + m)', 'O(n·m) time and space', 'O(2^m) time', 'O(n·m²) time'], answer: 1, why: 'Each of the (n+1)(m+1) cells is filled in O(1).' },
          { q: 'At a "*" cell, which cell means "use x* zero times"?', options: ['The diagonal', 'The cell above', 'The cell two columns to the left', 'The cell to the left'], answer: 2, why: 'Using x* zero times is like deleting both pattern characters, so we look at j − 2.' },
          { q: 'Does "c*a" match "a"?', options: ['Yes: c* matches zero c\'s, then a matches a', 'No: there is no c', 'Only if "." is used', 'It is an invalid pattern'], answer: 0, why: '"c*" may match nothing at all, leaving "a" to match "a".' },
        ],
      },
    ],
  });
})();
