/* Chapter 10 — Heaps and priority queues */
(function () {
  const h = V.h;

  /* ---------- shared helpers ---------- */
  // one box that stacks several small views (tree on top, array underneath)
  function combo(box, parts) {
    const col = h('div', { style: { display: 'flex', flexDirection: 'column', alignItems: 'center', width: '100%', gap: '2px' } });
    box.appendChild(col);
    const views = parts.map((p) => {
      const wrap = h('div', { style: { width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center' } });
      if (p.title) wrap.appendChild(h('div', { class: 'small muted', style: { marginTop: '2px' } }, p.title));
      const sub = h('div', { style: { width: '100%', display: 'flex', justifyContent: 'center' } });
      wrap.appendChild(sub);
      col.appendChild(wrap);
      return { p, v: p.make(sub) };
    });
    return { update(f, i, F) { views.forEach(({ p, v }) => v.update(p.pick ? p.pick(f) : f, i, F)); } };
  }
  const hv = (items) => items.map((o) => (o.name ? { id: o.id, v: o.v, name: o.name } : { id: o.id, v: o.v }));
  function treeMarks(items, mk) {
    const m = {};
    for (const k in mk || {}) if (items[k]) m[items[k].id] = mk[k] === 'found' ? 'done' : mk[k];
    return m;
  }
  // light up the edge between a marked child and its marked parent
  function edgeMarks(items, mk) {
    const e = {};
    for (const k in mk || {}) {
      const i = +k;
      if (i === 0 || !items[i]) continue;
      const p = (i - 1) >> 1;
      if (mk[p] && mk[p] !== 'dim' && mk[i] !== 'dim') e[items[i].id] = mk[i] === 'swap' && mk[p] === 'swap' ? 'active' : 'cmp';
    }
    return e;
  }
  function allMarks(n, cls) { const m = {}; for (let i = 0; i < n; i++) m[i] = cls; return m; }
  // the tree + array picture used all through this chapter
  function heapView(box, o) {
    o = o || {};
    const parts = [];
    if (o.stream) parts.push({ title: o.streamTitle || 'input', make: (el) => V.arrayView(el, { cellW: 36, gap: 5, noIdx: true }), pick: (f) => ({ arr: f.stream || [], marks: f.smk || {} }) });
    parts.push({
      make: (el) => V.treeView(el, { minDepth: 3, maxWidth: 540 }),
      pick: (f) => {
        const items = f.items || [];
        const labels = {};
        items.forEach((it, i) => { labels[it.id] = it.name ? it.name : o.noIdx ? '' : '[' + i + ']'; });
        return { tree: V.heapTree(items), marks: treeMarks(items, f.mk), emarks: edgeMarks(items, f.mk), labels };
      },
    });
    parts.push({
      title: o.arrTitle || 'the same heap, stored in an array',
      make: (el) => V.arrayView(el, { cellW: 40, gap: 6 }),
      pick: (f) => {
        const items = f.items || [];
        const labels = items.some((it) => it.name) ? Object.fromEntries(items.map((it, i) => [i, it.name])) : null;
        return { arr: items.map((x) => x.v), ids: items.map((x) => x.id), marks: f.mk || {}, ptrs: f.ptrs || {}, labels };
      },
    });
    if (o.out) parts.push({ title: o.outTitle || 'taken out', make: (el) => V.arrayView(el, { cellW: 36, gap: 5, noIdx: true }), pick: (f) => ({ arr: f.out || [], ids: f.outIds, marks: f.omk || {} }) });
    if (o.stat) parts.push({
      make(el) {
        const row = h('div', { class: 'row', style: { margin: '6px 0' } });
        el.appendChild(row);
        return {
          update(f) {
            row.innerHTML = '';
            if (!f.stat) return;
            f.stat.forEach(([t, v, col]) => row.appendChild(h('div', { class: 'box-lg fade-in' }, h('div', { class: 't' }, t), h('div', { class: 'v', style: { color: col || 'var(--accent)' } }, v))));
          },
        };
      },
    });
    return combo(box, parts);
  }
  const heapLegend = [['active', 'moving item'], ['cmp', 'compared with'], ['swap', 'just swapped'], ['done', 'in place']];
  function parseHeapNums(str, max) {
    return V.parseNums(str, { max: max || 12, lo: 0, hi: 99 });
  }

  /* ---------- quiet heap operations (no frames) ---------- */
  const minFirst = (a, b) => a < b;
  const maxFirst = (a, b) => a > b;
  function qPush(items, item, before) {
    before = before || minFirst;
    items.push(item);
    let i = items.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (!before(items[i].v, items[p].v)) break;
      [items[i], items[p]] = [items[p], items[i]];
      i = p;
    }
    return i;
  }
  function qSift(items, i, before) {
    before = before || minFirst;
    const n = items.length;
    while (true) {
      const l = 2 * i + 1, r = 2 * i + 2;
      let best = i;
      if (l < n && before(items[l].v, items[best].v)) best = l;
      if (r < n && before(items[r].v, items[best].v)) best = r;
      if (best === i) return;
      [items[i], items[best]] = [items[best], items[i]];
      i = best;
    }
  }
  function qPop(items, before) {
    const top = items[0];
    const last = items.pop();
    if (items.length) { items[0] = last; qSift(items, 0, before); }
    return top;
  }
  function heapify(vals) {
    const items = vals.map((v, k) => ({ id: 'h' + k, v }));
    for (let i = Math.floor(items.length / 2) - 1; i >= 0; i--) qSift(items, i);
    return items;
  }
  function badIndex(vals) {
    for (let i = 1; i < vals.length; i++) if (vals[i] < vals[(i - 1) >> 1]) return i;
    return -1;
  }

  /* ---------- push with bubble-up ---------- */
  const PUSH_CODE = `
void push(vector<int>& heap, int x) {
    heap.push_back(x);                  // 1. add at the end
    int i = heap.size() - 1;
    while (i > 0) {
        int parent = (i - 1) / 2;
        if (heap[parent] <= heap[i]) break;  // rule holds: stop
        swap(heap[i], heap[parent]);    // 2. bubble up
        i = parent;
    }
}`;
  function pushSteps(F, items, x, id, snap) {
    items.push({ id, v: x });
    let i = items.length - 1;
    F.push(snap({ line: [2, 3], mk: { [i]: 'active' }, ptrs: { i }, vars: { x, i, parent: '—' }, msg: `Add <b>${x}</b> at the end (index ${i}). In the tree, that is the next free spot.` }));
    while (i > 0) {
      const p = (i - 1) >> 1;
      F.push(snap({ line: [5, 6], mk: { [i]: 'active', [p]: 'cmp' }, ptrs: { i, parent: p }, vars: { x, i, parent: p }, msg: `Parent = (${i} - 1) / 2 = <b>${p}</b>, value ${items[p].v}. Is ${x} smaller?` }));
      if (items[i].v < items[p].v) {
        [items[i], items[p]] = [items[p], items[i]];
        F.push(snap({ line: [7, 8], mk: { [p]: 'swap', [i]: 'swap' }, ptrs: { i: p }, vars: { x, i: p, parent: p }, msg: `Yes, so <b>swap</b>. ${x} bubbles up to index ${p}.` }));
        i = p;
      } else {
        F.push(snap({ line: 6, mk: { [i]: 'done', [p]: 'cmp' }, ptrs: { i }, vars: { x, i, parent: p }, msg: `No, ${items[p].v} ≤ ${x}. The rule holds, so <b>stop</b>.` }));
        return;
      }
    }
    F.push(snap({ line: 4, mk: { 0: 'done' }, ptrs: { i: 0 }, vars: { x, i: 0, parent: '—' }, msg: `${x} reached the root (index 0). Nothing above it, so stop.` }));
  }
  function insertFrames(vals) {
    const F = [], items = [];
    let k = 0;
    const snap = (e) => Object.assign({ items: hv(items) }, e);
    F.push(snap({ line: 1, vars: { x: '—', size: 0 }, msg: `Start with an empty heap and insert <b>${vals.join(', ')}</b> one at a time.` }));
    vals.forEach((x) => pushSteps(F, items, x, 'h' + k++, snap));
    F.push(snap({ line: 10, mk: { 0: 'found' }, vars: { size: items.length, min: items[0].v }, msg: `All in! The smallest, <b>${items[0].v}</b>, sits at the root, ready to grab.` }));
    return F;
  }

  /* ---------- sift-down (used by pop and build) ---------- */
  function siftSteps(F, items, i, snap, L) {
    const n = items.length;
    while (true) {
      const l = 2 * i + 1, r = 2 * i + 2, v = items[i].v;
      const vars = { i, left: l < n ? l : '—', right: r < n ? r : '—' };
      if (l >= n) {
        F.push(snap({ line: L.stop, mk: { [i]: 'done' }, ptrs: { i }, vars, msg: `Index ${i} has no children (2·${i}+1 = ${l} is past the end). It is a leaf, so stop.` }));
        return;
      }
      const mk = { [i]: 'active', [l]: 'cmp' };
      if (r < n) mk[r] = 'cmp';
      F.push(snap({ line: L.lr, mk, ptrs: r < n ? { i, l, r } : { i, l }, vars, msg: r < n ? `Children of index ${i}: 2·${i}+1 = ${l} (<b>${items[l].v}</b>) and 2·${i}+2 = ${r} (<b>${items[r].v}</b>).` : `Index ${i} has only a left child: index ${l} (<b>${items[l].v}</b>).` }));
      let small = i;
      if (items[l].v < items[small].v) small = l;
      if (r < n && items[r].v < items[small].v) small = r;
      if (small === i) {
        F.push(snap({ line: L.stop, mk: { [i]: 'done' }, ptrs: { i }, vars, msg: `${v} is not bigger than its children. The rule holds, so <b>stop</b>.` }));
        return;
      }
      F.push(snap({ line: L.pick, mk: { [i]: 'active', [small]: 'cmp' }, ptrs: { i, small }, vars, msg: `The smallest of the three is <b>${items[small].v}</b> at index ${small}.` }));
      [items[i], items[small]] = [items[small], items[i]];
      F.push(snap({ line: L.swap, mk: { [i]: 'swap', [small]: 'swap' }, ptrs: { i: small }, vars: Object.assign({}, vars, { i: small }), msg: `Swap: ${v} sinks to index ${small} and ${items[i].v} moves up.` }));
      i = small;
    }
  }

  /* ---------- extract-min ---------- */
  const POP_CODE = `
int popMin(vector<int>& heap) {
    int top = heap[0];                 // the smallest
    heap[0] = heap.back();             // last item jumps to the root
    heap.pop_back();
    int i = 0, n = heap.size();
    while (true) {
        int l = 2 * i + 1, r = 2 * i + 2, small = i;
        if (l < n && heap[l] < heap[small]) small = l;
        if (r < n && heap[r] < heap[small]) small = r;
        if (small == i) break;         // children are bigger: stop
        swap(heap[i], heap[small]);    // sift down
        i = small;
    }
    return top;
}`;
  const POP_L = { lr: 7, pick: [8, 9], stop: 10, swap: [11, 12] };
  function popFrames(d) {
    const items = d.items.map((o) => ({ id: o.id, v: o.v }));
    const taken = d.taken.slice();
    const F = [];
    const snap = (e) => Object.assign({ items: hv(items), out: taken.map((t) => t.v), outIds: taken.map((t) => t.id), omk: taken.length ? { [taken.length - 1]: 'found' } : {} }, e);
    const top = items[0];
    F.push(snap({ line: 2, mk: { 0: 'found' }, ptrs: { top: 0 }, vars: { top: top.v, size: items.length }, msg: `The smallest is always at the root: <b>top = ${top.v}</b>.` }));
    const last = items.pop();
    taken.push(top);
    if (!items.length) {
      F.push(snap({ line: [3, 4], vars: { top: top.v, size: 0 }, msg: `${top.v} was the only item. Take it out: the heap is now empty.` }));
      F.push(snap({ line: 14, vars: { top: top.v, size: 0 }, msg: `Return <b>${top.v}</b>.` }));
    } else {
      items[0] = last;
      F.push(snap({ line: [3, 4], mk: { 0: 'swap' }, ptrs: { i: 0 }, vars: { top: top.v, size: items.length }, msg: `Take ${top.v} out. Move the <b>last</b> item (${last.v}) up to the root so there is no gap.` }));
      F.push(snap({ line: 5, mk: { 0: 'active' }, ptrs: { i: 0 }, vars: { top: top.v, size: items.length }, msg: `${last.v} is probably too big for the top. <b>Sift it down</b>.` }));
      siftSteps(F, items, 0, snap, POP_L);
      F.push(snap({ line: 14, mk: { 0: 'found' }, vars: { top: top.v, size: items.length }, msg: `Return <b>${top.v}</b>. The rule holds again; the new top is <b>${items[0].v}</b>.` }));
    }
    d.after = items;
    d.takenAfter = taken;
    return F;
  }

  /* ---------- build a heap (bottom-up) ---------- */
  const BUILD_CODE = `
void buildHeap(vector<int>& a) {
    int n = a.size();
    for (int i = n / 2 - 1; i >= 0; i--)  // last parent ... root
        siftDown(a, i, n);
}

void siftDown(vector<int>& a, int i, int n) {
    while (true) {
        int l = 2 * i + 1, r = 2 * i + 2, small = i;
        if (l < n && a[l] < a[small]) small = l;
        if (r < n && a[r] < a[small]) small = r;
        if (small == i) return;
        swap(a[i], a[small]);
        i = small;
    }
}`;
  const BUILD_L = { lr: 9, pick: [10, 11], stop: 12, swap: [13, 14] };
  function buildFrames(vals) {
    const items = vals.map((v, k) => ({ id: 'h' + k, v }));
    const n = items.length, F = [];
    const snap = (e) => Object.assign({ items: hv(items) }, e);
    const firstParent = Math.floor(n / 2) - 1;
    F.push(snap({ line: [1, 2], vars: { n }, msg: 'Copy the numbers in as they are. The heap rule is probably broken right now.' }));
    if (firstParent < 0) {
      F.push(snap({ line: 5, mk: allMarks(n, 'done'), vars: { n }, msg: 'Just one item: it is already a heap!' }));
      return F;
    }
    const leaves = {};
    for (let i = firstParent + 1; i < n; i++) leaves[i] = 'done';
    F.push(snap({ line: 3, mk: leaves, vars: { n }, msg: `Indexes ${firstParent + 1} to ${n - 1} are <b>leaves</b> (green). A single node is already a tiny heap, so skip them.` }));
    for (let i = firstParent; i >= 0; i--) {
      F.push(snap({ line: [3, 4], mk: { [i]: 'purple' }, ptrs: { i }, vars: { n, i }, msg: `Fix index <b>${i}</b> (${items[i].v}): sift it down so its little tree follows the rule.` }));
      siftSteps(F, items, i, snap, BUILD_L);
    }
    F.push(snap({ line: 5, mk: allMarks(n, 'done'), vars: { n, min: items[0].v }, msg: `Every parent is fixed. A valid min-heap with <b>${items[0].v}</b> on top, built in O(n).` }));
    return F;
  }

  /* ---------- index math ---------- */
  const IDX_CODE = `
int leftChild(int i)  { return 2 * i + 1; }
int rightChild(int i) { return 2 * i + 2; }
int parent(int i)     { return (i - 1) / 2; }  // integer division

// a heap is just a vector<int>: no pointers needed!`;
  function idxFrames(vals, i) {
    const items = vals.map((v, k) => ({ id: 'h' + k, v }));
    const n = items.length, F = [];
    const L = 2 * i + 1, R = 2 * i + 2, P = (i - 1) >> 1;
    const mk = { [i]: 'active' }, ptrs = { i };
    const vars = { i, left: '—', right: '—', parent: '—' };
    const snap = (e) => Object.assign({ items, mk: Object.assign({}, mk), ptrs: Object.assign({}, ptrs), vars: Object.assign({}, vars) }, e);
    F.push(snap({ line: null, msg: `We pick index <b>${i}</b>, value ${items[i].v}. Find its family using only math.` }));
    if (L < n) { mk[L] = 'cmp'; ptrs.left = L; vars.left = L; F.push(snap({ line: 1, msg: `Left child: 2·${i} + 1 = <b>${L}</b> → value ${items[L].v}.` })); }
    else F.push(snap({ line: 1, msg: `Left child would be 2·${i} + 1 = ${L}, but the array has only ${n} items. <b>No left child</b>.` }));
    if (R < n) { mk[R] = 'cmp'; ptrs.right = R; vars.right = R; F.push(snap({ line: 2, msg: `Right child: 2·${i} + 2 = <b>${R}</b> → value ${items[R].v}.` })); }
    else F.push(snap({ line: 2, msg: `Right child would be 2·${i} + 2 = ${R}: past the end. <b>No right child</b>.` }));
    if (i === 0) F.push(snap({ line: 3, msg: 'Index 0 is the <b>root</b>, so it has no parent.' }));
    else { mk[P] = 'purple'; ptrs.parent = P; vars.parent = P; F.push(snap({ line: 3, msg: `Parent: (${i} - 1) / 2 = <b>${P}</b> (drop the remainder) → value ${items[P].v}.` })); }
    F.push(snap({ line: 5, msg: 'Same family in the tree and in the array. The math replaces the pointers.' }));
    return F;
  }

  /* ---------- top-k ---------- */
  const TOPK_CODE = `
vector<int> topK(vector<int>& nums, int k) {
    // min-heap holding the k biggest seen so far
    priority_queue<int, vector<int>, greater<int>> heap;
    for (int x : nums) {
        heap.push(x);
        if (heap.size() > k)
            heap.pop();              // kick out the smallest
    }
    vector<int> ans;
    while (!heap.empty()) { ans.push_back(heap.top()); heap.pop(); }
    return ans;                      // the k biggest
}`;
  function topkFrames(nums, k) {
    const items = [], F = [];
    const smk = (j, cls) => { const m = {}; for (let t = 0; t < j; t++) m[t] = 'dim'; if (j < nums.length) m[j] = cls; return m; };
    const snap = (e) => Object.assign({ items: hv(items), stream: nums }, e);
    F.push(snap({ line: [1, 3], smk: {}, vars: { k, 'heap size': 0 }, msg: `Goal: the <b>${k}</b> biggest numbers. Keep a <b>min-heap</b> of at most ${k} items: the "best ${k} so far".` }));
    nums.forEach((x, j) => {
      F.push(snap({ line: 4, smk: smk(j, 'active'), vars: { k, x, 'heap size': items.length }, msg: `Next number: <b>${x}</b>.` }));
      const pos = qPush(items, { id: 'h' + j, v: x });
      F.push(snap({ line: 5, smk: smk(j, 'active'), mk: { [pos]: 'active' }, vars: { k, x, 'heap size': items.length }, msg: `Push ${x}. It bubbles up to index ${pos}.` }));
      if (items.length > k) {
        F.push(snap({ line: 6, smk: smk(j, 'active'), mk: { 0: 'no' }, vars: { k, x, 'heap size': items.length }, msg: `${items.length} items is one too many. The smallest, <b>${items[0].v}</b>, is right on top.` }));
        const out = qPop(items);
        F.push(snap({ line: 7, smk: smk(j, 'active'), vars: { k, x, 'heap size': items.length }, msg: `Kick out <b>${out.v}</b>: ${k} numbers are already bigger, so it can't be in the top ${k}.` }));
      }
    });
    F.push(snap({ line: [9, 11], smk: smk(nums.length), mk: allMarks(items.length, 'done'), vars: { k, 'heap size': items.length }, msg: `Done. The heap holds the ${k} biggest: <b>${items.map((x) => x.v).sort((a, b) => b - a).join(', ')}</b>. The top (${items[0].v}) is the ${k}-th biggest.` }));
    return F;
  }

  DSA.lib.heapFrames = { insertFrames, popFrames, buildFrames, idxFrames, topkFrames, heapify };

  const DEMO_HEAP = [1, 3, 2, 6, 5, 4, 8, 9, 7];

  DSA.chapter({
    id: 'heaps',
    num: 10,
    icon: '⛰️',
    title: 'Heaps and priority queues',
    blurb: 'Always grab the most important item first. Learn how a heap keeps the smallest on top, why it fits in a plain array, and how C++ priority_queue uses it.',
    learn: [
      'What a priority queue is (most urgent first)',
      'The min-heap rule and the complete-tree shape',
      'Storing a heap in an array: 2i+1, 2i+2, (i-1)/2',
      'Insert (bubble up) and extract-min (sift down)',
      'Costs, building a heap and heap sort',
      'C++ priority_queue, top-k and other uses',
    ],
    steps: [
      {
        title: 'The ER waiting room',
        tag: 'Analogy', learn: 0,
        text: `<p>In a hospital emergency room, patients are <b>not</b> seen in the order they arrive. A nurse gives each one an <b>urgency</b> number, and the most urgent person goes next.</p>
<p>Same idea as a <b>VIP line</b> at a club: whoever has the best ticket walks in first, no matter when they showed up.</p>
<p>A structure that always hands you the <b>most important item</b> is a <span class="key">priority queue</span>. Here, a smaller number means more urgent.</p>`,
        visual(stage) {
          const P = [['Ana', 4], ['Raj', 2], ['Li', 5], ['Sam', 1], ['Mo', 3]];
          DSA.scene(stage, {
            speed: 1500,
            build() {
              const F = [];
              let room = [];
              const fr = (extra) => Object.assign({ arr: room.map((p) => p[1]), ids: room.map((p) => p[0]), labels: Object.fromEntries(room.map((p, i) => [i, p[0]])) }, extra);
              P.forEach((p) => { room.push(p); F.push(fr({ marks: { [room.length - 1]: 'cmp' }, msg: `<b>${p[0]}</b> arrives with urgency ${p[1]}.${room.length === 1 ? ' (1 = most urgent)' : ''}`, wait: 0.8 })); });
              const order = [];
              while (room.length) {
                let best = 0;
                room.forEach((p, i) => { if (p[1] < room[best][1]) best = i; });
                F.push(fr({ marks: { [best]: 'found' }, msg: `Who is next? The most urgent: <b>${room[best][0]}</b> (urgency ${room[best][1]}).` }));
                order.push(room[best][0]);
                room = room.filter((_, i) => i !== best);
                F.push(fr({ msg: `${order[order.length - 1]} is called in. Seen so far: ${order.join(', ')}.`, wait: 0.7 }));
              }
              F.push(fr({ msg: 'Most urgent first, whatever the arrival order. That is a <b>priority queue</b>. A <b>heap</b> makes it fast.', wait: 2 }));
              return F;
            },
            view: (b) => V.arrayView(b, { noIdx: true }),
          });
        },
      },
      {
        title: 'The min-heap rule',
        tag: 'Idea', learn: 1,
        text: `<p>A <span class="key">min-heap</span> is a binary tree with one rule:</p>
<p style="font-weight:700">Every parent is ≤ its children.</p>
<p>So the <b>smallest</b> value always ends up at the very top (the root). Grabbing it is instant.</p>
<div class="tip">A heap is <b>not</b> sorted, and it is <b>not</b> a BST. Left and right children can be in any order. Only "parent ≤ child" matters.</div>
<p>(A <b>max-heap</b> flips the rule: parent ≥ children, biggest on top.)</p>`,
        visual(stage) {
          const items = DEMO_HEAP.slice(0, 7).map((v, k) => ({ id: 'h' + k, v }));
          const broken = items.map((o) => ({ ...o }));
          broken[4] = { id: 'bad', v: 0 };
          DSA.scene(stage, {
            speed: 1800,
            build: () => [
              { items, msg: 'Here is a small min-heap. Let\'s check the rule at every parent.' },
              { items, mk: { 0: 'active', 1: 'done', 2: 'done' }, msg: '1 ≤ 3 and 1 ≤ 2 ✓' },
              { items, mk: { 1: 'active', 3: 'done', 4: 'done' }, msg: '3 ≤ 6 and 3 ≤ 5 ✓' },
              { items, mk: { 2: 'active', 5: 'done', 6: 'done' }, msg: '2 ≤ 4 and 2 ≤ 8 ✓ Every parent passes.' },
              { items, mk: { 3: 'purple', 5: 'purple' }, msg: 'But it is <b>not sorted</b>: 6 comes before 4 in the array, and that is fine. Only parent vs child is checked.' },
              { items, mk: { 0: 'found' }, msg: 'What the rule <b>does</b> promise: the smallest value is always at the <b>root</b>.' },
              { items: broken, mk: { 1: 'cmp', 4: 'no' }, msg: 'Broken! A child <b>0</b> under parent 3 means a parent is bigger than its child.' },
            ],
            view: (b) => heapView(b, { noIdx: true }),
          });
        },
      },
      {
        title: 'A complete tree, stored in an array',
        tag: 'Idea', learn: 2,
        text: `<p>A heap also has a <b>shape</b> rule: it is a <span class="key">complete</span> tree. Every level is full, and the last level fills from <b>left to right</b>, with no gaps.</p>
<p>No gaps means we can read the tree <b>level by level</b> straight into an array. No pointers needed!</p>
<p>The pink numbers above the nodes are their array indexes.</p>`,
        visual(stage) {
          const all = DEMO_HEAP.map((v, k) => ({ id: 'h' + k, v }));
          DSA.scene(stage, {
            speed: 1300, vizClass: 'tall',
            build() {
              const F = [];
              all.forEach((_, k) => F.push({ items: all.slice(0, k + 1), mk: { [k]: 'active' }, msg: k === 0 ? 'The root goes in index <b>0</b>.' : `Next free spot, left to right: index <b>${k}</b>.`, wait: 0.8 }));
              const lv = [[0, 0], [1, 2], [3, 6], [7, 8]];
              lv.forEach(([a, b], d) => { const m = {}; for (let i = a; i <= b; i++) m[i] = 'purple'; F.push({ items: all, mk: m, msg: `Level ${d} of the tree = array indexes ${a === b ? a : a + ' to ' + b}.` }); });
              F.push({ items: all, msg: 'The tree is just a <b>picture</b> of the array. In code we only keep the array.', wait: 2 });
              return F;
            },
            view: (b) => heapView(b),
          });
        },
      },
      {
        title: 'Index math: children and parent',
        tag: 'Try it', learn: 2,
        text: `<p>With no pointers, how do we find a node's family? Simple math on the index <b>i</b>:</p>
<ul><li>Left child: <code>2*i + 1</code></li><li>Right child: <code>2*i + 2</code></li><li>Parent: <code>(i - 1) / 2</code> (integer division drops the remainder)</li></ul>
<p>If a child index is ≥ the array size, that child does not exist. Pick an index and watch the tree and array light up together.</p>`,
        visual(stage) {
          V.player(stage, {
            code: IDX_CODE, codeTitle: 'heap_index.cpp', vizClass: 'tall', speed: 1500,
            inputs: [{ name: 'vals', label: 'Heap', value: '1, 3, 2, 6, 5, 4, 8, 9, 7, 10' }, { name: 'i', label: 'Index i', value: '4', small: true }],
            hint: 'The list must already follow the min-heap rule (each parent ≤ its children). Up to 12 numbers.',
            parse(v) {
              const vals = parseHeapNums(v.vals);
              const bad = badIndex(vals);
              if (bad >= 0) throw new Error(`Index ${bad} (${vals[bad]}) is smaller than its parent, so this is not a min-heap. Try: ${heapify(vals).map((x) => x.v).join(', ')}`);
              return { vals, i: V.parseInt1(v.i, 'the index', 0, vals.length - 1) };
            },
            build: (d) => idxFrames(d.vals, d.i),
            view: (b) => heapView(b),
            legend: [['active', 'index i'], ['cmp', 'children'], ['purple', 'parent']],
            random: () => { const n = 7 + Math.floor(Math.random() * 5); return { vals: heapify(V.randInts(n, 1, 40)).map((x) => x.v).join(', '), i: String(Math.floor(Math.random() * n)) }; },
          });
        },
      },
      {
        title: 'Insert: bubble up',
        tag: 'Try it', learn: 3,
        text: `<p>To insert a value:</p>
<ol><li>Put it at the <b>end</b> of the array (the next free spot in the tree). The shape stays complete.</li>
<li>While it is <b>smaller than its parent</b>, swap them. It <b>bubbles up</b> like an air bubble in water.</li></ol>
<p>It stops when its parent is smaller (or it reaches the root). Watch the swaps happen in the tree and the array at the same time.</p>`,
        visual(stage) {
          V.player(stage, {
            code: PUSH_CODE, codeTitle: 'heap_push.cpp', vizClass: 'tall', speed: 1000,
            inputs: [{ name: 'vals', label: 'Insert', value: '8, 5, 9, 3, 7, 1' }],
            hint: 'Up to 12 whole numbers (0–99), inserted from left to right. Repeats are fine in a heap.',
            parse: (v) => ({ vals: parseHeapNums(v.vals) }),
            build: (d) => insertFrames(d.vals),
            view: (b) => heapView(b),
            legend: heapLegend,
            random: () => ({ vals: V.randInts(7, 1, 50).join(', ') }),
          });
        },
      },
      {
        title: 'Extract-min: sift down',
        tag: 'Try it', learn: 3,
        text: `<p>Taking the smallest item out:</p>
<ol><li>Save the root (that is the answer).</li>
<li>Move the <b>last</b> item into the root's place, so the shape has no gap.</li>
<li>While it is bigger than a child, swap it with its <b>smaller</b> child. It <b>sinks down</b>.</li></ol>
<div class="tip">Why the <b>smaller</b> child? It becomes the parent of the other child, so it must be the smaller one or the rule breaks.</div>
<p>Press <b>Extract again</b> to keep pulling items out. They come out in sorted order!</p>`,
        visual(stage) {
          V.player(stage, {
            code: POP_CODE, codeTitle: 'heap_pop.cpp', vizClass: 'tall', speed: 1000,
            inputs: [{ name: 'vals', label: 'Heap from', value: '2, 4, 3, 9, 6, 5, 8, 10' }],
            hint: 'Up to 12 numbers. If they do not form a heap yet, we arrange them into one first.',
            parse: (v) => ({ items: heapify(parseHeapNums(v.vals)), taken: [] }),
            build: (d) => popFrames(d),
            actions: [{
              label: 'Extract again',
              run(vals, prev) {
                if (!prev || !prev.after) throw new Error('Press Run first.');
                if (!prev.after.length) throw new Error('The heap is empty now. Press Run to start over.');
                return { items: prev.after, taken: prev.takenAfter };
              },
            }],
            view: (b) => heapView(b, { out: true, outTitle: 'taken out so far' }),
            legend: [['found', 'the minimum'], ['active', 'sinking item'], ['cmp', 'children'], ['swap', 'just swapped']],
            random: () => ({ vals: V.randInts(9, 1, 50).join(', ') }),
          });
        },
      },
      {
        title: 'Why it is fast: O(log n)',
        tag: 'Idea', learn: 4,
        text: `<p>Bubble-up and sift-down each move <b>one level per swap</b>. So the work is at most the <b>height</b> of the tree.</p>
<p>A complete tree is as short as a tree can be: its height is about <b>log₂ n</b>.</p>
<ul><li>Peek at the min: <b>O(1)</b> (it is <code>heap[0]</code>)</li>
<li>Insert: <b>O(log n)</b></li>
<li>Extract-min: <b>O(log n)</b></li>
<li>Build from n items: <b>O(n)</b> (next step)</li></ul>
<div class="tip blue">Compare: a sorted array gives O(1) min but O(n) inserts. An unsorted array gives O(1) inserts but O(n) to find the min. A heap is fast at both.</div>`,
        visual(stage) {
          const items = [1, 3, 2, 6, 5, 4, 8, 9, 7, 10, 12, 11].map((v, k) => ({ id: 'h' + k, v }));
          const path = { 0: 'cmp', 2: 'cmp', 5: 'cmp', 11: 'active' };
          DSA.scene(stage, {
            speed: 2000, vizClass: 'tall',
            build: () => [
              { items, stat: [['items', '12'], ['levels', '4']], msg: 'This heap has 12 items but only <b>4 levels</b>.' },
              { items, mk: path, stat: [['items', '12'], ['most swaps', '3']], msg: 'A new item at the bottom can climb at most this path: <b>3 swaps</b>.' },
              { items, mk: { 0: 'active', 2: 'cmp', 5: 'cmp', 11: 'cmp' }, stat: [['items', '12'], ['most swaps', '3']], msg: 'Sift-down walks the same kind of path, top to bottom: again at most 3 swaps.' },
              { items, stat: [['items', '1,000'], ['most swaps', '≈ 10']], msg: 'Each new level doubles the room. 1,000 items need only about <b>10</b> levels.' },
              { items, stat: [['items', '1,000,000'], ['most swaps', '≈ 20'], ['sorted array insert', '≈ 1,000,000', 'var(--c-no)']], msg: 'A million items: about <b>20</b> swaps. That is <b>O(log n)</b>. 🚀', wait: 1.4 },
            ],
            view: (b) => heapView(b, { stat: true }),
          });
        },
      },
      {
        title: 'Build a heap in O(n)',
        tag: 'Try it', learn: 4,
        text: `<p>Got a whole list at once? You could insert items one by one (O(n log n)). There is a faster trick:</p>
<ol><li>Drop the numbers into the array as they are.</li>
<li>Leaves are already tiny heaps, so skip them.</li>
<li>Go from the <b>last parent back to the root</b>, sifting each one down.</li></ol>
<p>Most nodes live near the bottom and can only sink a step or two, so the total work adds up to just <b>O(n)</b>.</p>
<div class="tip blue">C++ does this for you: <code>make_heap(v.begin(), v.end())</code>.</div>`,
        visual(stage) {
          V.player(stage, {
            code: BUILD_CODE, codeTitle: 'build_heap.cpp', vizClass: 'tall', speed: 1000,
            inputs: [{ name: 'vals', label: 'Numbers', value: '9, 4, 7, 1, 8, 2, 6, 3' }],
            hint: 'Up to 12 whole numbers (0–99) in any order.',
            parse: (v) => ({ vals: parseHeapNums(v.vals) }),
            build: (d) => buildFrames(d.vals),
            view: (b) => heapView(b),
            legend: [['purple', 'parent being fixed'], ['active', 'sinking item'], ['cmp', 'compared with'], ['swap', 'just swapped'], ['done', 'in place']],
            random: () => ({ vals: V.randInts(9, 1, 50).join(', ') }),
          });
        },
      },
      {
        title: 'Heap sort in one picture',
        tag: 'Idea', learn: 4,
        text: `<p>If extract-min always gives the smallest, then extracting <b>everything</b> gives a sorted list. That is <span class="key">heap sort</span>:</p>
<ol><li>Build a heap: O(n).</li><li>Extract the min n times: n × O(log n).</li></ol>
<p>Total: <b>O(n log n)</b>, even in the worst case.</p>
<div class="tip">The real version sorts <b>in place</b>: it uses a max-heap and swaps the top to the end of the same array, so it needs no extra memory.</div>`,
        visual(stage) {
          const vals = [7, 2, 9, 4, 1, 6, 3];
          DSA.scene(stage, {
            speed: 1300, vizClass: 'tall',
            build() {
              const F = [];
              const raw = vals.map((v, k) => ({ id: 'h' + k, v }));
              F.push({ items: raw, out: [], msg: `Unsorted numbers: ${vals.join(', ')}.` });
              const items = heapify(vals);
              const out = [];
              F.push({ items: hv(items), out: [], mk: { 0: 'found' }, msg: 'Step 1: turn them into a heap (O(n)). The smallest is on top.' });
              while (items.length) {
                const top = qPop(items);
                out.push(top);
                F.push({ items: hv(items), out: out.map((x) => x.v), outIds: out.map((x) => x.id), omk: { [out.length - 1]: 'found' }, mk: items.length ? { 0: 'active' } : {}, msg: `Extract <b>${top.v}</b> and sift down. ${items.length ? 'New top: ' + items[0].v + '.' : 'Heap empty!'}`, wait: 0.9 });
              }
              F.push({ items: [], out: out.map((x) => x.v), outIds: out.map((x) => x.id), omk: allMarks(out.length, 'found'), msg: `Sorted: <b>${out.map((x) => x.v).join(', ')}</b>. O(n log n). 🎉`, wait: 2 });
              return F;
            },
            view: (b) => heapView(b, { out: true, outTitle: 'sorted output' }),
          });
        },
      },
      {
        title: 'C++ priority_queue',
        tag: 'Code', learn: 5,
        text: `<p>You rarely write a heap by hand. C++ gives you <code>priority_queue</code> in <code>&lt;queue&gt;</code>:</p>
<ul><li><code>push(x)</code>: O(log n)</li><li><code>top()</code>: O(1)</li><li><code>pop()</code>: O(log n) (removes the top, returns nothing)</li></ul>
<div class="tip">Watch out: by default it is a <b>MAX</b>-heap, so <code>top()</code> is the <b>biggest</b>. For a min-heap, add <code>vector&lt;int&gt;, greater&lt;int&gt;</code>.</div>`,
        visual(stage) {
          const code = `
#include <queue>

priority_queue<int> pq;                 // MAX-heap by default!
pq.push(5); pq.push(1); pq.push(8); pq.push(3);
cout << pq.top();                       // 8 (the biggest)
pq.pop();                               // removes 8

// want the smallest on top? make a MIN-heap:
priority_queue<int, vector<int>, greater<int>> minpq;
minpq.push(5); minpq.push(1); minpq.push(8); minpq.push(3);
cout << minpq.top();                    // 1 (the smallest)`;
          DSA.scene(stage, {
            code, codeTitle: 'priority_queue.cpp', speed: 1500, vizClass: 'tall',
            build() {
              const F = [];
              let items = [];
              F.push({ items: [], line: 3, msg: 'An empty <code>priority_queue&lt;int&gt;</code>. It is a <b>max-heap</b>: parent ≥ children.' });
              [5, 1, 8, 3].forEach((x, k) => { const pos = qPush(items, { id: 'a' + k, v: x }, maxFirst); F.push({ items: hv(items), mk: { [pos]: 'active' }, line: 4, msg: `push(${x}) → it bubbles to index ${pos}.`, wait: 0.8 }); });
              F.push({ items: hv(items), mk: { 0: 'found' }, line: 5, msg: `top() is <b>${items[0].v}</b>, the <b>biggest</b>.` });
              qPop(items, maxFirst);
              F.push({ items: hv(items), mk: { 0: 'found' }, line: 6, msg: `pop() removes 8. The new top is ${items[0].v}.` });
              items = [];
              F.push({ items: [], line: [8, 9], msg: 'Now a <b>min-heap</b>: <code>greater&lt;int&gt;</code> flips the order.' });
              [5, 1, 8, 3].forEach((x, k) => { const pos = qPush(items, { id: 'b' + k, v: x }, minFirst); F.push({ items: hv(items), mk: { [pos]: 'active' }, line: 10, msg: `push(${x}) → it bubbles to index ${pos}.`, wait: 0.8 }); });
              F.push({ items: hv(items), mk: { 0: 'found' }, line: 11, msg: `top() is <b>${items[0].v}</b>, the <b>smallest</b>. Same numbers, flipped rule.`, wait: 1.6 });
              return F;
            },
            view: (b) => heapView(b),
          });
        },
      },
      {
        title: 'Top-k with a small heap',
        tag: 'Try it', learn: 5,
        text: `<p>Classic interview task: <b>find the k biggest numbers</b> in a long list.</p>
<p>Trick: keep a <b>min-heap of size k</b>. It holds the best k seen so far, with the <b>weakest</b> of them on top.</p>
<ul><li>Push each new number.</li><li>If the heap grows past k, pop the top (the smallest). It can't be in the top k.</li></ul>
<p>Cost: <b>O(n log k)</b>, and it only ever stores k items, so it even works on a never-ending stream.</p>`,
        visual(stage) {
          V.player(stage, {
            code: TOPK_CODE, codeTitle: 'top_k.cpp', vizClass: 'tall', speed: 1000,
            inputs: [{ name: 'nums', label: 'Numbers', value: '12, 5, 40, 7, 33, 18, 2, 25' }, { name: 'k', label: 'k', value: '3', small: true }],
            hint: 'Up to 12 whole numbers (0–99). k from 1 to 6.',
            parse(v) {
              const nums = parseHeapNums(v.nums);
              const k = V.parseInt1(v.k, 'k', 1, Math.min(6, nums.length));
              return { nums, k };
            },
            build: (d) => topkFrames(d.nums, d.k),
            view: (b) => heapView(b, { stream: true, streamTitle: 'numbers coming in', arrTitle: 'min-heap of the best k (as an array)' }),
            legend: [['active', 'new number'], ['no', 'about to be kicked out'], ['done', 'the k biggest']],
            random: () => ({ nums: V.randInts(10, 1, 99).join(', '), k: String(2 + Math.floor(Math.random() * 3)) }),
          });
        },
      },
      {
        title: 'Where heaps show up',
        tag: 'Idea', learn: 5,
        text: `<p>Any time you hear "<b>next most important</b>", think heap:</p>
<ul><li><b>Top-k / k-th largest</b>: the trick you just saw.</li>
<li><b>Merge k sorted lists</b>: a heap holds the front item of each list.</li>
<li><b>Task schedulers</b>: run the highest-priority job next.</li>
<li><b>Median of a stream</b>: two heaps, one for each half.</li>
<li><b>Dijkstra's shortest path</b> (coming in the Graphs chapter): always go to the <b>closest</b> place you have not finished yet.</li></ul>
<p>The animation previews Dijkstra: a delivery driver always heads to the nearest known stop. Values are distances, letters are stops.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1800, vizClass: 'tall',
            build() {
              const F = [];
              const items = [];
              let k = 0;
              const push = (d, name, msg) => { const pos = qPush(items, { id: 'd' + k++, v: d, name }); F.push({ items: hv(items), mk: { [pos]: 'active' }, msg }); };
              const pop = (msg) => { const t = qPop(items); F.push({ items: hv(items), msg: msg(t) }); return t; };
              F.push({ items: [], msg: 'Start at home. We know three stops and how far each is.' });
              push(4, 'B', 'Stop <b>B</b> is 4 km away. Push (4, B).');
              push(2, 'C', 'Stop <b>C</b> is 2 km away. Push (2, C).');
              push(7, 'D', 'Stop <b>D</b> is 7 km away. Push (7, D).');
              F.push({ items: hv(items), mk: { 0: 'found' }, msg: 'Where next? The heap\'s top is the <b>closest</b>: C at 2 km.' });
              pop((t) => `Pop and drive to <b>${t.name}</b>.`);
              push(5, 'D', 'From C there is a shortcut: D is only 2 + 3 = <b>5</b> km total. Push (5, D).');
              F.push({ items: hv(items), mk: { 0: 'found' }, msg: 'Closest now: <b>B</b> at 4 km.' });
              pop((t) => `Pop and drive to <b>${t.name}</b>.`);
              F.push({ items: hv(items), mk: { 0: 'found' }, msg: 'Next: <b>D</b> at 5 km, using the shortcut.' });
              pop((t) => `Pop ${t.name}. The old (7, D) left over is out of date, so we would just skip it.`);
              F.push({ items: hv(items), msg: 'Each "who is closest?" costs only O(log n). That is why Dijkstra uses a heap.', wait: 2 });
              return F;
            },
            view: (b) => heapView(b, { arrTitle: 'the heap array (distance, stop)' }),
          });
        },
      },
      {
        title: 'Check yourself',
        tag: 'Quiz', learn: 5,
        text: `<p>Five quick questions. Pick an answer to see if you are right and why.</p><p>You can always jump back to any step.</p>`,
        quiz: [
          { q: 'In a min-heap, where is the smallest value?', options: ['At the last index', 'At the root (index 0)', 'In the leftmost leaf', 'Anywhere'], answer: 1, why: 'The rule "parent ≤ children" holds everywhere, so nothing can be smaller than the root. It is always heap[0].' },
          { q: 'A heap is stored in an array. What are the children of index 3?', options: ['4 and 5', '6 and 7', '7 and 8', '1 and 2'], answer: 2, why: 'Left = 2·3 + 1 = 7, right = 2·3 + 2 = 8.' },
          { q: 'What is the parent of index 10?', options: ['4', '5', '9', '20'], answer: 0, why: '(10 - 1) / 2 = 4.5, and integer division drops the .5, so the parent is index 4.' },
          { q: 'How much does inserting into (or popping from) a heap cost?', options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'], answer: 1, why: 'The item moves one level per swap, and a complete tree has about log₂ n levels.' },
          { q: 'priority_queue<int> pq; then push 4, 9, 2. What is pq.top()?', options: ['2', '4', '9', 'It depends on the push order'], answer: 2, why: 'A plain C++ priority_queue is a MAX-heap, so top() is the biggest: 9. Use greater<int> to get a min-heap.' },
        ],
      },
    ],
  });
})();
