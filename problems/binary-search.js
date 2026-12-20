/* Practice — Binary search
   Each DSA.problem() is one small lesson: problem → slow way → key idea → watch it run → check yourself.
   Problem statements and explanations are written in our own words. */
(function () {
  const h = V.h;

  // dim every cell outside [lo, hi], then apply extra marks on top
  function dimOut(n, lo, hi, extra) {
    const m = {};
    for (let k = 0; k < n; k++) if (k < lo || k > hi) m[k] = 'dim';
    return Object.assign(m, extra || {});
  }
  const sortedUnique = (n, lo, hi) => {
    const s = new Set();
    while (s.size < n) s.add(lo + Math.floor(Math.random() * (hi - lo + 1)));
    return [...s].sort((a, b) => a - b);
  };
  // hide pointers that walked off either end of the list
  function clean(F) {
    F.forEach((f) => { const n = (f.arr || []).length; for (const k in f.ptrs || {}) if (f.ptrs[k] < 0 || f.ptrs[k] >= n) delete f.ptrs[k]; });
    return F;
  }
  const rotate = (a, r) => a.slice(r).concat(a.slice(0, r));
  // check that nums is a sorted list (no repeats) turned around some point
  function checkRotated(nums) {
    if (new Set(nums).size !== nums.length) throw new Error('Please do not repeat numbers here.');
    let drops = 0;
    for (let i = 0; i < nums.length; i++) if (nums[i] > nums[(i + 1) % nums.length]) drops++;
    if (nums.length > 1 && drops !== 1) throw new Error('This needs a sorted list that was rotated, like 5, 7, 9, 1, 2, 4.');
  }

  /* ===================== 1. Binary Search ===================== */
  const BS_CODE = `
int search(vector<int>& nums, int target) {
    int lo = 0, hi = nums.size() - 1;
    while (lo <= hi) {
        int mid = lo + (hi - lo) / 2;   // the middle (no overflow)
        if (nums[mid] == target) {
            return mid;                 // found it
        } else if (nums[mid] < target) {
            lo = mid + 1;               // answer is to the right
        } else {
            hi = mid - 1;               // answer is to the left
        }
    }
    return -1;                          // not in the list
}`;
  function bsFrames(nums, target) {
    const F = [], n = nums.length;
    let lo = 0, hi = n - 1, guesses = 0;
    F.push({ arr: nums, ptrs: { lo, hi }, range: [lo, hi], vars: { target, lo, hi }, line: 2, msg: `The whole list is still possible. <b>lo = 0</b>, <b>hi = ${hi}</b>.` });
    while (lo <= hi) {
      const mid = lo + Math.floor((hi - lo) / 2);
      guesses++;
      F.push({ arr: nums, ptrs: { lo, mid, hi }, range: [lo, hi], marks: dimOut(n, lo, hi, { [mid]: 'active' }), vars: { target, lo, hi, mid, guesses }, line: 4, msg: `Look in the middle: mid = <b>${mid}</b>, nums[mid] = <b>${nums[mid]}</b>.` });
      if (nums[mid] === target) {
        F.push({ arr: nums, ptrs: { mid }, marks: dimOut(n, mid, mid, { [mid]: 'found' }), vars: { target, mid, guesses }, line: [5, 6], msg: `${nums[mid]} is the target! Return index <b>${mid}</b> after only ${guesses} look${guesses === 1 ? '' : 's'}.` });
        return F;
      }
      if (nums[mid] < target) {
        F.push({ arr: nums, ptrs: { lo, mid, hi }, range: [lo, hi], marks: dimOut(n, lo, hi, { [mid]: 'no' }), vars: { target, lo, hi, mid, guesses }, line: 7, msg: `${nums[mid]} &lt; ${target}. Everything at mid or to its left is too small.` });
        lo = mid + 1;
        F.push({ arr: nums, ptrs: { lo, hi }, range: [lo, hi], marks: dimOut(n, lo, hi), vars: { target, lo, hi, guesses }, line: 8, msg: `Throw away the left part: <b>lo = ${lo}</b>.` });
      } else {
        F.push({ arr: nums, ptrs: { lo, mid, hi }, range: [lo, hi], marks: dimOut(n, lo, hi, { [mid]: 'no' }), vars: { target, lo, hi, mid, guesses }, line: 9, msg: `${nums[mid]} &gt; ${target}. Everything at mid or to its right is too big.` });
        hi = mid - 1;
        F.push({ arr: nums, ptrs: { lo, hi }, range: [lo, hi], marks: dimOut(n, lo, hi), vars: { target, lo, hi, guesses }, line: 10, msg: `Throw away the right part: <b>hi = ${hi}</b>.` });
      }
    }
    F.push({ arr: nums, marks: dimOut(n, 1, 0), vars: { target, lo, hi, guesses }, line: 13, msg: `lo (${lo}) passed hi (${hi}): nothing is left to check. ${target} is not here, so return <b>-1</b>.` });
    return F;
  }

  DSA.problem({
    slug: 'binary-search-basic', cat: 'binary-search', n: 1,
    title: 'Binary Search', diff: 'Easy', pattern: 'Halve the search range', chapter: 'binary-search',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>You get a list of numbers <b>sorted from small to big</b> and a <b>target</b>. Return the index of the target, or <b>-1</b> if it is not there.</p>
<p>The catch: it must be fast, <b>O(log n)</b>.</p>
<p>Example: <code>[2, 5, 8, 12, 16]</code>, target 12 → <b>3</b>. Target 6 → <b>-1</b>.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            build: () => [
              { arr: [2, 5, 8, 12, 16], msg: 'Where is <b>12</b>?' },
              { arr: [2, 5, 8, 12, 16], marks: { 3: 'found' }, ptrs: { ans: 3 }, msg: 'At index <b>3</b>.' },
              { arr: [2, 5, 8, 12, 16], msg: 'Where is <b>6</b>?' },
              { arr: [2, 5, 8, 12, 16], marks: { 0: 'no', 1: 'no', 2: 'no', 3: 'no', 4: 'no' }, msg: 'Not there → return <b>-1</b>.' },
            ],
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'The slow way: check every box', tag: 'Idea',
        text: `<p>Walk from the left and check each number until you find the target.</p>
<p>That is <b>O(n)</b>: with a million numbers you might check a million boxes. It also ignores the best clue we have: the list is <b>sorted</b>.</p>`,
        visual(stage) {
          const arr = [2, 5, 8, 12, 16, 21, 30], t = 21;
          DSA.scene(stage, {
            speed: 650,
            build() {
              const F = [];
              for (let i = 0; i < arr.length; i++) {
                const m = {}; for (let k = 0; k < i; k++) m[k] = 'dim';
                m[i] = arr[i] === t ? 'found' : 'cmp';
                F.push({ arr, ptrs: { i }, marks: m, vars: { target: t, checks: i + 1 }, msg: arr[i] === t ? `Found ${t}, but it took ${i + 1} checks.` : `${arr[i]} is not ${t}. Next.` });
                if (arr[i] === t) break;
              }
              return F;
            },
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'The key idea: guess the middle', tag: 'Analogy',
        text: `<p>Think of the "guess my number from 1 to 100" game. A smart player always guesses the <b>middle</b>. "Too high" or "too low" throws away <b>half</b> of what is left.</p>
<p>Because the list is sorted, one look at the middle tells us which half can hold the target. Halving again and again takes only about <b>log₂ n</b> looks: 20 looks for a million numbers.</p>`,
        visual(stage) {
          const arr = [2, 5, 8, 12, 16, 21, 30];
          DSA.scene(stage, {
            build: () => [
              { arr, ptrs: { lo: 0, hi: 6 }, range: [0, 6], msg: 'Target 21. Anything from index 0 to 6 is possible.' },
              { arr, ptrs: { lo: 0, mid: 3, hi: 6 }, range: [0, 6], marks: { 3: 'no' }, msg: 'Middle is 12. Too small, so the whole left half is out.' },
              { arr, ptrs: { lo: 4, mid: 5, hi: 6 }, range: [4, 6], marks: dimOut(7, 4, 6, { 5: 'found' }), msg: 'Middle of what is left is <b>21</b>. Found it in 2 looks instead of 6.' },
            ],
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>Keep two walls, <code>lo</code> and <code>hi</code>. While there is something between them:</p>
<ol><li>Look at <code>mid</code>.</li><li>Equal → done.</li><li>Too small → move <code>lo</code> past mid. Too big → move <code>hi</code> before mid.</li></ol>
<p>Try a target that is in the list and one that is not.</p>`,
        visual(stage) {
          V.player(stage, {
            code: BS_CODE, codeTitle: 'binary_search.cpp',
            inputs: [{ name: 'nums', label: 'nums (sorted)', value: '3, 7, 11, 15, 19, 24, 28, 33, 40' }, { name: 't', label: 'target', value: '28', small: true }],
            parse: (v) => ({ nums: V.parseNums(v.nums, { sorted: true }), t: V.parseInt1(v.t, 'the target') }),
            build: (d) => clean(bsFrames(d.nums, d.t)),
            view: (b) => V.arrayView(b),
            legend: [['active', 'mid (looking)'], ['no', 'ruled out'], ['found', 'found']],
            random() {
              const a = sortedUnique(9, 1, 60);
              const t = Math.random() < 0.75 ? a[Math.floor(Math.random() * a.length)] : 1 + Math.floor(Math.random() * 60);
              return { nums: a.join(', '), t: String(t) };
            },
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'What are the time and extra space of binary search?', options: ['O(n) time, O(1) space', 'O(log n) time, O(1) space', 'O(log n) time, O(n) space', 'O(1) time, O(1) space'], answer: 1, why: 'Each look halves the range, so about log₂ n looks. We only keep lo, hi and mid: O(1) space.' },
          { q: 'Why write mid = lo + (hi - lo) / 2 instead of (lo + hi) / 2?', options: ['It is faster', 'lo + hi can overflow an int when both are huge', 'It rounds up', 'No reason'], answer: 1, why: 'For very large indexes, lo + hi can go past the biggest int. hi - lo never does.' },
          { q: 'Why is the loop condition lo <= hi and not lo < hi?', options: ['When lo == hi there is still one number left to check', 'To avoid an infinite loop', 'Both are always the same', 'To skip the last number'], answer: 0, why: 'lo == hi means exactly one candidate remains. With lo < hi we would stop without checking it.' },
        ],
      },
    ],
  });

  /* ===================== 2. Search a 2D Matrix ===================== */
  const MAT_CODE = `
bool searchMatrix(vector<vector<int>>& grid, int target) {
    int rows = grid.size(), cols = grid[0].size();
    int lo = 0, hi = rows * cols - 1;      // treat it as one long list
    while (lo <= hi) {
        int mid = lo + (hi - lo) / 2;
        int val = grid[mid / cols][mid % cols];  // list index -> cell
        if (val == target) return true;
        if (val < target) lo = mid + 1;
        else hi = mid - 1;
    }
    return false;
}`;
  function matMarks(R, C, lo, hi, extra) {
    const m = {};
    for (let k = 0; k < R * C; k++) if (k < lo || k > hi) m[Math.floor(k / C) + ',' + (k % C)] = 'dim';
    return Object.assign(m, extra || {});
  }
  function matFrames(grid, target) {
    const R = grid.length, C = grid[0].length, F = [];
    const snap = (o) => Object.assign({ grid, rowLabels: grid.map((_, r) => 'r' + r), colLabels: grid[0].map((_, c) => 'c' + c) }, o);
    let lo = 0, hi = R * C - 1;
    F.push(snap({ vars: { target, rows: R, cols: C, lo, hi }, line: [2, 3], title: `one long list: index 0 … ${hi}`, msg: `Read the grid row by row and it is <b>one sorted list</b> of ${R * C} numbers. lo = 0, hi = ${hi}.` }));
    while (lo <= hi) {
      const mid = lo + Math.floor((hi - lo) / 2), r = Math.floor(mid / C), c = mid % C, val = grid[r][c];
      F.push(snap({ marks: matMarks(R, C, lo, hi, { [r + ',' + c]: 'active' }), vars: { target, lo, hi, mid, 'row = mid / cols': r, 'col = mid % cols': c }, line: [5, 6], title: `list index ${mid} → row ${r}, col ${c}`, msg: `mid = <b>${mid}</b>. Row = ${mid} / ${C} = ${r}, col = ${mid} % ${C} = ${c}. That cell holds <b>${val}</b>.` }));
      if (val === target) {
        F.push(snap({ marks: matMarks(R, C, mid, mid, { [r + ',' + c]: 'done' }), vars: { target, mid, val }, line: 7, title: 'found', msg: `${val} is the target. Return <b>true</b>.` }));
        return F;
      }
      if (val < target) {
        lo = mid + 1;
        F.push(snap({ marks: matMarks(R, C, lo, hi, { [r + ',' + c]: 'no' }), vars: { target, lo, hi, mid, val }, line: 8, title: `still possible: index ${lo} … ${hi}`, msg: `${val} &lt; ${target}: the answer is later in the list. <b>lo = ${lo}</b>.` }));
      } else {
        hi = mid - 1;
        F.push(snap({ marks: matMarks(R, C, lo, hi, { [r + ',' + c]: 'no' }), vars: { target, lo, hi, mid, val }, line: 9, title: `still possible: index ${lo} … ${hi}`, msg: `${val} &gt; ${target}: the answer is earlier in the list. <b>hi = ${hi}</b>.` }));
      }
    }
    F.push(snap({ marks: matMarks(R, C, 1, 0), vars: { target, lo, hi }, line: 11, title: 'nothing left', msg: `lo passed hi. ${target} is not in the grid: return <b>false</b>.` }));
    return F;
  }
  function parseMatrix(s) {
    const rows = String(s).split(';').map((r) => r.trim()).filter(Boolean);
    if (rows.length < 1 || rows.length > 5) throw new Error('Please type 1 to 5 rows, separated by semicolons (;).');
    const g = rows.map((r) => V.parseNums(r, { max: 6 }));
    if (g.some((r) => r.length !== g[0].length)) throw new Error('Every row needs the same number of values.');
    const flat = g.flat();
    for (let i = 1; i < flat.length; i++) if (flat[i] <= flat[i - 1]) throw new Error('Reading row by row, each number must be bigger than the one before.');
    return g;
  }

  DSA.problem({
    slug: 'search-2d-matrix', cat: 'binary-search', n: 2,
    title: 'Search a 2D Matrix', diff: 'Medium', pattern: 'Binary search on a flattened grid', chapter: 'binary-search',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>You get a grid of numbers. Each row is sorted, and each row starts <b>bigger than the row above ends</b>. Is the <b>target</b> somewhere in the grid?</p>
<p>Example: rows <code>[1, 4, 6]</code>, <code>[9, 12, 15]</code>, <code>[20, 22, 30]</code>, target 12 → <b>true</b>. Target 10 → <b>false</b>.</p>`,
        visual(stage) {
          const grid = [[1, 4, 6], [9, 12, 15], [20, 22, 30]];
          DSA.scene(stage, {
            build: () => [
              { grid, msg: 'Each row is sorted, and 9 &gt; 6, 20 &gt; 15. Is <b>12</b> here?' },
              { grid, marks: { '1,1': 'done' }, msg: 'Yes, in row 1 → <b>true</b>.' },
              { grid, marks: { '1,0': 'no', '1,1': 'no' }, msg: '<b>10</b> would sit between 9 and 12, but it is missing → <b>false</b>.' },
            ],
            view: (b) => V.gridView(b),
          });
        },
      },
      {
        title: 'The slow way: scan every cell', tag: 'Idea',
        text: `<p>Check each cell, row by row. With m rows and n columns that is <b>O(m × n)</b>.</p>
<p>It works, but it ignores that the whole grid is sorted.</p>`,
        visual(stage) {
          const grid = [[1, 4, 6], [9, 12, 15], [20, 22, 30]];
          DSA.scene(stage, {
            speed: 550,
            build() {
              const F = [];
              for (let k = 0; k < 9; k++) {
                const m = {}; for (let j = 0; j < k; j++) m[Math.floor(j / 3) + ',' + (j % 3)] = 'dim';
                const r = Math.floor(k / 3), c = k % 3;
                m[r + ',' + c] = grid[r][c] === 22 ? 'done' : 'active';
                F.push({ grid, marks: m, vars: { target: 22, checks: k + 1 }, msg: grid[r][c] === 22 ? `Found 22 after ${k + 1} checks.` : `${grid[r][c]}? No.` });
                if (grid[r][c] === 22) break;
              }
              return F;
            },
            view: (b) => V.gridView(b),
          });
        },
      },
      {
        title: 'The key idea: it is secretly one sorted list', tag: 'Analogy',
        text: `<p>Picture a long sorted list chopped into equal pieces and stacked, like lines of text on a page. Read it line by line and it is <b>one sorted list</b> again.</p>
<p>So run normal binary search on indexes <code>0 … rows×cols−1</code>. To find the cell for list index k: <b>row = k / cols</b>, <b>col = k % cols</b>. Time: <b>O(log(m × n))</b>.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1700,
            build: () => [
              { arr: [1, 4, 6, 9, 12, 15, 20, 22, 30], msg: 'Lay the rows end to end: one sorted list of 9 numbers.' },
              { arr: [1, 4, 6, 9, 12, 15, 20, 22, 30], marks: { 7: 'active' }, ptrs: { k: 7 }, msg: 'List index 7 → row 7 / 3 = <b>2</b>, col 7 % 3 = <b>1</b>. That is grid[2][1] = 22.' },
            ],
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>Binary search over list indexes. Each time, turn <code>mid</code> into a cell with <code>/</code> and <code>%</code>, then compare as usual.</p>
<p>Type rows separated by <b>;</b>. Every number must be bigger than the one before it, reading row by row.</p>`,
        visual(stage) {
          V.player(stage, {
            code: MAT_CODE, codeTitle: 'search_matrix.cpp',
            inputs: [{ name: 'g', label: 'grid', value: '2, 5, 8, 11; 14, 17, 21, 26; 30, 34, 39, 45' }, { name: 't', label: 'target', value: '34', small: true }],
            parse: (v) => ({ g: parseMatrix(v.g), t: V.parseInt1(v.t, 'the target') }),
            build: (d) => matFrames(d.g, d.t),
            view: (b) => V.gridView(b),
            legend: [['active', 'mid cell'], ['no', 'checked, not it'], ['done', 'found']],
            random() {
              const a = sortedUnique(12, 1, 70);
              const g = [a.slice(0, 4), a.slice(4, 8), a.slice(8, 12)];
              const t = Math.random() < 0.75 ? a[Math.floor(Math.random() * 12)] : 1 + Math.floor(Math.random() * 70);
              return { g: g.map((r) => r.join(', ')).join('; '), t: String(t) };
            },
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'The grid has 4 columns. Which cell is list index 9?', options: ['row 2, col 1', 'row 1, col 2', 'row 9, col 0', 'row 2, col 2'], answer: 0, why: 'row = 9 / 4 = 2, col = 9 % 4 = 1.' },
          { q: 'What is the time for an m × n grid?', options: ['O(m × n)', 'O(m + n)', 'O(log(m × n))', 'O(1)'], answer: 2, why: 'It is one binary search over m × n positions.' },
          { q: 'Which rule makes the "one long list" trick work?', options: ['Every column is sorted', 'Each row starts bigger than the row above ends', 'The grid is square', 'There are no negative numbers'], answer: 1, why: 'That rule means reading row by row gives one fully sorted list.' },
        ],
      },
    ],
  });

  /* ===================== 3. Koko Eating Bananas ===================== */
  const KOKO_CODE = `
int minEatingSpeed(vector<int>& piles, int h) {
    int lo = 1, hi = *max_element(piles.begin(), piles.end());
    int ans = hi;                        // max speed always works
    while (lo <= hi) {
        int k = lo + (hi - lo) / 2;      // try this speed
        long hours = 0;
        for (int p : piles)
            hours += (p + k - 1) / k;    // ceil(p / k) hours per pile
        if (hours <= h) {
            ans = k;                     // fast enough: try slower
            hi = k - 1;
        } else {
            lo = k + 1;                  // too slow: eat faster
        }
    }
    return ans;
}`;
  const hoursAt = (piles, k) => piles.reduce((s, p) => s + Math.ceil(p / k), 0);
  function kokoFrames(piles, hrs) {
    const F = [], mx = Math.max(...piles);
    const speeds = Array.from({ length: mx }, (_, i) => i + 1);
    const labels = {}, tested = {};
    let lo = 1, hi = mx, ans = mx;
    const snap = (o) => Object.assign({ arr: speeds, labels: Object.assign({}, labels) }, o);
    const m0 = (extra) => { const m = dimOut(mx, lo - 1, hi - 1); for (const k in tested) m[k] = tested[k]; return Object.assign(m, extra || {}); };
    F.push(snap({ marks: m0(), ptrs: { lo: 0, hi: mx - 1 }, vars: { piles: piles.join(','), h: hrs, lo, hi, ans }, line: [2, 3], msg: `The boxes are possible speeds (bananas per hour). The answer is between <b>1</b> and the biggest pile, <b>${mx}</b>. At speed ${mx}, every pile takes 1 hour, so it surely works.` }));
    while (lo <= hi) {
      const k = lo + Math.floor((hi - lo) / 2);
      const per = piles.map((p) => Math.ceil(p / k));
      const hours = per.reduce((a, b) => a + b, 0);
      F.push(snap({ marks: m0({ [k - 1]: 'active' }), ptrs: { lo: lo - 1, k: k - 1, hi: hi - 1 }, vars: { lo, hi, k, ans }, line: 5, msg: `Try the middle speed <b>k = ${k}</b>.` }));
      labels[k - 1] = [hours + 'h', hours <= hrs ? 'yes' : 'no'];
      F.push(snap({ marks: m0({ [k - 1]: 'active' }), ptrs: { lo: lo - 1, k: k - 1, hi: hi - 1 }, vars: { lo, hi, k, hours, h: hrs, ans }, line: [7, 8], msg: `Hours per pile at speed ${k}: ${piles.map((p, i) => `⌈${p}/${k}⌉=${per[i]}`).join(', ')}. Total <b>${hours}</b> hours.` }));
      if (hours <= hrs) {
        tested[k - 1] = 'yes';
        ans = k;
        F.push(snap({ marks: m0(), ptrs: { lo: lo - 1, k: k - 1, hi: hi - 1 }, vars: { lo, hi, k, hours, h: hrs, ans }, line: [9, 10], msg: `${hours} ≤ ${hrs}: speed ${k} is fast enough. Save <b>ans = ${k}</b>, then see if an even slower speed works.` }));
        hi = k - 1;
        F.push(snap({ marks: m0(), ptrs: { lo: lo - 1, hi: hi - 1 }, vars: { lo, hi, ans }, line: 11, msg: `Only slower speeds are left to try: <b>hi = ${hi}</b>.` }));
      } else {
        tested[k - 1] = 'no';
        F.push(snap({ marks: m0(), ptrs: { lo: lo - 1, k: k - 1, hi: hi - 1 }, vars: { lo, hi, k, hours, h: hrs, ans }, line: 12, msg: `${hours} &gt; ${hrs}: too slow. Every slower speed is too slow as well.` }));
        lo = k + 1;
        F.push(snap({ marks: m0(), ptrs: { lo: Math.min(lo, mx + 1) - 1, hi: hi - 1 }, vars: { lo, hi, ans }, line: 13, msg: `Only faster speeds are left: <b>lo = ${lo}</b>.` }));
      }
    }
    const fm = {}; for (let i = 0; i < mx; i++) fm[i] = 'dim';
    fm[ans - 1] = 'found';
    F.push(snap({ marks: fm, ptrs: { ans: ans - 1 }, vars: { ans, hours: hoursAt(piles, ans), h: hrs }, line: 16, msg: `lo passed hi. The slowest speed that finishes in time is <b>${ans}</b> bananas per hour.` }));
    return F;
  }

  DSA.problem({
    slug: 'koko-bananas', cat: 'binary-search', n: 3,
    title: 'Koko Eating Bananas', diff: 'Medium', pattern: 'Binary search on the answer', chapter: 'binary-search',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>A hungry monkey has some <b>piles of bananas</b> and <b>h hours</b>. Each hour it picks one pile and eats up to <b>k</b> bananas from it (if the pile has fewer, it finishes the pile and rests for the rest of that hour).</p>
<p>Find the <b>smallest speed k</b> that finishes everything within h hours.</p>
<p>Example: piles <code>[3, 6, 7]</code>, h = 6 → <b>3</b>. (1 + 2 + 3 = 6 hours.)</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1700,
            build: () => [
              { arr: [3, 6, 7], msg: 'Three piles, 6 hours. How slowly can it eat?' },
              { arr: [3, 6, 7], labels: { 0: ['2h', 'no'], 1: ['3h', 'no'], 2: ['4h', 'no'] }, vars: { k: 2, hours: 9 }, msg: 'Speed 2: 2 + 3 + 4 = 9 hours. Too slow.' },
              { arr: [3, 6, 7], labels: { 0: ['1h', 'yes'], 1: ['2h', 'yes'], 2: ['3h', 'yes'] }, marks: { 0: 'done', 1: 'done', 2: 'done' }, vars: { k: 3, hours: 6 }, msg: 'Speed 3: 1 + 2 + 3 = 6 hours. Just in time → answer <b>3</b>.' },
            ],
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'The slow way: try speed 1, 2, 3…', tag: 'Idea',
        text: `<p>Try k = 1, then 2, then 3… and stop at the first speed that fits in h hours.</p>
<p>If the biggest pile is M, that is up to M tries, each costing n work: <b>O(n × M)</b>. With a pile of a billion bananas, that is hopeless.</p>`,
        visual(stage) {
          const piles = [3, 6, 7], hh = 6;
          DSA.scene(stage, {
            speed: 900,
            build() {
              const F = [], arr = [1, 2, 3, 4, 5, 6, 7], m = {};
              for (let k = 1; k <= 7; k++) {
                const t = hoursAt(piles, k);
                m[k - 1] = t <= hh ? 'found' : 'no';
                F.push({ arr, marks: Object.assign({}, m), ptrs: { k: k - 1 }, vars: { hours: t, h: hh }, msg: `Speed ${k}: ${t} hours. ${t <= hh ? 'Fits! But we tried every speed one by one.' : 'Too slow.'}` });
                if (t <= hh) break;
              }
              return F;
            },
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'The key idea: binary search the speed', tag: 'Analogy',
        text: `<p>Line up all speeds 1, 2, 3, … M. Slow speeds fail, fast speeds work, and once a speed works, <b>every faster speed works too</b>. The answers look like:</p>
<p><code>NO NO NO YES YES YES YES</code></p>
<p>We want the <b>first YES</b>. That is a sorted pattern, so binary search finds it in <b>log M</b> tries. Total: <b>O(n log M)</b>.</p>
<div class="tip">This is called "binary search on the answer". Look for it whenever bigger values make a yes/no test easier to pass.</div>`,
        visual(stage) {
          const arr = [1, 2, 3, 4, 5, 6, 7];
          DSA.scene(stage, {
            speed: 1500,
            build: () => [
              { arr, labels: { 0: ['NO', 'no'], 1: ['NO', 'no'], 2: ['YES', 'yes'], 3: ['YES', 'yes'], 4: ['YES', 'yes'], 5: ['YES', 'yes'], 6: ['YES', 'yes'] }, msg: 'Piles [3, 6, 7], 6 hours. Does each speed fit? NO … then YES forever.' },
              { arr, labels: { 3: ['YES', 'yes'] }, marks: { 3: 'active' }, ptrs: { k: 3 }, msg: 'Ask the middle (4): YES. The first YES is 4 or to its left.' },
              { arr, labels: { 1: ['NO', 'no'], 3: ['YES', 'yes'] }, marks: { 1: 'active', 4: 'dim', 5: 'dim', 6: 'dim' }, ptrs: { k: 1 }, msg: 'Ask 2: NO. The first YES is to its right.' },
              { arr, labels: { 1: ['NO', 'no'], 2: ['YES', 'yes'], 3: ['YES', 'yes'] }, marks: { 2: 'found', 0: 'dim', 1: 'dim', 4: 'dim', 5: 'dim', 6: 'dim' }, ptrs: { ans: 2 }, msg: 'Ask 3: YES, and 2 was NO. So <b>3</b> is the first YES. Only 3 questions.' },
            ],
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>Binary search over speeds <code>1 … max(piles)</code>. For each middle speed k:</p>
<ol><li>Add up <code>⌈pile / k⌉</code> hours for every pile.</li><li>Fits in h → save k as the answer and try slower.</li><li>Too slow → try faster.</li></ol>
<p>The label under a speed is its total hours.</p>`,
        visual(stage) {
          V.player(stage, {
            code: KOKO_CODE, codeTitle: 'koko.cpp',
            inputs: [{ name: 'piles', label: 'piles', value: '4, 11, 7, 15' }, { name: 'h', label: 'h (hours)', value: '8', small: true }],
            parse(v) {
              const piles = V.parseNums(v.piles, { max: 6, lo: 1, hi: 24 });
              const hh = V.parseInt1(v.h, 'h', 1, 99);
              if (hh < piles.length) throw new Error(`Each pile needs at least one hour, so h must be at least ${piles.length}.`);
              return { piles, h: hh };
            },
            build: (d) => clean(kokoFrames(d.piles, d.h)),
            view: (b) => V.arrayView(b, { cellW: 36, gap: 5 }),
            legend: [['active', 'speed being tried'], ['yes', 'fast enough'], ['no', 'too slow'], ['found', 'answer']],
            random() {
              const piles = V.randInts(4, 2, 20);
              const hh = piles.length + Math.floor(Math.random() * 7);
              return { piles: piles.join(', '), h: String(hh) };
            },
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'Piles [5, 9] at speed 4. How many hours?', options: ['3', '4', '5', '14'], answer: 2, why: '⌈5/4⌉ = 2 and ⌈9/4⌉ = 3, so 5 hours.' },
          { q: 'Why can we binary search over the speeds?', options: ['The piles are sorted', 'If a speed works, every faster speed works too', 'Speeds are small', 'h is always even'], answer: 1, why: 'The yes/no answers form NO…NO YES…YES, which is sorted, so we can search for the first YES.' },
          { q: 'What is the total time? (n piles, biggest pile M)', options: ['O(n)', 'O(n × M)', 'O(n log M)', 'O(log n)'], answer: 2, why: 'About log M speeds are tried, and each try sums over n piles.' },
        ],
      },
    ],
  });

  /* ===================== 4. Find Minimum in Rotated Sorted Array ===================== */
  const MIN_CODE = `
int findMin(vector<int>& nums) {
    int lo = 0, hi = nums.size() - 1;
    while (lo < hi) {
        int mid = lo + (hi - lo) / 2;
        if (nums[mid] > nums[hi]) {
            lo = mid + 1;   // the drop is to the right of mid
        } else {
            hi = mid;       // mid itself could be the minimum
        }
    }
    return nums[lo];        // lo == hi: the smallest number
}`;
  function minFrames(nums) {
    const F = [], n = nums.length;
    let lo = 0, hi = n - 1;
    F.push({ arr: nums, ptrs: { lo, hi }, range: [lo, hi], vars: { lo, hi }, line: 2, msg: 'The smallest number is somewhere between lo and hi.' });
    while (lo < hi) {
      const mid = lo + Math.floor((hi - lo) / 2);
      F.push({ arr: nums, ptrs: { lo, mid, hi }, range: [lo, hi], marks: dimOut(n, lo, hi, { [mid]: 'active', [hi]: 'cmp' }), vars: { lo, hi, mid }, line: [4, 5], msg: `mid = ${mid}. Compare nums[mid] = <b>${nums[mid]}</b> with nums[hi] = <b>${nums[hi]}</b>.` });
      if (nums[mid] > nums[hi]) {
        F.push({ arr: nums, ptrs: { lo, mid, hi }, range: [lo, hi], marks: dimOut(n, lo, hi, { [mid]: 'no' }), vars: { lo, hi, mid }, line: 5, msg: `${nums[mid]} &gt; ${nums[hi]}: going right from mid, the numbers must <b>drop</b> somewhere. The minimum is right after that drop, so it is to the right of mid.` });
        lo = mid + 1;
        F.push({ arr: nums, ptrs: { lo, hi }, range: [lo, hi], marks: dimOut(n, lo, hi), vars: { lo, hi }, line: 6, msg: `<b>lo = ${lo}</b>.` });
      } else {
        F.push({ arr: nums, ptrs: { lo, mid, hi }, range: [lo, hi], marks: dimOut(n, lo, hi, { [mid]: 'yes' }), vars: { lo, hi, mid }, line: 7, msg: `${nums[mid]} &lt; ${nums[hi]}: from mid to hi the numbers only go up. So nothing right of mid is the minimum, but <b>mid itself might be</b>.` });
        hi = mid;
        F.push({ arr: nums, ptrs: { lo, hi }, range: [lo, hi], marks: dimOut(n, lo, hi), vars: { lo, hi }, line: 8, msg: `<b>hi = ${hi}</b> (keep mid).` });
      }
    }
    F.push({ arr: nums, ptrs: { lo }, marks: dimOut(n, lo, lo, { [lo]: 'found' }), vars: { lo, hi, answer: nums[lo] }, line: 11, msg: `lo and hi meet at index ${lo}. The minimum is <b>${nums[lo]}</b>.` });
    return F;
  }

  DSA.problem({
    slug: 'min-rotated-array', cat: 'binary-search', n: 4,
    title: 'Find Minimum in Rotated Sorted Array', diff: 'Medium', pattern: 'Binary search: compare mid with the right end', chapter: 'binary-search',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>A sorted list (all numbers different) was <b>rotated</b>: some numbers from the front were moved to the back, keeping their order. Find the <b>smallest</b> number in <b>O(log n)</b>.</p>
<p>Example: <code>[1, 3, 5, 8, 9]</code> rotated becomes <code>[8, 9, 1, 3, 5]</code> → answer <b>1</b>.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            build: () => [
              { arr: [1, 3, 5, 8, 9], ids: ['a', 'b', 'c', 'd', 'e'], msg: 'A sorted list.' },
              { arr: [8, 9, 1, 3, 5], ids: ['d', 'e', 'a', 'b', 'c'], marks: { 0: 'cmp', 1: 'cmp' }, msg: 'Rotate it: 8 and 9 move to the front (same as 1, 3, 5 moving to the back).' },
              { arr: [8, 9, 1, 3, 5], ids: ['d', 'e', 'a', 'b', 'c'], marks: { 2: 'found' }, msg: 'The smallest number, <b>1</b>, sits right after the drop from 9 to 1.' },
            ],
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'The slow way: look at everything', tag: 'Idea',
        text: `<p>Walk the whole list and keep the smallest number seen. That is <b>O(n)</b>.</p>
<p>The question asks for <b>O(log n)</b>, so we must skip most of the list.</p>`,
        visual(stage) {
          const arr = [8, 9, 11, 14, 1, 3, 5];
          DSA.scene(stage, {
            speed: 600,
            build() {
              const F = []; let best = Infinity, bi = -1;
              for (let i = 0; i < arr.length; i++) {
                if (arr[i] < best) { best = arr[i]; bi = i; }
                const m = {}; for (let k = 0; k < i; k++) m[k] = 'dim';
                m[i] = 'active'; m[bi] = 'done';
                F.push({ arr, ptrs: { i }, marks: m, vars: { smallest: best }, msg: `Look at ${arr[i]}. Smallest so far: ${best}.` });
              }
              return F;
            },
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'The key idea: which side has the drop?', tag: 'Analogy',
        text: `<p>Think of a staircase that goes up, then <b>drops to the floor once</b>, then goes up again. The minimum is at the bottom of that drop.</p>
<p>Compare the middle step with the <b>last</b> step:</p>
<ul><li><code>nums[mid] &gt; nums[hi]</code>: the drop is <b>right</b> of mid.</li><li>Otherwise mid to hi only goes up, so the minimum is mid or to its <b>left</b>.</li></ul>
<p>Each look throws away half: <b>O(log n)</b>.</p>`,
        visual(stage) {
          const arr = [8, 9, 11, 14, 1, 3, 5];
          DSA.scene(stage, {
            speed: 1700,
            build: () => [
              { arr, ptrs: { lo: 0, mid: 3, hi: 6 }, range: [0, 6], marks: { 3: 'active', 6: 'cmp' }, msg: '14 &gt; 5. Going right from 14 we must fall to reach 5. The drop is on the right.' },
              { arr, ptrs: { lo: 4, mid: 5, hi: 6 }, range: [4, 6], marks: dimOut(7, 4, 6, { 5: 'active', 6: 'cmp' }), msg: '3 &lt; 5: steady climb from mid to hi. Keep mid and the left side.' },
              { arr, ptrs: { lo: 4 }, marks: dimOut(7, 4, 4, { 4: 'found' }), msg: 'Only one left: the minimum is <b>1</b>.' },
            ],
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>While <code>lo &lt; hi</code>:</p>
<ol><li>If <code>nums[mid] &gt; nums[hi]</code> → <code>lo = mid + 1</code>.</li><li>Else → <code>hi = mid</code> (mid may be the answer, so keep it).</li></ol>
<p>When lo meets hi, that is the minimum. Type any rotated sorted list (no repeats).</p>`,
        visual(stage) {
          V.player(stage, {
            code: MIN_CODE, codeTitle: 'find_min_rotated.cpp',
            inputs: [{ name: 'nums', label: 'nums', value: '15, 18, 22, 27, 2, 5, 9, 12' }],
            parse(v) { const nums = V.parseNums(v.nums); checkRotated(nums); return { nums }; },
            build: (d) => clean(minFrames(d.nums)),
            view: (b) => V.arrayView(b),
            legend: [['active', 'mid'], ['cmp', 'nums[hi]'], ['found', 'minimum']],
            random() { const a = sortedUnique(8, 1, 50); return { nums: rotate(a, Math.floor(Math.random() * 8)).join(', ') }; },
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'In [6, 7, 9, 2, 4], mid points at 9 and hi at 4. Where is the minimum?', options: ['At mid', 'Left of mid', 'Right of mid', 'It could be anywhere'], answer: 2, why: '9 > 4, so the numbers must drop somewhere after mid. The minimum is right after the drop.' },
          { q: 'Why do we set hi = mid and not hi = mid - 1?', options: ['To go faster', 'mid itself might be the minimum', 'To avoid going negative', 'It is a typo'], answer: 1, why: 'When nums[mid] < nums[hi], mid could be the smallest number, so we must not throw it away.' },
          { q: 'Time and extra space?', options: ['O(n), O(1)', 'O(log n), O(1)', 'O(log n), O(n)', 'O(n log n), O(1)'], answer: 1, why: 'The range halves each loop and we only keep a few integers.' },
        ],
      },
    ],
  });

  /* ===================== 5. Search in Rotated Sorted Array ===================== */
  const ROT_CODE = `
int search(vector<int>& nums, int target) {
    int lo = 0, hi = nums.size() - 1;
    while (lo <= hi) {
        int mid = lo + (hi - lo) / 2;
        if (nums[mid] == target) return mid;
        if (nums[lo] <= nums[mid]) {                 // left half is in order
            if (nums[lo] <= target && target < nums[mid]) hi = mid - 1;
            else lo = mid + 1;
        } else {                                     // right half is in order
            if (nums[mid] < target && target <= nums[hi]) lo = mid + 1;
            else hi = mid - 1;
        }
    }
    return -1;
}`;
  function rotFrames(nums, target) {
    const F = [], n = nums.length;
    let lo = 0, hi = n - 1;
    const half = (a, b) => { const m = {}; for (let k = a; k <= b; k++) m[k] = 'purple'; return m; };
    F.push({ arr: nums, ptrs: { lo, hi }, range: [lo, hi], vars: { target, lo, hi }, line: 2, msg: `Look for <b>${target}</b> in the whole list.` });
    while (lo <= hi) {
      const mid = lo + Math.floor((hi - lo) / 2);
      F.push({ arr: nums, ptrs: { lo, mid, hi }, range: [lo, hi], marks: dimOut(n, lo, hi, { [mid]: 'active' }), vars: { target, lo, hi, mid }, line: 4, msg: `mid = ${mid}, nums[mid] = <b>${nums[mid]}</b>.` });
      if (nums[mid] === target) {
        F.push({ arr: nums, ptrs: { mid }, marks: dimOut(n, mid, mid, { [mid]: 'found' }), vars: { target, mid }, line: 5, msg: `That is the target! Return index <b>${mid}</b>.` });
        return F;
      }
      if (nums[lo] <= nums[mid]) {
        F.push({ arr: nums, ptrs: { lo, mid, hi }, range: [lo, hi], marks: dimOut(n, lo, hi, Object.assign(half(lo, mid), { [mid]: 'active' })), vars: { target, lo, hi, mid }, line: 6, msg: `nums[lo] = ${nums[lo]} ≤ ${nums[mid]}: the <b>left half (purple) is in order</b>.` });
        const inside = nums[lo] <= target && target < nums[mid];
        const oldLo = lo;
        if (inside) hi = mid - 1; else lo = mid + 1;
        F.push({ arr: nums, ptrs: { lo, hi }, range: lo <= hi ? [lo, hi] : null, marks: dimOut(n, lo, hi), vars: { target, lo, hi }, line: inside ? 7 : 8, msg: `Is ${nums[oldLo]} ≤ ${target} &lt; ${nums[mid]}? ${inside ? `<b>Yes</b>: keep the left half, <b>hi = ${hi}</b>.` : `<b>No</b>: it can only be on the right, <b>lo = ${lo}</b>.`}` });
      } else {
        F.push({ arr: nums, ptrs: { lo, mid, hi }, range: [lo, hi], marks: dimOut(n, lo, hi, Object.assign(half(mid, hi), { [mid]: 'active' })), vars: { target, lo, hi, mid }, line: 9, msg: `nums[lo] = ${nums[lo]} &gt; ${nums[mid]}: the drop is on the left, so the <b>right half (purple) is in order</b>.` });
        const inside = nums[mid] < target && target <= nums[hi];
        const oldHi = hi;
        if (inside) lo = mid + 1; else hi = mid - 1;
        F.push({ arr: nums, ptrs: { lo, hi }, range: lo <= hi ? [lo, hi] : null, marks: dimOut(n, lo, hi), vars: { target, lo, hi }, line: inside ? 10 : 11, msg: `Is ${target} between ${nums[mid]} and ${nums[oldHi]}? ${inside ? `<b>Yes</b>: keep the right half, <b>lo = ${lo}</b>.` : `<b>No</b>: it can only be on the left, <b>hi = ${hi}</b>.`}` });
      }
    }
    F.push({ arr: nums, marks: dimOut(n, 1, 0), vars: { target, lo, hi }, line: 14, msg: `Nothing left to check. ${target} is not in the list: return <b>-1</b>.` });
    return F;
  }

  DSA.problem({
    slug: 'search-rotated-array', cat: 'binary-search', n: 5,
    title: 'Search in Rotated Sorted Array', diff: 'Medium', pattern: 'Binary search: one half is always sorted', chapter: 'binary-search',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>Same kind of list as before: sorted, all different, then <b>rotated</b>. Find the index of a <b>target</b> (or -1) in <b>O(log n)</b>.</p>
<p>Example: <code>[10, 13, 2, 4, 7]</code>, target 4 → <b>3</b>. Target 5 → <b>-1</b>.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            build: () => [
              { arr: [10, 13, 2, 4, 7], msg: 'A rotated sorted list. Where is <b>4</b>?' },
              { arr: [10, 13, 2, 4, 7], marks: { 3: 'found' }, ptrs: { ans: 3 }, msg: 'At index <b>3</b>.' },
            ],
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'The slow way: scan it', tag: 'Idea',
        text: `<p>Check every number: <b>O(n)</b>. Plain binary search fails too, because the list is not fully sorted: "too small, go right" can send you the wrong way.</p>`,
        visual(stage) {
          const arr = [10, 13, 2, 4, 7];
          DSA.scene(stage, {
            speed: 1700,
            build: () => [
              { arr, ptrs: { mid: 2 }, marks: { 2: 'active' }, msg: 'Plain binary search for 13: mid is 2. "2 &lt; 13, go right…"' },
              { arr, marks: { 0: 'dim', 1: 'found', 2: 'dim', 3: 'no', 4: 'no' }, msg: '…but 13 is on the <b>left</b>! Plain binary search would miss it.' },
            ],
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'The key idea: one half is always in order', tag: 'Analogy',
        text: `<p>Cut a rotated list at any middle point. The drop can only be in <b>one</b> of the two halves, so the <b>other half is perfectly sorted</b>.</p>
<p>For a sorted half, checking "is the target inside?" is easy: just look at its two ends. Like checking if a page number is in a chapter by reading its first and last page.</p>
<p>If the target is inside the sorted half, go there. If not, go to the other half. Still <b>O(log n)</b>.</p>`,
        visual(stage) {
          const arr = [10, 13, 15, 2, 4, 7, 9];
          DSA.scene(stage, {
            speed: 1800,
            build: () => [
              { arr, ptrs: { lo: 0, mid: 3, hi: 6 }, range: [0, 6], marks: { 3: 'active', 4: 'purple', 5: 'purple', 6: 'purple' }, msg: 'Target 13. 10 &gt; 2, so the left side holds the drop and the <b>right half [2…9] is sorted</b>.' },
              { arr, ptrs: { lo: 0, hi: 2 }, range: [0, 2], marks: dimOut(7, 0, 2), msg: '13 is not between 2 and 9, so it must be on the left. Throw the right away.' },
              { arr, ptrs: { mid: 1 }, marks: dimOut(7, 1, 1, { 1: 'found' }), msg: 'Middle of [10, 13, 15] is 13. Found!' },
            ],
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>Each round:</p>
<ol><li>Check mid.</li><li>Find the sorted half: if <code>nums[lo] ≤ nums[mid]</code> it is the left, otherwise the right.</li><li>Target inside that half's range → keep it. Otherwise → keep the other half.</li></ol>`,
        visual(stage) {
          V.player(stage, {
            code: ROT_CODE, codeTitle: 'search_rotated.cpp',
            inputs: [{ name: 'nums', label: 'nums', value: '21, 25, 30, 3, 6, 11, 14, 18' }, { name: 't', label: 'target', value: '6', small: true }],
            parse(v) { const nums = V.parseNums(v.nums); checkRotated(nums); return { nums, t: V.parseInt1(v.t, 'the target') }; },
            build: (d) => clean(rotFrames(d.nums, d.t)),
            view: (b) => V.arrayView(b),
            legend: [['active', 'mid'], ['purple', 'the sorted half'], ['found', 'found']],
            random() {
              const a = rotate(sortedUnique(8, 1, 50), Math.floor(Math.random() * 8));
              const t = Math.random() < 0.8 ? a[Math.floor(Math.random() * 8)] : 1 + Math.floor(Math.random() * 50);
              return { nums: a.join(', '), t: String(t) };
            },
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'In [9, 12, 1, 3, 5, 7], lo = 0 and mid = 2 (value 1). Which half is sorted?', options: ['Left half [9, 12, 1]', 'Right half [1, 3, 5, 7]', 'Both', 'Neither'], answer: 1, why: 'nums[lo] = 9 > nums[mid] = 1, so the drop is on the left and the right half is in order.' },
          { q: 'Why is it enough to check the two ends of the sorted half?', options: ['Because the target is always at an end', 'In a sorted piece, everything lies between its first and last value', 'To save memory', 'It is not enough'], answer: 1, why: 'If target is between the smallest and biggest values of a sorted piece, it can only be in that piece.' },
          { q: 'Time complexity?', options: ['O(n)', 'O(log n)', 'O(n log n)', 'O(1)'], answer: 1, why: 'Every round throws away half of the remaining range.' },
        ],
      },
    ],
  });

  /* ===================== 6. Time Based Key-Value Store ===================== */
  const TM_CODE = `
class TimeMap {
    // key -> list of (time, value); times are always increasing
    unordered_map<string, vector<pair<int, string>>> data;
public:
    void set(string key, string value, int time) {
        data[key].push_back({time, value});  // stays sorted by time
    }
    string get(string key, int time) {
        auto& v = data[key];
        int lo = 0, hi = (int)v.size() - 1;
        string ans = "";                     // nothing found yet
        while (lo <= hi) {
            int mid = lo + (hi - lo) / 2;
            if (v[mid].first <= time) {
                ans = v[mid].second;         // a good candidate
                lo = mid + 1;                // look for a later one
            } else {
                hi = mid - 1;                // too late, go left
            }
        }
        return ans;
    }
};`;
  const TM_START = () => ({ data: { color: [[1, 'red'], [4, 'blue'], [7, 'green'], [10, 'pink']] } });
  function tmGrid(list, extra) {
    if (!list.length) return Object.assign({ grid: [['·'], ['·']], rowLabels: ['time', 'value'] }, extra);
    return Object.assign({ grid: [list.map((e) => e[0]), list.map((e) => e[1])], rowLabels: ['time', 'value'], colLabels: list.map((_, i) => i) }, extra);
  }
  const colMarks = (n, lo, hi, extra) => { const m = {}; for (let c = 0; c < n; c++) if (c < lo || c > hi) { m['0,' + c] = 'dim'; m['1,' + c] = 'dim'; } for (const c in extra || {}) { m['0,' + c] = extra[c]; m['1,' + c] = extra[c]; } return m; };
  const keysStr = (d) => Object.keys(d.data).join(', ') || '—';
  function tmFrames(d, vals, action) {
    const op = d.op;
    if (!action || !op) {
      const k = Object.keys(d.data)[0];
      return [tmGrid(d.data[k] || [], { title: `key "${k}"`, vars: { keys: keysStr(d) }, line: 3, msg: `Each key keeps a list of (time, value) pairs, in time order. Key <b>"${k}"</b> already has ${d.data[k].length} entries. Press <b>set</b> or <b>get</b>.` })];
    }
    const list = d.data[op.key] || [];
    if (op.type === 'set') {
      const before = list.slice(0, -1);
      return [
        tmGrid(before, { title: `key "${op.key}"`, vars: { key: op.key, value: op.value, time: op.time }, line: 5, msg: `set("${op.key}", "${op.value}", ${op.time}).` }),
        tmGrid(list, { title: `key "${op.key}"`, marks: colMarks(list.length, 0, list.length, { [list.length - 1]: 'done' }), vars: { key: op.key, keys: keysStr(d), entries: list.length }, line: 6, msg: `Times only go up, so just add (${op.time}, "${op.value}") at the <b>end</b>. The list stays sorted by time. O(1).` }),
      ];
    }
    // get
    const F = [], n = list.length, t = op.time;
    let lo = 0, hi = n - 1, ans = '';
    const q = (s) => '"' + s + '"';
    F.push(tmGrid(list, { title: `key "${op.key}"`, vars: { key: op.key, time: t, lo, hi, ans: q(ans) }, line: [9, 10, 11], msg: `get("${op.key}", ${t}): find the <b>latest entry with time ≤ ${t}</b>. ${n ? `Binary search over its ${n} entries.` : 'This key has no entries.'}` }));
    while (lo <= hi) {
      const mid = lo + Math.floor((hi - lo) / 2);
      F.push(tmGrid(list, { title: `key "${op.key}"`, marks: colMarks(n, lo, hi, { [mid]: 'active' }), vars: { time: t, lo, hi, mid, ans: q(ans) }, line: 13, msg: `mid = ${mid}: time <b>${list[mid][0]}</b>.` }));
      if (list[mid][0] <= t) {
        ans = list[mid][1];
        F.push(tmGrid(list, { title: `key "${op.key}"`, marks: colMarks(n, lo, hi, { [mid]: 'done' }), vars: { time: t, lo, hi, mid, ans: q(ans) }, line: [14, 15], msg: `${list[mid][0]} ≤ ${t}: "${ans}" was set by then. Save it, but a later entry might still qualify.` }));
        lo = mid + 1;
        F.push(tmGrid(list, { title: `key "${op.key}"`, marks: colMarks(n, lo, hi), vars: { time: t, lo, hi, ans: q(ans) }, line: 16, msg: `Look to the right: <b>lo = ${lo}</b>.` }));
      } else {
        F.push(tmGrid(list, { title: `key "${op.key}"`, marks: colMarks(n, lo, hi, { [mid]: 'no' }), vars: { time: t, lo, hi, mid, ans: q(ans) }, line: 17, msg: `${list[mid][0]} &gt; ${t}: that happened after time ${t}. Too late.` }));
        hi = mid - 1;
        F.push(tmGrid(list, { title: `key "${op.key}"`, marks: colMarks(n, lo, hi), vars: { time: t, lo, hi, ans: q(ans) }, line: 18, msg: `Look to the left: <b>hi = ${hi}</b>.` }));
      }
    }
    const ai = ans === '' ? -1 : lo - 1;
    F.push(tmGrid(list, { title: `key "${op.key}"`, marks: ai >= 0 ? colMarks(n, ai, ai, { [ai]: 'done' }) : colMarks(n, 1, 0), vars: { key: op.key, time: t, result: q(ans) }, line: 21, msg: ans === '' ? `No entry has time ≤ ${t}. Return the empty string <b>""</b>.` : `Return <b>"${ans}"</b>: the value that was current at time ${t}.` }));
    return F;
  }
  function tmRead(vals) {
    const key = String(vals.key).trim();
    if (!/^[A-Za-z]{1,8}$/.test(key)) throw new Error('Please use a short key made of letters (up to 8).');
    return key;
  }

  DSA.problem({
    slug: 'time-based-kv', cat: 'binary-search', n: 6,
    title: 'Time Based Key-Value Store', diff: 'Medium', pattern: 'Design: sorted list per key + binary search', chapter: 'binary-search',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>Build a small store with two operations:</p>
<ul><li><code>set(key, value, time)</code>: remember that <b>key</b> had <b>value</b> at <b>time</b>. Times for set calls always increase.</li>
<li><code>get(key, time)</code>: return the value of key at that time, meaning the one from the <b>latest set with time ≤ the given time</b>. If there is none, return <code>""</code>.</li></ul>
<p>Example: set("color", "red", 1), set("color", "blue", 4). get("color", 3) → <b>"red"</b>, get("color", 9) → <b>"blue"</b>, get("color", 0) → <b>""</b>.</p>`,
        visual(stage) {
          const g = (marks, msg) => tmGrid([[1, 'red'], [4, 'blue']], { marks, msg, title: 'key "color"' });
          DSA.scene(stage, {
            speed: 1700,
            build: () => [
              g({}, 'Two entries for "color": red from time 1, blue from time 4.'),
              g({ '0,0': 'done', '1,0': 'done' }, 'get at time 3: blue did not exist yet, so → <b>"red"</b>.'),
              g({ '0,1': 'done', '1,1': 'done' }, 'get at time 9: the latest one is → <b>"blue"</b>.'),
              g({ '0,0': 'no', '1,0': 'no', '0,1': 'no', '1,1': 'no' }, 'get at time 0: nothing was set yet → <b>""</b>.'),
            ],
            view: (b) => V.gridView(b),
          });
        },
      },
      {
        title: 'The slow way: scan the whole history', tag: 'Idea',
        text: `<p>For get, walk through every entry of the key and keep the last one with time ≤ t.</p>
<p>That is <b>O(n)</b> per get. With thousands of updates per key and many gets, it adds up.</p>`,
        visual(stage) {
          const list = [[1, 'red'], [4, 'blue'], [7, 'green'], [10, 'pink'], [12, 'gold']];
          DSA.scene(stage, {
            speed: 700,
            build() {
              const F = []; let ans = '';
              for (let i = 0; i < list.length; i++) {
                const ok = list[i][0] <= 11;
                if (ok) ans = list[i][1];
                F.push(tmGrid(list, { title: 'get("color", 11)', marks: colMarks(5, 0, 4, { [i]: ok ? 'active' : 'no' }), vars: { checked: i + 1, ans: '"' + ans + '"' }, msg: `time ${list[i][0]} ${ok ? '≤' : '&gt;'} 11.` }));
              }
              F.push(tmGrid(list, { title: 'get("color", 11)', marks: colMarks(5, 3, 3, { 3: 'done' }), vars: { checked: 5, ans: '"pink"' }, msg: 'Answer "pink", but we looked at every entry.' }));
              return F;
            },
            view: (b) => V.gridView(b),
          });
        },
      },
      {
        title: 'The key idea: the history is already sorted', tag: 'Analogy',
        text: `<p>Think of a diary: you only ever write new pages at the end, so the pages are <b>sorted by date</b> for free.</p>
<p>So keep a <b>hash map from key to its list</b> of (time, value). set just appends: <b>O(1)</b>. get does a binary search for the <b>last time ≤ t</b>: <b>O(log n)</b>.</p>
<div class="tip">"Last value ≤ t" is a binary search where you save a candidate and keep going right.</div>`,
        visual(stage) {
          const list = [[1, 'red'], [4, 'blue'], [7, 'green'], [10, 'pink'], [12, 'gold']];
          DSA.scene(stage, {
            speed: 1700,
            build: () => [
              tmGrid(list, { title: 'get("color", 11)', marks: colMarks(5, 0, 4, { 2: 'done' }), msg: 'Middle is time 7 ≤ 11. "green" is a candidate. Go right.' }),
              tmGrid(list, { title: 'get("color", 11)', marks: colMarks(5, 3, 4, { 3: 'done' }), msg: 'Middle of the right part: time 10 ≤ 11. Better candidate: "pink". Go right.' }),
              tmGrid(list, { title: 'get("color", 11)', marks: colMarks(5, 4, 4, { 4: 'no' }), msg: 'Time 12 &gt; 11: too late. Nothing left, answer <b>"pink"</b> after 3 looks.' }),
            ],
            view: (b) => V.gridView(b),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>Key <b>"color"</b> starts with 4 entries. Use the buttons:</p>
<ul><li><b>set</b> adds (time, value) to the end of the key's list. Its time must be later than the key's last time.</li>
<li><b>get</b> binary searches the list for the latest time ≤ the time you typed.</li></ul>
<p>Try get with times 0, 5, 10 and 50. <b>Reset</b> starts over.</p>`,
        visual(stage) {
          V.player(stage, {
            code: TM_CODE, codeTitle: 'time_map.cpp',
            runLabel: 'Reset',
            speed: 1000,
            inputs: [{ name: 'key', label: 'key', value: 'color', small: true }, { name: 'value', label: 'value', value: 'gray', small: true }, { name: 'time', label: 'time', value: '8', small: true, numeric: true }],
            hint: 'Type a key and time (and a value for set), then press <b>set</b> or <b>get</b>.',
            parse: () => TM_START(),
            actions: [
              {
                label: 'set',
                run(vals, prev) {
                  const d = prev ? V.clone(prev) : TM_START();
                  const key = tmRead(vals);
                  const value = String(vals.value).trim();
                  if (!/^[A-Za-z0-9]{1,6}$/.test(value)) throw new Error('Please use a short value (letters or digits, up to 6).');
                  const time = V.parseInt1(vals.time, 'the time', 0, 999);
                  const list = d.data[key] || (d.data[key] = []);
                  if (list.length && time <= list[list.length - 1][0]) throw new Error(`Times for set must increase. The last time for "${key}" is ${list[list.length - 1][0]}.`);
                  if (list.length >= 8) throw new Error('That key has enough entries for the demo. Press Reset to start again.');
                  list.push([time, value]);
                  d.op = { type: 'set', key, value, time };
                  return d;
                },
              },
              {
                label: 'get',
                run(vals, prev) {
                  const d = prev ? V.clone(prev) : TM_START();
                  const key = tmRead(vals);
                  const time = V.parseInt1(vals.time, 'the time', 0, 999);
                  d.op = { type: 'get', key, time };
                  return d;
                },
              },
            ],
            build: tmFrames,
            view: (b) => V.gridView(b),
            legend: [['active', 'mid'], ['done', 'candidate / added'], ['no', 'too late']],
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'Why is each key\'s list always sorted without ever sorting it?', options: ['The hash map sorts it', 'set calls come with increasing times, and we append to the end', 'Binary search sorts it', 'It is not sorted'], answer: 1, why: 'New entries always have a later time, so adding at the end keeps time order.' },
          { q: 'Entries at times [2, 5, 9]. What does get at time 8 return?', options: ['The value from time 9', 'The value from time 5', 'The value from time 2', '""'], answer: 1, why: 'The latest time that is ≤ 8 is 5.' },
          { q: 'Time for set and for get (n entries for that key)?', options: ['set O(1), get O(log n)', 'set O(log n), get O(1)', 'both O(n)', 'both O(1)'], answer: 0, why: 'set appends to a vector (amortised O(1)); get is a binary search.' },
        ],
      },
    ],
  });

  /* ===================== 7. Median of Two Sorted Arrays ===================== */
  const MED_CODE = `
double findMedianSortedArrays(vector<int>& A, vector<int>& B) {
    if (A.size() > B.size()) swap(A, B);    // search the shorter list
    int m = A.size(), n = B.size();
    int half = (m + n + 1) / 2;             // size of the left side
    int lo = 0, hi = m;
    while (lo <= hi) {
        int i = (lo + hi) / 2;              // take i numbers from A
        int j = half - i;                   // and the rest from B
        int aL = (i > 0) ? A[i - 1] : INT_MIN;
        int aR = (i < m) ? A[i] : INT_MAX;
        int bL = (j > 0) ? B[j - 1] : INT_MIN;
        int bR = (j < n) ? B[j] : INT_MAX;
        if (aL <= bR && bL <= aR) {         // a perfect cut
            if ((m + n) % 2 == 1) return max(aL, bL);
            return (max(aL, bL) + min(aR, bR)) / 2.0;
        } else if (aL > bR) {
            hi = i - 1;                     // took too many from A
        } else {
            lo = i + 1;                     // took too few from A
        }
    }
    return 0;                               // never reached
}`;
  // a custom view: two arrays stacked, each with its own name
  function twoArrays(box) {
    const wrap = h('div', { style: { display: 'flex', flexDirection: 'column', width: '100%' } });
    box.appendChild(wrap);
    const rows = ['A', 'B'].map(() => {
      const r = h('div', { style: { display: 'flex', alignItems: 'center', gap: '8px' } });
      const lab = h('div', { style: { minWidth: '22px', fontWeight: '700', color: 'var(--muted)', fontFamily: 'var(--mono)' } });
      const inner = h('div', { style: { flex: '1', minWidth: '0' } });
      r.append(lab, inner); wrap.appendChild(r);
      return { lab, view: V.arrayView(inner) };
    });
    return { update(f) { [f.A, f.B].forEach((x, k) => { rows[k].lab.textContent = (f.names || ['A', 'B'])[k]; rows[k].view.update(x || { arr: [] }); }); } };
  }
  const showInf = (x) => (x === -Infinity ? '−∞' : x === Infinity ? '+∞' : x);
  function cutMarks(len, c, extra) { const m = {}; for (let k = 0; k < len; k++) m[k] = k < c ? 'purple' : 'cmp'; return Object.assign(m, extra || {}); }
  function medFrames(A0, B0) {
    let A = A0, B = B0, names = ['A', 'B'];
    const F = [];
    const swapped = A.length > B.length;
    if (swapped) { A = B0; B = A0; names = ['A (was B)', 'B (was A)']; }
    const m = A.length, n = B.length, half = Math.floor((m + n + 1) / 2);
    let lo = 0, hi = m;
    F.push({ names, A: { arr: A }, B: { arr: B }, vars: { m, n, half }, line: [2, 3, 4], msg: `${swapped ? 'A was longer, so we swapped them. ' : ''}We binary search the shorter list A. The left side of the cut must hold <b>half = ${half}</b> numbers in total.` });
    while (lo <= hi) {
      const i = Math.floor((lo + hi) / 2), j = half - i;
      const aL = i > 0 ? A[i - 1] : -Infinity, aR = i < m ? A[i] : Infinity, bL = j > 0 ? B[j - 1] : -Infinity, bR = j < n ? B[j] : Infinity;
      const vv = { lo, hi, i, j, aL: showInf(aL), aR: showInf(aR), bL: showInf(bL), bR: showInf(bR) };
      const ptA = {}, ptB = {};
      if (i > 0) ptA.aL = i - 1; if (i < m) ptA.aR = i;
      if (j > 0) ptB.bL = j - 1; if (j < n) ptB.bR = j;
      F.push({ names, A: { arr: A, marks: cutMarks(m, i), ptrs: ptA }, B: { arr: B, marks: cutMarks(n, j), ptrs: ptB }, vars: vv, line: [7, 8], msg: `Try taking <b>i = ${i}</b> from A, so <b>j = ${half} − ${i} = ${j}</b> from B. Purple = left side.` });
      F.push({ names, A: { arr: A, marks: cutMarks(m, i), ptrs: ptA }, B: { arr: B, marks: cutMarks(n, j), ptrs: ptB }, vars: vv, line: [9, 10, 11, 12], msg: `The four numbers at the cut: aL = ${showInf(aL)}, aR = ${showInf(aR)}, bL = ${showInf(bL)}, bR = ${showInf(bR)}. (A missing number counts as −∞ or +∞.)` });
      if (aL <= bR && bL <= aR) {
        const odd = (m + n) % 2 === 1;
        const leftMax = Math.max(aL, bL), rightMin = Math.min(aR, bR);
        const ans = odd ? leftMax : (leftMax + rightMin) / 2;
        const hlA = {}, hlB = {};
        if (aL === leftMax && i > 0) hlA[i - 1] = 'found'; else if (j > 0) hlB[j - 1] = 'found';
        if (!odd) { if (aR === rightMin && i < m) hlA[i] = 'found'; else if (j < n) hlB[j] = 'found'; }
        F.push({ names, A: { arr: A, marks: cutMarks(m, i, hlA), ptrs: ptA }, B: { arr: B, marks: cutMarks(n, j, hlB), ptrs: ptB }, vars: vv, line: 13, msg: `aL ${showInf(aL)} ≤ bR ${showInf(bR)} and bL ${showInf(bL)} ≤ aR ${showInf(aR)}: <b>every purple number ≤ every blue number</b>. A perfect cut!` });
        F.push({ names, A: { arr: A, marks: cutMarks(m, i, hlA) }, B: { arr: B, marks: cutMarks(n, j, hlB) }, vars: { median: ans }, line: odd ? 14 : 15, msg: odd ? `Total ${m + n} is odd, so the median is the biggest left number: max(${showInf(aL)}, ${showInf(bL)}) = <b>${ans}</b>.` : `Total ${m + n} is even: average the biggest left and smallest right: (${leftMax} + ${rightMin}) / 2 = <b>${ans}</b>.` });
        return F;
      }
      if (aL > bR) {
        hi = i - 1;
        F.push({ names, A: { arr: A, marks: cutMarks(m, i, i > 0 ? { [i - 1]: 'no' } : {}), ptrs: ptA }, B: { arr: B, marks: cutMarks(n, j, j < n ? { [j]: 'no' } : {}), ptrs: ptB }, vars: Object.assign({}, vv, { hi }), line: [16, 17], msg: `aL ${aL} &gt; bR ${bR}: A's left side holds a number that is too big. Take fewer from A: <b>hi = ${hi}</b>.` });
      } else {
        lo = i + 1;
        F.push({ names, A: { arr: A, marks: cutMarks(m, i, i < m ? { [i]: 'no' } : {}), ptrs: ptA }, B: { arr: B, marks: cutMarks(n, j, j > 0 ? { [j - 1]: 'no' } : {}), ptrs: ptB }, vars: Object.assign({}, vv, { lo }), line: [18, 19], msg: `bL ${bL} &gt; aR ${aR}: B's left side holds a number that is too big. Take more from A: <b>lo = ${lo}</b>.` });
      }
    }
    return F;
  }
  function medianSlow(a, b) { const c = a.concat(b).sort((x, y) => x - y); const k = c.length; return k % 2 ? c[(k - 1) / 2] : (c[k / 2 - 1] + c[k / 2]) / 2; }

  DSA.problem({
    slug: 'median-two-sorted', cat: 'binary-search', n: 7,
    title: 'Median of Two Sorted Arrays', diff: 'Hard', pattern: 'Binary search the cut point', chapter: 'binary-search',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>You get <b>two sorted lists</b>. Find the <b>median</b> of all their numbers together: the middle number if the total count is odd, or the average of the two middle numbers if it is even.</p>
<p>It must run in <b>O(log(m + n))</b>.</p>
<p>Example: <code>[1, 5, 8]</code> and <code>[2, 6]</code> → all together 1, 2, 5, 6, 8 → median <b>5</b>.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1700,
            build: () => [
              { A: { arr: [1, 5, 8] }, B: { arr: [2, 6] }, msg: 'Two sorted lists, 5 numbers in total.' },
              { names: ['all', ''], A: { arr: [1, 2, 5, 6, 8], marks: { 2: 'found' } }, B: { arr: [] }, msg: 'Merged: 1, 2, <b>5</b>, 6, 8. The middle one is <b>5</b>.' },
            ],
            view: (b) => twoArrays(b),
          });
        },
      },
      {
        title: 'The slow way: merge them', tag: 'Idea',
        text: `<p>Merge the two lists like in merge sort, then pick the middle. That costs <b>O(m + n)</b> time.</p>
<p>Good, but the question asks for a <b>logarithmic</b> time, so we cannot even look at every number.</p>`,
        visual(stage) {
          const A = [1, 5, 8], B = [2, 6];
          DSA.scene(stage, {
            speed: 750,
            build() {
              const F = [], out = []; let i = 0, j = 0;
              while (i < A.length || j < B.length) {
                const takeA = j >= B.length || (i < A.length && A[i] <= B[j]);
                out.push(takeA ? A[i] : B[j]);
                F.push({ names: ['merged', ''], A: { arr: out.slice(), marks: { [out.length - 1]: 'active' } }, B: { arr: [] }, msg: `Take ${takeA ? A[i] : B[j]} from ${takeA ? 'the first' : 'the second'} list.` });
                if (takeA) i++; else j++;
              }
              F.push({ names: ['merged', ''], A: { arr: out, marks: { 2: 'found' } }, B: { arr: [] }, msg: 'Median 5, after touching every number: O(m + n).' });
              return F;
            },
            view: (b) => twoArrays(b),
          });
        },
      },
      {
        title: 'The key idea: find the perfect cut', tag: 'Analogy',
        text: `<p>Imagine lining up everyone from both lists by height and splitting them into a <b>shorter half</b> (left) and a <b>taller half</b> (right). The median sits right at that split.</p>
<p>We do not need to merge. Cut A after <b>i</b> numbers and B after <b>j</b> numbers, with <b>i + j = half</b>. The cut is perfect when the left side is all ≤ the right side: <code>aL ≤ bR</code> and <code>bL ≤ aR</code>.</p>
<p>Choosing i fixes j, so we <b>binary search i</b> in the shorter list: <b>O(log(min(m, n)))</b>.</p>`,
        visual(stage) {
          const A = [1, 5, 8], B = [2, 6];
          DSA.scene(stage, {
            speed: 1900,
            build: () => [
              { names: ['A', 'B'], A: { arr: B }, B: { arr: A }, msg: 'Call the shorter list [2, 6] "A". 5 numbers in total, so the left side needs half = 3 of them.' },
              { names: ['A', 'B'], A: { arr: B, marks: cutMarks(2, 1) }, B: { arr: A, marks: cutMarks(3, 2, { 1: 'no' }) }, msg: 'i = 1, j = 2: left = {2, 1, 5}, right = {6, 8}. Is 5 ≤ 6 and 2 ≤ 8? Yes!' },
              { names: ['A', 'B'], A: { arr: B, marks: cutMarks(2, 1) }, B: { arr: A, marks: cutMarks(3, 2, { 1: 'found' }) }, msg: 'Perfect cut. Odd total, so the median is the biggest left number: <b>5</b>.' },
            ],
            view: (b) => twoArrays(b),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>Binary search how many numbers <code>i</code> to take from the shorter list A (from 0 to m). Then <code>j = half − i</code>.</p>
<ol><li><code>aL &gt; bR</code> → too many from A: go left.</li><li><code>bL &gt; aR</code> → too few from A: go right.</li><li>Otherwise the cut is perfect: read the median from the four numbers at the cut.</li></ol>
<p>Purple is the left side of the cut, blue the right side.</p>`,
        visual(stage) {
          V.player(stage, {
            code: MED_CODE, codeTitle: 'median_two_sorted.cpp',
            vizClass: 'tall',
            inputs: [{ name: 'a', label: 'A (sorted)', value: '3, 8, 12, 20' }, { name: 'b', label: 'B (sorted)', value: '1, 4, 9, 15, 17, 25' }],
            parse: (v) => ({ a: V.parseNums(v.a, { sorted: true, max: 8 }), b: V.parseNums(v.b, { sorted: true, max: 8 }) }),
            build: (d) => medFrames(d.a, d.b),
            view: (b) => twoArrays(b),
            legend: [['purple', 'left side of the cut'], ['cmp', 'right side'], ['no', 'out of order'], ['found', 'median number(s)']],
            random() {
              const a = V.randInts(2 + Math.floor(Math.random() * 4), 1, 40).sort((x, y) => x - y);
              const b = V.randInts(2 + Math.floor(Math.random() * 5), 1, 40).sort((x, y) => x - y);
              return { a: a.join(', '), b: b.join(', ') };
            },
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'Why do we binary search the shorter list?', options: ['It is sorted and the other is not', 'Fewer steps, and j = half − i always stays inside the longer list', 'The median is always in the shorter list', 'No reason'], answer: 1, why: 'Searching the shorter list gives O(log(min(m, n))) and guarantees j never goes below 0 or past n.' },
          { q: 'At some cut, aL = 9 and bR = 4. What do we do?', options: ['Take more from A', 'Take fewer from A (hi = i − 1)', 'Return the median', 'Swap the lists'], answer: 1, why: 'A big number from A is on the left side but should be on the right. Move A\'s cut left.' },
          { q: 'What is the time complexity?', options: ['O(m + n)', 'O(log(min(m, n)))', 'O(m × n)', 'O((m + n) log(m + n))'], answer: 1, why: 'We only binary search over the cut positions of the shorter list.' },
        ],
      },
    ],
  });

  // exposed for headless tests only (no effect on the page)
  DSA.lib.binarySearchTest = { bsFrames, matFrames, kokoFrames, minFrames, rotFrames, tmFrames, medFrames, medianSlow, TM_START };
})();
