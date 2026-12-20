/* Practice — Stack
   Each DSA.problem() is one small lesson: problem → slow way → key idea → watch it run → check yourself.
   Problem statements and explanations are written in our own words. */
(function () {
  const h = V.h, s = V.s;

  /* ---------- small helpers for this file ---------- */
  // A main view on top and a stack (or other view) under it. The lower view reads the frame's `sub` field.
  function combo(makeTop, makeSub) {
    return (box) => {
      const col = h('div', { style: { display: 'flex', flexDirection: 'column', alignItems: 'center', width: '100%', gap: '6px' } });
      const top = h('div', { style: { width: '100%', display: 'flex', justifyContent: 'center' } });
      const sub = h('div', { style: { width: '100%', display: 'flex', justifyContent: 'center' } });
      col.append(top, sub);
      box.appendChild(col);
      const a = makeTop(top), b = makeSub(sub);
      return {
        update(f, i, fr) {
          a.update(f, i, fr);
          if (f.sub) { sub.style.display = 'flex'; b.update(f.sub, i); } else sub.style.display = 'none';
        },
      };
    };
  }
  // The player rebuilds its view on every button press; keep one alive so items already on screen stay put.
  function keepView(make) {
    let p = null;
    return (b) => {
      if (!p) { const holder = h('div', { style: { width: '100%', display: 'flex', justifyContent: 'center' } }); p = { holder, v: make(holder) }; }
      b.appendChild(p.holder);
      return p.v;
    };
  }
  // Results shown as a row of small chips (for Generate Parentheses).
  function chipsView(box) {
    const wrap = h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '6px', justifyContent: 'center', minHeight: '34px', maxWidth: '520px' } });
    box.appendChild(wrap);
    return {
      update(f) {
        wrap.innerHTML = '';
        const list = f.chips || [];
        if (!list.length) wrap.appendChild(h('span', { class: 'muted small', style: { alignSelf: 'center' } }, f.empty || 'no answers yet'));
        list.forEach((t, i) => {
          const m = f.marks && f.marks[i];
          wrap.appendChild(h('span', {
            style: {
              fontFamily: 'var(--mono, monospace)', fontSize: '15px', padding: '4px 10px', borderRadius: '8px',
              border: '2px solid ' + (m ? `var(--c-${m})` : 'var(--line)'), background: m ? `var(--c-${m}-soft)` : 'var(--surface)', color: 'var(--ink)',
            },
          }, t));
        });
      },
    };
  }
  // Cars on a road (for Car Fleet). frame.road = {target, cars: [{p, s, cls, label}]}
  function roadView(box) {
    const W = 470, X0 = 54, X1 = 380, LANE = 36;
    const wrap = h('div', { style: { width: '100%', display: 'flex', justifyContent: 'center' } });
    box.appendChild(wrap);
    return {
      update(f) {
        const r = f.road;
        wrap.innerHTML = '';
        if (!r) return;
        const Ht = r.cars.length * LANE + 30;
        const x = (p) => X0 + (Math.min(p, r.target) / r.target) * (X1 - X0);
        const svg = s('svg', { width: W, height: Ht, viewBox: `0 0 ${W} ${Ht}`, style: { maxWidth: '100%' } });
        svg.appendChild(s('text', { x: X1, y: 12, 'text-anchor': 'middle', 'font-size': 12, style: { fill: 'var(--muted)' }, text: '🏁 ' + r.target }));
        svg.appendChild(s('line', { x1: X1, y1: 18, x2: X1, y2: Ht - 4, 'stroke-width': 2, 'stroke-dasharray': '4 3', style: { stroke: 'var(--muted)' } }));
        svg.appendChild(s('text', { x: X0, y: 12, 'text-anchor': 'middle', 'font-size': 12, style: { fill: 'var(--muted)' }, text: '0' }));
        r.cars.forEach((c, k) => {
          const y = 22 + k * LANE + LANE / 2;
          svg.appendChild(s('line', { x1: X0, y1: y, x2: X1, y2: y, 'stroke-width': 6, 'stroke-linecap': 'round', style: { stroke: 'var(--line)' } }));
          const col = c.cls ? `var(--c-${c.cls})` : 'var(--muted)';
          const soft = c.cls ? `var(--c-${c.cls}-soft)` : 'var(--surface)';
          const g = s('g', { style: { transform: `translate(${x(c.p)}px, ${y}px)`, transition: 'transform .45s ease' } });
          g.appendChild(s('rect', { x: -19, y: -12, width: 38, height: 24, rx: 8, 'stroke-width': 2, style: { fill: soft, stroke: col } }));
          g.appendChild(s('text', { x: 0, y: 4, 'text-anchor': 'middle', 'font-size': 11, 'font-weight': 700, style: { fill: 'var(--ink)' }, text: c.name || '' }));
          svg.appendChild(g);
          svg.appendChild(s('text', { x: 8, y: y + 4, 'font-size': 11, style: { fill: 'var(--muted)' }, text: 'v=' + c.s }));
          if (c.label) svg.appendChild(s('text', { x: X1 + 10, y: y + 4, 'font-size': 12, 'font-weight': 600, style: { fill: c.cls ? col : 'var(--ink)' }, text: c.label }));
        });
        wrap.appendChild(svg);
      },
    };
  }
  const range = (a, b, cls) => { const m = {}; for (let k = a; k <= b; k++) m[k] = cls; return m; };
  const fmt = (x) => (Number.isInteger(x) ? String(x) : String(Math.round(x * 100) / 100));

  /* ===================== 1. Valid Parentheses ===================== */
  const VP_CODE = `
bool isValid(string s) {
    stack<char> st;
    for (char c : s) {
        if (c == '(' || c == '[' || c == '{') {
            st.push(c);                       // an opener waits for its partner
        } else {
            if (st.empty()) return false;     // a closer with nothing open
            char open = st.top(); st.pop();
            if ((c == ')' && open != '(') ||
                (c == ']' && open != '[') ||
                (c == '}' && open != '{')) return false;  // wrong kind
        }
    }
    return st.empty();                        // anything left was never closed
}`;
  const PAIR = { ')': '(', ']': '[', '}': '{' };
  function vpFrames(str) {
    const a = str.split(''), F = [], st = [], matched = {};
    const sub = (extra) => Object.assign({ items: st.map((j) => ({ id: 'b' + j, v: a[j] })), tags: st.length ? { top: st.length - 1 } : {} }, extra);
    const done = (upto) => { const m = {}; for (let k = 0; k < upto; k++) m[k] = matched[k] ? 'found' : 'done'; return m; };
    F.push({ arr: a, sub: sub(), vars: { stack: 'empty' }, line: 2, msg: 'Read left to right. Openers go on the stack; each closer must match the <b>top</b>.' });
    for (let i = 0; i < a.length; i++) {
      const c = a[i];
      if (!PAIR[c]) {
        st.push(i);
        F.push({ arr: a, ptrs: { i }, marks: Object.assign(done(i), { [i]: 'active' }), sub: sub({ marks: { [st.length - 1]: 'active' } }), vars: { c }, line: [5, 4], msg: `<b>${c}</b> is an opener. Push it and wait for its partner.` });
        continue;
      }
      if (!st.length) {
        F.push({ arr: a, ptrs: { i }, marks: Object.assign(done(i), { [i]: 'no' }), sub: sub(), vars: { c }, line: 7, result: false, msg: `<b>${c}</b> is a closer, but the stack is empty: nothing to close. Return <b>false</b>.` });
        return F;
      }
      const j = st[st.length - 1];
      const ok = a[j] === PAIR[c];
      F.push({ arr: a, ptrs: { i }, marks: Object.assign(done(i), { [i]: 'active', [j]: ok ? 'found' : 'no' }), sub: sub({ marks: { [st.length - 1]: ok ? 'found' : 'no' } }), vars: { c, top: a[j] }, line: 8, msg: `<b>${c}</b> is a closer. The top of the stack is <b>${a[j]}</b>.` });
      st.pop();
      if (!ok) {
        F.push({ arr: a, ptrs: { i }, marks: Object.assign(done(i), { [i]: 'no', [j]: 'no' }), sub: sub(), vars: { c, open: a[j] }, line: [9, 10, 11], result: false, msg: `${a[j]} and ${c} are different kinds. Return <b>false</b>.` });
        return F;
      }
      matched[i] = matched[j] = true;
      F.push({ arr: a, ptrs: { i }, marks: done(i + 1), sub: sub(), vars: { c, open: a[j] }, line: 9, msg: `${a[j]} ${c} match. Pop it, that pair is closed.` });
    }
    const ok = st.length === 0;
    F.push({ arr: a, marks: Object.assign(done(a.length), ok ? {} : Object.fromEntries(st.map((j) => [j, 'no']))), sub: sub(ok ? {} : { marks: Object.fromEntries(st.map((_, k) => [k, 'no'])) }), vars: { 'stack size': st.length }, line: 14, result: ok, msg: ok ? 'The end, and the stack is empty: every bracket found its partner. Return <b>true</b>.' : `The end, but ${st.length} opener${st.length > 1 ? 's were' : ' was'} never closed. Return <b>false</b>.` });
    return F;
  }
  const vpView = (b, d) => combo((x) => V.arrayView(x), (x) => V.stackView(x, { mode: 'stack', itemW: 70, itemH: 30, cap: Math.max(3, Math.min(8, d ? Math.ceil(d.s.length / 1) : 5)) }))(b);

  DSA.problem({
    slug: 'valid-parentheses', cat: 'stack', n: 1,
    title: 'Valid Parentheses', diff: 'Easy', pattern: 'Stack of open brackets', chapter: 'stacks-queues',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>You get a string made only of brackets: <code>( ) [ ] { }</code>. Is it <b>properly matched</b>? Every opener needs a closer of the <b>same kind</b>, and they must close in the right order (inner ones first).</p>
<p>Examples: <code>"{[]}"</code> → <b>true</b>. <code>"([)]"</code> → <b>false</b>. <code>"(("</code> → <b>false</b>.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            build: () => [
              { arr: ['{', '[', ']', '}'], marks: { 1: 'found', 2: 'found' }, msg: '"{[]}": the inner [ ] closes first…' },
              { arr: ['{', '[', ']', '}'], marks: range(0, 3, 'found'), msg: '…then the outer { }. Valid: <b>true</b>.' },
              { arr: ['(', '[', ')', ']'], marks: { 1: 'no', 2: 'no' }, msg: '"([)]": ) tries to close while [ is still open. <b>false</b>.' },
              { arr: ['(', '('], marks: { 0: 'no', 1: 'no' }, msg: '"((": nothing closes them. <b>false</b>.' },
            ],
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'The slow way: erase pairs again and again', tag: 'Idea',
        text: `<p>One idea: find any touching pair like <code>()</code>, <code>[]</code> or <code>{}</code>, erase it, and repeat. If the string becomes empty, it was valid.</p>
<p>Each pass scans the string and may erase only one pair, so this can take <b>O(n²)</b> time.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1100,
            build: () => [
              { arr: ['(', '{', '[', ']', '}', ')'], vars: { passes: 0 }, msg: 'Look for a touching pair.' },
              { arr: ['(', '{', '[', ']', '}', ')'], marks: { 2: 'cmp', 3: 'cmp' }, vars: { passes: 1 }, msg: 'Found [ ]. Erase it.' },
              { arr: ['(', '{', '}', ')'], marks: { 1: 'cmp', 2: 'cmp' }, vars: { passes: 2 }, msg: 'Scan again: { }. Erase it.' },
              { arr: ['(', ')'], marks: { 0: 'cmp', 1: 'cmp' }, vars: { passes: 3 }, msg: 'Scan again: ( ). Erase it.' },
              { arr: [], vars: { passes: 3 }, msg: 'Empty → valid. But we rescanned the string every time.' },
            ],
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'The key idea: the last opened is the first closed', tag: 'Analogy',
        text: `<p>Think of putting on clothes: shirt, then jacket. To undo, you take off the <b>jacket first</b>. The most recent opener must be closed first.</p>
<p>"Last in, first out" is exactly a <b>stack</b>. Push every opener; for a closer, the top must be its partner. One pass → <b>O(n)</b>.</p>`,
        visual(stage) {
          const a = ['(', '[', ']', ')'];
          const it = (js) => ({ items: js.map((j) => ({ id: 'b' + j, v: a[j] })), tags: js.length ? { top: js.length - 1 } : {} });
          DSA.scene(stage, {
            speed: 1300,
            build: () => [
              { arr: a, marks: { 0: 'active' }, sub: it([0]), msg: 'Push (.' },
              { arr: a, marks: { 0: 'done', 1: 'active' }, sub: it([0, 1]), msg: 'Push [. It is now on top.' },
              { arr: a, marks: { 0: 'done', 1: 'found', 2: 'found' }, sub: it([0]), msg: '] matches the top [. Pop.' },
              { arr: a, marks: range(0, 3, 'found'), sub: it([]), msg: ') matches (. Pop. Stack empty → <b>valid</b>.' },
            ],
            view: combo((x) => V.arrayView(x), (x) => V.stackView(x, { mode: 'stack', itemW: 70, itemH: 30, cap: 3 })),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>For each character:</p>
<ol><li>Opener → push it.</li><li>Closer → the stack must not be empty, and the top must be the same kind. Pop it.</li></ol>
<p>At the end, the stack must be empty.</p>`,
        visual(stage) {
          V.player(stage, {
            code: VP_CODE, codeTitle: 'valid_parentheses.cpp',
            inputs: [{ name: 's', label: 's', value: '{[()]}([])' }],
            parse(v) {
              const str = String(v.s).replace(/\s+/g, '');
              if (!str.length) throw new Error('Please type some brackets, like ([]).');
              if (str.length > 14) throw new Error('Please use at most 14 brackets so everything fits.');
              if (!/^[()[\]{}]+$/.test(str)) throw new Error('Please use only the characters ( ) [ ] { }.');
              return { s: str };
            },
            build: (d) => vpFrames(d.s),
            view: vpView,
            legend: [['active', 'current bracket'], ['done', 'read'], ['found', 'matched pair'], ['no', 'problem']],
            random() {
              const good = ['([]{})', '{[()]}', '(()[{}])', '[{}](())', '({[]})[]'];
              const bad = ['([)]', '(()', '{[}]', '())(', '[[{}]'];
              const pick = (l) => l[Math.floor(Math.random() * l.length)];
              return { s: Math.random() < 0.55 ? pick(good) : pick(bad) };
            },
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'Time and extra space of the stack solution?', options: ['O(n) time, O(n) space', 'O(n²) time, O(1) space', 'O(n) time, O(1) space', 'O(log n) time, O(n) space'], answer: 0, why: 'One pass over the string. In the worst case (all openers) the stack holds n characters.' },
          { q: 'Why must the stack be empty at the end?', options: ['It does not matter', 'Leftover items are openers that were never closed', 'To free memory', 'Because of C++ rules'], answer: 1, why: 'For example "((" never meets a closer, so the string is not valid.' },
          { q: 'Is "]" valid?', options: ['Yes', 'No, a closer arrives when the stack is empty'], answer: 1, why: 'There is nothing to match it, so we return false right away.' },
        ],
      },
    ],
  });

  /* ===================== 2. Min Stack ===================== */
  const MIN_CODE = `
class MinStack {
    stack<pair<int,int>> st;   // {value, smallest value at or below it}
public:
    void push(int x) {
        int m = st.empty() ? x : min(x, st.top().second);
        st.push({x, m});
    }
    void pop() { st.pop(); }
    int top() { return st.top().first; }
    int getMin() { return st.top().second; }   // O(1)!
};`;
  const MIN_CAP = 7;
  const minItems = (st) => st.items.map((it) => ({ id: it.id, v: `${it.v}   (min ${it.m})` }));
  const minVars = (st) => ({ size: st.items.length, getMin: st.items.length ? st.items[st.items.length - 1].m : '—' });
  // One operation on the MinStack. Returns a new state with the frames to show (never mutates `prev`).
  function minStep(prev, op, x) {
    const st = { items: prev.items.slice(), next: prev.next };
    const F = [];
    const topI = st.items.length - 1;
    const fr = (o) => Object.assign({ items: minItems(st), tags: st.items.length ? { top: st.items.length - 1 } : {}, vars: minVars(st) }, o);
    if (op === 'push') {
      if (st.items.length >= MIN_CAP) throw new Error(`The demo holds ${MIN_CAP} items. Pop some first, or Reset.`);
      const m = st.items.length ? Math.min(x, st.items[topI].m) : x;
      F.push(fr({ marks: st.items.length ? { [topI]: 'cmp' } : {}, vars: Object.assign(minVars(st), { x, m }), line: 5, msg: st.items.length ? `push(${x}): the min below is ${st.items[topI].m}, so m = min(${x}, ${st.items[topI].m}) = <b>${m}</b>.` : `push(${x}): the stack is empty, so m = <b>${x}</b>.` }));
      st.items.push({ id: 'm' + st.next++, v: x, m });
      F.push(fr({ marks: { [st.items.length - 1]: 'found' }, vars: Object.assign(minVars(st), { x, m }), line: 6, msg: `Push the pair {${x}, ${m}}. Each item remembers the smallest value at or below it.`, result: { op, min: m } }));
    } else if (op === 'pop') {
      if (!st.items.length) throw new Error('The stack is empty. Push something first.');
      const it = st.items[topI];
      F.push(fr({ marks: { [topI]: 'no' }, line: 8, msg: `pop(): remove the top item (${it.v}). Its saved min leaves with it.` }));
      st.items.pop();
      F.push(fr({ line: 8, msg: st.items.length ? `Now the top says the min is <b>${st.items[st.items.length - 1].m}</b>. No searching needed.` : 'The stack is empty again.', result: { op } }));
    } else if (op === 'top') {
      if (!st.items.length) throw new Error('The stack is empty. Push something first.');
      F.push(fr({ marks: { [topI]: 'active' }, line: 9, msg: `top() returns <b>${st.items[topI].v}</b>.`, result: { op, top: st.items[topI].v } }));
    } else if (op === 'getMin') {
      if (!st.items.length) throw new Error('The stack is empty. Push something first.');
      F.push(fr({ marks: { [topI]: 'found' }, line: 10, msg: `getMin() just reads the top's saved min: <b>${st.items[topI].m}</b>. One step, <b>O(1)</b>.`, result: { op, min: st.items[topI].m } }));
    }
    st.frames = F;
    return st;
  }
  const minStart = () => {
    let st = { items: [], next: 0 };
    [5, 3, 8].forEach((x) => (st = minStep(st, 'push', x)));
    return st;
  };

  DSA.problem({
    slug: 'min-stack', cat: 'stack', n: 2,
    title: 'Min Stack', diff: 'Medium', pattern: 'Design: stack of (value, min so far)', chapter: 'stacks-queues',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>Build a stack with the usual <b>push</b>, <b>pop</b> and <b>top</b>, plus one more: <b>getMin()</b>, which returns the smallest value in the stack. <b>Every</b> operation must take <b>O(1)</b> time.</p>
<p>Example: push 5, push 3, push 8 → getMin() = <b>3</b>. pop, pop → getMin() = <b>5</b>.</p>`,
        visual(stage) {
          const it = (vals) => ({ items: vals.map((v, i) => ({ id: 'x' + i, v })), tags: vals.length ? { top: vals.length - 1 } : {} });
          DSA.scene(stage, {
            build: () => [
              Object.assign(it([5, 3, 8]), { vars: { getMin: 3 }, marks: { 1: 'found' }, msg: 'Stack 5, 3, 8. The smallest is <b>3</b>.' }),
              Object.assign(it([5, 3]), { vars: { getMin: 3 }, marks: { 1: 'found' }, msg: 'pop → 8 leaves. Smallest is still 3.' }),
              Object.assign(it([5]), { vars: { getMin: 5 }, marks: { 0: 'found' }, msg: 'pop → 3 leaves. Now the smallest is <b>5</b>. How do we know that instantly?' }),
            ],
            view: (b) => V.stackView(b, { mode: 'stack', itemW: 90, itemH: 34, cap: 4 }),
          });
        },
      },
      {
        title: 'The slow way: search for the min', tag: 'Idea',
        text: `<p>Use a normal stack, and when someone asks getMin(), look through <b>every item</b>.</p>
<p>That makes getMin() <b>O(n)</b>. Keeping just one "current min" variable doesn't work either: when the min is popped, we no longer know the next smallest.</p>`,
        visual(stage) {
          const vals = [6, 2, 9, 4];
          const items = vals.map((v, i) => ({ id: 'y' + i, v }));
          DSA.scene(stage, {
            speed: 800,
            build() {
              const F = []; let m = Infinity, mi = -1;
              for (let k = vals.length - 1; k >= 0; k--) {
                if (vals[k] < m) { m = vals[k]; mi = k; }
                F.push({ items, tags: { top: 3 }, marks: Object.assign({ [k]: 'active' }, mi !== k ? { [mi]: 'cmp' } : {}), vars: { looked: vals.length - k, 'min so far': m }, msg: `Look at ${vals[k]}. Smallest so far: ${m}.` });
              }
              F.push({ items, tags: { top: 3 }, marks: { [mi]: 'found' }, vars: { looked: vals.length, min: m }, msg: `getMin() = ${m}, but we looked at all ${vals.length} items: <b>O(n)</b>.` });
              return F;
            },
            view: (b) => V.stackView(b, { mode: 'stack', itemW: 90, itemH: 34, cap: 4 }),
          });
        },
      },
      {
        title: 'The key idea: every item remembers the min below it', tag: 'Analogy',
        text: `<p>Picture a pile of boxes where each box has a sticky note: <b>"the lightest box from here down weighs …"</b>. When you add a box, you only compare it with the note on the box below. When you remove a box, the note on the new top is still right.</p>
<p>So store <b>pairs</b>: (value, smallest value at or below). getMin() just reads the top's note → <b>O(1)</b>.</p>`,
        visual(stage) {
          const P = (arr) => ({ items: arr.map(([v, m], i) => ({ id: 'z' + i, v: `${v}   (min ${m})` })), tags: arr.length ? { top: arr.length - 1 } : {} });
          DSA.scene(stage, {
            speed: 1400,
            build: () => [
              Object.assign(P([[5, 5]]), { marks: { 0: 'found' }, msg: 'push 5: nothing below, note says 5.' }),
              Object.assign(P([[5, 5], [3, 3]]), { marks: { 1: 'found' }, msg: 'push 3: min(3, 5) = 3.' }),
              Object.assign(P([[5, 5], [3, 3], [8, 3]]), { marks: { 2: 'found' }, msg: 'push 8: min(8, 3) = 3. The note copies 3.' }),
              Object.assign(P([[5, 5], [3, 3]]), { marks: { 1: 'found' }, msg: 'pop: the new top already says min 3.' }),
              Object.assign(P([[5, 5]]), { marks: { 0: 'found' }, msg: 'pop again: the new top says min <b>5</b>. Always right, always O(1).' }),
            ],
            view: (b) => V.stackView(b, { mode: 'stack', itemW: 150, itemH: 34, cap: 4 }),
          });
        },
      },
      {
        title: 'Try the MinStack yourself', tag: 'Try it',
        text: `<p>Type a value and press <b>Push</b>. Then try <b>Pop</b>, <b>Top</b> and <b>getMin</b>.</p>
<p>Watch the "min" note on each item: push a new smallest value, then pop it, and see getMin() fall back to the old one.</p>`,
        visual(stage) {
          let state = null;
          const startFrames = (st) => ({ frames: [{ items: minItems(st), tags: { top: st.items.length - 1 }, vars: minVars(st), line: 1, msg: 'A MinStack that already holds 5, 3, 8. Your turn!' }] });
          const P = V.player(stage, {
            code: MIN_CODE, codeTitle: 'min_stack.cpp',
            inputs: [{ name: 'x', label: 'value', value: '2', small: true, numeric: true }],
            runLabel: 'Push',
            hint: 'The demo stack holds up to 7 items.',
            parse(v) {
              if (!state) { state = minStart(); return startFrames(state); }
              const r = minStep(state, 'push', V.parseInt1(v.x, 'the value', -99, 99));
              state = r;
              setTimeout(() => P && P.setInput('x', String(Math.floor(Math.random() * 20) - 2)), 0);
              return r;
            },
            actions: [
              { label: 'Pop', run() { const r = minStep(state, 'pop'); state = r; return r; } },
              { label: 'Top', run() { const r = minStep(state, 'top'); state = r; return r; } },
              { label: 'getMin', run() { const r = minStep(state, 'getMin'); state = r; return r; } },
              { label: 'Reset', run() { state = minStart(); return startFrames(state); } },
            ],
            build: (d) => d.frames,
            view: keepView((b) => V.stackView(b, { mode: 'stack', itemW: 150, itemH: 34, cap: MIN_CAP })),
            legend: [['cmp', 'compared'], ['found', 'new item / the min'], ['active', 'top'], ['no', 'leaving']],
            random: () => ({ x: String(Math.floor(Math.random() * 20) - 2) }),
            vizClass: 'tall',
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'Push 4, 7, 1, 6. What is the saved min on the item 6?', options: ['6', '4', '1', '7'], answer: 2, why: 'Its note is min(6, note below) and the note below (on 1) is 1.' },
          { q: 'Time of each operation, and extra space?', options: ['O(1) each, O(n) extra space', 'O(log n) each, O(1) space', 'getMin O(n), others O(1)', 'O(1) each, O(1) space'], answer: 0, why: 'Each operation touches only the top. Storing a min next to every value costs O(n) extra space.' },
          { q: 'Why not keep one variable "currentMin"?', options: ['It uses too much memory', 'When the min is popped, we do not know the next smallest', 'C++ does not allow it', 'It would be slower'], answer: 1, why: 'After popping the min, finding the new min would need a full search: O(n).' },
        ],
      },
    ],
  });

  /* ===================== 3. Evaluate Reverse Polish Notation ===================== */
  const RPN_CODE = `
int evalRPN(vector<string>& tokens) {
    stack<int> st;
    for (string& t : tokens) {
        if (t == "+" || t == "-" || t == "*" || t == "/") {
            int b = st.top(); st.pop();     // right side (pushed last)
            int a = st.top(); st.pop();     // left side
            if (t == "+") st.push(a + b);
            else if (t == "-") st.push(a - b);
            else if (t == "*") st.push(a * b);
            else st.push(a / b);            // C++ int division drops the fraction
        } else {
            st.push(stoi(t));               // a number: just store it
        }
    }
    return st.top();
}`;
  const OPS = { '+': (a, b) => a + b, '-': (a, b) => a - b, '*': (a, b) => a * b, '/': (a, b) => Math.trunc(a / b) };
  const OPLINE = { '+': 7, '-': 8, '*': 9, '/': 10 };
  function parseRPN(str) {
    const toks = String(str).split(/[\s,]+/).filter(Boolean);
    if (!toks.length) throw new Error('Please type some tokens, like: 3 4 + 2 *');
    if (toks.length > 13) throw new Error('Please use at most 13 tokens so everything fits.');
    let depth = 0;
    const vals = [];
    toks.forEach((t) => {
      if (OPS[t]) {
        if (vals.length < 2) throw new Error(`Not enough numbers before "${t}". Each operator needs two numbers on the stack.`);
        const b = vals.pop(), a = vals.pop();
        if (t === '/' && b === 0) throw new Error('That would divide by zero. Try other numbers.');
        const r = OPS[t](a, b);
        if (Math.abs(r) > 99999) throw new Error('The numbers get too big for the demo. Try smaller ones.');
        vals.push(r);
      } else {
        if (!/^-?\d+$/.test(t)) throw new Error(`"${t}" is not a number or one of + - * /.`);
        const n = parseInt(t, 10);
        if (Math.abs(n) > 99) throw new Error('Please keep numbers between -99 and 99.');
        vals.push(n);
      }
      depth = Math.max(depth, vals.length);
    });
    if (vals.length !== 1) throw new Error(`After reading everything, ${vals.length} numbers are left. Add more operators so exactly one result remains.`);
    return { toks, depth };
  }
  function rpnFrames(toks) {
    const F = [], st = [];
    let nid = 0;
    const sub = (marks) => ({ items: st.map((x) => ({ id: x.id, v: x.v })), tags: st.length ? { top: st.length - 1 } : {}, marks: marks || {} });
    const done = (i) => range(0, i - 1, 'done');
    F.push({ arr: toks, sub: sub(), vars: { stack: 'empty' }, line: 2, msg: 'Read the tokens left to right. Numbers wait on the stack; an operator uses the <b>top two</b>.' });
    toks.forEach((t, i) => {
      if (!OPS[t]) {
        st.push({ id: 'n' + nid++, v: parseInt(t, 10) });
        F.push({ arr: toks, ptrs: { i }, marks: Object.assign(done(i), { [i]: 'active' }), sub: sub({ [st.length - 1]: 'active' }), vars: { t }, line: 12, msg: `<b>${t}</b> is a number. Push it.` });
        return;
      }
      const b = st[st.length - 1], a = st[st.length - 2];
      F.push({ arr: toks, ptrs: { i }, marks: Object.assign(done(i), { [i]: 'purple' }), sub: sub({ [st.length - 1]: 'cmp', [st.length - 2]: 'cmp' }), vars: { t, a: a.v, b: b.v }, line: [5, 6], msg: `<b>${t}</b> is an operator. Pop b = <b>${b.v}</b> (top), then a = <b>${a.v}</b>. Order matters!` });
      st.pop(); st.pop();
      const r = OPS[t](a.v, b.v);
      st.push({ id: 'n' + nid++, v: r });
      F.push({ arr: toks, ptrs: { i }, marks: Object.assign(done(i), { [i]: 'done' }), sub: sub({ [st.length - 1]: 'found' }), vars: { t, a: a.v, b: b.v, result: r }, line: OPLINE[t], msg: `${a.v} ${t} ${b.v} = <b>${r}</b>${t === '/' && a.v % b.v !== 0 ? ' (the fraction is dropped)' : ''}. Push the result.` });
    });
    F.push({ arr: toks, marks: done(toks.length), sub: sub({ 0: 'found' }), vars: { answer: st[0].v }, line: 15, result: st[0].v, msg: `All tokens used. The one number left is the answer: <b>${st[0].v}</b>.` });
    return F;
  }
  function randRPN() {
    for (;;) {
      const toks = [], st = [];
      const nNums = 3 + Math.floor(Math.random() * 2);
      let used = 0;
      while (used < nNums || st.length > 1) {
        if (used < nNums && (st.length < 2 || Math.random() < 0.45)) { const x = 1 + Math.floor(Math.random() * 9); st.push(x); toks.push(String(x)); used++; }
        else {
          const b = st.pop(), a = st.pop();
          let op = '+-*/'[Math.floor(Math.random() * 4)];
          if (op === '/' && b === 0) op = '+';
          st.push(OPS[op](a, b)); toks.push(op);
        }
      }
      try { parseRPN(toks.join(' ')); return toks.join(' '); } catch (e) { /* try again */ }
    }
  }

  DSA.problem({
    slug: 'eval-rpn', cat: 'stack', n: 3,
    title: 'Evaluate Reverse Polish Notation', diff: 'Medium', pattern: 'Stack of operands', chapter: 'stacks-queues',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>Some calculators write the operator <b>after</b> its two numbers: <code>3 4 +</code> means 3 + 4. No brackets are ever needed. You get a list of such tokens; <b>work out the value</b>.</p>
<p>Example: <code>5 1 2 + *</code> → 5 × (1 + 2) = <b>15</b>. Division drops the fraction (like C++ <code>int</code> division).</p>`,
        visual(stage) {
          const a = ['5', '1', '2', '+', '*'];
          DSA.scene(stage, {
            build: () => [
              { arr: a, msg: 'Each operator applies to the two values just before it.' },
              { arr: a, marks: { 1: 'cmp', 2: 'cmp', 3: 'purple' }, msg: '"1 2 +" → 3.' },
              { arr: ['5', '3', '*'], marks: { 0: 'cmp', 1: 'cmp', 2: 'purple' }, msg: 'Now "5 3 *" → 15.' },
              { arr: ['15'], marks: { 0: 'found' }, msg: 'Answer: <b>15</b>.' },
            ],
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'The slow way: rewrite the list', tag: 'Idea',
        text: `<p>Find the first operator, combine it with the two numbers before it, and <b>rewrite the whole list</b> with the result. Repeat.</p>
<p>Each rewrite shifts up to n tokens, and there can be n/2 operators → <b>O(n²)</b>.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1100,
            build: () => [
              { arr: ['2', '3', '+', '4', '*'], marks: { 0: 'cmp', 1: 'cmp', 2: 'purple' }, vars: { rewrites: 0 }, msg: 'First operator: +. Combine 2 and 3.' },
              { arr: ['5', '4', '*'], marks: { 0: 'swap', 1: 'swap', 2: 'swap' }, vars: { rewrites: 1 }, msg: 'Rewrite the list: every later token shifts left.' },
              { arr: ['20'], marks: { 0: 'found' }, vars: { rewrites: 2 }, msg: 'Combine again → 20. Lots of shifting for long lists.' },
            ],
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'The key idea: numbers wait on a stack', tag: 'Analogy',
        text: `<p>Think of a cook stacking ingredients on a plate. A number is an ingredient: put it on top. An operator is "mix the <b>top two</b>": take them off, mix, put the result back.</p>
<p>Careful with order: the <b>first</b> value you pop is the <b>right</b> side (<code>b</code>). One pass → <b>O(n)</b>.</p>`,
        visual(stage) {
          const a = ['8', '3', '-'];
          const it = (vals) => ({ items: vals.map(([id, v]) => ({ id, v })), tags: vals.length ? { top: vals.length - 1 } : {} });
          DSA.scene(stage, {
            speed: 1400,
            build: () => [
              { arr: a, marks: { 0: 'active' }, sub: it([['p', 8]]), msg: 'Push 8.' },
              { arr: a, marks: { 0: 'done', 1: 'active' }, sub: it([['p', 8], ['q', 3]]), msg: 'Push 3. It is on top.' },
              { arr: a, marks: { 0: 'done', 1: 'done', 2: 'purple' }, sub: Object.assign(it([['p', 8], ['q', 3]]), { marks: { 0: 'cmp', 1: 'cmp' } }), msg: '"−": pop b = 3 first, then a = 8.' },
              { arr: a, marks: range(0, 2, 'done'), sub: Object.assign(it([['r', 5]]), { marks: { 0: 'found' } }), msg: 'a − b = 8 − 3 = <b>5</b> (not −5!). Push it.' },
            ],
            view: combo((x) => V.arrayView(x), (x) => V.stackView(x, { mode: 'stack', itemW: 80, itemH: 32, cap: 3 })),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>For each token:</p>
<ol><li>A number → push it.</li><li>An operator → pop <code>b</code>, pop <code>a</code>, push <code>a op b</code>.</li></ol>
<p>Type tokens separated by spaces. The last number standing is the answer.</p>`,
        visual(stage) {
          V.player(stage, {
            code: RPN_CODE, codeTitle: 'eval_rpn.cpp',
            inputs: [{ name: 't', label: 'tokens', value: '6 9 4 / + 3 *' }],
            parse: (v) => parseRPN(v.t),
            build: (d) => rpnFrames(d.toks),
            view: (b, d) => combo((x) => V.arrayView(x, { cellW: 44 }), (x) => V.stackView(x, { mode: 'stack', itemW: 80, itemH: 32, cap: Math.max(3, d.depth) }))(b),
            legend: [['active', 'number pushed'], ['purple', 'operator'], ['cmp', 'popped values'], ['found', 'result']],
            random: () => ({ t: randRPN() }),
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'What is "6 2 /  3 -"?', options: ['0', '3', '-1', '6'], answer: 0, why: '6 / 2 = 3, then 3 − 3 = 0.' },
          { q: 'For "a b −", which value do we pop first?', options: ['a', 'b', 'either one', 'neither'], answer: 1, why: 'b was pushed last, so it is on top. The answer is a − b.' },
          { q: 'Time and extra space?', options: ['O(n) time, O(n) space', 'O(n²) time, O(1) space', 'O(n log n) time, O(n) space', 'O(n) time, O(1) space'], answer: 0, why: 'One pass with O(1) work per token; the stack may hold about n/2 numbers.' },
        ],
      },
    ],
  });

  /* ===================== 4. Generate Parentheses ===================== */
  const GP_CODE = `
void build(int open, int close, int n, string& cur, vector<string>& out) {
    if (cur.size() == 2 * n) {          // all 2n brackets placed
        out.push_back(cur);
        return;
    }
    if (open < n) {                     // we still have '(' to use
        cur.push_back('(');
        build(open + 1, close, n, cur, out);
        cur.pop_back();                 // undo (backtrack)
    }
    if (close < open) {                 // a ')' has something to close
        cur.push_back(')');
        build(open, close + 1, n, cur, out);
        cur.pop_back();
    }
}
vector<string> generateParenthesis(int n) {
    vector<string> out;
    string cur;
    build(0, 0, n, cur, out);
    return out;
}`;
  function gpFrames(n) {
    const F = [], out = [], cur = [];
    const slots = (hi) => {
      const arr = [], marks = {};
      for (let k = 0; k < 2 * n; k++) { arr.push(k < cur.length ? cur[k] : null); if (k >= cur.length) marks[k] = 'empty'; }
      if (hi) Object.assign(marks, hi);
      return { arr, marks };
    };
    const sub = (hiLast) => ({ chips: out.slice(), marks: hiLast ? { [out.length - 1]: 'found' } : {} });
    F.push(Object.assign(slots(), { sub: sub(), vars: { n, open: 0, close: 0, found: 0 }, line: 20, msg: `Fill <b>${2 * n}</b> slots, one bracket at a time. Two rules keep us safe: '(' only while open &lt; ${n}, ')' only while close &lt; open.` }));
    (function go(open, close) {
      const vars = { n, open, close, found: out.length };
      if (cur.length === 2 * n) {
        out.push(cur.join(''));
        F.push(Object.assign(slots(range(0, 2 * n - 1, 'found')), { sub: sub(true), vars: Object.assign(vars, { found: out.length }), line: [3, 2], msg: `All slots full: <b>${cur.join('')}</b> is valid. Save it, then go back.` }));
        return;
      }
      if (open < n) {
        cur.push('(');
        F.push(Object.assign(slots({ [cur.length - 1]: 'active' }), { sub: sub(), vars: { n, open: open + 1, close, found: out.length }, line: [7, 6], msg: `open = ${open} &lt; ${n}, so place <b>(</b>.` }));
        go(open + 1, close);
        cur.pop();
        F.push(Object.assign(slots(cur.length < 2 * n ? { [cur.length]: 'no' } : {}), { sub: sub(), vars: { n, open, close, found: out.length }, line: 9, msg: 'Back up: remove that <b>(</b> and try the other choice.' }));
      }
      if (close < open) {
        cur.push(')');
        F.push(Object.assign(slots({ [cur.length - 1]: 'cmp' }), { sub: sub(), vars: { n, open, close: close + 1, found: out.length }, line: [12, 11], msg: `close = ${close} &lt; open = ${open}, so place <b>)</b>.` }));
        go(open, close + 1);
        cur.pop();
        F.push(Object.assign(slots(cur.length < 2 * n ? { [cur.length]: 'no' } : {}), { sub: sub(), vars: { n, open, close, found: out.length }, line: 14, msg: 'Back up: remove that <b>)</b>.' }));
      }
    })(0, 0);
    F.push(Object.assign(slots(), { sub: { chips: out.slice(), marks: Object.fromEntries(out.map((_, k) => [k, 'found'])) }, vars: { n, found: out.length }, line: 21, result: out.slice(), msg: `Done. There ${out.length === 1 ? 'is' : 'are'} <b>${out.length}</b> valid string${out.length === 1 ? '' : 's'} for n = ${n}.` }));
    return F;
  }

  DSA.problem({
    slug: 'generate-parentheses', cat: 'stack', n: 4,
    title: 'Generate Parentheses', diff: 'Medium', pattern: 'Backtracking with open/close counts', chapter: 'recursion',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>You get a number <b>n</b>. List <b>every string of n pairs of round brackets that is properly matched</b>.</p>
<p>Example: n = 2 → <b>"(())"</b> and <b>"()()"</b>. Something like ")(()" doesn't count: a ) appears before anything is open.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            build: () => [
              { arr: ['(', '(', ')', ')'], marks: range(0, 3, 'found'), msg: 'n = 2: "(())" is valid.' },
              { arr: ['(', ')', '(', ')'], marks: range(0, 3, 'found'), msg: '"()()" is valid too.' },
              { arr: [')', '(', '(', ')'], marks: { 0: 'no' }, msg: '")(()" is not: it starts by closing nothing. Answer: <b>2 strings</b>.' },
            ],
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'The slow way: make every string, then check', tag: 'Idea',
        text: `<p>Build all 2<sup>2n</sup> strings of '(' and ')' and test each one with a stack.</p>
<p>For n = 2 that is 16 strings for just 2 answers. It grows like <b>O(2<sup>2n</sup> · n)</b>, and most strings are junk.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 500,
            build() {
              const F = []; let good = 0;
              for (let m = 0; m < 16; m++) {
                const a = [0, 1, 2, 3].map((b) => ((m >> (3 - b)) & 1 ? ')' : '('));
                let bal = 0, ok = true;
                for (const c of a) { bal += c === '(' ? 1 : -1; if (bal < 0) ok = false; }
                ok = ok && bal === 0; if (ok) good++;
                F.push({ arr: a, marks: range(0, 3, ok ? 'found' : 'no'), vars: { tried: m + 1, valid: good }, msg: `"${a.join('')}": ${ok ? 'valid!' : 'not valid.'}` });
              }
              return F;
            },
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'The key idea: only make choices that can still work', tag: 'Analogy',
        text: `<p>Build the string one bracket at a time, like walking a path with forks. At each fork you may:</p>
<ul><li>add <b>(</b> if you have opened fewer than n,</li><li>add <b>)</b> if it would close something (<b>close &lt; open</b>).</li></ul>
<p>After exploring a fork, <b>undo</b> the choice and try the other one (that is <b>backtracking</b>). We never build a bad string.</p>`,
        visual(stage) {
          const S = (str, hi) => { const arr = str.split(''); while (arr.length < 4) arr.push(null); const marks = {}; arr.forEach((c, k) => { if (c === null) marks[k] = 'empty'; }); if (hi != null) marks[hi] = 'active'; return { arr, marks }; };
          DSA.scene(stage, {
            speed: 1200,
            build: () => [
              Object.assign(S('(', 0), { vars: { open: 1, close: 0 }, msg: 'Start with ( (a ) is not allowed yet).' }),
              Object.assign(S('((', 1), { vars: { open: 2, close: 0 }, msg: 'Fork: choose ( again.' }),
              Object.assign(S('(())'), { marks: range(0, 3, 'found'), vars: { open: 2, close: 2 }, msg: 'Only ) is allowed now: "(())". Saved!' }),
              Object.assign(S('()', 1), { vars: { open: 1, close: 1 }, msg: 'Back up to the fork and choose ) instead.' }),
              Object.assign(S('()()'), { marks: range(0, 3, 'found'), vars: { open: 2, close: 2 }, msg: '"()()". Saved! Every path ended in a valid string.' }),
            ],
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>The recursive <code>build</code> fills the slots left to right:</p>
<ol><li>All slots full → save the string.</li><li>If <code>open &lt; n</code> → try '(' then undo.</li><li>If <code>close &lt; open</code> → try ')' then undo.</li></ol>
<p>n = 3 gives 5 answers; n = 4 gives 14 (a long run, use the speed slider).</p>`,
        visual(stage) {
          V.player(stage, {
            code: GP_CODE, codeTitle: 'generate_parentheses.cpp',
            inputs: [{ name: 'n', label: 'n', value: '3', small: true, numeric: true }],
            parse: (v) => ({ n: V.parseInt1(v.n, 'n', 1, 4) }),
            build: (d) => gpFrames(d.n),
            view: combo((x) => V.arrayView(x), (x) => chipsView(x)),
            legend: [['active', 'placed ('], ['cmp', 'placed )'], ['no', 'just removed'], ['found', 'complete answer']],
            random: () => ({ n: String(1 + Math.floor(Math.random() * 3)) }),
            speed: 800,
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'We have "(()" so far with n = 2. Which bracket can come next?', options: ['Only (', 'Only )', 'Either', 'Neither'], answer: 1, why: 'open = 2 = n, so no more (. close = 1 < open = 2, so ) is allowed.' },
          { q: 'How many valid strings are there for n = 3?', options: ['3', '6', '5', '8'], answer: 2, why: '((())), (()()), (())(), ()(()), ()()(). These counts are called Catalan numbers.' },
          { q: 'Why is this faster than making every string?', options: ['It uses a hash set', 'It never extends a string that cannot become valid', 'It sorts the answers', 'It is not faster'], answer: 1, why: 'The two rules cut every dead branch early, so the work is close to the number of answers times n.' },
        ],
      },
    ],
  });

  /* ===================== 5. Daily Temperatures ===================== */
  const DT_CODE = `
vector<int> dailyTemperatures(vector<int>& temps) {
    int n = temps.size();
    vector<int> wait(n, 0);
    stack<int> st;                        // days still waiting for a warmer day
    for (int i = 0; i < n; i++) {
        while (!st.empty() && temps[i] > temps[st.top()]) {
            int d = st.top(); st.pop();
            wait[d] = i - d;              // day i is warmer than day d
        }
        st.push(i);
    }
    return wait;                          // days left in the stack stay 0
}`;
  function dtFrames(t) {
    const F = [], st = [], wait = t.map(() => 0), solved = {};
    const labels = (extra) => { const L = {}; for (const k in solved) L[k] = [String(wait[k]), 'yes']; return Object.assign(L, extra || {}); };
    const sub = (marks) => ({ items: st.map((d) => ({ id: 'd' + d, v: `${t[d]}° (day ${d})` })), tags: st.length ? { top: st.length - 1 } : {}, marks: marks || {} });
    const base = (i) => { const m = {}; for (let k = 0; k < (i < 0 ? t.length : i); k++) m[k] = solved[k] ? 'done' : 'purple'; return m; };
    F.push({ arr: t, labels: labels(), sub: sub(), vars: { wait: '[' + wait.join(', ') + ']' }, line: [3, 4], msg: 'Every answer starts at 0. The stack holds days that are <b>still waiting</b> for a warmer day.' });
    for (let i = 0; i < t.length; i++) {
      F.push({ arr: t, labels: labels(), ptrs: { i }, marks: Object.assign(base(i), { [i]: 'active' }), sub: sub(), vars: { i, 'temps[i]': t[i] }, line: 5, msg: `Day ${i}: <b>${t[i]}°</b>. Is it warmer than the day on top of the stack?` });
      while (st.length && t[i] > t[st[st.length - 1]]) {
        const d = st[st.length - 1];
        F.push({ arr: t, labels: labels(), ptrs: { i }, marks: Object.assign(base(i), { [i]: 'active', [d]: 'cmp' }), sub: sub({ [st.length - 1]: 'cmp' }), vars: { i, d }, line: 6, msg: `${t[i]}° &gt; ${t[d]}° (day ${d}). Day ${d} finally found a warmer day!` });
        st.pop();
        wait[d] = i - d; solved[d] = true;
        F.push({ arr: t, labels: labels({ [d]: [String(wait[d]), 'yes'] }), ptrs: { i }, marks: Object.assign(base(i), { [i]: 'active', [d]: 'found' }), sub: sub(), vars: { i, d, 'wait[d]': wait[d] }, line: [8, 7], msg: `Pop day ${d}: it waited ${i} − ${d} = <b>${wait[d]}</b> day${wait[d] > 1 ? 's' : ''}.` });
      }
      st.push(i);
      F.push({ arr: t, labels: labels(), ptrs: { i }, marks: Object.assign(base(i), { [i]: 'purple' }), sub: sub({ [st.length - 1]: 'active' }), vars: { i }, line: 10, msg: st.length > 1 ? `Not warmer than day ${st[st.length - 2]} (${t[st[st.length - 2]]}°). Day ${i} waits on the stack too.` : `Push day ${i}. It now waits for a warmer day.` });
    }
    const L = {}; t.forEach((_, k) => (L[k] = [String(wait[k]), wait[k] ? 'yes' : 'no']));
    F.push({ arr: t, labels: L, marks: Object.fromEntries(t.map((_, k) => [k, wait[k] ? 'done' : 'dim'])), sub: sub(), vars: { wait: '[' + wait.join(', ') + ']' }, line: 12, result: wait.slice(), msg: `Done. Days still on the stack never got warmer, so they keep 0. Answer: <b>[${wait.join(', ')}]</b>.` });
    return F;
  }

  DSA.problem({
    slug: 'daily-temperatures', cat: 'stack', n: 5,
    title: 'Daily Temperatures', diff: 'Medium', pattern: 'Monotonic stack (next greater)', chapter: 'stacks-queues',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>You get the temperature for each day. For <b>every day, how many days until a warmer day</b>? If no warmer day ever comes, write 0.</p>
<p>Example: <code>[70, 68, 72, 71]</code> → <b>[2, 1, 0, 0]</b>. From 70 you wait 2 days for 72.</p>`,
        visual(stage) {
          const a = [70, 68, 72, 71];
          DSA.scene(stage, {
            build: () => [
              { arr: a, msg: 'For each day: how long until it gets warmer?' },
              { arr: a, marks: { 0: 'active', 2: 'found' }, labels: { 0: ['2', 'yes'] }, msg: '70 → next warmer is 72, two days later: <b>2</b>.' },
              { arr: a, marks: { 1: 'active', 2: 'found' }, labels: { 0: ['2', 'yes'], 1: ['1', 'yes'] }, msg: '68 → 72 the next day: <b>1</b>.' },
              { arr: a, marks: { 2: 'dim', 3: 'dim' }, labels: { 0: ['2', 'yes'], 1: ['1', 'yes'], 2: ['0', 'no'], 3: ['0', 'no'] }, msg: '72 and 71 never see a warmer day: <b>0</b>. Answer [2, 1, 0, 0].' },
            ],
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'The slow way: look ahead from every day', tag: 'Idea',
        text: `<p>For each day, walk forward until you find a warmer one.</p>
<p>If temperatures keep falling, each day walks to the end: about n²/2 steps → <b>O(n²)</b>.</p>`,
        visual(stage) {
          const a = [73, 71, 70, 69, 75];
          DSA.scene(stage, {
            speed: 500,
            build() {
              const F = []; let steps = 0; const L = {};
              for (let i = 0; i < a.length; i++) {
                let found = false;
                for (let j = i + 1; j < a.length; j++) {
                  steps++;
                  const w = a[j] > a[i];
                  F.push({ arr: a, labels: Object.assign({}, L), marks: { [i]: 'active', [j]: w ? 'found' : 'cmp' }, vars: { steps }, msg: `Day ${i} (${a[i]}°) vs day ${j} (${a[j]}°): ${w ? 'warmer!' : 'no.'}` });
                  if (w) { L[i] = [String(j - i), 'yes']; found = true; break; }
                }
                if (!found) L[i] = ['0', 'no'];
              }
              F.push({ arr: a, labels: L, vars: { steps }, msg: `${steps} steps for 5 days. It grows like n².` });
              return F;
            },
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'The key idea: a stack of days still waiting', tag: 'Analogy',
        text: `<p>Imagine people in a queue for a taller friend to arrive. Each new day is a new arrival. If today is warmer than the day on top of the stack, that day's wait is over: <b>pop it and write its answer</b>. Keep popping while today is warmer.</p>
<p>The stack always goes from warm (bottom) to cool (top): a <b>monotonic stack</b>. Each day is pushed once and popped once → <b>O(n)</b>.</p>`,
        visual(stage) {
          const a = [73, 71, 70, 75];
          const it = (ds) => ({ items: ds.map((d) => ({ id: 'd' + d, v: `${a[d]}° (day ${d})` })), tags: ds.length ? { top: ds.length - 1 } : {} });
          DSA.scene(stage, {
            speed: 1400,
            build: () => [
              { arr: a, marks: { 0: 'purple', 1: 'purple', 2: 'purple' }, sub: it([0, 1, 2]), msg: '73, 71, 70 are all waiting (each cooler than the last).' },
              { arr: a, marks: { 0: 'purple', 1: 'purple', 2: 'found', 3: 'active' }, labels: { 2: ['1', 'yes'] }, sub: it([0, 1]), msg: '75 arrives. Warmer than 70 → pop day 2, answer 1.' },
              { arr: a, marks: { 0: 'purple', 1: 'found', 2: 'done', 3: 'active' }, labels: { 1: ['2', 'yes'], 2: ['1', 'yes'] }, sub: it([0]), msg: 'Warmer than 71 → pop day 1, answer 2.' },
              { arr: a, marks: { 0: 'found', 1: 'done', 2: 'done', 3: 'purple' }, labels: { 0: ['3', 'yes'], 1: ['2', 'yes'], 2: ['1', 'yes'] }, sub: it([3]), msg: 'Warmer than 73 → answer 3. Then day 3 waits.' },
            ],
            view: combo((x) => V.arrayView(x), (x) => V.stackView(x, { mode: 'stack', itemW: 120, itemH: 30, cap: 3 })),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>For each day <code>i</code>:</p>
<ol><li>While today is warmer than the day on top → pop that day <code>d</code> and set <code>wait[d] = i − d</code>.</li><li>Push today.</li></ol>
<p>The number under each day is its answer.</p>`,
        visual(stage) {
          V.player(stage, {
            code: DT_CODE, codeTitle: 'daily_temperatures.cpp',
            inputs: [{ name: 't', label: 'temps', value: '71, 69, 68, 72, 70, 74, 66, 73' }],
            parse: (v) => ({ t: V.parseNums(v.t, { min: 1, max: 10, lo: -50, hi: 130 }) }),
            build: (d) => dtFrames(d.t),
            view: (b, d) => combo((x) => V.arrayView(x), (x) => V.stackView(x, { mode: 'stack', itemW: 120, itemH: 30, cap: Math.max(3, Math.min(d.t.length, 7)) }))(b),
            legend: [['active', 'today'], ['purple', 'waiting on the stack'], ['cmp', 'compared'], ['found', 'answer found'], ['done', 'answered']],
            random: () => ({ t: V.randInts(8, 60, 80).join(', ') }),
            vizClass: 'tall',
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'Temps [50, 60, 55, 65]. What is the answer?', options: ['[1, 2, 1, 0]', '[1, 1, 1, 0]', '[3, 2, 1, 0]', '[1, 2, 0, 0]'], answer: 0, why: '50→60 (1 day), 60→65 (2 days), 55→65 (1 day), 65 never: 0.' },
          { q: 'Why is this O(n) even with a while loop inside?', options: ['The while loop runs once', 'Each day is pushed once and popped at most once', 'The stack is sorted', 'It is actually O(n²)'], answer: 1, why: 'All the pops together can never be more than the n pushes.' },
          { q: 'Why does the stack store indexes and not temperatures?', options: ['Indexes are smaller', 'We need the day number to compute i − d', 'Temperatures can repeat', 'No reason'], answer: 1, why: 'The answer is a distance in days, so we need to know which day was waiting.' },
        ],
      },
    ],
  });

  /* ===================== 6. Car Fleet ===================== */
  const CF_CODE = `
int carFleet(int target, vector<int>& pos, vector<int>& speed) {
    vector<pair<int,int>> cars;
    for (int i = 0; i < pos.size(); i++) cars.push_back({pos[i], speed[i]});
    sort(cars.rbegin(), cars.rend());        // closest to the target first
    stack<double> fleets;                    // arrival time of each fleet
    for (auto& [p, s] : cars) {
        double t = (double)(target - p) / s; // time to arrive if driving alone
        if (fleets.empty() || t > fleets.top())
            fleets.push(t);                  // slower: it starts a new fleet
        // otherwise it catches the fleet ahead and joins it
    }
    return fleets.size();
}`;
  function parseFleet(v) {
    const target = V.parseInt1(v.target, 'the target', 2, 99);
    const pos = V.parseNums(v.pos, { min: 1, max: 6, lo: 0, hi: 98 });
    const spd = V.parseNums(v.speed, { min: 1, max: 6, lo: 1, hi: 20 });
    if (pos.length !== spd.length) throw new Error(`You gave ${pos.length} position${pos.length > 1 ? 's' : ''} but ${spd.length} speed${spd.length > 1 ? 's' : ''}. Give one speed per car.`);
    if (new Set(pos).size !== pos.length) throw new Error('Two cars cannot start at the same position.');
    if (pos.some((p) => p >= target)) throw new Error('Every car must start before the target.');
    if (spd.some((x) => x < 1)) throw new Error('Speeds must be at least 1.');
    return { target, pos, spd };
  }
  function fleetFrames({ target, pos, spd }) {
    const cars = pos.map((p, i) => ({ p, s: spd[i], name: 'car' + i })).sort((a, b) => b.p - a.p);
    const F = [], fleets = [];
    const info = cars.map(() => ({ cls: '', label: '' }));
    const road = () => ({ target, cars: cars.map((c, k) => Object.assign({}, c, info[k])) });
    const sub = (marks) => ({ items: fleets.map((f) => ({ id: f.id, v: 't = ' + fmt(f.t) })), tags: fleets.length ? { top: fleets.length - 1 } : {}, marks: marks || {} });
    F.push({ road: road(), sub: sub(), vars: { target, fleets: 0 }, line: [4, 3], msg: 'Sort the cars so the one <b>closest to the target</b> comes first (top lane). Cars behind can only catch up with cars ahead.' });
    cars.forEach((c, k) => {
      const t = (target - c.p) / c.s;
      info[k] = { cls: 'active', label: 't = ' + fmt(t) };
      F.push({ road: road(), sub: sub(fleets.length ? { [fleets.length - 1]: 'cmp' } : {}), vars: { p: c.p, s: c.s, t: fmt(t), fleets: fleets.length }, line: 7, msg: `${c.name} at ${c.p}, speed ${c.s}: alone it arrives at (${target} − ${c.p}) / ${c.s} = <b>${fmt(t)}</b>.` });
      const top = fleets.length ? fleets[fleets.length - 1] : null;
      if (!top || t > top.t) {
        fleets.push({ t, id: 'f' + k });
        info[k] = { cls: 'done', label: `t = ${fmt(t)} · fleet ${fleets.length}` };
        F.push({ road: road(), sub: sub({ [fleets.length - 1]: 'found' }), vars: { p: c.p, s: c.s, t: fmt(t), fleets: fleets.length }, line: [9, 8], msg: top ? `${fmt(t)} &gt; ${fmt(top.t)}: it arrives later than the fleet ahead, so it never catches it. <b>New fleet!</b>` : 'No fleet ahead. It starts <b>fleet 1</b>.' });
      } else {
        info[k] = { cls: 'cmp', label: `t = ${fmt(t)} → joins fleet ${fleets.length}` };
        F.push({ road: road(), sub: sub({ [fleets.length - 1]: 'cmp' }), vars: { p: c.p, s: c.s, t: fmt(t), fleets: fleets.length }, line: [10, 8], msg: `${fmt(t)} ≤ ${fmt(top.t)}: it would arrive no later than the fleet ahead, so it catches up and <b>joins it</b> (then drives at its speed).` });
      }
    });
    F.push({ road: road(), sub: sub(Object.fromEntries(fleets.map((_, k) => [k, 'found']))), vars: { fleets: fleets.length }, line: 12, result: fleets.length, msg: `Done. Each item on the stack is one fleet: <b>${fleets.length}</b> fleet${fleets.length > 1 ? 's arrive' : ' arrives'}.` });
    return F;
  }
  // Hour-by-hour simulation for the "slow way" scene. Cars ahead block cars behind.
  function fleetSim(target, pos, spd) {
    const cars = pos.map((p, i) => ({ p, s: spd[i], name: 'car' + i })).sort((a, b) => b.p - a.p);
    const F = [];
    const snap = (hr, blocked, msg) => F.push({ road: { target, cars: cars.map((c, k) => Object.assign({}, c, { cls: c.p >= target ? 'done' : blocked[k] ? 'cmp' : 'active', label: c.p >= target ? 'arrived' : blocked[k] ? 'stuck behind' : '' })) }, vars: { hour: hr }, msg });
    snap(0, {}, 'Simulate the road one hour at a time.');
    for (let hr = 1; hr <= 12; hr++) {
      const blocked = {};
      let aheadNew = Infinity;
      cars.forEach((c, k) => {
        if (c.p >= target) { aheadNew = target + 1; return; }
        let np = Math.min(target, c.p + c.s);
        if (k > 0 && aheadNew <= target && np >= aheadNew) { np = aheadNew; blocked[k] = true; }
        c.p = np;
        aheadNew = c.p;
      });
      const left = cars.filter((c) => c.p < target).length;
      snap(hr, blocked, left ? `Hour ${hr}: everyone moves; a faster car stops behind a slower one.` : `Hour ${hr}: everyone has arrived. We had to step through every hour.`);
      if (!left) break;
    }
    return F;
  }

  DSA.problem({
    slug: 'car-fleet', cat: 'stack', n: 6,
    title: 'Car Fleet', diff: 'Medium', pattern: 'Sort + stack of arrival times', chapter: 'stacks-queues',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>Cars drive along a one-lane road towards a <b>target</b>. Each car has a start position and a speed. A car can't pass: if it catches a slower car, it <b>slows down and they drive together as one fleet</b>. How many <b>fleets</b> reach the target?</p>
<p>Example: target 10, positions <code>[0, 6]</code>, speeds <code>[5, 1]</code> → <b>1</b>: the fast car catches the slow one, and they arrive together.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            build: () => fleetSim(10, [0, 6], [5, 1]),
            view: (b) => roadView(b),
          });
        },
      },
      {
        title: 'The slow way: simulate the road', tag: 'Idea',
        text: `<p>Move every car forward step by step in time, stopping cars that bump into the car ahead, until all arrive. Then count the groups.</p>
<p>The number of time steps depends on distances and speeds, not just on n. With fractional catch-up times you'd need tiny steps. Slow and fiddly.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1000,
            build: () => fleetSim(12, [0, 4, 6, 9], [3, 2, 1, 1]),
            view: (b) => roadView(b),
          });
        },
      },
      {
        title: 'The key idea: compare arrival times, front to back', tag: 'Analogy',
        text: `<p>Ignore the road and ask each car: <b>"if you drove alone, when would you arrive?"</b></p>
<p>Look at cars from the <b>front</b> (closest to target) backwards. If a car would arrive <b>no later</b> than the fleet just ahead, it must catch that fleet → it joins. If it arrives <b>later</b>, it starts a new fleet. Keep fleet times on a <b>stack</b>. Sorting costs <b>O(n log n)</b>.</p>`,
        visual(stage) {
          const road = (lbl, cls) => ({ target: 12, cars: [{ p: 9, s: 1, name: 'A' }, { p: 6, s: 1, name: 'B' }, { p: 4, s: 2, name: 'C' }, { p: 0, s: 3, name: 'D' }].map((c, k) => Object.assign(c, { label: lbl[k] || '', cls: cls[k] || '' })) });
          const it = (ts) => ({ items: ts.map((t, k) => ({ id: 'f' + k, v: 't = ' + t })), tags: ts.length ? { top: ts.length - 1 } : {} });
          DSA.scene(stage, {
            speed: 1600,
            build: () => [
              { road: road(['t = 3'], ['done']), sub: it([3]), msg: 'A (front) arrives at 3. Fleet 1.' },
              { road: road(['t = 3', 't = 6 · new'], ['done', 'done']), sub: it([3, 6]), msg: 'B arrives at 6 &gt; 3: never catches A. Fleet 2.' },
              { road: road(['t = 3', 't = 6 · new', 't = 4 → joins'], ['done', 'done', 'cmp']), sub: it([3, 6]), msg: 'C would arrive at 4 ≤ 6: it catches B and joins.' },
              { road: road(['t = 3', 't = 6 · new', 't = 4 → joins', 't = 4 → joins'], ['done', 'done', 'cmp', 'cmp']), sub: it([3, 6]), msg: 'D would arrive at 4 ≤ 6: joins too. Stack size = <b>2 fleets</b>.' },
            ],
            view: combo((x) => roadView(x), (x) => V.stackView(x, { mode: 'stack', itemW: 90, itemH: 30, cap: 3 })),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>Sort cars by position, closest to the target first. For each car:</p>
<ol><li>Work out its solo arrival time <code>t</code>.</li><li>If the stack is empty or <code>t</code> is bigger than the top → push (a new fleet).</li><li>Otherwise it joins the fleet ahead.</li></ol>`,
        visual(stage) {
          V.player(stage, {
            code: CF_CODE, codeTitle: 'car_fleet.cpp',
            inputs: [{ name: 'target', label: 'target', value: '12', small: true, numeric: true }, { name: 'pos', label: 'positions', value: '10, 8, 0, 5, 3' }, { name: 'speed', label: 'speeds', value: '2, 4, 1, 1, 3' }],
            parse: parseFleet,
            build: (d) => fleetFrames(d),
            view: (b, d) => combo((x) => roadView(x), (x) => V.stackView(x, { mode: 'stack', itemW: 90, itemH: 28, cap: Math.max(2, d.pos.length) }))(b),
            legend: [['active', 'car we are checking'], ['done', 'leads a new fleet'], ['cmp', 'joins the fleet ahead']],
            random() {
              const n = 3 + Math.floor(Math.random() * 3);
              const ps = [];
              while (ps.length < n) { const p = Math.floor(Math.random() * 12); if (!ps.includes(p)) ps.push(p); }
              return { target: '12', pos: ps.join(', '), speed: V.randInts(n, 1, 4).join(', ') };
            },
            vizClass: 'tall',
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'Why do we look at cars from the front (closest to target) first?', options: ['It is the input order', 'A car can only be slowed by cars ahead of it', 'Front cars are faster', 'To use binary search'], answer: 1, why: 'Whether a car joins a fleet depends only on the fleet directly ahead, so we handle the front first.' },
          { q: 'Time and extra space?', options: ['O(n) time, O(1) space', 'O(n log n) time, O(n) space', 'O(n²) time, O(n) space', 'O(log n) time, O(1) space'], answer: 1, why: 'Sorting is O(n log n); the pass is O(n); the pairs and stack use O(n) space.' },
          { q: 'Target 10. Car X at 8 (speed 1) is ahead of car Y at 4 (speed 3). How many fleets?', options: ['2', '1', '0', '3'], answer: 1, why: 'X arrives at 2, Y alone would arrive at 2. Y is not later, so it catches X: 1 fleet.' },
        ],
      },
    ],
  });

  /* ===================== 7. Largest Rectangle in Histogram ===================== */
  const LR_CODE = `
int largestRectangleArea(vector<int>& h) {
    stack<int> st;                      // indexes, heights going up
    int best = 0, n = h.size();
    for (int i = 0; i <= n; i++) {
        int cur = (i == n) ? 0 : h[i];  // a height-0 bar at the end empties the stack
        while (!st.empty() && h[st.top()] >= cur) {
            int height = h[st.top()]; st.pop();
            int left = st.empty() ? -1 : st.top();
            int width = i - left - 1;   // this bar stretches over left+1 .. i-1
            best = max(best, height * width);
        }
        st.push(i);
    }
    return best;
}`;
  function lrFrames(hs) {
    const F = [], st = [], n = hs.length;
    let best = 0, bestR = null;
    const sub = (marks) => ({ items: st.map((j) => ({ id: 's' + j, v: `h=${hs[j]} (i${j})` })), tags: st.length ? { top: st.length - 1 } : {}, marks: marks || {} });
    const stackMarks = () => Object.fromEntries(st.map((j) => [j, 'purple']));
    F.push({ arr: hs, sub: sub(), vars: { best: 0 }, line: [2, 3], msg: 'The stack keeps bar indexes with <b>heights going up</b>. A bar is measured when a <b>shorter</b> bar shows up on its right.' });
    for (let i = 0; i <= n; i++) {
      const cur = i === n ? 0 : hs[i];
      F.push({ arr: hs, ptrs: i < n ? { i } : {}, marks: Object.assign(stackMarks(), i < n ? { [i]: 'active' } : {}), sub: sub(), vars: { i, cur, best }, line: [5, 4], msg: i < n ? `Bar ${i}, height <b>${cur}</b>.` : 'Past the end: pretend there is a bar of height <b>0</b>, so every bar left on the stack gets measured.' });
      while (st.length && hs[st[st.length - 1]] >= cur) {
        const j = st.pop();
        const height = hs[j];
        const left = st.length ? st[st.length - 1] : -1;
        const width = i - left - 1;
        const area = height * width;
        const nb = area > best;
        if (nb) { best = area; bestR = [left + 1, i - 1]; }
        F.push({ arr: hs, ptrs: i < n ? { i } : {}, range: [left + 1, i - 1], marks: Object.assign(stackMarks(), range(left + 1, i - 1, 'cmp'), { [j]: nb ? 'found' : 'swap' }, i < n ? { [i]: 'active' } : {}), sub: sub(), vars: { i, height, left, width, area, best }, line: [7, 8, 9, 10], msg: `${height} ≥ ${cur}: pop bar ${j}. It can stretch from index ${left + 1} to ${i - 1} (width ${width}). Area = ${height} × ${width} = <b>${area}</b>${nb ? ' — new best!' : '.'}` });
      }
      if (i < n) {
        st.push(i);
        F.push({ arr: hs, ptrs: { i }, marks: Object.assign(stackMarks(), { [i]: 'purple' }), sub: sub({ [st.length - 1]: 'active' }), vars: { i, best }, line: 12, msg: `Push bar ${i}. Heights on the stack still go up.` });
      }
    }
    F.push({ arr: hs, range: bestR, marks: bestR ? range(bestR[0], bestR[1], 'found') : {}, sub: sub(), vars: { best }, line: 14, result: best, msg: `Done. The largest rectangle has area <b>${best}</b>${bestR ? ` (bars ${bestR[0]} to ${bestR[1]})` : ''}.` });
    return F;
  }

  DSA.problem({
    slug: 'largest-rectangle-histogram', cat: 'stack', n: 7,
    title: 'Largest Rectangle in Histogram', diff: 'Hard', pattern: 'Monotonic stack (previous / next smaller)', chapter: 'stacks-queues',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>You get bar heights of a bar chart; every bar is 1 wide and they stand side by side. Find the <b>largest rectangle that fits inside the bars</b>.</p>
<p>Example: <code>[2, 4, 5, 1, 3]</code> → <b>8</b>: height 4 across the bars 4 and 5.</p>`,
        visual(stage) {
          const a = [2, 4, 5, 1, 3];
          DSA.scene(stage, {
            build: () => [
              { arr: a, msg: 'A rectangle is as tall as its <b>shortest</b> bar.' },
              { arr: a, range: [0, 2], marks: range(0, 2, 'cmp'), msg: 'Bars 0–2: height 2 × width 3 = 6.' },
              { arr: a, range: [1, 2], marks: range(1, 2, 'found'), msg: 'Bars 1–2: height 4 × width 2 = <b>8</b>. The best.' },
              { arr: a, range: [0, 4], marks: range(0, 4, 'cmp'), msg: 'All bars: height 1 × 5 = 5. Answer: <b>8</b>.' },
            ],
            view: (b) => V.arrayView(b, { bars: true }),
          });
        },
      },
      {
        title: 'The slow way: try every pair of edges', tag: 'Idea',
        text: `<p>For each left edge, move the right edge outwards while tracking the shortest bar seen. Area = shortest × width.</p>
<p>Every pair of edges → <b>O(n²)</b>. Too slow for 100,000 bars.</p>`,
        visual(stage) {
          const a = [2, 4, 5, 1];
          DSA.scene(stage, {
            speed: 600,
            build() {
              const F = []; let best = 0;
              for (let i = 0; i < a.length; i++) {
                let mn = Infinity;
                for (let j = i; j < a.length; j++) {
                  mn = Math.min(mn, a[j]);
                  const ar = mn * (j - i + 1); const nb = ar > best; if (nb) best = ar;
                  F.push({ arr: a, range: [i, j], marks: range(i, j, nb ? 'found' : 'cmp'), vars: { area: ar, best }, msg: `Bars ${i}–${j}: ${mn} × ${j - i + 1} = ${ar}.` });
                }
              }
              return F;
            },
            view: (b) => V.arrayView(b, { bars: true }),
          });
        },
      },
      {
        title: 'The key idea: each bar stretches until a shorter bar', tag: 'Analogy',
        text: `<p>Pick one bar and use <b>its</b> height. Its rectangle stretches left and right until it hits a <b>shorter bar</b> on each side, like a ceiling that slides until it bumps into a lower wall.</p>
<p>Keep a stack of bars with <b>rising heights</b>. When a shorter bar arrives, it is the right wall for the bars on top. The new top of the stack is the left wall. Each bar is pushed and popped once → <b>O(n)</b>.</p>`,
        visual(stage) {
          const a = [2, 4, 5, 1];
          const it = (js) => ({ items: js.map((j) => ({ id: 's' + j, v: `h=${a[j]} (i${j})` })), tags: js.length ? { top: js.length - 1 } : {} });
          DSA.scene(stage, {
            speed: 1600,
            build: () => [
              { arr: a, marks: { 0: 'purple', 1: 'purple', 2: 'purple' }, sub: it([0, 1, 2]), msg: 'Heights 2, 4, 5 keep rising: push them all.' },
              { arr: a, range: [2, 2], marks: { 0: 'purple', 1: 'purple', 2: 'swap', 3: 'active' }, sub: it([0, 1]), msg: 'Bar of height 1 arrives (shorter!). Pop 5: walls at 1 and 3 → width 1, area 5.' },
              { arr: a, range: [1, 2], marks: { 0: 'purple', 1: 'found', 2: 'cmp', 3: 'active' }, sub: it([0]), msg: 'Pop 4: left wall is bar 0, right wall bar 3 → width 2, area <b>8</b>.' },
              { arr: a, range: [0, 2], marks: { 0: 'swap', 1: 'cmp', 2: 'cmp', 3: 'active' }, sub: it([]), msg: 'Pop 2: no left wall → width 3, area 6. Best stays 8.' },
            ],
            view: combo((x) => V.arrayView(x, { bars: true }), (x) => V.stackView(x, { mode: 'stack', itemW: 100, itemH: 28, cap: 3 })),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>For each bar <code>i</code> (plus a pretend 0 at the end):</p>
<ol><li>While the top bar is at least as tall → pop it and measure: width runs from the new top + 1 to <code>i − 1</code>.</li><li>Push <code>i</code>.</li></ol>
<p>The bracket shows the rectangle being measured.</p>`,
        visual(stage) {
          V.player(stage, {
            code: LR_CODE, codeTitle: 'largest_rectangle.cpp',
            inputs: [{ name: 'h', label: 'heights', value: '3, 1, 4, 5, 2, 6, 4' }],
            parse: (v) => ({ h: V.parseNums(v.h, { min: 1, max: 10, lo: 0, hi: 20 }) }),
            build: (d) => lrFrames(d.h),
            view: (b, d) => combo((x) => V.arrayView(x, { bars: true }), (x) => V.stackView(x, { mode: 'stack', itemW: 100, itemH: 28, cap: Math.max(3, Math.min(d.h.length, 7)) }))(b),
            legend: [['active', 'current bar'], ['purple', 'on the stack'], ['cmp', 'rectangle width'], ['swap', 'measured bar'], ['found', 'new best']],
            random: () => ({ h: V.randInts(7, 1, 9).join(', ') }),
            vizClass: 'tall',
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'Heights [3, 3, 3]. Answer?', options: ['3', '6', '9', '27'], answer: 2, why: 'All bars are 3 tall, so height 3 × width 3 = 9.' },
          { q: 'When we pop bar j, what is its left wall?', options: ['Index 0 always', 'The new top of the stack (or −1 if empty)', 'j − 1 always', 'The current index i'], answer: 1, why: 'The stack keeps rising heights, so the bar under j is the nearest shorter bar on its left.' },
          { q: 'Time and extra space?', options: ['O(n²) time, O(1) space', 'O(n) time, O(n) space', 'O(n log n) time, O(n) space', 'O(n) time, O(1) space'], answer: 1, why: 'Each index is pushed and popped once; the stack can hold all n indexes.' },
        ],
      },
    ],
  });
})();
