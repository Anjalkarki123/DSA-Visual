/* Practice — Trees
   Each DSA.problem() is one small lesson: problem → slow way → key idea → watch it run → check yourself.
   Problem statements and explanations are written in our own words. */
(function () {
  const h = V.h;

  /* ===================== shared helpers ===================== */
  // 1-based line number of the first code line containing `s` (so highlights never drift)
  function ln(code, s) {
    const L = code.replace(/^\n/, '').split('\n');
    const i = L.findIndex((x) => x.includes(s));
    if (i < 0) throw new Error('line not found: ' + s);
    return i + 1;
  }
  // several small views in one box (stacked, or side by side with dir: 'row')
  function combo(box, parts, dir) {
    const row = dir === 'row';
    const col = h('div', { style: { display: 'flex', flexDirection: row ? 'row' : 'column', alignItems: row ? 'flex-start' : 'center', justifyContent: 'center', width: '100%', gap: row ? '10px' : '2px' } });
    box.appendChild(col);
    const views = parts.map((p) => {
      const wrap = h('div', { style: { width: row ? '50%' : '100%', display: 'flex', flexDirection: 'column', alignItems: 'center' } });
      if (p.title) wrap.appendChild(h('div', { class: 'small muted', style: { marginTop: '2px' } }, p.title));
      const sub = h('div', { style: { width: '100%', display: 'flex', justifyContent: 'center' } });
      wrap.appendChild(sub);
      col.appendChild(wrap);
      return { p, v: p.make(sub) };
    });
    let lastF = null, mapped = [];
    return {
      update(f, i, F) {
        if (F && F !== lastF) { lastF = F; mapped = views.map(({ p }) => (p.pick ? F.map(p.pick) : F)); }
        views.forEach(({ p, v }, k) => v.update(p.pick ? p.pick(f) : f, i, F ? mapped[k] : F));
      },
    };
  }
  const clone = (t) => (t ? { id: t.id, v: t.v, l: clone(t.l), r: clone(t.r) } : null);
  function all(t, out) { out = out || []; if (t) { out.push(t); all(t.l, out); all(t.r, out); } return out; }
  const levelsOf = (t) => (t ? 1 + Math.max(levelsOf(t.l), levelsOf(t.r)) : 0);
  function marksFor(list, cls, extra) { const m = {}; list.forEach((id) => (m[id] = cls)); return Object.assign(m, extra || {}); }
  function findId(t, id) { if (!t) return null; if (t.id === id) return t; return findId(t.l, id) || findId(t.r, id); }
  function inorderVals(t, out) { out = out || []; if (t) { inorderVals(t.l, out); out.push(t.v); inorderVals(t.r, out); } return out; }

  // level-order text like "3, 9, 20, null, null, 15, 7" -> nested {id, v, l, r}; ids = prefix + position
  const NULLS = /^(null|nil|none|#)$/i;
  function parseLevel(str, opt) {
    const { prefix = 't', max = 12, lo = -99, hi = 99, what = 'the tree', maxLevels = 6 } = opt || {};
    const toks = String(str).split(/[\s,]+/).filter(Boolean);
    if (!toks.length) throw new Error(`Please type ${what} as a level-order list, like 5, 2, 8, null, 4`);
    const vals = toks.map((t) => {
      if (NULLS.test(t)) return null;
      if (!/^-?\d+$/.test(t)) throw new Error(`"${t}" is not a whole number or null.`);
      const n = parseInt(t, 10);
      if (n < lo || n > hi) throw new Error(`Please keep values between ${lo} and ${hi}.`);
      return n;
    });
    if (vals[0] === null) throw new Error(`The first value of ${what} is the root, so it cannot be null.`);
    if (vals.filter((v) => v !== null).length > max) throw new Error(`Please use at most ${max} nodes in ${what} so it fits on screen.`);
    const mk = (i) => (vals[i] === null || vals[i] === undefined ? null : { id: prefix + i, v: vals[i], l: null, r: null });
    const root = mk(0);
    const q = [root];
    let i = 1;
    while (q.length && i < vals.length) {
      const nd = q.shift();
      const L = mk(i++); if (L) { nd.l = L; q.push(L); }
      if (i < vals.length) { const R = mk(i++); if (R) { nd.r = R; q.push(R); } }
    }
    for (; i < vals.length; i++) if (vals[i] !== null) throw new Error(`${vals[i]} has no parent to hang from. Check the nulls in ${what}.`);
    if (levelsOf(root) > maxLevels) throw new Error(`Please keep ${what} at most ${maxLevels} levels deep so it fits on screen.`);
    return root;
  }
  // nested tree -> level-order text (trailing nulls trimmed)
  function toLevel(root) {
    const out = [], q = [root];
    while (q.length) { const n = q.shift(); if (!n) { out.push('null'); continue; } out.push(n.v); q.push(n.l, n.r); }
    while (out[out.length - 1] === 'null') out.pop();
    return out.join(', ');
  }
  // random shape with n nodes, values lo..hi, at most `levels` deep
  function randomTreeObj(n, lo, hi, levels) {
    levels = levels || 4;
    const val = () => lo + Math.floor(Math.random() * (hi - lo + 1));
    const root = { v: val(), l: null, r: null, d: 1 };
    const nodes = [root];
    let tries = 0;
    while (nodes.length < n && tries++ < 800) {
      const p = nodes[Math.floor(Math.random() * nodes.length)];
      if (p.d >= levels) continue;
      const side = Math.random() < 0.5 ? 'l' : 'r';
      if (p[side]) continue;
      p[side] = { v: val(), l: null, r: null, d: p.d + 1 };
      nodes.push(p[side]);
    }
    return root;
  }
  const randomTree = (n, lo, hi, levels) => toLevel(randomTreeObj(n, lo, hi, levels));
  function randomBSTObj(n, levels) {
    levels = levels || 4;
    for (let k = 0; k < 200; k++) {
      const s = new Set();
      while (s.size < n) s.add(1 + Math.floor(Math.random() * 50));
      let root = null;
      [...s].forEach((v) => (root = V.bstInsert(root, v)));
      if (levelsOf(root) <= levels) return root;
    }
    let root = null;
    [8, 4, 12, 2, 6, 10, 14].forEach((v) => (root = V.bstInsert(root, v)));
    return root;
  }
  const randomBST = (n, levels) => toLevel(randomBSTObj(n, levels));
  function checkBST(root) {
    const vals = inorderVals(root);
    for (let i = 1; i < vals.length; i++) if (vals[i] <= vals[i - 1]) throw new Error(`That is not a binary search tree (reading it left to right gives ${vals.join(', ')}). Try 🎲 Random for a valid one.`);
  }
  // quick tree literal for the concept scenes
  const T = (str, prefix) => parseLevel(str, { prefix: prefix || 't' });

  /* ---- views ---- */
  const treeV = (opt) => (b) => V.treeView(b, Object.assign({ r: 20 }, opt || {}));
  const treePick = (f) => ({ tree: f.tree, marks: f.marks, emarks: f.emarks, labels: f.labels, badges: f.badges });
  // tree on top, one row of boxes underneath (queue, stack, output…)
  function treeRowView(title, arrOpts) {
    return (box) => combo(box, [
      { make: (el) => V.treeView(el, { maxWidth: 560, r: 20 }), pick: treePick },
      { title, make: (el) => V.arrayView(el, Object.assign({ cellW: 38, gap: 5, noIdx: true }, arrOpts || {})), pick: (f) => ({ arr: f.row || [], ids: f.rowIds, marks: f.rowMarks || {}, ptrs: f.rowPtrs, ptrsUp: f.rowUp }) },
    ]);
  }
  // two trees side by side (fields: tree/marks/emarks for A, tree2/marks2/emarks2 for B)
  function twoTreeView(titleA, titleB) {
    return (box) => combo(box, [
      { title: titleA, make: (el) => V.treeView(el, { r: 22, maxWidth: 340, width: 420 }), pick: treePick },
      { title: titleB, make: (el) => V.treeView(el, { r: 22, maxWidth: 340, width: 420 }), pick: (f) => ({ tree: f.tree2, marks: f.marks2, emarks: f.emarks2, labels: f.labels2, badges: f.badges2 }) },
    ], 'row');
  }
  // path of ids from the root to the node with id `target` (or [] if missing)
  function pathTo(root, target) {
    if (!root) return null;
    if (root.id === target) return [root.id];
    const p = pathTo(root.l, target) || pathTo(root.r, target);
    return p ? [root.id].concat(p) : null;
  }
  const edgeMarks = (path, cls) => { const m = {}; path.slice(1).forEach((id) => (m[id] = cls)); return m; };
  const treeHint = 'Level-order list, row by row from the top. Write <b>null</b> for an empty spot. Up to 12 nodes.';

  /* ===================== 1. Invert Binary Tree ===================== */
  const INV_CODE = `
TreeNode* invertTree(TreeNode* root) {
    if (root == nullptr) return nullptr;   // empty spot: nothing to flip
    swap(root->left, root->right);         // flip my two children
    invertTree(root->left);                // then flip everything below
    invertTree(root->right);
    return root;                           // same root, now mirrored
}`;
  function invertFrames(root0) {
    const root = clone(root0);
    const F = [], stack = [], fin = [];
    let swaps = 0;
    const snap = (cur, cls, extra) => {
      const m = marksFor(fin, 'done', marksFor(stack, 'cmp'));
      if (cur) m[cur.id] = cls || 'active';
      return Object.assign({ tree: clone(root), marks: m, emarks: edgeMarks(stack, 'cmp'), vars: { node: cur ? cur.v : '—', swaps, 'calls waiting': Math.max(0, stack.length - 1) } }, extra);
    };
    const name = (n) => (n ? `<b>${n.v}</b>` : 'an empty spot');
    F.push(snap(null, null, { line: 1, msg: 'We will mirror this tree. Each call flips <b>one node\'s two children</b>, then handles the rest below.' }));
    (function go(nd) {
      stack.push(nd.id);
      const a = nd.l, b = nd.r;
      if (!a && !b) {
        swaps++;
        F.push(snap(nd, 'swap', { line: [ln(INV_CODE, 'swap('), 1], msg: `invertTree(${nd.v}): a leaf. Swapping two empty spots changes nothing.` }));
        stack.pop(); fin.push(nd.id);
        return;
      }
      F.push(snap(nd, 'active', { line: 1, msg: `Call invertTree(<b>${nd.v}</b>).` }));
      nd.l = b; nd.r = a; swaps++;
      F.push(snap(nd, 'swap', { line: ln(INV_CODE, 'swap('), msg: `Swap ${nd.v}'s children: ${name(a)} and ${name(b)} trade sides.`, wait: 1.3 }));
      if (nd.l) { F.push(snap(nd, 'active', { line: ln(INV_CODE, 'invertTree(root->left)'), msg: `Now go down into the new left child, <b>${nd.l.v}</b>. (${nd.v} waits.)` })); go(nd.l); }
      if (nd.r) { F.push(snap(nd, 'active', { line: ln(INV_CODE, 'invertTree(root->right)'), msg: `Back at ${nd.v}. Go down into the right child, <b>${nd.r.v}</b>.` })); go(nd.r); }
      stack.pop(); fin.push(nd.id);
      F.push(snap(nd, 'done', { line: ln(INV_CODE, 'return root;'), msg: `Everything under <b>${nd.v}</b> is mirrored. Return it.` }));
    })(root);
    F.push(Object.assign(snap(null, null, { line: ln(INV_CODE, 'return root;'), msg: `Done! Every node swapped its children once. The tree is now its own mirror image: <b>${toLevel(root)}</b>` }), { vars: { swaps, result: toLevel(root) } }));
    return F;
  }

  DSA.problem({
    slug: 'invert-tree', cat: 'trees', n: 1,
    title: 'Invert Binary Tree', diff: 'Easy', pattern: 'Recursion: swap children', chapter: 'trees',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>You get the root of a binary tree. Turn it into its <b>mirror image</b>: everything on the left moves to the right and the other way round. Return the root.</p>
<p>Example: a root 5 with children 2 (left) and 8 (right) becomes 5 with 8 on the left and 2 on the right, and the same happens all the way down.</p>`,
        visual(stage) {
          const a = T('5, 2, 8, 1, 3, null, 9');
          const b = clone(a);
          (function flip(n) { if (!n) return; const t = n.l; n.l = n.r; n.r = t; flip(n.l); flip(n.r); })(b);
          DSA.scene(stage, {
            build: () => [
              { tree: a, msg: 'Here is a tree. Picture a mirror standing to its right.' },
              { tree: b, marks: Object.fromEntries(all(b).map((n) => [n.id, 'done'])), msg: 'The mirror image: <b>left and right swapped at every node</b>.' },
              { tree: b, marks: { t0: 'active', t2: 'cmp', t1: 'cmp' }, msg: 'Same nodes, same values. Only the sides changed.' },
            ],
            view: treeV(),
          });
        },
      },
      {
        title: 'The first idea: build a mirrored copy', tag: 'Idea',
        text: `<p>A first idea is to build a <b>brand-new tree</b>: for each node, make a copy whose left is the mirror of the old right, and the other way round.</p>
<p>That works and takes <b>O(n)</b> time, but it also makes n new nodes: <b>O(n) extra memory</b>. We can do better by flipping the tree we already have, <b>in place</b>.</p>`,
        visual(stage) {
          const a = T('5, 2, 8, 1, 3', 'a');
          const c0 = { id: 'b0', v: 5, l: null, r: null };
          const s1 = clone(c0); s1.l = { id: 'b2', v: 8, l: null, r: null };
          const s2 = clone(s1); s2.r = { id: 'b1', v: 2, l: null, r: null };
          const s3 = clone(s2); s3.r.l = { id: 'b4', v: 3, l: null, r: null }; s3.r.r = { id: 'b3', v: 1, l: null, r: null };
          DSA.scene(stage, {
            speed: 1300,
            build: () => [
              { tree: a, tree2: null, msg: 'The original tree. The copy starts empty.' },
              { tree: a, marks: { a0: 'active' }, tree2: c0, marks2: { b0: 'done' }, msg: 'Make a new node for 5.' },
              { tree: a, marks: { a2: 'active' }, tree2: s1, marks2: { b2: 'done' }, msg: 'The old <b>right</b> child 8 becomes the new <b>left</b> child.' },
              { tree: a, marks: { a1: 'active' }, tree2: s2, marks2: { b1: 'done' }, msg: 'The old left child 2 becomes the new right child.' },
              { tree: a, marks: { a3: 'active', a4: 'active' }, tree2: s3, marks2: { b3: 'done', b4: 'done' }, msg: 'And so on. It works, but we now hold <b>two whole trees</b> in memory.' },
            ],
            view: twoTreeView('original', 'new copy'),
          });
        },
      },
      {
        title: 'The key idea: every node swaps its own two children', tag: 'Analogy',
        text: `<p>Think of a family photo where every parent holds one child in each hand. To mirror the photo, <b>each parent just swaps hands</b>.</p>
<p>So: swap the root's two children, then ask each child to do the same for its own children (recursion). Every node is touched once → <b>O(n)</b> time, and only the call stack as extra memory: <b>O(h)</b>, where h is the height.</p>`,
        visual(stage) {
          const s0 = T('5, 2, 8, 1, 3, 7, 9');
          const s1 = clone(s0); [s1.l, s1.r] = [s1.r, s1.l];
          const s2 = clone(s1); [s2.l.l, s2.l.r] = [s2.l.r, s2.l.l];
          const s3 = clone(s2); [s3.r.l, s3.r.r] = [s3.r.r, s3.r.l];
          DSA.scene(stage, {
            speed: 1500,
            build: () => [
              { tree: s0, marks: { t0: 'active' }, msg: 'Start at the root 5.' },
              { tree: s1, marks: { t0: 'swap' }, msg: 'Swap its children: 8 goes left, 2 goes right. Their whole families move with them.' },
              { tree: s2, marks: { t0: 'done', t2: 'swap' }, msg: 'Now 8 swaps its own children: 9 goes left, 7 goes right.' },
              { tree: s3, marks: { t0: 'done', t2: 'done', t1: 'swap' }, msg: '2 swaps its children: 3 goes left, 1 goes right.' },
              { tree: s3, marks: Object.fromEntries(all(s3).map((n) => [n.id, 'done'])), msg: 'Leaves have nothing to swap. <b>Done: the tree is mirrored.</b>' },
            ],
            view: treeV(),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>The function does three things:</p>
<ol><li>If the node is empty, stop.</li><li>Swap its left and right child.</li><li>Call itself on both children.</li></ol>
<p>Orange = calls still waiting on the call stack. Green = that part is already mirrored.</p>`,
        visual(stage) {
          V.player(stage, {
            code: INV_CODE, codeTitle: 'invert_tree.cpp',
            inputs: [{ name: 'tree', label: 'tree', value: '6, 3, 9, 1, 4, 7, null, null, 2' }],
            hint: treeHint,
            parse: (v) => ({ root: parseLevel(v.tree) }),
            build: (d) => invertFrames(d.root),
            view: treeV(),
            legend: [['active', 'current call'], ['swap', 'just swapped'], ['cmp', 'waiting on the stack'], ['done', 'mirrored']],
            random: () => ({ tree: randomTree(4 + Math.floor(Math.random() * 6), 1, 20) }),
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'What are the time and extra space of the recursive solution?', options: ['O(n) time, O(h) space (h = height)', 'O(n²) time, O(1) space', 'O(log n) time, O(n) space', 'O(n) time, O(n²) space'], answer: 0, why: 'Each node is visited once. The only extra memory is the call stack, which is as deep as the tree is tall.' },
          { q: 'If we swap the children AFTER the two recursive calls instead of before, is the answer still right?', options: ['No, the tree breaks', 'Yes, both orders mirror the tree', 'Only for full trees', 'Only if values are unique'], answer: 1, why: 'Every node still gets its children swapped exactly once, so the final tree is the same mirror image.' },
          { q: 'What happens when the function reaches a nullptr child?', options: ['It crashes', 'It returns nullptr straight away', 'It creates a new node', 'It swaps anyway'], answer: 1, why: 'The base case: an empty spot has nothing to flip, so return immediately.' },
        ],
      },
    ],
  });

  /* ===================== 2. Maximum Depth of Binary Tree ===================== */
  const DEPTH_CODE = `
int maxDepth(TreeNode* root) {
    if (root == nullptr) return 0;           // empty tree: depth 0
    int left = maxDepth(root->left);         // how deep is my left side?
    int right = maxDepth(root->right);       // how deep is my right side?
    return 1 + max(left, right);             // me + the deeper side
}`;
  function depthFrames(root) {
    const F = [], stack = [], fin = [], badges = {}, dep = {};
    const snap = (cur, cls, extra) => {
      const m = marksFor(fin, 'done', marksFor(stack, 'cmp'));
      if (cur) m[cur.id] = cls || 'active';
      return Object.assign({ tree: root, marks: m, emarks: edgeMarks(stack, 'cmp'), badges: Object.assign({}, badges) }, extra);
    };
    F.push(snap(null, null, { line: 1, vars: { node: '—' }, msg: 'Each node will ask its two children "how deep are you?" and report <b>1 + the bigger answer</b> to its parent.' }));
    (function go(nd) {
      stack.push(nd.id);
      if (!nd.l && !nd.r) {
        dep[nd.id] = 1; badges[nd.id] = 'depth 1';
        stack.pop(); fin.push(nd.id);
        F.push(snap(nd, 'done', { line: [ln(DEPTH_CODE, 'return 1 +'), 3, 4], vars: { node: nd.v, left: 0, right: 0, returns: 1 }, msg: `<b>${nd.v}</b> is a leaf. Both children are empty (depth 0), so it returns 1 + 0 = <b>1</b>.` }));
        return;
      }
      F.push(snap(nd, 'active', { line: 1, vars: { node: nd.v }, msg: `Call maxDepth(<b>${nd.v}</b>).` }));
      let L = 0, R = 0;
      if (nd.l) { F.push(snap(nd, 'active', { line: ln(DEPTH_CODE, 'int left'), vars: { node: nd.v }, msg: `Ask the left child <b>${nd.l.v}</b> for its depth. ${nd.v} waits.` })); go(nd.l); L = dep[nd.l.id]; }
      F.push(snap(nd, 'active', { line: ln(DEPTH_CODE, 'int left'), vars: { node: nd.v, left: L }, msg: nd.l ? `Back at ${nd.v}: the left side is <b>${L}</b> deep.` : `${nd.v} has no left child, so left = <b>0</b>.` }));
      if (nd.r) { F.push(snap(nd, 'active', { line: ln(DEPTH_CODE, 'int right'), vars: { node: nd.v, left: L }, msg: `Now ask the right child <b>${nd.r.v}</b>.` })); go(nd.r); R = dep[nd.r.id]; }
      const d = 1 + Math.max(L, R);
      dep[nd.id] = d; badges[nd.id] = 'depth ' + d;
      stack.pop(); fin.push(nd.id);
      F.push(snap(nd, 'done', { line: ln(DEPTH_CODE, 'return 1 +'), vars: { node: nd.v, left: L, right: R, returns: d }, msg: `${nd.r ? `The right side is ${R} deep.` : `No right child, so right = 0.`} ${nd.v} returns 1 + max(${L}, ${R}) = <b>${d}</b>.` }));
    })(root);
    // highlight one deepest path
    const path = [];
    let n = root;
    while (n) { path.push(n.id); const dl = n.l ? dep[n.l.id] : 0, dr = n.r ? dep[n.r.id] : 0; n = !n.l && !n.r ? null : dl >= dr ? n.l : n.r; }
    F.push({ tree: root, marks: marksFor(path, 'purple'), emarks: edgeMarks(path, 'done'), badges: Object.assign({}, badges), line: ln(DEPTH_CODE, 'return 1 +'), vars: { answer: dep[root.id] }, msg: `The root reports <b>${dep[root.id]}</b>. That is the maximum depth: the purple path has ${dep[root.id]} nodes.` });
    return F;
  }

  DSA.problem({
    slug: 'max-depth', cat: 'trees', n: 2,
    title: 'Maximum Depth of Binary Tree', diff: 'Easy', pattern: 'Recursion: ask the children', chapter: 'trees',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>Given a binary tree, return its <b>maximum depth</b>: the number of nodes on the longest path from the root down to a leaf.</p>
<p>Example: a root with one child, and that child has one child → depth <b>3</b>. An empty tree has depth 0.</p>`,
        visual(stage) {
          const t = T('4, 2, 7, null, null, 6, 9, 5');
          DSA.scene(stage, {
            build: () => [
              { tree: t, msg: 'How many nodes are on the longest root-to-leaf path?' },
              { tree: t, marks: { t0: 'cmp', t1: 'cmp' }, emarks: { t1: 'cmp' }, msg: 'Path 4 → 2 has only 2 nodes.' },
              { tree: t, marks: { t0: 'purple', t2: 'purple', t5: 'purple', t7: 'purple' }, emarks: { t2: 'done', t5: 'done', t7: 'done' }, msg: 'Path 4 → 7 → 6 → 5 has <b>4</b> nodes. That is the deepest, so the answer is <b>4</b>.' },
            ],
            view: treeV(),
          });
        },
      },
      {
        title: 'The slow way: measure every path from the top', tag: 'Idea',
        text: `<p>One idea: for <b>every leaf</b>, walk from the root down to it and count the nodes. Keep the biggest count.</p>
<p>The top of the tree gets walked again and again. For a long, skinny tree that is about n paths × n steps: <b>O(n²)</b> in the worst case.</p>`,
        visual(stage) {
          const t = T('4, 2, 7, 1, null, 6, 9, null, null, 5');
          const paths = [['t0', 't1', 't3'], ['t0', 't2', 't5', 't9'], ['t0', 't2', 't6']];
          DSA.scene(stage, {
            speed: 1300,
            build: () => {
              const F = []; let best = 0, steps = 0;
              paths.forEach((p) => { steps += p.length; best = Math.max(best, p.length); const leaf = findId(t, p[p.length - 1]).v; F.push({ tree: t, marks: marksFor(p, 'cmp', { [p[p.length - 1]]: 'active' }), emarks: edgeMarks(p, 'cmp'), vars: { 'this path': p.length, best, 'nodes walked': steps }, msg: `Walk from the root down to leaf ${leaf}: <b>${p.length}</b> nodes. The root is walked again every time.` }); });
              F.push({ tree: t, marks: { t0: 'no', t2: 'no' }, vars: { best, 'nodes walked': steps }, msg: `We walked ${steps} nodes for a ${all(t).length}-node tree: 4 and 7 were counted over and over.` });
              return F;
            },
            view: treeV(),
          });
        },
      },
      {
        title: 'The key idea: ask your children', tag: 'Analogy',
        text: `<p>Picture a company org chart. The boss wants to know how many levels it has. Instead of walking every chain, the boss asks each direct report: <b>"how many levels are under you, counting you?"</b> Then answers <b>1 + the bigger reply</b>.</p>
<p>Each person asks their own reports the same thing. Answers flow <b>up from the bottom</b>. Every node is visited once: <b>O(n)</b>.</p>`,
        visual(stage) {
          const t = T('4, 2, 7, 1, null, 6, 9, null, null, 5');
          DSA.scene(stage, {
            speed: 1400,
            build: () => [
              { tree: t, marks: { t3: 'done', t9: 'done', t6: 'done' }, badges: { t3: '1', t9: '1', t6: '1' }, msg: 'Leaves have no children, so each says <b>1</b>.' },
              { tree: t, marks: { t3: 'done', t9: 'done', t6: 'done', t1: 'done', t5: 'done' }, badges: { t3: '1', t9: '1', t6: '1', t1: '2', t5: '2' }, msg: '2 hears 1 from its child → says 1 + 1 = <b>2</b>. 6 also says <b>2</b>.' },
              { tree: t, marks: { t3: 'done', t9: 'done', t6: 'done', t1: 'done', t5: 'done', t2: 'done' }, badges: { t3: '1', t9: '1', t6: '1', t1: '2', t5: '2', t2: '3' }, msg: '7 hears 2 and 1 → says 1 + max(2, 1) = <b>3</b>.' },
              { tree: t, marks: Object.fromEntries(all(t).map((n) => [n.id, 'done'])), badges: { t3: '1', t9: '1', t6: '1', t1: '2', t5: '2', t2: '3', t0: '4' }, msg: 'The root hears 2 and 3 → 1 + 3 = <b>4</b>. One visit per node.' },
            ],
            view: treeV(),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>Each call:</p>
<ol><li>Returns 0 for an empty spot.</li><li>Gets the depth of the left side, then the right side.</li><li>Returns <code>1 + max(left, right)</code>.</li></ol>
<p>The number under each finished node is what that call returned.</p>`,
        visual(stage) {
          V.player(stage, {
            code: DEPTH_CODE, codeTitle: 'max_depth.cpp',
            inputs: [{ name: 'tree', label: 'tree', value: '8, 3, 10, 1, 6, null, 14, null, null, 4, 7' }],
            hint: treeHint,
            parse: (v) => ({ root: parseLevel(v.tree) }),
            build: (d) => depthFrames(d.root),
            view: treeV(),
            legend: [['active', 'current call'], ['cmp', 'waiting for an answer'], ['done', 'returned its depth'], ['purple', 'a deepest path']],
            random: () => ({ tree: randomTree(4 + Math.floor(Math.random() * 7), 1, 30, 5) }),
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'Time and extra space of the recursive solution?', options: ['O(n) time, O(h) space', 'O(n log n) time, O(1) space', 'O(n²) time, O(n) space', 'O(h) time, O(h) space'], answer: 0, why: 'Every node is visited once; the call stack is as deep as the tree height h (n for a skinny tree, about log n for a balanced one).' },
          { q: 'A node\'s children return 3 and 5. What does the node return?', options: ['8', '5', '6', '4'], answer: 2, why: '1 (itself) + the deeper side (5) = 6.' },
          { q: 'Which other approach also works in O(n)?', options: ['Binary search', 'A level-by-level BFS that counts levels', 'Sorting the values', 'A hash set of values'], answer: 1, why: 'Process the tree one level at a time with a queue; the number of levels is the depth.' },
        ],
      },
    ],
  });

  /* ===================== 3. Diameter of Binary Tree ===================== */
  const DIAM_CODE = `
int best = 0;                          // longest path found (in edges)

int height(TreeNode* node) {
    if (node == nullptr) return 0;
    int L = height(node->left);        // height of my left side
    int R = height(node->right);       // height of my right side
    best = max(best, L + R);           // longest path that bends at me
    return 1 + max(L, R);              // my height, for my parent
}

int diameterOfBinaryTree(TreeNode* root) {
    height(root);
    return best;
}`;
  // deepest chain of ids starting at node n (following the taller child)
  function deepChain(n, ht) { const out = []; while (n) { out.push(n.id); const a = n.l ? ht[n.l.id] : 0, b = n.r ? ht[n.r.id] : 0; n = !n.l && !n.r ? null : a >= b ? n.l : n.r; } return out; }
  function diameterFrames(root) {
    const F = [], stack = [], fin = [], badges = {}, ht = {};
    let best = 0, bestNode = null;
    const snap = (cur, cls, extra) => {
      const m = marksFor(fin, 'done', marksFor(stack, 'cmp'));
      if (cur) m[cur.id] = cls || 'active';
      return Object.assign({ tree: root, marks: m, emarks: edgeMarks(stack, 'cmp'), badges: Object.assign({}, badges) }, extra);
    };
    F.push(snap(null, null, { line: 1, vars: { best: 0 }, msg: 'Every path has one <b>highest node</b> where it bends. We visit each node, measure its two sides, and try it as the bend.' }));
    (function go(nd) {
      stack.push(nd.id);
      F.push(snap(nd, 'active', { line: ln(DIAM_CODE, 'int height'), vars: { node: nd.v, best }, msg: `Call height(<b>${nd.v}</b>).${nd.l || nd.r ? ' First measure its children.' : ''}` }));
      if (nd.l) go(nd.l);
      if (nd.r) go(nd.r);
      const L = nd.l ? ht[nd.l.id] : 0, R = nd.r ? ht[nd.r.id] : 0;
      const old = best;
      if (L + R > best) { best = L + R; bestNode = nd; }
      const path = nd.l || nd.r ? deepChain(nd.l, ht).reverse().concat([nd.id], deepChain(nd.r, ht)) : [nd.id];
      F.push(snap(nd, 'active', { marks: Object.assign(snap(nd).marks, marksFor(path, 'purple', { [nd.id]: 'active' })), emarks: Object.assign(edgeMarks(stack, 'cmp'), Object.fromEntries(path.filter((id) => id !== nd.id).map((id) => [id, 'active']))), line: ln(DIAM_CODE, 'best = max'), vars: { node: nd.v, L, R, 'L + R': L + R, best }, msg: `At <b>${nd.v}</b>: left height ${L}, right height ${R}. A path bending here has <b>${L + R}</b> edge${L + R === 1 ? '' : 's'}.${L + R > old ? ` New best!` : ` Not better than ${best}.`}` }));
      ht[nd.id] = 1 + Math.max(L, R); badges[nd.id] = 'h=' + ht[nd.id];
      stack.pop(); fin.push(nd.id);
      F.push(snap(nd, 'done', { line: ln(DIAM_CODE, 'return 1 + max'), vars: { node: nd.v, returns: ht[nd.id], best }, msg: `${nd.v} hands its height 1 + max(${L}, ${R}) = <b>${ht[nd.id]}</b> up to its parent.` }));
    })(root);
    const path = bestNode ? deepChain(bestNode.l, ht).reverse().concat([bestNode.id], deepChain(bestNode.r, ht)) : [root.id];
    const em = {}; path.forEach((id) => { if (id !== (bestNode || root).id) em[id] = 'done'; });
    F.push({ tree: root, marks: marksFor(path, 'purple'), emarks: em, badges: Object.assign({}, badges), line: ln(DIAM_CODE, 'return best;'), vars: { answer: best }, msg: `Diameter = <b>${best}</b> edge${best === 1 ? '' : 's'}: the purple path, bending at ${(bestNode || root).v}.` });
    return F;
  }

  DSA.problem({
    slug: 'tree-diameter', cat: 'trees', n: 3,
    title: 'Diameter of Binary Tree', diff: 'Easy', pattern: 'Recursion: return height, track the best bend', chapter: 'trees',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>The <b>diameter</b> of a tree is the length (number of <b>edges</b>) of the longest path between any two nodes. Return it.</p>
<p>The path does <b>not</b> have to go through the root. Example: in a tree where all the action is on the left, the longest path may bend at a node below the root.</p>`,
        visual(stage) {
          const t = T('1, 2, 9, 3, 4, null, null, 5, null, null, 6');
          DSA.scene(stage, {
            build: () => [
              { tree: t, msg: 'What is the longest path between two nodes?' },
              { tree: t, marks: { t7: 'cmp', t3: 'cmp', t1: 'cmp', t0: 'cmp', t2: 'cmp' }, emarks: { t7: 'cmp', t3: 'cmp', t1: 'cmp', t2: 'cmp' }, msg: '5 → 3 → 2 → 1 → 9 has 4 edges.' },
              { tree: t, marks: { t7: 'purple', t3: 'purple', t1: 'purple', t4: 'purple', t10: 'purple' }, emarks: { t7: 'done', t3: 'done', t4: 'done', t10: 'done' }, msg: '5 → 3 → 2 → 4 → 6 also has <b>4</b> edges, and bends at 2, not at the root. Diameter = <b>4</b>.' },
            ],
            view: treeV(),
          });
        },
      },
      {
        title: 'The slow way: measure heights again at every node', tag: 'Idea',
        text: `<p>For each node, compute the height of its left side and right side <b>from scratch</b>, add them, and keep the biggest sum.</p>
<p>Each height call walks a whole subtree, and we do it for every node: up to <b>O(n²)</b> for a skinny tree.</p>`,
        visual(stage) {
          const t = T('1, 2, 9, 3, 4, null, null, 5, null, null, 6');
          const sub = (id) => all(findId(t, id)).map((n) => n.id);
          DSA.scene(stage, {
            speed: 1200,
            build: () => ['t0', 't1', 't3', 't4'].map((id, k) => ({ tree: t, marks: marksFor(sub(id), 'cmp', { [id]: 'active' }), vars: { 'nodes re-walked': [7, 12, 14, 16][k] }, msg: `At ${['1', '2', '3', '4'][k]}: walk its whole subtree again to get both heights.` })).concat([{ tree: t, marks: { t1: 'no', t3: 'no', t7: 'no' }, msg: 'The lower nodes get walked over and over. Wasteful!' }]),
            view: treeV(),
          });
        },
      },
      {
        title: 'The key idea: one walk, two answers', tag: 'Analogy',
        text: `<p>Think of a piece of string laid along a path: it has one <b>highest point</b> where it bends. The longest path bending at node X is <b>height(left) + height(right)</b>.</p>
<p>So do <b>one bottom-up walk</b>. Each call returns its height to its parent (that is what the parent needs), and on the side updates a global <code>best</code> with L + R. One visit per node: <b>O(n)</b>.</p>`,
        visual(stage) {
          const t = T('1, 2, 9, 3, 4, null, null, 5, null, null, 6');
          DSA.scene(stage, {
            speed: 1500,
            build: () => [
              { tree: t, marks: { t7: 'done', t10: 'done', t2: 'done' }, badges: { t7: 'h=1', t10: 'h=1', t2: 'h=1' }, vars: { best: 0 }, msg: 'Leaves have height 1. A path bending at a leaf has 0 edges.' },
              { tree: t, marks: { t7: 'done', t10: 'done', t2: 'done', t3: 'done', t4: 'done' }, badges: { t7: 'h=1', t10: 'h=1', t2: 'h=1', t3: 'h=2', t4: 'h=2' }, vars: { best: 1 }, msg: '3 and 4 each have one child: bend gives 1 + 0 = 1. Height 2.' },
              { tree: t, marks: { t7: 'purple', t10: 'purple', t3: 'purple', t4: 'purple', t1: 'active', t2: 'done' }, badges: { t7: 'h=1', t10: 'h=1', t2: 'h=1', t3: 'h=2', t4: 'h=2', t1: 'h=3' }, vars: { best: 4 }, msg: 'At 2: left height 2 + right height 2 = <b>4</b>. New best!' },
              { tree: t, marks: { t0: 'active', t1: 'done', t2: 'done' }, badges: { t7: 'h=1', t10: 'h=1', t2: 'h=1', t3: 'h=2', t4: 'h=2', t1: 'h=3', t0: 'h=4' }, vars: { best: 4 }, msg: 'At the root: 3 + 1 = 4. Not better. Answer stays <b>4</b>.' },
            ],
            view: treeV(),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>Each call to <code>height(node)</code>:</p>
<ol><li>Gets L and R from its children.</li><li>Tries itself as the bend: <code>best = max(best, L + R)</code>.</li><li>Returns <code>1 + max(L, R)</code>.</li></ol>
<p>Purple shows the path bending at the current node.</p>`,
        visual(stage) {
          V.player(stage, {
            code: DIAM_CODE, codeTitle: 'diameter.cpp',
            inputs: [{ name: 'tree', label: 'tree', value: '1, 2, 9, 3, 4, null, null, 5, null, null, 6' }],
            hint: treeHint,
            parse: (v) => ({ root: parseLevel(v.tree) }),
            build: (d) => diameterFrames(d.root),
            view: treeV(),
            legend: [['active', 'current node'], ['cmp', 'waiting on the stack'], ['done', 'height known'], ['purple', 'path bending here']],
            random: () => ({ tree: randomTree(5 + Math.floor(Math.random() * 6), 1, 20, 5) }),
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'Time and extra space?', options: ['O(n) time, O(h) space', 'O(n²) time, O(1) space', 'O(n log n) time, O(n) space', 'O(n) time, O(1) space'], answer: 0, why: 'One post-order walk visits each node once; the recursion stack holds up to h calls.' },
          { q: 'A node\'s left side has height 3 and its right side height 2. What does it add to the check, and what does it return?', options: ['Checks 5, returns 4', 'Checks 6, returns 3', 'Checks 5, returns 3', 'Checks 4, returns 4'], answer: 0, why: 'Path bending here: 3 + 2 = 5 edges. Its own height: 1 + max(3, 2) = 4.' },
          { q: 'Why can\'t we just return L + R from each call?', options: ['It is slower', 'A parent can only extend ONE side of a child\'s path, so it needs the height, not the bend length', 'It overflows', 'It works fine'], answer: 1, why: 'A path cannot go down both sides of a child and also up to the parent. The parent needs the single longest downward chain: the height.' },
        ],
      },
    ],
  });

  /* ===================== 4. Balanced Binary Tree ===================== */
  const BAL_CODE = `
// returns the height, or -1 if this part is NOT balanced
int check(TreeNode* node) {
    if (node == nullptr) return 0;
    int L = check(node->left);
    if (L == -1) return -1;               // left side already broken
    int R = check(node->right);
    if (R == -1) return -1;               // right side already broken
    if (abs(L - R) > 1) return -1;        // my two sides differ too much
    return 1 + max(L, R);                 // balanced: report my height
}

bool isBalanced(TreeNode* root) {
    return check(root) != -1;
}`;
  function balancedFrames(root) {
    const F = [], stack = [], fin = [], badges = {}, ht = {};
    const snap = (cur, cls, extra) => {
      const m = marksFor(fin, 'done', marksFor(stack, 'cmp'));
      if (cur) m[cur.id] = cls || 'active';
      return Object.assign({ tree: root, marks: m, emarks: edgeMarks(stack, 'cmp'), badges: Object.assign({}, badges) }, extra);
    };
    F.push(snap(null, null, { line: 2, msg: 'Every node checks: are my two sides within <b>1</b> of each other in height? If any node fails, the answer is false.' }));
    let bad = null;
    const go = (nd) => {
      stack.push(nd.id);
      F.push(snap(nd, 'active', { line: 2, vars: { node: nd.v }, msg: `Call check(<b>${nd.v}</b>).` }));
      const L = nd.l ? go(nd.l) : 0;
      if (L === -1) { stack.pop(); F.push(snap(nd, 'no', { line: ln(BAL_CODE, 'if (L == -1)'), vars: { node: nd.v, L: -1 }, msg: `The left side of ${nd.v} reported -1 (broken), so ${nd.v} passes -1 straight up.` })); return -1; }
      const R = nd.r ? go(nd.r) : 0;
      if (R === -1) { stack.pop(); F.push(snap(nd, 'no', { line: ln(BAL_CODE, 'if (R == -1)'), vars: { node: nd.v, L, R: -1 }, msg: `The right side of ${nd.v} reported -1 (broken), so ${nd.v} passes -1 straight up.` })); return -1; }
      if (Math.abs(L - R) > 1) {
        bad = nd; badges[nd.id] = `${L} vs ${R}`;
        stack.pop();
        F.push(snap(nd, 'no', { line: ln(BAL_CODE, 'abs(L - R)'), vars: { node: nd.v, L, R, diff: Math.abs(L - R) }, msg: `At <b>${nd.v}</b>: left height ${L}, right height ${R}. They differ by ${Math.abs(L - R)}, more than 1. <b>Not balanced</b>: return -1.`, wait: 1.5 }));
        return -1;
      }
      ht[nd.id] = 1 + Math.max(L, R); badges[nd.id] = 'h=' + ht[nd.id];
      stack.pop(); fin.push(nd.id);
      F.push(snap(nd, 'done', { line: ln(BAL_CODE, 'return 1 + max'), vars: { node: nd.v, L, R, diff: Math.abs(L - R), returns: ht[nd.id] }, msg: `At <b>${nd.v}</b>: heights ${L} and ${R} differ by ${Math.abs(L - R)} ≤ 1. OK! Return height <b>${ht[nd.id]}</b>.` }));
      return ht[nd.id];
    };
    const res = go(root);
    if (res === -1) F.push(snap(null, null, { marks: Object.assign(marksFor(fin, 'done'), { [bad.id]: 'no' }), line: ln(BAL_CODE, 'return check(root)'), vars: { 'check(root)': -1, answer: 'false' }, msg: `check(root) returned -1, so the tree is <b>not balanced</b> (it broke at ${bad.v}). Return <b>false</b>.` }));
    else F.push(snap(null, null, { line: ln(BAL_CODE, 'return check(root)'), vars: { 'check(root)': res, answer: 'true' }, msg: `Every node passed. check(root) returned height ${res}, not -1, so the tree is <b>balanced</b>. Return <b>true</b>.` }));
    return F;
  }

  DSA.problem({
    slug: 'balanced-tree', cat: 'trees', n: 4,
    title: 'Balanced Binary Tree', diff: 'Easy', pattern: 'Recursion: height or "broken" signal', chapter: 'trees',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>A binary tree is <b>height-balanced</b> if, at <b>every</b> node, the heights of its left and right sides differ by <b>at most 1</b>. Return true or false.</p>
<p>Example: a root with a long chain of 3 nodes hanging on its left and nothing on its right is <b>not</b> balanced.</p>`,
        visual(stage) {
          const a = T('5, 3, 8, 1, null, 7, 9');
          const b = T('5, 3, 8, 1, null, null, null, 0');
          DSA.scene(stage, {
            build: () => [
              { tree: a, marks: Object.fromEntries(all(a).map((n) => [n.id, 'done'])), badges: { t0: '2 vs 2' }, msg: 'Left height 2, right height 2. Lower nodes are fine too → <b>balanced</b>.' },
              { tree: b, msg: 'Now this one…' },
              { tree: b, marks: { t0: 'no' }, badges: { t0: '3 vs 1' }, msg: 'At the root: left height 3, right height 1. Difference 2 → <b>not balanced</b>.' },
            ],
            view: treeV(),
          });
        },
      },
      {
        title: 'The slow way: recompute heights at every node', tag: 'Idea',
        text: `<p>The direct idea: for each node, call a separate <code>height()</code> on the left and right child, compare, then recurse into both children.</p>
<p>But <code>height()</code> walks the whole subtree, and the lower nodes get measured again by every ancestor. Worst case (a skinny tree): <b>O(n²)</b>.</p>`,
        visual(stage) {
          const t = T('5, 3, 8, 1, 4, null, 9, 0');
          const subOf = (id) => all(findId(t, id)).map((n) => n.id);
          DSA.scene(stage, {
            speed: 1200,
            build: () => [['t0', 7], ['t1', 11], ['t3', 13]].map(([id, w]) => ({ tree: t, marks: marksFor(subOf(id), 'cmp', { [id]: 'active' }), vars: { 'nodes measured so far': w }, msg: `Check node ${findId(t, id).v}: measure both of its subtrees from scratch.` })).concat([{ tree: t, marks: { t7: 'no', t3: 'no' }, msg: 'Node 0 was measured by 1, by 3 and by 5: the same work three times.' }]),
            view: treeV(),
          });
        },
      },
      {
        title: 'The key idea: report height, or a "broken" flag', tag: 'Analogy',
        text: `<p>Think of building inspectors on each floor reporting to the floor above. Each one reports the <b>height</b> of what is below them, or shouts <b>"broken!"</b> (we use <b>-1</b>).</p>
<p>A node hears from its two children: if either says -1, or their heights differ by more than 1, it also says -1. Otherwise it reports <code>1 + max(L, R)</code>. One bottom-up walk: <b>O(n)</b>, and we can stop early.</p>`,
        visual(stage) {
          const t = T('5, 3, 8, 1, 4, null, null, 0');
          DSA.scene(stage, {
            speed: 1500,
            build: () => [
              { tree: t, marks: { t7: 'done', t4: 'done' }, badges: { t7: 'h=1', t4: 'h=1' }, msg: 'Leaves report height 1.' },
              { tree: t, marks: { t7: 'done', t4: 'done', t3: 'done' }, badges: { t7: 'h=1', t4: 'h=1', t3: 'h=2' }, msg: '1 hears 1 and 0: differ by 1, fine → height 2.' },
              { tree: t, marks: { t7: 'done', t4: 'done', t3: 'done', t1: 'done', t2: 'done' }, badges: { t7: 'h=1', t4: 'h=1', t3: 'h=2', t1: 'h=3', t2: 'h=1' }, msg: '3 hears 2 and 1 → height 3. 8 is a leaf → height 1.' },
              { tree: t, marks: { t7: 'done', t4: 'done', t3: 'done', t1: 'done', t2: 'done', t0: 'no' }, badges: { t7: 'h=1', t4: 'h=1', t3: 'h=2', t1: 'h=3', t2: 'h=1', t0: '-1' }, msg: 'The root hears 3 and 1: differ by 2 → <b>-1</b>. Not balanced.' },
            ],
            view: treeV(),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p><code>check(node)</code> returns the node's height, or <b>-1</b> as soon as something is out of balance.</p>
<p>Try a balanced tree, then make one side longer and watch the -1 travel up.</p>`,
        visual(stage) {
          V.player(stage, {
            code: BAL_CODE, codeTitle: 'balanced_tree.cpp',
            inputs: [{ name: 'tree', label: 'tree', value: '10, 5, 15, 3, 7, null, 20, 1' }],
            hint: treeHint,
            parse: (v) => ({ root: parseLevel(v.tree) }),
            build: (d) => balancedFrames(d.root),
            view: treeV(),
            legend: [['active', 'current call'], ['cmp', 'waiting on the stack'], ['done', 'balanced so far'], ['no', 'out of balance']],
            random: () => ({ tree: randomTree(4 + Math.floor(Math.random() * 7), 1, 30, 5) }),
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'Time and extra space of the -1 approach?', options: ['O(n²), O(1)', 'O(n), O(h)', 'O(n log n), O(n)', 'O(h), O(1)'], answer: 1, why: 'Each node is checked once on the way up; the recursion depth is the tree height h.' },
          { q: 'Children report heights 4 and 2. What does the node return?', options: ['5', '3', '-1', '6'], answer: 2, why: '|4 − 2| = 2 is more than 1, so this node is out of balance: return -1.' },
          { q: 'Why use -1 as the "broken" signal?', options: ['A real height is never negative, so -1 cannot be confused with a height', 'It is faster to compare', 'C++ requires it', 'It means the tree is empty'], answer: 0, why: 'Heights are 0 or more, so -1 safely means "stop, something below is unbalanced".' },
        ],
      },
    ],
  });

  /* ===================== 5. Same Tree ===================== */
  const SAME_CODE = `
bool isSameTree(TreeNode* p, TreeNode* q) {
    if (!p && !q) return true;               // both empty: match
    if (!p || !q) return false;              // only one is empty
    if (p->val != q->val) return false;      // values differ
    return isSameTree(p->left, q->left) &&   // left sides match
           isSameTree(p->right, q->right);   // and right sides match
}`;
  // walk two trees in lockstep; returns {ok, frames}
  function sameWalk(a, b, ctx) {
    const F = ctx.F;
    const snap = (extra) => Object.assign({ tree: ctx.A, tree2: ctx.B, marks: Object.assign({}, ctx.mA), marks2: Object.assign({}, ctx.mB) }, ctx.base ? ctx.base() : {}, extra);
    const go = (p, q, side) => {
      if (!p && !q) return true;
      if (!p || !q) {
        const has = p || q;
        if (p) ctx.mA[p.id] = 'no'; else ctx.mB[q.id] = 'no';
        F.push(snap({ line: ln(SAME_CODE, '!p || !q'), vars: Object.assign({ p: p ? p.v : 'null', q: q ? q.v : 'null' }, ctx.vars || {}), msg: `${side}: one tree has <b>${has.v}</b> here, the other has an empty spot. Shapes differ → <b>false</b>.`, wait: 1.4 }));
        return false;
      }
      ctx.mA[p.id] = 'active'; ctx.mB[q.id] = 'active';
      F.push(snap({ line: 1, vars: Object.assign({ p: p.v, q: q.v }, ctx.vars || {}), msg: `${side}: compare <b>${p.v}</b> with <b>${q.v}</b>.` }));
      if (p.v !== q.v) {
        ctx.mA[p.id] = 'no'; ctx.mB[q.id] = 'no';
        F.push(snap({ line: ln(SAME_CODE, 'p->val != q->val'), vars: Object.assign({ p: p.v, q: q.v }, ctx.vars || {}), msg: `${p.v} ≠ ${q.v}. Values differ → <b>false</b>.`, wait: 1.4 }));
        return false;
      }
      ctx.mA[p.id] = 'done'; ctx.mB[q.id] = 'done';
      if (!ctx.quiet) F.push(snap({ line: [ln(SAME_CODE, 'isSameTree(p->left'), ln(SAME_CODE, 'isSameTree(p->right')], vars: Object.assign({ p: p.v, q: q.v }, ctx.vars || {}), msg: `Both are ${p.v}. Now their left sides must match, and then their right sides.` }));
      return go(p.l, q.l, `Left of ${p.v}`) && go(p.r, q.r, `Right of ${p.v}`);
    };
    return go(a, b, 'Roots');
  }
  function sameFrames(A, B) {
    const F = [];
    const ctx = { F, A, B, mA: {}, mB: {} };
    F.push({ tree: A, tree2: B, line: 1, msg: 'Walk both trees at the same time, like two fingers moving in step. Same spot, same value, same shape?' });
    const ok = sameWalk(A, B, ctx);
    if (ok) F.push({ tree: A, tree2: B, marks: Object.assign({}, ctx.mA), marks2: Object.assign({}, ctx.mB), line: ln(SAME_CODE, 'isSameTree(p->right'), vars: { answer: 'true' }, msg: 'Every pair matched and every empty spot lined up. The trees are the <b>same</b>: return <b>true</b>.' });
    else F.push({ tree: A, tree2: B, marks: Object.assign({}, ctx.mA), marks2: Object.assign({}, ctx.mB), line: 1, vars: { answer: 'false' }, msg: 'One mismatch is enough. The <b>false</b> travels back up through every waiting call: return <b>false</b>.' });
    return F;
  }

  DSA.problem({
    slug: 'same-tree', cat: 'trees', n: 5,
    title: 'Same Tree', diff: 'Easy', pattern: 'Recursion on two trees at once', chapter: 'trees',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>You get the roots of two binary trees. Return true if they are <b>exactly the same</b>: same shape, and the same value in every matching spot.</p>
<p>Example: both trees are "4 with 2 on the left" → true. If one has 2 on the left and the other has 2 on the right → false.</p>`,
        visual(stage) {
          const a = T('4, 2, 6', 'a'), b = T('4, 2, 6', 'b');
          const c = T('4, 2', 'a'), d = T('4, null, 2', 'b');
          DSA.scene(stage, {
            build: () => [
              { tree: a, tree2: b, marks: { a0: 'done', a1: 'done', a2: 'done' }, marks2: { b0: 'done', b1: 'done', b2: 'done' }, msg: 'Same shape, same values → <b>true</b>.' },
              { tree: c, tree2: d, msg: 'Same values here…' },
              { tree: c, tree2: d, marks: { a1: 'no' }, marks2: { b2: 'no' }, msg: '…but 2 hangs on the left in one and on the right in the other → <b>false</b>.' },
            ],
            view: twoTreeView('tree p', 'tree q'),
          });
        },
      },
      {
        title: 'The tempting shortcut: compare one list of values', tag: 'Idea',
        text: `<p>You might write each tree out as a list (say, in-order) and compare the lists. <b>That is wrong</b>: different shapes can give the same list.</p>
<p>Writing the trees out with markers for empty spots does work, but costs <b>O(n)</b> extra memory for the strings. A direct walk is simpler.</p>`,
        visual(stage) {
          const a = T('2, 1, 3', 'a'), b = T('1, null, 2, null, 3', 'b');
          DSA.scene(stage, {
            speed: 1700,
            build: () => [
              { tree: a, tree2: b, msg: 'Two clearly different trees.' },
              { tree: a, tree2: b, marks: { a0: 'cmp', a1: 'cmp', a2: 'cmp' }, marks2: { b0: 'cmp', b2: 'cmp', b4: 'cmp' }, msg: 'In-order (left, me, right) of both: <b>1, 2, 3</b> and <b>1, 2, 3</b>.' },
              { tree: a, tree2: b, marks: { a0: 'no', a1: 'no', a2: 'no' }, marks2: { b0: 'no', b2: 'no', b4: 'no' }, msg: 'The lists match, yet the trees are different. The list threw the <b>shape</b> away.' },
            ],
            view: twoTreeView('tree p', 'tree q'),
          });
        },
      },
      {
        title: 'The key idea: two fingers moving in step', tag: 'Analogy',
        text: `<p>Put one finger on each root. At each step: if both spots are empty, fine. If only one is empty, or the values differ, <b>stop: false</b>.</p>
<p>Otherwise move both fingers <b>left</b> together and check, then both <b>right</b>. That is recursion on pairs. Each node is visited at most once: <b>O(n)</b>.</p>`,
        visual(stage) {
          const a = T('4, 2, 6, 1', 'a'), b = T('4, 2, 6, null, 1', 'b');
          DSA.scene(stage, {
            speed: 1400,
            build: () => [
              { tree: a, tree2: b, marks: { a0: 'active' }, marks2: { b0: 'active' }, msg: 'Both roots are 4. ✔' },
              { tree: a, tree2: b, marks: { a0: 'done', a1: 'active' }, marks2: { b0: 'done', b1: 'active' }, msg: 'Move both fingers left: 2 and 2. ✔' },
              { tree: a, tree2: b, marks: { a0: 'done', a1: 'done', a3: 'no' }, marks2: { b0: 'done', b1: 'done' }, msg: 'Left again: p has 1, q has an empty spot. <b>Mismatch → false</b>. No need to look further.' },
            ],
            view: twoTreeView('tree p', 'tree q'),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>Three checks per pair, then recurse:</p>
<ol><li>Both empty → true.</li><li>One empty → false.</li><li>Values differ → false.</li><li>Else: left pair AND right pair.</li></ol>
<p>Type two trees. Try making them identical, then change one value.</p>`,
        visual(stage) {
          V.player(stage, {
            code: SAME_CODE, codeTitle: 'same_tree.cpp',
            inputs: [{ name: 'p', label: 'p', value: '7, 3, 9, 1, 5' }, { name: 'q', label: 'q', value: '7, 3, 9, 1, null, 5' }],
            hint: 'Two level-order lists (write <b>null</b> for an empty spot), up to 8 nodes each.',
            parse: (v) => ({ A: parseLevel(v.p, { prefix: 'a', max: 8, what: 'tree p', maxLevels: 4 }), B: parseLevel(v.q, { prefix: 'b', max: 8, what: 'tree q', maxLevels: 4 }) }),
            build: (d) => sameFrames(d.A, d.B),
            view: twoTreeView('tree p', 'tree q'),
            legend: [['active', 'comparing'], ['done', 'matched'], ['no', 'mismatch']],
            random: () => {
              const t = randomTreeObj(3 + Math.floor(Math.random() * 5), 1, 9, 4);
              const p = toLevel(t);
              if (Math.random() < 0.45) return { p, q: p };
              const nodes = []; (function w(n) { if (n) { nodes.push(n); w(n.l); w(n.r); } })(t);
              const pick = nodes[Math.floor(Math.random() * nodes.length)];
              if (Math.random() < 0.5) pick.v = pick.v === 9 ? 1 : pick.v + 1; else { const tmp = pick.l; pick.l = pick.r; pick.r = tmp; if (!pick.l && !pick.r) pick.v += 1; }
              return { p, q: toLevel(t) };
            },
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'Time and extra space? (n = size of the smaller tree, h = its height)', options: ['O(n) time, O(h) space', 'O(n²) time, O(1) space', 'O(log n) time, O(1) space', 'O(n) time, O(n²) space'], answer: 0, why: 'We stop at the first mismatch, so at most every node of the smaller tree is visited; recursion depth is the height.' },
          { q: 'Why must "both empty" be checked before "one empty"?', options: ['It is faster', 'Otherwise two nullptrs would wrongly be called a mismatch', 'C++ needs it', 'It does not matter'], answer: 1, why: '!p || !q is also true when BOTH are null. Handling the both-null case first returns true for it.' },
          { q: 'Two trees have the same in-order list. Are they the same tree?', options: ['Always', 'Not necessarily', 'Only if balanced', 'Only if values are unique'], answer: 1, why: 'Different shapes can share an in-order list (e.g. 2 with children 1 and 3, vs. a chain 1 → 2 → 3).' },
        ],
      },
    ],
  });

  /* ===================== 6. Subtree of Another Tree ===================== */
  const SUB_CODE = `
bool same(TreeNode* a, TreeNode* b) {
    if (!a || !b) return a == b;            // both empty → true
    return a->val == b->val &&              // values match,
           same(a->left, b->left) &&        // left sides match,
           same(a->right, b->right);        // and right sides match
}

bool isSubtree(TreeNode* root, TreeNode* sub) {
    if (root == nullptr) return false;      // no more places to try
    if (same(root, sub)) return true;       // does it match starting here?
    return isSubtree(root->left, sub) ||    // if not, try the left side
           isSubtree(root->right, sub);     // or the right side
}`;
  function subtreeFrames(A, B) {
    const F = [];
    let mA = {}, mB = {}, tries = 0;
    const snap = (extra) => Object.assign({ tree: A, tree2: B, marks: Object.assign({}, mA), marks2: Object.assign({}, mB) }, extra);
    const LS = ln(SUB_CODE, 'if (same(root, sub))'), LC = ln(SUB_CODE, 'a->val == b->val'), LN = ln(SUB_CODE, 'return a == b');
    F.push(snap({ line: ln(SUB_CODE, 'bool isSubtree'), vars: { 'starts tried': 0 }, msg: `We look for a node in the big tree where the whole small tree (root <b>${B.v}</b>) matches exactly.` }));
    function same(a, b, start) {
      if (!a && !b) return true;
      if (!a || !b) {
        if (a) mA[a.id] = 'no'; else mB[b.id] = 'no';
        F.push(snap({ line: LN, vars: { start: start.v, 'starts tried': tries }, msg: `Shapes differ here: one side has <b>${(a || b).v}</b>, the other has an empty spot. No match from ${start.v}.`, wait: 1.3 }));
        return false;
      }
      if (a.v !== b.v) {
        mA[a.id] = 'no'; mB[b.id] = 'no';
        F.push(snap({ line: LC, vars: { start: start.v, a: a.v, b: b.v, 'starts tried': tries }, msg: `${a.v} ≠ ${b.v}. No match from ${start.v}.` }));
        return false;
      }
      mA[a.id] = 'done'; mB[b.id] = 'done';
      F.push(snap({ line: LC, vars: { start: start.v, a: a.v, b: b.v, 'starts tried': tries }, msg: `${a.v} = ${b.v} ✔ Keep checking below.` }));
      return same(a.l, b.l, start) && same(a.r, b.r, start);
    }
    function go(nd) {
      if (!nd) return false;
      tries++; mA = {}; mB = {};
      mA[nd.id] = 'purple';
      F.push(snap({ line: LS, vars: { start: nd.v, 'starts tried': tries }, msg: `Try starting at <b>${nd.v}</b>: does the small tree match from here?` }));
      if (same(nd, B, nd)) return true;
      return go(nd.l) || go(nd.r);
    }
    const ok = go(A);
    if (ok) F.push(snap({ line: LS, vars: { 'starts tried': tries, answer: 'true' }, msg: `Every node and every empty spot matched. The small tree <b>is</b> a subtree: return <b>true</b>.` }));
    else { mA = {}; mB = {}; F.push(snap({ line: ln(SUB_CODE, 'if (root == nullptr)'), vars: { 'starts tried': tries, answer: 'false' }, msg: `We tried all ${tries} starting nodes and none matched. Return <b>false</b>.` })); }
    return F;
  }

  DSA.problem({
    slug: 'subtree-of-another', cat: 'trees', n: 6,
    title: 'Subtree of Another Tree', diff: 'Easy', pattern: 'Try every start + Same Tree check', chapter: 'trees',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>You get a big tree and a small tree. Return true if the small tree appears <b>exactly</b> inside the big one: some node of the big tree, together with <b>everything below it</b>, looks identical to the small tree.</p>
<p>Partial matches don't count: if the big tree's copy has an extra child, it is not a match.</p>`,
        visual(stage) {
          const a = T('7, 2, 9, 1, 4, null, 6, null, null, 3', 'a'), b = T('4, 3', 'b'), c = T('2, 1', 'b');
          DSA.scene(stage, {
            build: () => [
              { tree: a, tree2: b, msg: 'Is the small tree (4 with child 3) inside the big one?' },
              { tree: a, tree2: b, marks: { a4: 'done', a9: 'done' }, marks2: { b0: 'done', b1: 'done' }, msg: 'Yes: node 4 and everything under it matches → <b>true</b>.' },
              { tree: a, tree2: c, marks: { a1: 'cmp', a3: 'cmp', a4: 'no' }, marks2: { b0: 'cmp', b1: 'cmp' }, msg: 'What about "2 with child 1"? Node 2 also has a right child 4 that the small tree lacks → <b>false</b>.' },
            ],
            view: twoTreeView('big tree', 'small tree'),
          });
        },
      },
      {
        title: 'The plain way: try every starting node', tag: 'Idea',
        text: `<p>The simple plan: for <b>each node</b> of the big tree, check whether the small tree matches starting there.</p>
<p>Each check can cost up to m steps (m = size of the small tree), and there are n starting nodes: <b>O(n × m)</b> in the worst case. For interview sizes this brute force is the expected answer, so the real skill is writing it cleanly.</p>`,
        visual(stage) {
          const a = T('7, 2, 9, 1, 4, null, 6, null, null, 3', 'a'), b = T('4, 3', 'b');
          DSA.scene(stage, {
            speed: 1100,
            build: () => [
              { tree: a, tree2: b, marks: { a0: 'no' }, marks2: { b0: 'no' }, vars: { tries: 1 }, msg: 'Start at 7: 7 ≠ 4. No.' },
              { tree: a, tree2: b, marks: { a1: 'no' }, marks2: { b0: 'no' }, vars: { tries: 2 }, msg: 'Start at 2: 2 ≠ 4. No.' },
              { tree: a, tree2: b, marks: { a3: 'no' }, marks2: { b0: 'no' }, vars: { tries: 3 }, msg: 'Start at 1: 1 ≠ 4. No.' },
              { tree: a, tree2: b, marks: { a4: 'done', a9: 'done' }, marks2: { b0: 'done', b1: 'done' }, vars: { tries: 4 }, msg: 'Start at 4: 4 = 4, 3 = 3, empty spots line up. <b>Match!</b>' },
            ],
            view: twoTreeView('big tree', 'small tree'),
          });
        },
      },
      {
        title: 'The key idea: reuse "Same Tree" as a helper', tag: 'Analogy',
        text: `<p>Think of a puzzle piece: you <b>slide it</b> over each spot and check whether it fits exactly.</p>
<p>Split the job into two small functions: <code>same(a, b)</code> checks two trees are identical (the Same Tree problem), and <code>isSubtree</code> walks the big tree asking <code>same(node, sub)</code> at each node. Most tries fail at the very first comparison, so it is quick in practice.</p>
<div class="tip blue">Bonus: writing both trees as strings with null markers and searching for one inside the other gives O(n + m), but the two-function version is what most interviewers expect.</div>`,
        visual(stage) {
          const a = T('5, 4, 8, 4, null, null, 3', 'a'), b = T('4, 3', 'b');
          DSA.scene(stage, {
            speed: 1500,
            build: () => [
              { tree: a, tree2: b, marks: { a1: 'purple' }, msg: 'Slide the small tree onto the upper 4.' },
              { tree: a, tree2: b, marks: { a1: 'done', a3: 'no' }, marks2: { b0: 'done', b1: 'no' }, msg: 'same(): 4 = 4, but its left child is 4, not the 3 we need. Doesn\'t fit.' },
              { tree: a, tree2: b, marks: { a3: 'purple' }, msg: 'Slide on to the lower 4.' },
              { tree: a, tree2: b, marks: { a3: 'done' }, marks2: { b0: 'done', b1: 'no' }, msg: 'same(): 4 = 4, but this 4 has no child where the small tree has 3. Doesn\'t fit either → <b>false</b>.' },
            ],
            view: twoTreeView('big tree', 'small tree'),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>Purple = the starting node we are trying. Then <code>same()</code> compares the two trees spot by spot.</p>
<p>Try a small tree that matches, then add an extra child to it so it doesn't.</p>`,
        visual(stage) {
          V.player(stage, {
            code: SUB_CODE, codeTitle: 'subtree.cpp',
            inputs: [{ name: 'root', label: 'big', value: '7, 2, 9, 1, 4, null, 6, null, null, 3' }, { name: 'sub', label: 'small', value: '4, 3' }],
            hint: 'Level-order lists (write <b>null</b> for an empty spot). Big tree up to 10 nodes, small tree up to 5.',
            parse: (v) => ({ A: parseLevel(v.root, { prefix: 'a', max: 10, what: 'the big tree', maxLevels: 5 }), B: parseLevel(v.sub, { prefix: 'b', max: 5, what: 'the small tree', maxLevels: 3 }) }),
            build: (d) => subtreeFrames(d.A, d.B),
            view: twoTreeView('big tree', 'small tree'),
            legend: [['purple', 'trying this start'], ['done', 'matched so far'], ['no', 'mismatch']],
            random: () => {
              const big = randomTreeObj(6 + Math.floor(Math.random() * 4), 1, 6, 4);
              const nodes = []; (function w(n) { if (n) { nodes.push(n); w(n.l); w(n.r); } })(big);
              const pick = nodes[1 + Math.floor(Math.random() * (nodes.length - 1))] || big;
              const cut = (n, d) => (n && d > 0 ? { v: n.v, l: cut(n.l, d - 1), r: cut(n.r, d - 1) } : null);
              let small = cut(pick, 3);
              if (all(small).length > 5) small = cut(pick, 2);
              if (Math.random() < 0.35) small.v = small.v === 6 ? 1 : small.v + 1;
              return { root: toLevel(big), sub: toLevel(small) };
            },
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'Worst-case time of this solution? (n = big tree size, m = small tree size)', options: ['O(n + m)', 'O(n × m)', 'O(n log m)', 'O(m²)'], answer: 1, why: 'Up to n starting nodes, and each same() check can look at up to m nodes. Extra space is the recursion depth.' },
          { q: 'What does `if (!a || !b) return a == b;` do?', options: ['Always returns false', 'Returns true only when both are empty, false when just one is', 'Compares values', 'Crashes on null'], answer: 1, why: 'If at least one is null, they match only if both are null (a == b compares the two pointers).' },
          { q: 'The big tree has a 4 whose children are 3 and 5. The small tree is just "4, 3". Is it a subtree there?', options: ['Yes', 'No, the extra 5 breaks it', 'Only if 5 is a leaf', 'Only if values are unique'], answer: 1, why: 'A subtree means the node plus EVERYTHING below it. The small tree has an empty right spot where the big one has 5.' },
        ],
      },
    ],
  });

  /* ===================== 7. Lowest Common Ancestor of a BST ===================== */
  const LCA_CODE = `
TreeNode* lowestCommonAncestor(TreeNode* root, TreeNode* p, TreeNode* q) {
    TreeNode* node = root;
    while (node != nullptr) {
        if (p->val < node->val && q->val < node->val)
            node = node->left;       // both smaller: they are on the left
        else if (p->val > node->val && q->val > node->val)
            node = node->right;      // both bigger: they are on the right
        else
            return node;             // they split here (or one IS here)
    }
    return nullptr;
}`;
  function lcaFrames(root, p, q) {
    const F = [], path = [];
    const pid = all(root).find((n) => n.v === p).id, qid = all(root).find((n) => n.v === q).id;
    const labels = pid === qid ? { [pid]: 'p, q' } : { [pid]: 'p', [qid]: 'q' };
    const snap = (cur, cls, extra) => {
      const m = Object.assign({ [pid]: 'purple', [qid]: 'purple' }, marksFor(path, 'cmp'));
      if (cur) m[cur.id] = cls || 'active';
      return Object.assign({ tree: root, marks: m, emarks: edgeMarks(path.concat(cur ? [cur.id] : []), 'cmp'), labels }, extra);
    };
    let node = root;
    F.push(snap(node, 'active', { line: 2, vars: { p, q, node: node.v }, msg: `We want the lowest node that has both <b>${p}</b> and <b>${q}</b> under it (or is one of them). Start at the root, <b>${node.v}</b>.` }));
    while (node) {
      if (p < node.v && q < node.v) {
        F.push(snap(node, 'active', { line: ln(LCA_CODE, 'q->val < node->val'), vars: { p, q, node: node.v }, msg: `${p} and ${q} are both smaller than ${node.v}, so both live in the <b>left</b> part.` }));
        path.push(node.id); node = node.l;
        F.push(snap(node, 'active', { line: ln(LCA_CODE, 'node = node->left'), vars: { p, q, node: node.v }, msg: `Move left to <b>${node.v}</b>.` }));
      } else if (p > node.v && q > node.v) {
        F.push(snap(node, 'active', { line: ln(LCA_CODE, 'q->val > node->val'), vars: { p, q, node: node.v }, msg: `${p} and ${q} are both bigger than ${node.v}, so both live in the <b>right</b> part.` }));
        path.push(node.id); node = node.r;
        F.push(snap(node, 'active', { line: ln(LCA_CODE, 'node = node->right'), vars: { p, q, node: node.v }, msg: `Move right to <b>${node.v}</b>.` }));
      } else {
        const why = node.v === p || node.v === q ? `${node.v} is one of the two nodes itself${p === q ? '' : ', and the other is below it'}` : `${Math.min(p, q)} is smaller and ${Math.max(p, q)} is bigger: they <b>split</b> here`;
        F.push(snap(node, 'done', { line: [ln(LCA_CODE, 'return node;'), ln(LCA_CODE, 'return node;') - 1], vars: { p, q, node: node.v, answer: node.v }, msg: `At ${node.v}: ${why}. The lowest common ancestor is <b>${node.v}</b>.`, wait: 1.5 }));
        return F;
      }
    }
    return F;
  }
  function lcaParse(v) {
    const root = parseLevel(v.tree, { maxLevels: 5 });
    checkBST(root);
    const p = V.parseInt1(v.p, 'p', -99, 99), q = V.parseInt1(v.q, 'q', -99, 99);
    const vals = all(root).map((n) => n.v);
    if (!vals.includes(p)) throw new Error(`${p} is not in the tree. p must be one of: ${vals.join(', ')}`);
    if (!vals.includes(q)) throw new Error(`${q} is not in the tree. q must be one of: ${vals.join(', ')}`);
    return { root, p, q };
  }

  DSA.problem({
    slug: 'lca-bst', cat: 'trees', n: 7,
    title: 'Lowest Common Ancestor of a BST', diff: 'Medium', pattern: 'BST order: follow both values down', chapter: 'trees',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>You get a <b>binary search tree</b> (left side smaller, right side bigger) and two of its nodes, p and q. Find their <b>lowest common ancestor</b>: the deepest node that has both p and q in its subtree.</p>
<p>A node counts as being in its own subtree, so if p sits above q, the answer is p.</p>`,
        visual(stage) {
          const t = T('8, 3, 12, 1, 6, 10, 14, null, null, 4, 7');
          DSA.scene(stage, {
            build: () => [
              { tree: t, marks: { t9: 'purple', t10: 'purple' }, labels: { t9: 'p', t10: 'q' }, msg: 'p = 4 and q = 7. Which nodes have both of them underneath?' },
              { tree: t, marks: { t9: 'purple', t10: 'purple', t0: 'cmp', t1: 'cmp', t4: 'cmp' }, labels: { t9: 'p', t10: 'q' }, msg: '8, 3 and 6 all have both below them: these are <b>common ancestors</b>.' },
              { tree: t, marks: { t9: 'purple', t10: 'purple', t4: 'done' }, labels: { t9: 'p', t10: 'q' }, msg: 'The <b>lowest</b> (deepest) one is <b>6</b>. That is the answer.' },
            ],
            view: treeV(),
          });
        },
      },
      {
        title: 'The slow way: find both paths and compare', tag: 'Idea',
        text: `<p>Ignore the BST order: search the whole tree for p and for q, write down the path from the root to each, then walk both paths together until they split.</p>
<p>Searching a tree without using its order can visit every node: <b>O(n)</b> time, plus O(n) memory for the paths. The BST order lets us do better.</p>`,
        visual(stage) {
          const t = T('8, 3, 12, 1, 6, 10, 14, null, null, 4, 7');
          DSA.scene(stage, {
            speed: 1500,
            build: () => [
              { tree: t, marks: { t0: 'cmp', t1: 'cmp', t4: 'cmp', t9: 'purple' }, emarks: { t1: 'cmp', t4: 'cmp', t9: 'cmp' }, msg: 'Path to p = 4: 8 → 3 → 6 → 4.' },
              { tree: t, marks: { t0: 'cmp', t1: 'cmp', t4: 'cmp', t10: 'purple' }, emarks: { t1: 'cmp', t4: 'cmp', t10: 'cmp' }, msg: 'Path to q = 7: 8 → 3 → 6 → 7.' },
              { tree: t, marks: { t0: 'done', t1: 'done', t4: 'done', t9: 'no', t10: 'no' }, msg: 'The paths agree on 8, 3, 6 and split after 6. Answer 6, but we needed two searches and two lists.' },
            ],
            view: treeV(),
          });
        },
      },
      {
        title: 'The key idea: let the values point the way', tag: 'Analogy',
        text: `<p>Two friends walk down a road that keeps forking. At each fork a sign says "smaller numbers left, bigger numbers right". You walk with them while <b>both</b> turn the same way. The moment they would turn <b>different ways</b>, that fork is the spot.</p>
<p>In code: both smaller → go left. Both bigger → go right. Otherwise → this node is the answer. One walk down: <b>O(h)</b> time, <b>O(1)</b> space.</p>`,
        visual(stage) {
          const t = T('8, 3, 12, 1, 6, 10, 14, null, null, 4, 7');
          const L = { t9: 'p', t10: 'q' };
          DSA.scene(stage, {
            speed: 1500,
            build: () => [
              { tree: t, marks: { t9: 'purple', t10: 'purple', t0: 'active' }, labels: L, msg: 'At 8: 4 and 7 are both smaller → go <b>left</b>.' },
              { tree: t, marks: { t9: 'purple', t10: 'purple', t0: 'cmp', t1: 'active' }, emarks: { t1: 'cmp' }, labels: L, msg: 'At 3: 4 and 7 are both bigger → go <b>right</b>.' },
              { tree: t, marks: { t9: 'purple', t10: 'purple', t0: 'cmp', t1: 'cmp', t4: 'done' }, emarks: { t1: 'cmp', t4: 'cmp' }, labels: L, msg: 'At 6: 4 is smaller, 7 is bigger. They split → answer <b>6</b>.' },
            ],
            view: treeV(),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>Start at the root and loop:</p>
<ol><li>p and q both smaller → go left.</li><li>Both bigger → go right.</li><li>Otherwise → return this node.</li></ol>
<p>Pick any two values from the tree for p and q.</p>`,
        visual(stage) {
          V.player(stage, {
            code: LCA_CODE, codeTitle: 'lca_bst.cpp',
            inputs: [{ name: 'tree', label: 'BST', value: '8, 3, 12, 1, 6, 10, 14, null, null, 4, 7' }, { name: 'p', label: 'p', value: '4', small: true }, { name: 'q', label: 'q', value: '7', small: true }],
            hint: 'The tree must be a binary search tree, written level by level (null = empty spot).',
            parse: lcaParse,
            build: (d) => lcaFrames(d.root, d.p, d.q),
            view: treeV(),
            legend: [['purple', 'p and q'], ['active', 'current node'], ['cmp', 'path so far'], ['done', 'answer']],
            random: () => {
              const t = randomBSTObj(7 + Math.floor(Math.random() * 4), 4);
              const vals = all(t).map((n) => n.v);
              const a = vals[Math.floor(Math.random() * vals.length)];
              let b = vals[Math.floor(Math.random() * vals.length)];
              if (b === a) b = vals[(vals.indexOf(a) + 1) % vals.length];
              return { tree: toLevel(t), p: String(a), q: String(b) };
            },
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'Time and space of the loop solution? (h = height)', options: ['O(n) time, O(n) space', 'O(h) time, O(1) space', 'O(log n) time always', 'O(n²) time'], answer: 1, why: 'We walk one path from the root downward and keep one pointer. h is about log n for a balanced BST but can be n for a skinny one.' },
          { q: 'At node 10, p = 10 and q = 13 (13 is in 10\'s right side). What happens?', options: ['Go right', 'Go left', 'Return 10', 'Return nullptr'], answer: 2, why: 'p is neither smaller nor bigger than 10 (it equals it), so we fall into the else: 10 is the answer.' },
          { q: 'Does this trick work on a plain binary tree (not a BST)?', options: ['Yes', 'No, without the ordering we cannot tell which side p and q are on', 'Only if balanced', 'Only for leaves'], answer: 1, why: 'The left/right decision depends on the BST rule. A general tree needs a different O(n) recursion.' },
        ],
      },
    ],
  });

  /* ===================== 8. Binary Tree Level Order Traversal ===================== */
  const LVL_CODE = `
vector<vector<int>> levelOrder(TreeNode* root) {
    vector<vector<int>> result;
    if (root == nullptr) return result;
    queue<TreeNode*> q;
    q.push(root);
    while (!q.empty()) {
        int count = q.size();            // how many nodes on this level
        vector<int> level;
        for (int i = 0; i < count; i++) {
            TreeNode* node = q.front(); q.pop();
            level.push_back(node->val);
            if (node->left)  q.push(node->left);    // the next level joins
            if (node->right) q.push(node->right);   // at the back
        }
        result.push_back(level);         // this row is finished
    }
    return result;
}`;
  const RSV_CODE = `
vector<int> rightSideView(TreeNode* root) {
    vector<int> answer;
    if (root == nullptr) return answer;
    queue<TreeNode*> q;
    q.push(root);
    while (!q.empty()) {
        int count = q.size();            // nodes on this level
        for (int i = 0; i < count; i++) {
            TreeNode* node = q.front(); q.pop();
            if (i == count - 1)          // the last one on the level
                answer.push_back(node->val);   // is the one you can see
            if (node->left)  q.push(node->left);
            if (node->right) q.push(node->right);
        }
    }
    return answer;
}`;
  const rowsStr = (rows) => '[' + rows.map((r) => '[' + r.join(',') + ']').join(', ') + ']';
  function levelFrames(root, rightView) {
    const F = [], q = [root], fin = [], result = [];
    const code = rightView ? RSV_CODE : LVL_CODE;
    const labels = {};
    const key = rightView ? 'answer' : 'result';
    const show = () => (rightView ? '[' + result.join(', ') + ']' : rowsStr(result));
    const snap = (cur, extra) => {
      const m = marksFor(fin, rightView ? 'dim' : 'done', marksFor(q.map((n) => n.id), 'cmp'));
      Object.keys(labels).forEach((id) => (m[id] = 'purple'));
      if (cur) m[cur.id] = 'active';
      return Object.assign({ tree: root, marks: m, labels: Object.assign({}, labels), row: q.map((n) => n.v), rowIds: q.map((n) => n.id), rowMarks: {} }, extra);
    };
    F.push(snap(null, { line: ln(code, 'q.push(root)'), vars: { [key]: '[]' }, msg: `Put the root <b>${root.v}</b> into the queue. The queue holds the nodes waiting to be visited.` }));
    let lvl = 0;
    while (q.length) {
      const count = q.length;
      const level = [];
      F.push(snap(null, { line: ln(code, 'int count = q.size()'), vars: { level: lvl, count, [key]: show() }, rowMarks: Object.fromEntries(q.map((_, i) => [i, 'active'])), msg: `Level ${lvl}: the queue holds exactly <b>${count}</b> node${count === 1 ? '' : 's'}, and that is this whole level. We will take out exactly ${count}.` }));
      for (let i = 0; i < count; i++) {
        const nd = q.shift();
        level.push(nd.v);
        const last = i === count - 1;
        if (rightView && last) { result.push(nd.v); labels[nd.id] = 'seen'; }
        const kids = [nd.l, nd.r].filter(Boolean);
        kids.forEach((k) => q.push(k));
        const kidTxt = kids.length ? ` Add ${kids.map((k) => '<b>' + k.v + '</b>').join(' and ')} to the back of the queue.` : ' No children to add.';
        let msg;
        if (rightView) msg = last ? `Take <b>${nd.v}</b>: it is the <b>last</b> node of level ${lvl}, so it is the one you see from the right. Add it to the answer.${kidTxt}` : `Take <b>${nd.v}</b> (node ${i + 1} of ${count}). Not the last on this level, so it hides behind.${kidTxt}`;
        else msg = `Take <b>${nd.v}</b> from the front and add it to this level's row.${kidTxt}`;
        F.push(snap(nd, { line: rightView ? (last ? [ln(code, 'answer.push_back'), ln(code, 'if (i == count - 1)')] : ln(code, 'q.front()')) : [ln(code, 'level.push_back'), ln(code, 'q.front()')], vars: { level: lvl, i, count, [rightView ? 'answer' : 'level row']: rightView ? show() : '[' + level.join(',') + ']' }, msg }));
        fin.push(nd.id);
      }
      if (!rightView) {
        result.push(level);
        F.push(snap(null, { line: ln(code, 'result.push_back(level)'), vars: { level: lvl, result: rowsStr(result) }, msg: `Level ${lvl} is done: add <b>[${level.join(', ')}]</b> to the result.${q.length ? ' The queue now holds exactly the next level.' : ''}` }));
      }
      lvl++;
    }
    F.push(snap(null, { line: ln(code, rightView ? 'return answer;' : 'return result;'), vars: { [key]: show() }, msg: `The queue is empty, so we stop. ${rightView ? 'From the right side you see' : 'Level by level, the tree reads'} <b>${show()}</b>.` }));
    return F;
  }

  DSA.problem({
    slug: 'level-order', cat: 'trees', n: 8,
    title: 'Binary Tree Level Order Traversal', diff: 'Medium', pattern: 'BFS with a queue, one level at a time', chapter: 'trees',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>Return the values of a binary tree <b>level by level</b>: top to bottom, and left to right within each level. Each level is its own list.</p>
<p>Example: root 5 with children 2 and 8, and 8 has a child 6 → <b>[[5], [2, 8], [6]]</b>.</p>`,
        visual(stage) {
          const t = T('5, 2, 8, null, null, 6');
          DSA.scene(stage, {
            build: () => [
              { tree: t, marks: { t0: 'active' }, labels: { t0: 'level 0' }, msg: 'Level 0: <b>[5]</b>' },
              { tree: t, marks: { t0: 'done', t1: 'active', t2: 'active' }, labels: { t1: 'level 1' }, msg: 'Level 1: <b>[2, 8]</b>' },
              { tree: t, marks: { t0: 'done', t1: 'done', t2: 'done', t5: 'active' }, labels: { t5: 'level 2' }, msg: 'Level 2: <b>[6]</b>. Answer: <b>[[5], [2, 8], [6]]</b>.' },
            ],
            view: treeV(),
          });
        },
      },
      {
        title: 'The slow way: one full search per level', tag: 'Idea',
        text: `<p>You could run a depth-first search once for level 0, again for level 1, again for level 2, each time keeping only the nodes at that depth.</p>
<p>Every search walks the whole tree, and there are h levels: <b>O(n × h)</b>, which is O(n²) for a skinny tree.</p>`,
        visual(stage) {
          const t = T('5, 2, 8, 1, null, 6, 9');
          const ids = all(t).map((n) => n.id);
          const lv = [['t0'], ['t1', 't2'], ['t3', 't5', 't6']];
          DSA.scene(stage, {
            speed: 1300,
            build: () => lv.map((L, k) => ({ tree: t, marks: marksFor(ids, 'cmp', marksFor(L, 'done')), vars: { level: k, 'nodes walked': (k + 1) * ids.length }, msg: `Collect level ${k}: walk all ${ids.length} nodes, keep only the green ones.` })),
            view: treeV(),
          });
        },
      },
      {
        title: 'The key idea: a queue, and count each level', tag: 'Analogy',
        text: `<p>Think of boarding a plane by groups. While one group boards, each person calls their kids to line up behind, ready for the <b>next</b> group.</p>
<p>A <b>queue</b> does exactly that: take nodes from the front, add their children at the back. To know where a level ends, read the queue's size <b>before</b> starting the level: that many nodes are exactly this level. Each node goes in and out once: <b>O(n)</b>.</p>`,
        visual(stage) {
          const t = T('5, 2, 8, 1, null, 6, 9');
          DSA.scene(stage, {
            speed: 1500,
            build: () => [
              { tree: t, marks: { t0: 'cmp' }, row: [5], rowIds: ['t0'], msg: 'Queue: [5]. Size 1 → level 0 has 1 node.' },
              { tree: t, marks: { t0: 'done', t1: 'cmp', t2: 'cmp' }, row: [2, 8], rowIds: ['t1', 't2'], msg: 'Took 5, added 2 and 8. Size 2 → level 1 has 2 nodes.' },
              { tree: t, marks: { t0: 'done', t1: 'done', t2: 'done', t3: 'cmp', t5: 'cmp', t6: 'cmp' }, row: [1, 6, 9], rowIds: ['t3', 't5', 't6'], msg: 'Took 2 and 8, added 1, 6, 9. Size 3 → level 2 has 3 nodes.' },
            ],
            view: treeRowView('queue (front → back)'),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>Repeat while the queue is not empty:</p>
<ol><li><code>count = q.size()</code>: the size of this level.</li><li>Take out exactly <code>count</code> nodes, write down their values, and add their children to the back.</li><li>Save the finished row.</li></ol>`,
        visual(stage) {
          V.player(stage, {
            code: LVL_CODE, codeTitle: 'level_order.cpp',
            inputs: [{ name: 'tree', label: 'tree', value: '4, 9, 2, 3, null, 7, 1, null, null, 8' }],
            hint: treeHint,
            parse: (v) => ({ root: parseLevel(v.tree, { maxLevels: 5 }) }),
            build: (d) => levelFrames(d.root, false),
            view: treeRowView('queue (front → back)'),
            legend: [['active', 'taken from the queue'], ['cmp', 'waiting in the queue'], ['done', 'written down']],
            random: () => ({ tree: randomTree(5 + Math.floor(Math.random() * 6), 1, 30, 4) }),
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'Time and extra space? (w = widest level)', options: ['O(n) time, O(w) space', 'O(n log n) time, O(1) space', 'O(n²) time, O(n) space', 'O(h) time, O(h) space'], answer: 0, why: 'Each node is pushed and popped once. The queue holds about one level at a time, up to n/2 nodes for a full tree.' },
          { q: 'Why save q.size() BEFORE the inner loop?', options: ['It is faster', 'Children are added during the loop, so the size changes; the saved count marks where this level ends', 'C++ requires it', 'To skip the root'], answer: 1, why: 'If we used q.size() live, we would keep pulling the next level\'s nodes into the current row.' },
          { q: 'Which data structure makes this a breadth-first search?', options: ['Stack', 'Queue', 'Hash set', 'Heap'], answer: 1, why: 'First in, first out: higher nodes are always processed before their children.' },
        ],
      },
    ],
  });

  /* ===================== 9. Binary Tree Right Side View ===================== */
  DSA.problem({
    slug: 'right-side-view', cat: 'trees', n: 9,
    title: 'Binary Tree Right Side View', diff: 'Medium', pattern: 'BFS: last node of each level', chapter: 'trees',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>Imagine standing to the <b>right</b> of a binary tree and looking at it. On each level you see only the <b>rightmost</b> node; the others hide behind it. Return what you see, top to bottom.</p>
<p>Example: root 1, children 2 and 3, and 2 has a left child 5 → you see <b>[1, 3, 5]</b>. 5 is on the left side, but nothing blocks it on its level.</p>`,
        visual(stage) {
          const t = T('1, 2, 3, 5');
          DSA.scene(stage, {
            build: () => [
              { tree: t, msg: 'Stand on the right and look left. 👀' },
              { tree: t, marks: { t0: 'purple', t2: 'purple', t1: 'dim' }, labels: { t0: 'seen', t2: 'seen' }, msg: 'Level 0: you see 1. Level 1: 3 hides 2.' },
              { tree: t, marks: { t0: 'purple', t2: 'purple', t1: 'dim', t3: 'purple' }, labels: { t0: 'seen', t2: 'seen', t3: 'seen' }, msg: 'Level 2: only 5 is there, so you see it. Answer: <b>[1, 3, 5]</b>.' },
            ],
            view: treeV(),
          });
        },
      },
      {
        title: 'The tempting shortcut: just keep going right', tag: 'Idea',
        text: `<p>It is tempting to start at the root and follow <code>right</code> pointers. <b>That is wrong</b> whenever the left side is deeper: its lower nodes are visible too.</p>
<p>A correct but wasteful way is to build the full level-order lists and take the last value of each. That is O(n) time but stores every value. We only need to keep one per level.</p>`,
        visual(stage) {
          const t = T('1, 2, 3, 5');
          DSA.scene(stage, {
            speed: 1500,
            build: () => [
              { tree: t, marks: { t0: 'active' }, msg: 'Follow right pointers from 1…' },
              { tree: t, marks: { t0: 'done', t2: 'active' }, emarks: { t2: 'active' }, msg: '…to 3. 3 has no right child, so we stop with [1, 3].' },
              { tree: t, marks: { t0: 'done', t2: 'done', t3: 'no' }, msg: 'But 5 is visible from the right too! The shortcut <b>missed it</b>.' },
            ],
            view: treeV(),
          });
        },
      },
      {
        title: 'The key idea: level by level, keep the last', tag: 'Analogy',
        text: `<p>Think of rows in a theater seen from the right-hand aisle: in each row you see only the person <b>closest to you</b>, the last one in the row.</p>
<p>Do the level-order walk with a queue (left child first, then right). On each level, the <b>last node taken out</b> is the rightmost one. Add only that to the answer. <b>O(n)</b> time.</p>`,
        visual(stage) {
          const t = T('1, 2, 3, 5, null, null, 4, 6');
          DSA.scene(stage, {
            speed: 1500,
            build: () => [
              { tree: t, marks: { t0: 'purple' }, labels: { t0: 'seen' }, row: [2, 3], rowIds: ['t1', 't2'], msg: 'Level 0 has only 1, so it is the last: seen.' },
              { tree: t, marks: { t0: 'purple', t1: 'dim', t2: 'purple' }, labels: { t0: 'seen', t2: 'seen' }, row: [5, 4], rowIds: ['t3', 't6'], msg: 'Level 1: 2, then 3. The last is 3: seen.' },
              { tree: t, marks: { t0: 'purple', t1: 'dim', t2: 'purple', t3: 'dim', t6: 'purple' }, labels: { t0: 'seen', t2: 'seen', t6: 'seen' }, row: [6], rowIds: ['t7'], msg: 'Level 2: 5, then 4. The last is 4: seen.' },
              { tree: t, marks: { t0: 'purple', t1: 'dim', t2: 'purple', t3: 'dim', t6: 'purple', t7: 'purple' }, labels: { t0: 'seen', t2: 'seen', t6: 'seen', t7: 'seen' }, row: [], rowIds: [], msg: 'Level 3: only 6. Answer: <b>[1, 3, 4, 6]</b>.' },
            ],
            view: treeRowView('queue (front → back)'),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>The same queue loop as level order. The only change: when <code>i == count - 1</code> (the last node of the level), add its value to the answer.</p>
<p>Try a tree whose left side is deeper than its right side.</p>`,
        visual(stage) {
          V.player(stage, {
            code: RSV_CODE, codeTitle: 'right_side_view.cpp',
            inputs: [{ name: 'tree', label: 'tree', value: '6, 2, 9, 1, 4, null, 7, 3, null, 5' }],
            hint: treeHint,
            parse: (v) => ({ root: parseLevel(v.tree, { maxLevels: 5 }) }),
            build: (d) => levelFrames(d.root, true),
            view: treeRowView('queue (front → back)'),
            legend: [['active', 'taken from the queue'], ['cmp', 'waiting in the queue'], ['purple', 'seen from the right'], ['dim', 'hidden']],
            random: () => ({ tree: randomTree(5 + Math.floor(Math.random() * 6), 1, 30, 5) }),
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'Time and extra space?', options: ['O(n) time, O(w) space (w = widest level)', 'O(h) time, O(1) space', 'O(n log n) time', 'O(n²) time'], answer: 0, why: 'Every node goes through the queue once; the queue holds up to one level.' },
          { q: 'If we pushed the RIGHT child before the LEFT child, which node of each level should we keep?', options: ['Still the last one', 'The first one (i == 0)', 'The middle one', 'None, it breaks'], answer: 1, why: 'With right-first order, the rightmost node comes out first on each level.' },
          { q: 'Can a node in the root\'s LEFT subtree be in the answer?', options: ['Never', 'Yes, if the left side is deeper than the right side', 'Only the left child of the root', 'Only leaves'], answer: 1, why: 'On levels the right subtree doesn\'t reach, the rightmost node comes from the left subtree.' },
        ],
      },
    ],
  });

  /* ===================== 10. Count Good Nodes in Binary Tree ===================== */
  const GOOD_CODE = `
int dfs(TreeNode* node, int maxSoFar) {
    if (node == nullptr) return 0;
    int good = 0;
    if (node->val >= maxSoFar) good = 1;     // nothing above me is bigger
    maxSoFar = max(maxSoFar, node->val);     // update it for my children
    good += dfs(node->left, maxSoFar);
    good += dfs(node->right, maxSoFar);
    return good;
}

int goodNodes(TreeNode* root) {
    return dfs(root, root->val);
}`;
  function goodFrames(root) {
    const F = [], stack = [], res = {}, labels = {};
    let total = 0;
    const snap = (cur, cls, extra) => {
      const m = Object.assign(marksFor(stack, 'cmp'), res);
      if (cur) m[cur.id] = cls || 'active';
      return Object.assign({ tree: root, marks: m, emarks: edgeMarks(stack, 'cmp'), labels: Object.assign({}, labels) }, extra);
    };
    F.push(snap(null, null, { line: ln(GOOD_CODE, 'return dfs(root, root->val)'), vars: { good: 0 }, msg: 'Walk down from the root, carrying <b>the biggest value seen on the way</b>. A node is good if it is at least that big.' }));
    (function go(nd, mx) {
      stack.push(nd.id);
      labels[nd.id] = 'max ' + mx;
      F.push(snap(nd, 'active', { line: 1, vars: { node: nd.v, maxSoFar: mx, good: total }, msg: `Visit <b>${nd.v}</b>. The biggest value above it is <b>${mx}</b>.` }));
      const ok = nd.v >= mx;
      if (ok) total++;
      res[nd.id] = ok ? 'done' : 'no';
      F.push(snap(nd, ok ? 'done' : 'no', { line: ln(GOOD_CODE, 'node->val >= maxSoFar'), vars: { node: nd.v, maxSoFar: mx, good: total }, msg: ok ? `${nd.v} ≥ ${mx}: nothing above it is bigger. <b>Good node!</b>` : `${nd.v} &lt; ${mx}: a bigger value sits above it. Not good.` }));
      const m2 = Math.max(mx, nd.v);
      delete labels[nd.id];
      if (nd.l || nd.r) F.push(snap(nd, ok ? 'done' : 'no', { line: ln(GOOD_CODE, 'maxSoFar = max'), vars: { node: nd.v, maxSoFar: m2, good: total }, msg: `Pass max = <b>${m2}</b> down to ${nd.v}'s children.` }));
      if (nd.l) go(nd.l, m2);
      if (nd.r) go(nd.r, m2);
      stack.pop();
    })(root, root.v);
    F.push(snap(null, null, { line: ln(GOOD_CODE, 'return good;'), vars: { answer: total }, msg: `All nodes visited. There are <b>${total}</b> good nodes (green).` }));
    return F;
  }

  DSA.problem({
    slug: 'count-good-nodes', cat: 'trees', n: 10,
    title: 'Count Good Nodes in Binary Tree', diff: 'Medium', pattern: 'DFS carrying the max so far', chapter: 'trees',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>A node is <b>good</b> if, on the path from the root down to it, <b>no node has a bigger value</b>. Count the good nodes.</p>
<p>The root is always good (nothing is above it). Example: root 5, left child 3, right child 8 → 5 and 8 are good, 3 is not (5 is bigger) → <b>2</b>.</p>`,
        visual(stage) {
          const t = T('5, 3, 8, 6, 1, 7, 9');
          DSA.scene(stage, {
            build: () => [
              { tree: t, marks: { t0: 'done' }, msg: 'The root 5 is always good.' },
              { tree: t, marks: { t0: 'done', t1: 'no', t2: 'done' }, msg: '3 has 5 above it → not good. 8 ≥ 5 → good.' },
              { tree: t, marks: { t0: 'done', t1: 'no', t2: 'done', t3: 'done', t4: 'no', t5: 'no', t6: 'done' }, msg: 'Path 5 → 3 → 6: 6 is the biggest → good. 1: no. 7 has 8 above → no. 9: good. Total: <b>4</b>.' },
            ],
            view: treeV(),
          });
        },
      },
      {
        title: 'The slow way: look back up for every node', tag: 'Idea',
        text: `<p>For each node, walk the path from the root down to it again and check whether anything on it is bigger.</p>
<p>Each check costs up to h steps, for n nodes: <b>O(n × h)</b>, which is O(n²) for a skinny tree.</p>`,
        visual(stage) {
          const t = T('5, 3, 8, 6, 1, 7, 9');
          const checks = [['t3', ['t0', 't1', 't3'], true], ['t4', ['t0', 't1', 't4'], false], ['t5', ['t0', 't2', 't5'], false]];
          DSA.scene(stage, {
            speed: 1300,
            build: () => checks.map(([id, p, ok], k) => ({ tree: t, marks: marksFor(p, 'cmp', { [id]: ok ? 'done' : 'no' }), emarks: edgeMarks(p, 'cmp'), vars: { 'path nodes re-read': 3 * (k + 1) }, msg: `Check ${findId(t, id).v}: re-read the path ${p.map((x) => findId(t, x).v).join(' → ')}. ${ok ? 'Nothing bigger → good.' : 'Something bigger → not good.'}` })),
            view: treeV(),
          });
        },
      },
      {
        title: 'The key idea: carry the highest point with you', tag: 'Analogy',
        text: `<p>Picture hiking down a branching trail with a note saying <b>the highest altitude so far</b>. At each spot you compare it with your note: if it is at least as high, it is a good viewpoint.</p>
<p>So pass <code>maxSoFar</code> down as a parameter. Each node compares once, updates the max, and passes it to its children. One visit per node: <b>O(n)</b>.</p>`,
        visual(stage) {
          const t = T('5, 3, 8, 6, 1, 7, 9');
          DSA.scene(stage, {
            speed: 1400,
            build: () => [
              { tree: t, marks: { t0: 'done' }, labels: { t1: 'max 5', t2: 'max 5' }, msg: 'Root 5 is good. Both children receive max = 5.' },
              { tree: t, marks: { t0: 'done', t1: 'no' }, labels: { t3: 'max 5', t4: 'max 5' }, msg: '3 &lt; 5: not good. Max stays 5 for its children.' },
              { tree: t, marks: { t0: 'done', t1: 'no', t3: 'done', t4: 'no' }, msg: '6 ≥ 5 → good. 1 &lt; 5 → not good.' },
              { tree: t, marks: { t0: 'done', t1: 'no', t3: 'done', t4: 'no', t2: 'done' }, labels: { t5: 'max 8', t6: 'max 8' }, msg: '8 ≥ 5 → good, and now max = 8 for its children.' },
              { tree: t, marks: { t0: 'done', t1: 'no', t3: 'done', t4: 'no', t2: 'done', t5: 'no', t6: 'done' }, msg: '7 &lt; 8 → no. 9 ≥ 8 → good. Total <b>4</b>.' },
            ],
            view: treeV(),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p><code>dfs(node, maxSoFar)</code>:</p>
<ol><li>The node is good if <code>node->val >= maxSoFar</code>.</li><li>Update <code>maxSoFar</code>.</li><li>Add the counts from both children.</li></ol>
<p>The small label above the current node shows the max it received.</p>`,
        visual(stage) {
          V.player(stage, {
            code: GOOD_CODE, codeTitle: 'good_nodes.cpp',
            inputs: [{ name: 'tree', label: 'tree', value: '4, 2, 6, 5, 1, 3, 8, null, 9' }],
            hint: treeHint,
            parse: (v) => ({ root: parseLevel(v.tree) }),
            build: (d) => goodFrames(d.root),
            view: treeV(),
            legend: [['active', 'visiting'], ['cmp', 'on the current path'], ['done', 'good node'], ['no', 'not good']],
            random: () => ({ tree: randomTree(5 + Math.floor(Math.random() * 6), 1, 12, 4) }),
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'Time and extra space?', options: ['O(n) time, O(h) space', 'O(n²) time, O(1) space', 'O(n log n) time, O(n) space', 'O(h) time, O(1) space'], answer: 0, why: 'One DFS visit per node; the call stack is at most the height h.' },
          { q: 'Path 3 → 7 → 7. Is the last 7 good?', options: ['Yes, because the rule uses ≥ (equal is fine)', 'No, 7 is not bigger than 7', 'Only if it is a leaf', 'It depends on its children'], answer: 0, why: 'Good means nothing above is BIGGER. An equal value doesn\'t block it, so we use >=.' },
          { q: 'Why pass maxSoFar as a parameter instead of one global variable?', options: ['Globals are slow', 'Each path has its own max; a parameter automatically "resets" when we go back up', 'C++ forbids globals', 'No reason'], answer: 1, why: 'The max for the right subtree must not include values from the left subtree. Passing by value keeps each path separate.' },
        ],
      },
    ],
  });

  /* ===================== 11. Validate Binary Search Tree ===================== */
  const VALID_CODE = `
bool valid(TreeNode* node, long lo, long hi) {
    if (node == nullptr) return true;          // empty spot: fine
    if (node->val <= lo || node->val >= hi)    // outside my allowed range?
        return false;
    return valid(node->left, lo, node->val) &&    // left: below me
           valid(node->right, node->val, hi);     // right: above me
}

bool isValidBST(TreeNode* root) {
    return valid(root, LONG_MIN, LONG_MAX);    // the root may be anything
}`;
  const inf = (x) => (x === -Infinity ? '−∞' : x === Infinity ? '∞' : x);
  function validFrames(root) {
    const F = [], stack = [], res = {}, badges = {};
    const snap = (cur, cls, extra) => {
      const m = Object.assign(marksFor(stack, 'cmp'), res);
      if (cur) m[cur.id] = cls || 'active';
      return Object.assign({ tree: root, marks: m, emarks: edgeMarks(stack, 'cmp'), badges: Object.assign({}, badges) }, extra);
    };
    F.push(snap(null, null, { line: ln(VALID_CODE, 'return valid(root'), vars: { lo: '−∞', hi: '∞' }, msg: 'Each node gets an <b>allowed range (lo, hi)</b> from its parent. The root may be anything: (−∞, ∞).' }));
    let bad = null;
    const go = (nd, lo, hi) => {
      stack.push(nd.id);
      badges[nd.id] = `(${inf(lo)}, ${inf(hi)})`;
      F.push(snap(nd, 'active', { line: 1, vars: { node: nd.v, lo: inf(lo), hi: inf(hi) }, msg: `Check <b>${nd.v}</b>: it must be strictly between ${inf(lo)} and ${inf(hi)}.` }));
      if (nd.v <= lo || nd.v >= hi) {
        res[nd.id] = 'no'; bad = nd;
        F.push(snap(nd, 'no', { line: [ln(VALID_CODE, 'node->val <= lo'), ln(VALID_CODE, 'return false;')], vars: { node: nd.v, lo: inf(lo), hi: inf(hi) }, msg: `${nd.v} is <b>not</b> inside (${inf(lo)}, ${inf(hi)}). ${nd.v <= lo ? `It must be bigger than ${lo}, because it sits on the right side of ${lo}.` : `It must be smaller than ${hi}, because it sits on the left side of ${hi}.`} Return <b>false</b>.`, wait: 1.6 }));
        stack.pop();
        return false;
      }
      res[nd.id] = 'done';
      F.push(snap(nd, 'done', { line: ln(VALID_CODE, 'node->val <= lo'), vars: { node: nd.v, lo: inf(lo), hi: inf(hi) }, msg: `${inf(lo)} &lt; ${nd.v} &lt; ${inf(hi)} ✔. Its left side must stay in (${inf(lo)}, ${nd.v}) and its right side in (${nd.v}, ${inf(hi)}).` }));
      if (nd.l && !go(nd.l, lo, nd.v)) { stack.pop(); return false; }
      if (nd.r && !go(nd.r, nd.v, hi)) { stack.pop(); return false; }
      stack.pop();
      return true;
    };
    const ok = go(root, -Infinity, Infinity);
    if (ok) F.push(snap(null, null, { line: ln(VALID_CODE, 'return valid(root'), vars: { answer: 'true' }, msg: 'Every node was inside its range. This <b>is</b> a valid BST: return <b>true</b>.' }));
    else F.push(snap(null, null, { line: ln(VALID_CODE, 'return valid(root'), vars: { answer: 'false' }, msg: `The false from ${bad.v} travels all the way up. Not a valid BST: return <b>false</b>.` }));
    return F;
  }

  DSA.problem({
    slug: 'validate-bst', cat: 'trees', n: 11,
    title: 'Validate Binary Search Tree', diff: 'Medium', pattern: 'DFS passing an allowed range down', chapter: 'trees',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>Check whether a binary tree is a valid <b>binary search tree</b>: for every node, <b>everything</b> in its left subtree is smaller and <b>everything</b> in its right subtree is bigger (no equal values).</p>
<p>Note the word "everything": it is not enough for a node's direct children to be in the right order.</p>`,
        visual(stage) {
          const t = T('8, 3, 12, 1, 6, 10, 14');
          DSA.scene(stage, {
            build: () => [
              { tree: t, marks: { t0: 'active', t1: 'cmp', t3: 'cmp', t4: 'cmp' }, msg: 'Everything left of 8 (3, 1, 6) is smaller. ✔' },
              { tree: t, marks: { t0: 'active', t2: 'cmp', t5: 'cmp', t6: 'cmp' }, msg: 'Everything right of 8 (12, 10, 14) is bigger. ✔' },
              { tree: t, marks: Object.fromEntries(all(t).map((n) => [n.id, 'done'])), msg: 'The same holds at 3 and at 12, so this is a <b>valid BST</b>.' },
            ],
            view: treeV(),
          });
        },
      },
      {
        title: 'The trap, and the slow fix', tag: 'Idea',
        text: `<p>A common mistake: only check each node against its two children. That misses a value that is fine for its parent but wrong for a <b>grandparent</b>.</p>
<p>A correct but slow fix: at every node, find the biggest value in its left subtree and the smallest in its right subtree. Each search walks a whole subtree: <b>O(n²)</b> for a skinny tree.</p>`,
        visual(stage) {
          const t = T('8, 3, 12, 1, 9');
          DSA.scene(stage, {
            speed: 1600,
            build: () => [
              { tree: t, marks: { t1: 'active', t3: 'done', t4: 'done' }, msg: 'At 3: left child 1 is smaller, right child 9 is bigger. Looks fine…' },
              { tree: t, marks: { t0: 'active', t1: 'done', t2: 'done' }, msg: 'At 8: children 3 and 12 are in order. Looks fine…' },
              { tree: t, marks: { t0: 'cmp', t4: 'no' }, emarks: { t1: 'cmp', t4: 'cmp' }, msg: 'But 9 sits in the <b>left</b> subtree of 8, and 9 &gt; 8. <b>Not a BST!</b> The child-only check missed it.' },
            ],
            view: treeV(),
          });
        },
      },
      {
        title: 'The key idea: hand each node a fence', tag: 'Analogy',
        text: `<p>Think of every node getting a <b>fence</b>: a lowest and highest value it may have. The root's fence is wide open: (−∞, ∞).</p>
<p>Going <b>left</b> from node X, the fence's top becomes X. Going <b>right</b>, its bottom becomes X. A node outside its fence breaks the rule. One visit per node: <b>O(n)</b>.</p>`,
        visual(stage) {
          const t = T('8, 3, 12, 1, 9');
          DSA.scene(stage, {
            speed: 1500,
            build: () => [
              { tree: t, marks: { t0: 'done' }, badges: { t0: '(−∞, ∞)' }, msg: '8 is inside (−∞, ∞). ✔' },
              { tree: t, marks: { t0: 'done', t1: 'done', t2: 'done' }, badges: { t0: '(−∞, ∞)', t1: '(−∞, 8)', t2: '(8, ∞)' }, msg: 'Left child 3 gets (−∞, 8); right child 12 gets (8, ∞). Both fit.' },
              { tree: t, marks: { t0: 'done', t1: 'done', t2: 'done', t3: 'done' }, badges: { t0: '(−∞, ∞)', t1: '(−∞, 8)', t2: '(8, ∞)', t3: '(−∞, 3)' }, msg: '1 gets (−∞, 3). Fits.' },
              { tree: t, marks: { t0: 'done', t1: 'done', t2: 'done', t3: 'done', t4: 'no' }, badges: { t0: '(−∞, ∞)', t1: '(−∞, 8)', t2: '(8, ∞)', t3: '(−∞, 3)', t4: '(3, 8)' }, msg: '9 gets (3, 8): it must be above 3 <b>and</b> below 8. 9 is outside → <b>false</b>.' },
            ],
            view: treeV(),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p><code>valid(node, lo, hi)</code> checks <code>lo &lt; node->val &lt; hi</code>, then calls:</p>
<ul><li>left child with <code>(lo, node->val)</code></li><li>right child with <code>(node->val, hi)</code></li></ul>
<p>The fence of each node is written under it. We use <code>long</code> limits so a node holding the largest int still fits.</p>`,
        visual(stage) {
          V.player(stage, {
            code: VALID_CODE, codeTitle: 'validate_bst.cpp',
            inputs: [{ name: 'tree', label: 'tree', value: '10, 5, 15, 2, 7, 12, 20, null, null, 6, 11' }],
            hint: treeHint,
            parse: (v) => ({ root: parseLevel(v.tree, { maxLevels: 5 }) }),
            build: (d) => validFrames(d.root),
            view: treeV(),
            legend: [['active', 'checking'], ['cmp', 'on the current path'], ['done', 'inside its fence'], ['no', 'breaks the rule']],
            random: () => {
              const t = randomBSTObj(6 + Math.floor(Math.random() * 5), 4);
              if (Math.random() < 0.55) { const ns = all(t).slice(1); const n = ns[Math.floor(Math.random() * ns.length)]; n.v = 1 + Math.floor(Math.random() * 50); }
              return { tree: toLevel(t) };
            },
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'Time and extra space?', options: ['O(n) time, O(h) space', 'O(n²) time, O(1) space', 'O(n log n) time, O(n) space', 'O(log n) time, O(1) space'], answer: 0, why: 'Each node is checked once; the recursion goes as deep as the tree is tall.' },
          { q: 'Node 9 is the right child of 3, and 3 is the left child of 8. What fence does 9 get?', options: ['(3, ∞)', '(−∞, 8)', '(3, 8)', '(8, ∞)'], answer: 2, why: 'Going left from 8 sets the top to 8; going right from 3 sets the bottom to 3.' },
          { q: 'Another O(n) way to validate a BST?', options: ['Sort the values', 'An in-order walk must give strictly increasing values', 'Check only leaves', 'BFS and compare siblings'], answer: 1, why: 'In-order visits a BST in sorted order, so just check that each value is bigger than the previous one.' },
        ],
      },
    ],
  });

  /* ===================== 12. Kth Smallest Element in a BST ===================== */
  const KTH_CODE = `
int kthSmallest(TreeNode* root, int k) {
    stack<TreeNode*> st;
    TreeNode* node = root;
    while (node != nullptr || !st.empty()) {
        while (node != nullptr) {      // slide as far left as possible
            st.push(node);
            node = node->left;
        }
        node = st.top(); st.pop();     // the next smallest value
        k--;
        if (k == 0) return node->val;  // that was the k-th one!
        node = node->right;            // then try its right side
    }
    return -1;
}`;
  function kthFrames(root, k0) {
    const F = [], st = [], seen = [];
    let node = root, k = k0;
    const snap = (cur, cls, extra) => {
      const m = Object.assign(marksFor(st.map((n) => n.id), 'cmp'), marksFor(seen, 'done'));
      if (cur) m[cur.id] = cls || 'active';
      const badges = {}; seen.forEach((id, i) => (badges[id] = '#' + (i + 1)));
      return Object.assign({ tree: root, marks: m, badges, row: st.map((n) => n.v), rowIds: st.map((n) => n.id), rowMarks: st.length ? { [st.length - 1]: 'active' } : {} }, extra);
    };
    F.push(snap(null, null, { line: [2, 3], vars: { k }, msg: `In-order (left, me, right) visits a BST from <b>smallest to biggest</b>. We do it with a stack and stop at number <b>${k0}</b>.` }));
    while (node || st.length) {
      while (node) {
        st.push(node);
        F.push(snap(node, 'active', { line: ln(KTH_CODE, 'st.push(node)'), vars: { k, node: node.v }, msg: `Push <b>${node.v}</b> and go left${node.l ? ` to ${node.l.v}` : ': there is nothing on the left'}.` }));
        node = node.l;
      }
      node = st.pop();
      seen.push(node.id);
      k--;
      F.push(snap(node, 'done', { line: [ln(KTH_CODE, 'node = st.top()'), ln(KTH_CODE, 'k--')], vars: { k, node: node.v }, msg: `Pop <b>${node.v}</b>: it is smallest value #${seen.length}. Now k = ${k}.` }));
      if (k === 0) {
        F.push(snap(node, 'purple', { line: ln(KTH_CODE, 'if (k == 0)'), vars: { k: 0, answer: node.v }, msg: `k reached 0, so <b>${node.v}</b> is the ${k0}${['st', 'nd', 'rd'][k0 - 1] || 'th'} smallest value. We stop early: the bigger values are never touched.`, wait: 1.5 }));
        return F;
      }
      node = node.r;
      F.push(snap(node, 'active', { line: ln(KTH_CODE, 'node = node->right'), vars: { k, node: node ? node.v : 'nullptr' }, msg: node ? `Move to its right child <b>${node.v}</b>; everything there comes next.` : `No right child. The next smallest is on top of the stack.` }));
    }
    return F;
  }
  function kthParse(v) {
    const root = parseLevel(v.tree, { maxLevels: 5 });
    checkBST(root);
    const n = all(root).length;
    const k = V.parseInt1(v.k, 'k', 1, n);
    return { root, k };
  }

  DSA.problem({
    slug: 'kth-smallest-bst', cat: 'trees', n: 12,
    title: 'Kth Smallest Element in a BST', diff: 'Medium', pattern: 'In-order walk with a stack, stop early', chapter: 'trees',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>Given a binary search tree and a number <b>k</b>, return the <b>k-th smallest</b> value in it (k = 1 means the smallest).</p>
<p>Example: a BST holding 2, 3, 4, 5, 7, 8 and k = 3 → <b>4</b>.</p>`,
        visual(stage) {
          const t = T('5, 3, 7, 2, 4, null, 8');
          DSA.scene(stage, {
            build: () => [
              { tree: t, msg: 'Sorted, these values are 2, 3, 4, 5, 7, 8. Which is 3rd?' },
              { tree: t, marks: { t3: 'done', t1: 'done' }, badges: { t3: '#1', t1: '#2' }, msg: '2 is #1, 3 is #2…' },
              { tree: t, marks: { t3: 'done', t1: 'done', t4: 'purple' }, badges: { t3: '#1', t1: '#2', t4: '#3' }, msg: '…and 4 is #3. Answer: <b>4</b>.' },
            ],
            view: treeV(),
          });
        },
      },
      {
        title: 'The slow way: list every value first', tag: 'Idea',
        text: `<p>Walk the whole tree, write every value into an array in sorted order, then return <code>arr[k - 1]</code>.</p>
<p>That costs <b>O(n)</b> time and <b>O(n)</b> extra memory even when k = 1. (Ignoring the BST rule and sorting would be O(n log n).) We only need the first k values.</p>`,
        visual(stage) {
          const t = T('5, 3, 7, 2, 4, null, 8');
          const order = [['t3', 2], ['t1', 3], ['t4', 4], ['t0', 5], ['t2', 7], ['t6', 8]];
          DSA.scene(stage, {
            speed: 900,
            build: () => order.map((_, i) => ({ tree: t, marks: marksFor(order.slice(0, i + 1).map((x) => x[0]), 'done'), row: order.slice(0, i + 1).map((x) => x[1]), rowIds: order.slice(0, i + 1).map((x) => x[0]), msg: `Copy ${order[i][1]} into the array.` })).concat([{ tree: t, marks: { t4: 'purple' }, row: order.map((x) => x[1]), rowIds: order.map((x) => x[0]), rowMarks: { 2: 'found', 3: 'dim', 4: 'dim', 5: 'dim' }, msg: 'arr[2] = 4. But 5, 7 and 8 were copied for nothing.' }]),
            view: treeRowView('array of all values'),
          });
        },
      },
      {
        title: 'The key idea: count while walking in order, then stop', tag: 'Analogy',
        text: `<p>Books on a shelf are already sorted left to right. To find the 3rd book, you don't copy the whole shelf; you <b>count from the left and stop at 3</b>.</p>
<p>In-order traversal of a BST visits values in sorted order. Do it with an explicit <b>stack</b> (slide left, pop, go right) and stop as soon as you have popped k values. Time <b>O(h + k)</b>, space <b>O(h)</b>.</p>`,
        visual(stage) {
          const t = T('5, 3, 7, 2, 4, null, 8');
          DSA.scene(stage, {
            speed: 1400,
            build: () => [
              { tree: t, marks: { t0: 'cmp', t1: 'cmp', t3: 'cmp' }, row: [5, 3, 2], rowIds: ['t0', 't1', 't3'], msg: 'Slide left, pushing 5, 3, 2.' },
              { tree: t, marks: { t0: 'cmp', t1: 'cmp', t3: 'done' }, badges: { t3: '#1' }, row: [5, 3], rowIds: ['t0', 't1'], msg: 'Pop 2: #1.' },
              { tree: t, marks: { t0: 'cmp', t1: 'done', t3: 'done' }, badges: { t3: '#1', t1: '#2' }, row: [5], rowIds: ['t0'], msg: 'Pop 3: #2. Then go to its right child 4.' },
              { tree: t, marks: { t0: 'cmp', t1: 'done', t3: 'done', t4: 'purple' }, badges: { t3: '#1', t1: '#2', t4: '#3' }, row: [5], rowIds: ['t0'], msg: 'Push 4, pop 4: <b>#3</b>. Stop! 5, 7, 8 are never visited.' },
            ],
            view: treeRowView('stack (bottom → top)'),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>Loop:</p>
<ol><li>Push nodes while going left.</li><li>Pop: that is the next smallest. Decrease k; if it is 0, return.</li><li>Move to the popped node's right child.</li></ol>
<p>The badge under each popped node is its rank (#1 = smallest).</p>`,
        visual(stage) {
          V.player(stage, {
            code: KTH_CODE, codeTitle: 'kth_smallest.cpp',
            inputs: [{ name: 'tree', label: 'BST', value: '20, 8, 30, 4, 12, 25, null, null, 6, 10, 15' }, { name: 'k', label: 'k', value: '5', small: true }],
            hint: 'The tree must be a binary search tree, written level by level (null = empty spot).',
            parse: kthParse,
            build: (d) => kthFrames(d.root, d.k),
            view: treeRowView('stack (bottom → top)'),
            legend: [['active', 'current node'], ['cmp', 'waiting on the stack'], ['done', 'popped (counted)'], ['purple', 'the answer']],
            random: () => { const t = randomBSTObj(6 + Math.floor(Math.random() * 5), 4); const n = all(t).length; return { tree: toLevel(t), k: String(1 + Math.floor(Math.random() * n)) }; },
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'Time and extra space of the stack solution? (h = height)', options: ['O(h + k) time, O(h) space', 'O(n log n) time, O(n) space', 'O(k) time, O(1) space', 'O(n²) time'], answer: 0, why: 'We slide down at most h nodes, then pop k values; the stack never holds more than one root-to-leaf path.' },
          { q: 'Why does in-order traversal give a BST\'s values in sorted order?', options: ['Luck', 'Left subtree (all smaller) comes first, then the node, then the right subtree (all bigger)', 'Because of the stack', 'It only works for balanced trees'], answer: 1, why: 'That is exactly the BST rule applied at every node.' },
          { q: 'What is the next smallest value right after popping node X?', options: ['Its parent, always', 'The leftmost node of X\'s right subtree (or the stack top if X has no right child)', 'X\'s left child', 'The root'], answer: 1, why: 'That is why the loop moves to node->right and then slides left again.' },
        ],
      },
    ],
  });

  /* ===================== 13. Construct Binary Tree from Preorder and Inorder ===================== */
  const BUILD_CODE = `
unordered_map<int, int> pos;   // value -> index in inorder
int pre = 0;                   // next unused spot in preorder

TreeNode* build(vector<int>& preorder, int lo, int hi) {
    if (lo > hi) return nullptr;              // no values in this range
    int val = preorder[pre++];                // next preorder value = root
    TreeNode* node = new TreeNode(val);
    int mid = pos[val];                       // where it sits in inorder
    node->left = build(preorder, lo, mid - 1);    // values left of it
    node->right = build(preorder, mid + 1, hi);   // values right of it
    return node;
}

TreeNode* buildTree(vector<int>& preorder, vector<int>& inorder) {
    for (int i = 0; i < inorder.size(); i++) pos[inorder[i]] = i;
    return build(preorder, 0, inorder.size() - 1);
}`;
  const buildView = (box) => combo(box, [
    { title: 'preorder (me, left, right)', make: (el) => V.arrayView(el, { cellW: 40, gap: 5 }), pick: (f) => ({ arr: f.preArr, marks: f.preMarks || {}, ptrs: f.prePtrs }) },
    { title: 'inorder (left, me, right)', make: (el) => V.arrayView(el, { cellW: 40, gap: 5 }), pick: (f) => ({ arr: f.inArr, marks: f.inMarks || {}, ptrs: f.inPtrs, range: f.inRange }) },
    { make: (el) => V.treeView(el, { maxWidth: 520, r: 20, minDepth: 2 }), pick: treePick },
  ]);
  function buildFrames(preorder, inorder) {
    const F = [], pos = {};
    inorder.forEach((v, i) => (pos[v] = i));
    let pre = 0, root = null;
    const placed = [];
    const snap = (cur, lo, hi, mid, extra) => {
      const preMarks = {}; for (let i = 0; i < pre; i++) preMarks[i] = 'done';
      const inMarks = {};
      inorder.forEach((v, i) => { if (placed.includes(v)) inMarks[i] = 'done'; else if (lo != null && (i < lo || i > hi)) inMarks[i] = 'dim'; });
      if (mid != null) { for (let i = lo; i < mid; i++) inMarks[i] = 'cmp'; for (let i = mid + 1; i <= hi; i++) inMarks[i] = 'purple'; inMarks[mid] = 'active'; }
      const tm = marksFor(placed.map((v) => 'v' + v), 'done');
      if (cur) tm['v' + cur] = 'active';
      return Object.assign({ tree: clone(root), marks: tm, preArr: preorder, preMarks, prePtrs: pre < preorder.length ? { pre } : {}, inArr: inorder, inMarks, inPtrs: mid != null ? { mid } : {}, inRange: lo != null && lo <= hi ? [lo, hi] : null }, extra);
    };
    F.push(snap(null, null, null, null, { line: ln(BUILD_CODE, 'pos[inorder[i]] = i'), vars: { pre: 0 }, msg: 'First, remember where each value sits in the inorder list (a hash map), so we can find it in O(1).' }));
    function go(lo, hi, parent, side) {
      if (lo > hi) {
        if (parent) F.push(snap(null, lo, hi, null, { line: ln(BUILD_CODE, 'if (lo > hi)'), vars: { pre, lo, hi }, msg: `Range [${lo}, ${hi}] is empty, so ${parent.v} gets no ${side} child (nullptr).`, wait: 0.7 }));
        return null;
      }
      const val = preorder[pre];
      F.push(snap(null, lo, hi, null, { line: ln(BUILD_CODE, 'int val = preorder[pre++]'), vars: { pre, lo, hi, val }, msg: `We need a tree for inorder[${lo}..${hi}]. The next preorder value, <b>${val}</b>, is its root (preorder always lists the root first).` }));
      pre++;
      const node = { id: 'v' + val, v: val, l: null, r: null };
      if (!parent) root = node; else parent[side === 'left' ? 'l' : 'r'] = node;
      placed.push(val);
      const mid = pos[val];
      F.push(snap(val, lo, hi, mid, { line: [ln(BUILD_CODE, 'int mid = pos[val]'), ln(BUILD_CODE, 'new TreeNode(val)')], vars: { pre, lo, hi, val, mid }, msg: `${val} sits at inorder index <b>${mid}</b>${parent ? ` (it is ${parent.v}'s ${side} child)` : ''}. Values left of it (${mid > lo ? inorder.slice(lo, mid).join(', ') : 'none'}) form its left side; values right of it (${mid < hi ? inorder.slice(mid + 1, hi + 1).join(', ') : 'none'}) form its right side.`, wait: 1.4 }));
      go(lo, mid - 1, node, 'left');
      go(mid + 1, hi, node, 'right');
      return node;
    }
    go(0, inorder.length - 1, null, null);
    F.push(snap(null, null, null, null, { line: ln(BUILD_CODE, 'return build(preorder'), vars: { result: toLevel(root) }, msg: `Every value is placed. The rebuilt tree, level by level: <b>${toLevel(root)}</b>.` }));
    return F;
  }
  function buildParse(v) {
    const preorder = V.parseNums(v.pre, { max: 9, unique: true });
    const inorder = V.parseNums(v.in, { max: 9, unique: true });
    if (preorder.length !== inorder.length) throw new Error('Both lists need the same number of values.');
    const a = preorder.slice().sort((x, y) => x - y).join(','), b = inorder.slice().sort((x, y) => x - y).join(',');
    if (a !== b) throw new Error('Both lists must contain exactly the same values.');
    const pos = {}; inorder.forEach((x, i) => (pos[x] = i));
    let pre = 0;
    (function chk(lo, hi) { if (lo > hi) return; const m = pos[preorder[pre++]]; if (m < lo || m > hi) throw new Error('These two lists do not describe the same tree. Try 🎲 Random for a matching pair.'); chk(lo, m - 1); chk(m + 1, hi); })(0, inorder.length - 1);
    return { preorder, inorder };
  }
  function preVals(t, out) { out = out || []; if (t) { out.push(t.v); preVals(t.l, out); preVals(t.r, out); } return out; }

  DSA.problem({
    slug: 'build-tree-pre-in', cat: 'trees', n: 13,
    title: 'Construct Binary Tree from Preorder and Inorder', diff: 'Medium', pattern: 'Divide by the root + hash map of positions', chapter: 'trees',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>You get two lists from the same tree (all values different): its <b>preorder</b> (me, left, right) and its <b>inorder</b> (left, me, right). Rebuild the tree and return its root.</p>
<p>Example: preorder <code>[6, 2, 1, 4, 9, 8]</code> and inorder <code>[1, 2, 4, 6, 8, 9]</code> come from the tree 6 → (2 → 1, 4), (9 → 8).</p>`,
        visual(stage) {
          const pre = [6, 2, 1, 4, 9, 8], ino = [1, 2, 4, 6, 8, 9];
          const t = { id: 'v6', v: 6, l: { id: 'v2', v: 2, l: { id: 'v1', v: 1 }, r: { id: 'v4', v: 4 } }, r: { id: 'v9', v: 9, l: { id: 'v8', v: 8 } } };
          DSA.scene(stage, {
            build: () => [
              { preArr: pre, inArr: ino, tree: null, msg: 'Two lists, one hidden tree.' },
              { preArr: pre, inArr: ino, tree: t, marks: Object.fromEntries(all(t).map((n) => [n.id, 'done'])), msg: 'This is the only tree that gives both lists.' },
            ],
            view: buildView,
          });
        },
      },
      {
        title: 'The slow way: scan for the root every time', tag: 'Idea',
        text: `<p>The plan is right (see the next step), but if each time we <b>scan the inorder list</b> with a loop to find where the root sits, that is O(n) per node.</p>
<p>Total: <b>O(n²)</b> for a skinny tree. A hash map from value to index makes each lookup O(1).</p>`,
        visual(stage) {
          const pre = [6, 2, 1, 4, 9, 8], ino = [1, 2, 4, 6, 8, 9];
          DSA.scene(stage, {
            speed: 700,
            build: () => [0, 1, 2, 3].map((i) => ({ preArr: pre, preMarks: { 0: 'active' }, inArr: ino, inPtrs: { i }, inMarks: { [i]: i === 3 ? 'found' : 'cmp' }, tree: null, vars: { scans: i + 1 }, msg: i === 3 ? 'Found 6 at index 3 after 4 looks. And we repeat this for every node…' : `Is inorder[${i}] = 6? No.` })),
            view: buildView,
          });
        },
      },
      {
        title: 'The key idea: preorder names the root, inorder splits the rest', tag: 'Analogy',
        text: `<p>Think of a team photo list. One list says who the <b>captain</b> is first (preorder). The other lists everyone left to right as they stand (inorder): people left of the captain are the left team, people to the right are the right team.</p>
<p>So: take the next preorder value as the root, find it in inorder, and <b>build the left part, then the right part</b> the same way. With a hash map: <b>O(n)</b>.</p>`,
        visual(stage) {
          const pre = [6, 2, 1, 4, 9, 8], ino = [1, 2, 4, 6, 8, 9];
          const t1 = { id: 'v6', v: 6, l: null, r: null };
          const t2 = { id: 'v6', v: 6, l: { id: 'v2', v: 2 }, r: null };
          DSA.scene(stage, {
            speed: 1700,
            build: () => [
              { preArr: pre, preMarks: { 0: 'active' }, inArr: ino, inMarks: { 0: 'cmp', 1: 'cmp', 2: 'cmp', 3: 'active', 4: 'purple', 5: 'purple' }, tree: t1, marks: { v6: 'active' }, msg: 'Preorder starts with <b>6</b>: the root. In inorder, 1, 2, 4 are left of 6 and 8, 9 are right of it.' },
              { preArr: pre, preMarks: { 0: 'done', 1: 'active' }, inArr: ino, inRange: [0, 2], inMarks: { 0: 'cmp', 1: 'active', 2: 'purple', 3: 'done', 4: 'dim', 5: 'dim' }, tree: t2, marks: { v6: 'done', v2: 'active' }, msg: 'Next in preorder is <b>2</b>: the root of the left part [1, 2, 4]. 1 goes to its left, 4 to its right.' },
              { preArr: pre, preMarks: { 0: 'done', 1: 'done', 2: 'done', 3: 'done', 4: 'done', 5: 'done' }, inArr: ino, inMarks: Object.fromEntries(ino.map((_, i) => [i, 'done'])), tree: { id: 'v6', v: 6, l: { id: 'v2', v: 2, l: { id: 'v1', v: 1 }, r: { id: 'v4', v: 4 } }, r: { id: 'v9', v: 9, l: { id: 'v8', v: 8 } } }, msg: 'Keep going the same way until every value is placed.' },
            ],
            view: buildView,
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p><code>build(lo, hi)</code> builds the tree for <code>inorder[lo..hi]</code>:</p>
<ol><li>Empty range → nullptr.</li><li>The next preorder value is the root.</li><li>Its inorder index <code>mid</code> splits the range: left part <code>[lo, mid-1]</code>, right part <code>[mid+1, hi]</code>.</li></ol>
<p>In the inorder row: orange = left part, purple = right part.</p>`,
        visual(stage) {
          V.player(stage, {
            code: BUILD_CODE, codeTitle: 'build_tree.cpp',
            inputs: [{ name: 'pre', label: 'preorder', value: '6, 2, 1, 4, 9, 8, 11' }, { name: 'in', label: 'inorder', value: '1, 2, 4, 6, 8, 9, 11' }],
            hint: 'Up to 9 different whole numbers. Both lists must come from the same tree.',
            parse: buildParse,
            build: (d) => buildFrames(d.preorder, d.inorder),
            view: buildView,
            vizClass: 'tall',
            legend: [['active', 'current root'], ['cmp', 'its left part'], ['purple', 'its right part'], ['done', 'placed']],
            random: () => { const t = randomTreeObj(5 + Math.floor(Math.random() * 4), 1, 40, 4); const used = new Set(); all(t).forEach((n) => { while (used.has(n.v)) n.v = 1 + Math.floor(Math.random() * 40); used.add(n.v); }); return { pre: preVals(t).join(', '), in: inorderVals(t).join(', ') }; },
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'Time and extra space with the hash map?', options: ['O(n) time, O(n) space', 'O(n²) time, O(1) space', 'O(n log n) time, O(log n) space', 'O(n) time, O(1) space'], answer: 0, why: 'Each value is placed once with an O(1) lookup; the map holds n entries and the recursion can be n deep.' },
          { q: 'Why must values be unique?', options: ['For speed', 'Otherwise we could not tell which copy in inorder is the root', 'C++ maps need it', 'They don\'t need to be'], answer: 1, why: 'With duplicates, the position of the root in inorder becomes ambiguous.' },
          { q: 'Why do we build the LEFT part before the RIGHT part?', options: ['Style only', 'Preorder lists the whole left subtree before the right subtree, and `pre` moves forward in that order', 'Inorder requires it', 'It is faster'], answer: 1, why: 'The shared `pre` index must read the values in the same order preorder wrote them: root, then all of left, then all of right.' },
        ],
      },
    ],
  });

  /* ===================== 14. Binary Tree Maximum Path Sum ===================== */
  const PATH_CODE = `
int best = INT_MIN;

int gain(TreeNode* node) {
    if (node == nullptr) return 0;
    int L = max(0, gain(node->left));     // a negative side? skip it (0)
    int R = max(0, gain(node->right));
    best = max(best, node->val + L + R);  // best path that bends at me
    return node->val + max(L, R);         // only ONE side can go up
}

int maxPathSum(TreeNode* root) {
    gain(root);
    return best;
}`;
  function pathFrames(root) {
    const F = [], stack = [], fin = [], badges = {}, down = {}, g = {};
    let best = -Infinity, bestPath = [];
    const snap = (cur, cls, extra) => {
      const m = Object.assign(marksFor(stack, 'cmp'), marksFor(fin, 'done'));
      if (cur) m[cur.id] = cls || 'active';
      return Object.assign({ tree: root, marks: m, emarks: edgeMarks(stack, 'cmp'), badges: Object.assign({}, badges) }, extra);
    };
    const B = () => (best === -Infinity ? '−∞' : best);
    F.push(snap(null, null, { line: 1, vars: { best: '−∞' }, msg: 'Every path has a highest node where it bends. Each node computes the best path bending at it, and hands its parent the best <b>one-sided</b> chain going down.' }));
    (function go(nd) {
      stack.push(nd.id);
      if (nd.l || nd.r) F.push(snap(nd, 'active', { line: ln(PATH_CODE, 'int gain'), vars: { node: nd.v, best: B() }, msg: `Call gain(<b>${nd.v}</b>). First get the best chains from its children.` }));
      if (nd.l) go(nd.l);
      if (nd.r) go(nd.r);
      const gl = nd.l ? g[nd.l.id] : 0, gr = nd.r ? g[nd.r.id] : 0;
      const L = Math.max(0, gl), R = Math.max(0, gr);
      const through = nd.v + L + R;
      const lp = L > 0 ? down[nd.l.id].slice().reverse() : [], rp = R > 0 ? down[nd.r.id] : [];
      const path = lp.concat([nd.id], rp);
      const neg = [];
      if (nd.l && gl < 0) neg.push(`left chain ${gl}`);
      if (nd.r && gr < 0) neg.push(`right chain ${gr}`);
      const old = best;
      if (through > best) { best = through; bestPath = path; }
      const pm = Object.assign(snap(nd).marks, marksFor(path, 'purple', { [nd.id]: 'active' }));
      const em = Object.assign(edgeMarks(stack, 'cmp')); path.forEach((id) => { if (id !== nd.id) em[id] = 'active'; });
      F.push(snap(nd, 'active', { marks: pm, emarks: em, line: [ln(PATH_CODE, 'best = max'), ln(PATH_CODE, 'int L ='), ln(PATH_CODE, 'int R =')], vars: { node: nd.v, L, R, 'bend here': through, best: B() }, msg: `At <b>${nd.v}</b>: L = ${L}, R = ${R}${neg.length ? ` (the ${neg.join(' and ')} would only lower the sum, so we use 0)` : ''}. Path bending here: ${nd.v} + ${L} + ${R} = <b>${through}</b>.${through > old ? ' New best!' : ` Best stays ${best}.`}`, wait: 1.4 }));
      g[nd.id] = nd.v + Math.max(L, R);
      down[nd.id] = [nd.id].concat(Math.max(L, R) > 0 ? (L >= R ? down[nd.l.id] : down[nd.r.id]) : []);
      badges[nd.id] = 'gain ' + g[nd.id];
      stack.pop(); fin.push(nd.id);
      F.push(snap(nd, 'done', { line: ln(PATH_CODE, 'return node->val + max'), vars: { node: nd.v, returns: g[nd.id], best: B() }, msg: `${nd.v} hands up ${nd.v} + max(${L}, ${R}) = <b>${g[nd.id]}</b>: a path going up can use only one side.` }));
    })(root);
    const top = bestPath.reduce((a, id) => { const d = pathTo(root, id).length; return d < a.d ? { d, id } : a; }, { d: 99, id: bestPath[0] }).id;
    const em2 = {}; bestPath.forEach((id) => { if (id !== top) em2[id] = 'done'; });
    F.push({ tree: root, marks: marksFor(bestPath, 'purple'), emarks: em2, badges: Object.assign({}, badges), line: ln(PATH_CODE, 'return best;'), vars: { answer: best }, msg: `The maximum path sum is <b>${best}</b>: ${bestPath.map((id) => findId(root, id).v).join(' → ')} (purple).` });
    return F;
  }

  DSA.problem({
    slug: 'max-path-sum', cat: 'trees', n: 14,
    title: 'Binary Tree Maximum Path Sum', diff: 'Hard', pattern: 'Post-order: one-sided gain + best bend', chapter: 'trees',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>A <b>path</b> is a chain of connected nodes, each used at most once. It can start and end anywhere and doesn't have to touch the root. Values can be <b>negative</b>. Return the biggest possible sum of a path (at least one node).</p>
<p>Example: root 1, left child −5, right child 4 whose children are 3 and 6. The best path is 3 → 4 → 6 = <b>13</b>; adding the root would mean leaving out one of 3 or 6.</p>`,
        visual(stage) {
          const t = T('1, -5, 4, null, null, 3, 6');
          DSA.scene(stage, {
            build: () => [
              { tree: t, msg: 'Which chain of connected nodes has the biggest sum?' },
              { tree: t, marks: { t0: 'cmp', t2: 'cmp', t6: 'cmp' }, emarks: { t2: 'cmp', t6: 'cmp' }, msg: '1 → 4 → 6 = 11. Good, but…' },
              { tree: t, marks: { t5: 'purple', t2: 'purple', t6: 'purple' }, emarks: { t5: 'done', t6: 'done' }, msg: '3 → 4 → 6 = <b>13</b>. A path can bend and skip the root. Answer: 13.' },
            ],
            view: treeV(),
          });
        },
      },
      {
        title: 'The slow way: try every pair of end points', tag: 'Idea',
        text: `<p>Pick every pair of nodes as the two ends, walk the path between them, and add it up.</p>
<p>There are about n² / 2 pairs and each path can be n long: up to <b>O(n³)</b> (or O(n²) with clever bookkeeping). Far too slow for big trees.</p>`,
        visual(stage) {
          const t = T('1, -5, 4, null, null, 3, 6');
          const pairs = [[['t1', 't0', 't2'], 0], [['t1', 't0', 't2', 't5'], 3], [['t5', 't2', 't6'], 13], [['t0', 't2', 't6'], 11]];
          DSA.scene(stage, {
            speed: 1100,
            build: () => pairs.map(([p, sum], k) => ({ tree: t, marks: marksFor(p, 'cmp'), vars: { 'pairs tried': k + 1, sum }, msg: `Ends ${findId(t, p[0]).v} and ${findId(t, p[p.length - 1]).v}: sum ${sum}.` })),
            view: treeV(),
          });
        },
      },
      {
        title: 'The key idea: bend at each node, drop the losers', tag: 'Analogy',
        text: `<p>Plan a road trip where each town gives (or costs) money. Every route has one <b>highest town</b> where it turns. At each town ask: what is the best trip <b>going down-left</b>, and <b>down-right</b>? If a side loses money, <b>skip it</b> (count it as 0).</p>
<p>So each node computes <code>val + L + R</code> as a candidate answer, but tells its parent only <code>val + max(L, R)</code>, because a path coming from above can continue down only one side. One post-order walk: <b>O(n)</b>.</p>`,
        visual(stage) {
          const t = T('1, -5, 4, null, null, 3, 6');
          DSA.scene(stage, {
            speed: 1600,
            build: () => [
              { tree: t, marks: { t1: 'done', t5: 'done', t6: 'done' }, badges: { t1: 'gain -5', t5: 'gain 3', t6: 'gain 6' }, vars: { best: 6 }, msg: 'Leaves hand up their own value: −5, 3, 6. Best so far: 6.' },
              { tree: t, marks: { t1: 'done', t5: 'purple', t6: 'purple', t2: 'active' }, badges: { t1: 'gain -5', t5: 'gain 3', t6: 'gain 6', t2: 'gain 10' }, vars: { best: 13 }, msg: 'At 4: bend = 4 + 3 + 6 = <b>13</b> (new best). It hands up 4 + max(3, 6) = 10.' },
              { tree: t, marks: { t1: 'no', t2: 'done', t0: 'active' }, badges: { t1: 'gain -5', t5: 'gain 3', t6: 'gain 6', t2: 'gain 10', t0: 'gain 11' }, vars: { best: 13 }, msg: 'At 1: the left side gives −5, so use 0 instead. Bend = 1 + 0 + 10 = 11. Best stays <b>13</b>.' },
            ],
            view: treeV(),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p><code>gain(node)</code>:</p>
<ol><li><code>L</code>, <code>R</code> = the children's gains, but never below 0.</li><li>Try bending here: <code>best = max(best, val + L + R)</code>.</li><li>Hand up <code>val + max(L, R)</code>.</li></ol>
<p>Negative numbers are allowed in the input. Try a tree that is all negative!</p>`,
        visual(stage) {
          V.player(stage, {
            code: PATH_CODE, codeTitle: 'max_path_sum.cpp',
            inputs: [{ name: 'tree', label: 'tree', value: '-3, 9, 4, null, null, -6, 8, 2' }],
            hint: treeHint + ' Negative values are fine.',
            parse: (v) => ({ root: parseLevel(v.tree) }),
            build: (d) => pathFrames(d.root),
            view: treeV(),
            legend: [['active', 'current node'], ['cmp', 'waiting on the stack'], ['done', 'gain known'], ['purple', 'path bending here']],
            random: () => ({ tree: randomTree(4 + Math.floor(Math.random() * 6), -10, 15, 4) }),
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'Time and extra space?', options: ['O(n) time, O(h) space', 'O(n²) time, O(1) space', 'O(n log n) time, O(n) space', 'O(n³) time'], answer: 0, why: 'One post-order visit per node; the recursion stack is the tree height.' },
          { q: 'A node has value 2; its children\'s gains are −4 and 5. What is its bend candidate, and what does it return?', options: ['3 and 7', '7 and 7', '7 and 3', '11 and 7'], answer: 1, why: 'L = max(0, −4) = 0, R = 5. Bend: 2 + 0 + 5 = 7. Return: 2 + max(0, 5) = 7.' },
          { q: 'Why start best at INT_MIN instead of 0?', options: ['Habit', 'If every value is negative, the answer is the largest (least negative) single node, which is below 0', 'To avoid overflow', 'INT_MIN is faster'], answer: 1, why: 'A path must have at least one node. With all negatives, starting at 0 would wrongly return 0.' },
        ],
      },
    ],
  });

  /* ===================== 15. Serialize and Deserialize Binary Tree ===================== */
  const SER_CODE = `
string serialize(TreeNode* root) {
    if (root == nullptr) return "#,";            // mark the empty spot
    return to_string(root->val) + "," +          // me first (preorder),
           serialize(root->left) +               // then my left side,
           serialize(root->right);               // then my right side
}

TreeNode* build(stringstream& in) {
    string tok;
    getline(in, tok, ',');                       // read the next token
    if (tok == "#") return nullptr;              // an empty spot
    TreeNode* node = new TreeNode(stoi(tok));
    node->left = build(in);                      // its left side comes next
    node->right = build(in);                     // then its right side
    return node;
}

TreeNode* deserialize(string data) {
    stringstream in(data);
    return build(in);
}`;
  const serView = (box) => combo(box, [
    { make: twoTreeView('original tree', 'rebuilt tree'), pick: (f) => f },
    { title: 'the string, token by token', make: (el) => V.arrayView(el, { cellW: 34, gap: 4 }), pick: (f) => ({ arr: f.row || [], ids: f.rowIds, marks: f.rowMarks || {}, ptrs: f.rowPtrs }) },
  ]);
  function serFrames(A) {
    const F = [], toks = [], ids = [], stack = [], fin = [];
    const snapA = (cur, extra) => {
      const m = Object.assign(marksFor(stack, 'cmp'), marksFor(fin, 'done'));
      if (cur) m[cur.id] = 'active';
      return Object.assign({ tree: A, marks: m, tree2: null, row: toks.slice(), rowIds: ids.slice(), rowMarks: toks.length ? { [toks.length - 1]: 'active' } : {} }, extra);
    };
    F.push(snapA(null, { line: 1, msg: '<b>Part 1: serialize.</b> Walk the tree in preorder (me, left, right) and write a token for every node <b>and every empty spot</b>.', rowMarks: {} }));
    (function ser(nd, parent, side) {
      if (!nd) {
        toks.push('#'); ids.push('k' + toks.length);
        F.push(snapA(parent, { line: ln(SER_CODE, 'return "#,"'), vars: { string: toks.join(',') + ',' }, msg: `${parent ? `${parent.v} has no ${side} child` : 'Empty'}: write <b>#</b>.`, wait: 0.7 }));
        return;
      }
      stack.push(nd.id);
      toks.push(String(nd.v)); ids.push('k' + toks.length);
      F.push(snapA(nd, { line: ln(SER_CODE, 'to_string(root->val)'), vars: { string: toks.join(',') + ',' }, msg: `Write <b>${nd.v}</b>, then its left side, then its right side.` }));
      ser(nd.l, nd, 'left');
      ser(nd.r, nd, 'right');
      stack.pop(); fin.push(nd.id);
    })(A, null, null);
    const data = toks.join(',') + ',';
    F.push(Object.assign(snapA(null, { line: ln(SER_CODE, 'serialize(root->right)'), vars: { string: data }, msg: `The tree is now the string <b>"${data}"</b>. It could be saved to a file or sent over a network.`, rowMarks: {} })));
    // part 2
    let root = null, k = 0;
    const done = [];
    const snapB = (curId, extra) => {
      const m = marksFor(done, 'done');
      if (curId) m[curId] = 'active';
      const rm = {}; for (let i = 0; i < k; i++) rm[i] = 'done';
      return Object.assign({ tree: A, marks: {}, tree2: clone(root), marks2: m, row: toks.slice(), rowIds: ids.slice(), rowMarks: rm, rowPtrs: k < toks.length ? { read: k } : {} }, extra);
    };
    F.push(snapB(null, { line: ln(SER_CODE, 'stringstream in(data)'), msg: '<b>Part 2: deserialize.</b> Read the tokens back in the same order and rebuild.' }));
    (function build(parent, side) {
      const tok = toks[k];
      if (tok === '#') {
        F.push(snapB(parent ? parent.id : null, { line: [ln(SER_CODE, 'if (tok == "#")'), ln(SER_CODE, 'getline(in, tok')], vars: { token: '#' }, msg: `Read <b>#</b>: ${parent ? `${parent.v} has no ${side} child` : 'empty tree'}.`, wait: 0.7 }));
        k++;
        return null;
      }
      const node = { id: 'r' + k, v: +tok, l: null, r: null };
      if (!parent) root = node; else parent[side === 'left' ? 'l' : 'r'] = node;
      k++;
      F.push(snapB(node.id, { line: [ln(SER_CODE, 'new TreeNode(stoi(tok))'), ln(SER_CODE, 'getline(in, tok')], vars: { token: tok }, msg: `Read <b>${tok}</b>: make a node${parent ? ` as ${parent.v}'s ${side} child` : ' (the root)'}. Its left side comes next.` }));
      build(node, 'left');
      build(node, 'right');
      done.push(node.id);
      return node;
    })(null, null);
    const same = toLevel(root) === toLevel(A);
    F.push(snapB(null, { line: ln(SER_CODE, 'return build(in)'), vars: { rebuilt: toLevel(root) }, msg: `All tokens used. The rebuilt tree ${same ? 'is <b>identical</b> to the original' : 'differs (this should never happen)'}: <b>${toLevel(root)}</b>.` }));
    return F;
  }

  DSA.problem({
    slug: 'serialize-tree', cat: 'trees', n: 15,
    title: 'Serialize and Deserialize Binary Tree', diff: 'Hard', pattern: 'Preorder with null markers', chapter: 'trees',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>Write two functions. <code>serialize</code> turns a binary tree into a <b>string</b>. <code>deserialize</code> turns that string back into <b>exactly the same tree</b>.</p>
<p>You choose the format. The only rule: going tree → string → tree must give back the original shape and values.</p>`,
        visual(stage) {
          const t = T('7, 2, 9, null, null, 4', 'a');
          const r = T('7, 2, 9, null, null, 4', 'r');
          const toks = ['7', '2', '#', '#', '9', '4', '#', '#', '#'];
          DSA.scene(stage, {
            build: () => [
              { tree: t, tree2: null, msg: 'A tree in memory.' },
              { tree: t, tree2: null, row: toks, rowIds: toks.map((_, i) => 'k' + i), msg: 'serialize → a flat string like <b>"7,2,#,#,9,4,#,#,#,"</b>.' },
              { tree: t, tree2: r, marks2: Object.fromEntries(all(r).map((n) => [n.id, 'done'])), row: toks, rowIds: toks.map((_, i) => 'k' + i), msg: 'deserialize → the very same tree again.' },
            ],
            view: serView,
          });
        },
      },
      {
        title: 'The tempting shortcut: just write the values', tag: 'Idea',
        text: `<p>Writing only the values in preorder looks enough, but it is <b>ambiguous</b>: different trees can give the same list, so the reader cannot know the shape.</p>
<p>(Writing two traversals, like preorder + inorder, does work for unique values, but doubles the size and breaks with duplicates.)</p>`,
        visual(stage) {
          const a = T('1, 2', 'a'), b = T('1, null, 2', 'r');
          DSA.scene(stage, {
            speed: 1700,
            build: () => [
              { tree: a, tree2: b, row: [], msg: 'Two different trees: 2 on the left, or 2 on the right.' },
              { tree: a, tree2: b, marks: { a0: 'cmp', a1: 'cmp' }, marks2: { r0: 'cmp', r2: 'cmp' }, row: ['1', '2'], rowIds: ['x0', 'x1'], msg: 'Preorder of both: <b>1, 2</b>.' },
              { tree: a, tree2: b, marks: { a1: 'no' }, marks2: { r2: 'no' }, row: ['1', '2'], rowIds: ['x0', 'x1'], rowMarks: { 0: 'no', 1: 'no' }, msg: 'Reading "1,2" back, which tree was it? <b>We can\'t tell.</b>' },
            ],
            view: serView,
          });
        },
      },
      {
        title: 'The key idea: write down the empty spots too', tag: 'Analogy',
        text: `<p>Flat-pack furniture instructions say what goes in each slot, <b>including "leave this slot empty"</b>. With that, anyone can rebuild it exactly.</p>
<p>So in preorder, write a <b>#</b> for every missing child. When reading, take tokens in the same order: a number makes a node and then builds its left and right sides; a # means "nothing here". Both directions are <b>O(n)</b>.</p>`,
        visual(stage) {
          const a = T('1, 2', 'a'), b = T('1, null, 2', 'r');
          DSA.scene(stage, {
            speed: 1700,
            build: () => [
              { tree: a, tree2: b, row: ['1', '2', '#', '#', '#'], rowIds: ['y0', 'y1', 'y2', 'y3', 'y4'], marks: { a0: 'done', a1: 'done' }, msg: 'Left tree: <b>1, 2, #, #, #</b> (2 then its two empty children, then 1\'s empty right).' },
              { tree: a, tree2: b, row: ['1', '#', '2', '#', '#'], rowIds: ['y0', 'z1', 'z2', 'y3', 'y4'], marks2: { r0: 'done', r2: 'done' }, msg: 'Right tree: <b>1, #, 2, #, #</b> (1\'s left is empty, then 2).' },
              { tree: a, tree2: b, row: ['1', '#', '2', '#', '#'], rowIds: ['y0', 'z1', 'z2', 'y3', 'y4'], rowMarks: { 1: 'found' }, marks2: { r0: 'done', r2: 'done' }, msg: 'Now the strings differ, so each one describes <b>exactly one</b> tree.' },
            ],
            view: serView,
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>Part 1 walks the tree in preorder, writing values and <b>#</b> for empty spots. Part 2 reads the tokens with a pointer and rebuilds the tree in the same order.</p>
<p>Notice: the reader never needs to look ahead. The # markers tell it exactly when a side is finished.</p>`,
        visual(stage) {
          V.player(stage, {
            code: SER_CODE, codeTitle: 'serialize_tree.cpp',
            inputs: [{ name: 'tree', label: 'tree', value: '5, 3, 8, null, 4, 7' }],
            hint: 'Level-order list (null = empty spot), up to 8 nodes so the string fits.',
            parse: (v) => ({ root: parseLevel(v.tree, { prefix: 'a', max: 8, maxLevels: 4 }) }),
            build: (d) => serFrames(d.root),
            view: serView,
            vizClass: 'tall',
            legend: [['active', 'current node / token'], ['cmp', 'waiting on the stack'], ['done', 'finished']],
            random: () => ({ tree: randomTree(3 + Math.floor(Math.random() * 5), 1, 20, 4) }),
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'Time and space for both functions?', options: ['O(n) time, O(n) space', 'O(n log n) time, O(1) space', 'O(n²) time, O(n) space', 'O(h) time, O(h) space'], answer: 0, why: 'Each node (and each empty spot, n + 1 of them) is written and read once; the string has O(n) tokens.' },
          { q: 'How many # markers does a tree with n nodes produce?', options: ['n', 'n − 1', 'n + 1', '2n'], answer: 2, why: 'A binary tree with n nodes has 2n child slots; n − 1 are filled (every node but the root has a parent), so 2n − (n − 1) = n + 1 are empty.' },
          { q: 'Why must deserialize read tokens in preorder (me, left, right)?', options: ['It is faster', 'It must undo the exact order serialize wrote them in', 'Inorder is impossible', 'No reason'], answer: 1, why: 'The reader rebuilds by following the same walk the writer used, so every token lands in the right spot.' },
        ],
      },
    ],
  });
})();
