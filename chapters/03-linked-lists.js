/* Chapter 3 — Linked lists */
(function () {
  const h = V.h;
  let uid = 0;
  const mkNodes = (vals) => vals.map((v) => ({ id: 'L' + uid++, v }));
  const all = (n, cls) => Object.fromEntries(Array.from({ length: n }, (_, i) => [i, cls]));
  const before = (k, cls) => Object.fromEntries(Array.from({ length: k }, (_, i) => [i, cls]));
  const listInput = (value) => ({ name: 'list', label: 'List', value });
  const parseList = (s, min = 1) => V.parseNums(s, { min, max: 7 });

  const TRAV_CODE = `
void printList(Node* head) {
    Node* cur = head;              // start at the head
    while (cur != nullptr) {       // until we fall off the end
        cout << cur->val << " ";
        cur = cur->next;           // hop to the next node
    }
}`;
  const GET_CODE = `
int getAt(Node* head, int k) {
    Node* cur = head;
    for (int i = 0; i < k; i++) {
        cur = cur->next;           // must hop one at a time
    }
    return cur->val;
}`;
  const FRONT_CODE = `
Node* pushFront(Node* head, int x) {
    Node* node = new Node(x);      // 1. make the new node
    node->next = head;             // 2. point it at the old head
    head = node;                   // 3. it becomes the new head
    return head;
}`;
  const INSERT_CODE = `
// insert x so it ends up at position pos (pos >= 1)
void insertAt(Node* head, int pos, int x) {
    Node* prev = head;
    for (int i = 0; i < pos - 1; i++)
        prev = prev->next;         // walk to the node before pos
    Node* node = new Node(x);
    node->next = prev->next;       // 1. new node -> the rest
    prev->next = node;             // 2. prev -> new node
}`;
  const DEL_CODE = `
Node* removeValue(Node* head, int x) {
    if (head->val == x) return head->next;  // removing the head
    Node* prev = head;
    while (prev->next && prev->next->val != x)
        prev = prev->next;                  // find the node BEFORE x
    if (prev->next) {
        Node* doomed = prev->next;
        prev->next = doomed->next;          // skip over it
        delete doomed;                      // free its memory
    }
    return head;
}`;
  const REV_CODE = `
Node* reverse(Node* head) {
    Node* prev = nullptr;
    Node* cur = head;
    while (cur != nullptr) {
        Node* nxt = cur->next;     // 1. remember the rest
        cur->next = prev;          // 2. flip the arrow
        prev = cur;                // 3. step prev forward
        cur = nxt;                 // 4. step cur forward
    }
    return prev;                   // prev is the new head
}`;
  const MID_CODE = `
Node* middle(Node* head) {
    Node* slow = head;
    Node* fast = head;
    while (fast != nullptr && fast->next != nullptr) {
        slow = slow->next;         // 1 hop
        fast = fast->next->next;   // 2 hops
    }
    return slow;                   // fast reached the end
}`;

  DSA.chapter({
    id: 'linked-lists',
    num: 3,
    icon: '⛓️',
    title: 'Linked lists',
    blurb: 'Boxes joined by arrows instead of sitting side by side. Learn how to walk, insert, delete and reverse a linked list, plus the fast/slow pointer trick.',
    learn: [
      'Nodes, next pointers, head and NULL',
      'Walking a list (and why there is no arr[i])',
      'Inserting by re-pointing arrows',
      'Deleting a node',
      'Reversing a list & fast/slow pointers',
      'Arrays vs linked lists',
    ],
    steps: [
      {
        title: 'A treasure hunt',
        tag: 'Analogy', learn: 0,
        text: `<p>Remember a treasure hunt? The first clue tells you where the second clue is hidden, the second tells you where the third is, and so on. The last clue says "the end".</p>
<p>A <b>linked list</b> works the same way. Each box (called a <b>node</b>) holds a value <b>and</b> an arrow to the next node.</p>
<p>Unlike an array, the nodes can live <b>anywhere in memory</b>. The arrows hold them together.</p>`,
        visual(stage) {
          const nodes = mkNodes([12, 7, 30, 4]);
          DSA.scene(stage, {
            speed: 1200,
            build() {
              const F = [];
              for (let k = 1; k <= nodes.length; k++) F.push({ nodes: nodes.slice(0, k), marks: { [k - 1]: 'active' }, ptrsUp: { head: 0 }, msg: k === 1 ? 'The first clue (node) holds <b>12</b>. Its arrow will point to the next clue.' : `Follow the arrow to the next node: <b>${nodes[k - 1].v}</b>.` });
              F.push({ nodes, ptrsUp: { head: 0 }, msg: 'The last node points to <b>NULL</b>, meaning "the end of the hunt".', wait: 2 });
              return F;
            },
            view: (b) => V.listView(b),
          });
        },
      },
      {
        title: 'What is inside a node?',
        tag: 'Idea', learn: 0,
        text: `<p>Each node has two parts:</p>
<ul><li><b>val</b>: the data (here, a number)</li><li><b>next</b>: a <b>pointer</b> (an address) to the next node</li></ul>
<p>In C++ we describe a node with a <code>struct</code>:</p>
<p>The last node's <code>next</code> is <code>nullptr</code> (NULL): it points to nothing.</p>
<div class="tip blue">The <code>-&gt;</code> arrow in C++ means "go into the node this pointer points to". So <code>cur-&gt;val</code> is the value of the node <code>cur</code> points at.</div>`,
        visual(stage) {
          const nodes = mkNodes([5, 9, 2]);
          const box = h('div');
          stage.appendChild(box);
          DSA.scene(box, {
            speed: 1500,
            build: () => [
              { nodes, msg: 'Three nodes. Each one is a little two-part box.' },
              { nodes, marks: { 0: 'active' }, ptrs: { val: 0 }, msg: 'The left part is <b>val</b>: this node stores 5.' },
              { nodes, marks: { 0: 'cmp' }, linkMarks: { 0: 'done' }, ptrs: { next: 0 }, msg: 'The right part is <b>next</b>: the address of the node holding 9. We draw it as an arrow.' },
              { nodes, marks: { 2: 'cmp' }, ptrs: { 'next = nullptr': 2 }, msg: "The last node's next is <b>nullptr</b>, so it points at NULL." },
            ],
            view: (b) => V.listView(b),
          });
          stage.appendChild(V.code(`
struct Node {
    int val;        // the data
    Node* next;     // pointer to the next node
    Node(int x) : val(x), next(nullptr) {}
};`, 'node.cpp').el);
        },
      },
      {
        title: 'head: the only way in',
        tag: 'Idea', learn: 0,
        text: `<p>We keep one pointer to the <b>first</b> node. It is called <b>head</b>.</p>
<p>From head you can reach every node by following arrows. But you can only go <b>forward</b>, one hop at a time.</p>
<div class="tip">If you lose head (overwrite it by mistake), the whole list is lost: nothing points to the first node any more. Many linked-list bugs come from this.</div>`,
        visual(stage) {
          const nodes = mkNodes([8, 3, 6, 1]);
          DSA.scene(stage, {
            speed: 1500,
            build: () => [
              { nodes, ptrsUp: { head: 0 }, marks: { 0: 'active' }, msg: '<b>head</b> points at the first node.' },
              { nodes, ptrsUp: { head: 0 }, linkMarks: { 0: 'done', 1: 'done', 2: 'done' }, msg: 'From head we can follow the arrows to every node.' },
              { nodes, ptrsUp: { head: 2 }, marks: { 0: 'dim', 1: 'dim', 2: 'active' }, msg: 'Oops! If we move head to the 3rd node by mistake…' },
              { nodes, ptrsUp: { head: 2 }, marks: { 0: 'no', 1: 'no' }, msg: '…nothing points to 8 or 3 any more. They are lost forever (a memory leak). Always keep head safe!' },
            ],
            view: (b) => V.listView(b),
          });
        },
      },
      {
        title: 'Walking the list',
        tag: 'Try it', learn: 1,
        text: `<p>To visit every node we use a helper pointer, usually called <b>cur</b> (current):</p>
<ol><li>Start with <code>cur = head</code>.</li><li>Use the node: <code>cur-&gt;val</code>.</li><li>Hop: <code>cur = cur-&gt;next</code>.</li><li>Stop when <code>cur</code> becomes <code>nullptr</code>.</li></ol>
<p>Visiting all n nodes is <b>O(n)</b>, just like looping over an array.</p>`,
        visual(stage) {
          V.player(stage, {
            code: TRAV_CODE, codeTitle: 'print_list.cpp',
            inputs: [listInput('4, 9, 2, 7, 5')],
            parse: (v) => ({ vals: parseList(v.list) }),
            build({ vals }) {
              const nodes = mkNodes(vals), n = vals.length, F = [];
              let out = [];
              F.push({ nodes, ptrsUp: { head: 0 }, ptrs: { cur: 0 }, marks: { 0: 'active' }, vars: { printed: '—' }, line: 2, msg: 'cur starts at head.' });
              for (let i = 0; i < n; i++) {
                F.push({ nodes, ptrsUp: { head: 0 }, ptrs: { cur: i }, marks: Object.assign(before(i, 'done'), { [i]: 'active' }), vars: { printed: out.join(' ') || '—' }, line: 3, msg: `cur is not NULL, so keep going.` });
                out.push(vals[i]);
                F.push({ nodes, ptrsUp: { head: 0 }, ptrs: { cur: i }, marks: Object.assign(before(i, 'done'), { [i]: 'active' }), vars: { printed: out.join(' ') }, line: 4, msg: `Print cur->val = <b>${vals[i]}</b>.` });
                F.push({ nodes, ptrsUp: { head: 0 }, ptrs: { cur: i + 1 }, linkMarks: { [i]: 'done' }, marks: Object.assign(before(i + 1, 'done'), i + 1 < n ? { [i + 1]: 'active' } : {}), vars: { printed: out.join(' ') }, line: 5, msg: i + 1 < n ? `Hop along the arrow: cur = cur->next (the node with ${vals[i + 1]}).` : 'Hop: cur = cur->next, which is <b>NULL</b>.' });
              }
              F.push({ nodes, ptrsUp: { head: 0 }, ptrs: { cur: n }, marks: all(n, 'done'), vars: { printed: out.join(' ') }, line: 3, msg: `cur is NULL, so the loop stops. Printed: <b>${out.join(' ')}</b>.` });
              return F;
            },
            view: (b) => V.listView(b),
            random: () => ({ list: V.randInts(5, 1, 50).join(', ') }),
          });
        },
      },
      {
        title: 'No shortcut to the k-th node',
        tag: 'Try it', learn: 1,
        text: `<p>With an array, <code>arr[5]</code> is one jump. A linked list has <b>no index math</b>: the nodes are scattered in memory, so the only way to reach node k is to <b>hop k times</b> from head.</p>
<p>Getting the k-th item is <b>O(k)</b>, which is <b>O(n)</b> in the worst case. This is the big weakness of linked lists.</p>`,
        visual(stage) {
          V.player(stage, {
            code: GET_CODE, codeTitle: 'get_at.cpp',
            inputs: [listInput('10, 20, 30, 40, 50, 60'), { name: 'k', label: 'k', value: '4', small: true }],
            parse(v) { const vals = parseList(v.list); return { vals, k: V.parseInt1(v.k, 'k', 0, vals.length - 1) }; },
            build({ vals, k }) {
              const nodes = mkNodes(vals), F = [];
              F.push({ nodes, ptrsUp: { head: 0 }, ptrs: { cur: 0 }, marks: { 0: 'active' }, vars: { k, i: 0, hops: 0 }, line: 2, msg: `We want the node at position ${k}. Start at head.` });
              for (let i = 0; i < k; i++) {
                F.push({ nodes, ptrsUp: { head: 0 }, ptrs: { cur: i + 1 }, linkMarks: { [i]: 'done' }, marks: Object.assign(before(i + 1, 'dim'), { [i + 1]: 'active' }), vars: { k, i: i + 1, hops: i + 1 }, line: 4, msg: `Hop ${i + 1}: cur = cur->next.` });
              }
              F.push({ nodes, ptrsUp: { head: 0 }, ptrs: { cur: k }, marks: Object.assign(before(k, 'dim'), { [k]: 'found' }), vars: { k, hops: k }, line: 6, msg: `Reached position ${k}: value <b>${vals[k]}</b>, after <b>${k}</b> hop${k === 1 ? '' : 's'}. An array would need 1 step.` });
              return F;
            },
            view: (b) => V.listView(b),
          });
        },
      },
      {
        title: 'Insert at the front: O(1)',
        tag: 'Try it', learn: 2,
        text: `<p>Here linked lists shine. To add a node at the front, nothing has to shift. We just <b>re-point two arrows</b>:</p>
<ol><li>Make the new node.</li><li>Point its <code>next</code> at the current head.</li><li>Move <code>head</code> to the new node.</li></ol>
<p>Three steps, whatever the length: <b>O(1)</b>. (An array needs O(n) shifts for this.)</p>`,
        visual(stage) {
          V.player(stage, {
            code: FRONT_CODE, codeTitle: 'push_front.cpp',
            inputs: [listInput('8, 3, 6'), { name: 'x', label: 'new value', value: '5', small: true }],
            parse: (v) => ({ vals: parseList(v.list), x: V.parseInt1(v.x, 'the value') }),
            build({ vals, x }) {
              const nodes = mkNodes(vals);
              const nn = { id: 'L' + uid++, v: x };
              return [
                { nodes, ptrsUp: { head: 0 }, vars: { x }, line: 1, msg: `We want <b>${x}</b> at the front.` },
                { nodes, float: Object.assign({ at: 0, shift: true }, nn), ptrsUp: { head: 0 }, ptrs: { node: 'float' }, vars: { x }, line: 2, msg: `Step 1: create a new node holding ${x}. It is not connected yet.` },
                { nodes, float: Object.assign({ at: 0, shift: true, next: true }, nn), ptrsUp: { head: 0 }, ptrs: { node: 'float' }, vars: { x }, line: 3, msg: 'Step 2: node->next = head. The new node now points to the old first node.' },
                { nodes, float: Object.assign({ at: 0, shift: true, next: true }, nn), ptrsUp: { head: 'float' }, vars: { x }, line: 4, msg: 'Step 3: head = node. The new node is officially first.' },
                { nodes: [nn].concat(nodes), marks: { 0: 'found' }, ptrsUp: { head: 0 }, vars: { x }, line: 5, msg: `Done! <b>${x}</b> is at the front. No other node moved: <b>O(1)</b>.` },
              ];
            },
            view: (b) => V.listView(b),
          });
        },
      },
      {
        title: 'Insert in the middle',
        tag: 'Try it', learn: 2,
        text: `<p>To insert after some node <b>prev</b>:</p>
<ol><li>New node points to what prev pointed to: <code>node-&gt;next = prev-&gt;next</code></li><li>prev points to the new node: <code>prev-&gt;next = node</code></li></ol>
<div class="tip"><b>Order matters!</b> If you do step 2 first, you overwrite <code>prev-&gt;next</code> and lose the rest of the list. Always connect the new node first, then break the old link.</div>
<p>The re-pointing is O(1). Walking to prev is O(n).</p>`,
        visual(stage) {
          V.player(stage, {
            code: INSERT_CODE, codeTitle: 'insert_at.cpp',
            inputs: [listInput('2, 4, 8, 10'), { name: 'pos', label: 'position', value: '2', small: true }, { name: 'x', label: 'value', value: '6', small: true }],
            parse(v) { const vals = parseList(v.list, 1); return { vals, pos: V.parseInt1(v.pos, 'position', 1, vals.length), x: V.parseInt1(v.x, 'the value') }; },
            build({ vals, pos, x }) {
              const nodes = mkNodes(vals), F = [];
              const nn = { id: 'L' + uid++, v: x };
              F.push({ nodes, ptrsUp: { head: 0 }, ptrs: { prev: 0 }, marks: { 0: 'active' }, vars: { pos, x }, line: 4, msg: `Goal: ${x} at position ${pos}. Walk prev to position ${pos - 1} (the node just before).` });
              for (let i = 0; i < pos - 1; i++) F.push({ nodes, ptrsUp: { head: 0 }, ptrs: { prev: i + 1 }, linkMarks: { [i]: 'done' }, marks: { [i + 1]: 'active' }, vars: { pos, x, i: i + 1 }, line: 6, msg: `prev = prev->next.` });
              const p = pos - 1;
              F.push({ nodes, ptrsUp: { head: 0 }, ptrs: { prev: p, node: 'float' }, float: Object.assign({ at: pos, shift: true }, nn), marks: { [p]: 'active' }, vars: { pos, x }, line: 7, msg: `Create the new node (${x}).` });
              F.push({ nodes, ptrsUp: { head: 0 }, ptrs: { prev: p, node: 'float' }, float: Object.assign({ at: pos, shift: true, next: true }, nn), marks: { [p]: 'active' }, vars: { pos, x }, line: 8, msg: pos < vals.length ? `Step 1: node->next = prev->next. ${x} now points to ${vals[pos]}. Nothing is lost yet.` : `Step 1: node->next = prev->next, which is NULL.` });
              F.push({ nodes, ptrsUp: { head: 0 }, ptrs: { prev: p, node: 'float' }, float: Object.assign({ at: pos, shift: true, next: true, prev: true }, nn), marks: { [p]: 'active' }, vars: { pos, x }, line: 9, msg: `Step 2: prev->next = node. ${vals[p]} now points to ${x}.` });
              const res = nodes.slice(); res.splice(pos, 0, nn);
              F.push({ nodes: res, ptrsUp: { head: 0 }, marks: { [pos]: 'found' }, vars: { pos, x }, line: 9, msg: `Inserted! Only 2 arrows changed. The rest of the list did not move.` });
              return F;
            },
            view: (b) => V.listView(b),
          });
        },
      },
      {
        title: 'Deleting a node',
        tag: 'Try it', learn: 3,
        text: `<p>To remove a node, make the node <b>before</b> it point <b>past</b> it:</p>
<p><code>prev-&gt;next = doomed-&gt;next;</code></p>
<p>Now nothing points to it, so it has left the list. In C++ we also <code>delete</code> it to give its memory back.</p>
<div class="tip blue">Special case: deleting the <b>head</b>. There is no node before it, so we just move head forward.</div>`,
        visual(stage) {
          V.player(stage, {
            code: DEL_CODE, codeTitle: 'remove_value.cpp',
            inputs: [listInput('3, 8, 5, 12, 7'), { name: 'x', label: 'delete', value: '5', small: true }],
            parse: (v) => ({ vals: parseList(v.list, 2), x: V.parseInt1(v.x, 'the value') }),
            build({ vals, x }) {
              const nodes = mkNodes(vals), n = vals.length, F = [];
              if (vals[0] === x) {
                F.push({ nodes, ptrsUp: { head: 0 }, marks: { 0: 'no' }, vars: { x }, line: 2, msg: `The head itself holds ${x}.` });
                F.push({ nodes, skip: 0, ptrsUp: { head: 1 }, vars: { x }, line: 2, msg: 'Just move head to the second node. The old head is out of the list.' });
                F.push({ nodes: nodes.slice(1), marks: { 0: 'done' }, ptrsUp: { head: 0 }, vars: { x }, line: 2, msg: `Removed ${x}. O(1)!` });
                return F;
              }
              let p = 0;
              F.push({ nodes, ptrsUp: { head: 0 }, ptrs: { prev: 0 }, marks: { 0: 'active' }, vars: { x }, line: 3, msg: `Head is not ${x}. Start prev at head and look one node ahead.` });
              while (p + 1 < n && vals[p + 1] !== x) {
                F.push({ nodes, ptrsUp: { head: 0 }, ptrs: { prev: p }, marks: { [p]: 'active', [p + 1]: 'no' }, vars: { x, 'prev->next->val': vals[p + 1] }, line: 4, msg: `prev->next holds ${vals[p + 1]}, not ${x}. Move on.` });
                p++;
                F.push({ nodes, ptrsUp: { head: 0 }, ptrs: { prev: p }, marks: { [p]: 'active' }, vars: { x }, line: 5, msg: 'prev = prev->next.' });
              }
              if (p + 1 >= n) { F.push({ nodes, ptrsUp: { head: 0 }, marks: all(n, 'dim'), vars: { x }, line: 6, msg: `Reached the end. ${x} is not in the list, nothing to delete.` }); return F; }
              F.push({ nodes, ptrsUp: { head: 0 }, ptrs: { prev: p, doomed: p + 1 }, marks: { [p]: 'active', [p + 1]: 'no' }, vars: { x }, line: [6, 7], msg: `Found it: prev->next holds <b>${x}</b>. Call it doomed.` });
              F.push({ nodes, skip: p + 1, ptrsUp: { head: 0 }, ptrs: { prev: p }, marks: { [p]: 'active' }, vars: { x }, line: 8, msg: `prev->next = doomed->next. ${vals[p]} now skips straight ${p + 2 < n ? 'to ' + vals[p + 2] : 'to NULL'}.` });
              const res = nodes.slice(); res.splice(p + 1, 1);
              F.push({ nodes: res, ptrsUp: { head: 0 }, vars: { x }, line: 9, msg: `delete doomed: its memory is freed. ${x} is gone, and only one arrow changed.` });
              return F;
            },
            view: (b) => V.listView(b),
          });
        },
      },
      {
        title: 'Reverse a linked list',
        tag: 'Try it', learn: 4,
        text: `<p>A classic interview question. We walk the list once and <b>flip every arrow</b> to point backwards.</p>
<p>Three pointers do the job:</p>
<ul><li><b>prev</b>: the part already reversed (starts as NULL)</li><li><b>cur</b>: the node we are flipping</li><li><b>nxt</b>: a bookmark to the rest, so we don't lose it</li></ul>
<p>Each round: save nxt, flip cur's arrow, step prev and cur forward. <b>O(n) time, O(1) space.</b></p>`,
        visual(stage) {
          V.player(stage, {
            code: REV_CODE, codeTitle: 'reverse_list.cpp',
            inputs: [listInput('1, 2, 3, 4, 5')],
            parse: (v) => ({ vals: parseList(v.list, 1).slice(0, 6) }),
            build({ vals }) {
              const nodes = mkNodes(vals), n = vals.length, F = [];
              const next = vals.map((_, i) => (i + 1 < n ? i + 1 : -1));
              let prev = -1, cur = 0;
              const snap = (extra) => Object.assign({ nodes, next: next.slice(), ptrs: { prev, cur }, ptrsUp: { head: 0 } }, extra);
              const name = (i) => (i < 0 || i >= n ? 'NULL' : vals[i]);
              F.push(snap({ ptrs: { prev, cur }, vars: { prev: 'NULL', cur: name(cur), nxt: '—' }, line: [2, 3], msg: 'prev starts as NULL, cur starts at head.' }));
              while (cur < n) {
                const nxt = cur + 1;
                F.push(snap({ ptrs: { prev, cur }, ptrsUp: { nxt }, marks: { [cur]: 'active' }, vars: { prev: name(prev), cur: name(cur), nxt: name(nxt) }, line: 5, msg: `Bookmark the rest: nxt = cur->next (${name(nxt)}).` }));
                next[cur] = prev;
                F.push(snap({ ptrs: { prev, cur }, ptrsUp: { nxt }, marks: { [cur]: 'active' }, linkMarks: { [cur]: 'swap' }, vars: { prev: name(prev), cur: name(cur), nxt: name(nxt) }, line: 6, msg: `Flip: cur->next = prev. ${name(cur)} now points back to ${name(prev)}.` }));
                prev = cur;
                F.push(snap({ ptrs: { prev, cur }, ptrsUp: { nxt }, vars: { prev: name(prev), cur: name(cur), nxt: name(nxt) }, line: 7, msg: 'prev = cur.' }));
                cur = nxt;
                F.push(snap({ ptrs: { prev, cur }, ptrsUp: { nxt }, vars: { prev: name(prev), cur: name(cur), nxt: name(nxt) }, line: 8, msg: `cur = nxt.${cur >= n ? ' cur is NULL now, so the loop ends.' : ''}` }));
              }
              F.push(snap({ ptrs: { prev }, ptrsUp: { head: n - 1 }, marks: all(n, 'done'), vars: { 'new head': name(n - 1) }, line: 10, msg: `Return prev: <b>${name(n - 1)}</b> is the new head. Read the arrows from right to left: ${vals.slice().reverse().join(' → ')} → NULL.` }));
              return F;
            },
            view: (b) => V.listView(b, { leftNull: true }),
          });
        },
      },
      {
        title: 'Fast and slow pointers',
        tag: 'Try it', learn: 4,
        text: `<p>How do you find the <b>middle</b> of a list in one pass, without knowing its length?</p>
<p>Send two runners from the start. <b>slow</b> hops 1 node at a time, <b>fast</b> hops 2. When fast reaches the end, slow has gone exactly half as far: <b>the middle!</b></p>
<div class="tip good">The same trick detects a <b>loop</b> in a list: if fast ever lands on slow, the list goes round in a circle.</div>`,
        visual(stage) {
          V.player(stage, {
            code: MID_CODE, codeTitle: 'middle.cpp',
            inputs: [listInput('1, 2, 3, 4, 5, 6, 7')],
            parse: (v) => ({ vals: parseList(v.list, 1) }),
            build({ vals }) {
              const nodes = mkNodes(vals), n = vals.length, F = [];
              let s = 0, f = 0;
              F.push({ nodes, ptrsUp: { head: 0 }, ptrs: { slow: s, fast: f }, vars: { slow: vals[s], fast: vals[f] }, line: [2, 3], msg: 'Both start at head.' });
              while (f < n && f + 1 < n) {
                F.push({ nodes, ptrsUp: { head: 0 }, ptrs: { slow: s, fast: f }, marks: { [f]: 'cmp' }, vars: { slow: vals[s], fast: vals[f] }, line: 4, msg: 'fast and fast->next both exist, so keep running.' });
                s++;
                F.push({ nodes, ptrsUp: { head: 0 }, ptrs: { slow: s, fast: f }, marks: { [s]: 'active' }, vars: { slow: vals[s], fast: vals[f] }, line: 5, msg: 'slow hops <b>1</b>.' });
                f += 2;
                F.push({ nodes, ptrsUp: { head: 0 }, ptrs: { slow: s, fast: f }, marks: { [s]: 'active', [f]: 'cmp' }, vars: { slow: vals[s], fast: f < n ? vals[f] : 'NULL' }, line: 6, msg: `fast hops <b>2</b>${f >= n ? ' and falls off the end' : ''}.` });
              }
              F.push({ nodes, ptrsUp: { head: 0 }, ptrs: { slow: s, fast: Math.min(f, n) }, marks: { [s]: 'found' }, vars: { middle: vals[s] }, line: 8, msg: `fast can't go on. slow is at the middle: <b>${vals[s]}</b>.` });
              return F;
            },
            view: (b) => V.listView(b),
            random: () => ({ list: V.randInts(4 + Math.floor(Math.random() * 4), 1, 30).join(', ') }),
          });
        },
      },
      {
        title: 'Arrays vs linked lists',
        tag: 'Idea', learn: 5,
        text: `<p>Neither is "better". They are good at opposite things:</p>
<ul><li>Need to <b>jump to item k</b> a lot? → array</li><li>Need to <b>add/remove at the front</b> (or at a node you already have) a lot? → linked list</li></ul>
<p>A <b>doubly linked list</b> also has a <code>prev</code> pointer in each node, so you can walk both ways and delete a node in O(1) if you hold a pointer to it. C++'s <code>std::list</code> is doubly linked.</p>
<div class="tip">In practice, <code>vector</code> is usually faster for small data because its boxes sit together in memory (the CPU cache loves that).</div>`,
        visual(stage) {
          const rows = [['Read item k', 'O(1)', 'O(n)'], ['Insert/delete at front', 'O(n)', 'O(1)'], ['Insert/delete at end', 'O(1)*', 'O(1) with a tail pointer'], ['Insert/delete in middle', 'O(n)', 'O(1) once you are there'], ['Search', 'O(n)', 'O(n)'], ['Extra memory', 'none', 'one pointer per node']];
          stage.appendChild(h('table', { class: 'big-o-table' }, h('tr', null, h('th', null, 'Operation'), h('th', null, 'Array / vector'), h('th', null, 'Linked list')), rows.map((r, i) => h('tr', { class: 'fade-in', style: { animationDelay: i * 0.12 + 's' } }, h('td', { style: { fontFamily: 'var(--font)' } }, r[0]), h('td', { class: 'mono' }, r[1]), h('td', { class: 'mono' }, r[2])))));
          stage.appendChild(V.code(`
struct DNode {
    int val;
    DNode* prev;   // arrow backwards
    DNode* next;   // arrow forwards
};
list<int> L = {1, 2, 3};   // C++ doubly linked list
L.push_front(0);           // O(1)
L.push_back(4);            // O(1)`, 'doubly_linked.cpp').el);
        },
      },
      {
        title: 'Check yourself',
        tag: 'Quiz', learn: 5,
        text: '<p>Five questions on linked lists. Tap an answer to see why.</p>',
        quiz: [
          { q: 'What does each node in a singly linked list store?', options: ['Only a value', 'A value and a pointer to the next node', 'A value and its index', 'Pointers to every other node'], answer: 1, why: 'A node holds its data (val) plus next, the address of the following node.' },
          { q: 'How long does it take to reach the 1000th node?', options: ['O(1)', 'O(log n)', 'O(n): hop one node at a time', 'It is impossible'], answer: 2, why: 'There is no index math in a linked list; you must follow 999 arrows from head.' },
          { q: 'Inserting a new node at the front of a linked list is…', options: ['O(1)', 'O(n)', 'O(n²)', 'O(log n)'], answer: 0, why: 'Make the node, point it at head, move head: three steps no matter how long the list is.' },
          { q: 'When inserting node after prev, which line must come first?', options: ['prev->next = node', 'node->next = prev->next', 'delete prev', 'head = node'], answer: 1, why: 'Connect the new node to the rest first. If you overwrite prev->next first, you lose the rest of the list.' },
          { q: 'slow moves 1 step, fast moves 2 steps. When fast reaches the end, where is slow?', options: ['At the head', 'At the end too', 'In the middle', 'Two nodes behind fast'], answer: 2, why: 'slow covers half the distance fast covers, so it stops at the middle of the list.' },
        ],
      },
    ],
  });
})();
