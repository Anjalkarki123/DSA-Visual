/* Practice — Heap / priority queue
   Each DSA.problem() is one small lesson: problem → slow way → key idea → watch it run → check yourself.
   Problem statements, explanations and code are written in our own words. */
(function () {
  const h = V.h, s = V.s;
  const cl = (o) => JSON.parse(JSON.stringify(o));
  // find the 1-based line of `code` that contains a snippet (so highlights never drift)
  const lineOf = (code) => {
    const L = code.replace(/^\n/, '').split('\n');
    return (t) => { const i = L.findIndex((x) => x.includes(t)); if (i < 0) throw new Error('line not found: ' + t); return i + 1; };
  };

  /* ---------- small shared views ---------- */
  // several views in one visual; each part maps the frame to what its view wants
  function combo(box, parts, dir) {
    const row = dir === 'row';
    const wrap = h('div', { style: { display: 'flex', flexDirection: row ? 'row' : 'column', flexWrap: row ? 'wrap' : 'nowrap', gap: row ? '18px' : '4px', width: '100%', alignItems: row ? 'flex-start' : 'center', justifyContent: 'center' } });
    box.appendChild(wrap);
    const views = parts.filter(Boolean).map((p) => {
      const col = h('div', { style: Object.assign({ display: 'flex', flexDirection: 'column', alignItems: 'center', width: row ? 'auto' : '100%' }, p.style || {}) });
      if (p.title) col.appendChild(h('div', { class: 'small muted', style: { margin: '2px 0' } }, p.title));
      const el = h('div', { style: { width: '100%', display: 'flex', justifyContent: 'center' } });
      col.appendChild(el);
      wrap.appendChild(col);
      return { v: p.make(el), map: p.map, all: null, mapped: null };
    });
    return {
      update(f, i, all) {
        views.forEach((x) => {
          if (!x.map) return x.v.update(f, i, all);
          if (all && all !== x.all) { x.all = all; x.mapped = all.map(x.map); }
          x.v.update(x.map(f), i, x.mapped || undefined);
        });
      },
    };
  }
  // a wrapping row of little text chips. frame: items [text], marks {i: cls}
  function chipsView(box, o = {}) {
    const wrap = h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center', justifyContent: 'center', minHeight: '38px', minWidth: '120px', maxWidth: (o.maxW || 560) + 'px', padding: '6px 10px', borderRadius: '10px', border: '1px dashed var(--line)', background: 'var(--surface)' } });
    box.appendChild(wrap);
    return {
      update(f) {
        wrap.innerHTML = '';
        const items = f.items || [];
        if (!items.length) wrap.appendChild(h('span', { class: 'small muted' }, o.empty || 'empty'));
        items.forEach((t, i) => {
          const m = f.marks && f.marks[i];
          const on = m && m !== 'dim';
          wrap.appendChild(h('span', { style: { fontFamily: 'var(--mono)', fontWeight: '700', fontSize: '14px', padding: '3px 9px', borderRadius: '7px', border: '2px solid ' + (on ? `var(--c-${m})` : 'var(--line)'), background: on ? `var(--c-${m}-soft)` : 'var(--surface-2)', opacity: m === 'dim' ? '0.4' : '' } }, String(t)));
        });
      },
    };
  }
  // big number boxes. frame: stat [[title, value, colour?]]
  function statView(box) {
    const row = h('div', { class: 'row', style: { margin: '4px 0', justifyContent: 'center' } });
    box.appendChild(row);
    return {
      update(f) {
        row.innerHTML = '';
        (f.stat || []).forEach(([t, v, col]) => row.appendChild(h('div', { class: 'box-lg' }, h('div', { class: 't' }, t), h('div', { class: 'v', style: { color: col || 'var(--accent)' } }, String(v)))));
      },
    };
  }
  // a heap drawn as a tree. pick(f) -> {items:[{id,v,name?}], mk:{index: cls}}
  function heapTreePart(pick, o = {}) {
    return {
      title: o.title, style: o.style,
      make: (el) => V.treeView(el, { minDepth: o.depth || 2, width: o.width || 560, maxWidth: o.maxWidth || 460, r: o.r || 20 }),
      map: (f) => {
        const hp = pick(f) || {}, items = hp.items || [], mk = hp.mk || {};
        const marks = {}, labels = {};
        items.forEach((it, i) => { if (mk[i]) marks[it.id] = mk[i] === 'found' ? 'done' : mk[i]; if (it.name != null) labels[it.id] = it.name; });
        return { tree: V.heapTree(items), marks, labels };
      },
    };
  }
  // the same heap as its array
  function heapArrPart(pick, o = {}) {
    return {
      title: o.title, style: o.style,
      make: (el) => V.arrayView(el, { cellW: o.cellW || 40, gap: 6 }),
      map: (f) => {
        const hp = pick(f) || {}, items = hp.items || [];
        const named = items.some((x) => x.name != null);
        return { arr: items.map((x) => x.v), ids: items.map((x) => x.id), marks: hp.mk || {}, labels: named ? Object.fromEntries(items.map((x, i) => [i, x.name])) : null };
      },
    };
  }
  const chipsPart = (title, pick, o) => ({ title, make: (el) => chipsView(el, o), map: pick });
  const statPart = { make: (el) => statView(el), map: (f) => ({ stat: f.stat }) };

  /* ---------- a tiny binary heap that reports every move ---------- */
  // items are {id, v, name?}; max = true for a max-heap
  const heapOf = (max) => ({ items: [], max });
  const above = (H, a, b) => (H.max ? a.v > b.v : a.v < b.v);
  const word = (H) => (H.max ? 'bigger' : 'smaller');
  function hPush(H, it, rec) {
    const a = H.items;
    a.push(it);
    let i = a.length - 1;
    if (rec) rec('add', i);
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (!above(H, a[i], a[p])) break;
      [a[i], a[p]] = [a[p], a[i]];
      if (rec) rec('swap', p, i);
      i = p;
    }
  }
  function hPop(H, rec) {
    const a = H.items;
    const top = a[0];
    const last = a.pop();
    if (!a.length) { if (rec) rec('empty'); return top; }
    a[0] = last;
    if (rec) rec('moved', 0);
    let i = 0;
    for (;;) {
      const l = 2 * i + 1, r = l + 1;
      let b = i;
      if (l < a.length && above(H, a[l], a[b])) b = l;
      if (r < a.length && above(H, a[r], a[b])) b = r;
      if (b === i) break;
      [a[i], a[b]] = [a[b], a[i]];
      if (rec) rec('swap', i, b);
      i = b;
    }
    return top;
  }
  const showV = (x) => (x.name != null ? x.name : x.v);
  // push with a frame at each step. frame(mk, msg)
  function pushFrames(H, it, frame, show) {
    show = show || showV;
    hPush(H, it, (kind, i, j) => {
      if (kind === 'add') frame({ [i]: 'active' }, `Add <b>${show(it)}</b> at the bottom of the heap.`);
      else frame({ [i]: 'swap', [j]: 'swap' }, `<b>${show(it)}</b> is ${word(H)} than its parent, so they swap. It moves up.`);
    });
  }
  // pop with a frame at each step. Returns the removed item.
  function popFrames(H, frame, show) {
    show = show || showV;
    const top = H.items[0];
    hPop(H, (kind, i, j) => {
      if (kind === 'empty') frame({}, `Remove <b>${show(top)}</b>. The heap is now empty.`);
      else if (kind === 'moved') frame({ 0: 'active' }, `Remove <b>${show(top)}</b>. The last item, <b>${show(H.items[0])}</b>, jumps into the empty top spot.`);
      else frame({ [i]: 'swap', [j]: 'swap' }, `Its child <b>${show(H.items[i])}</b> is ${word(H)}, so they swap. <b>${show(H.items[j])}</b> sinks down.`);
    });
    return top;
  }
  const quietHeap = (max, list) => { const H = heapOf(max); list.forEach((it) => hPush(H, it)); return H; };

  /* ===================== 1. Kth Largest Element in a Stream ===================== */
  const KS_CODE = `
class KthLargest {
    int k;
    priority_queue<int, vector<int>, greater<int>> heap;  // min-heap
public:
    KthLargest(int k, vector<int>& nums) : k(k) {
        for (int x : nums) add(x);        // feed in the first numbers
    }
    int add(int val) {
        heap.push(val);                   // let the new number in
        if (heap.size() > k) {
            heap.pop();                   // too many: drop the smallest
        }
        return heap.top();                // smallest of the k biggest
    }
};`;
  const KS = lineOf(KS_CODE);
  function ksFrames(d) {
    const F = [], H = heapOf(false), k = d.k, seen = d.seen.slice();
    H.items = cl(d.items);
    let id = d.nextId;
    const top = () => (H.items.length ? H.items[0].v : '—');
    const fr = (mk, msg, line, extra) => F.push(Object.assign({ stream: seen.slice(), smk: seen.length ? { [seen.length - 1]: 'active' } : {}, hp: { items: cl(H.items), mk: mk || {} }, vars: { k, 'heap size': H.items.length, 'heap.top()': top() }, line, msg }, extra));
    if (d.ctor) fr({}, `k = <b>${k}</b>. The min-heap will hold the <b>${k} biggest</b> numbers seen so far. The smallest of them sits on top.`, KS('KthLargest(int k'), { smk: {} });
    d.add.forEach((x) => {
      seen.push(x);
      fr({}, `add(<b>${x}</b>)`, KS('int add('));
      pushFrames(H, { id: 'h' + id++, v: x }, (mk, msg) => fr(mk, msg, KS('heap.push(val)')));
      if (H.items.length > k) {
        fr({ 0: 'no' }, `${H.items.length} numbers in the heap, but we only keep ${k}. The top, <b>${H.items[0].v}</b>, is the smallest, so it cannot be one of the ${k} biggest.`, KS('heap.size() > k'));
        popFrames(H, (mk, msg) => fr(mk, msg, KS('heap.pop()')));
      }
      const all = H.items.map((it) => it.v).sort((a, b) => b - a);
      if (H.items.length < k) fr({ 0: 'found' }, `Only ${H.items.length} number${H.items.length === 1 ? '' : 's'} so far (fewer than k). Return the top, <b>${top()}</b>. (Real calls always have at least k numbers.)`, KS('return heap.top()'));
      else fr({ 0: 'found' }, `The heap holds the ${k} biggest: ${all.join(', ')}. The smallest of them, <b>${top()}</b>, is the <b>${k}${k === 1 ? 'st' : k === 2 ? 'nd' : k === 3 ? 'rd' : 'th'} largest</b>. Return it.`, KS('return heap.top()'), { wait: 1.4 });
    });
    d.after = { items: cl(H.items), nextId: id, seen };
    return F;
  }

  DSA.problem({
    slug: 'kth-largest-stream', cat: 'heap', n: 1,
    title: 'Kth Largest Element in a Stream', diff: 'Easy', pattern: 'Min-heap of size k', chapter: 'heaps',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>Numbers arrive one at a time, like scores in a game. After each new number, report the <b>k-th largest</b> number seen so far.</p>
<p>Build a class with <code>add(val)</code> that stores the number and returns the current k-th largest.</p>
<p>Example with k = 2: start with <code>[5, 1]</code>. add(7) → 5. add(3) → 5. add(9) → <b>7</b>.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            build: () => [
              { arr: [5, 1], msg: 'k = 2. Start with 5 and 1.' },
              { arr: [5, 1, 7], marks: { 2: 'active', 0: 'found' }, msg: 'add(7): the two biggest are 7 and 5. The 2nd largest is <b>5</b>.' },
              { arr: [5, 1, 7, 3], marks: { 3: 'active', 0: 'found' }, msg: 'add(3): still 7 and 5 on top. Answer <b>5</b>.' },
              { arr: [5, 1, 7, 3, 9], marks: { 4: 'active', 2: 'found' }, msg: 'add(9): now 9 and 7 are the two biggest. Answer <b>7</b>.' },
            ],
            view: (b) => V.arrayView(b, { noIdx: true }),
          });
        },
      },
      {
        title: 'The slow way: sort after every add', tag: 'Idea',
        text: `<p>Keep every number in a list. After each add, sort the list (biggest first) and read position k.</p>
<p>Sorting costs <b>O(n log n)</b> on every add, and the list keeps growing. After a million scores that is painfully slow.</p>`,
        visual(stage) {
          const stream = [5, 1, 7, 3, 9];
          DSA.scene(stage, {
            speed: 1200,
            build() {
              const F = [];
              for (let n = 3; n <= stream.length; n++) {
                const part = stream.slice(0, n);
                F.push({ arr: part, marks: { [n - 1]: 'active' }, msg: `add(${stream[n - 1]}). The list now has ${n} numbers.` });
                const sorted = part.slice().sort((a, b) => b - a);
                F.push({ arr: sorted, marks: Object.assign(Object.fromEntries(sorted.map((_, i) => [i, 'cmp'])), { 1: 'found' }), msg: `Sort all ${n} again (biggest first) and read position 2: <b>${sorted[1]}</b>. All that work for one answer!` });
              }
              return F;
            },
            view: (b) => V.arrayView(b, { noIdx: true }),
          });
        },
      },
      {
        title: 'The key idea: a "top k" club with a bouncer', tag: 'Analogy',
        text: `<p>Picture a club with only <b>k seats</b>. The weakest member sits by the door. When a new number arrives, it takes a seat; if the club is over-full, the <b>weakest member leaves</b>.</p>
<p>The weakest member of the club is exactly the <b>k-th largest</b> overall. A <b>min-heap</b> keeps that weakest member on top, so finding it is O(1) and each add costs only <b>O(log k)</b>.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1100, vizClass: 'tall',
            build: () => ksFrames({ k: 2, items: [], nextId: 0, seen: [], add: [5, 1, 7, 3, 9], ctor: true }).filter((f, i, A) => i === 0 || f.line !== A[i - 1].line || i === A.length - 1),
            view: (b) => combo(b, [chipsPart('numbers seen', (f) => ({ items: f.stream, marks: f.smk })), heapTreePart((f) => f.hp, { title: 'the club (min-heap, weakest on top)' })]),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>Each <code>add(val)</code> does three things:</p>
<ol><li>Push <code>val</code> into the min-heap.</li><li>If the heap has more than k numbers, pop the smallest.</li><li>Return the top.</li></ol>
<p>Press <b>Run</b> to build the class, then type a number and press <b>Add</b> to stream more in.</p>`,
        visual(stage) {
          let P = null;
          P = V.player(stage, {
            code: KS_CODE, codeTitle: 'kth_largest_stream.cpp', vizClass: 'tall', speed: 1000,
            inputs: [{ name: 'k', label: 'k', value: '3', small: true, numeric: true }, { name: 'nums', label: 'start with', value: '4, 8, 2' }, { name: 'val', label: 'new number', value: '6', small: true, numeric: true }],
            hint: 'k from 1 to 5. Start with 0–8 numbers (0–99). <b>Add</b> streams in the new number.',
            parse: (v) => ({ k: V.parseInt1(v.k, 'k', 1, 5), items: [], nextId: 0, seen: [], add: v.nums.trim() ? V.parseNums(v.nums, { max: 8, lo: 0, hi: 99 }) : [], ctor: true }),
            build: (d) => ksFrames(d),
            actions: [{
              label: 'Add',
              run(vals, prev) {
                if (!prev || !prev.after) throw new Error('Press Run first.');
                const x = V.parseInt1(vals.val, 'the new number', 0, 99);
                if (prev.after.seen.length >= 14) throw new Error('That is plenty for the demo. Press Run to start again.');
                setTimeout(() => P && P.setInput('val', String(Math.floor(Math.random() * 40))), 0);
                return { k: prev.k, items: prev.after.items, nextId: prev.after.nextId, seen: prev.after.seen, add: [x], ctor: false };
              },
            }],
            view: (b) => combo(b, [chipsPart('numbers seen so far', (f) => ({ items: f.stream, marks: f.smk })), heapTreePart((f) => f.hp), heapArrPart((f) => f.hp, { title: 'the same min-heap as an array' })]),
            legend: [['active', 'new number'], ['swap', 'just swapped'], ['no', 'about to be dropped'], ['found', 'the answer (top)']],
            random: () => ({ k: String(1 + Math.floor(Math.random() * 3)), nums: V.randInts(4, 1, 40).join(', '), val: String(Math.floor(Math.random() * 40)) }),
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'Why a <b>min</b>-heap when we want a large number?', options: ['Min-heaps are faster', 'The k-th largest is the smallest of the k biggest, so it should be on top', 'C++ only has min-heaps', 'To save memory'], answer: 1, why: 'We keep the k biggest numbers. The smallest of those is the answer, and a min-heap puts the smallest on top.' },
          { q: 'What does one add() cost?', options: ['O(1)', 'O(log k)', 'O(n)', 'O(n log n)'], answer: 1, why: 'The heap never holds more than k + 1 numbers, so push and pop are O(log k).' },
          { q: 'How much memory does the class use?', options: ['O(1)', 'O(k)', 'O(n) for all numbers seen', 'O(n²)'], answer: 1, why: 'Numbers that drop out are forgotten forever. Only k numbers are kept.' },
        ],
      },
    ],
  });

  /* ===================== 2. Last Stone Weight ===================== */
  const LS_CODE = `
int lastStoneWeight(vector<int>& stones) {
    priority_queue<int> heap(stones.begin(), stones.end());  // max-heap
    while (heap.size() > 1) {
        int a = heap.top(); heap.pop();   // heaviest stone
        int b = heap.top(); heap.pop();   // second heaviest
        if (a != b) {
            heap.push(a - b);             // the leftover piece goes back
        }
    }
    return heap.empty() ? 0 : heap.top();
}`;
  const LS = lineOf(LS_CODE);
  function lsFrames(stones) {
    const F = [];
    let id = 0;
    const H = quietHeap(true, stones.map((v) => ({ id: 's' + id++, v })));
    let smash = null, round = 0;
    const fr = (mk, msg, line, extra) => F.push(Object.assign({ hp: { items: cl(H.items), mk: mk || {} }, stat: smash, vars: { 'heap size': H.items.length, round }, line, msg }, extra));
    fr({}, `Put all ${stones.length} stones into a <b>max-heap</b>. The heaviest stone is always on top.`, LS('priority_queue<int> heap'));
    while (H.items.length > 1) {
      round++;
      smash = null;
      fr({}, `${H.items.length} stones left, so smash again (round ${round}).`, LS('while (heap.size() > 1)'));
      fr({ 0: 'found' }, `a = top = <b>${H.items[0].v}</b>, the heaviest stone.`, LS('int a ='));
      const a = popFrames(H, (mk, msg) => fr(mk, msg, LS('int a ='))).v;
      smash = [['a', a]];
      fr({ 0: 'found' }, `b = top = <b>${H.items[0].v}</b>, the next heaviest.`, LS('int b ='));
      const b = popFrames(H, (mk, msg) => fr(mk, msg, LS('int b ='))).v;
      smash = [['a', a], ['b', b], ['left over', a === b ? 'nothing' : a - b, a === b ? 'var(--c-no)' : 'var(--c-done)']];
      if (a === b) fr({}, `${a} and ${b} weigh the same: both stones are destroyed. 💥`, LS('if (a != b)'));
      else {
        fr({}, `${a} − ${b} = <b>${a - b}</b>. A smaller piece survives and goes back in.`, LS('if (a != b)'));
        pushFrames(H, { id: 's' + id++, v: a - b }, (mk, msg) => fr(mk, msg, LS('heap.push(a - b)')));
      }
    }
    smash = null;
    const ans = H.items.length ? H.items[0].v : 0;
    fr(H.items.length ? { 0: 'found' } : {}, H.items.length ? `One stone is left. Return its weight: <b>${ans}</b>.` : 'No stones are left. Return <b>0</b>.', LS('return heap.empty()'), { stat: [['answer', ans, 'var(--c-done)']], wait: 1.5 });
    return F;
  }

  DSA.problem({
    slug: 'last-stone-weight', cat: 'heap', n: 2,
    title: 'Last Stone Weight', diff: 'Easy', pattern: 'Max-heap simulation', chapter: 'heaps',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>You have a pile of stones with weights. Each turn, take the <b>two heaviest</b> and smash them together:</p>
<ul><li>Same weight → both disappear.</li><li>Different → the lighter one disappears and the heavier one shrinks by the lighter's weight.</li></ul>
<p>Repeat until at most one stone is left. Return its weight, or <b>0</b> if none are left.</p>
<p>Example: <code>[3, 7, 2]</code> → smash 7 and 3 → 4 is left: <code>[4, 2]</code> → smash → <code>[2]</code> → answer <b>2</b>.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            build: () => [
              { arr: [3, 7, 2], msg: 'Stones: 3, 7 and 2.' },
              { arr: [3, 7, 2], marks: { 0: 'cmp', 1: 'cmp' }, msg: 'The two heaviest are 7 and 3. Smash!' },
              { arr: [4, 2], marks: { 0: 'active' }, msg: '7 − 3 = 4 survives. Now we have 4 and 2.' },
              { arr: [4, 2], marks: { 0: 'cmp', 1: 'cmp' }, msg: 'Smash 4 and 2.' },
              { arr: [2], marks: { 0: 'found' }, msg: 'Only one stone left: answer <b>2</b>.' },
            ],
            view: (b) => V.arrayView(b, { noIdx: true }),
          });
        },
      },
      {
        title: 'The slow way: search for the two heaviest each turn', tag: 'Idea',
        text: `<p>Keep the stones in a plain list. Every turn, scan the whole list to find the heaviest and the second heaviest.</p>
<p>Each scan is O(n), and there can be up to n turns, so this is <b>O(n²)</b>. Sorting every turn is even worse.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 650,
            build() {
              const F = [];
              let a = [2, 7, 4, 1, 8, 1];
              let scans = 0;
              while (a.length > 1) {
                let b1 = -1, b2 = -1;
                for (let i = 0; i < a.length; i++) {
                  scans++;
                  if (b1 < 0 || a[i] > a[b1]) { b2 = b1; b1 = i; } else if (b2 < 0 || a[i] > a[b2]) b2 = i;
                  const m = { [i]: 'active' }; if (b1 >= 0 && b1 !== i) m[b1] = 'cmp'; if (b2 >= 0 && b2 !== i) m[b2] = 'cmp';
                  F.push({ arr: a.slice(), marks: m, vars: { 'items looked at': scans }, msg: `Scanning for the two heaviest… looking at ${a[i]}.` });
                }
                const x = a[b1], y = a[b2];
                F.push({ arr: a.slice(), marks: { [b1]: 'found', [b2]: 'found' }, vars: { 'items looked at': scans }, msg: `Heaviest two: ${x} and ${y}.` });
                a = a.filter((_, i) => i !== b1 && i !== b2);
                if (x !== y) a.push(x - y);
                if (scans > 20) break;
              }
              F.push({ arr: a.slice(), vars: { 'items looked at': scans }, msg: 'Every turn re-reads the whole list. That adds up to <b>O(n²)</b>.' });
              return F;
            },
            view: (b) => V.arrayView(b, { noIdx: true }),
          });
        },
      },
      {
        title: 'The key idea: a max-heap hands you the heaviest', tag: 'Analogy',
        text: `<p>Think of a <b>tournament ladder</b> where the champion is always at the top. Take the champion out, and the ladder quickly fixes itself to show the next champion.</p>
<p>A <b>max-heap</b> is that ladder. Taking the top out and putting a piece back are both <b>O(log n)</b>, so the whole game is <b>O(n log n)</b>.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1500,
            build() {
              const H = quietHeap(true, [2, 7, 4, 1, 8, 1].map((v, i) => ({ id: 'k' + i, v })));
              const F = [{ hp: { items: cl(H.items), mk: { 0: 'found' } }, msg: 'Stones 2, 7, 4, 1, 8, 1 in a max-heap. The heaviest, <b>8</b>, is on top.' }];
              hPop(H);
              F.push({ hp: { items: cl(H.items), mk: { 0: 'found' } }, msg: 'Take 8 out. The heap fixes itself, and the next heaviest, <b>7</b>, rises to the top.' });
              hPop(H);
              hPush(H, { id: 'k9', v: 1 });
              F.push({ hp: { items: cl(H.items), mk: { [H.items.findIndex((x) => x.id === 'k9')]: 'active' } }, msg: 'Smash 8 and 7: the piece of weight 1 goes back in. No scanning needed!' });
              return F;
            },
            view: (b) => combo(b, [heapTreePart((f) => f.hp)]),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>Put every stone in a max-heap. While at least two stones remain:</p>
<ol><li>Pop the top: that is <code>a</code>.</li><li>Pop again: that is <code>b</code>.</li><li>If they differ, push <code>a − b</code> back.</li></ol>
<p>Return the last stone, or 0.</p>`,
        visual(stage) {
          V.player(stage, {
            code: LS_CODE, codeTitle: 'last_stone_weight.cpp', vizClass: 'tall', speed: 950,
            inputs: [{ name: 'stones', label: 'stones', value: '2, 7, 4, 1, 8, 1' }],
            hint: 'Up to 9 weights from 1 to 30.',
            parse: (v) => ({ stones: V.parseNums(v.stones, { max: 9, lo: 1, hi: 30 }) }),
            build: (d) => lsFrames(d.stones),
            view: (b) => combo(b, [heapTreePart((f) => f.hp), heapArrPart((f) => f.hp, { title: 'max-heap as an array' }), statPart]),
            legend: [['found', 'the top (taken out)'], ['active', 'moving item'], ['swap', 'just swapped']],
            random: () => ({ stones: V.randInts(6, 1, 20).join(', ') }),
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Two quick questions.</p>',
        quiz: [
          { q: 'What is the time complexity with a max-heap?', options: ['O(n)', 'O(n log n)', 'O(n²)', 'O(log n)'], answer: 1, why: 'There are at most n − 1 rounds, and each round does a few O(log n) heap operations.' },
          { q: 'Stones [4, 4]. What is returned?', options: ['4', '8', '0', '1'], answer: 2, why: 'Equal stones destroy each other, the heap is empty, so we return 0.' },
        ],
      },
    ],
  });

  /* ===================== 3. K Closest Points to Origin ===================== */
  const KC_CODE = `
vector<vector<int>> kClosest(vector<vector<int>>& points, int k) {
    // max-heap of {distance², index}: the farthest kept point is on top
    priority_queue<pair<int, int>> heap;
    for (int i = 0; i < points.size(); i++) {
        int x = points[i][0], y = points[i][1];
        heap.push({x * x + y * y, i});
        if (heap.size() > k) {
            heap.pop();                  // throw out the farthest
        }
    }
    vector<vector<int>> res;
    while (!heap.empty()) {
        res.push_back(points[heap.top().second]);
        heap.pop();
    }
    return res;
}`;
  const KC = lineOf(KC_CODE);
  const NAMES = 'ABCDEFGHIJ';
  // coordinate plane with lettered points. frame: pmk {i: cls}, ring (distance² or null)
  function planeView(box, pts) {
    const S = 300, C = S / 2, U = 24;
    const svg = s('svg', { class: 'sv', viewBox: `0 0 ${S} ${S}` });
    svg.style.maxWidth = '280px';
    for (let k = -6; k <= 6; k++) {
      const p = C + k * U;
      svg.appendChild(s('line', { x1: p, y1: 6, x2: p, y2: S - 6, style: { stroke: 'var(--line)', strokeWidth: k === 0 ? 2.5 : 1, opacity: k === 0 ? 1 : 0.6 } }));
      svg.appendChild(s('line', { x1: 6, y1: p, x2: S - 6, y2: p, style: { stroke: 'var(--line)', strokeWidth: k === 0 ? 2.5 : 1, opacity: k === 0 ? 1 : 0.6 } }));
    }
    const ring = s('circle', { cx: C, cy: C, r: 0, style: { fill: 'var(--c-done-soft)', fillOpacity: 0.35, stroke: 'var(--c-done)', strokeWidth: 2, strokeDasharray: '6 4', transition: 'r .4s, opacity .3s', opacity: 0 } });
    svg.appendChild(ring);
    svg.appendChild(s('circle', { cx: C, cy: C, r: 4, style: { fill: 'var(--ink)' } }));
    svg.appendChild(s('text', { x: C - 10, y: C + 12, text: 'O', style: { fontSize: '11px', fill: 'var(--muted)' } }));
    const dots = pts.map(([x, y], i) => {
      const c = s('circle', { r: 11, style: { transition: 'fill .3s, stroke .3s, opacity .3s', strokeWidth: 2.5 } });
      const t = s('text', { text: NAMES[i], style: { fontSize: '11px' } });
      const g = s('g', { transform: `translate(${C + x * U},${C - y * U})` }, c, t);
      svg.appendChild(g);
      return { g, c };
    });
    box.appendChild(svg);
    return {
      update(f) {
        dots.forEach(({ g, c }, i) => {
          const m = f.pmk && f.pmk[i];
          const on = m && m !== 'dim';
          c.style.fill = on ? `var(--c-${m}-soft)` : 'var(--surface)';
          c.style.stroke = on ? `var(--c-${m})` : 'var(--muted)';
          g.style.opacity = m === 'dim' ? '0.3' : '';
        });
        if (f.ring) { ring.setAttribute('r', Math.sqrt(f.ring) * U); ring.style.opacity = '1'; } else ring.style.opacity = '0';
      },
    };
  }
  function parsePoints(str) {
    const parts = String(str).split(',').map((x) => x.trim()).filter(Boolean);
    if (parts.length < 1) throw new Error('Please type at least one point, like "1 2, -3 0".');
    if (parts.length > 8) throw new Error('Please use at most 8 points so everything fits.');
    return parts.map((p) => {
      const xy = p.split(/\s+/);
      if (xy.length !== 2 || !xy.every((t) => /^-?\d+$/.test(t))) throw new Error(`"${p}" should be two whole numbers, like "2 -1".`);
      const [x, y] = xy.map(Number);
      if (Math.abs(x) > 5 || Math.abs(y) > 5) throw new Error('Please keep coordinates between -5 and 5.');
      return [x, y];
    });
  }
  function kcFrames(pts, k) {
    const F = [], H = heapOf(true), res = [];
    const d2 = (i) => pts[i][0] * pts[i][0] + pts[i][1] * pts[i][1];
    const state = {};
    const show = (it) => it.name;
    const fr = (mk, msg, line, extra) => {
      const pmk = Object.assign({}, state);
      H.items.forEach((it) => (pmk[it.pi] = 'done'));
      F.push(Object.assign({ hp: { items: cl(H.items), mk: mk || {} }, pmk, ring: H.items.length === k ? H.items[0].v : null, res: res.slice(), vars: { k, 'heap size': H.items.length }, line, msg }, extra));
    };
    fr({}, `Keep a <b>max-heap</b> of at most k = ${k} points, ordered by distance². The <b>farthest</b> kept point is on top.`, KC('priority_queue<pair'));
    pts.forEach(([x, y], i) => {
      const d = d2(i);
      state[i] = 'active';
      fr({}, `Point <b>${NAMES[i]}</b> = (${x}, ${y}). Distance² = ${x}² + ${y}² = <b>${d}</b>. (No square root needed: bigger d² means farther.)`, KC('int x = points[i][0]'), { vars: { k, i, 'd²': d, 'heap size': H.items.length } });
      delete state[i];
      pushFrames(H, { id: 'p' + i, v: d, name: NAMES[i], pi: i }, (mk, msg) => fr(mk, msg, KC('heap.push({x * x')), show);
      if (H.items.length > k) {
        const far = H.items[0];
        fr({ 0: 'no' }, `Too many points (${H.items.length} > ${k}). The farthest one, <b>${far.name}</b> (d² = ${far.v}), cannot be among the ${k} closest.`, KC('heap.size() > k'));
        popFrames(H, (mk, msg) => fr(mk, msg, KC('throw out the farthest')), show);
        state[far.pi] = 'no';
      }
    });
    fr({}, `All points checked. The ${H.items.length} point${H.items.length === 1 ? '' : 's'} still in the heap are the closest.`, KC('vector<vector<int>> res;'));
    while (H.items.length) {
      const t = H.items[0];
      res.push(`${t.name}(${pts[t.pi][0]},${pts[t.pi][1]})`);
      hPop(H);
      state[t.pi] = 'found';
      fr({}, `Move <b>${t.name}</b> into the answer.`, KC('res.push_back'));
    }
    fr({}, `Answer: <b>${res.join(', ')}</b> (any order is fine).`, KC('return res;'), { wait: 1.5 });
    return F;
  }

  DSA.problem({
    slug: 'k-closest-points', cat: 'heap', n: 3,
    title: 'K Closest Points to Origin', diff: 'Medium', pattern: 'Max-heap of size k', chapter: 'heaps',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>You get some points <code>(x, y)</code> on a grid and a number k. Return the <b>k points closest to the origin</b> (0, 0). Any order is fine.</p>
<p>Example: points (1, 3), (−2, 1), (4, 0) with k = 2 → <b>(−2, 1) and (1, 3)</b>. Their squared distances are 5 and 10; (4, 0) is at 16.</p>`,
        visual(stage) {
          const pts = [[1, 3], [-2, 1], [4, 0]];
          DSA.scene(stage, {
            build: () => [
              { pmk: {}, msg: 'Three points: A (1, 3), B (−2, 1), C (4, 0). Which 2 are closest to the centre O?' },
              { pmk: { 0: 'cmp', 1: 'cmp', 2: 'cmp' }, msg: 'Distance² = x² + y²: A → 10, B → 5, C → 16.' },
              { pmk: { 0: 'found', 1: 'found', 2: 'dim' }, ring: 10, msg: 'The 2 closest are <b>B and A</b>. C is outside the circle.' },
            ],
            view: (b) => planeView(b, pts),
          });
        },
      },
      {
        title: 'The slow way: sort every point by distance', tag: 'Idea',
        text: `<p>Work out every distance, sort all n points, and take the first k.</p>
<p>That is <b>O(n log n)</b>. It works, but it sorts points we will throw away anyway. When k is small and n is huge, we can do better.</p>`,
        visual(stage) {
          const pts = [[3, 3], [1, -1], [-4, 2], [0, 2], [2, -3]];
          DSA.scene(stage, {
            speed: 1300,
            build() {
              const d = pts.map(([x, y]) => x * x + y * y);
              const order = d.map((v, i) => i).sort((a, b) => d[a] - d[b]);
              return [
                { arr: d, labels: Object.fromEntries(d.map((_, i) => [i, NAMES[i]])), msg: 'Distance² of every point.' },
                { arr: order.map((i) => d[i]), ids: order.map((i) => 'c' + i), labels: Object.fromEntries(order.map((p, i) => [i, NAMES[p]])), marks: { 0: 'found', 1: 'found' }, msg: 'Sort all of them and keep the first k = 2. We sorted all 5 just to keep 2.' },
              ];
            },
            view: (b) => V.arrayView(b, { noIdx: true }),
          });
        },
      },
      {
        title: 'The key idea: keep only the best k, kick out the farthest', tag: 'Analogy',
        text: `<p>Imagine k chairs near a campfire. Each new person sits down; if there are too many, the person <b>farthest from the fire</b> has to leave.</p>
<p>To find "the farthest" fast, use a <b>max-heap by distance</b>: the farthest kept point sits on top. Each point costs <b>O(log k)</b>, so the total is <b>O(n log k)</b>.</p>`,
        visual(stage) {
          const pts = [[3, 3], [1, -1], [-4, 2], [0, 2], [2, -3]];
          DSA.scene(stage, {
            speed: 1100,
            build: () => kcFrames(pts, 2).filter((f) => !/swap|jumps/.test(f.msg)),
            view: (b) => combo(b, [{ make: (el) => planeView(el, pts), map: (f) => f }, heapTreePart((f) => f.hp, { title: 'max-heap by distance²', width: 420, maxWidth: 320 })], 'row'),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>For every point:</p>
<ol><li>Push <code>{distance², index}</code> into a max-heap.</li><li>If the heap has more than k points, pop the top (the farthest).</li></ol>
<p>At the end, the heap holds the k closest. The dashed circle shows how far the farthest kept point is.</p>`,
        visual(stage) {
          V.player(stage, {
            code: KC_CODE, codeTitle: 'k_closest.cpp', vizClass: 'tall', speed: 1000,
            inputs: [{ name: 'pts', label: 'points', value: '3 3, 1 -1, -4 2, 0 2, 2 -3, -1 -2' }, { name: 'k', label: 'k', value: '3', small: true, numeric: true }],
            hint: 'Points as "x y", separated by commas. Up to 8 points, coordinates −5 to 5.',
            parse: (v) => { const pts = parsePoints(v.pts); return { pts, k: V.parseInt1(v.k, 'k', 1, pts.length) }; },
            build: (d) => kcFrames(d.pts, d.k),
            view: (b, d) => combo(b, [
              { make: (el) => combo(el, [{ make: (e2) => planeView(e2, d.pts), map: (f) => f }, heapTreePart((f) => f.hp, { title: 'max-heap (top = farthest kept)', width: 420, maxWidth: 320 })], 'row') },
              chipsPart('answer', (f) => ({ items: f.res }), { empty: 'not built yet' }),
            ]),
            legend: [['active', 'current point'], ['done', 'kept in heap'], ['no', 'thrown out'], ['found', 'in the answer']],
            random: () => {
              const n = 6, seen = new Set(), out = [];
              while (out.length < n) { const x = Math.floor(Math.random() * 11) - 5, y = Math.floor(Math.random() * 11) - 5; if (!seen.has(x + ',' + y) && (x || y)) { seen.add(x + ',' + y); out.push(x + ' ' + y); } }
              return { pts: out.join(', '), k: String(2 + Math.floor(Math.random() * 2)) };
            },
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'Why a <b>max</b>-heap to find the <b>closest</b> points?', options: ['It is the only heap in C++', 'The top is the farthest kept point, which is the one to throw out', 'It sorts the answer', 'Max-heaps use less memory'], answer: 1, why: 'When the heap is over-full we must drop the worst (farthest) point, so it should be on top.' },
          { q: 'What is the time complexity?', options: ['O(n)', 'O(n log k)', 'O(n log n)', 'O(k log n)'], answer: 1, why: 'Each of the n points does push/pop on a heap of size at most k + 1.' },
          { q: 'Why compare x² + y² instead of the real distance?', options: ['It is more accurate', 'Square roots keep the same order, so we can skip them', 'C++ has no sqrt', 'It is required'], answer: 1, why: 'If d₁² < d₂² then d₁ < d₂. Skipping sqrt avoids slow, inexact decimal math.' },
        ],
      },
    ],
  });

  /* ===================== 4. Kth Largest Element in an Array ===================== */
  const KA_CODE = `
int findKthLargest(vector<int>& nums, int k) {
    priority_queue<int, vector<int>, greater<int>> heap;  // min-heap
    for (int x : nums) {
        heap.push(x);
        if (heap.size() > k) {
            heap.pop();          // the smallest can't be in the top k
        }
    }
    return heap.top();           // smallest of the k biggest
}`;
  const KA = lineOf(KA_CODE);
  function kaFrames(nums, k) {
    const F = [], H = heapOf(false);
    let pos = null;
    const fr = (mk, msg, line, extra) => {
      const am = {};
      for (let j = 0; j < nums.length; j++) if (pos != null && j < pos) am[j] = 'dim';
      if (pos != null && pos < nums.length) am[pos] = 'active';
      F.push(Object.assign({ arr: nums, marks: am, ptrs: pos != null && pos < nums.length ? { i: pos } : {}, hp: { items: cl(H.items), mk: mk || {} }, vars: { k, 'heap size': H.items.length }, line, msg }, extra));
    };
    fr({}, `Walk through the array and keep only the <b>${k} biggest</b> numbers in a min-heap.`, KA('priority_queue'));
    nums.forEach((x, i) => {
      pos = i;
      fr({}, `x = <b>${x}</b>.`, KA('for (int x : nums)'));
      pushFrames(H, { id: 'a' + i, v: x }, (mk, msg) => fr(mk, msg, KA('heap.push(x)')));
      if (H.items.length > k) {
        fr({ 0: 'no' }, `More than ${k} numbers. Drop the smallest, <b>${H.items[0].v}</b>.`, KA('heap.size() > k'));
        popFrames(H, (mk, msg) => fr(mk, msg, KA('heap.pop()')));
      }
    });
    pos = nums.length;
    fr({ 0: 'found' }, `Done. The heap holds the ${k} biggest numbers, and its top <b>${H.items[0].v}</b> is the k-th largest.`, KA('return heap.top()'), { wait: 1.5, vars: { k, answer: H.items[0].v } });
    return F;
  }

  DSA.problem({
    slug: 'kth-largest-array', cat: 'heap', n: 4,
    title: 'Kth Largest Element in an Array', diff: 'Medium', pattern: 'Min-heap of size k', chapter: 'heaps',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>Given an array and a number k, return the <b>k-th largest</b> value. Duplicates count separately: in <code>[3, 3, 1]</code> the 2nd largest is 3.</p>
<p>Example: <code>[6, 2, 9, 4, 7]</code>, k = 2 → <b>7</b> (9 is the largest, 7 is second).</p>`,
        visual(stage) {
          DSA.scene(stage, {
            build: () => [
              { arr: [6, 2, 9, 4, 7], msg: 'k = 2. Which number is the 2nd largest?' },
              { arr: [6, 2, 9, 4, 7], marks: { 2: 'cmp' }, labels: { 2: ['1st', 'yes'] }, msg: '9 is the largest…' },
              { arr: [6, 2, 9, 4, 7], marks: { 2: 'cmp', 4: 'found' }, labels: { 2: ['1st', 'yes'], 4: ['2nd', 'yes'] }, msg: '…and <b>7</b> is the 2nd largest.' },
            ],
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'The slow way: sort the whole array', tag: 'Idea',
        text: `<p>Sort from biggest to smallest and read position k − 1.</p>
<p>That is <b>O(n log n)</b>. Simple, and often fine, but interviewers usually ask: "can you avoid sorting everything?"</p>`,
        visual(stage) {
          const a = [6, 2, 9, 4, 7, 1];
          const order = a.map((v, i) => i).sort((x, y) => a[y] - a[x]);
          DSA.scene(stage, {
            build: () => [
              { arr: a, ids: a.map((_, i) => 'q' + i), msg: 'Unsorted array, k = 2.' },
              { arr: order.map((i) => a[i]), ids: order.map((i) => 'q' + i), marks: { 1: 'found' }, msg: 'Sort biggest first, read index 1: <b>7</b>. We sorted all 6 to learn about 2.' },
            ],
            view: (b) => V.arrayView(b, { bars: true }),
          });
        },
      },
      {
        title: 'The key idea: only the top k matter', tag: 'Analogy',
        text: `<p>To pick the top 3 runners you don't need to rank all 1,000 of them. Just keep a podium of 3, and let a new runner in only if they beat the <b>slowest one on the podium</b>.</p>
<p>A <b>min-heap of size k</b> is that podium: the weakest of the top k is on top, ready to be replaced. Time <b>O(n log k)</b>, space <b>O(k)</b>.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1000,
            build: () => kaFrames([6, 2, 9, 4, 7], 2).filter((f) => !/swap|jumps/.test(f.msg)),
            view: (b) => combo(b, [{ make: (el) => V.arrayView(el), map: (f) => f }, heapTreePart((f) => f.hp, { title: 'the podium (min-heap of size k)' })]),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>For each number: push it; if the heap now has more than k numbers, pop the smallest.</p>
<p>When the loop ends, the top of the heap is the answer.</p>
<div class="tip blue">There is also <b>quickselect</b> (the partition step of quicksort), which is O(n) on average. The heap is easier to write correctly in an interview.</div>`,
        visual(stage) {
          V.player(stage, {
            code: KA_CODE, codeTitle: 'kth_largest.cpp', vizClass: 'tall', speed: 950,
            inputs: [{ name: 'nums', label: 'nums', value: '3, 9, 1, 7, 5, 8, 2' }, { name: 'k', label: 'k', value: '3', small: true, numeric: true }],
            hint: 'Up to 10 numbers (0–99). k between 1 and the number of values.',
            parse: (v) => { const nums = V.parseNums(v.nums, { max: 10, lo: 0, hi: 99 }); return { nums, k: V.parseInt1(v.k, 'k', 1, nums.length) }; },
            build: (d) => kaFrames(d.nums, d.k),
            view: (b) => combo(b, [{ title: 'nums', make: (el) => V.arrayView(el), map: (f) => ({ arr: f.arr, marks: f.marks, ptrs: f.ptrs }) }, heapTreePart((f) => f.hp), heapArrPart((f) => f.hp, { title: 'min-heap as an array' })]),
            legend: [['active', 'current number'], ['swap', 'just swapped'], ['no', 'about to be dropped'], ['found', 'the answer']],
            random: () => { const n = 7; return { nums: V.randInts(n, 1, 50).join(', '), k: String(1 + Math.floor(Math.random() * 4)) }; },
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'Time and extra space of the heap solution?', options: ['O(n log n) time, O(1) space', 'O(n log k) time, O(k) space', 'O(k) time, O(n) space', 'O(n) time, O(n) space'], answer: 1, why: 'n pushes/pops on a heap that never grows past k + 1.' },
          { q: 'nums = [5, 5, 4], k = 2. Answer?', options: ['4', '5', '10', 'There is none'], answer: 1, why: 'Duplicates count separately: sorted biggest first it is 5, 5, 4, so position 2 is 5.' },
          { q: 'If k = 1, what does the heap hold at the end?', options: ['The smallest number', 'Only the largest number', 'Everything', 'Nothing'], answer: 1, why: 'With room for one number, only the biggest survives every pop.' },
        ],
      },
    ],
  });

  /* ===================== 5. Task Scheduler ===================== */
  const TS_CODE = `
int leastInterval(vector<char>& tasks, int n) {
    int count[26] = {0};
    for (char t : tasks) count[t - 'A']++;
    priority_queue<int> ready;                // counts of tasks we may run now
    for (int c : count) if (c > 0) ready.push(c);
    queue<pair<int, int>> cooling;            // {count left, time it is free}
    int time = 0;
    while (!ready.empty() || !cooling.empty()) {
        time++;
        if (!ready.empty()) {
            int left = ready.top() - 1;       // run the most frequent task
            ready.pop();
            if (left > 0) cooling.push({left, time + n});
        }                                     // (else the CPU sits idle)
        if (!cooling.empty() && cooling.front().second == time) {
            ready.push(cooling.front().first);    // cooled down: ready again
            cooling.pop();
        }
    }
    return time;
}`;
  const TS = lineOf(TS_CODE);
  function tsFrames(tasks, n) {
    const F = [];
    const cnt = {};
    for (const t of tasks) cnt[t] = (cnt[t] || 0) + 1;
    const letters = Object.keys(cnt).sort();
    const H = heapOf(true);
    const cool = [], line = [];
    let time = 0;
    const fr = (mk, msg, ln, extra) => F.push(Object.assign({
      hp: { items: cl(H.items), mk: mk || {} },
      q: cool.map((c) => ({ id: c.id, v: `${c.id}×${c.left} @${c.at}` })),
      tl: line.slice(), tlmk: extra && extra.tlNew ? { [line.length - 1]: line[line.length - 1] === 'idle' ? 'no' : 'active' } : {},
      vars: { n, time }, line: ln, msg,
    }, extra));
    fr({}, `Count each task: ${letters.map((l) => l + '×' + cnt[l]).join(', ')}. Same tasks need <b>${n}</b> time unit${n === 1 ? '' : 's'} between them.`, TS('count[t - \'A\']++'));
    letters.forEach((l) => hPush(H, { id: l, v: cnt[l], name: l }));
    fr({}, 'Put the counts in a <b>max-heap</b>: the task with the most copies left is on top. (Letters are shown to help you follow; the code only needs counts.)', TS('ready.push(c)'));
    let guard = 0;
    while ((H.items.length || cool.length) && guard++ < 60) {
      time++;
      if (H.items.length) {
        const t = H.items[0];
        fr({ 0: 'found' }, `Time ${time}: run the task with the most copies left, <b>${t.name}</b> (${t.v} left).`, TS('int left = ready.top()'));
        hPop(H);
        line.push(t.name);
        const left = t.v - 1;
        if (left > 0) {
          cool.push({ id: t.name, left, at: time + n });
          fr({}, `${t.name} now has ${left} left. It must rest until time <b>${time + n}</b>, so it waits in the cooling queue.`, TS('if (left > 0) cooling.push'), { tlNew: true });
        } else fr({}, `That was the last ${t.name}. It is finished for good.`, TS('if (left > 0) cooling.push'), { tlNew: true });
      } else {
        line.push('idle');
        fr({}, `Time ${time}: nothing is ready, everything is cooling down. The CPU sits <b>idle</b>.`, TS('(else the CPU sits idle)'), { tlNew: true });
      }
      if (cool.length && cool[0].at === time) {
        const c = cool.shift();
        hPush(H, { id: c.id, v: c.left, name: c.id });
        fr({ [H.items.findIndex((x) => x.id === c.id)]: 'active' }, `${c.id} has finished cooling at time ${time}. Back into the ready heap with ${c.left} left.`, TS('ready.push(cooling.front().first)'));
      }
    }
    fr({}, `Everything is done after <b>${time}</b> time units (${line.filter((x) => x === 'idle').length} idle).`, TS('return time;'), { wait: 1.6, vars: { n, answer: time } });
    return F;
  }

  DSA.problem({
    slug: 'task-scheduler', cat: 'heap', n: 5,
    title: 'Task Scheduler', diff: 'Medium', pattern: 'Max-heap + cooldown queue', chapter: 'heaps',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>A CPU must run a list of tasks, each a letter like <code>A</code> or <code>B</code>. Each task takes 1 time unit. After running a task, the <b>same letter</b> must wait at least <b>n</b> units before running again. The CPU may sit <b>idle</b>.</p>
<p>Return the <b>fewest time units</b> to finish everything.</p>
<p>Example: <code>A A A B B</code>, n = 2 → <code>A B idle A B idle A</code> = <b>7</b>.</p>`,
        visual(stage) {
          const seq = ['A', 'B', 'idle', 'A', 'B', 'idle', 'A'];
          DSA.scene(stage, {
            speed: 900,
            build: () => seq.map((x, i) => ({ items: seq.slice(0, i + 1), marks: { [i]: x === 'idle' ? 'no' : 'active' }, msg: i === seq.length - 1 ? 'Done after <b>7</b> units. A needs two gaps between its copies.' : `Time ${i + 1}: ${x === 'idle' ? 'nothing allowed yet, so wait' : 'run ' + x}.` })),
            view: (b) => chipsView(b),
          });
        },
      },
      {
        title: 'The slow way: try every order', tag: 'Idea',
        text: `<p>We could try every possible order of the tasks (with idles where needed) and keep the shortest.</p>
<p>With m tasks there are up to <b>m!</b> orders: 10 tasks already gives 3.6 million. Way too slow.</p>
<p>Running tasks in the order given is fast but can waste lots of time:</p>`,
        visual(stage) {
          const naive = ['A', 'idle', 'idle', 'A', 'idle', 'idle', 'A', 'B', 'C'];
          const good = ['A', 'B', 'C', 'A', 'idle', 'idle', 'A'];
          DSA.scene(stage, {
            speed: 1700,
            build: () => [
              { items: naive, marks: Object.fromEntries(naive.map((x, i) => [i, x === 'idle' ? 'no' : ''])), msg: 'Tasks A A A B C, n = 2, in the given order: <b>9</b> units, 4 of them idle.' },
              { items: good, marks: Object.fromEntries(good.map((x, i) => [i, x === 'idle' ? 'no' : 'done'])), msg: 'A smarter order fills the gaps with B and C: <b>7</b> units.' },
            ],
            view: (b) => chipsView(b),
          });
        },
      },
      {
        title: 'The key idea: always run the busiest task that is allowed', tag: 'Analogy',
        text: `<p>Think of a chef with several dishes, where each pan must cool for n minutes after use. The dish with the <b>most portions left</b> is the bottleneck, so cook it whenever its pan is cool.</p>
<p>Use a <b>max-heap</b> of counts for tasks that are ready, and a <b>queue</b> for tasks that are cooling (each remembers when it is free again).</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1200,
            build: () => tsFrames('AAABBC'.split(''), 2),
            view: (b) => combo(b, [heapTreePart((f) => f.hp, { title: 'ready (max-heap of counts)', depth: 1 }), chipsPart('timeline', (f) => ({ items: f.tl, marks: f.tlmk }))]),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>Each time unit:</p>
<ol><li>If a task is ready, run the one with the <b>most copies left</b>. If copies remain, send it to the cooling queue with the time it becomes free.</li>
<li>If the front of the cooling queue is free now, move it back into the heap.</li></ol>
<p>Stop when the heap and the queue are both empty.</p>`,
        visual(stage) {
          V.player(stage, {
            code: TS_CODE, codeTitle: 'task_scheduler.cpp', vizClass: 'tall', speed: 1000,
            inputs: [{ name: 'tasks', label: 'tasks', value: 'AAABBC' }, { name: 'n', label: 'n', value: '2', small: true, numeric: true }],
            hint: 'Up to 10 capital letters (A–F), like AAABBC. n from 0 to 3.',
            parse: (v) => {
              const t = v.tasks.replace(/[\s,]/g, '').toUpperCase();
              if (!t.length) throw new Error('Please type some task letters, like AAABBC.');
              if (t.length > 10) throw new Error('Please use at most 10 tasks so the timeline fits.');
              if (!/^[A-F]+$/.test(t)) throw new Error('Please use only the letters A to F.');
              return { tasks: t.split(''), n: V.parseInt1(v.n, 'n', 0, 3) };
            },
            build: (d) => tsFrames(d.tasks, d.n),
            view: (b) => combo(b, [
              heapTreePart((f) => f.hp, { title: 'ready: max-heap of counts', depth: 1 }),
              { title: 'cooling queue  (task×left @free-at)', make: (el) => V.stackView(el, { mode: 'queue', itemW: 92, itemH: 44, cap: 4 }), map: (f) => ({ items: f.q, tags: f.q.length ? { front: 0 } : {} }) },
              chipsPart('timeline', (f) => ({ items: f.tl, marks: f.tlmk }), { empty: 'nothing run yet' }),
            ]),
            legend: [['found', 'task being run'], ['active', 'back from cooling'], ['no', 'idle slot']],
            random: () => { const L = 'ABCD'; let t = ''; const m = 5 + Math.floor(Math.random() * 4); for (let i = 0; i < m; i++) t += L[Math.floor(Math.random() * (i < 3 ? 1 : 3))]; return { tasks: t.split('').sort().join(''), n: String(1 + Math.floor(Math.random() * 2)) }; },
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'Tasks A A B B, n = 1. Fewest units?', options: ['4', '5', '6', '3'], answer: 0, why: 'A B A B: every A is 2 apart and every B is 2 apart, so no idling is needed.' },
          { q: 'Why run the task with the <b>most</b> copies left?', options: ['It is alphabetically first', 'It is the bottleneck: putting it off creates more idle time later', 'It is random', 'It uses less memory'], answer: 1, why: 'The most frequent task needs the most gaps. Starting it early lets other tasks fill those gaps.' },
          { q: 'Time complexity with m tasks?', options: ['O(m) — at most 26 letters, so each heap step is tiny', 'O(m²)', 'O(2^m)', 'O(m!)'], answer: 0, why: 'The heap never holds more than 26 counts, so each step is O(log 26) = O(1). The total is proportional to the final time, which is O(m · n) at worst. (There is also an O(m) counting formula.)' },
        ],
      },
    ],
  });

  /* ===================== 6. Design Twitter ===================== */
  const TW_CODE = `
class Twitter {
    int time = 0;
    unordered_map<int, vector<pair<int, int>>> tweets;  // user -> {time, tweetId}
    unordered_map<int, unordered_set<int>> follows;     // user -> who they follow
public:
    void postTweet(int user, int tweetId) {
        tweets[user].push_back({time++, tweetId});
    }
    void follow(int a, int b) { if (a != b) follows[a].insert(b); }
    void unfollow(int a, int b) { follows[a].erase(b); }

    vector<int> getNewsFeed(int user) {
        vector<int> people(follows[user].begin(), follows[user].end());
        people.push_back(user);                         // your own tweets count too
        // max-heap of {time, tweetId, author, index in author's list}
        priority_queue<tuple<int, int, int, int>> heap;
        for (int p : people) {
            if (!tweets[p].empty()) {
                int i = tweets[p].size() - 1;           // p's newest tweet
                heap.push({tweets[p][i].first, tweets[p][i].second, p, i});
            }
        }
        vector<int> feed;
        while (!heap.empty() && feed.size() < 10) {
            auto [t, id, p, i] = heap.top(); heap.pop();
            feed.push_back(id);                         // newest one left overall
            if (i > 0) {                                // bring in p's next older tweet
                heap.push({tweets[p][i - 1].first, tweets[p][i - 1].second, p, i - 1});
            }
        }
        return feed;
    }
};`;
  const TW = lineOf(TW_CODE);
  const USERS = [1, 2, 3, 4];
  // board of users: who they follow and their tweets. frame: tw {time, tweets, follows}, umk {u: cls}, tmk {'u,i': cls}, fmk {'a,b': cls}
  function boardView(box) {
    const wrap = h('div', { style: { display: 'flex', flexDirection: 'column', gap: '5px', width: '100%', maxWidth: '600px' } });
    box.appendChild(wrap);
    const pill = (txt, m, extra) => h('span', { style: Object.assign({ fontFamily: 'var(--mono)', fontWeight: '700', fontSize: '13px', padding: '2px 7px', borderRadius: '7px', border: '2px solid ' + (m ? `var(--c-${m})` : 'var(--line)'), background: m ? `var(--c-${m}-soft)` : 'var(--surface-2)', transition: 'all .3s' }, extra || {}) }, txt);
    return {
      update(f) {
        wrap.innerHTML = '';
        const tw = f.tw;
        if (!tw) return;
        USERS.forEach((u) => {
          const um = f.umk && f.umk[u];
          const row = h('div', { style: { display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', padding: '5px 8px', borderRadius: '10px', border: '2px solid ' + (um ? `var(--c-${um})` : 'var(--line)'), background: um ? `var(--c-${um}-soft)` : 'var(--surface)', transition: 'all .3s' } });
          row.appendChild(h('b', { style: { minWidth: '58px' } }, '👤 user ' + u));
          const fl = (tw.follows[u] || []).slice().sort();
          row.appendChild(h('span', { class: 'small muted' }, 'follows:'));
          if (!fl.length) row.appendChild(h('span', { class: 'small muted' }, '—'));
          fl.forEach((b) => row.appendChild(pill(String(b), f.fmk && f.fmk[u + ',' + b])));
          row.appendChild(h('span', { class: 'small muted', style: { marginLeft: '6px' } }, 'tweets:'));
          const ts = tw.tweets[u] || [];
          if (!ts.length) row.appendChild(h('span', { class: 'small muted' }, '—'));
          ts.forEach(([t, id], i) => row.appendChild(pill(`#${id}·t${t}`, f.tmk && f.tmk[u + ',' + i])));
          wrap.appendChild(row);
        });
      },
    };
  }
  function twApply(st, op, F) {
    const fr = (msg, line, extra) => F.push(Object.assign({ tw: cl(st), hp: { items: [], mk: {} }, feed: [], vars: { time: st.time }, line, msg }, extra));
    const { u, v, t } = op;
    if (op.type === 'post') {
      st.tweets[u] = st.tweets[u] || [];
      st.tweets[u].push([st.time, t]);
      st.time++;
      fr(`user ${u} posts tweet <b>#${t}</b> at time ${st.time - 1}. It goes at the end of their list (newest last).`, TW('tweets[user].push_back'), { umk: { [u]: 'active' }, tmk: { [u + ',' + (st.tweets[u].length - 1)]: 'found' } });
    } else if (op.type === 'follow') {
      if (u === v) { fr(`A user cannot follow themselves (their own tweets are always in their feed anyway). Nothing changes.`, TW('void follow'), { umk: { [u]: 'no' } }); return; }
      st.follows[u] = st.follows[u] || [];
      if (!st.follows[u].includes(v)) st.follows[u].push(v);
      fr(`user ${u} now follows user <b>${v}</b>.`, TW('void follow'), { umk: { [u]: 'active', [v]: 'cmp' }, fmk: { [u + ',' + v]: 'found' } });
    } else if (op.type === 'unfollow') {
      const had = (st.follows[u] || []).includes(v);
      fr(had ? `user ${u} stops following user <b>${v}</b>.` : `user ${u} was not following user ${v}. Nothing to remove.`, TW('void unfollow'), { umk: { [u]: 'active', [v]: 'no' }, fmk: had ? { [u + ',' + v]: 'no' } : {} });
      if (had) { st.follows[u] = st.follows[u].filter((x) => x !== v); fr(`Done. user ${u} follows: ${st.follows[u].length ? st.follows[u].join(', ') : 'nobody'}.`, TW('void unfollow'), { umk: { [u]: 'active' } }); }
    } else if (op.type === 'feed') {
      const people = (st.follows[u] || []).slice().sort();
      people.push(u);
      const H = heapOf(true), feed = [];
      const tmkBase = {};
      const hstate = () => ({ items: cl(H.items), mk: {} });
      const umk = {}; people.forEach((p) => (umk[p] = 'cmp')); umk[u] = 'active';
      const ff = (msg, line, extra) => {
        const tmk = Object.assign({}, tmkBase);
        H.items.forEach((it) => (tmk[it.p + ',' + it.i] = 'cmp'));
        F.push(Object.assign({ tw: cl(st), umk, tmk, hp: hstate(), feed: feed.slice(), vars: { user: u, 'feed size': feed.length, 'heap size': H.items.length }, line, msg }, extra));
      };
      ff(`getNewsFeed(${u}): look at user ${u}'s own tweets plus everyone they follow: <b>${people.join(', ')}</b>.`, TW('people.push_back(user)'));
      people.forEach((p) => {
        const ts = st.tweets[p] || [];
        if (!ts.length) return;
        const i = ts.length - 1;
        hPush(H, { id: 'T' + ts[i][0], v: ts[i][0], name: '#' + ts[i][1], p, i });
        ff(`user ${p}'s <b>newest</b> tweet, #${ts[i][1]} (time ${ts[i][0]}), joins the heap.`, TW('heap.push({tweets[p][i].first'));
      });
      if (!H.items.length) ff('Nobody here has tweeted yet, so the feed is empty.', TW('return feed;'));
      while (H.items.length && feed.length < 10) {
        const top = H.items[0];
        F.push(Object.assign({ tw: cl(st), umk, tmk: Object.assign({}, tmkBase, { [top.p + ',' + top.i]: 'found' }), hp: { items: cl(H.items), mk: { 0: 'found' } }, feed: feed.slice(), vars: { user: u, 'feed size': feed.length, 'heap size': H.items.length }, line: TW('auto [t, id, p, i]'), msg: `The top of the heap is the newest tweet left: <b>${top.name}</b> (time ${top.v}).` }));
        hPop(H);
        feed.push(top.name);
        tmkBase[top.p + ',' + top.i] = 'done';
        ff(`Add ${top.name} to the feed.`, TW('feed.push_back(id)'));
        if (top.i > 0) {
          const nt = st.tweets[top.p][top.i - 1];
          hPush(H, { id: 'T' + nt[0], v: nt[0], name: '#' + nt[1], p: top.p, i: top.i - 1 });
          ff(`user ${top.p} may have more: their next older tweet, #${nt[1]} (time ${nt[0]}), joins the heap.`, TW('if (i > 0)'));
        }
      }
      ff(`The feed for user ${u}, newest first: <b>${feed.length ? feed.join(', ') : '(empty)'}</b>.`, TW('return feed;'), { wait: 1.6 });
    }
  }
  const TW_DEMO = [
    { type: 'post', u: 1, t: 11 }, { type: 'post', u: 2, t: 21 }, { type: 'post', u: 3, t: 31 },
    { type: 'follow', u: 1, v: 2 }, { type: 'post', u: 2, t: 22 }, { type: 'post', u: 1, t: 12 },
    { type: 'follow', u: 1, v: 3 }, { type: 'post', u: 3, t: 32 },
  ];
  function twRandomScript() {
    const ops = [], cnt = { 1: 0, 2: 0, 3: 0, 4: 0 };
    for (let k = 0; k < 9; k++) {
      const u = 1 + Math.floor(Math.random() * 4);
      if (Math.random() < 0.65) { cnt[u]++; ops.push({ type: 'post', u, t: u * 10 + cnt[u] }); }
      else { let v = 1 + Math.floor(Math.random() * 4); if (v === u) v = (u % 4) + 1; ops.push({ type: 'follow', u, v }); }
    }
    return ops;
  }
  function twFrames(d, vals, action) {
    const F = [];
    const st = cl(d.st);
    if (!action) {
      F.push({ tw: cl(st), hp: { items: [], mk: {} }, feed: [], vars: { time: 0 }, line: TW('int time = 0'), msg: 'A fresh Twitter: nobody has posted or followed anyone yet. Let us replay a few actions.' });
      d.script.forEach((op) => twApply(st, op, F));
      F.push({ tw: cl(st), hp: { items: [], mk: {} }, feed: [], vars: { time: st.time }, line: TW('class Twitter'), msg: 'Ready! Pick a user and press <b>Post</b>, <b>Follow</b>, <b>Unfollow</b> or <b>Get feed</b>.' });
    } else twApply(st, d.op, F);
    d.after = st;
    return F;
  }

  DSA.problem({
    slug: 'design-twitter', cat: 'heap', n: 6,
    title: 'Design Twitter', diff: 'Medium', pattern: 'Hash maps + max-heap merge', chapter: 'heaps',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>Build a tiny social network with four operations:</p>
<ul><li><code>postTweet(user, tweetId)</code>: the user posts a tweet.</li>
<li><code>follow(a, b)</code> / <code>unfollow(a, b)</code>: user a starts or stops following user b.</li>
<li><code>getNewsFeed(user)</code>: return the <b>10 newest</b> tweet ids from the user and the people they follow, newest first.</li></ul>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1300,
            build: () => twFrames({ st: { time: 0, tweets: {}, follows: {} }, script: TW_DEMO.concat([{ type: 'feed', u: 1 }]) }).filter((f) => !f.hp.items.length || /newest first/.test(f.msg)),
            view: (b) => combo(b, [{ make: (el) => boardView(el), map: (f) => f }, chipsPart('news feed', (f) => ({ items: f.feed }), { empty: '—' })]),
          });
        },
      },
      {
        title: 'The slow way: gather everything and sort', tag: 'Idea',
        text: `<p>For a feed, collect <b>every</b> tweet from the user and everyone they follow, sort them all by time, and keep the first 10.</p>
<p>If they follow people with T tweets in total, that is <b>O(T log T)</b>, even though we only want 10. Popular accounts have thousands of tweets.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1500,
            build: () => {
              const all = [[0, 11], [3, 12], [7, 13], [1, 21], [4, 22], [8, 23], [2, 31], [5, 32], [6, 33]];
              const sorted = all.slice().sort((a, b) => b[0] - a[0]);
              return [
                { items: all.map(([t, id]) => `#${id}·t${t}`), msg: 'All 9 tweets from three people, gathered into one pile.' },
                { items: sorted.map(([t, id]) => `#${id}·t${t}`), marks: { 0: 'found', 1: 'found', 2: 'found' }, msg: 'Sort the whole pile by time to read off the newest few. Most of that sorting is wasted.' },
              ];
            },
            view: (b) => chipsView(b),
          });
        },
      },
      {
        title: 'The key idea: merge sorted lists with a heap', tag: 'Analogy',
        text: `<p>Each user's tweets are <b>already in time order</b> (we append as they post). So a feed is "merge k sorted lists, but only take the first 10".</p>
<p>Picture each person holding their tweets in a stack, newest on top. Put each person's top tweet in a <b>max-heap by time</b>. Pop the newest, then let that same person offer their next one. Each feed costs about <b>O(k + 10 log k)</b> for k people.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1200,
            build: () => twFrames({ st: { time: 0, tweets: {}, follows: {} }, script: TW_DEMO.concat([{ type: 'feed', u: 1 }]) }).filter((f) => f.hp.items.length || /getNewsFeed|newest first/.test(f.msg)),
            view: (b) => combo(b, [{ make: (el) => boardView(el), map: (f) => f }, heapTreePart((f) => f.hp, { title: 'max-heap by time', depth: 1 }), chipsPart('news feed', (f) => ({ items: f.feed }), { empty: '—' })]),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>Each user keeps a list of <code>{time, tweetId}</code>; a global clock stamps every post. Follows live in a hash set per user.</p>
<p><b>Get feed</b> seeds the heap with each person's newest tweet, then repeatedly pops the newest and pushes that author's next older tweet.</p>
<p>Pick users and try the buttons. <b>Reset</b> replays the starting actions.</p>`,
        visual(stage) {
          let P = null, rnd = false;
          const users = USERS.map((u) => [String(u), 'user ' + u]);
          const nextId = (st) => { let m = 0; for (const u in st.tweets) st.tweets[u].forEach(([, id]) => (m = Math.max(m, id))); return m + 1; };
          const need = (prev) => { if (!prev || !prev.after) throw new Error('Press Reset first.'); return prev.after; };
          P = V.player(stage, {
            code: TW_CODE, codeTitle: 'twitter.cpp', vizClass: 'tall', speed: 1000, runLabel: 'Reset',
            inputs: [{ name: 'u', label: 'user', type: 'select', value: '1', options: users }, { name: 'v', label: 'other user', type: 'select', value: '3', options: users }, { name: 't', label: 'tweet id', value: '40', small: true, numeric: true }],
            hint: '<b>Post</b>: user posts the tweet id. <b>Follow / Unfollow</b>: user → other user. <b>Get feed</b>: user\'s 10 newest.',
            parse: () => { const script = rnd ? twRandomScript() : TW_DEMO; rnd = false; return { st: { time: 0, tweets: {}, follows: {} }, script }; },
            build: (d, vals, action) => { const F = twFrames(d, vals, action); setTimeout(() => P && P.setInput('t', String(nextId(d.after))), 0); return F; },
            actions: [
              { label: 'Post', run(vals, prev) {
                const st = need(prev);
                const t = V.parseInt1(vals.t, 'the tweet id', 1, 999);
                const all = []; for (const u in st.tweets) st.tweets[u].forEach(([, id]) => all.push(id));
                if (all.includes(t)) throw new Error(`Tweet #${t} already exists. Tweet ids must be unique.`);
                if (all.length >= 18) throw new Error('That is plenty of tweets for the demo. Press Reset to start again.');
                if ((st.tweets[+vals.u] || []).length >= 5) throw new Error('This user has 5 tweets already; try another user so it fits on screen.');
                return { st, op: { type: 'post', u: +vals.u, t } };
              } },
              { label: 'Follow', run: (vals, prev) => ({ st: need(prev), op: { type: 'follow', u: +vals.u, v: +vals.v } }) },
              { label: 'Unfollow', run: (vals, prev) => ({ st: need(prev), op: { type: 'unfollow', u: +vals.u, v: +vals.v } }) },
              { label: 'Get feed', run: (vals, prev) => ({ st: need(prev), op: { type: 'feed', u: +vals.u } }) },
            ],
            view: (b) => combo(b, [{ make: (el) => boardView(el), map: (f) => f }, heapTreePart((f) => f.hp, { title: 'feed heap (max-heap by time)', depth: 2 }), chipsPart('news feed', (f) => ({ items: f.feed }), { empty: 'press Get feed' })]),
            legend: [['active', 'this user'], ['cmp', 'followed / in heap'], ['found', 'newest / just added'], ['done', 'already in feed'], ['no', 'removed']],
            random: () => { rnd = true; return { u: String(1 + Math.floor(Math.random() * 4)), v: String(1 + Math.floor(Math.random() * 4)) }; },
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'Why does each user\'s tweet list stay sorted by time for free?', options: ['We sort it after each post', 'New tweets always get a bigger time and are appended at the end', 'Hash maps keep order', 'It does not stay sorted'], answer: 1, why: 'The global clock only goes up, and push_back adds to the end, so each list is in time order automatically.' },
          { q: 'A user follows k people. Roughly what does getNewsFeed cost?', options: ['O(total tweets × log)', 'O(k log k) to seed the heap, then 10 pops/pushes of O(log k)', 'O(1)', 'O(k²)'], answer: 1, why: 'The heap holds at most one tweet per person. We seed it with k items and then do at most 10 pop/push rounds.' },
          { q: 'Which data structure answers "does a follow b?" in O(1)?', options: ['A vector of follows', 'A hash set per user', 'A heap', 'A linked list'], answer: 1, why: 'unordered_set gives O(1) average insert, erase and lookup.' },
        ],
      },
    ],
  });

  /* ===================== 7. Find Median from Data Stream ===================== */
  const MD_CODE = `
class MedianFinder {
    priority_queue<int> low;                              // max-heap: smaller half
    priority_queue<int, vector<int>, greater<int>> high;  // min-heap: bigger half
public:
    void addNum(int x) {
        low.push(x);                     // 1. drop it into the small half
        high.push(low.top());            // 2. pass the biggest small one across
        low.pop();
        if (high.size() > low.size()) {  // 3. low may be bigger by one, never smaller
            low.push(high.top());
            high.pop();
        }
    }
    double findMedian() {
        if (low.size() > high.size()) return low.top();
        return (low.top() + high.top()) / 2.0;
    }
};`;
  const MD = lineOf(MD_CODE);
  const fmtNum = (x) => (Number.isInteger(x) ? String(x) : x.toFixed(1));
  function mdMedian(lo, hi) {
    if (!lo.items.length) return null;
    return lo.items.length > hi.items.length ? lo.items[0].v : (lo.items[0].v + hi.items[0].v) / 2;
  }
  function mdFrames(d) {
    const F = [];
    const lo = heapOf(true), hi = heapOf(false);
    lo.items = cl(d.lo); hi.items = cl(d.hi);
    let id = d.nextId;
    const seen = d.seen.slice();
    const fr = (lmk, hmk, msg, line, extra) => {
      const all = lo.items.map((x) => x.v).concat(hi.items.map((x) => x.v)).sort((a, b) => a - b);
      const sm = {};
      const n = all.length;
      if (n && extra && extra.showMed) { if (n % 2) sm[(n - 1) / 2] = 'found'; else { sm[n / 2 - 1] = 'found'; sm[n / 2] = 'found'; } }
      const med = mdMedian(lo, hi);
      F.push(Object.assign({ lo: { items: cl(lo.items), mk: lmk || {} }, hi: { items: cl(hi.items), mk: hmk || {} }, sorted: all, smk: sm, vars: { 'low size': lo.items.length, 'high size': hi.items.length, median: med == null ? '—' : fmtNum(med) }, line, msg }, extra));
    };
    if (d.ctor) fr({}, {}, 'Two heaps: <b>low</b> (a max-heap) keeps the smaller half, <b>high</b> (a min-heap) keeps the bigger half. Their tops sit right next to the middle.', MD('priority_queue<int> low'));
    d.add.forEach((x) => {
      seen.push(x);
      fr({}, {}, `addNum(<b>${x}</b>)`, MD('void addNum'));
      pushFrames(lo, { id: 'm' + id++, v: x }, (mk, msg) => fr(mk, {}, msg, MD('low.push(x)')));
      const big = lo.items[0];
      fr({ 0: 'cmp' }, {}, `The biggest number in low is <b>${big.v}</b>. Pass it to high, so every number in high is ≥ every number in low.`, MD('high.push(low.top())'));
      popFrames(lo, (mk, msg) => fr(mk, {}, msg, MD('low.pop()')));
      pushFrames(hi, cl(big), (mk, msg) => fr({}, mk, msg, MD('high.push(low.top())')));
      if (hi.items.length > lo.items.length) {
        const sm = hi.items[0];
        fr({}, { 0: 'cmp' }, `high now has more numbers (${hi.items.length} vs ${lo.items.length}). Move its smallest, <b>${sm.v}</b>, back to low.`, MD('if (high.size() > low.size())'));
        popFrames(hi, (mk, msg) => fr({}, mk, msg, MD('high.pop()')));
        pushFrames(lo, cl(sm), (mk, msg) => fr(mk, {}, msg, MD('low.push(high.top())')));
      } else fr({}, {}, `Sizes are fine: low ${lo.items.length}, high ${hi.items.length}.`, MD('if (high.size() > low.size())'));
      const med = mdMedian(lo, hi);
      if (lo.items.length > hi.items.length) fr({ 0: 'found' }, {}, `Odd count: the median is the top of low, <b>${fmtNum(med)}</b>.`, MD('if (low.size() > high.size()) return'), { showMed: true, wait: 1.4 });
      else fr({ 0: 'found' }, { 0: 'found' }, `Even count: the median is the average of the two tops, (${lo.items[0].v} + ${hi.items[0].v}) / 2 = <b>${fmtNum(med)}</b>.`, MD('return (low.top() + high.top())'), { showMed: true, wait: 1.4 });
    });
    d.after = { lo: cl(lo.items), hi: cl(hi.items), nextId: id, seen };
    return F;
  }
  const mdView = (b) => combo(b, [
    { make: (el) => combo(el, [
      heapTreePart((f) => f.lo, { title: 'low: max-heap (smaller half)', width: 380, maxWidth: 300, r: 19 }),
      heapTreePart((f) => f.hi, { title: 'high: min-heap (bigger half)', width: 380, maxWidth: 300, r: 19 }),
    ], 'row') },
    { title: 'all numbers, sorted (just to check)', make: (el) => V.arrayView(el, { cellW: 36, gap: 5, noIdx: true }), map: (f) => ({ arr: f.sorted, marks: f.smk }) },
  ]);

  DSA.problem({
    slug: 'median-stream', cat: 'heap', n: 7,
    title: 'Find Median from Data Stream', diff: 'Hard', pattern: 'Two heaps', chapter: 'heaps',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>Numbers arrive one at a time. Build a class with <code>addNum(x)</code> and <code>findMedian()</code>.</p>
<p>The <b>median</b> is the middle number once the numbers are sorted. With an even count, it is the <b>average of the two middle numbers</b>.</p>
<p>Example: add 5, 2, 8 → sorted 2, 5, 8 → median <b>5</b>. Add 9 → 2, 5, 8, 9 → median (5 + 8) / 2 = <b>6.5</b>.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            build: () => [
              { arr: [2, 5, 8], marks: { 1: 'found' }, msg: 'Numbers 5, 2, 8, sorted: 2, 5, 8. The middle is <b>5</b>.' },
              { arr: [2, 5, 8, 9], marks: { 1: 'found', 2: 'found' }, msg: 'Add 9: four numbers, two middles. Median = (5 + 8) / 2 = <b>6.5</b>.' },
            ],
            view: (b) => V.arrayView(b, { noIdx: true }),
          });
        },
      },
      {
        title: 'The slow way: keep a sorted list', tag: 'Idea',
        text: `<p>Keep all numbers in a sorted vector. To add, find the spot and <b>shift</b> everything after it to make room: <b>O(n)</b> per add. Reading the median is then O(1).</p>
<p>Or sort only when asked: O(n log n) per query. Either way, a long stream gets slow.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 900,
            build() {
              const F = [], a = [];
              [6, 2, 9, 4].forEach((x) => {
                let p = a.findIndex((y) => y > x); if (p < 0) p = a.length;
                const shifted = a.length - p;
                a.splice(p, 0, x);
                const m = { [p]: 'active' }; for (let j = p + 1; j < a.length; j++) m[j] = 'swap';
                F.push({ arr: a.slice(), ids: a.map((v) => 'v' + v), marks: m, msg: `Insert ${x}: ${shifted} number${shifted === 1 ? '' : 's'} had to shift right.` });
              });
              F.push({ arr: a.slice(), ids: a.map((v) => 'v' + v), marks: { 1: 'found', 2: 'found' }, msg: 'Median is easy to read, but each insert may shift the whole list: <b>O(n)</b>.' });
              return F;
            },
            view: (b) => V.arrayView(b, { noIdx: true }),
          });
        },
      },
      {
        title: 'The key idea: split the numbers into two halves', tag: 'Analogy',
        text: `<p>Line people up by height and split the line into a <b>short half</b> and a <b>tall half</b>. You only care about the <b>tallest of the short half</b> and the <b>shortest of the tall half</b>: they stand at the middle.</p>
<p>A <b>max-heap</b> gives the tallest of the short half; a <b>min-heap</b> gives the shortest of the tall half. Keep the halves the same size (low may have one extra). Add is <b>O(log n)</b>, median is <b>O(1)</b>.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1200, vizClass: 'tall',
            build: () => mdFrames({ lo: [], hi: [], nextId: 0, seen: [], add: [5, 2, 8, 9], ctor: true }).filter((f) => /addNum|median is/.test(f.msg) || f.showMed),
            view: mdView,
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p><code>addNum(x)</code> in three moves:</p>
<ol><li>Push x into <b>low</b>.</li><li>Move low's top to <b>high</b> (keeps every low ≤ every high).</li><li>If high got bigger than low, move high's top back.</li></ol>
<p><code>findMedian()</code> reads the tops. Press <b>Run</b>, then use <b>Add</b> to stream in more numbers.</p>`,
        visual(stage) {
          let P = null;
          P = V.player(stage, {
            code: MD_CODE, codeTitle: 'median_finder.cpp', vizClass: 'tall', speed: 950,
            inputs: [{ name: 'nums', label: 'stream', value: '5, 2, 8, 9, 1' }, { name: 'val', label: 'new number', value: '6', small: true, numeric: true }],
            hint: 'Up to 7 numbers (0–99) to start. <b>Add</b> streams in one more.',
            parse: (v) => ({ lo: [], hi: [], nextId: 0, seen: [], add: V.parseNums(v.nums, { max: 7, lo: 0, hi: 99 }), ctor: true }),
            build: (d) => mdFrames(d),
            actions: [{
              label: 'Add',
              run(vals, prev) {
                if (!prev || !prev.after) throw new Error('Press Run first.');
                const x = V.parseInt1(vals.val, 'the new number', 0, 99);
                if (prev.after.seen.length >= 12) throw new Error('That is plenty for the demo. Press Run to start again.');
                setTimeout(() => P && P.setInput('val', String(Math.floor(Math.random() * 50))), 0);
                return { lo: prev.after.lo, hi: prev.after.hi, nextId: prev.after.nextId, seen: prev.after.seen, add: [x], ctor: false };
              },
            }],
            view: mdView,
            legend: [['active', 'new item'], ['swap', 'just swapped'], ['cmp', 'moving across'], ['found', 'median']],
            random: () => ({ nums: V.randInts(5, 1, 50).join(', '), val: String(Math.floor(Math.random() * 50)) }),
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'Cost of addNum and findMedian?', options: ['O(1) and O(n)', 'O(log n) and O(1)', 'O(n) and O(1)', 'O(n log n) and O(1)'], answer: 1, why: 'Each add does a constant number of heap push/pops (O(log n)). The median only reads the tops.' },
          { q: 'low = {1, 3}, high = {7, 9}. Median?', options: ['3', '5', '7', '4'], answer: 1, why: 'Even count: average of low\'s top (3) and high\'s top (7) is 5.' },
          { q: 'Why push into low first and then pass its top to high?', options: ['It is faster', 'It guarantees every number in low is ≤ every number in high', 'Heaps require it', 'To sort the stream'], answer: 1, why: 'Whatever x is, the biggest of low ends up in high, so the two halves never overlap.' },
        ],
      },
    ],
  });

  // exported for quick tests in node
  DSA.lib = DSA.lib || {};
  DSA.lib.heapProblems = { ksFrames, lsFrames, kcFrames, kaFrames, tsFrames, twFrames, mdFrames, TW_DEMO };
})();
