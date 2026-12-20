/* Practice — Linked list
   Each DSA.problem() is one small lesson: problem → slow way → key idea → watch it run → check yourself.
   Problem statements and explanations are written in our own words. */
(function () {
  const h = V.h, s = V.s;
  let uid = 0;
  const mk = (vals) => vals.map((v) => ({ id: 'pl' + uid++, v }));
  const all = (n, cls) => Object.fromEntries(Array.from({ length: n }, (_, i) => [i, cls]));
  const parseList = (str, min = 1, max = 7, o = {}) => V.parseNums(str, Object.assign({ min, max }, o));
  const arrow = (vals) => (vals.length ? vals.join(' → ') + ' → NULL' : 'NULL');

  // several linked lists stacked in rows, each with a name on the left
  // frame: rows [{name, nodes, ptrs, ptrsUp, marks, next, linkMarks, noNull, ...}]
  function multiList(box, opts) {
    const wrap = h('div', { style: { display: 'flex', flexDirection: 'column', width: '100%' } });
    box.appendChild(wrap);
    const slots = [];
    return {
      update(f) {
        const rows = f.rows || [];
        while (slots.length < rows.length) {
          const el = h('div', { style: { display: 'flex', alignItems: 'center', gap: '8px' } });
          const lab = h('div', { style: { minWidth: '76px', textAlign: 'right', fontSize: '13px', fontWeight: '700', color: 'var(--muted)' } });
          const inner = h('div', { style: { flex: '1', minWidth: '0' } });
          el.append(lab, inner);
          wrap.appendChild(el);
          slots.push({ el, lab, view: V.listView(inner, opts || {}) });
        }
        slots.forEach((sl, i) => {
          const r = rows[i];
          sl.el.style.display = r ? 'flex' : 'none';
          if (r) { sl.lab.textContent = r.name || ''; sl.view.update(r); }
        });
      },
    };
  }

  /* ===================== 1. Reverse Linked List ===================== */
  const REV_CODE = `
ListNode* reverseList(ListNode* head) {
    ListNode* prev = nullptr;          // the reversed part (empty)
    ListNode* cur = head;              // the node we are flipping
    while (cur != nullptr) {
        ListNode* nxt = cur->next;     // bookmark the rest
        cur->next = prev;              // flip the arrow
        prev = cur;                    // step both forward
        cur = nxt;
    }
    return prev;                       // the old tail is the new head
}`;
  function revFrames(vals) {
    const nodes = mk(vals), n = vals.length, F = [];
    const next = vals.map((_, i) => (i + 1 < n ? i + 1 : -1));
    const name = (i) => (i < 0 || i >= n ? 'NULL' : vals[i]);
    let prev = -1, cur = 0;
    const done = () => { const m = {}; for (let k = 0; k < cur && k < n; k++) m[k] = 'done'; return m; };
    const snap = (o) => Object.assign({ nodes, next: next.slice(), ptrs: { prev, cur } }, o);
    F.push(snap({ vars: { prev: 'NULL', cur: name(0) }, line: [2, 3], msg: '<b>prev</b> starts as NULL (nothing reversed yet). <b>cur</b> starts at the head.' }));
    while (cur < n) {
      const nxt = cur + 1;
      F.push(snap({ ptrsUp: { nxt }, marks: Object.assign(done(), { [cur]: 'active' }), vars: { prev: name(prev), cur: name(cur), nxt: name(nxt) }, line: 5, msg: `Bookmark the rest first: nxt = ${name(nxt)}. Otherwise we would lose it after the flip.` }));
      next[cur] = prev;
      F.push(snap({ ptrsUp: { nxt }, marks: Object.assign(done(), { [cur]: 'active' }), linkMarks: { [cur]: 'swap' }, vars: { prev: name(prev), cur: name(cur), nxt: name(nxt) }, line: 6, msg: `Flip: ${name(cur)} now points back to <b>${name(prev)}</b>.` }));
      prev = cur; cur = nxt;
      F.push(snap({ marks: done(), vars: { prev: name(prev), cur: name(cur) }, line: [7, 8], msg: `Step forward: prev = ${name(prev)}, cur = ${name(cur)}.${cur >= n ? ' cur is NULL, so we stop.' : ''}` }));
    }
    F.push({ nodes, next: next.slice(), ptrs: { prev: n - 1 }, ptrsUp: { head: n - 1 }, marks: all(n, 'done'), vars: { 'new head': name(n - 1) }, line: 10, msg: `Return prev. The new list reads <b>${arrow(vals.slice().reverse())}</b>.` });
    return F;
  }

  DSA.problem({
    slug: 'reverse-linked-list', cat: 'linked-list', n: 1,
    title: 'Reverse Linked List', diff: 'Easy', pattern: 'Three pointers: prev, cur, next', chapter: 'linked-lists',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>You get the head of a singly linked list. <b>Reverse it</b> so the last node comes first, and return the new head.</p>
<p>Example: <code>1 → 2 → 3 → NULL</code> becomes <b><code>3 → 2 → 1 → NULL</code></b>.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            build() {
              const nd = mk([1, 2, 3]);
              return [
                { nodes: nd, ptrsUp: { head: 0 }, msg: 'The list 1 → 2 → 3.' },
                { nodes: [nd[2], nd[1], nd[0]], ptrsUp: { head: 0 }, marks: all(3, 'done'), msg: 'Reversed: <b>3 → 2 → 1</b>. Return the node holding 3.' },
              ];
            },
            view: (b) => V.listView(b),
          });
        },
      },
      {
        title: 'The slow way: copy into an array', tag: 'Idea',
        text: `<p>Walk the list and copy every value into a vector. Then walk again and write the values back in reverse order.</p>
<p>That is O(n) time, but it uses <b>O(n) extra space</b> for the copy. Interviewers want <b>O(1)</b> extra space.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 900,
            build() {
              const vals = [1, 2, 3, 4], nd = mk(vals), F = [], copy = [];
              vals.forEach((v, i) => { copy.push(v); F.push({ nodes: nd, ptrs: { cur: i }, marks: { [i]: 'active' }, vars: { copy: '[' + copy.join(', ') + ']' }, msg: `Copy ${v} into the vector.` }); });
              const out = vals.slice().reverse();
              F.push({ nodes: out.map((v, i) => ({ id: nd[i].id, v })), marks: all(4, 'done'), vars: { copy: '[' + copy.join(', ') + ']' }, msg: 'Write the values back from the end of the vector. Works, but the vector costs O(n) memory.' });
              return F;
            },
            view: (b) => V.listView(b),
          });
        },
      },
      {
        title: 'The key idea: flip each arrow', tag: 'Analogy',
        text: `<p>Picture a line of people, each pointing at the person in front. To reverse the line, walk along and ask each person to <b>turn around and point at the person behind</b>.</p>
<p>Before turning someone, write down who they were pointing at (<b>nxt</b>), or you lose the rest of the line. One pass, <b>O(n) time, O(1) space</b>.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1500,
            build() {
              const nd = mk([1, 2, 3]);
              return [
                { nodes: nd, next: [1, 2, -1], ptrs: { cur: 0 }, msg: 'Every arrow points right.' },
                { nodes: nd, next: [-1, 2, -1], linkMarks: { 0: 'swap' }, ptrs: { prev: 0, cur: 1 }, msg: '1 now points back to NULL.' },
                { nodes: nd, next: [-1, 0, -1], linkMarks: { 1: 'swap' }, ptrs: { prev: 1, cur: 2 }, msg: '2 now points back to 1.' },
                { nodes: nd, next: [-1, 0, 1], linkMarks: { 2: 'swap' }, ptrs: { prev: 2 }, ptrsUp: { head: 2 }, marks: all(3, 'done'), msg: '3 points back to 2. All arrows flipped: 3 is the new head.' },
              ];
            },
            view: (b) => V.listView(b, { leftNull: true }),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>Each round does four small things:</p>
<ol><li><code>nxt = cur->next</code> (bookmark)</li><li><code>cur->next = prev</code> (flip)</li><li><code>prev = cur</code></li><li><code>cur = nxt</code></li></ol>
<p>When cur falls off the end, <code>prev</code> is the new head.</p>`,
        visual(stage) {
          V.player(stage, {
            code: REV_CODE, codeTitle: 'reverse_list.cpp',
            inputs: [{ name: 'list', label: 'list', value: '4, 8, 15, 16, 23' }],
            parse: (v) => ({ vals: parseList(v.list, 1, 6) }),
            build: (d) => revFrames(d.vals),
            view: (b) => V.listView(b, { leftNull: true }),
            legend: [['active', 'cur (being flipped)'], ['swap', 'arrow just flipped'], ['done', 'already reversed']],
            random: () => ({ list: V.randInts(2 + Math.floor(Math.random() * 4), 1, 30).join(', ') }),
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'Why do we save nxt before flipping cur->next?', options: ['To go faster', 'After the flip, cur no longer points to the rest of the list', 'To free memory', 'It is optional'], answer: 1, why: 'cur->next is overwritten by the flip. Without the bookmark the rest of the list would be lost.' },
          { q: 'What do we return at the end?', options: ['head', 'cur', 'prev', 'nxt'], answer: 2, why: 'cur is NULL when the loop ends, and prev is the last node we flipped: the new head.' },
          { q: 'Time and extra space?', options: ['O(n) and O(n)', 'O(n) and O(1)', 'O(n²) and O(1)', 'O(log n) and O(1)'], answer: 1, why: 'One pass over the list, and only three pointers no matter how long it is.' },
        ],
      },
    ],
  });

  /* ===================== 2. Merge Two Sorted Lists ===================== */
  const MERGE_CODE = `
ListNode* mergeTwoLists(ListNode* a, ListNode* b) {
    ListNode dummy(0);                       // fake start node
    ListNode* tail = &dummy;                 // last node of the answer
    while (a != nullptr && b != nullptr) {
        if (a->val <= b->val) {
            tail->next = a;  a = a->next;    // take from a
        } else {
            tail->next = b;  b = b->next;    // take from b
        }
        tail = tail->next;
    }
    tail->next = (a != nullptr) ? a : b;     // glue on the leftovers
    return dummy.next;
}`;
  function mergeFrames(a, b) {
    const A = mk(a), B = mk(b), D = { id: 'pl' + uid++, v: 'D' }, out = [], F = [];
    let ia = 0, ib = 0;
    const rows = (ma, mb, mm, extra) => [
      { name: 'a', nodes: A.slice(ia), ptrs: { a: 0 }, marks: ma || {} },
      { name: 'b', nodes: B.slice(ib), ptrs: { b: 0 }, marks: mb || {} },
      Object.assign({ name: 'answer', nodes: [D].concat(out), ptrs: { tail: out.length }, marks: Object.assign({ 0: 'dim' }, mm || {}) }, extra || {}),
    ];
    const ov = () => out.map((x) => x.v);
    F.push({ rows: rows(), vars: { answer: '—' }, line: [2, 3], msg: 'A <b>dummy</b> node (D) gives the answer a place to start. <b>tail</b> always points at the last node of the answer.' });
    while (ia < A.length && ib < B.length) {
      const x = A[ia].v, y = B[ib].v;
      F.push({ rows: rows({ 0: 'cmp' }, { 0: 'cmp' }), vars: { 'a->val': x, 'b->val': y }, line: [4, 5], msg: `Compare the two fronts: <b>${x}</b> and <b>${y}</b>.` });
      const takeA = x <= y;
      out.push(takeA ? A[ia++] : B[ib++]);
      F.push({ rows: rows({}, {}, { [out.length]: 'active' }, { ptrs: { tail: out.length - 1 } }), vars: { taken: takeA ? x : y, answer: ov().join(',') }, line: takeA ? 6 : 8, msg: `${takeA ? x : y} is smaller${x === y ? ' (a tie: take from a)' : ''}. Hook it onto the answer and move ${takeA ? 'a' : 'b'} forward.` });
      F.push({ rows: rows(), vars: { answer: ov().join(',') }, line: 10, msg: 'Move tail to the node we just added.' });
    }
    const rest = ia < A.length ? A.slice(ia) : B.slice(ib);
    const who = ia < A.length ? 'a' : 'b';
    const before = out.length;
    out.push(...rest);
    ia = A.length; ib = B.length;
    const gm = {}; for (let k = before + 1; k <= out.length; k++) gm[k] = 'active';
    F.push({ rows: rows({}, {}, gm, { ptrs: { tail: before } }), vars: { answer: ov().join(',') }, line: 12, msg: rest.length ? `One list is empty. The rest of ${who} (${rest.map((x) => x.v).join(', ')}) is already sorted, so glue it on in one step.` : 'Both lists are used up.' });
    F.push({ rows: [{ name: 'a', nodes: [] }, { name: 'b', nodes: [] }, { name: 'answer', nodes: out, ptrsUp: { head: 0 }, marks: all(out.length, 'done') }], vars: { answer: ov().join(',') }, line: 13, msg: `Return dummy.next: <b>${arrow(ov())}</b>.` });
    return F;
  }

  DSA.problem({
    slug: 'merge-two-lists', cat: 'linked-list', n: 2,
    title: 'Merge Two Sorted Lists', diff: 'Easy', pattern: 'Dummy node + tail pointer', chapter: 'linked-lists',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>You get two linked lists, each <b>sorted</b> small to big. Join them into <b>one sorted list</b> by relinking the existing nodes, and return its head.</p>
<p>Example: <code>1 → 4 → 6</code> and <code>2 → 3</code> → <b><code>1 → 2 → 3 → 4 → 6</code></b>.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1800,
            build() {
              const A = mk([1, 4, 6]), B = mk([2, 3]);
              return [
                { rows: [{ name: 'a', nodes: A }, { name: 'b', nodes: B }, { name: 'answer', nodes: [] }], msg: 'Two sorted lists.' },
                { rows: [{ name: 'a', nodes: [] }, { name: 'b', nodes: [] }, { name: 'answer', nodes: [A[0], B[0], B[1], A[1], A[2]], marks: all(5, 'done') }], msg: 'One sorted list made from the same nodes.' },
              ];
            },
            view: (b) => multiList(b),
          });
        },
      },
      {
        title: 'The slow way: collect and sort', tag: 'Idea',
        text: `<p>Pour every value into a vector, sort it, and build a brand-new list.</p>
<p>That costs <b>O((m+n) log(m+n))</b> for the sort plus O(m+n) extra memory, and it ignores that both lists are <b>already sorted</b>.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1600,
            build: () => [
              { arr: [1, 4, 6, 2, 3], msg: 'Copy all values into one vector: 1, 4, 6, 2, 3.' },
              { arr: [1, 2, 3, 4, 6], ids: ['c0', 'c3', 'c4', 'c1', 'c2'], marks: all(5, 'done'), msg: 'Sort it (O(n log n)) and build new nodes. Wasteful: the order was almost there already.' },
            ],
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'The key idea: always take the smaller front', tag: 'Analogy',
        text: `<p>Two lines of kids, each sorted by height. To make one sorted line, keep comparing <b>the two kids at the front</b> and send the shorter one to the new line.</p>
<p>A <b>dummy</b> node at the start means we never need a special case for the very first node. One pass: <b>O(m + n)</b> time, <b>O(1)</b> extra space.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1500,
            build() {
              const A = mk([1, 4]), B = mk([2, 3]), D = { id: 'pl' + uid++, v: 'D' };
              return [
                { rows: [{ name: 'a', nodes: A, marks: { 0: 'cmp' } }, { name: 'b', nodes: B, marks: { 0: 'cmp' } }, { name: 'answer', nodes: [D], marks: { 0: 'dim' } }], msg: '1 vs 2: take 1.' },
                { rows: [{ name: 'a', nodes: A.slice(1), marks: { 0: 'cmp' } }, { name: 'b', nodes: B, marks: { 0: 'cmp' } }, { name: 'answer', nodes: [D, A[0]], marks: { 0: 'dim' } }], msg: '4 vs 2: take 2.' },
                { rows: [{ name: 'a', nodes: A.slice(1), marks: { 0: 'cmp' } }, { name: 'b', nodes: B.slice(1), marks: { 0: 'cmp' } }, { name: 'answer', nodes: [D, A[0], B[0]], marks: { 0: 'dim' } }], msg: '4 vs 3: take 3.' },
                { rows: [{ name: 'a', nodes: [] }, { name: 'b', nodes: [] }, { name: 'answer', nodes: [D, A[0], B[0], B[1], A[1]], marks: Object.assign(all(5, 'done'), { 0: 'dim' }) }], msg: 'b is empty: glue on the rest of a. Done.' },
              ];
            },
            view: (b) => multiList(b),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>While both lists have nodes, compare the fronts, hook the smaller one after <code>tail</code>, and move forward. When one list runs out, attach the other one whole.</p>
<p>Both inputs must be sorted.</p>`,
        visual(stage) {
          V.player(stage, {
            code: MERGE_CODE, codeTitle: 'merge_two_lists.cpp',
            vizClass: 'tall',
            inputs: [{ name: 'a', label: 'a', value: '2, 5, 9' }, { name: 'b', label: 'b', value: '1, 3, 4, 10' }],
            parse: (v) => ({ a: parseList(v.a, 1, 5, { sorted: true }), b: parseList(v.b, 1, 5, { sorted: true }) }),
            build: (d) => mergeFrames(d.a, d.b),
            view: (b) => multiList(b),
            legend: [['cmp', 'fronts being compared'], ['active', 'just added'], ['done', 'final list']],
            random: () => ({ a: V.randInts(1 + Math.floor(Math.random() * 4), 1, 20).sort((x, y) => x - y).join(', '), b: V.randInts(1 + Math.floor(Math.random() * 4), 1, 20).sort((x, y) => x - y).join(', ') }),
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'Why use a dummy node?', options: ['It makes the list faster', 'So the first node needs no special case: we always attach after tail', 'C++ requires it', 'To store the length'], answer: 1, why: 'Without it, we would need an extra "if the answer is empty" branch for the first node.' },
          { q: 'When one list runs out, what do we do with the other?', options: ['Copy its nodes one by one', 'Attach the whole rest with one pointer change', 'Sort it first', 'Throw it away'], answer: 1, why: 'The leftover part is already sorted and bigger than everything placed so far.' },
          { q: 'Time and extra space? (lengths m and n)', options: ['O(m + n), O(1)', 'O(m × n), O(1)', 'O(m + n), O(m + n)', 'O(log(m + n)), O(1)'], answer: 0, why: 'Each node is attached once, and we only reuse the existing nodes.' },
        ],
      },
    ],
  });

  /* ===================== 3. Reorder List ===================== */
  const REORDER_CODE = `
void reorderList(ListNode* head) {
    // 1. find the middle with slow / fast pointers
    ListNode *slow = head, *fast = head;
    while (fast->next && fast->next->next) {
        slow = slow->next;
        fast = fast->next->next;
    }
    // 2. reverse the second half
    ListNode *prev = nullptr, *cur = slow->next;
    slow->next = nullptr;                 // cut the list in two
    while (cur) {
        ListNode* nxt = cur->next;
        cur->next = prev;
        prev = cur;
        cur = nxt;
    }
    // 3. weave the two halves together
    ListNode *first = head, *second = prev;
    while (second) {
        ListNode *n1 = first->next, *n2 = second->next;
        first->next = second;
        second->next = n1;
        first = n1;
        second = n2;
    }
}`;
  function reorderExpected(vals) {
    const out = []; let i = 0, j = vals.length - 1;
    while (i <= j) { out.push(vals[i++]); if (i <= j) out.push(vals[j--]); }
    return out;
  }
  function reorderFrames(vals) {
    const N = mk(vals), n = vals.length, F = [];
    let slow = 0, fast = 0;
    F.push({ rows: [{ name: 'list', nodes: N, ptrs: { slow, fast } }], vars: { slow: vals[slow], fast: vals[fast] }, line: 3, msg: 'Goal: first, last, second, second-to-last… Step 1 is finding the <b>middle</b>. slow and fast start at the head.' });
    while (fast + 2 < n) {
      slow += 1; fast += 2;
      F.push({ rows: [{ name: 'list', nodes: N, ptrs: { slow, fast }, marks: { [slow]: 'active' } }], vars: { slow: vals[slow], fast: vals[fast] }, line: [5, 6], msg: `slow moves 1, fast moves 2. slow is at <b>${vals[slow]}</b>, fast at ${vals[fast]}.` });
    }
    const firstHalf = N.slice(0, slow + 1);
    const toRev = N.slice(slow + 1), revd = [];
    F.push({ rows: [{ name: 'list', nodes: N, ptrs: { slow, fast }, marks: Object.assign(all(slow + 1, 'cmp'), { [slow]: 'active' }) }], vars: { middle: vals[slow] }, line: 4, msg: `fast cannot jump 2 more, so slow (${vals[slow]}) is the <b>end of the first half</b>.` });
    F.push({ rows: [{ name: 'first half', nodes: firstHalf, marks: all(firstHalf.length, 'cmp') }, { name: 'to reverse', nodes: toRev.slice(), ptrs: toRev.length ? { cur: 0 } : {} }, { name: 'reversed', nodes: [], ptrs: { prev: 0 } }], vars: {}, line: [9, 10], msg: toRev.length ? 'Step 2: cut after slow. Now reverse the second half (prev starts as NULL).' : 'The second half is empty, so there is nothing to reorder.' });
    while (toRev.length) {
      const x = toRev.shift();
      revd.unshift(x);
      F.push({ rows: [{ name: 'first half', nodes: firstHalf, marks: all(firstHalf.length, 'cmp') }, { name: 'to reverse', nodes: toRev.slice(), ptrs: { cur: 0 } }, { name: 'reversed', nodes: revd.slice(), ptrs: { prev: 0 }, marks: { 0: 'active' } }], vars: { moved: x.v }, line: [12, 13, 14, 15], msg: `Flip ${x.v}'s arrow so it points to the reversed part. prev = ${x.v}.` });
    }
    let fi = 0, si = 0;
    const res = [];
    const rows3 = (mres, extra) => [{ name: 'first', nodes: firstHalf.slice(fi), ptrs: { first: 0 }, marks: all(firstHalf.length - fi, 'cmp') }, { name: 'second', nodes: revd.slice(si), ptrs: { second: 0 } }, Object.assign({ name: 'result', nodes: res.slice(), marks: mres || {} }, extra || {})];
    if (revd.length) F.push({ rows: rows3(), vars: { first: firstHalf[0].v, second: revd[0].v }, line: 18, msg: 'Step 3: weave. Take one from <b>first</b>, then one from <b>second</b>, again and again.' });
    while (si < revd.length) {
      const a = firstHalf[fi++], b = revd[si++];
      res.push(a, b);
      F.push({ rows: rows3({ [res.length - 2]: 'done', [res.length - 1]: 'swap' }), vars: { first: fi < firstHalf.length ? firstHalf[fi].v : 'NULL', second: si < revd.length ? revd[si].v : 'NULL' }, line: [20, 21, 22, 23, 24], msg: `${a.v} → ${b.v} → (what came after ${a.v}). Move both pointers on.` });
    }
    if (fi < firstHalf.length) res.push(...firstHalf.slice(fi)), (fi = firstHalf.length);
    const out = res.map((x) => x.v);
    F.push({ rows: [{ name: 'result', nodes: res, ptrsUp: { head: 0 }, marks: all(res.length, 'done') }], vars: { result: out.join(',') }, line: 26, msg: `second is NULL, so we are done. The list is now <b>${arrow(out)}</b>.` });
    return F;
  }

  DSA.problem({
    slug: 'reorder-list', cat: 'linked-list', n: 3,
    title: 'Reorder List', diff: 'Medium', pattern: 'Find middle + reverse + weave', chapter: 'linked-lists',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>Rearrange a linked list <b>in place</b> into this order: first node, last node, second node, second-to-last node, and so on.</p>
<p>Example: <code>1 → 2 → 3 → 4 → 5</code> becomes <b><code>1 → 5 → 2 → 4 → 3</code></b>. Move nodes, don't just swap values.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1800,
            build() {
              const N = mk([1, 2, 3, 4, 5]);
              return [
                { nodes: N, msg: '1 → 2 → 3 → 4 → 5' },
                { nodes: [N[0], N[4], N[1], N[3], N[2]], marks: { 0: 'done', 1: 'swap', 2: 'done', 3: 'swap', 4: 'done' }, msg: 'Front, back, front, back…: <b>1 → 5 → 2 → 4 → 3</b>.' },
              ];
            },
            view: (b) => V.listView(b),
          });
        },
      },
      {
        title: 'The slow way: an array of nodes', tag: 'Idea',
        text: `<p>Put every node pointer into a vector. Then use two indexes, one at each end, to relink them in the new order.</p>
<p>It is O(n) time, but the vector takes <b>O(n) extra space</b>. We can do it with <b>O(1)</b> extra space.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1200,
            build: () => [
              { arr: [1, 2, 3, 4, 5], ptrs: { i: 0, j: 4 }, msg: 'A vector holding a pointer to each node.' },
              { arr: [1, 2, 3, 4, 5], ptrs: { i: 0, j: 4 }, marks: { 0: 'done', 4: 'swap' }, msg: 'Link 1 → 5.' },
              { arr: [1, 2, 3, 4, 5], ptrs: { i: 1, j: 3 }, marks: { 0: 'done', 4: 'swap', 1: 'done', 3: 'swap' }, msg: 'Then 5 → 2 → 4.' },
              { arr: [1, 2, 3, 4, 5], ptrs: { i: 2 }, marks: { 0: 'done', 4: 'swap', 1: 'done', 3: 'swap', 2: 'done' }, msg: 'Then 4 → 3. Works, but the vector costs O(n) memory.' },
            ],
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'The key idea: split, flip, shuffle', tag: 'Analogy',
        text: `<p>Think of a deck of cards. <b>Cut it in half</b>, <b>flip the second half over</b> so its last card is on top, then <b>shuffle the two halves together</b> one card at a time.</p>
<p>Each part is a pattern you already know: slow/fast pointers (middle), reverse a list, and merge by alternating. All are O(n) time, <b>O(1)</b> space.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1700,
            build() {
              const N = mk([1, 2, 3, 4, 5]);
              return [
                { rows: [{ name: 'list', nodes: N, ptrs: { slow: 2, fast: 4 } }], msg: 'Middle: slow ends on 3.' },
                { rows: [{ name: 'first', nodes: N.slice(0, 3), marks: all(3, 'cmp') }, { name: 'second', nodes: [N[4], N[3]] }], msg: 'Cut after 3, reverse the second half: 5 → 4.' },
                { rows: [{ name: 'result', nodes: [N[0], N[4], N[1], N[3], N[2]], marks: all(5, 'done') }], msg: 'Weave: 1, 5, 2, 4, 3.' },
              ];
            },
            view: (b) => multiList(b),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>Three phases:</p>
<ol><li>slow/fast pointers find the end of the first half.</li><li>Cut there and reverse the second half.</li><li>Weave: first, second, first, second…</li></ol>
<p>Try both odd and even lengths.</p>`,
        visual(stage) {
          V.player(stage, {
            code: REORDER_CODE, codeTitle: 'reorder_list.cpp',
            vizClass: 'tall',
            inputs: [{ name: 'list', label: 'list', value: '1, 2, 3, 4, 5, 6' }],
            parse: (v) => ({ vals: parseList(v.list, 1, 7) }),
            build: (d) => reorderFrames(d.vals),
            view: (b) => multiList(b),
            legend: [['active', 'slow / just moved'], ['cmp', 'first half'], ['swap', 'from the second half'], ['done', 'placed']],
            random: () => ({ list: V.randInts(3 + Math.floor(Math.random() * 4), 1, 30).join(', ') }),
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'Reorder 10 → 20 → 30 → 40. What is the result?', options: ['10 → 40 → 20 → 30', '40 → 30 → 20 → 10', '10 → 30 → 20 → 40', '10 → 20 → 40 → 30'], answer: 0, why: 'First (10), last (40), second (20), second-to-last (30).' },
          { q: 'Why reverse the second half?', options: ['So we can walk from the back, which a singly linked list cannot do', 'To sort it', 'To find the middle', 'To free memory'], answer: 0, why: 'Reversing it makes the last node easy to reach from the front of that half.' },
          { q: 'Time and extra space?', options: ['O(n), O(n)', 'O(n), O(1)', 'O(n²), O(1)', 'O(n log n), O(1)'], answer: 1, why: 'Each phase is one pass, and we only use a few pointers.' },
        ],
      },
    ],
  });

  /* ===================== 4. Remove Nth Node From End of List ===================== */
  const RMV_CODE = `
ListNode* removeNthFromEnd(ListNode* head, int n) {
    ListNode dummy(0, head);              // fake node before head
    ListNode *fast = &dummy, *slow = &dummy;
    for (int i = 0; i < n; i++)
        fast = fast->next;                // fast gets an n-step head start
    while (fast->next != nullptr) {       // move both until fast is last
        fast = fast->next;
        slow = slow->next;
    }
    ListNode* doomed = slow->next;        // the node to remove
    slow->next = doomed->next;            // skip over it
    delete doomed;
    return dummy.next;
}`;
  function rmvFrames(vals, k) {
    const N = [{ id: 'pl' + uid++, v: 'D' }].concat(mk(vals)), L = N.length, F = [];
    const base = { 0: 'dim' };
    let fast = 0, slow = 0;
    F.push({ nodes: N, ptrs: { slow, fast }, marks: base, vars: { n: k }, line: [2, 3], msg: `Remove the <b>${k}${k === 1 ? 'st' : k === 2 ? 'nd' : k === 3 ? 'rd' : 'th'} node from the end</b>. A dummy node (D) sits before head so even the head can be removed easily.` });
    for (let i = 0; i < k; i++) {
      fast++;
      F.push({ nodes: N, ptrs: { slow, fast }, marks: Object.assign({}, base, { [fast]: 'active' }), vars: { n: k, i, gap: fast - slow }, line: [4, 5], msg: `Head start: fast moves to <b>${N[fast].v}</b>. Gap = ${fast - slow}.` });
    }
    while (fast < L - 1) {
      fast++; slow++;
      F.push({ nodes: N, ptrs: { slow, fast }, marks: Object.assign({}, base, { [fast]: 'active', [slow]: 'cmp' }), vars: { n: k, gap: fast - slow }, line: [6, 7, 8], msg: `Move both. The gap stays ${k}. fast at ${N[fast].v}, slow at ${N[slow].v}.` });
    }
    F.push({ nodes: N, ptrs: { slow, fast }, marks: Object.assign({}, base, { [slow]: 'cmp', [slow + 1]: 'no' }), vars: { n: k, doomed: N[slow + 1].v }, line: [6, 10], msg: `fast is the last node. Since slow is ${k} behind it, <b>slow->next (${N[slow + 1].v})</b> is exactly ${k} from the end.` });
    F.push({ nodes: N, skip: slow + 1, ptrs: { slow }, marks: Object.assign({}, base, { [slow]: 'cmp' }), vars: { n: k }, line: 11, msg: `slow->next = doomed->next: ${N[slow].v} now skips over ${N[slow + 1].v}.` });
    const rest = N.filter((_, i) => i !== slow + 1).slice(1);
    F.push({ nodes: rest, ptrsUp: rest.length ? { head: 0 } : {}, marks: all(rest.length, 'done'), vars: { result: rest.map((x) => x.v).join(',') || 'empty' }, line: [12, 13], msg: `Delete it and return dummy.next: <b>${arrow(rest.map((x) => x.v))}</b>.` });
    return F;
  }

  DSA.problem({
    slug: 'remove-nth-from-end', cat: 'linked-list', n: 4,
    title: 'Remove Nth Node From End of List', diff: 'Medium', pattern: 'Two pointers with a fixed gap', chapter: 'linked-lists',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>Remove the <b>n-th node counting from the end</b> of a linked list and return the head. (n = 1 means the last node.)</p>
<p>Example: <code>3 → 6 → 9 → 12</code>, n = 2 → remove 9 → <b><code>3 → 6 → 12</code></b>.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1600,
            build() {
              const N = mk([3, 6, 9, 12]);
              return [
                { nodes: N, msg: 'n = 2: count from the back: 12 is 1st, <b>9 is 2nd</b>.' },
                { nodes: N, marks: { 2: 'no' }, msg: 'That node goes.' },
                { nodes: N, skip: 2, msg: '6 now points straight to 12.' },
                { nodes: [N[0], N[1], N[3]], marks: all(3, 'done'), msg: 'Result: <b>3 → 6 → 12</b>.' },
              ];
            },
            view: (b) => V.listView(b),
          });
        },
      },
      {
        title: 'The slow way: count first', tag: 'Idea',
        text: `<p>Walk once to count the length L. The node to remove is at position L − n from the front, so walk again to the node before it.</p>
<p>This is O(L) and fine! But it takes <b>two passes</b>. Interviewers often ask: can you do it in <b>one pass</b>?</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 800,
            build() {
              const N = mk([3, 6, 9, 12]), F = [];
              for (let i = 0; i < 4; i++) F.push({ nodes: N, ptrs: { cur: i }, marks: { [i]: 'active' }, vars: { length: i + 1 }, msg: `Pass 1: count… ${i + 1}` });
              F.push({ nodes: N, ptrs: { cur: 1 }, marks: { 1: 'cmp', 2: 'no' }, vars: { length: 4, 'remove index': 2 }, msg: 'Pass 2: walk to index 4 − 2 − 1 = 1 and unlink the node after it.' });
              return F;
            },
            view: (b) => V.listView(b),
          });
        },
      },
      {
        title: 'The key idea: a ruler of length n', tag: 'Analogy',
        text: `<p>Hold a stick of length n and slide it along the list. When the <b>front end</b> of the stick hits the last node, the <b>back end</b> sits right before the node to remove.</p>
<p>In code, the stick is two pointers: <b>fast</b> starts n steps ahead of <b>slow</b>, then both move together. One pass, <b>O(1)</b> space.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1400,
            build() {
              const N = [{ id: 'pl' + uid++, v: 'D' }].concat(mk([3, 6, 9, 12]));
              return [
                { nodes: N, ptrs: { slow: 0, fast: 2 }, marks: { 0: 'dim' }, msg: 'n = 2: fast starts 2 steps ahead of slow.' },
                { nodes: N, ptrs: { slow: 1, fast: 3 }, marks: { 0: 'dim' }, msg: 'Move both together…' },
                { nodes: N, ptrs: { slow: 2, fast: 4 }, marks: { 0: 'dim', 3: 'no' }, msg: 'fast is last. slow is right before 9, the node to remove.' },
              ];
            },
            view: (b) => V.listView(b),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<ol><li>Start both pointers at the dummy node.</li><li>Move fast n steps.</li><li>Move both until fast is on the last node.</li><li>Now unlink <code>slow->next</code>.</li></ol>
<p>Try n equal to the list length: the dummy node makes removing the head work with no extra code.</p>`,
        visual(stage) {
          V.player(stage, {
            code: RMV_CODE, codeTitle: 'remove_nth_from_end.cpp',
            inputs: [{ name: 'list', label: 'list', value: '5, 10, 15, 20, 25' }, { name: 'n', label: 'n', value: '2', small: true }],
            parse(v) { const vals = parseList(v.list, 1, 6); return { vals, k: V.parseInt1(v.n, 'n', 1, vals.length) }; },
            build: (d) => rmvFrames(d.vals, d.k),
            view: (b) => V.listView(b),
            legend: [['active', 'fast'], ['cmp', 'slow'], ['no', 'node to remove'], ['done', 'result']],
            random() { const len = 3 + Math.floor(Math.random() * 4); return { list: V.randInts(len, 1, 40).join(', '), n: String(1 + Math.floor(Math.random() * len)) }; },
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'Why start from a dummy node instead of head?', options: ['It is faster', 'If the head itself must be removed, slow still has a node before it', 'To count the length', 'It is not needed'], answer: 1, why: 'Removing the head needs a "node before the head". The dummy plays that role.' },
          { q: 'When fast reaches the last node, where is slow?', options: ['On the node to remove', 'Right before the node to remove', 'At the head', 'At the end'], answer: 1, why: 'They are n apart, so slow is n + 1 from the end: just before the target.' },
          { q: 'Time and extra space?', options: ['O(L), O(1) in one pass', 'O(L²), O(1)', 'O(L), O(L)', 'O(n), O(n)'], answer: 0, why: 'Each pointer walks the list at most once, and we only use two pointers.' },
        ],
      },
    ],
  });

  /* ===================== 5. Copy List with Random Pointer ===================== */
  const COPY_CODE = `
// struct Node { int val; Node *next, *random; };
Node* copyRandomList(Node* head) {
    unordered_map<Node*, Node*> copyOf;     // old node -> its clone
    copyOf[nullptr] = nullptr;
    for (Node* p = head; p; p = p->next)
        copyOf[p] = new Node(p->val);       // pass 1: clone the values
    for (Node* p = head; p; p = p->next) {  // pass 2: wire the arrows
        copyOf[p]->next = copyOf[p->next];
        copyOf[p]->random = copyOf[p->random];
    }
    return copyOf[head];
}`;
  // custom view: original list on top, the copy below. Random arrows are purple curves.
  // frame: vals, rnd (index or -1), made (count of clones), cnext / crnd (bool arrays), marks {i}, cmarks {i}
  function randView(box) {
    const id = 'rv' + uid++;
    const svg = s('svg', { class: 'sv', viewBox: '0 0 600 300' });
    svg.style.maxWidth = '660px';
    box.appendChild(svg);
    const BW = 50, BH = 36, GAP = 92, X0 = 70, Y1 = 78, Y2 = 210;
    const col = (m) => (m ? { stroke: `var(--c-${m})`, fill: `var(--c-${m}-soft)` } : { stroke: 'var(--line)', fill: 'var(--surface)' });
    return {
      update(f) {
        const n = f.vals.length;
        const W = X0 + n * GAP + 40;
        svg.setAttribute('viewBox', `0 0 ${W} 300`);
        svg.innerHTML = '';
        svg.appendChild(s('defs', null,
          s('marker', { id: id + 'a', viewBox: '0 0 10 10', refX: '9', refY: '5', markerWidth: '7', markerHeight: '7', orient: 'auto' }, s('path', { d: 'M0,0 L10,5 L0,10 z', style: { fill: 'var(--muted)' } })),
          s('marker', { id: id + 'p', viewBox: '0 0 10 10', refX: '9', refY: '5', markerWidth: '7', markerHeight: '7', orient: 'auto' }, s('path', { d: 'M0,0 L10,5 L0,10 z', style: { fill: 'var(--c-purple)' } }))));
        const x = (i) => X0 + i * GAP;
        const label = (t, y) => svg.appendChild(s('text', { x: 8, y: y + BH / 2 + 4, text: t, style: { fontSize: '13px', fontWeight: '700', fill: 'var(--muted)' } }));
        label('old', Y1); label('copy', Y2);
        const line = (x1, y1, x2, y2, purple, dash) => svg.appendChild(s('path', { d: `M${x1},${y1} L${x2},${y2}`, style: { fill: 'none', stroke: purple ? 'var(--c-purple)' : 'var(--muted)', strokeWidth: '2', strokeDasharray: dash ? '4 4' : '' }, 'marker-end': dash ? null : `url(#${id + (purple ? 'p' : 'a')})` }));
        const curve = (i, j, y, up) => {
          const dir = up ? -1 : 1;
          const x1 = x(i) + BW / 2, x2 = x(j) + BW / 2 + (i === j ? 10 : 0);
          const yy = up ? y : y + BH;
          const bend = yy + dir * (28 + Math.abs(i - j) * 10);
          svg.appendChild(s('path', { d: `M${x1 - (i === j ? 8 : 0)},${yy} C${x1 - (i === j ? 30 : 0)},${bend} ${x2 + (i === j ? 20 : 0)},${bend} ${x2},${yy + dir * 2}`, style: { fill: 'none', stroke: 'var(--c-purple)', strokeWidth: '2' }, 'marker-end': `url(#${id}p)` }));
        };
        const nullTxt = (xx, y) => svg.appendChild(s('text', { x: xx, y: y + BH / 2 + 4, text: 'NULL', style: { fontSize: '12px', fill: 'var(--muted)', fontFamily: 'var(--mono)' } }));
        // original
        for (let i = 0; i < n; i++) {
          if (i + 1 < n) line(x(i) + BW, Y1 + BH / 2, x(i + 1) - 2, Y1 + BH / 2);
          else { line(x(i) + BW, Y1 + BH / 2, x(i) + BW + 26, Y1 + BH / 2); nullTxt(x(i) + BW + 30, Y1); }
          if (f.rnd[i] >= 0) curve(i, f.rnd[i], Y1, true);
        }
        // copy
        for (let i = 0; i < (f.made || 0); i++) {
          if (f.cnext && f.cnext[i]) {
            if (i + 1 < n) line(x(i) + BW, Y2 + BH / 2, x(i + 1) - 2, Y2 + BH / 2);
            else { line(x(i) + BW, Y2 + BH / 2, x(i) + BW + 26, Y2 + BH / 2); nullTxt(x(i) + BW + 30, Y2); }
          }
          if (f.crnd && f.crnd[i] && f.rnd[i] >= 0) curve(i, f.rnd[i], Y2, false);
          if (f.showMap !== false) line(x(i) + BW / 2, Y1 + BH + 4, x(i) + BW / 2, Y2 - 4, false, true);
        }
        const box2 = (i, y, v, m, tag) => {
          const c = col(m);
          svg.appendChild(s('rect', { x: x(i), y, width: BW, height: BH, rx: 8, style: { fill: c.fill, stroke: c.stroke, strokeWidth: '2' } }));
          svg.appendChild(s('text', { x: x(i) + BW / 2, y: y + BH / 2 + 5, text: v + (tag || ''), style: { fontFamily: 'var(--mono)', fontWeight: '700', fontSize: '15px', fill: 'var(--ink)', textAnchor: 'middle' } }));
        };
        for (let i = 0; i < n; i++) box2(i, Y1, f.vals[i], f.marks && f.marks[i]);
        for (let i = 0; i < (f.made || 0); i++) box2(i, Y2, f.vals[i], f.cmarks && f.cmarks[i], "'");
      },
    };
  }
  function copyFrames(vals, rnd) {
    const n = vals.length, F = [], cnext = vals.map(() => false), crnd = vals.map(() => false);
    const nm = (i) => (i < 0 ? 'NULL' : vals[i] + '(#' + i + ')');
    let made = 0;
    const snap = (o) => Object.assign({ vals, rnd, made, cnext: cnext.slice(), crnd: crnd.slice() }, o);
    F.push(snap({ vars: { 'copyOf size': 0 }, line: [3, 4], msg: 'Each node has a <b>next</b> arrow (grey) and a <b>random</b> arrow (purple) that can point anywhere, or to NULL. We build a map from each old node to its copy.' }));
    for (let i = 0; i < n; i++) {
      made++;
      F.push(snap({ marks: { [i]: 'active' }, cmarks: { [i]: 'active' }, vars: { p: nm(i), 'copyOf size': made }, line: [5, 6], msg: `Pass 1: make a copy of ${vals[i]} and remember copyOf[${vals[i]}] = ${vals[i]}' (dashed line). No arrows yet.` }));
    }
    for (let i = 0; i < n; i++) {
      cnext[i] = true;
      F.push(snap({ marks: { [i]: 'active' }, cmarks: { [i]: 'active', [i + 1]: i + 1 < n ? 'cmp' : undefined }, vars: { p: nm(i), 'p->next': nm(i + 1 < n ? i + 1 : -1) }, line: [7, 8], msg: `Pass 2: ${vals[i]}' -> next = copyOf[${i + 1 < n ? vals[i + 1] : 'NULL'}] = ${i + 1 < n ? vals[i + 1] + "'" : 'NULL'}.` }));
      crnd[i] = true;
      const r = rnd[i];
      F.push(snap({ marks: Object.assign({ [i]: 'active' }, r >= 0 ? { [r]: 'purple' } : {}), cmarks: Object.assign({ [i]: 'active' }, r >= 0 ? { [r]: 'purple' } : {}), vars: { p: nm(i), 'p->random': nm(r) }, line: 9, msg: r >= 0 ? `${vals[i]}'s random points to ${nm(r)}. Look up its copy in the map, so ${vals[i]}' -> random = ${vals[r]}' (the copy, never the old node).` : `${vals[i]}'s random is NULL, and copyOf[NULL] is NULL.` }));
    }
    F.push(snap({ cmarks: all(n, 'done'), vars: { 'copied nodes': n }, line: 11, showMap: false, msg: `Return copyOf[head] = <b>${vals[0]}'</b>. The copy has the same values and the same arrow shapes, but uses only <b>new</b> nodes.` }));
    return F;
  }
  function parseRandoms(str, n) {
    const parts = String(str).split(/[\s,]+/).filter(Boolean);
    if (parts.length !== n) throw new Error(`Please give exactly ${n} random targets (one per node). Use - for NULL.`);
    return parts.map((p) => {
      if (p === '-' || p.toLowerCase() === 'null') return -1;
      if (!/^\d+$/.test(p) || +p >= n) throw new Error(`"${p}" should be a node index from 0 to ${n - 1}, or - for NULL.`);
      return +p;
    });
  }

  DSA.problem({
    slug: 'copy-random-list', cat: 'linked-list', n: 5,
    title: 'Copy List with Random Pointer', diff: 'Medium', pattern: 'Hash map: old node → new node', chapter: 'linked-lists',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>Each node has a value, a <b>next</b> pointer, and a <b>random</b> pointer that may point to any node in the list or to NULL.</p>
<p>Make a <b>deep copy</b>: brand-new nodes with the same values, where every next and random arrow points to the matching <b>new</b> node. No arrow may point back into the old list.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1800,
            build: () => [
              { vals: [7, 3, 9], rnd: [2, 0, -1], made: 0, msg: 'Old list: 7 → 3 → 9. Random: 7 → 9, 3 → 7, 9 → NULL.' },
              { vals: [7, 3, 9], rnd: [2, 0, -1], made: 3, cnext: [true, true, true], crnd: [true, true, true], cmarks: all(3, 'done'), showMap: false, msg: 'The copy has the same shape, made of new nodes only.' },
            ],
            view: (b) => randView(b),
          });
        },
      },
      {
        title: 'The slow way: search for each random target', tag: 'Idea',
        text: `<p>Copy the next chain first. Then, for each old node, find <b>how far</b> its random target is from the head by walking the old list, and walk the same distance in the new list.</p>
<p>Each random pointer costs a walk of up to n steps, so <b>O(n²)</b>.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1300,
            build: () => [
              { vals: [7, 3, 9, 4], rnd: [3, 0, -1, 1], made: 4, cnext: [true, true, true, true], crnd: [false, false, false, false], marks: { 0: 'active' }, msg: 'For 7: its random target is 4. Walk the old list to find that 4 is at position 3…' },
              { vals: [7, 3, 9, 4], rnd: [3, 0, -1, 1], made: 4, cnext: [true, true, true, true], crnd: [true, false, false, false], marks: { 0: 'active' }, cmarks: { 3: 'cmp' }, msg: '…then walk 3 steps in the copy. Repeat for every node: O(n²).' },
            ],
            view: (b) => randView(b),
          });
        },
      },
      {
        title: 'The key idea: a map from old to new', tag: 'Analogy',
        text: `<p>Think of a seating chart for a class photo retake: for every old student, write down <b>who their replacement is</b>. Then "sit next to X" becomes "sit next to X's replacement", one quick look-up.</p>
<p>A <b>hash map</b> <code>copyOf[old] = new</code> does that. Pass 1 makes all the copies; pass 2 sets each copy's arrows with O(1) look-ups. <b>O(n) time, O(n) space.</b></p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1600,
            build: () => [
              { vals: [7, 3, 9], rnd: [2, 0, -1], made: 3, msg: 'Pass 1: three copies, linked to the originals by the map (dashed).' },
              { vals: [7, 3, 9], rnd: [2, 0, -1], made: 3, cnext: [true, false, false], crnd: [true, false, false], marks: { 0: 'active', 2: 'purple' }, cmarks: { 0: 'active', 2: 'purple' }, msg: "7's random is 9, so 7' gets copyOf[9] = 9'." },
              { vals: [7, 3, 9], rnd: [2, 0, -1], made: 3, cnext: [true, true, true], crnd: [true, true, true], cmarks: all(3, 'done'), msg: 'Same for every node. Done in two passes.' },
            ],
            view: (b) => randView(b),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>Pass 1 makes a copy of every node and stores it in the map. Pass 2 sets <code>next</code> and <code>random</code> of each copy by looking up the copies of the old targets.</p>
<p><b>random</b> lists, for each node, the index its random pointer goes to (or <b>-</b> for NULL).</p>`,
        visual(stage) {
          V.player(stage, {
            code: COPY_CODE, codeTitle: 'copy_random_list.cpp',
            vizClass: 'tall',
            inputs: [{ name: 'list', label: 'values', value: '7, 13, 11, 10' }, { name: 'rnd', label: 'random', value: '-, 0, 3, 2' }],
            parse(v) { const vals = parseList(v.list, 1, 5); return { vals, rnd: parseRandoms(v.rnd, vals.length) }; },
            build: (d) => copyFrames(d.vals, d.rnd),
            view: (b) => randView(b),
            legend: [['active', 'node being handled'], ['purple', 'random target'], ['done', 'finished copy']],
            random() {
              const n = 3 + Math.floor(Math.random() * 3);
              return { list: V.randInts(n, 1, 30).join(', '), rnd: Array.from({ length: n }, () => (Math.random() < 0.25 ? '-' : String(Math.floor(Math.random() * n)))).join(', ') };
            },
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'Why do we make all the copies before setting any random pointer?', options: ['To save memory', 'A random pointer may point to a node we have not reached yet, so its copy must already exist', 'Maps need it', 'No reason'], answer: 1, why: 'random can point forward. Making all copies first guarantees copyOf[target] is ready.' },
          { q: 'What would be wrong with copy->random = old->random?', options: ['Nothing', 'The copy would point into the OLD list', 'It would crash', 'It makes a cycle'], answer: 1, why: 'A deep copy must not share nodes with the original.' },
          { q: 'Time and extra space of the map solution?', options: ['O(n), O(1)', 'O(n), O(n)', 'O(n²), O(1)', 'O(n log n), O(n)'], answer: 1, why: 'Two passes with O(1) look-ups, and the map holds n entries.' },
        ],
      },
    ],
  });

  /* ===================== 6. Add Two Numbers ===================== */
  const ADD_CODE = `
ListNode* addTwoNumbers(ListNode* a, ListNode* b) {
    ListNode dummy(0);
    ListNode* tail = &dummy;
    int carry = 0;
    while (a || b || carry) {
        int sum = carry;
        if (a) { sum += a->val; a = a->next; }
        if (b) { sum += b->val; b = b->next; }
        carry = sum / 10;                     // the tens digit moves on
        tail->next = new ListNode(sum % 10);  // the ones digit stays
        tail = tail->next;
    }
    return dummy.next;
}`;
  function addFrames(a, b) {
    const A = mk(a), B = mk(b), F = [], out = [];
    let i = 0, j = 0, carry = 0;
    const doneM = (k) => all(k, 'dim');
    const rows = (ma, mb, mo) => [
      { name: 'a', nodes: A, ptrs: { a: i }, marks: Object.assign(doneM(i), ma || {}) },
      { name: 'b', nodes: B, ptrs: { b: j }, marks: Object.assign(doneM(j), mb || {}) },
      { name: 'result', nodes: out.slice(), ptrs: out.length ? { tail: out.length - 1 } : {}, marks: mo || {} },
    ];
    const num = (d) => d.slice().reverse().join('');
    F.push({ rows: rows(), vars: { carry }, line: [2, 3, 4], msg: `The digits are stored <b>backwards</b> (ones digit first). So a = ${num(a)}, b = ${num(b)}. Add them like on paper, from the ones digit.` });
    while (i < A.length || j < B.length || carry) {
      let sum = carry;
      const parts = [String(carry)];
      const ma = {}, mb = {};
      if (i < A.length) { sum += A[i].v; parts.push(A[i].v); ma[i] = 'active'; }
      if (j < B.length) { sum += B[j].v; parts.push(B[j].v); mb[j] = 'active'; }
      F.push({ rows: rows(ma, mb), vars: { carry, sum }, line: [6, 7, 8], msg: `sum = ${parts.join(' + ')} = <b>${sum}</b>${parts.length === 1 ? ' (only the carry is left)' : ''}.` });
      if (i < A.length) i++;
      if (j < B.length) j++;
      carry = Math.floor(sum / 10);
      out.push({ id: 'pl' + uid++, v: sum % 10 });
      F.push({ rows: rows({}, {}, { [out.length - 1]: 'active' }), vars: { carry, sum }, line: [9, 10, 11], msg: `Write the ones digit <b>${sum % 10}</b> into a new node. Carry <b>${carry}</b> to the next column.` });
    }
    const res = out.map((x) => x.v);
    F.push({ rows: [{ name: 'a', nodes: A, marks: doneM(A.length) }, { name: 'b', nodes: B, marks: doneM(B.length) }, { name: 'result', nodes: out, ptrsUp: { head: 0 }, marks: all(out.length, 'done') }], vars: { result: res.join(',') }, line: 13, msg: `Nothing left and no carry. Result list <b>${arrow(res)}</b>, which means ${num(a)} + ${num(b)} = <b>${num(res)}</b>.` });
    return F;
  }
  const parseDigits = (str) => {
    const d = V.parseNums(str, { min: 1, max: 6, lo: 0, hi: 9 });
    if (d.length > 1 && d[d.length - 1] === 0) throw new Error('The last digit (the biggest place) should not be 0, unless the number is just 0.');
    return d;
  };

  DSA.problem({
    slug: 'add-two-numbers', cat: 'linked-list', n: 6,
    title: 'Add Two Numbers', diff: 'Medium', pattern: 'Walk both lists with a carry', chapter: 'linked-lists',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>Two whole numbers are stored as linked lists of digits, <b>ones digit first</b>. Return their sum as a list in the same backwards format.</p>
<p>Example: <code>2 → 4 → 3</code> is 342 and <code>5 → 6 → 4</code> is 465. 342 + 465 = 807, so the answer is <b><code>7 → 0 → 8</code></b>.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1800,
            build() {
              const A = mk([2, 4, 3]), B = mk([5, 6, 4]), R = mk([7, 0, 8]);
              return [
                { rows: [{ name: 'a = 342', nodes: A }, { name: 'b = 465', nodes: B }, { name: 'result', nodes: [] }], msg: 'Read each list backwards to get the number.' },
                { rows: [{ name: 'a = 342', nodes: A }, { name: 'b = 465', nodes: B }, { name: '= 807', nodes: R, marks: all(3, 'done') }], msg: '342 + 465 = 807, stored as <b>7 → 0 → 8</b>.' },
              ];
            },
            view: (b) => multiList(b),
          });
        },
      },
      {
        title: 'The slow way: convert to integers', tag: 'Idea',
        text: `<p>Turn each list into an int, add, and turn the sum back into a list.</p>
<p>It looks easy, but the lists can have <b>100 digits</b>. No <code>int</code> or <code>long long</code> can hold that, so it <b>overflows</b> and gives wrong answers.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1700,
            build: () => [
              { arr: [9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9], vars: { digits: 12 }, msg: 'A list with many digits…' },
              { arr: [9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9], marks: all(12, 'no'), vars: { 'fits in int?': 'no' }, msg: 'An int stops near 2 billion (10 digits). Long numbers overflow.' },
            ],
            view: (b) => V.arrayView(b, { cellW: 34, gap: 4 }),
          });
        },
      },
      {
        title: 'The key idea: grade-school addition', tag: 'Analogy',
        text: `<p>This is exactly how you add on paper: start at the ones column, add the two digits plus the <b>carry</b>, write the last digit, carry the tens digit.</p>
<p>The backwards order is a gift: the ones digits come <b>first</b>, so we just walk both lists together. <b>O(max(m, n))</b> time.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1500,
            build() {
              const A = mk([8, 5]), B = mk([7, 1]), r1 = { id: 'pl' + uid++, v: 5 }, r2 = { id: 'pl' + uid++, v: 7 };
              return [
                { rows: [{ name: 'a = 58', nodes: A, marks: { 0: 'active' } }, { name: 'b = 17', nodes: B, marks: { 0: 'active' } }, { name: 'result', nodes: [] }], vars: { carry: 0 }, msg: 'Ones: 8 + 7 = 15.' },
                { rows: [{ name: 'a = 58', nodes: A, marks: { 1: 'active' } }, { name: 'b = 17', nodes: B, marks: { 1: 'active' } }, { name: 'result', nodes: [r1] }], vars: { carry: 1 }, msg: 'Write 5, carry 1. Tens: 5 + 1 + 1 = 7.' },
                { rows: [{ name: 'a = 58', nodes: A }, { name: 'b = 17', nodes: B }, { name: '= 75', nodes: [r1, r2], marks: all(2, 'done') }], vars: { carry: 0 }, msg: '58 + 17 = 75 → <b>5 → 7</b>.' },
              ];
            },
            view: (b) => multiList(b),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>Keep going while <b>either list has digits or the carry is not 0</b>. Each round:</p>
<ol><li><code>sum = carry + digits</code> (a missing list counts as 0).</li><li>New node with <code>sum % 10</code>.</li><li><code>carry = sum / 10</code>.</li></ol>
<p>Try 9, 9, 9 plus 1 to see the final carry make an extra node.</p>`,
        visual(stage) {
          V.player(stage, {
            code: ADD_CODE, codeTitle: 'add_two_numbers.cpp',
            vizClass: 'tall',
            inputs: [{ name: 'a', label: 'a (digits)', value: '7, 4, 9' }, { name: 'b', label: 'b (digits)', value: '6, 8' }],
            hint: 'Digits 0–9, ones digit first.',
            parse: (v) => ({ a: parseDigits(v.a), b: parseDigits(v.b) }),
            build: (d) => addFrames(d.a, d.b),
            view: (b) => multiList(b),
            legend: [['active', 'digits being added / new digit'], ['dim', 'already used'], ['done', 'result']],
            random() {
              const g = () => { const d = V.randInts(1 + Math.floor(Math.random() * 4), 0, 9); if (d.length > 1 && d[d.length - 1] === 0) d[d.length - 1] = 1 + Math.floor(Math.random() * 9); return d.join(', '); };
              return { a: g(), b: g() };
            },
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'a = 5 → 5 and b = 5 (that is 55 + 5). What is the result list?', options: ['0 → 6', '6 → 0', '0 → 0 → 1', '1 → 6'], answer: 0, why: '55 + 5 = 60, and backwards that is 0 → 6.' },
          { q: 'Why does the loop also check carry != 0?', options: ['To handle negative numbers', 'A final carry needs one extra node, e.g. 9 + 1 = 10', 'For speed', 'It is not needed'], answer: 1, why: 'When both lists end with a carry left over, it becomes a new last digit.' },
          { q: 'Time and extra space (not counting the answer)?', options: ['O(max(m, n)) time, O(1) extra', 'O(m × n), O(1)', 'O(1), O(1)', 'O(m + n), O(m + n) extra'], answer: 0, why: 'We take one step per digit of the longer number and only keep the carry and a few pointers.' },
        ],
      },
    ],
  });

  /* ===================== 7. Linked List Cycle ===================== */
  const CYC_CODE = `
bool hasCycle(ListNode* head) {
    ListNode *slow = head, *fast = head;
    while (fast != nullptr && fast->next != nullptr) {
        slow = slow->next;              // 1 step
        fast = fast->next->next;        // 2 steps
        if (slow == fast) return true;  // they met: there is a loop
    }
    return false;                       // fast fell off the end
}`;
  function cycFrames(vals, pos) {
    const N = mk(vals), n = vals.length, F = [];
    const next = vals.map((_, i) => (i + 1 < n ? i + 1 : pos));
    const nx = (i) => (i < 0 ? -1 : next[i]);
    const base = { nodes: N, next, noNull: pos >= 0 };
    const nm = (i) => (i < 0 ? 'NULL' : vals[i]);
    const ptr = (slow, fast) => { const p = { slow }; p.fast = fast < 0 ? n : fast; return p; };
    let slow = 0, fast = 0;
    F.push(Object.assign({ ptrs: { slow, fast } }, base, { vars: { slow: nm(0), fast: nm(0) }, line: 2, msg: pos >= 0 ? `The last node points back to ${vals[pos]} (index ${pos}), making a loop. But the code cannot see that yet. Both runners start at the head.` : 'Both runners start at the head.' }));
    let steps = 0;
    while (fast >= 0 && nx(fast) >= 0) {
      slow = nx(slow); fast = nx(nx(fast)); steps++;
      F.push(Object.assign({ ptrs: ptr(slow, fast) }, base, { marks: Object.assign({ [slow]: 'cmp' }, fast >= 0 ? { [fast]: 'active' } : {}), vars: { slow: nm(slow), fast: nm(fast), rounds: steps }, line: [3, 4, 5], msg: `slow moves 1 step to <b>${nm(slow)}</b>, fast moves 2 steps to <b>${nm(fast)}</b>.` }));
      if (slow === fast) {
        F.push(Object.assign({ ptrs: ptr(slow, fast) }, base, { marks: { [slow]: 'done' }, vars: { slow: nm(slow), fast: nm(fast), rounds: steps }, line: 6, msg: `slow and fast are on the <b>same node</b> (${nm(slow)}). The only way fast can catch slow is by going round a loop. Return <b>true</b>.` }));
        return F;
      }
    }
    F.push(Object.assign({ ptrs: ptr(slow, fast) }, base, { marks: all(n, 'dim'), vars: { slow: nm(slow), fast: nm(fast), rounds: steps }, line: 8, msg: `fast ${fast < 0 ? 'fell off the end (NULL)' : 'has no node after it'}. A list with a loop has no end, so there is no loop: return <b>false</b>.` }));
    return F;
  }

  DSA.problem({
    slug: 'linked-list-cycle', cat: 'linked-list', n: 7,
    title: 'Linked List Cycle', diff: 'Easy', pattern: 'Fast & slow pointers', chapter: 'linked-lists',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>Given the head of a linked list, answer: does it have a <b>loop</b>? That means following next pointers would bring you back to a node you already visited, forever.</p>
<p>Example: <code>1 → 2 → 3 → 4</code>, and 4 points back to 2 → <b>true</b>. A list that ends in NULL → <b>false</b>.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1800,
            build() {
              const N = mk([1, 2, 3, 4]);
              return [
                { nodes: N, next: [1, 2, 3, 1], noNull: true, marks: { 1: 'cmp', 3: 'cmp' }, msg: '4 points back to 2: a loop → <b>true</b>.' },
                { nodes: N, next: [1, 2, 3, -1], msg: 'This one ends in NULL → <b>false</b>.' },
              ];
            },
            view: (b) => V.listView(b),
          });
        },
      },
      {
        title: 'The slow way: remember every node', tag: 'Idea',
        text: `<p>Walk the list and put each node's <b>address</b> into a hash set. If you meet an address already in the set, there is a loop. If you reach NULL, there is not.</p>
<p>That is O(n) time but <b>O(n) extra space</b>. Can we use O(1)?</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 900,
            build() {
              const N = mk([1, 2, 3, 4]), F = [], seen = [], next = [1, 2, 3, 1];
              let c = 0;
              for (let k = 0; k < 5; k++) {
                if (seen.includes(c)) { F.push({ nodes: N, next, noNull: true, ptrs: { cur: c }, marks: { [c]: 'done' }, vars: { seen: '{' + seen.map((x) => N[x].v).join(', ') + '}' }, msg: `${N[c].v} is already in the set: a loop! But the set used O(n) memory.` }); break; }
                seen.push(c);
                F.push({ nodes: N, next, noNull: true, ptrs: { cur: c }, marks: { [c]: 'active' }, vars: { seen: '{' + seen.map((x) => N[x].v).join(', ') + '}' }, msg: `Add node ${N[c].v} to the set.` });
                c = next[c];
              }
              return F;
            },
            view: (b) => V.listView(b),
          });
        },
      },
      {
        title: 'The key idea: a fast and a slow runner', tag: 'Analogy',
        text: `<p>Two runners on a track: one runs <b>twice as fast</b>. On a straight road that ends, the fast one just reaches the end. On a <b>circular track</b>, the fast one eventually <b>laps</b> the slow one and they meet.</p>
<p>So move <b>slow</b> 1 step and <b>fast</b> 2 steps at a time. If they ever meet, there is a loop. <b>O(n) time, O(1) space.</b></p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1300,
            build() {
              const N = mk([1, 2, 3, 4, 5]), next = [1, 2, 3, 4, 2];
              const fr = (sl, fa, msg, m) => ({ nodes: N, next, noNull: true, ptrs: { slow: sl, fast: fa }, marks: m || { [sl]: 'cmp', [fa]: 'active' }, msg });
              return [fr(0, 0, 'Start together. 5 loops back to 3.'), fr(1, 2, 'slow 1 step, fast 2 steps.'), fr(2, 4, 'fast enters the loop first…'), fr(3, 3, 'They meet at 4! Loop found.', { 3: 'done' })];
            },
            view: (b) => V.listView(b),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>While fast can take two steps, move slow by 1 and fast by 2, then compare. Meeting → loop. fast reaching NULL → no loop.</p>
<p><b>pos</b> is the index the last node points back to. Use <b>-1</b> for no loop.</p>`,
        visual(stage) {
          V.player(stage, {
            code: CYC_CODE, codeTitle: 'has_cycle.cpp',
            inputs: [{ name: 'list', label: 'list', value: '3, 8, 1, 6, 9, 4' }, { name: 'pos', label: 'pos', value: '2', small: true }],
            parse(v) { const vals = parseList(v.list, 1, 7); return { vals, pos: V.parseInt1(v.pos, 'pos', -1, vals.length - 1) }; },
            build: (d) => cycFrames(d.vals, d.pos),
            view: (b) => V.listView(b),
            legend: [['cmp', 'slow'], ['active', 'fast'], ['done', 'they met']],
            random() { const n = 4 + Math.floor(Math.random() * 3); return { list: V.randInts(n, 1, 30).join(', '), pos: String(Math.random() < 0.3 ? -1 : Math.floor(Math.random() * (n - 1))) }; },
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'Why must fast check both fast and fast->next before moving?', options: ['To go faster', 'fast jumps 2 nodes, so both must exist or we would follow a NULL pointer', 'To find the middle', 'It does not need to'], answer: 1, why: 'fast->next->next is only safe when fast and fast->next are not NULL.' },
          { q: 'Inside a loop, why can fast never jump over slow forever?', options: ['It can', 'Each round the gap between them shrinks by exactly 1, so it reaches 0', 'Because slow stops', 'Loops are short'], answer: 1, why: 'fast gains one node per round on slow, so the distance counts down to 0 and they land on the same node.' },
          { q: 'Time and extra space?', options: ['O(n), O(n)', 'O(n), O(1)', 'O(n²), O(1)', 'O(log n), O(1)'], answer: 1, why: 'They meet within a few laps of the loop, and we only use two pointers.' },
        ],
      },
    ],
  });

  /* ===================== 8. Find the Duplicate Number ===================== */
  const DUPN_CODE = `
int findDuplicate(vector<int>& nums) {
    int slow = 0, fast = 0;
    do {                               // phase 1: find a meeting point
        slow = nums[slow];             // 1 hop
        fast = nums[nums[fast]];       // 2 hops
    } while (slow != fast);
    int finder = 0;                    // phase 2: find the loop's entrance
    while (finder != slow) {
        finder = nums[finder];
        slow = nums[slow];
    }
    return finder;                     // the entrance is the repeated number
}`;
  function dupnFrames(nums) {
    const F = [];
    let slow = 0, fast = 0;
    F.push({ arr: nums, ptrs: { slow, fast }, vars: { slow, fast }, line: 2, msg: 'Read each box as an arrow: <b>index i points to index nums[i]</b>. Both runners start at index 0.' });
    do {
      const s0 = slow, f0 = fast;
      slow = nums[slow];
      const mid = nums[fast];
      fast = nums[mid];
      F.push({ arr: nums, ptrs: { slow, fast }, marks: { [slow]: 'cmp', [fast]: 'active' }, vars: { slow, fast }, line: [4, 5], msg: `slow: index ${s0} holds ${slow}, hop to <b>${slow}</b>. fast: index ${f0} → ${mid} → <b>${fast}</b>.` });
    } while (slow !== fast);
    F.push({ arr: nums, ptrs: { slow, fast }, marks: { [slow]: 'purple' }, vars: { slow, fast }, line: 6, msg: `They meet at index <b>${slow}</b>, so the arrows form a loop. The repeated number is where the loop <b>starts</b>.` });
    let finder = 0;
    F.push({ arr: nums, ptrs: { slow }, ptrsUp: { finder }, marks: { [slow]: 'purple', [finder]: 'active' }, vars: { slow, finder }, line: 7, msg: 'Phase 2: a new runner <b>finder</b> starts at index 0. Move finder and slow 1 hop at a time.' });
    while (finder !== slow) {
      finder = nums[finder]; slow = nums[slow];
      F.push({ arr: nums, ptrs: { slow }, ptrsUp: { finder }, marks: { [slow]: 'cmp', [finder]: 'active' }, vars: { slow, finder }, line: [8, 9, 10], msg: `finder hops to ${finder}, slow hops to ${slow}.${finder === slow ? ' Same place!' : ''}` });
    }
    const m = {}; nums.forEach((v, i) => { if (v === finder) m[i] = 'found'; });
    F.push({ arr: nums, ptrsUp: { finder }, marks: m, vars: { answer: finder }, line: 12, msg: `They meet at <b>${finder}</b>: the loop's entrance. Two boxes point there, which means <b>${finder}</b> is the repeated number.` });
    return F;
  }

  DSA.problem({
    slug: 'find-duplicate-number', cat: 'linked-list', n: 8,
    title: 'Find the Duplicate Number', diff: 'Medium', pattern: 'Array as a linked list + cycle finding', chapter: 'linked-lists',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>An array has <b>n + 1</b> numbers, each between <b>1 and n</b>. So at least one value repeats; here exactly one value repeats (maybe more than twice). Find it.</p>
<p>Rules: don't change the array, and use only <b>O(1)</b> extra space.</p>
<p>Example: <code>[1, 3, 4, 2, 2]</code> → <b>2</b>.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            build: () => [
              { arr: [1, 3, 4, 2, 2], msg: '5 numbers, each from 1 to 4. Which one repeats?' },
              { arr: [1, 3, 4, 2, 2], marks: { 3: 'found', 4: 'found' }, msg: '<b>2</b> appears twice.' },
            ],
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'The slow way: sort or use a set', tag: 'Idea',
        text: `<p>A hash set finds it in O(n) time but uses <b>O(n) space</b>. Sorting breaks the "don't change the array" rule. Comparing every pair is <b>O(n²)</b>.</p>
<p>All the easy ways break a rule.</p>`,
        visual(stage) {
          const arr = [1, 3, 4, 2, 2];
          DSA.scene(stage, {
            speed: 600,
            build() {
              const F = [];
              for (let i = 0; i < 5; i++) for (let j = i + 1; j < 5; j++) {
                const same = arr[i] === arr[j];
                F.push({ arr, ptrs: { i, j }, marks: { [i]: same ? 'found' : 'cmp', [j]: same ? 'found' : 'cmp' }, msg: same ? 'Found 2, but after checking almost every pair: O(n²).' : `${arr[i]} vs ${arr[j]}: different.` });
                if (same) return F;
              }
              return F;
            },
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'The key idea: the array is a hidden linked list', tag: 'Analogy',
        text: `<p>Treat each index as a node and draw an arrow from <b>i</b> to <b>nums[i]</b>. Start at 0 and follow arrows.</p>
<p>The repeated value has <b>two arrows coming in</b>, so walking from 0 must eventually enter a <b>loop</b>, and the loop starts exactly at the repeated number.</p>
<p>Now it is a linked-list cycle problem: find the loop with fast/slow runners, then find where it starts. <b>O(n) time, O(1) space.</b></p>`,
        visual(stage) {
          const g = { nodes: [{ id: '0', x: 60, y: 160 }, { id: '1', x: 180, y: 160 }, { id: '3', x: 300, y: 160 }, { id: '2', x: 420, y: 160 }, { id: '4', x: 420, y: 60 }], edges: [{ a: '0', b: '1' }, { a: '1', b: '3' }, { a: '3', b: '2' }, { a: '2', b: '4' }, { a: '4', b: '2' }], directed: true, width: 500, height: 230 };
          DSA.scene(stage, {
            speed: 1700,
            build: () => [
              { marks: {}, msg: 'nums = [1, 3, 4, 2, 2]. Arrows: 0→1, 1→3, 2→4, 3→2, 4→2.' },
              { marks: { 0: 'active', 1: 'active', 3: 'active' }, emarks: { '0-1': 'active', '1-3': 'active', '3-2': 'active' }, msg: 'Walk from 0: 0 → 1 → 3 → 2…' },
              { marks: { 2: 'done', 4: 'purple' }, emarks: { '2-4': 'purple', '4-2': 'purple' }, msg: '…then 2 → 4 → 2 → 4 forever. A loop!' },
              { marks: { 2: 'done' }, emarks: { '3-2': 'done', '4-2': 'done' }, msg: 'Two arrows enter node <b>2</b>. The loop starts at the duplicate.' },
            ],
            view: (b) => V.graphView(b, g),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p><b>Phase 1:</b> slow hops once, fast hops twice, until they meet inside the loop.</p>
<p><b>Phase 2:</b> start a new pointer at 0. Move it and slow one hop at a time. Where they meet is the loop's entrance: the duplicate. (A neat fact: the distance from the start to the entrance equals the distance from the meeting point to the entrance, going round.)</p>`,
        visual(stage) {
          V.player(stage, {
            code: DUPN_CODE, codeTitle: 'find_duplicate.cpp',
            inputs: [{ name: 'nums', label: 'nums', value: '3, 1, 5, 4, 2, 6, 4' }],
            hint: 'n + 1 numbers, each from 1 to n, with one repeated value.',
            parse(v) {
              const nums = V.parseNums(v.nums, { min: 2, max: 10 });
              const n = nums.length - 1;
              if (nums.some((x) => x < 1 || x > n)) throw new Error(`With ${nums.length} numbers, each must be between 1 and ${n}.`);
              const cnt = {}; nums.forEach((x) => (cnt[x] = (cnt[x] || 0) + 1));
              if (Object.values(cnt).filter((c) => c > 1).length !== 1) throw new Error('Exactly one value should repeat.');
              return { nums };
            },
            build: (d) => dupnFrames(d.nums),
            view: (b) => V.arrayView(b),
            legend: [['cmp', 'slow'], ['active', 'fast / finder'], ['purple', 'meeting point'], ['found', 'the duplicate']],
            random() {
              const n = 5 + Math.floor(Math.random() * 4);
              const a = Array.from({ length: n }, (_, i) => i + 1);
              a.push(1 + Math.floor(Math.random() * n));
              for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
              return { nums: a.join(', ') };
            },
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'In this trick, what does nums[i] mean?', options: ['The value to sum', 'An arrow from index i to index nums[i]', 'The count of i', 'Nothing'], answer: 1, why: 'Each box is a node whose "next" is the index stored in it.' },
          { q: 'Why can index 0 never be part of the loop?', options: ['It can', 'No value is 0, so no arrow points into index 0', 'Index 0 is the duplicate', 'Arrays start at 1'], answer: 1, why: 'All values are 1…n, so nothing points to 0. It is a safe starting point outside the loop.' },
          { q: 'Time and extra space?', options: ['O(n log n), O(1)', 'O(n), O(n)', 'O(n), O(1)', 'O(n²), O(1)'], answer: 2, why: 'Both phases take O(n) hops, and we only keep a few integers.' },
        ],
      },
    ],
  });

  /* ===================== 9. LRU Cache ===================== */
  const LRU_CODE = `
class LRUCache {
    int cap;
    list<pair<int, int>> order;   // (key, value); front = most recent
    unordered_map<int, list<pair<int, int>>::iterator> where;
public:
    LRUCache(int capacity) : cap(capacity) {}
    int get(int key) {
        if (!where.count(key)) return -1;               // not stored
        order.splice(order.begin(), order, where[key]); // move to front
        return where[key]->second;
    }
    void put(int key, int value) {
        if (where.count(key)) {                         // already here
            where[key]->second = value;
            order.splice(order.begin(), order, where[key]);
            return;
        }
        if ((int)order.size() == cap) {                 // full: evict
            where.erase(order.back().first);            // least recent
            order.pop_back();
        }
        order.push_front({key, value});
        where[key] = order.begin();
    }
};`;
  const lruNodes = (order) => order.map(([k, v]) => ({ id: 'K' + k, v: k + ':' + v }));
  const lruFrame = (d, order, o) => {
    const n = order.length;
    return Object.assign({ nodes: lruNodes(order), noNull: true, ptrs: n ? (n > 1 ? { newest: 0, oldest: n - 1 } : { newest: 0 }) : {}, vars: { cap: d.cap, size: n, 'map keys': '{' + order.map((e) => e[0]).sort((a, b) => a - b).join(', ') + '}' } }, o);
  };
  function lruFrames(d, vals, action) {
    if (!action || !d.op) return [lruFrame(d, [], { line: 6, msg: `An empty cache that holds at most <b>${d.cap}</b> items. Each box is <b>key:value</b>; the front (left) is the most recently used. Press <b>put</b> or <b>get</b>.` })];
    const op = d.op, before = op.before, after = d.order, F = [];
    const idx = (ord, k) => ord.findIndex((e) => e[0] === k);
    if (op.type === 'get') {
      F.push(lruFrame(d, before, { line: 7, msg: `get(${op.key}): look up key ${op.key} in the map. O(1).` }));
      const i = idx(before, op.key);
      if (i < 0) { F.push(lruFrame(d, before, { line: 8, vars: Object.assign(lruFrame(d, before).vars, { result: -1 }), msg: `Key ${op.key} is not in the cache. Return <b>-1</b>.` })); return F; }
      F.push(lruFrame(d, before, { marks: { [i]: 'active' }, line: 8, msg: `Found it. The map gives us its node directly, no searching the list.` }));
      F.push(lruFrame(d, after, { marks: { 0: 'active' }, line: 9, msg: `It was just used, so move it to the <b>front</b>. With a doubly linked list this is a few pointer changes: O(1).` }));
      F.push(lruFrame(d, after, { marks: { 0: 'done' }, line: 10, vars: Object.assign(lruFrame(d, after).vars, { result: after[0][1] }), msg: `Return <b>${after[0][1]}</b>.` }));
      return F;
    }
    // put
    F.push(lruFrame(d, before, { line: 12, msg: `put(${op.key}, ${op.value}).` }));
    const i = idx(before, op.key);
    if (i >= 0) {
      const upd = before.map((e) => (e[0] === op.key ? [e[0], op.value] : e));
      F.push(lruFrame(d, before, { marks: { [i]: 'active' }, line: 13, msg: `Key ${op.key} is already stored.` }));
      F.push(lruFrame(d, upd, { marks: { [i]: 'swap' }, line: 14, msg: `Update its value to <b>${op.value}</b>.` }));
      F.push(lruFrame(d, after, { marks: { 0: 'done' }, line: [15, 16], msg: 'And move it to the front, because it was just used.' }));
      return F;
    }
    let cur = before;
    if (before.length === d.cap) {
      const old = before[before.length - 1];
      F.push(lruFrame(d, before, { marks: { [before.length - 1]: 'no' }, line: 18, msg: `The cache is full (${d.cap}). The <b>least recently used</b> item is at the back: key ${old[0]}.` }));
      cur = before.slice(0, -1);
      F.push(lruFrame(d, cur, { line: [19, 20], msg: `Evict key ${old[0]}: erase it from the map and pop it off the back of the list.` }));
    }
    F.push(lruFrame(d, after, { marks: { 0: 'active' }, line: 22, msg: `Add ${op.key}:${op.value} at the <b>front</b>.` }));
    F.push(lruFrame(d, after, { marks: { 0: 'done' }, line: 23, msg: `Store its position in the map so later look-ups are O(1).` }));
    return F;
  }
  function lruStart(vals) { return { cap: V.parseInt1(vals.cap, 'the capacity', 1, 5), order: [] }; }

  DSA.problem({
    slug: 'lru-cache', cat: 'linked-list', n: 9,
    title: 'LRU Cache', diff: 'Medium', pattern: 'Design: hash map + doubly linked list', chapter: 'linked-lists',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>Design a cache with a fixed <b>capacity</b> and two operations, both in <b>O(1)</b>:</p>
<ul><li><code>get(key)</code>: return the value, or -1 if missing.</li><li><code>put(key, value)</code>: insert or update. If the cache is over capacity, throw out the <b>least recently used</b> key.</li></ul>
<p>Both get and put count as "using" a key.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1700,
            build() {
              const d = { cap: 2 };
              return [
                lruFrame(d, [[1, 10]], { msg: 'Capacity 2. put(1, 10).' }),
                lruFrame(d, [[2, 20], [1, 10]], { msg: 'put(2, 20). Newest goes in front.' }),
                lruFrame(d, [[1, 10], [2, 20]], { marks: { 0: 'done' }, msg: 'get(1) → 10. Key 1 is now the most recent.' }),
                lruFrame(d, [[1, 10], [2, 20]], { marks: { 1: 'no' }, msg: 'put(3, 30): full! Key 2 is the least recently used…' }),
                lruFrame(d, [[3, 30], [1, 10]], { marks: { 0: 'active' }, msg: '…so it is thrown out, and 3 goes in front.' }),
              ];
            },
            view: (b) => V.listView(b),
          });
        },
      },
      {
        title: 'The slow way: timestamps', tag: 'Idea',
        text: `<p>Store each key with a "last used" time. On eviction, scan all keys to find the oldest time.</p>
<p>get is O(1), but every eviction scans everything: <b>O(n)</b>. A plain vector kept in order is no better: moving an item to the front shifts everything.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 800,
            build() {
              const keys = ['k1@5', 'k2@2', 'k3@9', 'k4@7'], F = [];
              for (let i = 0; i < 4; i++) F.push({ buckets: keys.map((k) => [k]), marks: i === 0 ? { 0: 'active' } : Object.assign({ 1: 'done' }, i > 1 ? { [i]: 'active' } : {}), msg: `Scan ${keys[i]} … looking for the oldest time.` });
              F.push({ buckets: keys.map((k) => [k]), marks: { 1: 'done' }, msg: 'k2 (time 2) is oldest. But finding it took a full scan: O(n).' });
              return F;
            },
            view: (b) => V.bucketView(b),
          });
        },
      },
      {
        title: 'The key idea: a line of items + a directory', tag: 'Analogy',
        text: `<p>Picture a stack of papers on a desk: whatever you touch goes on <b>top</b>, so the bottom paper is the one untouched the longest. That order is a <b>doubly linked list</b>: moving a node to the front or removing the back is O(1).</p>
<p>But finding a paper in the pile is slow, so add a <b>directory</b>: a <b>hash map</b> from key to its node. Together, every operation is <b>O(1)</b>.</p>
<div class="tip">In C++, <code>std::list</code> is a doubly linked list, and <code>splice</code> moves a node to the front without copying.</div>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1600,
            build() {
              const d = { cap: 3 };
              return [
                lruFrame(d, [[4, 40], [7, 70], [2, 20]], { msg: 'Front = most recent. The map knows where each key\'s node is.' }),
                lruFrame(d, [[4, 40], [7, 70], [2, 20]], { marks: { 2: 'active' }, msg: 'get(2): the map jumps straight to its node.' }),
                lruFrame(d, [[2, 20], [4, 40], [7, 70]], { marks: { 0: 'done' }, msg: 'Unhook it and put it in front. O(1).' }),
              ];
            },
            view: (b) => V.listView(b),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>Try it yourself. <b>Reset</b> makes an empty cache with the capacity you typed. Then:</p>
<ul><li><b>put</b> inserts or updates key:value (and may evict the back).</li><li><b>get</b> looks up a key and moves it to the front.</li></ul>
<p>Fill it up, use an old key with get, then put a new key and see who gets evicted.</p>`,
        visual(stage) {
          V.player(stage, {
            code: LRU_CODE, codeTitle: 'lru_cache.cpp',
            runLabel: 'Reset',
            speed: 1000,
            inputs: [{ name: 'cap', label: 'capacity', value: '3', small: true, numeric: true }, { name: 'key', label: 'key', value: '1', small: true, numeric: true }, { name: 'value', label: 'value', value: '10', small: true, numeric: true }],
            hint: 'Keys and values from 0 to 99.',
            parse: (vals) => lruStart(vals),
            actions: [
              {
                label: 'put',
                run(vals, prev) {
                  const d = prev ? V.clone(prev) : lruStart(vals);
                  const key = V.parseInt1(vals.key, 'the key', 0, 99), value = V.parseInt1(vals.value, 'the value', 0, 99);
                  const before = d.order.map((e) => e.slice());
                  const i = d.order.findIndex((e) => e[0] === key);
                  if (i >= 0) d.order.splice(i, 1);
                  else if (d.order.length === d.cap) d.order.pop();
                  d.order.unshift([key, value]);
                  d.op = { type: 'put', key, value, before };
                  return d;
                },
              },
              {
                label: 'get',
                run(vals, prev) {
                  const d = prev ? V.clone(prev) : lruStart(vals);
                  const key = V.parseInt1(vals.key, 'the key', 0, 99);
                  const before = d.order.map((e) => e.slice());
                  const i = d.order.findIndex((e) => e[0] === key);
                  if (i >= 0) { const [e] = d.order.splice(i, 1); d.order.unshift(e); }
                  d.op = { type: 'get', key, before };
                  return d;
                },
              },
            ],
            build: lruFrames,
            view: (b) => V.listView(b),
            legend: [['active', 'being used'], ['swap', 'value updated'], ['no', 'about to be evicted'], ['done', 'result']],
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'Capacity 2: put(1,1), put(2,2), get(1), put(3,3). Which key was evicted?', options: ['1', '2', '3', 'None'], answer: 1, why: 'get(1) made key 1 recent, so key 2 was the least recently used when 3 arrived.' },
          { q: 'Why a doubly linked list and not a singly linked one?', options: ['It uses less memory', 'To unhook a node in O(1) we need its previous node too', 'To sort keys', 'Singly linked lists cannot store pairs'], answer: 1, why: 'Removing a node from the middle needs access to the node before it; prev pointers give that instantly.' },
          { q: 'Time per get / put?', options: ['O(1) both', 'O(log n) both', 'O(n) both', 'get O(1), put O(n)'], answer: 0, why: 'The map finds the node in O(1), and moving or removing a list node is O(1).' },
        ],
      },
    ],
  });

  /* ===================== 10. Merge k Sorted Lists ===================== */
  const MK_CODE = `
ListNode* mergeKLists(vector<ListNode*>& lists) {
    auto bigger = [](ListNode* x, ListNode* y) { return x->val > y->val; };
    priority_queue<ListNode*, vector<ListNode*>, decltype(bigger)> heap(bigger);
    for (ListNode* l : lists)
        if (l) heap.push(l);                     // each list's first node
    ListNode dummy(0);
    ListNode* tail = &dummy;
    while (!heap.empty()) {
        ListNode* top = heap.top(); heap.pop();  // smallest front node
        tail->next = top;
        tail = top;
        if (top->next) heap.push(top->next);     // its follower joins
    }
    return dummy.next;
}`;
  function mkFrames(lists) {
    const L = lists.map((a) => mk(a)), pos = lists.map(() => 0), out = [], F = [];
    let heap = []; // [value, listIndex]
    const heapStr = () => '[' + heap.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]).map((e) => e[0]).join(', ') + ']';
    const rows = (hl, mo) => L.map((nodes, k) => {
      const rest = nodes.slice(pos[k]);
      const inHeap = heap.some((e) => e[1] === k);
      const m = inHeap && rest.length ? { 0: 'cmp' } : {};
      if (hl && hl[k] != null) m[0] = hl[k];
      return { name: 'list ' + k, nodes: rest, marks: m };
    }).concat([{ name: 'merged', nodes: out.slice(), ptrs: out.length ? { tail: out.length - 1 } : {}, marks: mo || {} }]);
    F.push({ rows: rows(), vars: { heap: '[ ]' }, line: [2, 3], msg: `${lists.length} sorted lists. A <b>min-heap</b> will always tell us the smallest front node.` });
    lists.forEach((a, k) => heap.push([a[0], k]));
    F.push({ rows: rows(), vars: { heap: heapStr() }, line: [4, 5], msg: `Push the first node of every list into the heap (blue): ${heapStr()}.` });
    while (heap.length) {
      heap.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      const [v, k] = heap[0];
      F.push({ rows: rows({ [k]: 'active' }), vars: { heap: heapStr(), top: v }, line: 9, msg: `The heap's top is <b>${v}</b> (from list ${k}): the smallest of all the fronts.` });
      heap.shift();
      out.push(L[k][pos[k]]);
      pos[k]++;
      F.push({ rows: rows({}, { [out.length - 1]: 'active' }), vars: { heap: heapStr(), top: v }, line: [10, 11], msg: `Pop it and hook it onto the merged list.` });
      if (pos[k] < L[k].length) {
        heap.push([L[k][pos[k]].v, k]);
        F.push({ rows: rows(), vars: { heap: heapStr() }, line: 12, msg: `List ${k} still has ${L[k][pos[k]].v}. Push it into the heap: ${heapStr()}.` });
      } else {
        F.push({ rows: rows(), vars: { heap: heapStr() }, line: 12, msg: `List ${k} is used up, so nothing new joins the heap.` });
      }
    }
    const res = out.map((x) => x.v);
    F.push({ rows: L.map((_, k) => ({ name: 'list ' + k, nodes: [] })).concat([{ name: 'merged', nodes: out, ptrsUp: { head: 0 }, marks: all(out.length, 'done') }]), vars: { merged: res.join(',') }, line: 14, msg: `The heap is empty. Merged: <b>${arrow(res)}</b>.` });
    return F;
  }
  function parseLists(str) {
    const parts = String(str).split(';').map((x) => x.trim()).filter(Boolean);
    if (parts.length < 2 || parts.length > 4) throw new Error('Please type 2 to 4 lists, separated by semicolons (;).');
    const lists = parts.map((p) => V.parseNums(p, { max: 4, sorted: true }));
    if (lists.flat().length > 12) throw new Error('Please use at most 12 numbers in total so everything fits.');
    return lists;
  }

  DSA.problem({
    slug: 'merge-k-lists', cat: 'linked-list', n: 10,
    title: 'Merge k Sorted Lists', diff: 'Hard', pattern: 'Min-heap of the list fronts', chapter: 'heaps',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>You get <b>k</b> linked lists, each sorted. Merge all of them into <b>one sorted list</b>.</p>
<p>Example: <code>1 → 5</code>, <code>2 → 3 → 9</code>, <code>4</code> → <b><code>1 → 2 → 3 → 4 → 5 → 9</code></b>.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1800,
            build() {
              const A = mk([1, 5]), B = mk([2, 3, 9]), C = mk([4]);
              return [
                { rows: [{ name: 'list 0', nodes: A }, { name: 'list 1', nodes: B }, { name: 'list 2', nodes: C }, { name: 'merged', nodes: [] }], msg: 'Three sorted lists.' },
                { rows: [{ name: 'list 0', nodes: [] }, { name: 'list 1', nodes: [] }, { name: 'list 2', nodes: [] }, { name: 'merged', nodes: [A[0], B[0], B[1], C[0], A[1], B[2]], marks: all(6, 'done') }], msg: 'One sorted list.' },
              ];
            },
            view: (b) => multiList(b),
          });
        },
      },
      {
        title: 'The slow way: scan all fronts every time', tag: 'Idea',
        text: `<p>At each step, look at the front of <b>all k lists</b> and take the smallest. With N nodes in total, that is k checks per node: <b>O(N × k)</b>.</p>
<p>Merging the lists one by one into a growing result is just as slow.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 750,
            build() {
              const fronts = [1, 2, 4], F = [];
              for (let i = 0; i < 3; i++) F.push({ arr: fronts, ptrs: { i }, marks: { [i]: 'cmp' }, msg: `Check list ${i}'s front: ${fronts[i]}.` });
              F.push({ arr: fronts, marks: { 0: 'found' }, msg: 'Smallest is 1. That took k checks, and we repeat this for every single node.' });
              return F;
            },
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'The key idea: let a heap pick the smallest', tag: 'Analogy',
        text: `<p>Think of k checkout lines with one cashier who always serves the customer with the <b>lowest ticket number</b> among the line fronts. A <b>min-heap</b> holding just the k fronts answers "who is smallest?" in O(1) and updates in <b>O(log k)</b>.</p>
<p>Pop the smallest, attach it, and push its follower from the same list. N nodes × log k = <b>O(N log k)</b>.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1500,
            build: () => [
              { items: [{ id: 'h1', v: 1 }, { id: 'h2', v: 2 }, { id: 'h4', v: 4 }], marks: { 0: 'active' }, tags: { front: 0 }, msg: 'Heap of fronts (smallest first): 1, 2, 4. Pop 1.' },
              { items: [{ id: 'h2', v: 2 }, { id: 'h4', v: 4 }, { id: 'h5', v: 5 }], marks: { 2: 'cmp' }, tags: { front: 0 }, msg: '1\'s follower 5 joins. Next smallest: 2.' },
              { items: [{ id: 'h3', v: 3 }, { id: 'h4', v: 4 }, { id: 'h5', v: 5 }], marks: { 0: 'cmp' }, tags: { front: 0 }, msg: 'Pop 2, its follower 3 joins. The heap never holds more than k items.' },
            ],
            view: (b) => V.stackView(b, { mode: 'queue', cap: 4 }),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<ol><li>Push every list's first node into a min-heap.</li><li>Pop the smallest, attach it after <code>tail</code>.</li><li>If it has a next node, push that.</li></ol>
<p>Blue nodes are in the heap. Type lists separated by <b>;</b>.</p>`,
        visual(stage) {
          V.player(stage, {
            code: MK_CODE, codeTitle: 'merge_k_lists.cpp',
            vizClass: 'tall',
            inputs: [{ name: 'lists', label: 'lists', value: '1, 6, 9; 2, 3, 10; 4, 7' }],
            parse: (v) => ({ lists: parseLists(v.lists) }),
            build: (d) => mkFrames(d.lists),
            view: (b) => multiList(b),
            legend: [['cmp', 'in the heap'], ['active', 'popped / just added'], ['done', 'merged']],
            random() {
              const k = 2 + Math.floor(Math.random() * 2);
              return { lists: Array.from({ length: k }, () => V.randInts(1 + Math.floor(Math.random() * 3), 1, 20).sort((a, b) => a - b).join(', ')).join('; ') };
            },
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'How many nodes are in the heap at most?', options: ['N (all nodes)', 'k (one per list)', '2', 'log k'], answer: 1, why: 'The heap only holds the current front of each list.' },
          { q: 'Why do we make the comparator "x->val > y->val"?', options: ['To build a max-heap', 'C++ priority_queue is a max-heap by default; flipping the comparison makes it a min-heap', 'To sort lists', 'It is a mistake'], answer: 1, why: 'priority_queue puts the "largest" on top; with the reversed comparison, the smallest value is on top.' },
          { q: 'Total time with N nodes and k lists?', options: ['O(N × k)', 'O(N log k)', 'O(k log N)', 'O(N)'], answer: 1, why: 'Each of the N nodes is pushed and popped once, and each heap operation costs O(log k).' },
        ],
      },
    ],
  });

  /* ===================== 11. Reverse Nodes in k-Group ===================== */
  const KG_CODE = `
ListNode* reverseKGroup(ListNode* head, int k) {
    ListNode dummy(0, head);
    ListNode* before = &dummy;          // node just before the group
    while (true) {
        ListNode* check = before;       // are there k nodes left?
        for (int i = 0; i < k && check; i++) check = check->next;
        if (!check) break;              // fewer than k: leave them
        ListNode* prev = before->next;  // will end up as the group's tail
        ListNode* cur = prev->next;
        for (int i = 1; i < k; i++) {   // move each next node to the front
            prev->next = cur->next;
            cur->next = before->next;
            before->next = cur;
            cur = prev->next;
        }
        before = prev;                  // jump to the next group
    }
    return dummy.next;
}`;
  function kgExpected(vals, k) {
    const out = [];
    for (let i = 0; i < vals.length; i += k) {
      const g = vals.slice(i, i + k);
      out.push(...(g.length === k ? g.reverse() : g));
    }
    return out;
  }
  function kgFrames(vals, k) {
    const D = { id: 'pl' + uid++, v: 'D' };
    let order = [D].concat(mk(vals));
    const F = [], L = order.length;
    let before = D, groupsDone = 0;
    const at = (node) => order.indexOf(node);
    const marks = (extra) => {
      const m = { 0: 'dim' };
      for (let i = 1; i <= groupsDone * k; i++) m[i] = 'done';
      return Object.assign(m, extra || {});
    };
    const snap = (o) => Object.assign({ nodes: order.slice() }, o);
    F.push(snap({ ptrs: { before: 0 }, marks: marks(), vars: { k }, line: [2, 3], msg: `Reverse every block of <b>${k}</b> nodes. <b>before</b> sits just in front of the current block (starting at the dummy D).` }));
    while (true) {
      const b = at(before);
      const ci = b + k;
      const enough = ci < L;
      const gm = {}; for (let i = b + 1; i <= Math.min(b + k, L - 1); i++) gm[i] = 'cmp';
      F.push(snap({ ptrs: { before: b }, ptrsUp: { check: enough ? ci : L }, marks: marks(gm), vars: { k, 'nodes left': L - 1 - b }, line: [5, 6], msg: enough ? `Walk check ${k} steps ahead: there are at least ${k} nodes. This block can be reversed.` : `Only ${L - 1 - b} node${L - 1 - b === 1 ? '' : 's'} left, fewer than ${k}.` }));
      if (!enough) {
        F.push(snap({ ptrs: { before: b }, marks: marks(), vars: { k }, line: 7, msg: 'A short last block stays as it is. Stop.' }));
        break;
      }
      const prev = order[b + 1];
      let cur = order[b + 2];
      F.push(snap({ ptrs: { before: b, prev: b + 1, cur: b + 2 }, marks: marks(Object.assign({}, gm, { [b + 2]: 'active' })), vars: { k, prev: prev.v, cur: cur.v }, line: [8, 9], msg: `prev = ${prev.v} (it will end up last in the block). cur = ${cur.v}.` }));
      for (let i = 1; i < k; i++) {
        const ciNow = at(cur);
        order.splice(ciNow, 1);
        order.splice(b + 1, 0, cur);
        const moved = cur;
        const pi = at(prev);
        cur = pi + 1 < L ? order[pi + 1] : null;
        const m2 = Object.assign({}, gm, { [b + 1]: 'swap' });
        F.push(snap({ ptrs: Object.assign({ before: b, prev: pi }, cur && i < k - 1 ? { cur: pi + 1 } : {}), marks: marks(m2), vars: { k, i, moved: moved.v }, line: [11, 12, 13, 14], msg: `Unhook ${moved.v} from after ${prev.v} and put it <b>right after before</b> (front of the block). Block now: ${order.slice(b + 1, b + 1 + k).map((x) => x.v).join(', ')}.` }));
      }
      groupsDone++;
      before = prev;
      F.push(snap({ ptrs: { before: at(before) }, marks: marks(), vars: { k, 'blocks done': groupsDone }, line: 16, msg: `Block reversed. Move before to ${prev.v}, the block's new last node.` }));
    }
    const res = order.slice(1);
    F.push({ nodes: res, ptrsUp: { head: 0 }, marks: all(res.length, 'done'), vars: { result: res.map((x) => x.v).join(',') }, line: 18, msg: `Return dummy.next: <b>${arrow(res.map((x) => x.v))}</b>.` });
    return F;
  }

  DSA.problem({
    slug: 'reverse-k-group', cat: 'linked-list', n: 11,
    title: 'Reverse Nodes in k-Group', diff: 'Hard', pattern: 'Reverse block by block in place', chapter: 'linked-lists',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>Reverse the nodes of a linked list in blocks of <b>k</b>. If the last block has fewer than k nodes, leave it as it is. Move nodes, not just values, and use O(1) extra space.</p>
<p>Example: <code>1 → 2 → 3 → 4 → 5</code>, k = 2 → <b><code>2 → 1 → 4 → 3 → 5</code></b>.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1700,
            build() {
              const N = mk([1, 2, 3, 4, 5]);
              return [
                { nodes: N, marks: { 0: 'cmp', 1: 'cmp', 2: 'purple', 3: 'purple' }, msg: 'k = 2: blocks [1, 2], [3, 4], and a short leftover [5].' },
                { nodes: [N[1], N[0], N[3], N[2], N[4]], marks: { 0: 'done', 1: 'done', 2: 'done', 3: 'done' }, msg: 'Each full block is reversed. 5 stays: <b>2 → 1 → 4 → 3 → 5</b>.' },
              ];
            },
            view: (b) => V.listView(b),
          });
        },
      },
      {
        title: 'The slow way: copy values into a vector', tag: 'Idea',
        text: `<p>Copy all values into a vector, reverse each full block of k there, and write the values back.</p>
<p>It is O(n) time, but uses <b>O(n) extra space</b> and changes values instead of moving nodes, which the problem forbids.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1500,
            build: () => [
              { arr: [1, 2, 3, 4, 5], range: [0, 1], msg: 'Copy into a vector. Reverse indexes 0–1…' },
              { arr: [2, 1, 3, 4, 5], ids: ['c1', 'c0', 'c2', 'c3', 'c4'], range: [2, 3], msg: '…then 2–3…' },
              { arr: [2, 1, 4, 3, 5], ids: ['c1', 'c0', 'c3', 'c2', 'c4'], marks: all(5, 'no'), msg: '…then write back. O(n) extra memory, and nodes never moved.' },
            ],
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'The key idea: pull each node to the front of its block', tag: 'Analogy',
        text: `<p>To reverse a row of books on a shelf without taking them all off, repeatedly take the book <b>just after the first one</b> and slide it to the <b>front</b>. After k − 1 moves, the row is reversed.</p>
<p>In the list, <b>before</b> is the node in front of the block. Each move is 3 pointer changes. Then jump <b>before</b> to the block's new end and repeat. <b>O(n) time, O(1) space.</b></p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1500,
            build() {
              const N = mk([1, 2, 3]), D = { id: 'pl' + uid++, v: 'D' };
              return [
                { nodes: [D, N[0], N[1], N[2]], ptrs: { before: 0 }, marks: { 0: 'dim', 1: 'cmp', 2: 'active', 3: 'cmp' }, msg: 'k = 3. Block 1, 2, 3. Take 2…' },
                { nodes: [D, N[1], N[0], N[2]], ptrs: { before: 0 }, marks: { 0: 'dim', 1: 'swap', 2: 'cmp', 3: 'active' }, msg: '…put it in front: 2, 1, 3. Now take 3…' },
                { nodes: [D, N[2], N[1], N[0]], ptrs: { before: 0 }, marks: { 0: 'dim', 1: 'swap', 2: 'cmp', 3: 'cmp' }, msg: '…put it in front: 3, 2, 1. Reversed in k − 1 = 2 moves.' },
              ];
            },
            view: (b) => V.listView(b),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>For each block:</p>
<ol><li>Check that k nodes are left; if not, stop.</li><li>Repeat k − 1 times: move the node after <code>prev</code> to right after <code>before</code>.</li><li><code>before = prev</code> (the old first node is now the block's last).</li></ol>`,
        visual(stage) {
          V.player(stage, {
            code: KG_CODE, codeTitle: 'reverse_k_group.cpp',
            inputs: [{ name: 'list', label: 'list', value: '1, 2, 3, 4, 5, 6, 7' }, { name: 'k', label: 'k', value: '3', small: true }],
            parse(v) { const vals = parseList(v.list, 1, 7); return { vals, k: V.parseInt1(v.k, 'k', 1, vals.length) }; },
            build: (d) => kgFrames(d.vals, d.k),
            view: (b) => V.listView(b),
            legend: [['cmp', 'current block'], ['active', 'cur'], ['swap', 'just moved to the front'], ['done', 'finished blocks']],
            random() { const n = 4 + Math.floor(Math.random() * 3); return { list: V.randInts(n, 1, 30).join(', '), k: String(2 + Math.floor(Math.random() * 2)) }; },
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: '1 → 2 → 3 → 4 → 5 → 6 → 7 with k = 3. Result?', options: ['3 → 2 → 1 → 6 → 5 → 4 → 7', '7 → 6 → 5 → 4 → 3 → 2 → 1', '3 → 2 → 1 → 4 → 5 → 6 → 7', '1 → 3 → 2 → 4 → 6 → 5 → 7'], answer: 0, why: 'Two full blocks get reversed; the leftover 7 stays.' },
          { q: 'After reversing a block, why is before set to prev?', options: ['prev was the block\'s first node and is now its last, right in front of the next block', 'To restart from the head', 'To count nodes', 'It is the new head'], answer: 0, why: 'The node that started the block ends up at its end, so it is the node just before the next block.' },
          { q: 'Time and extra space?', options: ['O(n), O(1)', 'O(n × k), O(1)', 'O(n), O(n)', 'O(n log k), O(k)'], answer: 0, why: 'Each node is checked and moved a constant number of times, using only a few pointers.' },
        ],
      },
    ],
  });

  // exposed for headless tests only (no effect on the page)
  DSA.lib.linkedListTest = { reorderExpected, kgExpected };
})();
