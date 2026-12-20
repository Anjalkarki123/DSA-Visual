/* Practice — Backtracking
   Each DSA.problem() is one small lesson: problem → slow way → key idea → watch it run → check yourself.
   Problem statements, explanations and code are written in our own words. */
(function () {
  const h = V.h, s = V.s;
  const lineOf = (code) => {
    const L = code.replace(/^\n/, '').split('\n');
    return (t) => { const i = L.findIndex((x) => x.includes(t)); if (i < 0) throw new Error('line not found: ' + t); return i + 1; };
  };
  const fmt = (a) => '[' + a.join(',') + ']';

  /* ---------- small shared views ---------- */
  function combo(box, parts, dir) {
    const row = dir === 'row';
    const wrap = h('div', { style: { display: 'flex', flexDirection: row ? 'row' : 'column', flexWrap: row ? 'wrap' : 'nowrap', gap: row ? '14px' : '4px', width: '100%', alignItems: row ? 'flex-start' : 'center', justifyContent: 'center' } });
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
  const chipsPart = (title, pick, o) => ({ title, make: (el) => chipsView(el, o), map: pick });

  /* ---------- decision tree view (any number of children) ----------
     frame: dt [{id, p (parent id or null), v (short text)}] in the order nodes were created,
            dmk {id: cls}, dbadge {id: text} (small text under a node) */
  function dtView(box, o = {}) {
    const W = o.width || 900;
    const svg = s('svg', { class: 'sv', viewBox: `0 0 ${W} 200` });
    svg.style.maxWidth = (o.maxWidth || 760) + 'px';
    const gE = s('g'), gN = s('g');
    svg.append(gE, gN);
    box.appendChild(svg);
    const els = new Map();
    const paint = (g, m) => {
      const r = g.querySelector('rect');
      const on = m && m !== 'dim';
      const c = m === 'found' ? 'done' : m;
      r.style.fill = on ? `var(--c-${c}-soft)` : 'var(--surface)';
      r.style.stroke = on ? `var(--c-${c})` : 'var(--muted)';
      r.style.strokeWidth = on ? '3' : '2';
      g.style.opacity = m === 'dim' ? '0.3' : '';
    };
    return {
      update(f) {
        const nodes = f.dt || [];
        const kids = {};
        nodes.forEach((n) => { if (n.p != null) (kids[n.p] = kids[n.p] || []).push(n); });
        const pos = {}, dep = {};
        let leaf = 0, maxD = 0;
        if (nodes.length) (function lay(n, d) {
          dep[n.id] = d; maxD = Math.max(maxD, d);
          const ks = kids[n.id] || [];
          if (!ks.length) { pos[n.id] = leaf++; return; }
          ks.forEach((k) => lay(k, d + 1));
          pos[n.id] = (pos[ks[0].id] + pos[ks[ks.length - 1].id]) / 2;
        })(nodes[0], 0);
        const levels = Math.max(maxD, o.minDepth || 2);
        const slot = W / Math.max(leaf, o.minLeaves || 6);
        const off = (W - leaf * slot) / 2;
        const LH = o.lh || 64;
        const R = Math.max(10, Math.min(o.r || 17, slot * 0.42));
        const fs = R >= 14 ? 14 : 12;
        svg.setAttribute('viewBox', `0 0 ${W} ${24 + levels * LH + 40}`);
        const xy = (id) => ({ x: off + (pos[id] + 0.5) * slot, y: 24 + dep[id] * LH });
        gE.innerHTML = '';
        nodes.forEach((n) => {
          if (n.p == null) return;
          const a = xy(n.p), b = xy(n.id);
          const m = f.dmk && f.dmk[n.id];
          const cls = m === 'found' ? 'done' : m;
          const ln = s('line', { x1: a.x, y1: a.y, x2: b.x, y2: b.y, class: 'edge' + (cls && cls !== 'no' ? ' m-' + cls : '') });
          if (cls === 'no') { ln.style.strokeDasharray = '5 4'; ln.style.opacity = '0.6'; }
          gE.appendChild(ln);
        });
        const live = new Set();
        nodes.forEach((n) => {
          live.add(n.id);
          const p = xy(n.id);
          let g = els.get(n.id);
          if (!g) {
            g = s('g', { class: 'nd' }, s('rect'), s('text', { class: 'v' }), s('text', { class: 'bdg', style: { fontSize: '11px', fill: 'var(--muted)' } }));
            const from = n.p != null && els.get(n.p) ? xy(n.p) : p;
            g.style.transform = `translate(${from.x}px, ${from.y}px)`;
            g.style.opacity = '0';
            gN.appendChild(g);
            els.set(n.id, g);
            requestAnimationFrame(() => requestAnimationFrame(() => { g.style.opacity = ''; g.style.transform = `translate(${p.x}px, ${p.y}px)`; paint(g, f.dmk && f.dmk[n.id]); }));
          } else g.style.transform = `translate(${p.x}px, ${p.y}px)`;
          const txt = String(n.v);
          const w = Math.max(2 * R, txt.length * fs * 0.62 + 12);
          const r = g.querySelector('rect');
          r.setAttribute('x', -w / 2); r.setAttribute('y', -R); r.setAttribute('width', w); r.setAttribute('height', 2 * R); r.setAttribute('rx', R);
          const tv = g.querySelector('text.v');
          tv.textContent = txt; tv.style.fontSize = fs + 'px';
          const tb = g.querySelector('text.bdg');
          tb.setAttribute('y', R + 11);
          tb.textContent = slot >= 26 && f.dbadge && f.dbadge[n.id] != null ? f.dbadge[n.id] : '';
          paint(g, f.dmk && f.dmk[n.id]);
        });
        for (const [id, g] of els) if (!live.has(id)) { g.remove(); els.delete(id); }
      },
    };
  }

  /* ---------- tracking the tree while we simulate ---------- */
  const TOO_BIG = 'That input makes a very big tree. Please try a smaller one.';
  function mkTree(rootV, rootBadge, max) {
    const T = { nodes: [{ id: 'r', p: null, v: rootV }], st: {}, stack: ['r'], badge: {}, cnt: 0 };
    if (rootBadge != null) T.badge.r = String(rootBadge);
    const lim = max || 52;
    T.cur = () => T.stack[T.stack.length - 1];
    const make = (v, badge) => {
      if (T.nodes.length >= lim) throw new Error(TOO_BIG);
      const id = 'n' + ++T.cnt;
      T.nodes.push({ id, p: T.cur(), v: String(v) });
      if (badge != null) T.badge[id] = String(badge);
      return id;
    };
    T.add = (v, badge) => { const id = make(v, badge); T.stack.push(id); return id; };
    T.leaf = (v, cls, badge) => { const id = make(v, badge); T.st[id] = cls; return id; };
    T.up = (ok) => { const id = T.stack.pop(); T.st[id] = ok ? 'done' : 'no'; };
    T.snap = (over) => {
      const m = Object.assign({}, T.st);
      T.stack.forEach((id, i) => (m[id] = i === T.stack.length - 1 ? 'active' : 'cmp'));
      return { dt: T.nodes.slice(), dmk: Object.assign(m, over || {}), dbadge: Object.assign({}, T.badge) };
    };
    return T;
  }
  // tree + path + results, with an optional picture on top
  function btView(o) {
    return (b) => combo(b, [
      o.top || null,
      { title: o.treeTitle || 'decision tree (each level = one choice)', make: (el) => dtView(el, o.tree || {}), map: (f) => ({ dt: f.dt, dmk: f.dmk, dbadge: f.dbadge }) },
      { make: (el) => combo(el, [
        chipsPart(o.pathTitle || 'current path', (f) => ({ items: f.path || [], marks: f.pmk })),
        chipsPart(o.resTitle || 'results', (f) => ({ items: f.res || [], marks: f.rmk }), { empty: 'none yet', maxW: 440 }),
      ], 'row') },
    ]);
  }
  const arrTop = (title, o) => ({ title, make: (el) => V.arrayView(el, Object.assign({ cellW: 46, gap: 6 }, o || {})), map: (f) => ({ arr: f.arr, marks: f.amk, ptrs: f.aptr, labels: f.alab, range: f.arange }) });
  const btLegend = [['active', 'current node'], ['cmp', 'on the current path'], ['done', 'leads to an answer'], ['no', 'dead end']];
  const lastRes = (res) => ({ [res.length - 1]: 'found' });
  // tries random() until the build stays small enough
  function tryRandom(gen, ok) { for (let t = 0; t < 40; t++) { const v = gen(); try { if (ok(v)) return v; } catch (e) { /* too big */ } } return gen(); }

  // a small static scene of a finished tree, for the intro steps
  const treeScene = (frames) => ({ build: () => frames, view: (b) => dtView(b, { minLeaves: 6 }) });

  /* ===================== 1. Subsets (and 5. Subsets II) ===================== */
  const SB_CODE = `
vector<vector<int>> res;     // every subset found
vector<int> cur;             // the path: numbers chosen so far

void dfs(vector<int>& nums, int start) {
    res.push_back(cur);                   // every path is a subset: save it
    for (int i = start; i < nums.size(); i++) {
        cur.push_back(nums[i]);           // choose nums[i]
        dfs(nums, i + 1);                 // explore: only numbers after i
        cur.pop_back();                   // un-choose (backtrack)
    }
}

vector<vector<int>> subsets(vector<int>& nums) {
    dfs(nums, 0);
    return res;
}`;
  const S2_CODE = `
vector<vector<int>> res;
vector<int> cur;

void dfs(vector<int>& nums, int start) {
    res.push_back(cur);                   // every path is a subset: save it
    for (int i = start; i < nums.size(); i++) {
        if (i > start && nums[i] == nums[i - 1]) continue;  // twin at this level: skip
        cur.push_back(nums[i]);           // choose nums[i]
        dfs(nums, i + 1);                 // explore
        cur.pop_back();                   // un-choose
    }
}

vector<vector<int>> subsetsWithDup(vector<int>& nums) {
    sort(nums.begin(), nums.end());       // twins end up side by side
    dfs(nums, 0);
    return res;
}`;
  const SB = lineOf(SB_CODE), S2 = lineOf(S2_CODE);
  function sbFrames(input, dupes) {
    const L = dupes ? S2 : SB;
    const nums = dupes ? input.slice().sort((a, b) => a - b) : input.slice();
    const F = [], T = mkTree('[ ]'), cur = [], idx = [], res = [];
    const amkOf = (start, i, extra) => {
      const m = {};
      for (let j = 0; j < nums.length; j++) if (j < start) m[j] = 'dim';
      idx.forEach((j) => (m[j] = 'cmp'));
      if (i != null && i < nums.length) m[i] = 'active';
      return Object.assign(m, extra || {});
    };
    const fr = (msg, line, x) => {
      x = x || {};
      F.push(Object.assign(T.snap(x.over), { arr: nums, amk: amkOf(x.start == null ? 0 : x.start, x.i, x.am), aptr: x.i != null && x.i < nums.length ? { i: x.i } : {}, path: cur.slice(), res: res.slice(), rmk: x.rmk, vars: Object.assign({ start: x.start == null ? '—' : x.start }, x.i != null ? { i: x.i } : {}, { cur: fmt(cur) }), line, msg }, x.extra));
    };
    if (dupes && input.join() !== nums.join()) fr(`Sort first: [${input.join(', ')}] → <b>[${nums.join(', ')}]</b>. Now equal numbers sit side by side.`, L('sort(nums.begin()'));
    fr('Start with an empty path and call dfs(start = 0).', L('dfs(nums, 0);'), { start: 0 });
    (function dfs(start) {
      res.push(fmt(cur));
      fr(`Every node is a subset. Save <b>${fmt(cur)}</b>.`, L('res.push_back(cur)'), { start, rmk: lastRes(res), over: { [T.cur()]: 'found' } });
      for (let i = start; i < nums.length; i++) {
        if (dupes && i > start && nums[i] === nums[i - 1]) {
          fr(`nums[${i}] = ${nums[i]} is the same as the number just tried at this level. Choosing it again would repeat subsets we already have. <b>Skip.</b>`, L('continue;'), { start, i, am: { [i]: 'no' } });
          continue;
        }
        cur.push(nums[i]); idx.push(i);
        T.add(nums[i]);
        fr(`Choose <b>${nums[i]}</b>. The path is now ${fmt(cur)}.`, L('cur.push_back(nums[i])'), { start, i });
        dfs(i + 1);
        cur.pop(); idx.pop();
        T.up(true);
        fr(`Back from that branch. Un-choose ${nums[i]}: the path is ${fmt(cur)} again.`, L('cur.pop_back()'), { start, i });
      }
    })(0);
    fr(`Done! <b>${res.length}</b> subsets${dupes ? ', with no repeats' : ' (2 to the power ' + nums.length + ')'}.`, L('return res;'), { over: { r: 'done' }, extra: { wait: 1.6 } });
    return F;
  }

  DSA.problem({
    slug: 'subsets', cat: 'backtracking', n: 1,
    title: 'Subsets', diff: 'Medium', pattern: 'Backtracking: choose / explore / un-choose', chapter: 'recursion',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>You get a list of <b>different</b> numbers. Return <b>every subset</b>: every group you can make by keeping some numbers and leaving the rest. The empty group counts too.</p>
<p>Example: <code>[1, 2, 3]</code> → <code>[ ], [1], [2], [3], [1,2], [1,3], [2,3], [1,2,3]</code>. That is 8 = 2³ subsets.</p>`,
        visual(stage) {
          const all = [[], [1], [2], [3], [1, 2], [1, 3], [2, 3], [1, 2, 3]];
          DSA.scene(stage, {
            speed: 700,
            build: () => all.map((_, k) => ({ items: all.slice(0, k + 1).map(fmt), marks: { [k]: 'found' }, msg: k === all.length - 1 ? 'All <b>8</b> subsets of [1, 2, 3].' : `Subset ${k + 1}: ${fmt(all[k])}` })),
            view: (b) => chipsView(b),
          });
        },
      },
      {
        title: 'The slow way: there is no shortcut', tag: 'Idea',
        text: `<p>Each number is either <b>in</b> or <b>out</b>, so n numbers give <b>2ⁿ</b> subsets. Any method must write all of them, so <b>O(n · 2ⁿ)</b> is the best possible.</p>
<p>The real danger is writing them by hand with loops: you easily <b>miss</b> some or list some <b>twice</b>. We need a system that visits every choice exactly once.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 900,
            build() {
              const nums = [1, 2, 3], F = [];
              for (let mask = 0; mask < 8; mask++) {
                const bits = nums.map((_, j) => (mask >> j) & 1);
                F.push({ arr: bits.map((b) => (b ? 'in' : 'out')), marks: Object.fromEntries(bits.map((b, j) => [j, b ? 'done' : 'dim'])), labels: Object.fromEntries(nums.map((v, j) => [j, String(v)])), msg: `Pattern ${mask + 1} of 8 → ${fmt(nums.filter((_, j) => bits[j]))}` });
              }
              return F;
            },
            view: (b) => V.arrayView(b, { noIdx: true, cellW: 52 }),
          });
        },
      },
      {
        title: 'The key idea: walk a decision tree', tag: 'Analogy',
        text: `<p>Backtracking is like exploring a maze with a notebook: <b>choose</b> a turn, <b>explore</b> where it leads, then step back and <b>un-choose</b> it to try the next turn.</p>
<p>Here each node is a subset. From a node, we may add any number that comes <b>after</b> the last one we used (so <code>[2,1]</code> never appears next to <code>[1,2]</code>).</p>
<div class="tip">The pattern to remember: <code>push_back</code> → recurse → <code>pop_back</code>.</div>`,
        visual(stage) {
          DSA.scene(stage, { speed: 750, vizClass: 'tall', build: () => sbFrames([1, 2, 3], false), view: btView({ tree: { minLeaves: 6 } }) });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p><code>dfs(start)</code> does two things:</p>
<ol><li>Save the current path: it is a subset.</li><li>For each index i from <code>start</code>: choose <code>nums[i]</code>, call <code>dfs(i + 1)</code>, then un-choose it.</li></ol>
<p>Grey array cells are numbers we may no longer pick at this level.</p>`,
        visual(stage) {
          V.player(stage, {
            code: SB_CODE, codeTitle: 'subsets.cpp', vizClass: 'tall', speed: 750,
            inputs: [{ name: 'nums', label: 'nums', value: '1, 2, 3' }],
            hint: 'Up to 4 different numbers.',
            parse: (v) => ({ nums: V.parseNums(v.nums, { max: 4, lo: -9, hi: 20, unique: true }) }),
            build: (d) => sbFrames(d.nums, false),
            view: btView({ top: arrTop('nums') }),
            legend: btLegend.slice(0, 3),
            random: () => { const a = []; while (a.length < 3) { const x = 1 + Math.floor(Math.random() * 9); if (!a.includes(x)) a.push(x); } return { nums: a.join(', ') }; },
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'How many subsets does a list of 5 different numbers have?', options: ['5', '10', '25', '32'], answer: 3, why: 'Each number is in or out: 2⁵ = 32.' },
          { q: 'Time complexity of the backtracking solution?', options: ['O(n²)', 'O(2ⁿ)', 'O(n · 2ⁿ)', 'O(n!)'], answer: 2, why: 'There are 2ⁿ subsets and copying each one into the answer costs up to O(n).' },
          { q: 'Why call dfs(i + 1) and not dfs(start + 1)?', options: ['It is faster', 'So later choices only use numbers after nums[i], which stops orders like [2,1] repeating [1,2]', 'To avoid a crash', 'It makes no difference'], answer: 1, why: 'Picking only from later indexes means each group is built in one fixed order, so it is found exactly once.' },
        ],
      },
    ],
  });

  /* ===================== 2. Combination Sum (and 3. Combination Sum II) ===================== */
  const CS_CODE = `
vector<vector<int>> res;
vector<int> cur;

void dfs(vector<int>& c, int start, int remain) {
    if (remain == 0) {                    // hit the target exactly
        res.push_back(cur);
        return;
    }
    for (int i = start; i < c.size(); i++) {
        if (c[i] > remain) break;         // sorted: the rest are too big too
        cur.push_back(c[i]);              // choose c[i]
        dfs(c, i, remain - c[i]);         // i again: c[i] may be reused
        cur.pop_back();                   // un-choose
    }
}

vector<vector<int>> combinationSum(vector<int>& c, int target) {
    sort(c.begin(), c.end());
    dfs(c, 0, target);
    return res;
}`;
  const C2_CODE = `
vector<vector<int>> res;
vector<int> cur;

void dfs(vector<int>& c, int start, int remain) {
    if (remain == 0) {                    // hit the target exactly
        res.push_back(cur);
        return;
    }
    for (int i = start; i < c.size(); i++) {
        if (i > start && c[i] == c[i - 1]) continue;  // twin at this level: skip
        if (c[i] > remain) break;         // sorted: the rest are too big too
        cur.push_back(c[i]);              // choose c[i]
        dfs(c, i + 1, remain - c[i]);     // i + 1: each number used once
        cur.pop_back();                   // un-choose
    }
}

vector<vector<int>> combinationSum2(vector<int>& c, int target) {
    sort(c.begin(), c.end());             // twins end up side by side
    dfs(c, 0, target);
    return res;
}`;
  const CS = lineOf(CS_CODE), C2 = lineOf(C2_CODE);
  function csFrames(input, target, once) {
    const L = once ? C2 : CS;
    const c = input.slice().sort((a, b) => a - b);
    const F = [], T = mkTree('•', 'need ' + target), cur = [], idx = [], res = [];
    const fr = (msg, line, x) => {
      x = x || {};
      const am = {};
      if (x.start != null) for (let j = 0; j < x.start; j++) am[j] = 'dim';
      if (x.i != null) am[x.i] = 'active';
      Object.assign(am, x.am || {});
      F.push(Object.assign(T.snap(x.over), { arr: c, amk: am, aptr: x.i != null ? { i: x.i } : {}, path: cur.slice(), res: res.slice(), rmk: x.rmk, vars: Object.assign({ remain: x.remain == null ? '—' : x.remain }, x.i != null ? { i: x.i } : {}, { cur: fmt(cur) }), line, msg }, x.extra));
    };
    fr(`Sort the numbers: <b>[${c.join(', ')}]</b>. The number under each node is how much we still need.`, L('sort(c.begin()'));
    (function dfs(start, remain) {
      if (remain === 0) {
        res.push(fmt(cur));
        fr(`Remaining is 0: ${cur.join(' + ')} = ${target}. Save <b>${fmt(cur)}</b>!`, L('res.push_back(cur)'), { remain, rmk: lastRes(res), over: { [T.cur()]: 'found' } });
        return true;
      }
      let any = false;
      for (let i = start; i < c.length; i++) {
        if (once && i > start && c[i] === c[i - 1]) {
          fr(`${c[i]} is the same as the number just tried at this level. It would build the same combinations again. <b>Skip.</b>`, L('continue;'), { start, i, remain, am: { [i]: 'no' } });
          continue;
        }
        if (c[i] > remain) {
          T.leaf(c[i], 'no');
          fr(`${c[i]} is bigger than the ${remain} we still need: dead end. The list is sorted, so every number after it is too big as well. <b>Stop this loop.</b>`, L('break;'), { start, i, remain, am: { [i]: 'no' } });
          break;
        }
        cur.push(c[i]); idx.push(i);
        T.add(c[i], remain - c[i]);
        fr(`Choose <b>${c[i]}</b>. Still need ${remain} − ${c[i]} = <b>${remain - c[i]}</b>.${once ? '' : ` Next call starts at i = ${i} again, so ${c[i]} can be used again.`}`, L('cur.push_back(c[i])'), { start, i, remain });
        const ok = dfs(once ? i + 1 : i, remain - c[i]);
        any = any || ok;
        cur.pop(); idx.pop();
        T.up(ok);
        fr(`Back from that branch${ok ? '' : ' (it found nothing)'}. Un-choose ${c[i]}.`, L('cur.pop_back()'), { start, i, remain });
      }
      return any;
    })(0, target);
    fr(res.length ? `Done! <b>${res.length}</b> combination${res.length === 1 ? '' : 's'} add up to ${target}.` : `Done. No combination adds up to ${target}.`, L('return res;'), { over: { r: res.length ? 'done' : 'no' }, extra: { wait: 1.6 } });
    return F;
  }

  DSA.problem({
    slug: 'combination-sum', cat: 'backtracking', n: 2,
    title: 'Combination Sum', diff: 'Medium', pattern: 'Backtracking with reuse + pruning', chapter: 'recursion',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>You get some <b>different</b> positive numbers and a <b>target</b>. Find every combination that adds up to the target. You may use the <b>same number many times</b>. Order does not matter: <code>[2,3,2]</code> is the same as <code>[2,2,3]</code>.</p>
<p>Example: numbers <code>[2, 3, 5]</code>, target 8 → <code>[2,2,2,2]</code>, <code>[2,3,3]</code>, <code>[3,5]</code>.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            build: () => [
              { items: [], msg: 'Numbers 2, 3, 5. Which groups add up to <b>8</b>?' },
              { items: ['2+2+2+2'], marks: { 0: 'found' }, msg: '2 + 2 + 2 + 2 = 8 (2 used four times is allowed).' },
              { items: ['2+2+2+2', '2+3+3'], marks: { 1: 'found' }, msg: '2 + 3 + 3 = 8.' },
              { items: ['2+2+2+2', '2+3+3', '3+5'], marks: { 2: 'found' }, msg: '3 + 5 = 8. That is all <b>3</b> combinations.' },
            ],
            view: (b) => chipsView(b),
          });
        },
      },
      {
        title: 'The slow way: try sequences in any order', tag: 'Idea',
        text: `<p>A first attempt: at every step, try adding <b>any</b> of the numbers, and keep going until the sum reaches or passes the target.</p>
<p>Problem 1: it finds the same group in many orders (<code>[2,3,3]</code>, <code>[3,2,3]</code>, <code>[3,3,2]</code>…). Problem 2: it keeps exploring after the sum is already too big. The tree explodes.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1000,
            build: () => [
              { items: ['2+3+3', '3+2+3', '3+3+2'], marks: { 0: 'found', 1: 'no', 2: 'no' }, msg: 'The same group found three times, in three orders.' },
              { items: ['2+3+3', '3+5', '5+3'], marks: { 0: 'found', 1: 'found', 2: 'no' }, msg: '[3,5] and [5,3] are the same answer. We would need extra work to remove copies.' },
            ],
            view: (b) => chipsView(b),
          });
        },
      },
      {
        title: 'The key idea: never look back, and stop early', tag: 'Analogy',
        text: `<p>Pick items from a shelf <b>left to right only</b>. Once you move past a number, you never take it again in this branch. That builds every group in exactly <b>one order</b>.</p>
<p>Because the numbers are <b>sorted</b>, the moment one is bigger than what we still need, all the rest are too. We can <b>stop the loop</b> right there (red dashed nodes).</p>`,
        visual(stage) {
          DSA.scene(stage, { speed: 800, vizClass: 'tall', build: () => csFrames([2, 3, 5], 8, false), view: btView({ top: arrTop('numbers (sorted)') }) });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p><code>dfs(start, remain)</code>:</p>
<ol><li>If <code>remain == 0</code>, save the path.</li><li>For i from <code>start</code>: if <code>c[i] &gt; remain</code>, stop. Otherwise choose it and call <code>dfs(i, remain − c[i])</code>, then un-choose.</li></ol>
<p>Passing <code>i</code> (not i + 1) is what allows a number to be reused.</p>`,
        visual(stage) {
          V.player(stage, {
            code: CS_CODE, codeTitle: 'combination_sum.cpp', vizClass: 'tall', speed: 750,
            inputs: [{ name: 'c', label: 'numbers', value: '2, 3, 5' }, { name: 't', label: 'target', value: '8', small: true, numeric: true }],
            hint: 'Up to 4 different numbers from 2 to 9; target from 1 to 12.',
            parse: (v) => { const d = { c: V.parseNums(v.c, { max: 4, lo: 2, hi: 9, unique: true }), t: V.parseInt1(v.t, 'the target', 1, 12) }; csFrames(d.c, d.t, false); return d; },
            build: (d) => csFrames(d.c, d.t, false),
            view: btView({ top: arrTop('numbers (sorted)') }),
            legend: btLegend,
            random: () => tryRandom(() => { const a = []; const m = 2 + Math.floor(Math.random() * 2); while (a.length < m) { const x = 2 + Math.floor(Math.random() * 6); if (!a.includes(x)) a.push(x); } return { c: a.join(', '), t: String(6 + Math.floor(Math.random() * 5)) }; }, (v) => csFrames(V.parseNums(v.c), +v.t, false).length < 90),
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'Which line lets a number be used more than once?', options: ['sort(...)', 'dfs(c, i, remain − c[i]) — passing i, not i + 1', 'if (remain == 0)', 'cur.pop_back()'], answer: 1, why: 'The next level may start at the same index, so it can pick c[i] again.' },
          { q: 'Why is "break" safe when c[i] > remain?', options: ['It is not safe', 'The list is sorted, so every later number is even bigger', 'Because remain is 0', 'To save memory'], answer: 1, why: 'Sorting makes the rest of the loop useless once one number is too big.' },
          { q: 'Roughly how deep can the recursion go?', options: ['Number of candidates', 'target ÷ (smallest number)', 'Always 2', 'target²'], answer: 1, why: 'Each level subtracts at least the smallest number, so the depth is at most target / min. The total work is exponential in that depth.' },
        ],
      },
    ],
  });

  DSA.problem({
    slug: 'combination-sum-ii', cat: 'backtracking', n: 3,
    title: 'Combination Sum II', diff: 'Medium', pattern: 'Backtracking + skip duplicates', chapter: 'recursion',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>Like Combination Sum, but now the list <b>may contain repeats</b>, and each item may be used <b>at most once</b>. Return every <b>different</b> combination that adds up to the target.</p>
<p>Example: <code>[2, 5, 2, 1, 2]</code>, target 5 → <code>[1,2,2]</code> and <code>[5]</code>. Even though there are three 2s, <code>[1,2,2]</code> is listed only once.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            build: () => [
              { arr: [2, 5, 2, 1, 2], msg: 'Each box can be used once. Target 5.' },
              { arr: [2, 5, 2, 1, 2], marks: { 0: 'found', 2: 'found', 3: 'found' }, msg: '1 + 2 + 2 = 5 → <b>[1,2,2]</b>.' },
              { arr: [2, 5, 2, 1, 2], marks: { 3: 'found', 2: 'found', 4: 'found' }, msg: 'Using a different pair of 2s gives the <b>same</b> answer, so it does not count again.' },
              { arr: [2, 5, 2, 1, 2], marks: { 1: 'found' }, msg: '5 alone → <b>[5]</b>. Answer: [1,2,2] and [5].' },
            ],
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'The slow way: find everything, then remove copies', tag: 'Idea',
        text: `<p>We could try every subset (2ⁿ of them), keep the ones that add up to the target, then throw duplicates into a <code>set</code> to remove copies.</p>
<p>It works but wastes time building the same answer many times. With many repeats the copies pile up fast.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1100,
            build: () => [
              { items: ['[1,2a,2b]', '[1,2a,2c]', '[1,2b,2c]', '[5]'], marks: { 0: 'done', 1: 'no', 2: 'no', 3: 'done' }, msg: 'Three different pairs of 2s (a, b, c) → the same answer three times.' },
              { items: ['[1,2,2]', '[5]'], marks: { 0: 'found', 1: 'found' }, msg: 'A set squashes them into one, but we already did the extra work.' },
            ],
            view: (b) => chipsView(b),
          });
        },
      },
      {
        title: 'The key idea: sort, then skip twins at the same level', tag: 'Analogy',
        text: `<p>Imagine choosing a team captain from a row of identical twins. Picking the first twin or the second gives the same team, so you only ever try the <b>first</b> one.</p>
<p>After sorting, equal numbers sit together. At one level of the tree, if <code>c[i] == c[i − 1]</code> and i is not the first option, <b>skip it</b>. Deeper levels may still use the twin (that is how <code>[1,2,2]</code> appears).</p>`,
        visual(stage) {
          DSA.scene(stage, { speed: 850, vizClass: 'tall', build: () => csFrames([2, 5, 2, 1, 2], 5, true), view: btView({ top: arrTop('numbers (sorted)') }) });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>The same pattern as Combination Sum with two changes:</p>
<ol><li><code>if (i &gt; start &amp;&amp; c[i] == c[i−1]) continue;</code> skips a twin at the same level.</li><li>Recurse with <code>i + 1</code>, so each item is used at most once.</li></ol>`,
        visual(stage) {
          V.player(stage, {
            code: C2_CODE, codeTitle: 'combination_sum_2.cpp', vizClass: 'tall', speed: 750,
            inputs: [{ name: 'c', label: 'numbers', value: '2, 5, 2, 1, 2' }, { name: 't', label: 'target', value: '5', small: true, numeric: true }],
            hint: 'Up to 6 numbers from 1 to 9 (repeats allowed); target from 1 to 12.',
            parse: (v) => { const d = { c: V.parseNums(v.c, { max: 6, lo: 1, hi: 9 }), t: V.parseInt1(v.t, 'the target', 1, 12) }; csFrames(d.c, d.t, true); return d; },
            build: (d) => csFrames(d.c, d.t, true),
            view: btView({ top: arrTop('numbers (sorted)') }),
            legend: btLegend,
            random: () => tryRandom(() => ({ c: V.randInts(5, 1, 6).join(', '), t: String(5 + Math.floor(Math.random() * 4)) }), (v) => { const F = csFrames(V.parseNums(v.c), +v.t, true); return F.length < 90 && F[F.length - 1].res.length > 0; }),
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'Why must we sort first?', options: ['To print nicely', 'So equal numbers sit side by side and the twin check works (and so we can break early)', 'Sorting is required by C++', 'It is not needed'], answer: 1, why: 'The check c[i] == c[i−1] only catches twins if they are neighbours.' },
          { q: 'Why "i > start" in the skip check?', options: ['To avoid going out of bounds only', 'The first option at a level is always allowed; only later twins at the same level are skipped', 'It is a typo', 'To skip the first number'], answer: 1, why: 'Using a twin deeper in the tree is fine ([1,2,2]). We only skip a twin as an alternative at the same level.' },
          { q: 'Worst-case time complexity?', options: ['O(n)', 'O(n²)', 'O(n · 2ⁿ)', 'O(n!)'], answer: 2, why: 'Each item is in or out (2ⁿ paths) and copying a combination costs up to O(n).' },
        ],
      },
    ],
  });

  /* ===================== 4. Permutations ===================== */
  const PM_CODE = `
vector<vector<int>> res;
vector<int> cur;

void dfs(vector<int>& nums, vector<bool>& used) {
    if (cur.size() == nums.size()) {      // every number is placed
        res.push_back(cur);
        return;
    }
    for (int i = 0; i < nums.size(); i++) {
        if (used[i]) continue;            // already in the path
        used[i] = true;  cur.push_back(nums[i]);    // choose
        dfs(nums, used);                            // explore
        used[i] = false; cur.pop_back();            // un-choose
    }
}

vector<vector<int>> permute(vector<int>& nums) {
    vector<bool> used(nums.size(), false);
    dfs(nums, used);
    return res;
}`;
  const PM = lineOf(PM_CODE);
  function pmFrames(nums) {
    const F = [], T = mkTree('[ ]', null, 70), cur = [], used = nums.map(() => false), res = [];
    const fr = (msg, line, x) => {
      x = x || {};
      const am = {};
      used.forEach((u, j) => { if (u) am[j] = 'cmp'; });
      if (x.i != null) am[x.i] = 'active';
      F.push(Object.assign(T.snap(x.over), { arr: nums, amk: am, aptr: x.i != null ? { i: x.i } : {}, alab: Object.fromEntries(used.map((u, j) => [j, u ? ['used', 'no'] : ['free', 'yes']])), path: cur.slice(), res: res.slice(), rmk: x.rmk, vars: Object.assign(x.i != null ? { i: x.i } : {}, { cur: fmt(cur) }), line, msg }, x.extra));
    };
    fr('Nothing placed yet. Every number is free.', PM('vector<bool> used('));
    (function dfs() {
      if (cur.length === nums.length) {
        res.push(fmt(cur));
        fr(`All ${nums.length} numbers are placed. Save <b>${fmt(cur)}</b>.`, PM('res.push_back(cur)'), { rmk: lastRes(res), over: { [T.cur()]: 'found' } });
        return;
      }
      for (let i = 0; i < nums.length; i++) {
        if (used[i]) continue;
        used[i] = true; cur.push(nums[i]);
        T.add(nums[i]);
        fr(`Place <b>${nums[i]}</b> next and mark it used. The path is ${fmt(cur)}.`, PM('used[i] = true;'), { i });
        dfs();
        used[i] = false; cur.pop();
        T.up(true);
        fr(`Back up: take ${nums[i]} out and mark it free, so a later branch can place it somewhere else.`, PM('used[i] = false;'), { i });
      }
    })();
    fr(`Done! <b>${res.length}</b> orderings (${nums.length}! = ${res.length}).`, PM('return res;'), { over: { r: 'done' }, extra: { wait: 1.6 } });
    return F;
  }

  DSA.problem({
    slug: 'permutations', cat: 'backtracking', n: 4,
    title: 'Permutations', diff: 'Medium', pattern: 'Backtracking with a "used" array', chapter: 'recursion',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>Given a list of <b>different</b> numbers, return every possible <b>ordering</b> of them (every permutation).</p>
<p>Example: <code>[1, 2, 3]</code> → <code>[1,2,3] [1,3,2] [2,1,3] [2,3,1] [3,1,2] [3,2,1]</code>. That is 3! = 6.</p>`,
        visual(stage) {
          const all = [[1, 2, 3], [1, 3, 2], [2, 1, 3], [2, 3, 1], [3, 1, 2], [3, 2, 1]];
          DSA.scene(stage, {
            speed: 800,
            build: () => all.map((p, k) => ({ arr: p, ids: p.map((v) => 'v' + v), msg: k === all.length - 1 ? 'All <b>6</b> orders of 1, 2, 3.' : `Order ${k + 1}: ${fmt(p)}` })),
            view: (b) => V.arrayView(b, { noIdx: true }),
          });
        },
      },
      {
        title: 'The slow way: nested loops, or try everything', tag: 'Idea',
        text: `<p>For exactly 3 numbers you could write 3 nested loops. But the number of loops would have to change with the input size, which code cannot do.</p>
<p>Another idea: build every sequence of length n from the numbers (nⁿ of them) and keep those without repeats. For n = 3 that is 27 sequences to get 6 answers; for n = 8, 16 million to get 40,320.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 450,
            build() {
              const F = []; let kept = 0;
              for (let a = 1; a <= 3; a++) for (let b = 1; b <= 3; b++) for (let c = 1; c <= 3; c++) {
                const ok = a !== b && b !== c && a !== c;
                if (ok) kept++;
                F.push({ arr: [a, b, c], marks: ok ? { 0: 'done', 1: 'done', 2: 'done' } : { 0: 'no', 1: 'no', 2: 'no' }, vars: { tried: F.length + 1, kept }, msg: ok ? 'No repeats: keep it.' : 'Has a repeat: wasted work.' });
              }
              return F;
            },
            view: (b) => V.arrayView(b, { noIdx: true }),
          });
        },
      },
      {
        title: 'The key idea: fill seats one by one', tag: 'Analogy',
        text: `<p>Seat n friends in n chairs. For the first chair, try each friend. For the next chair, try each friend <b>still standing</b>. When the chairs are full, you have one arrangement. Then stand the last person up and try someone else.</p>
<p>A <code>used</code> array remembers who is already seated. Each level of the tree fills one more chair.</p>`,
        visual(stage) {
          DSA.scene(stage, { speed: 650, vizClass: 'tall', build: () => pmFrames([1, 2, 3]), view: btView({ top: arrTop('nums') }) });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p><code>dfs()</code>:</p>
<ol><li>If the path has every number, save it.</li><li>Otherwise, for every number that is <b>not used</b>: mark it used and add it, recurse, then remove it and mark it free.</li></ol>`,
        visual(stage) {
          V.player(stage, {
            code: PM_CODE, codeTitle: 'permutations.cpp', vizClass: 'tall', speed: 650,
            inputs: [{ name: 'nums', label: 'nums', value: '1, 2, 3' }],
            hint: 'Up to 4 different numbers (4 gives 24 orders: a big tree!).',
            parse: (v) => ({ nums: V.parseNums(v.nums, { max: 4, lo: -9, hi: 20, unique: true }) }),
            build: (d) => pmFrames(d.nums),
            view: btView({ top: arrTop('nums') }),
            legend: btLegend.slice(0, 3),
            random: () => { const a = []; while (a.length < 3) { const x = 1 + Math.floor(Math.random() * 9); if (!a.includes(x)) a.push(x); } return { nums: a.join(', ') }; },
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'How many permutations do 4 different numbers have?', options: ['8', '16', '24', '256'], answer: 2, why: '4! = 4 × 3 × 2 × 1 = 24.' },
          { q: 'Time complexity?', options: ['O(n²)', 'O(2ⁿ)', 'O(n · n!)', 'O(nⁿ)'], answer: 2, why: 'There are n! permutations and each takes O(n) to copy.' },
          { q: 'What does used[i] = false after the recursive call do?', options: ['Deletes the number', 'Frees the number so other branches can place it in a different position', 'Ends the program', 'Nothing important'], answer: 1, why: 'This is the "un-choose" step: the state must look exactly as it did before we chose.' },
        ],
      },
    ],
  });

  DSA.problem({
    slug: 'subsets-ii', cat: 'backtracking', n: 5,
    title: 'Subsets II', diff: 'Medium', pattern: 'Backtracking + skip duplicates', chapter: 'recursion',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>Like Subsets, but the list <b>may contain repeats</b>. Return every <b>different</b> subset, with no duplicates in the answer.</p>
<p>Example: <code>[1, 2, 2]</code> → <code>[ ], [1], [1,2], [1,2,2], [2], [2,2]</code>. Six subsets, not 8: picking "the first 2" or "the second 2" gives the same group.</p>`,
        visual(stage) {
          const all = [[], [1], [1, 2], [1, 2, 2], [2], [2, 2]];
          DSA.scene(stage, {
            speed: 800,
            build: () => all.map((_, k) => ({ items: all.slice(0, k + 1).map(fmt), marks: { [k]: 'found' }, msg: k === all.length - 1 ? 'Only <b>6</b> different subsets.' : `Subset: ${fmt(all[k])}` })),
            view: (b) => chipsView(b),
          });
        },
      },
      {
        title: 'The slow way: make all 2ⁿ, then remove copies', tag: 'Idea',
        text: `<p>Run the plain Subsets solution, sort each subset, and put them in a <code>set</code> to drop copies.</p>
<p>That still builds all 2ⁿ subsets, many of them twice, and the set adds extra cost to compare whole lists.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1200,
            build: () => [
              { items: ['[ ]', '[1]', '[1,2a]', '[1,2a,2b]', '[1,2b]', '[2a]', '[2a,2b]', '[2b]'], marks: { 4: 'no', 7: 'no' }, msg: 'Plain subsets of [1, 2a, 2b]: [1,2b] repeats [1,2a] and [2b] repeats [2a].' },
              { items: ['[ ]', '[1]', '[1,2]', '[1,2,2]', '[2]', '[2,2]'], marks: Object.fromEntries([0, 1, 2, 3, 4, 5].map((i) => [i, 'done'])), msg: 'After removing copies: 6 left. The two red ones were wasted work.' },
            ],
            view: (b) => chipsView(b),
          });
        },
      },
      {
        title: 'The key idea: sort, then skip twins at the same level', tag: 'Analogy',
        text: `<p>Same trick as Combination Sum II. Sort so equal numbers are neighbours. At one level of the tree, try each <b>value</b> only once: if <code>nums[i] == nums[i − 1]</code> and i is not the first choice at this level, skip it.</p>
<p>Going <b>deeper</b> may still use the twin, which is how <code>[2,2]</code> appears.</p>`,
        visual(stage) {
          DSA.scene(stage, { speed: 800, vizClass: 'tall', build: () => sbFrames([1, 2, 2], true), view: btView({ top: arrTop('nums (sorted)') }) });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>The Subsets pattern plus one line:</p>
<p><code>if (i &gt; start &amp;&amp; nums[i] == nums[i − 1]) continue;</code></p>
<p>Watch for red array cells: those are twins skipped at that level.</p>`,
        visual(stage) {
          V.player(stage, {
            code: S2_CODE, codeTitle: 'subsets_2.cpp', vizClass: 'tall', speed: 750,
            inputs: [{ name: 'nums', label: 'nums', value: '2, 1, 2' }],
            hint: 'Up to 4 numbers. Use repeats to see the skipping!',
            parse: (v) => ({ nums: V.parseNums(v.nums, { max: 4, lo: -9, hi: 20 }) }),
            build: (d) => sbFrames(d.nums, true),
            view: btView({ top: arrTop('nums (sorted)') }),
            legend: [['active', 'current node / choice'], ['cmp', 'on the current path'], ['done', 'saved subset'], ['no', 'twin skipped']],
            random: () => ({ nums: V.randInts(4, 1, 3).join(', ') }),
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'How many different subsets does [2, 2, 2] have?', options: ['3', '4', '8', '6'], answer: 1, why: '[ ], [2], [2,2], [2,2,2]: you can only choose how many 2s to take (0 to 3).' },
          { q: 'Which step makes the skip check work?', options: ['Using a set', 'Sorting the list first', 'Recursing with start + 1', 'Popping the path'], answer: 1, why: 'Sorting puts twins next to each other, so comparing with nums[i − 1] finds them.' },
          { q: 'Time complexity in the worst case?', options: ['O(n)', 'O(n log n)', 'O(n · 2ⁿ)', 'O(n!)'], answer: 2, why: 'With no repeats it is exactly Subsets: 2ⁿ subsets, O(n) each to copy.' },
        ],
      },
    ],
  });

  /* ===================== 6. Word Search ===================== */
  const WS_CODE = `
bool dfs(vector<vector<char>>& b, string& w, int r, int c, int k) {
    if (k == w.size()) return true;                      // matched every letter
    if (r < 0 || c < 0 || r >= b.size() || c >= b[0].size()) return false;
    if (b[r][c] != w[k]) return false;                   // wrong letter (or used)
    char saved = b[r][c];
    b[r][c] = '#';                                       // mark: in the path
    bool found = dfs(b, w, r + 1, c, k + 1) || dfs(b, w, r - 1, c, k + 1) ||
                 dfs(b, w, r, c + 1, k + 1) || dfs(b, w, r, c - 1, k + 1);
    b[r][c] = saved;                                     // un-mark (backtrack)
    return found;
}

bool exist(vector<vector<char>>& b, string w) {
    for (int r = 0; r < b.size(); r++)
        for (int c = 0; c < b[0].size(); c++)
            if (dfs(b, w, r, c, 0)) return true;         // try every start
    return false;
}`;
  const WS = lineOf(WS_CODE);
  function parseGrid(str) {
    const rows = String(str).toUpperCase().split(/[\s,]+/).filter(Boolean);
    if (!rows.length) throw new Error('Please type the grid rows, like "ABC, DEF".');
    if (rows.length > 4) throw new Error('Please use at most 4 rows.');
    if (!rows.every((r) => /^[A-Z]+$/.test(r))) throw new Error('Rows should contain letters only, separated by commas.');
    if (!rows.every((r) => r.length === rows[0].length)) throw new Error('Every row must have the same length.');
    if (rows[0].length > 4) throw new Error('Please use at most 4 letters per row.');
    return rows.map((r) => r.split(''));
  }
  function wsFrames(grid, word) {
    const F = [], b = grid.map((r) => r.slice()), R = b.length, C = b[0].length;
    const T = mkTree('•', null, 60), path = [];
    let ans = false;
    const fr = (msg, line, x) => {
      x = x || {};
      const gm = {};
      path.forEach(([r, c], i) => (gm[r + ',' + c] = i === path.length - 1 ? 'active' : 'cmp'));
      Object.assign(gm, x.gm || {});
      const k = x.k == null ? path.length : x.k;
      const wm = {};
      for (let j = 0; j < word.length; j++) if (j < path.length) wm[j] = 'done';
      if (x.wk != null && x.wk < word.length) wm[x.wk] = x.wcls || 'active';
      if (F.length > 420) throw new Error('This word makes too many paths to animate. Try a shorter word or a different grid.');
      F.push(Object.assign(T.snap(x.over), { grid: grid.map((row) => row.slice()), gmk: gm, arr: word.split(''), amk: wm, aptr: k < word.length ? { k } : {}, path: path.map(([r, c]) => grid[r][c]), res: x.res || [], rmk: x.rmk, vars: Object.assign({ k }, x.rc ? { '(r, c)': x.rc } : {}), line, msg }, x.extra));
    };
    fr(`Look for <b>${word}</b>. Letters must be neighbours (up, down, left, right) and each cell may be used once.`, WS('bool exist'));
    function dfs(r, c, k) {
      if (k === word.length) { fr(`All ${word.length} letters matched! Return <b>true</b>.`, WS('if (k == w.size())'), { k }); return true; }
      if (r < 0 || c < 0 || r >= R || c >= C) return false;
      if (b[r][c] !== word[k]) {
        const used = b[r][c] === '#';
        fr(used ? `(${r}, ${c}) is already in our path. A cell can't be used twice.` : `(${r}, ${c}) is <b>${b[r][c]}</b>, but we need <b>${word[k]}</b>. Dead end.`, WS('if (b[r][c] != w[k])'), { k, wk: k, wcls: 'no', rc: `(${r}, ${c})`, gm: used ? {} : { [r + ',' + c]: 'no' } });
        return false;
      }
      path.push([r, c]);
      T.add(word[k], `${r},${c}`);
      b[r][c] = '#';
      fr(`(${r}, ${c}) is <b>${word[k]}</b>, which matches letter ${k + 1}. Mark it used and try its neighbours for the next letter.`, WS("b[r][c] = '#'"), { k, wk: k, rc: `(${r}, ${c})` });
      const found = dfs(r + 1, c, k + 1) || dfs(r - 1, c, k + 1) || dfs(r, c + 1, k + 1) || dfs(r, c - 1, k + 1);
      b[r][c] = word[k];
      if (!found) {
        fr(`No neighbour of (${r}, ${c}) continues the word. Un-mark it and step back.`, WS('b[r][c] = saved'), { k, rc: `(${r}, ${c})` });
        path.pop();
        T.up(false);
      }
      return found;
    }
    outer: for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
      if (dfs(r, c, 0)) { ans = true; break outer; }
    }
    if (ans) {
      const gm = {}; path.forEach(([r, c]) => (gm[r + ',' + c] = 'done'));
      const over = {}; T.stack.forEach((id) => (over[id] = 'done'));
      fr(`Found <b>${word}</b>! exist() returns <b>true</b>.`, WS('if (dfs(b, w, r, c, 0)) return true'), { gm, over, res: ['true'], rmk: { 0: 'found' }, k: word.length, extra: { wait: 1.8 } });
    } else fr(`Every start cell was tried and none spelled <b>${word}</b>. Return <b>false</b>.`, WS('    return false;'), { res: ['false'], rmk: { 0: 'no' }, over: { r: 'no' }, k: 0, extra: { wait: 1.8 } });
    return F;
  }
  const wsTop = { make: (el) => combo(el, [
    { title: 'grid', make: (e2) => V.gridView(e2), map: (f) => ({ grid: f.grid, marks: f.gmk }) },
    { title: 'word', make: (e2) => V.arrayView(e2, { cellW: 38, gap: 5 }), map: (f) => ({ arr: f.arr, marks: f.amk, ptrs: f.aptr }) },
  ], 'row') };

  DSA.problem({
    slug: 'word-search', cat: 'backtracking', n: 6,
    title: 'Word Search', diff: 'Medium', pattern: 'Backtracking on a grid', chapter: 'recursion',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>You get a grid of letters and a word. Can you spell the word by moving between <b>neighbouring cells</b> (up, down, left, right), using each cell <b>at most once</b>?</p>
<p>Example: in the grid below, <b>CAT</b> can be traced. <b>TACT</b> cannot, because it would need the same T twice.</p>`,
        visual(stage) {
          const g = [['C', 'A', 'B'], ['D', 'T', 'E'], ['F', 'G', 'H']];
          DSA.scene(stage, {
            build: () => [
              { grid: g, msg: 'Can we trace <b>CAT</b>?' },
              { grid: g, marks: { '0,0': 'done' }, msg: 'C at the top-left…' },
              { grid: g, marks: { '0,0': 'done', '0,1': 'done' }, msg: '…A to its right…' },
              { grid: g, marks: { '0,0': 'done', '0,1': 'done', '1,1': 'done' }, msg: '…T just below. Yes: return <b>true</b>.' },
            ],
            view: (b) => V.gridView(b),
          });
        },
      },
      {
        title: 'The slow way: list every path, then compare', tag: 'Idea',
        text: `<p>From every cell, build every possible path as long as the word, then check if one spells it.</p>
<p>Each step has up to 4 directions, so each start has up to <b>4ᴸ</b> paths for a word of length L. Most of them go wrong at the very first letter, yet we would still build them to the end.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1300,
            build: () => [
              { items: ['start cells: 9'], msg: 'A 3×3 grid and a 4-letter word.' },
              { items: ['start cells: 9', 'paths each: up to 4⁴ = 256', 'total ≈ 2,304'], marks: { 2: 'no' }, msg: 'Thousands of paths, even though most break on letter 1 or 2.' },
            ],
            view: (b) => chipsView(b),
          });
        },
      },
      {
        title: 'The key idea: walk, mark, and step back at a wrong letter', tag: 'Analogy',
        text: `<p>Trace the word with your finger. If the next letter is not a neighbour, <b>lift your finger one step back</b> and try another direction. Leave a pebble on each cell you are standing on so you don't reuse it.</p>
<p>In code the "pebble" is writing <code>'#'</code> into the cell, and putting the letter back when we step back.</p>`,
        visual(stage) {
          DSA.scene(stage, { speed: 900, vizClass: 'tall', build: () => wsFrames(parseGrid('CAB, ATE, FGH'), 'CATE'), view: btView({ top: wsTop, pathTitle: 'letters traced', resTitle: 'answer', tree: { minLeaves: 4 } }) });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>Try every cell as a start. <code>dfs(r, c, k)</code> checks cell (r, c) against letter k:</p>
<ol><li>Off the grid or the wrong letter → false.</li><li>Otherwise mark the cell, try the 4 neighbours for letter k + 1, then un-mark it.</li></ol>
<p>The tree shows only cells that matched; red ones were dead ends.</p>`,
        visual(stage) {
          V.player(stage, {
            code: WS_CODE, codeTitle: 'word_search.cpp', vizClass: 'tall', speed: 800,
            inputs: [{ name: 'g', label: 'grid rows', value: 'ABCE, SFCS, ADEE' }, { name: 'w', label: 'word', value: 'SEE', small: true }],
            hint: 'Up to 4 rows of up to 4 letters, separated by commas. Word up to 6 letters.',
            parse: (v) => {
              const grid = parseGrid(v.g);
              const w = v.w.trim().toUpperCase();
              if (!/^[A-Z]{1,6}$/.test(w)) throw new Error('The word should be 1 to 6 letters.');
              wsFrames(grid, w);
              return { grid, w };
            },
            build: (d) => wsFrames(d.grid, d.w),
            view: btView({ top: wsTop, pathTitle: 'letters traced', resTitle: 'answer', tree: { minLeaves: 4 } }),
            legend: btLegend,
            random: () => {
              const L = 'ABCDE', g = [0, 1, 2].map(() => [0, 1, 2, 3].map(() => L[Math.floor(Math.random() * L.length)]));
              let r = Math.floor(Math.random() * 3), c = Math.floor(Math.random() * 4); const seen = new Set([r + ',' + c]); let w = g[r][c];
              for (let t = 0; t < 3; t++) { const opts = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, bb]) => [r + a, c + bb]).filter(([a, bb]) => a >= 0 && bb >= 0 && a < 3 && bb < 4 && !seen.has(a + ',' + bb)); if (!opts.length) break; [r, c] = opts[Math.floor(Math.random() * opts.length)]; seen.add(r + ',' + c); w += g[r][c]; }
              if (Math.random() < 0.3) w = w.slice(0, -1) + 'E';
              return { g: g.map((x) => x.join('')).join(', '), w };
            },
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'Why write \'#\' into the cell before exploring?', options: ['To save memory', 'So the same cell cannot be used twice in one path', 'To mark the answer', 'It is not needed'], answer: 1, why: '\'#\' never equals a letter, so the path cannot step back onto it. We restore the letter afterwards.' },
          { q: 'Rough time complexity for an R × C grid and word length L?', options: ['O(R · C)', 'O(R · C · 4ᴸ)', 'O(L²)', 'O(2^(R·C))'], answer: 1, why: 'Each of the R·C starts can branch up to 4 ways per letter (really 3 after the first step).' },
          { q: 'What happens if we forget to restore the letter after exploring?', options: ['Nothing', 'Later paths from other starts may wrongly see "#" and miss the word', 'It crashes', 'It becomes faster and still correct'], answer: 1, why: 'Un-choosing keeps the grid clean for every other path we try.' },
        ],
      },
    ],
  });

  /* ===================== 7. Palindrome Partitioning ===================== */
  const PP_CODE = `
vector<vector<string>> res;
vector<string> cur;

bool isPal(const string& s, int a, int b) {
    while (a < b) if (s[a++] != s[b--]) return false;
    return true;
}

void dfs(const string& s, int start) {
    if (start == s.size()) {              // the whole string is cut up
        res.push_back(cur);
        return;
    }
    for (int end = start; end < s.size(); end++) {
        if (!isPal(s, start, end)) continue;               // not a palindrome
        cur.push_back(s.substr(start, end - start + 1));   // choose this piece
        dfs(s, end + 1);                                   // cut the rest
        cur.pop_back();                                    // un-choose
    }
}

vector<vector<string>> partition(string s) {
    dfs(s, 0);
    return res;
}`;
  const PP = lineOf(PP_CODE);
  const isPal = (str) => str === str.split('').reverse().join('');
  function ppFrames(str) {
    const F = [], T = mkTree('•', null, 52), cur = [], res = [], arr = str.split('');
    const fr = (msg, line, x) => {
      x = x || {};
      const am = {};
      for (let j = 0; j < (x.start == null ? 0 : x.start); j++) am[j] = 'done';
      if (x.range) for (let j = x.range[0]; j <= x.range[1]; j++) am[j] = x.rcls || 'active';
      F.push(Object.assign(T.snap(x.over), { arr, amk: am, arange: x.range, aptr: x.start != null && x.start < arr.length ? { start: x.start } : {}, path: cur.map((p) => '"' + p + '"'), res: res.slice(), rmk: x.rmk, vars: Object.assign({ start: x.start == null ? '—' : x.start }, x.end != null ? { end: x.end } : {}), line, msg }, x.extra));
    };
    fr(`Cut "<b>${str}</b>" into pieces that are all palindromes (read the same both ways).`, PP('dfs(s, 0);'), { start: 0 });
    (function dfs(start) {
      if (start === str.length) {
        res.push(cur.join('|'));
        fr(`Nothing left to cut. Every piece is a palindrome: save <b>${cur.join(' | ')}</b>.`, PP('res.push_back(cur)'), { start, rmk: lastRes(res), over: { [T.cur()]: 'found' } });
        return true;
      }
      let any = false;
      for (let end = start; end < str.length; end++) {
        const piece = str.slice(start, end + 1);
        if (!isPal(piece)) {
          fr(`Piece "<b>${piece}</b>" is not a palindrome. Skip it.`, PP('if (!isPal(s, start, end)) continue'), { start, end, range: [start, end], rcls: 'no' });
          continue;
        }
        cur.push(piece);
        T.add(piece);
        fr(`"<b>${piece}</b>" is a palindrome. Cut it off and handle the rest${end + 1 < str.length ? ' ("' + str.slice(end + 1) + '")' : ''}.`, PP('cur.push_back(s.substr'), { start, end, range: [start, end] });
        const ok = dfs(end + 1);
        any = any || ok;
        cur.pop();
        T.up(ok);
        fr(`Back up: glue "${piece}" back on and try a longer first piece.`, PP('cur.pop_back()'), { start, end });
      }
      return any;
    })(0);
    fr(`Done! <b>${res.length}</b> way${res.length === 1 ? '' : 's'} to cut "${str}".`, PP('return res;'), { over: { r: 'done' }, extra: { wait: 1.6 } });
    return F;
  }

  DSA.problem({
    slug: 'palindrome-partitioning', cat: 'backtracking', n: 7,
    title: 'Palindrome Partitioning', diff: 'Medium', pattern: 'Backtracking over cut positions', chapter: 'recursion',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>Cut a string into pieces so that <b>every piece is a palindrome</b> (reads the same forwards and backwards). Return <b>every</b> way to do it.</p>
<p>Example: <code>"aab"</code> → <code>a | a | b</code> and <code>aa | b</code>. (<code>"aab"</code> itself is not a palindrome.)</p>`,
        visual(stage) {
          DSA.scene(stage, {
            build: () => [
              { arr: ['a', 'a', 'b'], msg: 'The string "aab".' },
              { arr: ['a', 'a', 'b'], marks: { 0: 'done', 1: 'cmp', 2: 'done' }, msg: 'Cut 1: <b>a | a | b</b>. Each single letter is a palindrome.' },
              { arr: ['a', 'a', 'b'], marks: { 0: 'done', 1: 'done', 2: 'cmp' }, range: [0, 1], msg: 'Cut 2: <b>aa | b</b>. "aa" reads the same both ways.' },
            ],
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'The slow way: try every set of cuts', tag: 'Idea',
        text: `<p>Between each pair of neighbouring letters you either cut or don't. A string of length n has n − 1 gaps, so there are <b>2ⁿ⁻¹</b> ways to cut. Check every piece of every way.</p>
<p>It works, but it keeps going even after a piece is clearly not a palindrome.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1000,
            build() {
              const str = 'aab', F = [];
              for (let mask = 0; mask < 4; mask++) {
                const parts = []; let p = str[0];
                for (let j = 1; j < 3; j++) { if ((mask >> (j - 1)) & 1) { parts.push(p); p = str[j]; } else p += str[j]; }
                parts.push(p);
                const ok = parts.every(isPal);
                F.push({ items: parts, marks: Object.fromEntries(parts.map((x, i) => [i, isPal(x) ? 'done' : 'no'])), msg: `${parts.join(' | ')} → ${ok ? 'valid' : 'has a non-palindrome piece'}` });
              }
              return F;
            },
            view: (b) => chipsView(b),
          });
        },
      },
      {
        title: 'The key idea: choose the first piece, then solve the rest', tag: 'Analogy',
        text: `<p>Like cutting a ribbon: choose where the <b>first</b> piece ends. Only keep going if that piece is a palindrome. Then the rest of the ribbon is the same problem, just shorter.</p>
<p>Each level of the tree picks one piece. A path from the root to a leaf that uses up the whole string is one answer.</p>`,
        visual(stage) {
          DSA.scene(stage, { speed: 900, vizClass: 'tall', build: () => ppFrames('aab'), view: btView({ top: arrTop('the string'), resTitle: 'ways to cut' }) });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p><code>dfs(start)</code>: if <code>start</code> reached the end, save the pieces. Otherwise try every <code>end</code> from start onward: if <code>s[start..end]</code> is a palindrome, choose it, recurse from <code>end + 1</code>, then un-choose.</p>`,
        visual(stage) {
          V.player(stage, {
            code: PP_CODE, codeTitle: 'palindrome_partition.cpp', vizClass: 'tall', speed: 750,
            inputs: [{ name: 's', label: 's', value: 'aabb' }],
            hint: '1 to 6 lowercase letters.',
            parse: (v) => { const str = v.s.trim(); if (!/^[a-z]{1,6}$/.test(str)) throw new Error('Please type 1 to 6 lowercase letters.'); ppFrames(str); return { s: str }; },
            build: (d) => ppFrames(d.s),
            view: btView({ top: arrTop('the string'), resTitle: 'ways to cut' }),
            legend: [['active', 'current piece / node'], ['cmp', 'on the current path'], ['done', 'leads to an answer'], ['no', 'not a palindrome']],
            random: () => tryRandom(() => { const L = 'ab'; let t = ''; const n = 3 + Math.floor(Math.random() * 3); for (let i = 0; i < n; i++) t += L[Math.floor(Math.random() * 2)]; return { s: t }; }, (v) => ppFrames(v.s).length < 110),
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'How many ways can "aaa" be cut into palindromes?', options: ['1', '2', '3', '4'], answer: 3, why: 'a|a|a, a|aa, aa|a, aaa: every piece of only a\'s is a palindrome, so all 2² = 4 cuttings work.' },
          { q: 'Worst-case time complexity?', options: ['O(n²)', 'O(n · 2ⁿ)', 'O(n!)', 'O(n log n)'], answer: 1, why: 'Up to 2ⁿ⁻¹ cuttings, and checking/copying pieces costs O(n) each.' },
          { q: 'Which speed-up avoids re-checking the same piece many times?', options: ['A stack', 'Pre-computing a table isPal[i][j] (dynamic programming)', 'Sorting the string', 'Using a set'], answer: 1, why: 'A 2-D table filled once in O(n²) answers "is s[i..j] a palindrome?" in O(1).' },
        ],
      },
    ],
  });

  /* ===================== 8. Letter Combinations of a Phone Number ===================== */
  const LC_CODE = `
const vector<string> keys = {"", "", "abc", "def", "ghi",
                             "jkl", "mno", "pqrs", "tuv", "wxyz"};
vector<string> res;
string cur;

void dfs(const string& digits, int k) {
    if (k == digits.size()) {             // one letter per digit: done
        res.push_back(cur);
        return;
    }
    for (char ch : keys[digits[k] - '0']) {
        cur.push_back(ch);                // choose a letter for digit k
        dfs(digits, k + 1);               // move on to the next digit
        cur.pop_back();                   // un-choose
    }
}

vector<string> letterCombinations(string digits) {
    if (digits.empty()) return {};
    dfs(digits, 0);
    return res;
}`;
  const LC = lineOf(LC_CODE);
  const KEYS = ['', '', 'abc', 'def', 'ghi', 'jkl', 'mno', 'pqrs', 'tuv', 'wxyz'];
  function lcFrames(digits) {
    const F = [], T = mkTree('•', null, 52), res = [];
    let cur = '';
    const ds = digits.split('');
    if (ds.reduce((a, d) => a * KEYS[+d].length, 1) > 27) throw new Error('That makes too many combinations to draw. Use 2 digits, or 3 digits without 7 or 9.');
    const fr = (msg, line, x) => {
      x = x || {};
      const am = {};
      for (let j = 0; j < cur.length; j++) am[j] = 'done';
      if (x.k != null && x.k < ds.length) am[x.k] = 'active';
      F.push(Object.assign(T.snap(x.over), { arr: ds, amk: am, alab: Object.fromEntries(ds.map((d, j) => [j, KEYS[+d]])), aptr: x.k != null && x.k < ds.length ? { k: x.k } : {}, path: cur.split(''), res: res.slice(), rmk: x.rmk, vars: { k: x.k == null ? '—' : x.k, cur: '"' + cur + '"' }, line, msg }, x.extra));
    };
    fr(`Digits "<b>${digits}</b>". Each digit stands for a few letters, shown under it.`, LC('dfs(digits, 0);'), { k: 0 });
    (function dfs(k) {
      if (k === ds.length) {
        res.push(cur);
        fr(`One letter for every digit: save "<b>${cur}</b>".`, LC('res.push_back(cur)'), { k, rmk: lastRes(res), over: { [T.cur()]: 'found' } });
        return;
      }
      for (const ch of KEYS[+ds[k]]) {
        cur += ch;
        T.add(ch);
        fr(`Digit ${ds[k]} → try letter <b>${ch}</b>. So far: "${cur}".`, LC('cur.push_back(ch)'), { k });
        dfs(k + 1);
        cur = cur.slice(0, -1);
        T.up(true);
        fr(`Un-choose ${ch}.`, LC('cur.pop_back()'), { k });
      }
    })(0);
    fr(`Done! <b>${res.length}</b> combinations.`, LC('return res;'), { over: { r: 'done' }, extra: { wait: 1.6 } });
    return F;
  }

  DSA.problem({
    slug: 'phone-letter-combos', cat: 'backtracking', n: 8,
    title: 'Letter Combinations of a Phone Number', diff: 'Medium', pattern: 'Backtracking: one level per digit', chapter: 'recursion',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>On an old phone keypad, each digit from 2 to 9 has letters: 2 = abc, 3 = def, … 7 = pqrs, 9 = wxyz. Given a string of digits, return <b>every letter string</b> they could type, picking one letter per digit.</p>
<p>Example: <code>"23"</code> → ad, ae, af, bd, be, bf, cd, ce, cf (3 × 3 = 9).</p>`,
        visual(stage) {
          const all = ['ad', 'ae', 'af', 'bd', 'be', 'bf', 'cd', 'ce', 'cf'];
          DSA.scene(stage, {
            speed: 650,
            build: () => [{ items: ['2 → abc', '3 → def'], msg: 'Digit 2 gives a, b or c. Digit 3 gives d, e or f.' }].concat(all.map((_, k) => ({ items: all.slice(0, k + 1), marks: { [k]: 'found' }, msg: k === all.length - 1 ? 'All <b>9</b> combinations.' : `"${all[k]}"` }))),
            view: (b) => chipsView(b),
          });
        },
      },
      {
        title: 'The slow way: nested loops', tag: 'Idea',
        text: `<p>For 2 digits you can write 2 nested loops; for 3 digits, 3 loops. But the number of digits is only known when the program runs, so you can't write the right number of loops in advance.</p>
<p>The total work is fixed anyway: up to <b>4ⁿ</b> strings (digits 7 and 9 have 4 letters). We just need a way to make "n nested loops".</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1400,
            build: () => [
              { items: ['for a in "abc"', 'for b in "def"'], msg: 'Two digits: two loops. Fine.' },
              { items: ['for a in "abc"', 'for b in "def"', 'for c in "ghi"', 'for d in …?'], marks: { 3: 'no' }, msg: 'But how many loops for an unknown number of digits? Recursion makes one "loop" per level.' },
            ],
            view: (b) => chipsView(b),
          });
        },
      },
      {
        title: 'The key idea: one tree level per digit', tag: 'Analogy',
        text: `<p>It is like a combination lock with one wheel per digit. Spin the first wheel to each letter; for each one, spin the second wheel through its letters, and so on.</p>
<p>Recursion depth = number of digits, and each node branches into that digit's letters.</p>`,
        visual(stage) {
          DSA.scene(stage, { speed: 750, vizClass: 'tall', build: () => lcFrames('23'), view: btView({ top: arrTop('digits'), pathTitle: 'letters so far' }) });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p><code>dfs(k)</code>: if every digit has a letter, save the string. Otherwise loop over the letters of digit k: add one, call <code>dfs(k + 1)</code>, remove it.</p>`,
        visual(stage) {
          V.player(stage, {
            code: LC_CODE, codeTitle: 'phone_letters.cpp', vizClass: 'tall', speed: 650,
            inputs: [{ name: 'd', label: 'digits', value: '23' }],
            hint: '1 to 3 digits from 2 to 9 (e.g. 7 and 9 have 4 letters, so trees grow fast).',
            parse: (v) => { const d = v.d.replace(/[\s,]/g, ''); if (!/^[2-9]{1,3}$/.test(d)) throw new Error('Please type 1 to 3 digits, each from 2 to 9.'); lcFrames(d); return { d }; },
            build: (d) => lcFrames(d.d),
            view: btView({ top: arrTop('digits'), pathTitle: 'letters so far' }),
            legend: btLegend.slice(0, 3),
            random: () => tryRandom(() => { const n = 2 + (Math.random() < 0.3 ? 1 : 0); let t = ''; for (let i = 0; i < n; i++) t += 2 + Math.floor(Math.random() * 8); return { d: t }; }, (v) => { lcFrames(v.d); return true; }),
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'How many strings for "79"?', options: ['8', '12', '16', '7'], answer: 2, why: '7 → pqrs (4 letters), 9 → wxyz (4 letters): 4 × 4 = 16.' },
          { q: 'Time complexity for n digits?', options: ['O(n)', 'O(n²)', 'O(n · 4ⁿ)', 'O(n!)'], answer: 2, why: 'Up to 4ⁿ strings, each of length n to build or copy.' },
          { q: 'What should an empty input "" return?', options: ['[""]', 'An empty list', '["a"]', 'An error'], answer: 1, why: 'No digits means nothing was typed, so there are no combinations. That is why the code checks for empty first.' },
        ],
      },
    ],
  });

  /* ===================== 9. N-Queens ===================== */
  const NQ_CODE = `
vector<vector<string>> res;
vector<string> board;
vector<bool> col, d1, d2;     // columns and both diagonals under attack

void dfs(int r, int n) {
    if (r == n) {                         // a queen in every row!
        res.push_back(board);
        return;
    }
    for (int c = 0; c < n; c++) {
        if (col[c] || d1[r + c] || d2[r - c + n - 1]) continue;   // attacked
        board[r][c] = 'Q';                                         // place
        col[c] = d1[r + c] = d2[r - c + n - 1] = true;
        dfs(r + 1, n);                                             // next row
        board[r][c] = '.';                                         // remove
        col[c] = d1[r + c] = d2[r - c + n - 1] = false;
    }
}

vector<vector<string>> solveNQueens(int n) {
    board.assign(n, string(n, '.'));
    col.assign(n, false); d1.assign(2 * n, false); d2.assign(2 * n, false);
    dfs(0, n);
    return res;
}`;
  const NQ = lineOf(NQ_CODE);
  function nqFrames(n) {
    const F = [], T = mkTree('•', null, 70), q = [], res = [];
    const col = [], d1 = [], d2 = [];
    const fr = (msg, line, x) => {
      x = x || {};
      const grid = [], gm = {};
      for (let r = 0; r < n; r++) { const row = []; for (let c = 0; c < n; c++) row.push(q[r] === c ? '♛' : null); grid.push(row); }
      q.forEach((c, r) => (gm[r + ',' + c] = r === q.length - 1 && x.newQ ? 'active' : 'purple'));
      if (x.scan != null) for (let c = 0; c < n; c++) { const bad = col[c] || d1[x.scan + c] || d2[x.scan - c + n - 1]; gm[x.scan + ',' + c] = bad ? 'no' : 'cmp'; if (bad) grid[x.scan][c] = '×'; }
      if (x.allDone) q.forEach((c, r) => (gm[r + ',' + c] = 'done'));
      F.push(Object.assign(T.snap(x.over), { grid, gmk: gm, path: q.map((c, r) => `r${r}→c${c}`), res: res.slice(), rmk: x.rmk, vars: Object.assign({ row: x.r == null ? '—' : x.r }, x.c != null ? { col: x.c } : {}, { solutions: res.length }), line, msg }, x.extra));
    };
    fr(`Place ${n} queen${n === 1 ? '' : 's'} on a ${n}×${n} board, one row at a time, so that none attack each other.`, NQ('dfs(0, n);'), { r: 0 });
    (function dfs(r) {
      if (r === n) {
        res.push(fmt(q));
        fr(`Every row has a queen and none attack each other. Solution <b>#${res.length}</b>: columns ${fmt(q)}.`, NQ('res.push_back(board)'), { r, rmk: lastRes(res), allDone: true, over: { [T.cur()]: 'found' } });
        return true;
      }
      const safe = [];
      for (let c = 0; c < n; c++) if (!(col[c] || d1[r + c] || d2[r - c + n - 1])) safe.push(c);
      fr(safe.length ? `Row ${r}: red × squares are attacked by a queen above (same column or diagonal). Safe columns: <b>${safe.join(', ')}</b>.` : `Row ${r}: every square is attacked. <b>Dead end</b>, so go back up.`, NQ('continue;   // attacked') , { r, scan: r });
      let any = false;
      safe.forEach((c) => {
        q.push(c); col[c] = d1[r + c] = d2[r - c + n - 1] = true;
        T.add('c' + c);
        fr(`Place a queen at row ${r}, column ${c}.`, NQ("board[r][c] = 'Q'"), { r, c, newQ: true });
        const ok = dfs(r + 1);
        any = any || ok;
        q.pop(); col[c] = d1[r + c] = d2[r - c + n - 1] = false;
        T.up(ok);
        fr(`Remove the queen from row ${r}, column ${c} and try the next safe column.`, NQ("board[r][c] = '.'"), { r, c });
      });
      return any;
    })(0);
    fr(`Done! <b>${res.length}</b> solution${res.length === 1 ? '' : 's'} for n = ${n}.`, NQ('return res;'), { over: { r: res.length ? 'done' : 'no' }, extra: { wait: 1.8 } });
    return F;
  }
  const nqTop = { title: 'board', make: (el) => V.gridView(el), map: (f) => ({ grid: f.grid, marks: f.gmk }) };

  DSA.problem({
    slug: 'n-queens', cat: 'backtracking', n: 9,
    title: 'N-Queens', diff: 'Hard', pattern: 'Backtracking row by row + attack sets', chapter: 'recursion',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>Place <b>n queens</b> on an n × n chessboard so that <b>no two attack each other</b>. A queen attacks along its row, its column and both diagonals. Return every valid board.</p>
<p>Example: for n = 4 there are exactly <b>2</b> solutions. Queens in columns <code>[1, 3, 0, 2]</code> (row by row) is one of them.</p>`,
        visual(stage) {
          const board = (qs) => [0, 1, 2, 3].map((r) => [0, 1, 2, 3].map((c) => (qs[r] === c ? '♛' : null)));
          const mk = (qs, cls) => Object.fromEntries(qs.map((c, r) => [r + ',' + c, cls]));
          DSA.scene(stage, {
            build: () => [
              { grid: board([0, 1]), marks: mk([0, 1], 'no'), msg: 'Queens at (0,0) and (1,1) share a diagonal: they attack.' },
              { grid: board([1, 3, 0, 2]), marks: mk([1, 3, 0, 2], 'done'), msg: 'Solution 1: columns [1, 3, 0, 2]. No row, column or diagonal is shared.' },
              { grid: board([2, 0, 3, 1]), marks: mk([2, 0, 3, 1], 'done'), msg: 'Solution 2: columns [2, 0, 3, 1] (the mirror image).' },
            ],
            view: (b) => V.gridView(b),
          });
        },
      },
      {
        title: 'The slow way: try every placement', tag: 'Idea',
        text: `<p>Choose any n squares out of n² for the queens and check each choice. For n = 4 that is 1,820 choices; for n = 8, over <b>4 billion</b>.</p>
<p>Even "one queen per row" without checking until the end gives nⁿ boards: 16 million for n = 8.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1300,
            build: () => [
              { items: ['n = 4', 'any 4 squares: 1,820', 'one per row: 256'], msg: 'Small board, already hundreds of boards to check.' },
              { items: ['n = 8', 'any 8 squares: 4,426,165,368', 'one per row: 16,777,216'], marks: { 1: 'no', 2: 'no' }, msg: 'n = 8 explodes. We must stop bad boards early.' },
            ],
            view: (b) => chipsView(b),
          });
        },
      },
      {
        title: 'The key idea: one row at a time, skip attacked squares', tag: 'Analogy',
        text: `<p>Seat guests at a dinner where some pairs can't sit near each other: seat one guest per row, and as soon as nobody fits in a row, <b>go back</b> and move the previous guest.</p>
<p>Three boolean arrays remember which <b>columns</b>, <b>↘ diagonals</b> (r − c is constant) and <b>↙ diagonals</b> (r + c is constant) are taken. Checking a square is then <b>O(1)</b>.</p>`,
        visual(stage) {
          DSA.scene(stage, { speed: 900, vizClass: 'tall', build: () => nqFrames(4), view: btView({ top: nqTop, pathTitle: 'queens placed', resTitle: 'solutions (column per row)', treeTitle: 'decision tree (each level = one row)' }) });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p><code>dfs(r)</code> places a queen in row r:</p>
<ol><li>If r == n, every row has a queen: save the board.</li><li>Otherwise try each column c that is not attacked: place, mark its column and diagonals, call <code>dfs(r + 1)</code>, then remove and un-mark.</li></ol>
<p>Tree nodes show the chosen column (c0, c1, …) for each row.</p>`,
        visual(stage) {
          V.player(stage, {
            code: NQ_CODE, codeTitle: 'n_queens.cpp', vizClass: 'tall', speed: 750,
            inputs: [{ name: 'n', label: 'n', value: '4', small: true, numeric: true }],
            hint: 'n from 1 to 5 (n = 5 has 10 solutions and a big tree).',
            parse: (v) => ({ n: V.parseInt1(v.n, 'n', 1, 5) }),
            build: (d) => nqFrames(d.n),
            view: btView({ top: nqTop, pathTitle: 'queens placed', resTitle: 'solutions (column per row)', treeTitle: 'decision tree (each level = one row)' }),
            legend: [['purple', 'queen'], ['no', 'attacked square / dead end'], ['cmp', 'safe square / on the path'], ['done', 'solution']],
            random: () => ({ n: String(4 + Math.floor(Math.random() * 2)) }),
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'Two queens at (r1, c1) and (r2, c2) share a ↘ diagonal when…', options: ['r1 + c1 == r2 + c2', 'r1 − c1 == r2 − c2', 'r1 == c2', 'c1 == c2'], answer: 1, why: 'Moving down-right adds 1 to both r and c, so r − c stays the same. (r + c stays the same on the ↙ diagonal.)' },
          { q: 'Why place exactly one queen per row?', options: ['It looks nicer', 'Two queens in one row would attack, so each row must hold exactly one', 'It is a rule of chess', 'To use less memory only'], answer: 1, why: 'This removes a whole kind of attack for free and shrinks the search enormously.' },
          { q: 'Rough time complexity?', options: ['O(n)', 'O(n²)', 'O(n!)', 'O(2ⁿ)'], answer: 2, why: 'Row 0 has n choices, row 1 at most n − 1, and so on: about n! paths (pruning makes it much smaller in practice).' },
        ],
      },
    ],
  });

  // exported for quick tests in node
  DSA.lib = DSA.lib || {};
  DSA.lib.backtracking = { sbFrames, csFrames, pmFrames, wsFrames, ppFrames, lcFrames, nqFrames, parseGrid };
})();
