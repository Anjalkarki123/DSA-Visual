/* Chapter 6 — Recursion: a function that calls itself, base cases, the call stack, recursion trees */
(function () {
  const h = V.h;
  const cl = (o) => JSON.parse(JSON.stringify(o));

  /* ---------- small custom views ---------- */

  // Several views stacked (or side by side) in one visual. Each part maps the frame to what its view expects.
  function combo(box, parts, dir) {
    const row = dir === 'row';
    const wrap = h('div', { style: { display: 'flex', flexDirection: row ? 'row' : 'column', flexWrap: row ? 'wrap' : 'nowrap', gap: '6px', width: '100%', alignItems: 'center', justifyContent: 'center' } });
    box.appendChild(wrap);
    const views = parts.map((p) => {
      const el = h('div', { style: Object.assign({ display: 'flex', justifyContent: 'center', alignItems: 'center', width: row ? 'auto' : '100%' }, p.style || {}) });
      wrap.appendChild(el);
      return { v: p.make(el), map: p.map };
    });
    return { update(f, i, all) { views.forEach((x) => x.v.update(x.map ? x.map(f) : f, i, all)); } };
  }

  // A column of text lines (equations, printed output...). frame: lines [html], lm {i: cls}
  function linesView(box, opts = {}) {
    const wrap = h('div', { style: { display: 'flex', flexDirection: 'column', gap: '6px', width: '100%', maxWidth: (opts.maxW || 460) + 'px', margin: '0 auto' } });
    box.appendChild(wrap);
    let els = [];
    return {
      update(f) {
        const lines = f.lines || [];
        while (els.length > lines.length) els.pop().remove();
        lines.forEach((t, i) => {
          let el = els[i];
          if (!el) {
            el = h('div', { class: 'fade-in', style: { fontFamily: 'var(--mono)', fontWeight: '700', fontSize: '15px', padding: '7px 12px', borderRadius: '10px', border: '2px solid var(--line)', background: 'var(--surface)', transition: 'background .3s, border-color .3s, opacity .3s' } });
            wrap.appendChild(el);
            els[i] = el;
          }
          el.innerHTML = t;
          const m = f.lm && f.lm[i];
          el.style.borderColor = m && m !== 'dim' ? `var(--c-${m})` : 'var(--line)';
          el.style.background = m && m !== 'dim' ? `var(--c-${m}-soft)` : 'var(--surface)';
          el.style.opacity = m === 'dim' ? '0.35' : '';
        });
      },
    };
  }

  // A strip of printed output, like a console. frame: out [text]
  function outputView(box) {
    const wrap = h('div', { style: { display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', minHeight: '40px', padding: '6px 12px', borderRadius: '10px', border: '1px dashed var(--line)', background: 'var(--surface)', fontFamily: 'var(--mono)', fontWeight: '700' } });
    const label = h('span', { class: 'small muted', style: { fontWeight: '500' } }, 'output:');
    wrap.appendChild(label);
    box.appendChild(wrap);
    let els = [];
    return {
      update(f) {
        const out = f.out || [];
        while (els.length > out.length) els.pop().remove();
        out.forEach((t, i) => {
          if (!els[i]) { els[i] = h('span', { class: 'fade-in', style: { padding: '3px 9px', borderRadius: '7px', background: 'var(--c-done-soft)', border: '2px solid var(--c-done)' } }); wrap.appendChild(els[i]); }
          els[i].textContent = t;
        });
      },
    };
  }

  // A red "crash" banner that pops in when frame.boom is set
  function bannerView(box) {
    const el = h('div', { style: { padding: '8px 16px', borderRadius: '10px', fontWeight: '700', border: '2px solid var(--c-no)', background: 'var(--c-no-soft)', color: 'var(--c-no)', transition: 'opacity .35s, transform .35s', opacity: '0', transform: 'scale(.7)' } }, '💥 Stack overflow! The program crashes.');
    box.appendChild(el);
    return { update(f) { el.style.opacity = f.boom ? '1' : '0'; el.style.transform = f.boom ? 'scale(1)' : 'scale(.7)'; } };
  }

  // Nesting dolls. frame: n (how many dolls), open (how many opened so far), active, solid
  function dollsView(box) {
    const wrap = h('div', { style: { display: 'flex', alignItems: 'flex-end', justifyContent: 'center', gap: '14px', minHeight: '150px', width: '100%' } });
    box.appendChild(wrap);
    let els = [];
    return {
      update(f) {
        const n = f.n || 5;
        if (els.length !== n) {
          wrap.innerHTML = '';
          els = Array.from({ length: n }, (_, i) => {
            const size = 96 - i * 15;
            const d = h('div', { style: { display: 'flex', flexDirection: 'column', alignItems: 'center', transition: 'opacity .4s, transform .45s' } },
              h('div', { style: { fontSize: size + 'px', lineHeight: '1', transition: 'filter .3s' } }, '🪆'),
              h('div', { class: 'small', style: { fontFamily: 'var(--mono)', fontWeight: '700', marginTop: '4px', padding: '1px 8px', borderRadius: '6px', border: '2px solid transparent' } }, ''));
            wrap.appendChild(d);
            return d;
          });
        }
        els.forEach((d, i) => {
          const shown = i <= (f.open || 0);
          d.style.opacity = shown ? '1' : '0';
          d.style.transform = shown ? 'none' : 'translateX(-40px) scale(.6)';
          const tag = d.lastChild;
          const isActive = f.active === i;
          tag.textContent = f.tags && f.tags[i] != null ? f.tags[i] : '';
          const m = isActive ? (f.solid && i === n - 1 ? 'done' : 'active') : (f.marks && f.marks[i]) || '';
          tag.style.borderColor = m ? `var(--c-${m})` : 'transparent';
          tag.style.background = m ? `var(--c-${m}-soft)` : 'transparent';
          d.firstChild.style.filter = isActive ? 'drop-shadow(0 0 8px var(--c-active))' : 'none';
        });
      },
    };
  }

  // Loop vs recursion side by side. frame: i (loop counter or null), items (recursion stack labels), out
  function loopVsRecView(box) {
    const col = (title) => h('div', { style: { flex: '1 1 220px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px', padding: '10px', borderRadius: '12px', border: '1px solid var(--line)', background: 'var(--surface)' } }, h('div', { class: 'small muted', style: { fontWeight: '700' } }, title));
    const wrap = h('div', { style: { display: 'flex', gap: '12px', width: '100%', maxWidth: '620px', flexWrap: 'wrap' } });
    const L = col('Loop: one box, reused'), R = col('Recursion: one box per call');
    const loopBox = h('div', { style: { fontFamily: 'var(--mono)', fontWeight: '700', fontSize: '18px', padding: '10px 18px', borderRadius: '10px', border: '2px solid var(--c-active)', background: 'var(--c-active-soft)', transition: 'opacity .3s' } });
    const loopMem = h('div', { class: 'small muted' });
    L.append(loopBox, loopMem);
    const stackCol = h('div', { style: { display: 'flex', flexDirection: 'column-reverse', gap: '4px', minHeight: '150px', justifyContent: 'flex-start' } });
    const recMem = h('div', { class: 'small muted' });
    R.append(stackCol, recMem);
    wrap.append(L, R);
    box.appendChild(wrap);
    let els = [];
    return {
      update(f) {
        loopBox.textContent = f.i == null ? 'done' : 'i = ' + f.i;
        loopBox.style.opacity = f.i == null ? '.4' : '1';
        loopMem.textContent = 'memory used: 1 box';
        const items = f.items || [];
        while (els.length > items.length) els.pop().remove();
        items.forEach((t, k) => {
          if (!els[k]) { els[k] = h('div', { class: 'fade-in', style: { fontFamily: 'var(--mono)', fontWeight: '700', fontSize: '14px', padding: '5px 14px', borderRadius: '8px', border: '2px solid var(--line)', background: 'var(--surface-2)', textAlign: 'center', minWidth: '130px' } }); stackCol.appendChild(els[k]); }
          els[k].textContent = t;
          const top = k === items.length - 1;
          els[k].style.borderColor = top ? 'var(--c-active)' : 'var(--line)';
          els[k].style.background = top ? 'var(--c-active-soft)' : 'var(--surface-2)';
        });
        recMem.textContent = 'memory used: ' + items.length + ' box' + (items.length === 1 ? '' : 'es');
      },
    };
  }

  /* ---------- countdown (concept scene) ---------- */
  const COUNT_CODE = `
void countdown(int n) {
    if (n == 0) {                // base case: time to stop
        cout << "Liftoff!";
        return;
    }
    cout << n << " ";
    countdown(n - 1);            // calls ITSELF with a smaller n
}`;
  function countdownFrames(n) {
    const F = [], st = [], out = [];
    const snap = (extra) => {
      const marks = {};
      st.forEach((_, i) => (marks[i] = i === st.length - 1 ? 'active' : 'cmp'));
      return Object.assign({ items: cl(st), marks, tags: { top: st.length - 1 }, out: out.slice() }, extra);
    };
    for (let k = n; k >= 0; k--) {
      st.push({ id: 'c' + k, v: `countdown(${k})` });
      F.push(snap({ line: 1, msg: k === n ? `We call <b>countdown(${k})</b>. A box for this call goes on the stack.` : `countdown calls <b>itself</b> with <b>${k}</b>. A new box goes on top.` }));
      if (k === 0) {
        F.push(snap({ line: 2, msg: `n is <b>0</b>. This is the <b>base case</b>: no more calls.` }));
        out.push('Liftoff!');
        F.push(snap({ line: 3, msg: `Print <b>Liftoff!</b>` }));
        break;
      }
      out.push(String(k));
      F.push(snap({ line: 6, msg: `n is ${k}, not 0. Print <b>${k}</b>.` }));
      F.push(snap({ line: 7, msg: `Now call countdown(${k - 1}). This call <b>waits</b> until that one finishes.` }));
    }
    while (st.length) {
      const top = st[st.length - 1];
      F.push(snap({ line: st.length === n + 1 ? 4 : 8, msg: `${top.v} is finished. Its box comes off the stack.` }));
      st.pop();
    }
    F.push(snap({ msg: 'Stack is empty. Every call ran, from the biggest n down to the base case.', wait: 1.5 }));
    return F;
  }

  /* ---------- factorial with the call stack ---------- */
  const FACT_CODE = `
int fact(int n) {
    if (n <= 1) {
        return 1;             // base case: stop here
    }
    return n * fact(n - 1);   // smaller problem: fact(n-1)
}

int main() {
    cout << fact(4);
}`;
  function factFrames(n) {
    const F = [], st = [{ id: 'main', v: 'main()' }];
    const snap = (extra, topMark) => {
      const marks = {};
      for (let i = 1; i < st.length; i++) marks[i] = i === st.length - 1 ? topMark || 'active' : 'cmp';
      return Object.assign({ items: cl(st), marks, tags: { top: st.length - 1 } }, extra);
    };
    F.push(snap({ line: 9, msg: `main() asks for <b>fact(${n})</b>, that is ${n}!${n > 1 ? ` = ${n} × … × 1` : ''}.`, vars: { depth: 0 } }));
    const rec = (k, depth) => {
      st.push({ id: 'f' + k, v: `fact(${k})` });
      F.push(snap({ line: 1, msg: `Call <b>fact(${k})</b>. A new box goes on top of the call stack.`, vars: { n: k, depth } }));
      if (k <= 1) {
        F.push(snap({ line: 2, msg: `Is ${k} ≤ 1? <b>Yes!</b> This is the base case.`, vars: { n: k, depth } }));
        st[st.length - 1].v = `fact(${k}) → 1`;
        F.push(snap({ line: 3, msg: `Return <b>1</b> right away. No more calls are needed.`, vars: { n: k, depth, returns: 1 } }, 'done'));
        st.pop();
        return 1;
      }
      F.push(snap({ line: 2, msg: `Is ${k} ≤ 1? No. We need a <b>smaller problem</b> first.`, vars: { n: k, depth } }));
      F.push(snap({ line: 5, msg: `fact(${k}) needs <b>fact(${k - 1})</b>, so it pauses and waits.`, vars: { n: k, depth } }));
      const r = rec(k - 1, depth + 1);
      st[st.length - 1].v = `fact(${k}) = ${k} × ${r}`;
      F.push(snap({ line: 5, msg: `fact(${k - 1}) came back with <b>${r}</b>. Now fact(${k}) can finish: ${k} × ${r}.`, vars: { n: k, depth } }));
      st[st.length - 1].v = `fact(${k}) → ${k * r}`;
      F.push(snap({ line: 5, msg: `Return <b>${k * r}</b> to whoever called fact(${k}).`, vars: { n: k, depth, returns: k * r } }, 'done'));
      st.pop();
      return k * r;
    };
    const res = rec(n, 1);
    F.push(snap({ line: 9, msg: `Back in main(): fact(${n}) = <b>${res}</b>. 🎉 The stack grew to ${Math.max(n, 1)} call${n > 1 ? 's' : ''}, then shrank back.`, vars: { result: res }, wait: 1.5 }));
    return F;
  }

  /* ---------- no base case: stack overflow ---------- */
  const BAD_CODE = `
int fact(int n) {
    // oops: no base case!
    return n * fact(n - 1);
}`;
  function overflowFrames() {
    const F = [], st = [];
    const cap = 7;
    for (let k = 3; st.length < cap; k--) {
      st.push({ id: 'b' + k, v: `fact(${k})` });
      const marks = {};
      st.forEach((it, i) => (marks[i] = i === st.length - 1 ? 'active' : 'swap'));
      const msg = k === 3 ? 'Call <b>fact(3)</b>.' : k === 0 ? 'fact(0)… we should stop here, but nothing tells the code to.' : k < 0 ? `fact(${k})? Negative numbers, and it <b>keeps going</b>.` : `It calls fact(${k}). Fine so far…`;
      F.push({ items: cl(st), marks, tags: { top: st.length - 1 }, line: 3, msg, vars: { calls: st.length } });
    }
    const all = {};
    st.forEach((_, i) => (all[i] = 'swap'));
    F.push({ items: cl(st), marks: all, tags: { top: st.length - 1 }, line: 3, msg: 'The stack has a fixed amount of memory, and it is now <b>full</b>…', vars: { calls: '1000s' } });
    F.push({ items: cl(st), marks: all, boom: true, line: 3, msg: '<b>Stack overflow.</b> Every recursion needs a base case it is sure to reach.', vars: { calls: 'too many' }, wait: 2.5 });
    return F;
  }

  /* ---------- sum of an array ---------- */
  const SUM_CODE = `
int sum(vector<int>& a, int i) {
    if (i == a.size()) {
        return 0;                  // base case: nothing left
    }
    return a[i] + sum(a, i + 1);   // this box + sum of the rest
}
// start with: sum(a, 0)`;
  function sumFrames(a) {
    const F = [], n = a.length, st = [];
    const labels = {};
    const snap = (extra, arrMarks, topMark) => {
      const sm = {};
      st.forEach((_, i) => (sm[i] = i === st.length - 1 ? topMark || 'active' : 'cmp'));
      return Object.assign({ arr: a, marks: arrMarks || {}, labels: Object.assign({}, labels), items: cl(st), smarks: sm, tags: { top: st.length - 1 } }, extra);
    };
    const waitMarks = (upto, cur, curCls) => { const m = {}; for (let k = 0; k < upto; k++) m[k] = 'cmp'; if (cur != null && cur < n) m[cur] = curCls; return m; };
    const rec = (i) => {
      st.push({ id: 's' + i, v: `sum(a, ${i})` });
      if (i === n) {
        F.push(snap({ line: 1, msg: `Call <b>sum(a, ${i})</b>. i = ${i} is past the last box.`, vars: { i } }, waitMarks(n)));
        F.push(snap({ line: 2, msg: `i == size (${n}). <b>Base case</b>: there is nothing left to add.`, vars: { i } }, waitMarks(n)));
        st[st.length - 1].v = `sum(a, ${i}) → 0`;
        F.push(snap({ line: 3, msg: `Return <b>0</b>. The sum of "no boxes" is 0.`, vars: { i, returns: 0 } }, waitMarks(n), 'done'));
        st.pop();
        return 0;
      }
      F.push(snap({ line: 1, ptrs: { i }, msg: `Call <b>sum(a, ${i})</b>: "add up everything from box ${i} to the end".`, vars: { i } }, waitMarks(i, i, 'active')));
      F.push(snap({ line: 5, ptrs: { i }, msg: `Keep a[${i}] = <b>${a[i]}</b> in mind, and ask a smaller call for the rest.`, vars: { i } }, waitMarks(i, i, 'active')));
      const r = rec(i + 1);
      const tot = a[i] + r;
      labels[i] = ['=' + tot, 'yes'];
      const dm = waitMarks(i); for (let k = i; k < n; k++) dm[k] = 'done';
      st[st.length - 1].v = `sum(a, ${i}) → ${tot}`;
      F.push(snap({ line: 5, ptrs: { i }, msg: `The rest added up to <b>${r}</b>. So ${a[i]} + ${r} = <b>${tot}</b>.`, vars: { i, returns: tot } }, dm, 'done'));
      st.pop();
      return tot;
    };
    const total = rec(0);
    const all = {}; for (let k = 0; k < n; k++) all[k] = 'done';
    F.push(snap({ line: 7, msg: `sum(a, 0) = <b>${total}</b>. Each call handled <b>one box</b> and trusted a smaller call with the rest. 🎉`, vars: { total }, wait: 1.5 }, all));
    return F;
  }

  /* ---------- Fibonacci recursion tree ---------- */
  const FIB_CODE = `
int fib(int n) {
    if (n < 2) {
        return n;                     // fib(0) = 0, fib(1) = 1
    }
    return fib(n - 1) + fib(n - 2);   // TWO smaller problems
}`;
  const fibVal = (k) => { let a = 0, b = 1; for (let i = 0; i < k; i++) [a, b] = [b, a + b]; return a; };
  function fibTreeFrames(n) {
    const F = [];
    let tree = null, calls = 0;
    const state = {}, path = [], rep = {}, done = {}, badges = {}, count = {};
    const snap = (extra) => {
      const marks = {};
      for (const id in state) marks[id] = state[id];
      path.forEach((id, i) => (marks[id] = rep[id] ? 'swap' : i === path.length - 1 ? 'active' : 'cmp'));
      return Object.assign({ tree: cl(tree), marks, badges: Object.assign({}, badges), vars: { calls } }, extra);
    };
    const rec = (k, id, parent, side) => {
      const node = { id, v: k, l: null, r: null };
      if (!parent) tree = node; else parent[side] = node;
      calls++;
      count[k] = (count[k] || 0) + 1;
      rep[id] = !!done[k];
      path.push(id);
      F.push(snap({ line: 1, msg: rep[id] ? `fib(${k}) <b>again</b>! We already worked this out, but plain recursion forgets and redoes it.` : `Call <b>fib(${k})</b>.`, vars: { n: k, calls } }));
      let v;
      if (k < 2) {
        v = k;
        badges[id] = '=' + v;
        F.push(snap({ line: [3, 2], msg: `${k} &lt; 2: base case. Return <b>${v}</b>.`, vars: { n: k, calls } }));
      } else {
        const a = rec(k - 1, id + 'L', node, 'l');
        const b = rec(k - 2, id + 'R', node, 'r');
        v = a + b;
        badges[id] = '=' + v;
        F.push(snap({ line: 5, msg: `fib(${k}) = fib(${k - 1}) + fib(${k - 2}) = ${a} + ${b} = <b>${v}</b>.`, vars: { n: k, calls } }));
      }
      path.pop();
      state[id] = rep[id] ? 'swap' : 'done';
      done[k] = true;
      return v;
    };
    const res = rec(n, 'r', null, null);
    let worst = null;
    for (let k = 2; k <= n; k++) if (count[k] > 1 && (worst == null || count[k] > count[worst])) worst = k;
    const tail = worst != null ? ` fib(${worst}) alone was worked out <b>${count[worst]} times</b>.` : '';
    F.push(Object.assign(snap({}), { line: 5, msg: `fib(${n}) = <b>${res}</b>, using <b>${calls} calls</b>. Pink circles are repeated work.${tail}`, vars: { 'fib(n)': res, calls }, wait: 2.5 }));
    return F;
  }

  // a complete fib tree (no animation state), ids: r, rL, rR, ...
  function fullFib(k, id) {
    return { id, v: k, l: k < 2 ? null : fullFib(k - 1, id + 'L'), r: k < 2 ? null : fullFib(k - 2, id + 'R') };
  }
  function eachNode(t, fn) { if (!t) return; fn(t); eachNode(t.l, fn); eachNode(t.r, fn); }
  function repeatFrames(n) {
    const tree = fullFib(n, 'r');
    const all = [];
    eachNode(tree, (nd) => all.push(nd));
    const badges = {};
    all.forEach((nd) => (badges[nd.id] = '=' + fibVal(nd.v)));
    const F = [{ tree, badges, msg: `The full call tree for <b>fib(${n})</b>: <b>${all.length} calls</b>.` }];
    const groups = [[n - 2, 'purple'], [n - 3, 'swap'], [n - 4, 'active']];
    groups.forEach(([k, cls]) => {
      if (k < 1) return;
      const ids = all.filter((nd) => nd.v === k).map((nd) => nd.id);
      const marks = {}; ids.forEach((id) => (marks[id] = cls));
      F.push({ tree, badges, marks, msg: `<b>fib(${k})</b> is computed <b>${ids.length} times</b>. Same question, same answer, every time.` });
    });
    // with memory: keep the left spine and the direct right child of each spine node
    const keep = {};
    let cur = tree;
    while (cur) { keep[cur.id] = 'done'; if (cur.r) keep[cur.r.id] = 'purple'; cur = cur.l; }
    const marks = {}, emarks = {};
    all.forEach((nd) => { marks[nd.id] = keep[nd.id] || 'dim'; if (!keep[nd.id]) emarks[nd.id] = 'dim'; });
    const kept = Object.keys(keep).length;
    F.push({ tree, badges, marks, emarks, msg: `If we <b>wrote each answer down</b>, purple calls could just look it up. Only <b>${kept}</b> calls remain instead of ${all.length}. That idea is <b>dynamic programming</b> (Chapter 12).`, wait: 3 });
    return F;
  }

  /* ---------- recursion vs loop ---------- */
  function loopVsRecFrames(n) {
    const F = [], items = [];
    F.push({ i: n, items: [], msg: `Both versions will count down from <b>${n}</b>.` });
    for (let k = n; k >= 1; k--) {
      items.push(`countdown(${k})`);
      F.push({ i: k, items: items.slice(), msg: `Print <b>${k}</b>. The loop just changes i. The recursion adds a <b>new box</b>.` });
    }
    items.push('countdown(0)');
    F.push({ i: 0, items: items.slice(), msg: 'Reached 0. Same output on both sides, but recursion is holding <b>' + items.length + ' boxes</b> of memory.' });
    while (items.length) { items.pop(); F.push({ i: null, items: items.slice(), msg: 'The recursive calls finish one by one and their boxes are freed.' }); }
    F.push({ i: null, items: [], msg: 'Loop: <b>O(1)</b> extra memory. Recursion: <b>O(n)</b> stack memory (one box per call).', wait: 2 });
    return F;
  }

  DSA.lib.recursion = { countdownFrames, factFrames, overflowFrames, sumFrames, fibTreeFrames, repeatFrames, loopVsRecFrames, fullFib };

  const stackPart = (opts, map) => ({ make: (el) => V.stackView(el, Object.assign({ itemW: 170 }, opts)), map: map || ((f) => ({ items: f.items, marks: f.smarks || f.marks, tags: f.tags })) });

  DSA.chapter({
    id: 'recursion',
    num: 6,
    icon: '🪆',
    title: 'Recursion',
    blurb: 'A function that solves a big problem by calling itself on a smaller one. Learn base cases, watch the call stack grow and shrink, and spot the repeated work that leads to dynamic programming.',
    learn: [
      'What recursion is: a function calling itself',
      'The two parts: base case and recursive step',
      'How the call stack keeps track of calls',
      'Why a missing base case crashes the program',
      'Recursion trees and repeated work',
      'Recursion vs loops',
    ],
    steps: [
      {
        title: 'Dolls inside dolls',
        tag: 'Analogy', learn: 0,
        text: `<p>Picture a set of <b>nesting dolls</b>. You open the big doll and find a <b>smaller doll</b> inside. You open that one: another, smaller doll.</p>
<p>You keep doing <b>the same action</b> on a smaller and smaller doll, until you reach the tiny solid one that <b>cannot be opened</b>. Then you stop.</p>
<p>That is <span class="key">recursion</span>: solve a problem by doing the same thing to a <b>smaller version</b> of it, until it is small enough to answer directly.</p>
<div class="tip">Two mirrors facing each other show a picture inside a picture forever. Recursion is like that, <b>except</b> it must have a smallest doll where it stops.</div>`,
        visual(stage) {
          const n = 5;
          DSA.scene(stage, {
            speed: 1500,
            build() {
              const F = [{ n, open: 0, active: 0, tags: { 0: 'doll 5' }, msg: 'One big doll. How many dolls are there in total?' }];
              const tags = { 0: 'doll 5' };
              for (let i = 1; i < n; i++) {
                const marks = {}; for (let k = 0; k < i; k++) marks[k] = 'cmp';
                tags[i] = 'doll ' + (n - i);
                F.push({ n, open: i, active: i, marks, tags: Object.assign({}, tags), msg: i === n - 1 ? 'The tiniest doll. It is <b>solid</b>…' : `Open it: a <b>smaller doll</b> inside. Same action again.` });
              }
              const marks = {}; for (let k = 0; k < n - 1; k++) marks[k] = 'cmp';
              F.push({ n, open: n - 1, active: n - 1, solid: true, marks, tags: Object.assign({}, tags, { [n - 1]: 'stop: 1' }), msg: 'It cannot be opened, so we <b>stop</b>. This is the <b>base case</b>. It counts as 1 doll.' });
              const back = Object.assign({}, tags, { [n - 1]: '= 1' });
              for (let i = n - 2; i >= 0; i--) {
                back[i] = '= ' + (n - i);
                const m = {}; for (let k = 0; k < i; k++) m[k] = 'cmp'; for (let k = i; k < n; k++) m[k] = 'done';
                F.push({ n, open: n - 1, marks: m, tags: Object.assign({}, back), msg: `On the way back out: this doll = 1 + the dolls inside it = <b>${n - i}</b>.` });
              }
              F[F.length - 1].msg = 'Answer: <b>5 dolls</b>. Go in until you hit the smallest case, then build the answer on the way out.';
              F[F.length - 1].wait = 2;
              return F;
            },
            view: (b) => dollsView(b),
          });
        },
      },
      {
        title: 'A function that calls itself',
        tag: 'Idea', learn: 0,
        text: `<p>In code, recursion means a function that <b>calls itself</b>, each time with a <b>smaller</b> input.</p>
<p><code>countdown(3)</code> prints 3, then calls <code>countdown(2)</code>, which prints 2 and calls <code>countdown(1)</code>… until <code>n</code> is 0.</p>
<p>Each call gets its own box on the <span class="key">call stack</span> (like a stack of plates). The newest call sits on top. When it finishes, its box is taken off.</p>
<div class="tip blue">The call underneath is <b>paused</b>, waiting for the call above it to finish.</div>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1300,
            code: COUNT_CODE, codeTitle: 'countdown.cpp',
            build: () => countdownFrames(3),
            view: (b) => combo(b, [stackPart({ cap: 5, itemH: 34 }), { make: (el) => outputView(el) }]),
          });
        },
      },
      {
        title: 'The two parts: base case and smaller problem',
        tag: 'Idea', learn: 1,
        text: `<p>Every recursive function needs <b>two parts</b>:</p>
<ol><li><span class="key">Base case</span>: a case so small you know the answer right away. It stops the calls.</li>
<li><span class="key">Recursive step</span>: turn the problem into a <b>smaller problem</b> of the same kind, call yourself on it, then use its answer.</li></ol>
<p>Example: <b>factorial</b>. <code>4! = 4 × 3 × 2 × 1</code>. Notice <code>4! = 4 × 3!</code>. So <code>fact(n) = n × fact(n-1)</code>, and <code>fact(1) = 1</code> is the base case.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1600,
            code: FACT_CODE, codeTitle: 'factorial.cpp',
            build() {
              const L = ['fact(4) = 4 × fact(3)', 'fact(3) = 3 × fact(2)', 'fact(2) = 2 × fact(1)', 'fact(1) = 1 &nbsp;← base case'];
              const F = [];
              for (let i = 0; i < 3; i++) {
                const lm = {}; for (let k = 0; k <= i; k++) lm[k] = k === i ? 'active' : 'cmp';
                F.push({ lines: L.slice(0, i + 1), lm, line: 5, msg: i === 0 ? '<b>Recursive step</b>: fact(4) is just 4 times a smaller factorial.' : `Same trick on a smaller number: fact(${4 - i}) needs fact(${3 - i}).` });
              }
              F.push({ lines: L.slice(), lm: { 0: 'cmp', 1: 'cmp', 2: 'cmp', 3: 'done' }, line: [3, 2], msg: 'fact(1) we know directly: <b>1</b>. This is the <b>base case</b>. No more calls.' });
              const done = ['fact(4) = 4 × 6 = <b>24</b>', 'fact(3) = 3 × 2 = <b>6</b>', 'fact(2) = 2 × 1 = <b>2</b>', 'fact(1) = <b>1</b>'];
              const cur = L.slice();
              for (let i = 2; i >= 0; i--) {
                cur[i] = done[i];
                const lm = {}; for (let k = 0; k < 4; k++) lm[k] = k >= i ? 'done' : 'cmp';
                F.push({ lines: cur.slice(), lm, line: 5, msg: `Plug the answer back in: <b>${done[i].replace(/<\/?b>/g, '')}</b>.` });
              }
              F[F.length - 1].msg = 'Down to the base case, then <b>back up</b> with answers. fact(4) = <b>24</b>.';
              F[F.length - 1].wait = 2;
              return F;
            },
            view: (b) => linesView(b),
          });
        },
      },
      {
        title: 'Factorial on the call stack',
        tag: 'Try it', learn: 2,
        text: `<p>Watch the <b>call stack</b> while <code>fact(n)</code> runs:</p>
<ul><li>Going <b>down</b>: each call pushes a new box and waits (blue).</li>
<li>At the <b>base case</b> (green): the first real answer appears.</li>
<li>Going <b>up</b>: each box gets its answer, multiplies, returns, and is popped.</li></ul>
<p>Try different values of n. The stack is as tall as the number of calls waiting at once.</p>`,
        visual(stage) {
          V.player(stage, {
            code: FACT_CODE, codeTitle: 'factorial.cpp',
            inputs: [{ name: 'n', label: 'n', value: '4', small: true, numeric: true }],
            hint: 'Pick n from 0 to 6 so the stack fits on screen.',
            parse: (v) => ({ n: V.parseInt1(v.n, 'n', 0, 6) }),
            build: (d) => factFrames(d.n),
            view: (b) => V.stackView(b, { itemW: 170, itemH: 36, cap: 7 }),
            vizClass: 'tall',
            legend: [['active', 'running now'], ['cmp', 'paused, waiting for an answer'], ['done', 'has its answer, returning']],
            random: () => ({ n: String(2 + Math.floor(Math.random() * 5)) }),
          });
        },
      },
      {
        title: 'Forget the base case and it crashes',
        tag: 'Idea', learn: 3,
        text: `<p>What if we leave out the base case? Then nothing ever says <b>stop</b>.</p>
<p><code>fact(3)</code> calls <code>fact(2)</code>, then <code>fact(1)</code>, <code>fact(0)</code>, <code>fact(-1)</code>… forever. Every call adds a box to the stack.</p>
<p>The stack has a <b>limited size</b>. When it fills up, the program crashes with a <span class="key">stack overflow</span>.</p>
<div class="tip">Check two things every time: (1) there <b>is</b> a base case, and (2) every call moves <b>closer</b> to it.</div>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1000,
            code: BAD_CODE, codeTitle: 'broken.cpp',
            build: () => overflowFrames(),
            view: (b) => combo(b, [{ make: (el) => bannerView(el) }, stackPart({ cap: 7, itemH: 32 })]),
            vizClass: 'tall',
          });
        },
      },
      {
        title: 'Sum of an array, recursively',
        tag: 'Try it', learn: 1,
        text: `<p>Another way to add up a list: <b>"the sum from box i to the end = a[i] + the sum from box i+1 to the end."</b></p>
<ul><li><b>Smaller problem:</b> the same list, starting one box later.</li>
<li><b>Base case:</b> when i reaches the end, there is nothing left, so the sum is <b>0</b>.</li></ul>
<p>Watch the array (top) and the call stack (bottom) together. The green labels show each partial sum on the way back.</p>`,
        visual(stage) {
          V.player(stage, {
            code: SUM_CODE, codeTitle: 'sum.cpp',
            inputs: [{ name: 'arr', label: 'List', value: '4, 2, 7, 1' }],
            hint: 'Up to 6 numbers so the stack fits.',
            parse: (v) => ({ a: V.parseNums(v.arr, { max: 6, lo: -99, hi: 99 }) }),
            build: (d) => sumFrames(d.a),
            view: (b) => combo(b, [
              { make: (el) => V.arrayView(el), map: (f) => ({ arr: f.arr, marks: f.marks, labels: f.labels, ptrs: f.ptrs }) },
              stackPart({ cap: 7, itemH: 28, itemW: 170 }),
            ]),
            vizClass: 'tall',
            legend: [['active', 'current box / call'], ['cmp', 'waiting'], ['done', 'summed']],
            random: () => ({ arr: V.randInts(3 + Math.floor(Math.random() * 3), 1, 20).join(', ') }),
          });
        },
      },
      {
        title: 'Trust the smaller problem',
        tag: 'Idea', learn: 1,
        text: `<p>The hardest part of recursion is <b>not</b> trying to trace every call in your head. Instead, <b>trust</b> that the smaller call returns the right answer.</p>
<p>To write <code>sumTo(5) = 1 + 2 + 3 + 4 + 5</code>, ask yourself:</p>
<ol><li>If someone hands me <code>sumTo(4)</code>, what do I do? <b>Add 5.</b></li>
<li>What is the smallest case? <code>sumTo(1) = 1</code>.</li></ol>
<p>That is the whole function: <code>return n + sumTo(n - 1);</code> plus the base case.</p>
<div class="tip good">Interview habit: say the base case and the "smaller problem" out loud <b>before</b> you write code.</div>`,
        visual(stage) {
          const arr = [1, 2, 3, 4, 5];
          DSA.scene(stage, {
            speed: 1800,
            build() {
              const F = [{ arr, msg: 'Goal: <b>sumTo(5)</b> = 1 + 2 + 3 + 4 + 5.' }];
              const sums = [1, 3, 6, 10, 15];
              for (let n = 5; n >= 2; n--) {
                const marks = {}; for (let k = 0; k < n - 1; k++) marks[k] = 'purple'; marks[n - 1] = 'active';
                for (let k = n; k < 5; k++) marks[k] = 'dim';
                F.push({ arr, marks, range: [0, n - 2], msg: `sumTo(${n}): trust that a smaller call gives <b>sumTo(${n - 1})</b> (purple). Your only job: add <b>${n}</b>.` });
              }
              F.push({ arr, marks: { 0: 'done', 1: 'dim', 2: 'dim', 3: 'dim', 4: 'dim' }, msg: 'sumTo(1) = <b>1</b>. Base case, no trust needed.' });
              for (let n = 2; n <= 5; n++) {
                const marks = {}; for (let k = 0; k < n; k++) marks[k] = 'done'; for (let k = n; k < 5; k++) marks[k] = 'dim';
                F.push({ arr, marks, labels: { [n - 1]: ['=' + sums[n - 1], 'yes'] }, msg: `sumTo(${n}) = sumTo(${n - 1}) + ${n} = ${sums[n - 2]} + ${n} = <b>${sums[n - 1]}</b>.` });
              }
              F[F.length - 1].msg = 'sumTo(5) = <b>15</b>. Each call did one tiny job and trusted the rest.';
              F[F.length - 1].wait = 2;
              return F;
            },
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'Fibonacci: a tree of calls',
        tag: 'Try it', learn: 4,
        text: `<p>Fibonacci numbers: each is the sum of the two before it. <code>0, 1, 1, 2, 3, 5, 8, 13…</code></p>
<p><code>fib(n) = fib(n-1) + fib(n-2)</code>, with base cases <code>fib(0) = 0</code> and <code>fib(1) = 1</code>.</p>
<p>This time each call makes <b>two</b> calls, so the calls form a <span class="key">recursion tree</span>. Each circle is one call <code>fib(k)</code>; the number under it is what it returned.</p>
<div class="tip">Watch for <b>pink</b> circles: calls whose answer we already found earlier. Plain recursion does that work all over again.</div>`,
        visual(stage) {
          V.player(stage, {
            code: FIB_CODE, codeTitle: 'fib.cpp',
            inputs: [{ name: 'n', label: 'n', value: '5', small: true, numeric: true }],
            hint: 'Pick n from 1 to 6. The tree doubles in size quickly!',
            speed: 750,
            parse: (v) => ({ n: V.parseInt1(v.n, 'n', 1, 6) }),
            build: (d) => fibTreeFrames(d.n),
            view: (b, d) => V.treeView(b, { width: 880, r: 17, maxWidth: 720, minDepth: Math.max(2, d.n - 1) }),
            vizClass: 'tall',
            legend: [['active', 'running now'], ['cmp', 'waiting for its children'], ['done', 'finished'], ['swap', 'repeated work']],
          });
        },
      },
      {
        title: 'Spot the repeated work',
        tag: 'Idea', learn: 4,
        text: `<p>Look closely at the tree for <code>fib(6)</code>. The <b>same calls</b> appear again and again: <code>fib(4)</code> twice, <code>fib(3)</code> three times, <code>fib(2)</code> five times…</p>
<p>Each level roughly <b>doubles</b> the work, so plain recursive Fibonacci takes about <b>O(2ⁿ)</b> time. For n = 40 that is hundreds of millions of calls.</p>
<p>The fix is simple: <b>write each answer down</b> the first time, and look it up after that. That is the core of <span class="key">dynamic programming</span>.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 2200,
            build: () => repeatFrames(6),
            view: (b) => V.treeView(b, { width: 880, r: 17, maxWidth: 720, minDepth: 5 }),
            vizClass: 'tall',
          });
        },
      },
      {
        title: 'Recursion vs loops',
        tag: 'Idea', learn: 5,
        text: `<p>Anything you can do with recursion you can also do with a loop (and the other way around). So which one?</p>
<ul><li><b>Loops</b> reuse one set of variables: <b>O(1)</b> extra memory, no risk of stack overflow.</li>
<li><b>Recursion</b> uses one stack box per waiting call: <b>O(depth)</b> memory. But it is much clearer for things that are naturally "smaller copies of themselves": trees, splitting a list in half, trying all choices.</li></ul>
<div class="tip good">Rule of thumb: simple counting or walking a list → loop. Trees, divide-and-conquer, "try every option" → recursion.</div>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1200,
            build: () => loopVsRecFrames(4),
            view: (b) => loopVsRecView(b),
          });
        },
      },
      {
        title: 'Check yourself',
        tag: 'Quiz', learn: 5,
        text: `<p>Five quick questions. Pick an answer to see if you are right and why.</p><p>You can always go back to any step.</p>`,
        quiz: [
          { q: 'What does the base case do?', options: ['Makes the function run faster', 'Stops the recursion with an answer it knows directly', 'Calls the function with a bigger input', 'Prints the result'], answer: 1, why: 'The base case is the smallest problem, answered without another call. Without it the calls never stop.' },
          { q: 'fact(n) = n × fact(n-1), with fact(1) = 1. How many boxes are on the call stack at the deepest point of fact(5)?', options: ['1', '2', '5', '120'], answer: 2, why: 'fact(5), fact(4), fact(3), fact(2) and fact(1) are all waiting at the same time, so the stack holds 5 calls.' },
          { q: 'A recursive function never reaches its base case. What happens?', options: ['It returns 0', 'It loops quietly forever with no harm', 'The call stack fills up and the program crashes (stack overflow)', 'The compiler fixes it'], answer: 2, why: 'Every call adds a box to the stack. The stack has limited memory, so endless calls cause a stack overflow.' },
          { q: 'Why is plain recursive fib(n) so slow?', options: ['Addition is slow', 'It solves the same smaller problems again and again', 'It uses a loop inside', 'Base cases are expensive'], answer: 1, why: 'fib(n-2) is computed by both fib(n) and fib(n-1), and so on down. The repeated work grows like 2ⁿ.' },
          { q: 'Compared with a loop, a simple recursive countdown from n uses…', options: ['Less memory', 'The same memory', 'About n stack boxes of extra memory', 'No memory at all'], answer: 2, why: 'Each recursive call waits on the stack until the ones above it finish, so you hold about n boxes. A loop reuses one variable.' },
        ],
      },
    ],
  });
})();
