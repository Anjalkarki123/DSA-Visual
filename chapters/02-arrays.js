/* Chapter 2 — Arrays */
(function () {
  const h = V.h;
  let uid = 0;
  const ids = (arr) => arr.map(() => 'a' + uid++);

  const INSERT_CODE = `
// insert x at position pos (array has room for one more)
void insertAt(int arr[], int& n, int pos, int x) {
    for (int i = n; i > pos; i--) {
        arr[i] = arr[i - 1];     // shift one box to the right
    }
    arr[pos] = x;                // drop x into the gap
    n++;
}`;
  const DELETE_CODE = `
// remove the item at position pos
void deleteAt(int arr[], int& n, int pos) {
    for (int i = pos; i < n - 1; i++) {
        arr[i] = arr[i + 1];     // shift one box to the left
    }
    n--;                         // one fewer item now
}`;
  const SUM_CODE = `
int sum(vector<int>& arr) {
    int total = 0;
    for (int i = 0; i < arr.size(); i++) {
        total += arr[i];         // add box i
    }
    return total;
}`;
  const REV_CODE = `
void reverseArray(vector<int>& arr) {
    int left = 0, right = arr.size() - 1;
    while (left < right) {
        swap(arr[left], arr[right]);
        left++;                  // move inward
        right--;
    }
}`;
  const WIN_CODE = `
int maxWindowSum(vector<int>& arr, int k) {
    int window = 0;
    for (int i = 0; i < k; i++) window += arr[i];  // first window
    int best = window;
    for (int i = k; i < arr.size(); i++) {
        window += arr[i];        // new item slides in
        window -= arr[i - k];    // old item slides out
        best = max(best, window);
    }
    return best;
}`;

  function insertFrames(arr0, pos, x) {
    const F = [];
    const arr = arr0.slice(); const id = ids(arr);
    const n = arr.length;
    arr.push(null); id.push('a' + uid++);
    const show = (extra) => Object.assign({ arr: arr.slice(), ids: id.slice() }, extra);
    F.push(show({ marks: { [n]: 'empty' }, vars: { n, pos, x }, line: 2, msg: `We want to put <b>${x}</b> at index <b>${pos}</b>. There is one empty box at the end.` }));
    for (let i = n; i > pos; i--) {
      F.push(show({ ptrs: { i }, marks: { [i]: 'empty', [i - 1]: 'swap' }, vars: { n, pos, x, i }, line: 3, msg: `Box ${i - 1} (${arr[i - 1]}) must move right to make room.` }));
      // move the element id right; the empty slot moves left
      [arr[i], arr[i - 1]] = [arr[i - 1], null];
      [id[i], id[i - 1]] = [id[i - 1], id[i]];
      F.push(show({ ptrs: { i }, marks: { [i]: 'cmp', [i - 1]: 'empty' }, vars: { n, pos, x, i, shifts: n - i + 1 }, line: 4, msg: `arr[${i}] = arr[${i - 1}]. Shifted! ${n - i + 1} shift${n - i ? 's' : ''} so far.` }));
    }
    arr[pos] = x;
    F.push(show({ marks: { [pos]: 'found' }, vars: { n: n + 1, pos, x, shifts: n - pos }, line: [6, 7], msg: `Drop <b>${x}</b> into the gap at index ${pos}. We had to shift <b>${n - pos}</b> item${n - pos === 1 ? '' : 's'}. Inserting near the front of a big array is slow: <b>O(n)</b>.` }));
    return F;
  }
  function deleteFrames(arr0, pos) {
    const F = [];
    const arr = arr0.slice(); const id = ids(arr);
    const n = arr.length;
    const show = (extra) => Object.assign({ arr: arr.slice(), ids: id.slice() }, extra);
    F.push(show({ marks: { [pos]: 'no' }, vars: { n, pos }, line: 2, msg: `Remove the item at index <b>${pos}</b> (${arr[pos]}). Arrays can't have holes, so the items after it must close the gap.` }));
    arr[pos] = null;
    F.push(show({ marks: { [pos]: 'empty' }, vars: { n, pos }, line: 2, msg: 'Now there is a gap.' }));
    for (let i = pos; i < n - 1; i++) {
      F.push(show({ ptrs: { i }, marks: { [i]: 'empty', [i + 1]: 'swap' }, vars: { n, pos, i }, line: 3, msg: `Box ${i + 1} (${arr[i + 1]}) slides left into the gap.` }));
      [arr[i], arr[i + 1]] = [arr[i + 1], null];
      [id[i], id[i + 1]] = [id[i + 1], id[i]];
      F.push(show({ ptrs: { i }, marks: { [i]: 'cmp', [i + 1]: 'empty' }, vars: { n, pos, i, shifts: i - pos + 1 }, line: 4, msg: `arr[${i}] = arr[${i + 1}].` }));
    }
    arr.pop(); id.pop();
    F.push(show({ vars: { n: n - 1, shifts: n - 1 - pos }, line: 6, msg: `Done: n is now ${n - 1}. We shifted <b>${n - 1 - pos}</b> item${n - 1 - pos === 1 ? '' : 's'}. Deleting is also <b>O(n)</b> in the worst case.` }));
    return F;
  }

  DSA.chapter({
    id: 'arrays',
    num: 2,
    icon: '▦',
    title: 'Arrays',
    blurb: 'The most basic data structure: a row of numbered boxes. Learn why reading is instant, why inserting is slow, and the classic array tricks.',
    learn: [
      'What an array is and why indexes start at 0',
      'Why reading arr[i] is O(1)',
      'Looping, inserting and deleting',
      'vector: arrays that grow',
      '2-D arrays',
      'Two pointers & sliding window',
    ],
    steps: [
      {
        title: 'A row of lockers',
        tag: 'Analogy', learn: 0,
        text: `<p>An <b>array</b> is a row of boxes, side by side, each with a number on it. Like a row of school lockers or an egg carton.</p>
<p>Every box holds one value, and all the boxes are the <b>same type</b> (all ints, for example).</p>
<p>In C++: <code>int arr[5] = {7, 2, 9, 4, 6};</code></p>
<div class="tip">The box numbers are called <b>indexes</b>, and they start at <b>0</b>. So a 5-box array has indexes 0 to 4. The last index is always <code>size - 1</code>.</div>`,
        visual(stage) {
          const vals = [7, 2, 9, 4, 6];
          DSA.scene(stage, {
            speed: 800,
            build() {
              const F = [];
              for (let k = 1; k <= 5; k++) F.push({ arr: vals.slice(0, k), marks: { [k - 1]: 'active' }, msg: `Box ${k - 1} gets the value <b>${vals[k - 1]}</b>.` });
              F.push({ arr: vals, ptrsUp: { first: 0, last: 4 }, msg: 'Five boxes: the <b>first is index 0</b>, the <b>last is index 4</b> (size − 1).', wait: 2 });
              return F;
            },
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'Why reading arr[i] is instant',
        tag: 'Try it', learn: 1,
        text: `<p>The boxes sit <b>next to each other in memory</b>, and every box is the same size (an int is 4 bytes).</p>
<p>So the computer can work out exactly where box <code>i</code> is with one sum:</p>
<p><code>address = start + i × 4</code></p>
<p>No searching, no walking. That is why <code>arr[i]</code> is <b>O(1)</b>, even with a million boxes. Type an index and watch it jump.</p>`,
        visual(stage) {
          const arr = [31, 8, 54, 17, 92, 6, 40, 23];
          V.player(stage, {
            inputs: [{ name: 'i', label: 'Index i', value: '5', small: true, numeric: true }],
            code: `
int arr[8] = {31, 8, 54, 17, 92, 6, 40, 23};
int x = arr[i];   // one jump, no matter what i is`, codeTitle: 'access.cpp',
            parse: (v) => ({ i: V.parseInt1(v.i, 'the index', 0, 7) }),
            build({ i }) {
              const addr = (k) => 1000 + k * 4;
              const labels = {}; arr.forEach((_, k) => (labels[k] = ['@' + addr(k), '']));
              return [
                { arr, labels, vars: { start: 1000, i }, line: 1, msg: 'The array starts at memory address <b>1000</b>. Each box is 4 bytes, so box 1 is at 1004, box 2 at 1008…' },
                { arr, labels, vars: { start: 1000, i, address: `1000 + ${i}×4 = ${addr(i)}` }, line: 2, msg: `To read arr[${i}]: address = 1000 + ${i} × 4 = <b>${addr(i)}</b>.` },
                { arr, labels, ptrs: { i }, marks: { [i]: 'found' }, vars: { start: 1000, i, address: addr(i), x: arr[i] }, line: 2, msg: `Jump straight there: arr[${i}] = <b>${arr[i]}</b>. <b>1 step.</b> That is O(1).` },
              ];
            },
            view: (b) => V.arrayView(b, { cellW: 54 }),
          });
        },
      },
      {
        title: 'Reading and writing a box',
        tag: 'Try it', learn: 1,
        text: `<p>You can <b>read</b> a box with <code>arr[i]</code> and <b>overwrite</b> it with <code>arr[i] = x;</code></p>
<p>Both are O(1): jump to the box, then look or replace.</p>
<div class="tip">C++ does <b>not</b> stop you from using an index that is too big, like <code>arr[10]</code> in a 5-box array. That reads random memory and causes nasty bugs. Always keep <code>0 ≤ i &lt; size</code>. (<code>vector::at(i)</code> checks for you.)</div>`,
        visual(stage) {
          V.player(stage, {
            inputs: [{ name: 'arr', label: 'Array', value: '7, 2, 9, 4, 6' }, { name: 'i', label: 'i', value: '2', small: true }, { name: 'x', label: 'new value', value: '15', small: true }],
            code: `
cout << arr[i];   // read box i
arr[i] = x;       // overwrite box i
cout << arr[i];   // read it again`, codeTitle: 'read_write.cpp',
            parse(v) {
              const arr = V.parseNums(v.arr);
              const i = V.parseInt1(v.i, 'i', -99, 99);
              if (i < 0 || i >= arr.length) throw new Error(`Index ${i} is out of bounds! This array has indexes 0 to ${arr.length - 1}. In C++ this would be a bug that reads garbage memory.`);
              return { arr, i, x: V.parseInt1(v.x, 'the new value') };
            },
            build({ arr, i, x }) {
              const after = arr.slice(); after[i] = x;
              return [
                { arr, ptrs: { i }, marks: { [i]: 'active' }, vars: { i }, line: 1, msg: `Read arr[${i}]: it holds <b>${arr[i]}</b>.` },
                { arr: after, ptrs: { i }, marks: { [i]: 'swap' }, vars: { i, x }, line: 2, msg: `Write: arr[${i}] = ${x}. The old value ${arr[i]} is gone, replaced by <b>${x}</b>.` },
                { arr: after, ptrs: { i }, marks: { [i]: 'found' }, vars: { i, 'arr[i]': x }, line: 3, msg: `Reading again gives <b>${x}</b>. Both operations took one step each.` },
              ];
            },
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'Visiting every box (a loop)',
        tag: 'Try it', learn: 2,
        text: `<p>To do something with every item, use a <b>for loop</b> that runs <code>i</code> from 0 to <code>size - 1</code>. This is called <b>traversing</b> the array.</p>
<p>Example: adding everything up. Each box is visited once, so it is <b>O(n)</b>.</p>`,
        visual(stage) {
          V.player(stage, {
            code: SUM_CODE, codeTitle: 'sum.cpp',
            inputs: [{ name: 'arr', label: 'Array', value: '4, 8, 15, 16, 23, 42' }],
            parse: (v) => ({ arr: V.parseNums(v.arr) }),
            build({ arr }) {
              const F = [{ arr, vars: { total: 0 }, line: 2, msg: 'Start with total = 0.' }];
              let t = 0;
              arr.forEach((v, i) => {
                const m = {}; for (let k = 0; k < i; k++) m[k] = 'done';
                F.push({ arr, ptrs: { i }, marks: Object.assign({}, m, { [i]: 'active' }), vars: { i, total: t }, line: 3, msg: `i = ${i}: look at arr[${i}] = ${v}.` });
                t += v;
                F.push({ arr, ptrs: { i }, marks: Object.assign({}, m, { [i]: 'done' }), vars: { i, total: t }, line: 4, msg: `total = ${t - v} + ${v} = <b>${t}</b>.` });
              });
              F.push({ arr, marks: Object.fromEntries(arr.map((_, k) => [k, 'done'])), vars: { total: t }, line: 6, msg: `Visited all ${arr.length} boxes. The sum is <b>${t}</b>.` });
              return F;
            },
            view: (b) => V.arrayView(b),
            random: () => ({ arr: V.randInts(7, 1, 30).join(', ') }),
          });
        },
      },
      {
        title: 'Inserting in the middle is slow',
        tag: 'Try it', learn: 2,
        text: `<p>Arrays cannot have gaps. To squeeze a new value into the middle, <b>every box after it must shift one step right</b>, like people in a cinema row shuffling over to let a friend sit down.</p>
<p>Insert at the front of n items → n shifts. So insertion is <b>O(n)</b>. Inserting at the very end is cheap (no shifts).</p>
<p>Try inserting at index 0, then at the last index, and compare the shifts.</p>`,
        visual(stage) {
          V.player(stage, {
            code: INSERT_CODE, codeTitle: 'insert.cpp', speed: 800,
            inputs: [{ name: 'arr', label: 'Array', value: '3, 9, 14, 21, 30' }, { name: 'pos', label: 'at index', value: '1', small: true }, { name: 'x', label: 'value', value: '6', small: true }],
            parse(v) {
              const arr = V.parseNums(v.arr, { max: 10 });
              const pos = V.parseInt1(v.pos, 'the index', 0, arr.length);
              return { arr, pos, x: V.parseInt1(v.x, 'the value') };
            },
            build: (d) => insertFrames(d.arr, d.pos, d.x),
            view: (b) => V.arrayView(b),
            legend: [['swap', 'about to shift'], ['cmp', 'just shifted'], ['found', 'new value']],
          });
        },
      },
      {
        title: 'Deleting closes the gap',
        tag: 'Try it', learn: 2,
        text: `<p>Deleting is the same story backwards. Remove a box and <b>everything after it slides left</b> to fill the hole.</p>
<p>Worst case (delete the first item) is <b>O(n)</b>. Deleting the last item is <b>O(1)</b>: nothing needs to move.</p>`,
        visual(stage) {
          V.player(stage, {
            code: DELETE_CODE, codeTitle: 'delete.cpp', speed: 800,
            inputs: [{ name: 'arr', label: 'Array', value: '5, 12, 8, 20, 17, 3' }, { name: 'pos', label: 'delete index', value: '1', small: true }],
            parse(v) {
              const arr = V.parseNums(v.arr, { min: 2, max: 10 });
              return { arr, pos: V.parseInt1(v.pos, 'the index', 0, arr.length - 1) };
            },
            build: (d) => deleteFrames(d.arr, d.pos),
            view: (b) => V.arrayView(b),
            legend: [['no', 'to delete'], ['swap', 'about to shift'], ['cmp', 'just shifted']],
          });
        },
      },
      {
        title: 'vector: an array that grows',
        tag: 'Try it', learn: 3,
        text: `<p>A plain array has a fixed size. C++'s <code>vector</code> can grow with <code>push_back(x)</code>. How?</p>
<p>It secretly keeps <b>spare room</b> (its <b>capacity</b>). When the spare room runs out, it:</p>
<ol><li>grabs a new block <b>twice as big</b>,</li><li>copies everything over,</li><li>throws the old block away.</li></ol>
<p>Copying is slow, but it happens rarely, so on average push_back is still <b>O(1)</b> (called "amortised O(1)"). Press <b>Push</b> a few times.</p>`,
        visual(stage) {
          const P = V.player(stage, {
            inputs: [{ name: 'x', label: 'Value', value: '7', small: true, numeric: true }],
            runLabel: 'Reset',
            speed: 900,
            code: `
vector<int> v;      // size 0, capacity 1
v.push_back(x);     // add to the end
// if size == capacity:
//   capacity *= 2, copy everything, then add`, codeTitle: 'vector.cpp',
            hint: 'Type a number and press <b>Push</b>. Watch what happens when the spare boxes run out.',
            parse: () => ({ items: [], cap: 1, copies: 0 }),
            actions: [{
              label: 'Push',
              run(vals, prev) {
                const x = V.parseInt1(vals.x, 'the value');
                const d = prev ? V.clone(prev) : { items: [], cap: 1, copies: 0 };
                d.last = { items: d.items.slice(), cap: d.cap };
                if (d.items.length === d.cap) { d.grew = true; d.oldCap = d.cap; d.cap *= 2; d.copies += d.items.length; } else d.grew = false;
                d.items.push(x);
                if (d.items.length > 15) throw new Error('That is enough for the demo. Press Reset to start again.');
                return d;
              },
            }],
            build(d, vals, action) {
              const view = (items, cap, extra) => { const arr = []; const m = {}; for (let k = 0; k < cap; k++) { arr.push(k < items.length ? items[k] : null); if (k >= items.length) m[k] = 'empty'; } return Object.assign({ arr, marks: m }, extra); };
              if (!action) return [view([], 1, { vars: { size: 0, capacity: 1, 'total copies': 0 }, line: 1, msg: 'An empty vector with room for 1 item. Press <b>Push</b>.' })];
              const F = [];
              setTimeout(() => P.setInput('x', String(1 + Math.floor(Math.random() * 20))), 0);
              const x = d.items[d.items.length - 1];
              const n0 = d.last.items.length;
              if (d.grew) {
                const full = {}; for (let k = 0; k < n0; k++) full[k] = 'no';
                F.push(view(d.last.items, d.last.cap, { marks: full, vars: { size: n0, capacity: d.last.cap }, line: 3, msg: `No spare room (size ${n0} = capacity ${d.last.cap}).` }));
                const copied = {}; for (let k = 0; k < n0; k++) copied[k] = 'cmp';
                F.push(view(d.last.items, d.cap, { marks: Object.assign(view(d.last.items, d.cap).marks, copied), vars: { size: n0, capacity: d.cap, 'total copies': d.copies }, line: 4, msg: `Grab a new block of <b>${d.cap}</b> boxes and copy the ${n0} old item${n0 === 1 ? '' : 's'} over. (This is the slow, rare part.)` }));
              }
              F.push(view(d.items, d.cap, { marks: Object.assign(view(d.items, d.cap).marks, { [d.items.length - 1]: 'found' }), vars: { size: d.items.length, capacity: d.cap, 'total copies': d.copies }, line: 2, msg: d.grew ? `Now add <b>${x}</b> at the end. Spare boxes left: ${d.cap - d.items.length}.` : `There was spare room, so <b>${x}</b> goes straight in. Fast! Spare boxes left: ${d.cap - d.items.length}.` }));
              return F;
            },
            view: (b) => V.arrayView(b, { cellW: 40, gap: 5 }),
          });
          P.setInput('x', String(1 + Math.floor(Math.random() * 20)));
        },
      },
      {
        title: '2-D arrays: a grid',
        tag: 'Try it', learn: 4,
        text: `<p>A <b>2-D array</b> is an array of rows, like a spreadsheet or a chessboard. You need two indexes: <code>grid[row][col]</code>.</p>
<p>In C++: <code>vector&lt;vector&lt;int&gt;&gt; grid(3, vector&lt;int&gt;(4));</code> makes 3 rows of 4 columns.</p>
<p>Visiting every cell takes two loops (rows, then columns), so it is <b>O(rows × cols)</b>.</p>`,
        visual(stage) {
          const grid = [[5, 1, 8, 3], [2, 9, 4, 7], [6, 0, 3, 1]];
          V.player(stage, {
            inputs: [{ name: 'r', label: 'row', value: '1', small: true }, { name: 'c', label: 'col', value: '2', small: true }],
            code: `
int grid[3][4] = {{5,1,8,3}, {2,9,4,7}, {6,0,3,1}};
for (int r = 0; r < 3; r++)
    for (int c = 0; c < 4; c++)
        cout << grid[r][c];   // visit each cell
int x = grid[row][col];       // direct access: O(1)`, codeTitle: 'grid.cpp',
            speed: 500,
            parse: (v) => ({ r: V.parseInt1(v.r, 'row', 0, 2), c: V.parseInt1(v.c, 'col', 0, 3) }),
            build({ r, c }) {
              const F = [{ grid, rowLabels: ['r0', 'r1', 'r2'], colLabels: ['c0', 'c1', 'c2', 'c3'], line: 1, msg: '3 rows × 4 columns. Row first, then column.' }];
              for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) {
                const m = {}; for (let a = 0; a < 3; a++) for (let b = 0; b < 4; b++) if (a * 4 + b < i * 4 + j) m[a + ',' + b] = 'done';
                m[i + ',' + j] = 'active';
                F.push({ grid, rowLabels: ['r0', 'r1', 'r2'], colLabels: ['c0', 'c1', 'c2', 'c3'], marks: m, vars: { r: i, c: j }, line: 4, msg: `Visit grid[${i}][${j}] = ${grid[i][j]}.` });
              }
              F.push({ grid, rowLabels: ['r0', 'r1', 'r2'], colLabels: ['c0', 'c1', 'c2', 'c3'], marks: { [r + ',' + c]: 'found' }, vars: { row: r, col: c, x: grid[r][c] }, line: 5, msg: `Direct access: grid[${r}][${c}] = <b>${grid[r][c]}</b>. Go to row ${r}, then column ${c}. One step.`, wait: 2 });
              return F;
            },
            view: (b) => V.gridView(b),
          });
        },
      },
      {
        title: 'Trick 1: two pointers',
        tag: 'Try it', learn: 5,
        text: `<p>A very common interview trick: put one pointer at each end and <b>walk them toward each other</b>.</p>
<p>Example: reverse an array in place. Swap the two ends, step inward, repeat until the pointers meet.</p>
<p>Each item is touched once: <b>O(n) time, O(1) extra space</b> (no second array needed).</p>`,
        visual(stage) {
          V.player(stage, {
            code: REV_CODE, codeTitle: 'reverse.cpp',
            inputs: [{ name: 'arr', label: 'Array', value: '1, 2, 3, 4, 5, 6, 7' }],
            parse: (v) => ({ arr: V.parseNums(v.arr, { min: 2 }) }),
            build({ arr: a0 }) {
              const arr = a0.slice(), id = ids(arr), F = [];
              let l = 0, r = arr.length - 1, sw = 0;
              const done = () => { const m = {}; for (let k = 0; k < arr.length; k++) if (k < l || k > r) m[k] = 'done'; return m; };
              F.push({ arr: arr.slice(), ids: id.slice(), ptrs: { left: l, right: r }, vars: { left: l, right: r, swaps: 0 }, line: 2, msg: 'left starts at the first box, right at the last.' });
              while (l < r) {
                F.push({ arr: arr.slice(), ids: id.slice(), ptrs: { left: l, right: r }, marks: Object.assign(done(), { [l]: 'swap', [r]: 'swap' }), vars: { left: l, right: r, swaps: sw }, line: 3, msg: `left (${l}) &lt; right (${r}), so swap ${arr[l]} and ${arr[r]}.` });
                [arr[l], arr[r]] = [arr[r], arr[l]]; [id[l], id[r]] = [id[r], id[l]]; sw++;
                F.push({ arr: arr.slice(), ids: id.slice(), ptrs: { left: l, right: r }, marks: Object.assign(done(), { [l]: 'done', [r]: 'done' }), vars: { left: l, right: r, swaps: sw }, line: 4, msg: 'Swapped! Those two are now in their final spots.' });
                l++; r--;
                F.push({ arr: arr.slice(), ids: id.slice(), ptrs: { left: l, right: r }, marks: done(), vars: { left: l, right: r, swaps: sw }, line: [5, 6], msg: 'Move both pointers one step inward.' });
              }
              F.push({ arr: arr.slice(), ids: id.slice(), marks: Object.fromEntries(arr.map((_, k) => [k, 'done'])), vars: { swaps: sw }, line: 3, msg: `The pointers met, so we stop. Reversed with only <b>${sw}</b> swaps and no extra array.` });
              return F;
            },
            view: (b) => V.arrayView(b),
            random: () => ({ arr: V.randInts(8, 1, 50).join(', ') }),
          });
        },
      },
      {
        title: 'Trick 2: sliding window',
        tag: 'Try it', learn: 5,
        text: `<p>Question: what is the biggest sum of <b>k boxes in a row</b>?</p>
<p>The slow way re-adds all k boxes for every position. The smart way slides a <b>window</b> along: when it moves one step, <b>add the new box coming in, subtract the old box going out</b>.</p>
<p>Like a train window: as the train moves, one tree enters the view and one leaves. That makes it <b>O(n)</b> instead of O(n × k).</p>`,
        visual(stage) {
          V.player(stage, {
            code: WIN_CODE, codeTitle: 'window.cpp',
            inputs: [{ name: 'arr', label: 'Array', value: '2, 1, 5, 1, 3, 2, 6, 1' }, { name: 'k', label: 'k', value: '3', small: true }],
            parse(v) { const arr = V.parseNums(v.arr, { min: 2 }); return { arr, k: V.parseInt1(v.k, 'k', 1, arr.length) }; },
            build({ arr, k }) {
              const F = [];
              let w = 0;
              const win = (a, b, extra) => { const m = {}; for (let i = a; i <= b; i++) m[i] = 'cmp'; return Object.assign(m, extra || {}); };
              for (let i = 0; i < k; i++) { w += arr[i]; F.push({ arr, range: [0, i], marks: win(0, i, { [i]: 'active' }), vars: { window: w }, line: 3, msg: `Build the first window: add arr[${i}] = ${arr[i]} → window = ${w}.` }); }
              let best = w, bestAt = 0;
              F.push({ arr, range: [0, k - 1], marks: win(0, k - 1), vars: { window: w, best }, line: 4, msg: `First window sum = <b>${w}</b>. That is our best so far.` });
              for (let i = k; i < arr.length; i++) {
                w += arr[i];
                F.push({ arr, range: [i - k, i], marks: win(i - k + 1, i - 1, { [i]: 'done', [i - k]: 'no' }), vars: { window: w, best }, line: 6, msg: `Slide right. <b>${arr[i]}</b> comes in: window = ${w}.` });
                w -= arr[i - k];
                F.push({ arr, range: [i - k + 1, i], marks: win(i - k + 1, i, { [i - k]: 'dim' }), vars: { window: w, best }, line: 7, msg: `<b>${arr[i - k]}</b> goes out: window = ${w}.` });
                if (w > best) { best = w; bestAt = i - k + 1; }
                F.push({ arr, range: [i - k + 1, i], marks: win(i - k + 1, i), vars: { window: w, best }, line: 8, msg: `best = max(best, ${w}) = <b>${best}</b>.` });
              }
              F.push({ arr, range: [bestAt, bestAt + k - 1], marks: Object.assign(Object.fromEntries(arr.map((_, j) => [j, 'dim'])), win(bestAt, bestAt + k - 1, {})), vars: { best }, line: 10, msg: `The best window is indexes ${bestAt}–${bestAt + k - 1}, with sum <b>${best}</b>. Each box was added once and removed once: O(n).` });
              Object.keys(F[F.length - 1].marks).forEach((j) => { if (j >= bestAt && j <= bestAt + k - 1) F[F.length - 1].marks[j] = 'found'; });
              return F;
            },
            view: (b) => V.arrayView(b),
            legend: [['cmp', 'inside the window'], ['done', 'coming in'], ['no', 'going out']],
            random: () => ({ arr: V.randInts(9, 1, 9).join(', '), k: '3' }),
          });
        },
      },
      {
        title: 'Array costs at a glance',
        tag: 'Idea', learn: 5,
        text: `<p>Arrays are brilliant at <b>reading by index</b> and terrible at <b>inserting or deleting in the middle</b>.</p>
<p>Keep this table in your head. In the next chapter, linked lists flip these strengths around.</p>`,
        visual(stage) {
          const rows = [['Read / write arr[i]', 'O(1)', 'jump straight to the box'], ['Search (unsorted)', 'O(n)', 'may check every box'], ['Search (sorted)', 'O(log n)', 'binary search'], ['Insert / delete at end', 'O(1)*', '*vector, on average'], ['Insert / delete in middle', 'O(n)', 'everything after must shift']];
          stage.appendChild(h('table', { class: 'big-o-table' }, h('tr', null, h('th', null, 'Operation'), h('th', null, 'Time'), h('th', null, 'Why')), rows.map((r, i) => h('tr', { class: 'fade-in', style: { animationDelay: i * 0.15 + 's' } }, h('td', { style: { fontFamily: 'var(--font)' } }, r[0]), h('td', { class: 'mono', style: { fontWeight: '700', color: r[1].startsWith('O(n)') ? 'var(--c-no)' : 'var(--c-done)' } }, r[1]), h('td', null, r[2])))));
          stage.appendChild(V.code(`
vector<int> v = {7, 2, 9};
v.push_back(4);            // add to end:      O(1) average
int x = v[1];              // read by index:   O(1)
v.insert(v.begin() + 1, 5); // insert middle:  O(n)
v.erase(v.begin());        // delete front:    O(n)
cout << v.size();          // how many items`, 'vector_cheatsheet.cpp').el);
        },
      },
      {
        title: 'Check yourself',
        tag: 'Quiz', learn: 5,
        text: '<p>Five questions about arrays. Tap an answer to see why.</p>',
        quiz: [
          { q: 'An array has 10 items. What is the index of the last item?', options: ['10', '9', '11', '1'], answer: 1, why: 'Indexes start at 0, so the last one is size − 1 = 9.' },
          { q: 'Why is reading arr[i] O(1)?', options: ['Arrays are always small', 'The computer calculates the address directly: start + i × size', 'It uses binary search', 'It caches the answer'], answer: 1, why: 'Boxes are the same size and side by side, so one multiplication finds box i. No searching.' },
          { q: 'Inserting at the front of an array with n items needs how many shifts?', options: ['0', '1', 'n', 'n²'], answer: 2, why: 'Every one of the n items must move one step right to make room: O(n).' },
          { q: 'A vector is full and you push_back. What happens?', options: ['The program crashes', 'It overwrites the last item', 'It allocates a bigger block (about 2×), copies everything, then adds', 'It ignores the new item'], answer: 2, why: 'The vector grows by doubling its capacity. This copy is rare, so push_back is O(1) on average.' },
          { q: 'Max sum of k boxes in a row, done with a sliding window, takes…', options: ['O(n)', 'O(n × k)', 'O(n²)', 'O(log n)'], answer: 0, why: 'Each move adds one box and subtracts one box, so every box is touched a constant number of times: O(n).' },
        ],
      },
    ],
  });
})();
