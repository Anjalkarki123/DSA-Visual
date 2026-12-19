/* Chapter 4 — Stacks and queues: LIFO piles, FIFO lines, bracket matching, a BFS preview, deque */
(function () {
  const h = V.h;

  /* ---------- shared helpers ---------- */
  const CAP = 7;
  const topTag = (items) => ({ top: items.length ? items.length - 1 : null });
  const qTags = (items) => (items.length > 1 ? { front: 0, back: items.length - 1 } : items.length ? { front: 0 } : {});
  const topOf = (items) => (items.length ? items[items.length - 1].v : '—');
  const frontOf = (items) => (items.length ? items[0].v : '—');
  const backOf = (items) => (items.length ? items[items.length - 1].v : '—');
  const mk = (i, cls) => (i == null || i < 0 ? {} : { [i]: cls });
  // The player rebuilds its view on every button press. Keep one view alive across
  // presses so plates already on screen stay put and only the change animates.
  function keepView(make) {
    let p = null;
    return (b) => {
      if (!p) { const holder = h('div', { style: { width: '100%' } }); p = { holder, v: make(holder) }; }
      b.appendChild(p.holder);
      return p.v;
    };
  }

  function parseVal(str) {
    const s = String(str).trim();
    if (!s) throw new Error('Type a number in the Value box first.');
    if (!/^-?\d+$/.test(s)) throw new Error(`"${s}" is not a whole number. Try something like 7.`);
    const n = parseInt(s, 10);
    if (n < -99 || n > 999) throw new Error('Please keep values between -99 and 999 so they fit on a plate.');
    return n;
  }

  /* ---------- 1. stack push / pop / top (pure) ---------- */
  const STACK_CODE = `
stack<int> s;              // an empty pile

void pushPlate(int x) {
    s.push(x);             // put x on the top
}

void popPlate() {
    if (s.empty()) return; // nothing to take
    s.pop();               // remove the top
}

int peek() {
    return s.top();        // look, don't remove
}`;
  // state: {items:[{id,v}], next}. Returns {items, next, frames}. Throws friendly errors.
  function stackStep(state, op, val) {
    const items = state.items.map((x) => ({ ...x }));
    let next = state.next;
    const F = [];
    const vv = (it) => ({ size: it.length, top: topOf(it) });
    if (op === 'push') {
      if (items.length >= CAP) throw new Error(`The pile is full in this demo (${CAP} plates). Pop one first.`);
      F.push({ items: items.slice(), tags: topTag(items), vars: vv(items), line: 3, msg: `Push <b>${val}</b>. New plates always go on the <b>top</b>.` });
      const after = items.concat([{ id: 'p' + next, v: val }]);
      next++;
      F.push({ items: after, tags: topTag(after), marks: mk(after.length - 1, 'active'), vars: vv(after), line: 4, msg: `<b>${val}</b> is now on top. We only touched one plate: <b>O(1)</b>.` });
      return { items: after, next, frames: F };
    }
    if (op === 'pop') {
      if (!items.length) {
        F.push({ items, tags: {}, vars: vv(items), line: 8, msg: 'The pile is <b>empty</b>, so there is nothing to pop. Good thing we checked <code>empty()</code>!' });
        return { items, next, frames: F };
      }
      const t = items[items.length - 1].v;
      F.push({ items: items.slice(), tags: topTag(items), marks: mk(items.length - 1, 'swap'), vars: vv(items), line: 8, msg: `Not empty. The top plate is <b>${t}</b>.` });
      const after = items.slice(0, -1);
      F.push({ items: after, tags: topTag(after), marks: mk(after.length - 1, 'active'), vars: vv(after), line: 9, msg: after.length ? `Popped <b>${t}</b>. The new top is <b>${topOf(after)}</b>.` : `Popped <b>${t}</b>. The pile is empty now.` });
      return { items: after, next, frames: F };
    }
    // top
    if (!items.length) {
      F.push({ items, tags: {}, vars: vv(items), line: 13, msg: 'Empty pile! Calling <code>top()</code> now would crash. Always check <code>empty()</code> first.' });
      return { items, next, frames: F };
    }
    F.push({ items: items.slice(), tags: topTag(items), marks: mk(items.length - 1, 'cmp'), vars: vv(items), line: 13, msg: `<code>top()</code> is <b>${topOf(items)}</b>. We only look. Nothing is removed.` });
    return { items, next, frames: F };
  }

  /* ---------- 2. queue enqueue / dequeue / front (pure) ---------- */
  const QUEUE_CODE = `
queue<int> q;              // an empty line

void join(int x) {
    q.push(x);             // x joins at the BACK
}

void serve() {
    if (q.empty()) return; // nobody waiting
    q.pop();               // FRONT person leaves
}

int whoIsNext() {
    return q.front();      // look, don't remove
}`;
  function queueStep(state, op, val) {
    const items = state.items.map((x) => ({ ...x }));
    let next = state.next;
    const F = [];
    const vv = (it) => ({ size: it.length, front: frontOf(it), back: backOf(it) });
    if (op === 'enqueue') {
      if (items.length >= CAP) throw new Error(`The line is full in this demo (${CAP} people). Dequeue someone first.`);
      F.push({ items: items.slice(), tags: qTags(items), vars: vv(items), line: 3, msg: `Enqueue <b>${val}</b>. Newcomers always join at the <b>back</b>.` });
      const after = items.concat([{ id: 'q' + next, v: val }]);
      next++;
      F.push({ items: after, tags: qTags(after), marks: mk(after.length - 1, 'active'), vars: vv(after), line: 4, msg: `<b>${val}</b> is at the back. Nobody else moved: <b>O(1)</b>.` });
      return { items: after, next, frames: F };
    }
    if (op === 'dequeue') {
      if (!items.length) {
        F.push({ items, tags: {}, vars: vv(items), line: 8, msg: 'The line is <b>empty</b>. Nobody to serve.' });
        return { items, next, frames: F };
      }
      const f = items[0].v;
      F.push({ items: items.slice(), tags: qTags(items), marks: mk(0, 'swap'), vars: vv(items), line: 8, msg: `Not empty. <b>${f}</b> is at the front, so ${f} goes first.` });
      const after = items.slice(1);
      F.push({ items: after, tags: qTags(after), marks: mk(after.length ? 0 : null, 'active'), vars: vv(after), line: 9, msg: after.length ? `<b>${f}</b> left. Everyone steps up. Next is <b>${frontOf(after)}</b>.` : `<b>${f}</b> left. The line is empty now.` });
      return { items: after, next, frames: F };
    }
    if (!items.length) {
      F.push({ items, tags: {}, vars: vv(items), line: 13, msg: 'Empty line! <code>front()</code> would crash here. Check <code>empty()</code> first.' });
      return { items, next, frames: F };
    }
    F.push({ items: items.slice(), tags: qTags(items), marks: mk(0, 'cmp'), vars: vv(items), line: 13, msg: `<code>front()</code> is <b>${frontOf(items)}</b>. We only look. Nobody leaves.` });
    return { items, next, frames: F };
  }

  /* ---------- 3. valid parentheses (pure) ---------- */
  const PAREN_CODE = `
bool isValid(string str) {
    stack<char> st;
    for (char c : str) {
        if (c == '(' || c == '[' || c == '{') {
            st.push(c);                   // opener: save it
        } else {
            if (st.empty()) return false; // nothing to match
            char open = st.top();
            if (!matches(open, c)) return false;
            st.pop();                     // pair done
        }
    }
    return st.empty();  // leftovers = not valid
}`;
  const PAIR = { ')': '(', ']': '[', '}': '{' };
  function parseBrackets(str) {
    const s = String(str).replace(/\s+/g, '');
    if (!s.length) throw new Error('Type some brackets, for example {[()]}');
    const bad = s.match(/[^()[\]{}]/);
    if (bad) throw new Error(`"${bad[0]}" is not a bracket. Use only ( ) [ ] { }`);
    if (s.length > 12) throw new Error('Please use at most 12 brackets so everything fits.');
    return s.split('');
  }
  function parenFrames(chars) {
    const F = [], n = chars.length;
    const st = [];
    const done = {};
    const snap = (extra) => Object.assign({ arr: chars, amarks: Object.assign({}, done), items: st.map((x) => ({ ...x })), tags: topTag(st), vars: { c: '—', 'stack size': st.length } }, extra);
    F.push(snap({ line: 2, msg: 'Start with an <b>empty stack</b>. We read the brackets left to right.' }));
    for (let i = 0; i < n; i++) {
      const c = chars[i];
      const vars = { c, 'stack size': st.length };
      F.push(snap({ line: 3, ptrs: { c: i }, amarks: Object.assign({}, done, { [i]: 'active' }), vars, msg: `Next bracket: <b>${c}</b>` }));
      if ('([{'.includes(c)) {
        st.push({ id: 's' + i, v: c });
        F.push(snap({ line: [5, 4], ptrs: { c: i }, amarks: Object.assign({}, done, { [i]: 'cmp' }), smarks: mk(st.length - 1, 'active'), vars: { c, 'stack size': st.length }, msg: `<b>${c}</b> opens something. Push it and wait for its partner.` }));
        done[i] = 'cmp';
        continue;
      }
      if (!st.length) {
        F.push(snap({ line: 7, ptrs: { c: i }, amarks: Object.assign({}, done, { [i]: 'no' }), vars, msg: `<b>${c}</b> closes, but the stack is <b>empty</b>. No opener to match. Not valid ❌` }));
        return F;
      }
      const open = st[st.length - 1].v;
      F.push(snap({ line: 8, ptrs: { c: i }, amarks: Object.assign({}, done, { [i]: 'active' }), smarks: mk(st.length - 1, 'cmp'), vars: { c, open, 'stack size': st.length }, msg: `<b>${c}</b> closes. Peek at the top: <b>${open}</b>.` }));
      if (PAIR[c] !== open) {
        F.push(snap({ line: 9, ptrs: { c: i }, amarks: Object.assign({}, done, { [i]: 'no' }), smarks: mk(st.length - 1, 'swap'), vars: { c, open, 'stack size': st.length }, msg: `<b>${open}</b> and <b>${c}</b> are not partners. Not valid ❌` }));
        return F;
      }
      const openIdx = +st[st.length - 1].id.slice(1);
      st.pop();
      done[openIdx] = 'done';
      done[i] = 'done';
      F.push(snap({ line: 10, ptrs: { c: i }, vars: { c, open, 'stack size': st.length }, msg: `<b>${open}${c}</b> is a matching pair. Pop it off. ✅` }));
    }
    if (st.length) {
      const left = st.map((x) => x.v).join(' ');
      F.push(snap({ line: 13, vars: { c: '—', 'stack size': st.length }, smarks: Object.fromEntries(st.map((_, k) => [k, 'swap'])), msg: `End of the string, but <b>${left}</b> never got closed. Not valid ❌` }));
    } else {
      F.push(snap({ line: 13, vars: { c: '—', 'stack size': 0 }, msg: 'End of the string and the stack is <b>empty</b>. Every bracket found its partner. Valid! 🎉' }));
    }
    return F;
  }
  function parenView(box, data) {
    const depth = Math.max(4, Math.min(12, (data && data.maxDepth) || 4));
    const wrap = h('div', { class: 'scene' });
    const top = h('div', { style: { width: '100%' } });
    const bot = h('div', { style: { width: '100%' } });
    wrap.append(top, h('div', { class: 'small muted' }, 'the stack'), bot);
    box.appendChild(wrap);
    const a = V.arrayView(top, { cellW: 42, gap: 6 });
    const s = V.stackView(bot, { mode: 'stack', itemW: 70, itemH: 30, cap: depth });
    return {
      update(f) {
        a.update({ arr: f.arr, marks: f.amarks, ptrs: f.ptrs });
        s.update({ items: f.items, marks: f.smarks, tags: f.tags });
      },
    };
  }
  function maxDepth(chars) {
    let d = 0, m = 0;
    for (const c of chars) { if ('([{'.includes(c)) m = Math.max(m, ++d); else d = Math.max(0, d - 1); }
    return m;
  }

  /* ---------- 4. deque view (items enter / leave on either side) ---------- */
  function dequeView(box) {
    const W = 56, H = 56, G = 6, cap = 7, X0 = 70;
    const wrap = h('div', { class: 'sq', style: { width: cap * (W + G) + 150 + 'px', height: H + 70 + 'px' } });
    wrap.appendChild(h('div', { class: 'frame', style: { left: X0 - 8 + 'px', top: '16px', height: H + 16 + 'px', width: cap * (W + G) + 10 + 'px', borderLeft: '0', borderRight: '0' } }));
    wrap.appendChild(h('div', { class: 'tagl', style: { left: '0', top: 16 + H / 2 + 'px', color: 'var(--c-active)' } }, 'front ⇄'));
    wrap.appendChild(h('div', { class: 'tagl', style: { right: '0', top: 16 + H / 2 + 'px', color: 'var(--c-cmp)' } }, '⇄ back'));
    box.appendChild(wrap);
    const els = new Map();
    const xOf = (i) => X0 + i * (W + G);
    const outX = (side) => (side === 'front' ? X0 - W - 40 : xOf(cap) + 40);
    return {
      update(f) {
        const items = f.items || [];
        const live = new Set();
        items.forEach((it, i) => {
          live.add(it.id);
          let el = els.get(it.id);
          if (!el) {
            el = h('div', { class: 'item' });
            el.style.width = W + 'px'; el.style.height = H + 'px';
            el.style.transform = `translate(${outX(f.enter || 'back')}px, 24px)`;
            el.style.opacity = '0';
            wrap.appendChild(el);
            els.set(it.id, el);
            requestAnimationFrame(() => requestAnimationFrame(() => { el.style.opacity = ''; el.style.transform = `translate(${xOf(i)}px, 24px)`; }));
          } else el.style.transform = `translate(${xOf(i)}px, 24px)`;
          const m = f.marks && f.marks[i];
          el.className = 'item' + (m ? ' m-' + m : '');
          el.textContent = it.v;
        });
        for (const [id, el] of els) if (!live.has(id)) {
          el.style.transform = `translate(${outX(f.leave || 'front')}px, 24px)`;
          el.classList.add('leaving');
          els.delete(id);
          setTimeout(() => el.remove(), 460);
        }
        const avail = Math.max(120, box.clientWidth - 24), need = parseFloat(wrap.style.width);
        wrap.style.transform = avail < need ? `scale(${avail / need})` : '';
        wrap.style.transformOrigin = 'top center';
      },
    };
  }

  /* ---------- 5. BFS preview: graph + queue ---------- */
  const BFS_G = {
    nodes: [{ id: 'A', x: 260, y: 40 }, { id: 'B', x: 150, y: 120 }, { id: 'C', x: 370, y: 120 }, { id: 'D', x: 80, y: 200 }, { id: 'E', x: 220, y: 200 }, { id: 'F', x: 370, y: 200 }],
    edges: [{ a: 'A', b: 'B' }, { a: 'A', b: 'C' }, { a: 'B', b: 'D' }, { a: 'B', b: 'E' }, { a: 'C', b: 'F' }],
    width: 450, height: 240, maxWidth: 420,
  };
  function bfsFrames() {
    const adj = {};
    BFS_G.nodes.forEach((n) => (adj[n.id] = []));
    BFS_G.edges.forEach((e) => { adj[e.a].push(e.b); adj[e.b].push(e.a); });
    const F = [], seen = new Set(['A']), done = new Set(), q = ['A'];
    const marks = (cur) => { const m = {}; seen.forEach((x) => (m[x] = 'cmp')); done.forEach((x) => (m[x] = 'done')); if (cur) m[cur] = 'active'; return m; };
    const items = () => q.map((x) => ({ id: x, v: x }));
    F.push({ gmarks: marks(), items: items(), qmarks: {}, msg: 'Start at <b>A</b>. Put it in the queue.' });
    while (q.length) {
      const cur = q[0];
      F.push({ gmarks: marks(cur), items: items(), qmarks: { 0: 'swap' }, msg: `Take <b>${cur}</b> from the front of the queue.` });
      q.shift();
      const newOnes = adj[cur].filter((x) => !seen.has(x));
      newOnes.forEach((x) => { seen.add(x); q.push(x); });
      done.add(cur);
      F.push({ gmarks: marks(cur), items: items(), qmarks: Object.fromEntries(newOnes.map((_, k) => [q.length - newOnes.length + k, 'active'])), msg: newOnes.length ? `Its new neighbours <b>${newOnes.join(', ')}</b> join the <b>back</b> of the queue.` : `${cur} has no new neighbours.` });
    }
    F.push({ gmarks: marks(), items: [], qmarks: {}, msg: 'Queue empty. We visited <b>A, then B C, then D E F</b>: closest first, level by level.', wait: 2 });
    return F;
  }
  function bfsView(box) {
    const wrap = h('div', { class: 'scene' });
    const g = h('div', { style: { width: '100%', display: 'flex', justifyContent: 'center' } });
    const qd = h('div', { style: { width: '100%' } });
    wrap.append(g, qd);
    box.appendChild(wrap);
    const gv = V.graphView(g, BFS_G);
    const qv = V.stackView(qd, { mode: 'queue', cap: 6, itemW: 46, itemH: 46 });
    return { update(f) { gv.update({ marks: f.gmarks }); qv.update({ items: f.items, marks: f.qmarks, tags: qTags(f.items) }); } };
  }

  /* ---------- 6. O(1) counter view ---------- */
  function costView(box) {
    const wrap = h('div', { class: 'scene' });
    const sd = h('div', { style: { width: '100%' } });
    const row = h('div', { class: 'row' });
    wrap.append(sd, row);
    box.appendChild(wrap);
    const sv = V.stackView(sd, { mode: 'stack', itemW: 90, itemH: 26, cap: 7 });
    return {
      update(f) {
        sv.update(f);
        row.innerHTML = '';
        row.append(
          h('div', { class: 'box-lg' }, h('div', { class: 't' }, 'Plates in the pile'), h('div', { class: 'v' }, String(f.items.length))),
          h('div', { class: 'box-lg' }, h('div', { class: 't' }, 'Plates we touched'), h('div', { class: 'v', style: { color: 'var(--c-done)' } }, String(f.touched))));
      },
    };
  }

  const legendStack = [['active', 'just changed'], ['swap', 'leaving'], ['cmp', 'looked at']];

  DSA.chapter({
    id: 'stacks-queues',
    num: 4,
    icon: '🥞',
    title: 'Stacks and queues',
    blurb: 'Two tiny rules that power undo buttons, browser history, printers and graph search: last in first out, and first in first out.',
    learn: [
      'Stacks: last in, first out (LIFO)',
      'push, pop and top, all O(1)',
      'Real stack uses: undo, back button, brackets',
      'Queues: first in, first out (FIFO)',
      'enqueue, dequeue and real queue uses',
      'C++ stack, queue and deque',
    ],
    steps: [
      {
        title: 'A stack is a pile of plates',
        tag: 'Analogy', learn: 0,
        text: `<p>Picture a <b>pile of clean plates</b> in a kitchen.</p>
<ul><li>You put a new plate <b>on the top</b>.</li><li>You take a plate <b>from the top</b>.</li></ul>
<p>You never pull one from the middle or the bottom. That pile is a <span class="key">stack</span>.</p>
<div class="tip">A stack only lets you touch <b>one end</b>: the top.</div>`,
        visual(stage) {
          const P = (n) => ({ id: 'pl' + n, v: 'plate ' + n });
          DSA.scene(stage, {
            build: () => [
              { items: [], msg: 'An empty spot on the counter.' },
              { items: [P(1)], tags: { top: 0 }, marks: { 0: 'active' }, msg: 'Wash a plate, put it down.' },
              { items: [P(1), P(2)], tags: { top: 1 }, marks: { 1: 'active' }, msg: 'The next plate goes <b>on top</b>.' },
              { items: [P(1), P(2), P(3)], tags: { top: 2 }, marks: { 2: 'active' }, msg: 'And another one on top.' },
              { items: [P(1), P(2), P(3)], tags: { top: 2 }, marks: { 2: 'swap' }, msg: 'Time to eat. Which plate do you grab? The <b>top</b> one.' },
              { items: [P(1), P(2)], tags: { top: 1 }, msg: 'Plate 3 is gone. Plate 2 is the new top.' },
              { items: [P(1), P(2)], tags: { top: 1 }, marks: { 0: 'cmp' }, msg: 'Plate 1 is stuck at the bottom until everything above it is gone.' },
            ],
            view: (b) => V.stackView(b, { mode: 'stack', itemW: 120, cap: 5 }),
          });
        },
      },
      {
        title: 'LIFO: last in, first out',
        tag: 'Idea', learn: 0,
        text: `<p>The rule of a stack has a name: <b>LIFO</b>, which means <b>Last In, First Out</b>.</p>
<p>Whatever you added <b>most recently</b> is the first thing to come back out.</p>
<p>Watch: we add A, B, C. They come out as <b>C, B, A</b>. The order gets <b>reversed</b>.</p>
<div class="tip blue">"Reverse the order" is a big hint that a stack might help.</div>`,
        visual(stage) {
          const I = (v) => ({ id: 'l' + v, v });
          DSA.scene(stage, {
            speed: 1300,
            build: () => [
              { items: [], vars: { 'came out': '—' }, msg: 'Empty stack.' },
              { items: [I('A')], tags: { top: 0 }, marks: { 0: 'active' }, vars: { 'came out': '—' }, msg: 'Add <b>A</b>.' },
              { items: [I('A'), I('B')], tags: { top: 1 }, marks: { 1: 'active' }, vars: { 'came out': '—' }, msg: 'Add <b>B</b>.' },
              { items: [I('A'), I('B'), I('C')], tags: { top: 2 }, marks: { 2: 'active' }, vars: { 'came out': '—' }, msg: 'Add <b>C</b>. C was last in.' },
              { items: [I('A'), I('B')], tags: { top: 1 }, vars: { 'came out': 'C' }, msg: 'Take one out: <b>C</b>. Last in, first out!' },
              { items: [I('A')], tags: { top: 0 }, vars: { 'came out': 'C B' }, msg: 'Next out: <b>B</b>.' },
              { items: [], vars: { 'came out': 'C B A' }, msg: 'Last out: <b>A</b>. In: A B C. Out: <b>C B A</b>.', wait: 2 },
            ],
            view: (b) => V.stackView(b, { mode: 'stack', itemW: 90, cap: 4 }),
          });
        },
      },
      {
        title: 'Push, pop and top',
        tag: 'Try it', learn: 1,
        text: `<p>A stack has three main moves:</p>
<ul><li><b>push(x)</b>: put x on the top.</li><li><b>pop()</b>: remove the top item.</li><li><b>top()</b>: look at the top item without removing it.</li></ul>
<p>Type a value and press <b>Push</b> (or Enter). Then try <b>Pop</b> and <b>Top</b>. Pop the pile empty and see what happens.</p>
<div class="tip">In C++, <code>pop()</code> returns nothing. Read <code>top()</code> first if you need the value.</div>`,
        visual(stage) {
          let state = null;
          const reset = () => ({ items: [{ id: 'p0', v: 4 }, { id: 'p1', v: 9 }], next: 2 });
          V.player(stage, {
            code: STACK_CODE, codeTitle: 'stack_moves.cpp',
            inputs: [{ name: 'x', label: 'Value', value: '7', small: true, numeric: true }],
            runLabel: 'Push',
            hint: 'The pile holds up to 7 plates in this demo.',
            parse(v) {
              if (!state) { state = reset(); return { frames: [{ items: state.items, tags: topTag(state.items), vars: { size: 2, top: 9 }, line: 1, msg: 'A stack with two plates: 4 at the bottom, <b>9 on top</b>. Your turn!' }] }; }
              const r = stackStep(state, 'push', parseVal(v.x));
              state = r; return r;
            },
            actions: [
              { label: 'Pop', run() { const r = stackStep(state, 'pop'); state = r; return r; } },
              { label: 'Top', run() { const r = stackStep(state, 'top'); state = r; return r; } },
              { label: 'Reset', run() { state = reset(); return { frames: [{ items: state.items, tags: topTag(state.items), vars: { size: 2, top: 9 }, line: 1, msg: 'Back to the start: 4 and 9.' }] }; } },
            ],
            build: (d) => d.frames,
            view: keepView((b) => V.stackView(b, { mode: 'stack', itemW: 110, itemH: 34, cap: CAP })),
            legend: legendStack,
            vizClass: 'tall',
          });
        },
      },
      {
        title: 'Every stack move is O(1)',
        tag: 'Idea', learn: 1,
        text: `<p>How much work is a push or a pop? It does not matter if the pile has 3 plates or 3 million. You only ever touch the <b>top one</b>.</p>
<p>So <b>push</b>, <b>pop</b>, <b>top</b> and <b>empty</b> all take <b>O(1)</b> time: constant, no matter the size.</p>
<div class="tip good">Under the hood, C++ keeps the items in a growable array and just remembers where the end is.</div>`,
        visual(stage) {
          const I = (n) => ({ id: 'c' + n, v: 'item ' + n });
          const pile = (k) => Array.from({ length: k }, (_, i) => I(i + 1));
          DSA.scene(stage, {
            build: () => [
              { items: pile(2), tags: { top: 1 }, touched: 0, msg: 'A small pile: 2 items.' },
              { items: pile(3), tags: { top: 2 }, marks: { 2: 'active' }, touched: 1, msg: 'Push: we touched <b>1</b> item.' },
              { items: pile(6), tags: { top: 5 }, touched: 0, msg: 'Now a bigger pile: 6 items.' },
              { items: pile(7), tags: { top: 6 }, marks: { 6: 'active' }, touched: 1, msg: 'Push again: still only <b>1</b> item touched.' },
              { items: pile(6), tags: { top: 5 }, marks: { 5: 'cmp' }, touched: 1, msg: 'Pop: <b>1</b> item touched. The size never matters. That is <b>O(1)</b>.', wait: 2 },
            ],
            view: (b) => costView(b),
          });
        },
      },
      {
        title: 'Stacks in C++: stack<int>',
        tag: 'Code', learn: 5,
        text: `<p>C++ gives you a ready-made stack. Add <code>#include &lt;stack&gt;</code>, then:</p>
<ul><li><code>s.push(x)</code> adds to the top</li><li><code>s.top()</code> reads the top</li><li><code>s.pop()</code> removes the top</li><li><code>s.empty()</code> and <code>s.size()</code></li></ul>
<div class="tip">Calling <code>top()</code> or <code>pop()</code> on an <b>empty</b> stack is a bug that can crash your program. Check <code>empty()</code> first.</div>`,
        visual(stage) {
          const code = `
#include <stack>
using namespace std;

stack<int> s;
s.push(10);
s.push(20);
s.push(30);
cout << s.top();   // 30
s.pop();           // removes 30
cout << s.top();   // 20
cout << s.size();  // 2
while (!s.empty()) s.pop();  // clear it`;
          const I = (v) => ({ id: 'k' + v, v });
          DSA.scene(stage, {
            code, codeTitle: 'stack_demo.cpp', speed: 1400,
            build: () => [
              { items: [], line: 4, vars: { size: 0 }, msg: 'Make an empty <code>stack&lt;int&gt;</code>.' },
              { items: [I(10)], tags: { top: 0 }, marks: { 0: 'active' }, line: 5, vars: { size: 1 }, msg: 'Push <b>10</b>.' },
              { items: [I(10), I(20)], tags: { top: 1 }, marks: { 1: 'active' }, line: 6, vars: { size: 2 }, msg: 'Push <b>20</b>.' },
              { items: [I(10), I(20), I(30)], tags: { top: 2 }, marks: { 2: 'active' }, line: 7, vars: { size: 3 }, msg: 'Push <b>30</b>.' },
              { items: [I(10), I(20), I(30)], tags: { top: 2 }, marks: { 2: 'cmp' }, line: 8, vars: { size: 3, printed: 30 }, msg: '<code>top()</code> prints <b>30</b>.' },
              { items: [I(10), I(20)], tags: { top: 1 }, line: 9, vars: { size: 2, printed: 30 }, msg: '<code>pop()</code> removes 30. It returns nothing.' },
              { items: [I(10), I(20)], tags: { top: 1 }, marks: { 1: 'cmp' }, line: 10, vars: { size: 2, printed: 20 }, msg: 'Now <code>top()</code> is <b>20</b>.' },
              { items: [I(10), I(20)], tags: { top: 1 }, line: 11, vars: { size: 2, printed: 2 }, msg: '<code>size()</code> is <b>2</b>.' },
              { items: [I(10)], tags: { top: 0 }, line: 12, vars: { size: 1 }, msg: 'Pop while not empty…' },
              { items: [], line: 12, vars: { size: 0 }, msg: '…until <code>empty()</code> is true.' },
            ],
            view: (b) => V.stackView(b, { mode: 'stack', itemW: 90, itemH: 34, cap: 4 }),
          });
        },
      },
      {
        title: 'Real use: undo and the Back button',
        tag: 'Idea', learn: 2,
        text: `<p>Your browser keeps a <b>stack of pages</b>.</p>
<ul><li>Open a new page: <b>push</b> it.</li><li>Press <b>Back</b>: <b>pop</b> the current page, and the new top is where you were before.</li></ul>
<p>The <b>Undo</b> button in an editor works the same way. Each change is pushed. Undo pops the most recent one.</p>
<div class="tip blue">Whenever you need "go back to the most recent thing", think stack.</div>`,
        visual(stage) {
          const P = (v) => ({ id: 'pg' + v, v });
          const a = [P('home'), P('search'), P('recipe'), P('video')];
          DSA.scene(stage, {
            speed: 1500,
            build: () => [
              { items: a.slice(0, 1), tags: { top: 0 }, marks: { 0: 'active' }, vars: { 'on screen': 'home' }, msg: 'You open the <b>home</b> page.' },
              { items: a.slice(0, 2), tags: { top: 1 }, marks: { 1: 'active' }, vars: { 'on screen': 'search' }, msg: 'Click to <b>search</b>: push.' },
              { items: a.slice(0, 3), tags: { top: 2 }, marks: { 2: 'active' }, vars: { 'on screen': 'recipe' }, msg: 'Open a <b>recipe</b>: push.' },
              { items: a.slice(0, 4), tags: { top: 3 }, marks: { 3: 'active' }, vars: { 'on screen': 'video' }, msg: 'Watch a <b>video</b>: push.' },
              { items: a.slice(0, 4), tags: { top: 3 }, marks: { 3: 'swap' }, vars: { 'on screen': 'video' }, msg: 'Press <b>Back</b>…' },
              { items: a.slice(0, 3), tags: { top: 2 }, marks: { 2: 'cmp' }, vars: { 'on screen': 'recipe' }, msg: 'Pop! You are on the <b>recipe</b> again.' },
              { items: a.slice(0, 2), tags: { top: 1 }, marks: { 1: 'cmp' }, vars: { 'on screen': 'search' }, msg: 'Back again: pop. Now <b>search</b>.' },
            ],
            view: (b) => V.stackView(b, { mode: 'stack', itemW: 140, itemH: 38, cap: 5 }),
          });
        },
      },
      {
        title: 'Matching brackets with a stack',
        tag: 'Try it', learn: 2,
        text: `<p>A classic interview task: is a string of brackets like <code>{[()]}</code> <b>valid</b>? Every opener needs a partner of the same type, closed in the right order.</p>
<ol><li>See an <b>opener</b> <code>( [ {</code>: push it.</li><li>See a <b>closer</b>: the top of the stack must be its partner. If so, pop it.</li><li>At the end the stack must be <b>empty</b>.</li></ol>
<p>Why a stack? The <b>most recent</b> unclosed opener is the one that must close first. Last in, first out!</p>`,
        visual(stage) {
          V.player(stage, {
            code: PAREN_CODE, codeTitle: 'valid_brackets.cpp',
            inputs: [{ name: 's', label: 'Brackets', value: '{[()]}()' }],
            hint: 'Use only ( ) [ ] { }, up to 12. Try a broken one like ([)] or ((].',
            parse: (v) => { const chars = parseBrackets(v.s); return { chars, maxDepth: maxDepth(chars) }; },
            build: (d) => parenFrames(d.chars),
            view: (b, d) => parenView(b, d),
            legend: [['active', 'reading now'], ['cmp', 'waiting in the stack'], ['done', 'matched'], ['no', 'problem']],
            vizClass: 'tall',
            random: () => {
              const pick = ['([]{})', '{[()()]}', '([)]', '((()', '[{}](', '{}[]()', '(]', '[[{}]]'];
              return { s: pick[Math.floor(Math.random() * pick.length)] };
            },
          });
        },
      },
      {
        title: 'A queue is a line at the store',
        tag: 'Analogy', learn: 3,
        text: `<p>Now picture the <b>checkout line</b> at a store.</p>
<ul><li>New people join at the <b>back</b>.</li><li>The cashier serves the person at the <b>front</b>.</li></ul>
<p>That is a <span class="key">queue</span>. Its rule is <b>FIFO</b>: <b>First In, First Out</b>. Whoever waited longest goes next. That is fair!</p>
<div class="tip">Stack: one end for everything. Queue: <b>in at the back, out at the front</b>.</div>`,
        visual(stage) {
          const P = (v) => ({ id: 'cu' + v, v });
          DSA.scene(stage, {
            build: () => [
              { items: [], msg: 'The line is empty.' },
              { items: [P('Ana')], tags: qTags([1]), marks: { 0: 'active' }, msg: '<b>Ana</b> arrives first.' },
              { items: [P('Ana'), P('Ben')], tags: qTags([1, 2]), marks: { 1: 'active' }, msg: '<b>Ben</b> joins at the back.' },
              { items: [P('Ana'), P('Ben'), P('Cy')], tags: qTags([1, 2, 3]), marks: { 2: 'active' }, msg: '<b>Cy</b> joins at the back.' },
              { items: [P('Ana'), P('Ben'), P('Cy')], tags: qTags([1, 2, 3]), marks: { 0: 'swap' }, msg: 'The cashier is free. Who goes? <b>Ana</b>, who came first.' },
              { items: [P('Ben'), P('Cy')], tags: qTags([1, 2]), msg: 'Ana leaves. Ben steps up to the front.' },
              { items: [P('Ben'), P('Cy'), P('Dee')], tags: qTags([1, 2, 3]), marks: { 2: 'active' }, msg: '<b>Dee</b> arrives and goes to the back, not the front.' },
            ],
            view: (b) => V.stackView(b, { mode: 'queue', itemW: 60, cap: 5 }),
          });
        },
      },
      {
        title: 'Enqueue and dequeue',
        tag: 'Try it', learn: 4,
        text: `<p>The queue moves have their own names:</p>
<ul><li><b>enqueue(x)</b>: x joins at the <b>back</b>. In C++: <code>q.push(x)</code>.</li><li><b>dequeue()</b>: the <b>front</b> item leaves. In C++: <code>q.pop()</code>.</li><li><b>front()</b>: look at who is next.</li></ul>
<p>Type a value and press <b>Enqueue</b> (or Enter). Then <b>Dequeue</b> a few times. Notice the oldest item always leaves first.</p>`,
        visual(stage) {
          let state = null;
          const reset = () => ({ items: [{ id: 'q0', v: 5 }, { id: 'q1', v: 2 }], next: 2 });
          const startF = (m) => [{ items: state.items, tags: qTags(state.items), vars: { size: 2, front: 5, back: 2 }, line: 1, msg: m }];
          V.player(stage, {
            code: QUEUE_CODE, codeTitle: 'queue_moves.cpp',
            inputs: [{ name: 'x', label: 'Value', value: '8', small: true, numeric: true }],
            runLabel: 'Enqueue',
            hint: 'The line holds up to 7 values in this demo.',
            parse(v) {
              if (!state) { state = reset(); return { frames: startF('A queue with <b>5</b> at the front and <b>2</b> at the back. Your turn!') }; }
              const r = queueStep(state, 'enqueue', parseVal(v.x));
              state = r; return r;
            },
            actions: [
              { label: 'Dequeue', run() { const r = queueStep(state, 'dequeue'); state = r; return r; } },
              { label: 'Front', run() { const r = queueStep(state, 'front'); state = r; return r; } },
              { label: 'Reset', run() { state = reset(); return { frames: startF('Back to the start: 5 then 2.') }; } },
            ],
            build: (d) => d.frames,
            view: keepView((b) => V.stackView(b, { mode: 'queue', cap: CAP })),
            legend: legendStack,
          });
        },
      },
      {
        title: 'Queues in C++: queue<int>',
        tag: 'Code', learn: 5,
        text: `<p>Add <code>#include &lt;queue&gt;</code>, then:</p>
<ul><li><code>q.push(x)</code> adds at the back</li><li><code>q.front()</code> reads the front</li><li><code>q.pop()</code> removes the front</li><li><code>q.back()</code>, <code>q.empty()</code>, <code>q.size()</code></li></ul>
<p>All of these are <b>O(1)</b>. Nobody in the line has to shuffle along in memory.</p>
<div class="tip blue">Careful: a stack reads with <code>top()</code>, a queue reads with <code>front()</code>. Mixing them up is a common compile error.</div>`,
        visual(stage) {
          const code = `
#include <queue>
using namespace std;

queue<int> q;
q.push(10);
q.push(20);
q.push(30);
cout << q.front();  // 10
q.pop();            // removes 10
cout << q.front();  // 20
cout << q.back();   // 30
cout << q.size();   // 2`;
          const I = (v) => ({ id: 'k' + v, v });
          const L = (...v) => v.map(I);
          DSA.scene(stage, {
            code, codeTitle: 'queue_demo.cpp', speed: 1400,
            build: () => [
              { items: [], line: 4, vars: { size: 0 }, msg: 'Make an empty <code>queue&lt;int&gt;</code>.' },
              { items: L(10), tags: qTags([1]), marks: { 0: 'active' }, line: 5, vars: { size: 1 }, msg: 'Push <b>10</b> at the back.' },
              { items: L(10, 20), tags: qTags([1, 2]), marks: { 1: 'active' }, line: 6, vars: { size: 2 }, msg: 'Push <b>20</b> behind it.' },
              { items: L(10, 20, 30), tags: qTags([1, 2, 3]), marks: { 2: 'active' }, line: 7, vars: { size: 3 }, msg: 'Push <b>30</b>.' },
              { items: L(10, 20, 30), tags: qTags([1, 2, 3]), marks: { 0: 'cmp' }, line: 8, vars: { size: 3, printed: 10 }, msg: '<code>front()</code> is <b>10</b>, the first one in.' },
              { items: L(20, 30), tags: qTags([1, 2]), line: 9, vars: { size: 2, printed: 10 }, msg: '<code>pop()</code> removes the front, 10.' },
              { items: L(20, 30), tags: qTags([1, 2]), marks: { 0: 'cmp' }, line: 10, vars: { size: 2, printed: 20 }, msg: 'Now <code>front()</code> is <b>20</b>.' },
              { items: L(20, 30), tags: qTags([1, 2]), marks: { 1: 'cmp' }, line: 11, vars: { size: 2, printed: 30 }, msg: '<code>back()</code> is <b>30</b>.' },
              { items: L(20, 30), tags: qTags([1, 2]), line: 12, vars: { size: 2, printed: 2 }, msg: '<code>size()</code> is <b>2</b>.' },
            ],
            view: (b) => V.stackView(b, { mode: 'queue', cap: 4 }),
          });
        },
      },
      {
        title: 'Real use: the printer queue',
        tag: 'Idea', learn: 4,
        text: `<p>Five people press <b>Print</b> at almost the same time. The printer can only print one page at a time, so it keeps a <b>queue of jobs</b>.</p>
<p>Jobs are printed in the order they arrived. Nobody gets skipped.</p>
<p>Queues show up anywhere things must <b>wait their turn</b>: messages to send, songs in a playlist, requests to a web server.</p>`,
        visual(stage) {
          const J = (v) => ({ id: 'j' + v, v });
          const L = (...v) => v.map(J);
          DSA.scene(stage, {
            speed: 1300,
            build: () => [
              { items: [], vars: { printing: '—' }, msg: 'The printer is idle.' },
              { items: L('Ali.pdf'), tags: qTags([1]), marks: { 0: 'active' }, vars: { printing: '—' }, msg: 'Ali sends a job.' },
              { items: L('Ali.pdf', 'Bo.doc', 'Cam.jpg'), tags: qTags([1, 2, 3]), marks: { 1: 'active', 2: 'active' }, vars: { printing: '—' }, msg: 'Bo and Cam send jobs too. They wait in line.' },
              { items: L('Bo.doc', 'Cam.jpg'), tags: qTags([1, 2]), vars: { printing: 'Ali.pdf' }, msg: 'Dequeue: <b>Ali.pdf</b> prints first.' },
              { items: L('Bo.doc', 'Cam.jpg', 'Dev.txt'), tags: qTags([1, 2, 3]), marks: { 2: 'active' }, vars: { printing: 'Ali.pdf' }, msg: 'Dev sends a job. It goes to the back.' },
              { items: L('Cam.jpg', 'Dev.txt'), tags: qTags([1, 2]), vars: { printing: 'Bo.doc' }, msg: 'Next: <b>Bo.doc</b>. First come, first served.' },
            ],
            view: (b) => V.stackView(b, { mode: 'queue', itemW: 86, itemH: 48, cap: 4 }),
          });
        },
      },
      {
        title: 'Sneak peek: exploring level by level',
        tag: 'Idea', learn: 4,
        text: `<p>Queues are the engine of <b>Breadth-First Search (BFS)</b>, which you will meet in the graphs chapter.</p>
<p>The idea: start somewhere, then visit everything <b>1 step away</b>, then everything <b>2 steps away</b>, and so on.</p>
<p>A queue makes this automatic: neighbours join the <b>back</b>, so closer places are always served before farther ones.</p>
<div class="tip good">"Shortest number of steps" in a grid or network? That is BFS, and BFS means a queue.</div>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1500,
            build: bfsFrames,
            view: (b) => bfsView(b),
            vizClass: 'tall',
            legend: [['active', 'being visited'], ['cmp', 'waiting in queue'], ['done', 'finished']],
          });
        },
      },
      {
        title: 'Bonus: the deque (two doors)',
        tag: 'Idea', learn: 5,
        text: `<p>A <span class="key">deque</span> (say "deck") is a <b>double-ended queue</b>. You can add or remove at <b>both</b> ends, all in O(1).</p>
<ul><li><code>push_front</code>, <code>push_back</code></li><li><code>pop_front</code>, <code>pop_back</code></li><li><code>front()</code>, <code>back()</code></li></ul>
<p>Use only one end and it acts like a stack. Use one end in, the other out, and it is a queue.</p>
<div class="tip blue">In C++: <code>#include &lt;deque&gt;</code> then <code>deque&lt;int&gt; d;</code>. It also allows <code>d[i]</code>.</div>`,
        visual(stage) {
          const I = (v) => ({ id: 'd' + v, v });
          const L = (...v) => v.map(I);
          DSA.scene(stage, {
            speed: 1400,
            build: () => [
              { items: L(5), vars: { op: 'start' }, msg: 'A deque holding <b>5</b>.' },
              { items: L(5, 8), enter: 'back', marks: { 1: 'active' }, vars: { op: 'push_back(8)' }, msg: '<code>push_back(8)</code>: in at the back.' },
              { items: L(3, 5, 8), enter: 'front', marks: { 0: 'active' }, vars: { op: 'push_front(3)' }, msg: '<code>push_front(3)</code>: in at the <b>front</b>. A plain queue cannot do this.' },
              { items: L(1, 3, 5, 8), enter: 'front', marks: { 0: 'active' }, vars: { op: 'push_front(1)' }, msg: '<code>push_front(1)</code>.' },
              { items: L(1, 3, 5), leave: 'back', vars: { op: 'pop_back()' }, msg: '<code>pop_back()</code>: 8 leaves from the back.' },
              { items: L(3, 5), leave: 'front', vars: { op: 'pop_front()' }, msg: '<code>pop_front()</code>: 1 leaves from the front.' },
            ],
            view: (b) => dequeView(b),
          });
        },
      },
      {
        title: 'Check yourself',
        tag: 'Quiz', learn: 5,
        text: `<p>Five quick questions. Pick an answer to see if you are right and why.</p><p>You can always go back to any step.</p>`,
        quiz: [
          { q: 'You push 1, 2, 3 onto an empty stack, then pop once. What is on top now?', options: ['1', '2', '3', 'The stack is empty'], answer: 1, why: 'Last in, first out: pop removes 3, the last one pushed. That leaves 2 on top.' },
          { q: 'You enqueue 1, 2, 3 into an empty queue, then dequeue once. What is at the front now?', options: ['1', '2', '3', 'The queue is empty'], answer: 1, why: 'First in, first out: dequeue removes 1, the oldest. 2 is now at the front.' },
          { q: 'Which feature is the best fit for a stack?', options: ['Serving customers in order', 'An Undo button', 'A printer handling jobs', 'Visiting places closest first'], answer: 1, why: 'Undo must reverse the most recent change first. Most recent first = last in, first out = stack. The others are all queues.' },
          { q: 'Is the bracket string "([)]" valid?', options: ['Yes, every opener has a closer', 'No, ) arrives while [ is on top of the stack', 'No, it has too many brackets', 'Yes, because it has an even length'], answer: 1, why: 'After reading ( and [, the top of the stack is [. The next char is ), which does not match [, so it is invalid.' },
          { q: 'What is the time cost of push and pop on a stack with n items?', options: ['O(n)', 'O(log n)', 'O(1)', 'O(n²)'], answer: 2, why: 'You only ever touch the top item, so the size of the stack does not matter: O(1).' },
        ],
      },
    ],
  });
})();
