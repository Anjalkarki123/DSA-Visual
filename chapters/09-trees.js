/* Chapter 9 — Trees: tree words, binary trees, BSTs, DFS and BFS */
(function () {
  const h = V.h;

  /* ---------- shared helpers ---------- */
  // one box that stacks several small views (tree on top, rows underneath)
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
  const clone = (t) => (t ? { id: t.id, v: t.v, l: clone(t.l), r: clone(t.r) } : null);
  function buildBST(vals) { let root = null; vals.forEach((v) => (root = V.bstInsert(root, v))); return root; }
  // height = number of edges on the longest path from the root down to a leaf
  function heightOf(t) { return t ? 1 + Math.max(heightOf(t.l), heightOf(t.r)) : -1; }
  function ids(t, out) { out = out || []; if (t) { out.push(t.id); ids(t.l, out); ids(t.r, out); } return out; }
  function marksFor(list, cls, extra) { const m = {}; list.forEach((id) => (m[id] = cls)); return Object.assign(m, extra || {}); }
  function parseTree(str) {
    const nums = V.parseNums(str, { max: 12, lo: 0, hi: 99 });
    const seen = new Set();
    nums.forEach((n) => { if (seen.has(n)) throw new Error(`${n} appears twice. In this tree each number lives only once, please remove the repeat.`); seen.add(n); });
    return nums;
  }
  function randomTreeVals(n) {
    const s = new Set();
    while (s.size < n) s.add(1 + Math.floor(Math.random() * 60));
    return [...s];
  }
  const treeHint = 'Up to 12 different whole numbers (0–99). They are inserted into a BST in the order you type them.';

  /* ---------- BST search ---------- */
  const SEARCH_CODE = `
TreeNode* search(TreeNode* node, int target) {
    while (node != nullptr) {
        if (target == node->val) {
            return node;             // found it!
        } else if (target < node->val) {
            node = node->left;       // smaller: go LEFT
        } else {
            node = node->right;      // bigger: go RIGHT
        }
    }
    return nullptr;                  // fell off the tree: not here
}`;
  function bstSearchFrames(root, target) {
    const F = [];
    const path = [], gone = [];
    let node = root, looks = 0;
    const snap = (extra, cur) => {
      const m = marksFor(gone, 'dim', marksFor(path, 'cmp'));
      const em = {};
      path.slice(1).forEach((id) => (em[id] = 'active'));
      if (cur) m[cur.id] = extra.curMark || 'active';
      return Object.assign({ tree: root, marks: m, emarks: em, vars: { target, node: node ? node.v : 'nullptr', looks } }, extra);
    };
    F.push(snap({ line: 1, msg: `We want <b>${target}</b>. Start at the root, <b>${root.v}</b>.` }, root));
    while (true) {
      if (!node) {
        F.push(snap({ line: 2, msg: `node is <b>nullptr</b>: we walked off the bottom of the tree.` }));
        F.push(snap({ line: 11, msg: `So ${target} is not in the tree. Return nullptr after ${looks} look${looks === 1 ? '' : 's'}.` }));
        break;
      }
      looks++;
      F.push(snap({ line: 2, msg: `node is <b>${node.v}</b>, not nullptr, so keep going.` }, node));
      if (target === node.v) {
        path.push(node.id);
        F.push(snap({ line: [3, 4], curMark: 'done', msg: `${target} == ${node.v}. Found it in only <b>${looks}</b> look${looks === 1 ? '' : 's'}! 🎉` }, node));
        break;
      }
      path.push(node.id);
      if (target < node.v) {
        ids(node.r).forEach((id) => gone.push(id));
        F.push(snap({ line: 5, msg: `${target} &lt; ${node.v}, so it can only be on the <b>left</b>. The whole right side is skipped.` }, node));
        node = node.l;
        F.push(snap({ line: 6, msg: node ? `Move down-left to <b>${node.v}</b>.` : `There is no left child here. node becomes nullptr.` }, node));
      } else {
        ids(node.l).forEach((id) => gone.push(id));
        F.push(snap({ line: 7, msg: `${target} &gt; ${node.v}, so it can only be on the <b>right</b>. The whole left side is skipped.` }, node));
        node = node.r;
        F.push(snap({ line: 8, msg: node ? `Move down-right to <b>${node.v}</b>.` : `There is no right child here. node becomes nullptr.` }, node));
      }
    }
    return F;
  }

  /* ---------- BST insert ---------- */
  const INSERT_CODE = `
TreeNode* insert(TreeNode* node, int x) {
    if (node == nullptr)
        return new TreeNode(x);      // empty spot: x goes here
    if (x < node->val)
        node->left = insert(node->left, x);    // go LEFT
    else
        node->right = insert(node->right, x);  // go RIGHT
    return node;                     // hand the (same) node back
}`;
  function bstInsertFrames(vals) {
    const F = [];
    let root = null;
    F.push({ tree: null, line: 1, vars: { x: '—', inserted: `0 / ${vals.length}` }, msg: `The tree starts empty. We will insert <b>${vals.join(', ')}</b> one at a time.` });
    vals.forEach((x, k) => {
      const vars = { x, inserted: `${k} / ${vals.length}` };
      if (!root) {
        root = V.bstInsert(root, x);
        F.push({ tree: clone(root), marks: { [root.id]: 'done' }, line: [2, 3], vars: { x, inserted: `${k + 1} / ${vals.length}` }, msg: `The tree is empty, so <b>${x}</b> becomes the <b>root</b>.` });
        return;
      }
      const snapTree = clone(root);
      const path = [];
      let node = root;
      F.push({ tree: snapTree, marks: { [root.id]: 'active' }, line: 1, vars, msg: `Insert <b>${x}</b>. Start at the root, ${root.v}.` });
      while (node) {
        path.push(node.id);
        const m = marksFor(path, 'cmp', { [node.id]: 'active' });
        const em = {}; path.slice(1).forEach((id) => (em[id] = 'active'));
        const left = x < node.v;
        F.push({ tree: snapTree, marks: m, emarks: em, line: left ? [4, 5] : [6, 7], vars, msg: `${x} ${left ? '&lt;' : '&gt;'} ${node.v}, so go <b>${left ? 'left' : 'right'}</b>.${(left ? node.l : node.r) ? '' : ' That spot is empty…'}` });
        node = left ? node.l : node.r;
      }
      root = V.bstInsert(root, x);
      const em = {}; path.slice(1).forEach((id) => (em[id] = 'active')); em['n' + x] = 'done';
      F.push({ tree: clone(root), marks: marksFor(path, 'cmp', { ['n' + x]: 'done' }), emarks: em, line: [2, 3], vars: { x, inserted: `${k + 1} / ${vals.length}` }, msg: `…so <b>${x}</b> goes there as a new <b>leaf</b>.` });
    });
    F.push({ tree: clone(root), line: 8, vars: { inserted: `${vals.length} / ${vals.length}`, height: heightOf(root) }, msg: `All done. Every left side is smaller and every right side is bigger. Height = <b>${heightOf(root)}</b>.` });
    return F;
  }

  /* ---------- DFS traversals ---------- */
  const DFS_CODE = `
void preorder(TreeNode* node) {
    if (node == nullptr) return;
    visit(node);              // 1. me first
    preorder(node->left);     // 2. then left
    preorder(node->right);    // 3. then right
}

void inorder(TreeNode* node) {
    if (node == nullptr) return;
    inorder(node->left);      // 1. left first
    visit(node);              // 2. then me
    inorder(node->right);     // 3. then right
}

void postorder(TreeNode* node) {
    if (node == nullptr) return;
    postorder(node->left);    // 1. left first
    postorder(node->right);   // 2. then right
    visit(node);              // 3. me last
}`;
  const DFS_INFO = {
    pre: { base: 1, ops: ['me', 'L', 'R'], fn: 'preorder', rule: 'me, left, right' },
    in: { base: 8, ops: ['L', 'me', 'R'], fn: 'inorder', rule: 'left, me, right' },
    post: { base: 15, ops: ['L', 'R', 'me'], fn: 'postorder', rule: 'left, right, me' },
  };
  function dfsFrames(root, kind, quiet) {
    const info = DFS_INFO[kind];
    const F = [], out = [], stack = [];
    const snap = (cur, extra) => {
      const m = marksFor(stack, 'cmp', marksFor(out.map((n) => n.id), 'done'));
      if (cur) m[cur.id] = 'active';
      const em = {}; stack.slice(1).forEach((id) => (em[id] = 'cmp'));
      return Object.assign({ tree: root, marks: m, emarks: em, out: out.map((n) => n.v), outIds: out.map((n) => n.id), vars: { order: info.fn, node: cur ? cur.v : '—', depth: Math.max(0, stack.length - 1) } }, extra);
    };
    if (!quiet) F.push(snap(null, { line: info.base, msg: `<b>${info.fn}</b> rule: <b>${info.rule}</b>. Start with a call on the root.` }));
    (function walk(nd) {
      stack.push(nd.id);
      if (!quiet) F.push(snap(nd, { line: info.base, msg: `Call ${info.fn}(<b>${nd.v}</b>).` }));
      info.ops.forEach((op, k) => {
        const ln = info.base + 2 + k;
        if (op === 'me') {
          out.push(nd);
          F.push(snap(nd, { line: ln, msg: `Visit <b>${nd.v}</b>: write it down. Order so far: ${out.map((n) => n.v).join(', ')}` }));
          return;
        }
        const child = op === 'L' ? nd.l : nd.r;
        const side = op === 'L' ? 'left' : 'right';
        if (quiet) { if (child) walk(child); return; }
        if (!child) {
          F.push(snap(nd, { line: [ln, info.base + 1], msg: `${nd.v} has no ${side} child. That call sees nullptr and returns at once.` }));
          return;
        }
        F.push(snap(nd, { line: ln, msg: `Go ${side}: call on <b>${child.v}</b>. (${nd.v} waits on the call stack.)` }));
        walk(child);
        if (k < 2) F.push(snap(nd, { line: ln, msg: `Back at <b>${nd.v}</b>. Its ${side} side is finished.` }));
      });
      stack.pop();
    })(root);
    F.push(Object.assign(snap(null, { line: info.base + 5, msg: `Done! ${info.fn} order: <b>${out.map((n) => n.v).join(', ')}</b>` }), { omk: Object.fromEntries(out.map((_, i) => [i, 'found'])) }));
    return F;
  }
  function treeAndRowView(rowTitle) {
    return (box) => combo(box, [
      { make: (el) => V.treeView(el, { maxWidth: 560 }), pick: (f) => ({ tree: f.tree, marks: f.marks, emarks: f.emarks, labels: f.labels }) },
      { title: rowTitle, make: (el) => V.arrayView(el, { cellW: 38, gap: 5, noIdx: true }), pick: (f) => ({ arr: f.out || [], ids: f.outIds, marks: f.omk || {} }) },
    ]);
  }

  /* ---------- BFS (level order) ---------- */
  const BFS_CODE = `
void levelOrder(TreeNode* root) {
    if (root == nullptr) return;
    queue<TreeNode*> q;
    q.push(root);                    // start with the root
    while (!q.empty()) {
        TreeNode* node = q.front();  // take from the FRONT
        q.pop();
        visit(node);                 // write it down
        if (node->left)  q.push(node->left);   // add to the BACK
        if (node->right) q.push(node->right);
    }
}`;
  function bfsFrames(root) {
    const F = [], q = [], out = [];
    const depth = {};
    (function d(n, k) { if (n) { depth[n.id] = k; d(n.l, k + 1); d(n.r, k + 1); } })(root, 0);
    const snap = (cur, extra) => {
      const m = marksFor(q.map((n) => n.id), 'cmp', marksFor(out.map((n) => n.id), 'done'));
      if (cur) m[cur.id] = 'active';
      return Object.assign({
        tree: root, marks: m,
        q: q.map((n) => ({ id: n.id, v: n.v })),
        out: out.map((n) => n.v), outIds: out.map((n) => n.id),
        vars: { node: cur ? cur.v : '—', level: cur ? depth[cur.id] : '—', 'queue size': q.length },
      }, extra);
    };
    F.push(snap(null, { line: [1, 3], msg: 'Make an empty <b>queue</b>. Like a line at a shop: join at the back, leave from the front.' }));
    q.push(root);
    F.push(snap(null, { line: 4, msg: `Put the root <b>${root.v}</b> in the queue.` }));
    while (q.length) {
      const nd = q.shift();
      F.push(snap(nd, { line: [6, 7], msg: `Take <b>${nd.v}</b> from the front of the queue (level ${depth[nd.id]}).` }));
      out.push(nd);
      F.push(snap(nd, { line: 8, msg: `Visit <b>${nd.v}</b>. Order so far: ${out.map((n) => n.v).join(', ')}` }));
      if (!nd.l && !nd.r) { F.push(snap(nd, { line: [9, 10], msg: `${nd.v} is a leaf: no children to add.` })); continue; }
      if (nd.l) { q.push(nd.l); F.push(snap(nd, { line: 9, msg: `Add its left child <b>${nd.l.v}</b> to the back of the queue.` })); }
      if (nd.r) { q.push(nd.r); F.push(snap(nd, { line: 10, msg: `Add its right child <b>${nd.r.v}</b> to the back of the queue.` })); }
    }
    F.push(Object.assign(snap(null, { line: 5, msg: `The queue is empty, so we stop. Level order: <b>${out.map((n) => n.v).join(', ')}</b>` }), { omk: Object.fromEntries(out.map((_, i) => [i, 'found'])) }));
    return F;
  }
  function maxQueue(root) {
    const q = [root]; let mx = 1;
    while (q.length) { const n = q.shift(); if (n.l) q.push(n.l); if (n.r) q.push(n.r); mx = Math.max(mx, q.length + 1); }
    return mx;
  }

  DSA.lib.treeFrames = { bstSearchFrames, bstInsertFrames, dfsFrames, bfsFrames, buildBST, heightOf };

  /* ---------- fixed example trees ---------- */
  const DEMO = [8, 3, 10, 1, 6, 14, 4, 7, 13];
  const SMALL = [8, 4, 12, 2, 6, 10, 14];

  DSA.chapter({
    id: 'trees',
    num: 9,
    icon: '🌳',
    title: 'Trees, BSTs, BFS & DFS',
    blurb: 'Data that branches like a family tree. Learn the words, build a binary search tree, then walk a tree depth-first and level by level.',
    learn: [
      'Tree words: root, parent, child, leaf, edge, height',
      'Binary trees and TreeNode in C++',
      'The BST rule, search and insert',
      'DFS: pre-order, in-order, post-order',
      'BFS: level order with a queue',
      'Why balance matters: O(log n) vs O(n)',
    ],
    steps: [
      {
        title: 'Trees are everywhere',
        tag: 'Analogy', learn: 0,
        text: `<p>Think of a <b>family tree</b>. One person sits at the top, their kids sit under them, and the grandkids sit under those.</p>
<p>Your computer's <b>folders</b> work the same way: one top folder, folders inside it, and folders inside those.</p>
<p>In code, a <span class="key">tree</span> is data shaped like this: it <b>branches downward</b> from one starting point.</p>
<div class="tip">Unlike a real tree, computer trees are drawn <b>upside down</b>: the top is the start.</div>`,
        visual(stage) {
          const fam = (names) => ({ id: 'a', v: names[0], l: { id: 'b', v: names[1], l: { id: 'd', v: names[3] }, r: { id: 'e', v: names[4] } }, r: { id: 'c', v: names[2], r: { id: 'f', v: names[5] } } });
          const people = ['Gran', 'Mia', 'Tom', 'Ann', 'Ben', 'Cy'];
          const folders = ['C:', 'Docs', 'Pics', 'CV', 'Tax', 'Trip'];
          const full = fam(people);
          DSA.scene(stage, {
            speed: 1700,
            build: () => [
              { tree: { id: 'a', v: 'Gran' }, msg: 'At the very top of this family is <b>Gran</b>.' },
              { tree: { id: 'a', v: 'Gran', l: { id: 'b', v: 'Mia' }, r: { id: 'c', v: 'Tom' } }, marks: { b: 'cmp', c: 'cmp' }, msg: 'Gran has two kids: <b>Mia</b> and <b>Tom</b>.' },
              { tree: full, marks: { d: 'cmp', e: 'cmp', f: 'cmp' }, msg: 'And they have kids of their own. The family <b>branches</b> downward.' },
              { tree: full, marks: { a: 'active', b: 'active', d: 'active' }, emarks: { b: 'active', d: 'active' }, msg: 'Everyone (except Gran) has exactly <b>one</b> person directly above them.' },
              { tree: fam(folders), marks: { a: 'purple' }, msg: 'Same shape, new labels: your <b>folders</b>! C: holds Docs and Pics, Docs holds CV and Tax…' },
              { tree: fam(folders), marks: { a: 'active', c: 'active', f: 'done' }, emarks: { c: 'active', f: 'active' }, msg: 'To reach <b>Trip</b> you go C: → Pics → Trip. There is only ever <b>one path</b> down to each item.' },
            ],
            view: (b) => V.treeView(b, { r: 26 }),
          });
        },
      },
      {
        title: 'Tree words',
        tag: 'Idea', learn: 0,
        text: `<p>A few words you will hear all the time:</p>
<ul><li><b>Node</b>: one circle (it holds a value).</li>
<li><b>Edge</b>: a line joining two nodes.</li>
<li><b>Root</b>: the top node. It has no parent.</li>
<li><b>Parent / child</b>: a node and the node(s) right below it.</li>
<li><b>Leaf</b>: a node with no children.</li>
<li><b>Height</b>: the number of edges on the longest path from the root down to a leaf.</li></ul>`,
        visual(stage) {
          const t = buildBST(DEMO.slice(0, 8));
          const leaves = ['n1', 'n4', 'n7', 'n14'];
          DSA.scene(stage, {
            speed: 1800,
            build: () => [
              { tree: t, msg: 'Here is a tree with 8 <b>nodes</b>. Each circle is one node.' },
              { tree: t, marks: { n8: 'active' }, labels: { n8: 'root' }, msg: 'The top node is the <b>root</b>. Every trip through the tree starts here.' },
              { tree: t, marks: { n8: 'cmp', n3: 'cmp' }, emarks: { n3: 'active' }, labels: { n8: 'root' }, msg: 'A line between two nodes is an <b>edge</b>.' },
              { tree: t, marks: { n3: 'active', n1: 'cmp', n6: 'cmp' }, labels: { n3: 'parent', n1: 'child', n6: 'child' }, emarks: { n1: 'cmp', n6: 'cmp' }, msg: '3 is the <b>parent</b> of 1 and 6. They are its <b>children</b>.' },
              { tree: t, marks: marksFor(leaves, 'done'), labels: Object.fromEntries(leaves.map((id) => [id, 'leaf'])), msg: 'Nodes with no children are <b>leaves</b>: 1, 4, 7 and 14.' },
              { tree: t, marks: { n8: 'purple', n3: 'purple', n6: 'purple', n4: 'purple' }, emarks: { n3: 'active', n6: 'active', n4: 'active' }, labels: { n8: '0', n3: '1', n6: '2', n4: '3' }, msg: 'The longest path down is 8 → 3 → 6 → 4: <b>3 edges</b>. So the <b>height</b> is 3.' },
            ],
            view: (b) => V.treeView(b),
          });
        },
      },
      {
        title: 'Binary trees in C++',
        tag: 'Code', learn: 1,
        text: `<p>In a <span class="key">binary tree</span> every node has <b>at most two</b> children, called <b>left</b> and <b>right</b>.</p>
<p>In C++ each node is a small <code>struct</code>: a value plus two pointers. A pointer set to <code>nullptr</code> means "no child here".</p>
<p>Watch the tree get built line by line.</p>
<div class="tip blue">Interview problems almost always hand you this exact <code>TreeNode</code> struct, so get comfy with <code>node-&gt;left</code> and <code>node-&gt;right</code>.</div>`,
        visual(stage) {
          const code = `
struct TreeNode {
    int val;
    TreeNode* left;     // left child (or nullptr)
    TreeNode* right;    // right child (or nullptr)
    TreeNode(int v) : val(v), left(nullptr), right(nullptr) {}
};

// build a small tree by hand
TreeNode* root = new TreeNode(8);
root->left  = new TreeNode(3);
root->right = new TreeNode(10);
root->left->left  = new TreeNode(1);
root->left->right = new TreeNode(6);`;
          const n = (v, l, r) => ({ id: 'n' + v, v, l: l || null, r: r || null });
          DSA.scene(stage, {
            code, codeTitle: 'tree_node.cpp', speed: 1700,
            build: () => [
              { tree: { id: 'x', v: 'val' }, line: [1, 2], labels: { x: 'one TreeNode' }, msg: 'A <b>TreeNode</b> is a small box that holds a value…' },
              { tree: { id: 'x', v: 'val' }, line: [3, 4], badges: { x: 'left · right' }, labels: { x: 'one TreeNode' }, msg: '…plus two pointers, <b>left</b> and <b>right</b>. A new node starts with both set to nullptr.' },
              { tree: n(8), line: 9, marks: { n8: 'active' }, labels: { n8: 'root' }, msg: 'Make the <b>root</b> with value 8.' },
              { tree: n(8, n(3)), line: 10, marks: { n3: 'active' }, emarks: { n3: 'active' }, msg: 'Hang a new node 3 on the root\'s <b>left</b> pointer.' },
              { tree: n(8, n(3), n(10)), line: 11, marks: { n10: 'active' }, emarks: { n10: 'active' }, msg: 'And 10 on its <b>right</b> pointer.' },
              { tree: n(8, n(3, n(1)), n(10)), line: 12, marks: { n1: 'active' }, emarks: { n3: 'cmp', n1: 'active' }, msg: '<code>root-&gt;left-&gt;left</code>: go left to 3, then hang 1 on 3\'s left.' },
              { tree: n(8, n(3, n(1), n(6)), n(10)), line: 13, marks: { n6: 'active' }, emarks: { n3: 'cmp', n6: 'active' }, msg: 'And 6 on 3\'s right. No node has more than <b>two</b> children: a <b>binary</b> tree.' },
            ],
            view: (b) => V.treeView(b),
          });
        },
      },
      {
        title: 'The binary search tree rule',
        tag: 'Idea', learn: 2,
        text: `<p>A <span class="key">binary search tree</span> (BST) is a binary tree with one extra rule, true at <b>every</b> node:</p>
<ul><li>Everything in the <b>left</b> side is <b>smaller</b>.</li><li>Everything in the <b>right</b> side is <b>bigger</b>.</li></ul>
<p>Like a librarian's shelf sign: "A to M this way, N to Z that way". One look tells you which way to go.</p>
<div class="tip">The rule is about the <b>whole</b> left side, not just the direct child.</div>`,
        visual(stage) {
          const t = buildBST(DEMO);
          const leftSide = ids(t.l), rightSide = ids(t.r);
          const three = t.l;
          const bad = { id: 'b8', v: 8, l: { id: 'b3', v: 3, l: { id: 'b1', v: 1 }, r: { id: 'b9', v: 9 } }, r: { id: 'b10', v: 10, r: { id: 'b14', v: 14 } } };
          DSA.scene(stage, {
            speed: 1900,
            build: () => [
              { tree: t, msg: 'This is a <b>binary search tree</b>. Let\'s check the rule.' },
              { tree: t, marks: marksFor(leftSide, 'purple', { n8: 'active' }), msg: 'Everything on 8\'s <b>left</b> (purple) is <b>smaller</b> than 8: 1, 3, 4, 6, 7.' },
              { tree: t, marks: marksFor(rightSide, 'cmp', { n8: 'active' }), msg: 'Everything on 8\'s <b>right</b> (blue) is <b>bigger</b>: 10, 13, 14.' },
              { tree: t, marks: marksFor(ids(three.r), 'cmp', marksFor(ids(three.l), 'purple', { n3: 'active' })), msg: 'The rule holds at <b>every</b> node. At 3: left has 1 (smaller), right has 4, 6, 7 (bigger).' },
              { tree: bad, marks: { b8: 'active', b9: 'no' }, msg: 'Not a BST! <b>9</b> is bigger than 8, but it sits on 8\'s left side. The rule is broken.' },
            ],
            view: (b) => V.treeView(b),
          });
        },
      },
      {
        title: 'Searching a BST',
        tag: 'Try it', learn: 2,
        text: `<p>To find a value, start at the root and ask: <b>equal, smaller or bigger?</b></p>
<ul><li>Equal: found it.</li><li>Smaller: go <b>left</b>.</li><li>Bigger: go <b>right</b>.</li></ul>
<p>Each step skips a whole side of the tree. That is <b>binary search</b> again, but on a tree instead of a sorted array!</p>
<p>The orange path is where we walked. Faded nodes were skipped. Try a value that is missing too.</p>`,
        visual(stage) {
          V.player(stage, {
            code: SEARCH_CODE, codeTitle: 'bst_search.cpp', vizClass: 'tall',
            inputs: [{ name: 'vals', label: 'Tree', value: DEMO.join(', ') }, { name: 't', label: 'Find', value: '7', small: true }],
            hint: treeHint,
            parse: (v) => ({ root: buildBST(parseTree(v.vals)), t: V.parseInt1(v.t, 'the target', -999, 999) }),
            build: (d) => bstSearchFrames(d.root, d.t),
            view: (b) => V.treeView(b),
            legend: [['active', 'looking now'], ['cmp', 'path so far'], ['done', 'found']],
            random: () => { const a = randomTreeVals(9); return { vals: a.join(', '), t: String(Math.random() < 0.75 ? a[Math.floor(Math.random() * a.length)] : 61) }; },
          });
        },
      },
      {
        title: 'Inserting into a BST',
        tag: 'Try it', learn: 2,
        text: `<p>Inserting is just a search that <b>fails on purpose</b>. Walk down (smaller → left, bigger → right) until you reach an <b>empty spot</b>. Put the new node there.</p>
<p>A new value always becomes a <b>leaf</b>. Nothing else moves.</p>
<p>Type your own numbers and watch each one find its home. The <b>order</b> you type them changes the shape!</p>`,
        visual(stage) {
          V.player(stage, {
            code: INSERT_CODE, codeTitle: 'bst_insert.cpp', vizClass: 'tall', speed: 950,
            inputs: [{ name: 'vals', label: 'Insert', value: '50, 30, 70, 20, 40, 60, 80, 35' }],
            hint: treeHint,
            parse: (v) => ({ vals: parseTree(v.vals) }),
            build: (d) => bstInsertFrames(d.vals),
            view: (b) => V.treeView(b),
            legend: [['active', 'comparing now'], ['cmp', 'path so far'], ['done', 'new node']],
            random: () => ({ vals: randomTreeVals(8).join(', ') }),
          });
        },
      },
      {
        title: 'Two ways to walk a tree',
        tag: 'Idea', learn: 3,
        text: `<p>Many problems need you to <b>visit every node</b>. There are two big styles:</p>
<ul><li><span class="key">DFS</span> (depth-first search): dive <b>down</b> one branch to the bottom, then back up and try the next. Like exploring a maze by always taking the first unexplored turn.</li>
<li><span class="key">BFS</span> (breadth-first search): finish <b>one level</b> before going deeper. Like ripples spreading out in a pond.</li></ul>
<p>The numbers above the nodes show the visiting order.</p>`,
        visual(stage) {
          const t = buildBST(SMALL);
          const dfs = ['n8', 'n4', 'n2', 'n6', 'n12', 'n10', 'n14'];
          const bfs = ['n8', 'n4', 'n12', 'n2', 'n6', 'n10', 'n14'];
          DSA.scene(stage, {
            speed: 1000,
            build() {
              const F = [{ tree: t, msg: 'Same tree, two walks. First, <b>DFS</b>: go deep first.' }];
              const lab = {};
              dfs.forEach((id, k) => { lab[id] = String(k + 1); F.push({ tree: t, labels: Object.assign({}, lab), marks: marksFor(dfs.slice(0, k), 'done', { [id]: 'active' }), msg: `DFS visit #${k + 1}: <b>${id.slice(1)}</b>${k === 2 ? ' (hit the bottom, back up)' : ''}` }); });
              F.push({ tree: t, labels: Object.assign({}, lab), marks: marksFor(dfs, 'done'), msg: 'DFS went all the way down the left branch before touching the right one.', wait: 1.6 });
              const lab2 = {};
              F.push({ tree: t, msg: 'Now <b>BFS</b>: one level at a time, left to right.' });
              bfs.forEach((id, k) => { lab2[id] = String(k + 1); F.push({ tree: t, labels: Object.assign({}, lab2), marks: marksFor(bfs.slice(0, k), 'purple', { [id]: 'active' }), msg: `BFS visit #${k + 1}: <b>${id.slice(1)}</b> (level ${k === 0 ? 0 : k < 3 ? 1 : 2})` }); });
              F.push({ tree: t, labels: Object.assign({}, lab2), marks: marksFor(bfs, 'purple'), msg: 'BFS finished each row before moving down.', wait: 1.6 });
              return F;
            },
            view: (b) => V.treeView(b),
          });
        },
      },
      {
        title: 'DFS: pre-order, in-order, post-order',
        tag: 'Try it', learn: 3,
        text: `<p>DFS is easiest with <b>recursion</b>. At each node you do three jobs: visit <b>me</b>, walk my <b>left</b> side, walk my <b>right</b> side. The <b>order</b> of those jobs gives the name:</p>
<ul><li><b>Pre-order</b>: me, left, right (copy a tree, print folders).</li>
<li><b>In-order</b>: left, me, right (sorted order in a BST).</li>
<li><b>Post-order</b>: left, right, me (delete a tree, add up folder sizes).</li></ul>
<p>Blue nodes are waiting on the call stack. Pick an order and press Run.</p>`,
        visual(stage) {
          V.player(stage, {
            code: DFS_CODE, codeTitle: 'dfs.cpp', vizClass: 'tall', speed: 900,
            inputs: [{ name: 'vals', label: 'Tree', value: SMALL.join(', ') }, { name: 'kind', label: 'Order', type: 'select', value: 'pre', options: [['pre', 'Pre-order'], ['in', 'In-order'], ['post', 'Post-order']] }],
            hint: treeHint,
            parse: (v) => ({ root: buildBST(parseTree(v.vals)), kind: v.kind }),
            build: (d) => dfsFrames(d.root, d.kind),
            view: treeAndRowView('visit order'),
            legend: [['active', 'current call'], ['cmp', 'waiting on the call stack'], ['done', 'visited']],
            random: () => ({ vals: randomTreeVals(7).join(', ') }),
          });
        },
      },
      {
        title: 'In-order gives sorted output',
        tag: 'Idea', learn: 3,
        text: `<p>Here is a famous fact: an <b>in-order</b> walk of a BST visits the values in <b>sorted order</b>.</p>
<p>Why? In-order does <b>left, me, right</b>. Everything on the left is smaller, so it all gets written before me. Everything on the right is bigger, so it comes after.</p>
<div class="tip good">Interview trick: to check if a tree is a valid BST, do an in-order walk and make sure each value is bigger than the last one.</div>`,
        visual(stage) {
          const t = buildBST(DEMO);
          DSA.scene(stage, {
            speed: 1100,
            build() {
              const F = dfsFrames(t, 'in', true).map((f) => Object.assign(f, { line: null }));
              F.unshift({ tree: t, out: [], msg: 'Let\'s do an <b>in-order</b> walk of this BST and watch the output row.' });
              const last = F[F.length - 1];
              last.msg = `Look at the row: <b>${last.out.join(' &lt; ')}</b>. Sorted, for free! 🎉`;
              last.wait = 2;
              return F;
            },
            view: treeAndRowView('in-order output'),
          });
        },
      },
      {
        title: 'BFS: level by level with a queue',
        tag: 'Try it', learn: 4,
        text: `<p>BFS uses a <span class="key">queue</span> (first in, first out), like a line at a ticket booth.</p>
<ol><li>Put the root in the queue.</li><li>Take the node at the <b>front</b>, visit it.</li><li>Add its children to the <b>back</b>.</li><li>Repeat until the queue is empty.</li></ol>
<p>Because children wait behind everyone already in line, a whole level is finished before the next one starts.</p>
<div class="tip blue">BFS is the go-to for "level order", "smallest depth" and "right side view" style questions.</div>`,
        visual(stage) {
          V.player(stage, {
            code: BFS_CODE, codeTitle: 'level_order.cpp', vizClass: 'tall', speed: 1000,
            inputs: [{ name: 'vals', label: 'Tree', value: DEMO.join(', ') }],
            hint: treeHint,
            parse: (v) => ({ root: buildBST(parseTree(v.vals)) }),
            build: (d) => bfsFrames(d.root),
            view: (box, d) => combo(box, [
              { make: (el) => V.treeView(el, { maxWidth: 520 }), pick: (f) => ({ tree: f.tree, marks: f.marks }) },
              { title: 'queue', make: (el) => V.stackView(el, { mode: 'queue', itemW: 44, itemH: 44, cap: Math.max(4, maxQueue(d.root)) }), pick: (f) => ({ items: f.q || [], tags: f.q && f.q.length ? { front: 0 } : {} }) },
              { title: 'visit order', make: (el) => V.arrayView(el, { cellW: 36, gap: 5, noIdx: true }), pick: (f) => ({ arr: f.out || [], ids: f.outIds, marks: f.omk || {} }) },
            ]),
            legend: [['active', 'just taken from the queue'], ['cmp', 'waiting in the queue'], ['done', 'visited']],
            random: () => ({ vals: randomTreeVals(9).join(', ') }),
          });
        },
      },
      {
        title: 'Balanced trees vs "sticks"',
        tag: 'Idea', learn: 5,
        text: `<p>A BST is only fast if it is <b>bushy</b> (balanced). Then each step skips about half the nodes, so search, insert and delete cost <b>O(log n)</b>.</p>
<p>But insert numbers that are <b>already sorted</b> (1, 2, 3, …) and every new node goes right. The tree becomes a <b>stick</b>, really just a linked list. Now search is <b>O(n)</b>.</p>
<p>Same numbers, different order, totally different speed!</p>
<div class="tip blue">C++ <code>std::set</code> and <code>std::map</code> use a <b>self-balancing</b> tree (a red-black tree) that reshapes itself, so they stay O(log n) no matter the order.</div>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1500, vizClass: 'tall',
            build() {
              const F = [];
              let t = null;
              for (let v = 1; v <= 7; v++) {
                t = V.bstInsert(t, v);
                F.push({ tree: clone(t), marks: { ['n' + v]: 'done' }, vars: { height: heightOf(t) }, msg: v === 1 ? 'Insert sorted numbers 1, 2, 3… Start with <b>1</b>.' : `Insert <b>${v}</b>. Bigger than everything, so it goes right… again.`, wait: 0.7 });
              }
              const all = ids(t);
              const em = {}; all.slice(1).forEach((id) => (em[id] = 'active'));
              F.push({ tree: clone(t), marks: marksFor(all, 'cmp', { n7: 'done' }), emarks: em, vars: { height: 6, 'looks to find 7': 7 }, msg: 'A <b>stick</b>! Finding 7 takes <b>7 looks</b>, one per node. That is O(n), no better than a list.', wait: 1.6 });
              const b = buildBST([4, 2, 6, 1, 3, 5, 7]);
              F.push({ tree: b, vars: { height: heightOf(b) }, msg: 'Now the <b>same 7 numbers</b> in a mixed order: 4, 2, 6, 1, 3, 5, 7.', wait: 1.4 });
              F.push({ tree: b, marks: { n4: 'cmp', n6: 'cmp', n7: 'done' }, emarks: { n6: 'active', n7: 'active' }, vars: { height: heightOf(b), 'looks to find 7': 3 }, msg: 'Balanced! Finding 7 takes only <b>3 looks</b> (4 → 6 → 7). That is O(log n).', wait: 1.6 });
              return F;
            },
            view: (b) => V.treeView(b),
          });
        },
      },
      {
        title: 'Check yourself',
        tag: 'Quiz', learn: 5,
        text: `<p>Five quick questions. Pick an answer to see if you are right and why.</p><p>You can always jump back to any step.</p>`,
        quiz: [
          { q: 'A node with no children is called a…', options: ['Root', 'Leaf', 'Parent', 'Edge'], answer: 1, why: 'Leaves are at the bottom edge of the tree: they have no children. The root is the top node.' },
          { q: 'In a BST, where are all the values smaller than a node?', options: ['In its right side', 'Only in its parent', 'In its left side', 'Anywhere'], answer: 2, why: 'The BST rule: everything in the left side is smaller, everything in the right side is bigger. It holds at every node.' },
          { q: 'Which walk of a BST prints the values in sorted order?', options: ['Pre-order', 'In-order', 'Post-order', 'Level order'], answer: 1, why: 'In-order is left, me, right. The smaller values (left) come before me and the bigger ones (right) after, so the output is sorted.' },
          { q: 'BFS (level order) needs which helper structure?', options: ['A stack', 'A queue', 'A hash map', 'A sorted array'], answer: 1, why: 'A queue is first in, first out, so nodes from one level are all handled before their children on the next level.' },
          { q: 'You insert 10, 20, 30, 40, 50 (in that order) into an empty BST. How fast is searching it now?', options: ['O(1)', 'O(log n)', 'O(n)', 'O(n²)'], answer: 2, why: 'Sorted inserts all go right, making a stick (a linked list in disguise). A search may visit every node: O(n).' },
        ],
      },
    ],
  });
})();
