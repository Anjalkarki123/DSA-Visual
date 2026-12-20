/* Practice — 1-D dynamic programming
   Each DSA.problem() is one small lesson: problem → slow way → key idea → watch it run → check yourself.
   Problem statements and explanations are written in our own words.
   For DP problems the input and the dp array are drawn one above the other; while a box is filled,
   the boxes it depends on are highlighted. */
(function () {
  const h = V.h;

  /* ---------- small local helpers ---------- */
  const S = (v) => (v === Infinity ? '∞' : v === true ? 'T' : v === false ? 'F' : v == null ? '' : v);
  const show = (a) => a.map(S);
  const fill = (n, fn) => { const m = {}; for (let k = 0; k < n; k++) { const c = fn(k); if (c) m[k] = c; } return m; };
  const rnd = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1));
  const randWord = (n, letters) => Array.from({ length: n }, () => letters[Math.floor(Math.random() * letters.length)]).join('');
  function parseWord(str, name, { min = 1, max = 12, re = /^[a-z]+$/, what = 'lowercase letters a–z' } = {}) {
    const t = String(str).trim();
    if (t.length < min) throw new Error(`Please type at least ${min} character${min > 1 ? 's' : ''} for ${name}.`);
    if (t.length > max) throw new Error(`Please keep ${name} to at most ${max} characters so it fits on screen.`);
    if (!re.test(t)) throw new Error(`Please use only ${what} in ${name}.`);
    return t;
  }

  // Several array rows stacked (e.g. the input on top, dp below).
  // parts: [{key, title, opts}] — frame f[key] is a normal arrayView frame (arr, marks, ptrs, labels, range, title).
  function rows(box, parts) {
    const wrap = h('div', { style: { display: 'flex', flexDirection: 'column', gap: '2px', width: '100%', alignItems: 'center' } });
    box.appendChild(wrap);
    const vs = parts.map((p) => {
      const cap = h('div', { class: 'small muted', style: { fontWeight: '700', marginTop: '4px' } }, p.title || '');
      const el = h('div', { style: { display: 'flex', justifyContent: 'center', width: '100%' } });
      wrap.append(cap, el);
      return { p, cap, el, v: p.make ? p.make(el) : V.arrayView(el, p.opts || {}), src: null, cache: null };
    });
    return {
      update(f, i, all) {
        vs.forEach((x) => {
          if (all !== x.src) { x.src = all; x.cache = all ? all.map((fr) => fr[x.p.key] || {}) : null; }
          const sub = f[x.p.key] || {};
          x.cap.innerHTML = sub.title || x.p.title || '';
          x.v.update(sub, i, x.cache);
        });
      },
    };
  }

  // A column of text lines. frame: lines [html], lm {i: cls}
  function linesView(box, opts = {}) {
    const wrap = h('div', { style: { display: 'flex', flexDirection: 'column', gap: '6px', width: '100%', maxWidth: (opts.maxW || 420) + 'px', margin: '0 auto' } });
    box.appendChild(wrap);
    let els = [];
    return {
      update(f) {
        const lines = f.lines || [];
        while (els.length > lines.length) els.pop().remove();
        lines.forEach((t, i) => {
          let el = els[i];
          if (!el) {
            el = h('div', { class: 'fade-in', style: { fontFamily: 'var(--mono)', fontWeight: '700', fontSize: '15px', padding: '6px 12px', borderRadius: '10px', border: '2px solid var(--line)', background: 'var(--surface)', transition: 'background .3s, border-color .3s, opacity .3s' } });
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

  // A recursion call tree that appears one call at a time. Repeated calls are marked red.
  // kids(a) -> [left arg | null, right arg | null]; label(a) -> text in the node
  function callTreeFrames(rootArg, kids, label, what) {
    let id = 0;
    const order = [];
    (function mk(a) {
      const nd = { id: 't' + id++, v: label(a), l: null, r: null };
      order.push(nd);
      const ks = kids(a);
      if (ks[0] != null) nd.l = mk(ks[0]);
      if (ks[1] != null) nd.r = mk(ks[1]);
      return nd;
    })(rootArg);
    const root = order[0];
    const shown = new Set(), seen = new Set(), marks = {};
    const cut = (nd) => (nd && shown.has(nd.id) ? { id: nd.id, v: nd.v, l: cut(nd.l), r: cut(nd.r) } : null);
    const F = [];
    let repeats = 0;
    order.forEach((nd, k) => {
      shown.add(nd.id);
      const dup = seen.has(nd.v);
      seen.add(nd.v);
      if (dup) repeats++;
      Object.keys(marks).forEach((q) => { if (marks[q] === 'active') marks[q] = 'done'; });
      marks[nd.id] = dup ? 'no' : 'active';
      F.push({ tree: cut(root), marks: Object.assign({}, marks), vars: { calls: k + 1, repeated: repeats }, msg: dup ? `${nd.v} again! We already solved this one, but plain recursion <b>solves it again</b>.` : `Call ${nd.v}.`, wait: 0.55 });
    });
    F.push({ tree: cut(root), marks: Object.assign({}, marks), vars: { calls: order.length, repeated: repeats }, msg: `${order.length} calls, and <b>${repeats}</b> of them were repeats (red). ${what || 'It grows exponentially as the input gets bigger.'}`, wait: 3 });
    return F;
  }

  /* ===================== 1. Climbing Stairs ===================== */
  const CLIMB_CODE = `
int climbStairs(int n) {
    vector<int> dp(n + 1);
    dp[0] = 1;                  // standing on the ground: 1 way
    dp[1] = 1;                  // one small step
    for (int i = 2; i <= n; i++) {
        dp[i] = dp[i - 1] + dp[i - 2];  // last move: 1 step or 2 steps
    }
    return dp[n];
}`;
  function climbFrames(n) {
    const F = [], dp = Array(n + 1).fill(null);
    const T = 'dp[i] = number of ways to stand on step i';
    const fr = (o) => Object.assign({ d: Object.assign({ arr: show(dp), title: T }, o.d) }, o);
    F.push(fr({ line: 2, vars: { n }, msg: `Make <b>${n + 1}</b> boxes, one for each step 0..${n}. Box i will hold how many ways reach step i.` }));
    dp[0] = 1;
    F.push(fr({ d: { marks: { 0: 'active' } }, line: 3, vars: { n }, msg: 'Step 0 is the ground. There is exactly <b>1</b> way to be there: do nothing.' }));
    if (n >= 1) {
      dp[1] = 1;
      F.push(fr({ d: { marks: { 0: 'done', 1: 'active' } }, line: 4, vars: { n }, msg: 'Step 1: only one way, a single small step. dp[1] = <b>1</b>.' }));
    }
    for (let i = 2; i <= n; i++) {
      const m = fill(i, () => 'done');
      F.push(fr({ d: { arr: show(dp), marks: Object.assign({}, m, { [i - 1]: 'cmp', [i - 2]: 'cmp', [i]: 'active' }), ptrs: { i } }, line: 5, vars: { i, 'dp[i-1]': dp[i - 1], 'dp[i-2]': dp[i - 2] }, msg: `To land on step ${i}, the last move came from step <b>${i - 1}</b> (1 step) or step <b>${i - 2}</b> (2 steps).` }));
      dp[i] = dp[i - 1] + dp[i - 2];
      F.push(fr({ d: { arr: show(dp), marks: Object.assign({}, m, { [i - 1]: 'cmp', [i - 2]: 'cmp', [i]: 'done' }), ptrs: { i } }, line: 6, vars: { i, 'dp[i]': dp[i] }, msg: `dp[${i}] = ${dp[i - 1]} + ${dp[i - 2]} = <b>${dp[i]}</b>.` }));
    }
    const m = fill(n + 1, () => 'done'); m[n] = 'found';
    F.push(fr({ d: { arr: show(dp), marks: m, ptrsUp: { ans: n } }, line: 8, vars: { answer: dp[n] }, msg: `There are <b>${dp[n]}</b> different ways to climb ${n} step${n > 1 ? 's' : ''}. 🎉`, wait: 2.5 }));
    return F;
  }

  DSA.problem({
    slug: 'climbing-stairs', cat: 'dp-1d', n: 1,
    title: 'Climbing Stairs', diff: 'Easy', pattern: 'DP: sum of the two previous answers', chapter: 'dynamic-programming',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>A staircase has <b>n</b> steps. Each move you climb <b>1 step or 2 steps</b>. In how many different orders can you reach the top?</p>
<p>Example: n = 4 → <b>5</b> ways: 1+1+1+1, 1+1+2, 1+2+1, 2+1+1, 2+2.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1300,
            build: () => [
              { lines: ['n = 4 steps. Moves: 1 or 2.'], lm: { 0: 'active' }, msg: 'How many orders of moves reach step 4?' },
              { lines: ['n = 4 steps. Moves: 1 or 2.', '1 + 1 + 1 + 1'], lm: { 1: 'done' }, msg: 'Only small steps.' },
              { lines: ['n = 4 steps. Moves: 1 or 2.', '1 + 1 + 1 + 1', '1 + 1 + 2', '1 + 2 + 1', '2 + 1 + 1'], lm: { 1: 'done', 2: 'done', 3: 'done', 4: 'done' }, msg: 'One big step somewhere: 3 ways.' },
              { lines: ['n = 4 steps. Moves: 1 or 2.', '1 + 1 + 1 + 1', '1 + 1 + 2', '1 + 2 + 1', '2 + 1 + 1', '2 + 2'], lm: { 1: 'done', 2: 'done', 3: 'done', 4: 'done', 5: 'done' }, msg: 'Two big steps. Total: <b>5</b> ways.' },
            ],
            view: (b) => linesView(b),
          });
        },
      },
      {
        title: 'The slow way: try every path', tag: 'Idea',
        text: `<p>Write a recursive function: <code>ways(n) = ways(n-1) + ways(n-2)</code>, stopping at steps 0 and 1.</p>
<p>It's correct, but it <b>solves the same question again and again</b>. Each call makes two more, so the time is about <b>O(2ⁿ)</b>.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 900,
            build: () => callTreeFrames(5, (k) => (k >= 2 ? [k - 1, k - 2] : [null, null]), (k) => 'w' + k, 'For n = 40 this would be hundreds of millions of calls.'),
            view: (b) => V.treeView(b, { width: 760, r: 18, maxWidth: 600, minDepth: 4 }),
            vizClass: 'tall',
          });
        },
      },
      {
        title: 'The key idea: build up from the bottom', tag: 'Analogy',
        text: `<p>Stand on step i and look back. Your <b>last move</b> was either a small step from i−1 or a big step from i−2. So:</p>
<p><b>ways to reach i = ways to reach i−1 + ways to reach i−2.</b></p>
<p>Fill a table from the ground up. Each box needs only the two boxes before it, which are already done. Each step is solved once → <b>O(n)</b>.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1200,
            build() {
              const F = [], dp = [1, 1, null, null, null, null];
              F.push({ arr: show(dp), marks: { 0: 'done', 1: 'done' }, msg: 'Start: 1 way to be on the ground, 1 way to reach step 1.' });
              for (let i = 2; i < 6; i++) {
                F.push({ arr: show(dp), marks: Object.assign(fill(i, () => 'done'), { [i - 1]: 'cmp', [i - 2]: 'cmp', [i]: 'active' }), ptrs: { i }, msg: `Step ${i} looks back at steps ${i - 1} and ${i - 2}.` });
                dp[i] = dp[i - 1] + dp[i - 2];
                F.push({ arr: show(dp), marks: Object.assign(fill(i, () => 'done'), { [i]: 'done' }), ptrs: { i }, msg: `${dp[i - 1]} + ${dp[i - 2]} = <b>${dp[i]}</b>.`, wait: 0.7 });
              }
              F.push({ arr: show(dp), marks: Object.assign(fill(6, () => 'done'), { 5: 'found' }), msg: 'These are the Fibonacci numbers! Each answer was computed <b>once</b>.' });
              return F;
            },
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>Make a table <code>dp</code> with n+1 boxes.</p>
<ol><li><code>dp[0] = dp[1] = 1</code>.</li><li>For i = 2..n: <code>dp[i] = dp[i-1] + dp[i-2]</code>.</li><li>Answer: <code>dp[n]</code>.</li></ol>
<p>The two orange boxes are the ones the new box is built from.</p>`,
        visual(stage) {
          V.player(stage, {
            code: CLIMB_CODE, codeTitle: 'climbing_stairs.cpp',
            inputs: [{ name: 'n', label: 'n', value: '6', small: true, numeric: true }],
            hint: 'Pick n from 1 to 14.',
            parse: (v) => ({ n: V.parseInt1(v.n, 'n', 1, 14) }),
            build: (d) => climbFrames(d.n),
            view: (b) => rows(b, [{ key: 'd' }]),
            legend: [['active', 'filling now'], ['cmp', 'boxes it uses'], ['done', 'already filled'], ['found', 'answer']],
            random: () => ({ n: String(rnd(3, 14)) }),
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'dp[4] = 5 and dp[5] = 8. What is dp[6]?', options: ['11', '13', '40', '6'], answer: 1, why: 'Ways to reach 6 = ways to reach 5 + ways to reach 4 = 8 + 5 = 13.' },
          { q: 'What are the time and extra space of the table solution?', options: ['O(2ⁿ) time, O(n) space', 'O(n) time, O(n) space', 'O(n²) time, O(1) space', 'O(log n) time, O(1) space'], answer: 1, why: 'One loop over n boxes, and the table has n+1 boxes.' },
          { q: 'How can you get O(1) extra space?', options: ['Sort first', 'Keep only the last two answers in two variables', 'Use a hash map', 'It is impossible'], answer: 1, why: 'Each box needs only the two before it, so two variables that slide forward are enough.' },
        ],
      },
    ],
  });

  /* ===================== 2. Min Cost Climbing Stairs ===================== */
  const MINC_CODE = `
int minCostClimbingStairs(vector<int>& cost) {
    int n = cost.size();
    vector<int> dp(n + 1, 0);   // dp[i] = cheapest way to stand on step i
    // dp[0] = dp[1] = 0: you may start on step 0 or step 1 for free
    for (int i = 2; i <= n; i++) {
        int oneUp = dp[i - 1] + cost[i - 1];   // from i-1: pay it, step 1
        int twoUp = dp[i - 2] + cost[i - 2];   // from i-2: pay it, jump 2
        dp[i] = min(oneUp, twoUp);
    }
    return dp[n];               // n = the top, just past the last step
}`;
  function mincFrames(cost) {
    const n = cost.length, F = [], dp = Array(n + 1).fill(null);
    const topLab = () => ({ [n]: ['top', ''] });
    const fr = (o) => ({ a: Object.assign({ arr: cost.slice(), title: 'cost[i] = price to leave step i' }, o.a), d: Object.assign({ arr: show(dp), labels: topLab(), title: 'dp[i] = cheapest total to stand on step i' }, o.d), line: o.line, vars: o.vars, msg: o.msg, wait: o.wait });
    F.push(fr({ line: 3, vars: { n }, msg: `There are ${n} steps. The <b>top</b> is position ${n}, one past the last step.` }));
    dp[0] = 0; dp[1] = 0;
    F.push(fr({ d: { arr: show(dp), marks: { 0: 'active', 1: 'active' } }, line: 4, vars: { n }, msg: 'You may <b>start</b> on step 0 or step 1, so standing there costs <b>0</b>.' }));
    for (let i = 2; i <= n; i++) {
      const one = dp[i - 1] + cost[i - 1], two = dp[i - 2] + cost[i - 2];
      const dm = fill(i, () => 'done');
      F.push(fr({ a: { marks: { [i - 1]: 'cmp', [i - 2]: 'cmp' } }, d: { arr: show(dp), marks: Object.assign({}, dm, { [i - 1]: 'cmp', [i - 2]: 'cmp', [i]: 'active' }), ptrs: { i } }, line: [6, 7], vars: { i, oneUp: one, twoUp: two }, msg: `Reach ${i === n ? 'the top' : 'step ' + i}: from step ${i - 1} costs ${dp[i - 1]} + ${cost[i - 1]} = <b>${one}</b>; from step ${i - 2} costs ${dp[i - 2]} + ${cost[i - 2]} = <b>${two}</b>.` }));
      dp[i] = Math.min(one, two);
      const from = one <= two ? i - 1 : i - 2;
      F.push(fr({ a: { marks: { [from]: 'yes' } }, d: { arr: show(dp), marks: Object.assign({}, dm, { [from]: 'cmp', [i]: 'done' }), ptrs: { i } }, line: 8, vars: { i, 'dp[i]': dp[i] }, msg: `Take the cheaper one: dp[${i}] = <b>${dp[i]}</b> (coming from step ${from}).` }));
    }
    const m = fill(n + 1, () => 'done'); m[n] = 'found';
    F.push(fr({ d: { arr: show(dp), marks: m, ptrsUp: { ans: n } }, line: 10, vars: { answer: dp[n] }, msg: `The cheapest way to reach the top costs <b>${dp[n]}</b>. 🎉`, wait: 2.5 }));
    return F;
  }

  DSA.problem({
    slug: 'min-cost-stairs', cat: 'dp-1d', n: 2,
    title: 'Min Cost Climbing Stairs', diff: 'Easy', pattern: 'DP: cheaper of two ways in', chapter: 'dynamic-programming',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>Each step i has a price <code>cost[i]</code>. When you <b>leave</b> a step you pay its price, then climb 1 or 2 steps. You may start on step 0 or step 1. What is the <b>cheapest</b> way to get past the last step (the top)?</p>
<p>Example: <code>[6, 9, 12]</code> → <b>9</b>: start on step 1, pay 9, jump 2 to the top.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1500,
            build: () => [
              { arr: [6, 9, 12, '⭐'], marks: { 3: 'empty' }, msg: 'Three steps, then the top (⭐).' },
              { arr: [6, 9, 12, '⭐'], marks: { 0: 'active', 1: 'active', 3: 'empty' }, msg: 'You can start on step 0 or step 1 for free.' },
              { arr: [6, 9, 12, '⭐'], marks: { 1: 'found', 3: 'found' }, ptrs: { start: 1 }, msg: 'Start on step 1, pay <b>9</b>, jump 2 → top. Total <b>9</b>.' },
              { arr: [6, 9, 12, '⭐'], marks: { 0: 'no', 2: 'no', 3: 'empty' }, msg: 'Going 0 → 2 → top would cost 6 + 12 = 18. More expensive.' },
            ],
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'The slow way: try every route', tag: 'Idea',
        text: `<p>Recursion: <code>best(i) = min(best(i-1) + cost[i-1], best(i-2) + cost[i-2])</code>, with best(0) = best(1) = 0.</p>
<p>Without memory, the same best(k) is worked out many times, like Climbing Stairs: about <b>O(2ⁿ)</b>.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 900,
            build: () => callTreeFrames(5, (k) => (k >= 2 ? [k - 1, k - 2] : [null, null]), (k) => 'b' + k),
            view: (b) => V.treeView(b, { width: 760, r: 18, maxWidth: 600, minDepth: 4 }),
            vizClass: 'tall',
          });
        },
      },
      {
        title: 'The key idea: only two doors into each step', tag: 'Analogy',
        text: `<p>Think of each step as a room with <b>two doors</b>: one from the step just below, one from two below. Walking through a door costs the price of the room you leave.</p>
<p>If you already know the cheapest way into those two rooms, the cheapest way into this room is <b>the smaller of the two totals</b>. Fill from the bottom: <b>O(n)</b>.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1600,
            build: () => [
              { arr: [6, 9, 12, '?'], ptrs: { top: 3 }, marks: { 3: 'active' }, msg: 'How cheaply can we reach the top (index 3)?' },
              { arr: [6, 9, 12, '?'], marks: { 2: 'cmp', 3: 'active' }, msg: 'Door 1: from step 2. Reaching step 2 costs 6 (from step 0). Then pay 12 → <b>18</b>.' },
              { arr: [6, 9, 12, '?'], marks: { 1: 'cmp', 3: 'active' }, msg: 'Door 2: from step 1 (free to reach). Pay 9 → <b>9</b>.' },
              { arr: [6, 9, 12, 9], marks: { 1: 'yes', 3: 'found' }, msg: 'Keep the cheaper door: <b>9</b>.' },
            ],
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p><code>dp[i]</code> = cheapest total to stand on step i. The top is <code>dp[n]</code>.</p>
<ol><li><code>dp[0] = dp[1] = 0</code>.</li><li><code>dp[i] = min(dp[i-1] + cost[i-1], dp[i-2] + cost[i-2])</code>.</li></ol>
<p>Top row: the prices. Bottom row: the dp table filling up.</p>`,
        visual(stage) {
          V.player(stage, {
            code: MINC_CODE, codeTitle: 'min_cost_stairs.cpp',
            inputs: [{ name: 'cost', label: 'cost', value: '2, 9, 3, 1, 8, 2, 4' }],
            parse: (v) => ({ cost: V.parseNums(v.cost, { min: 2, max: 12, lo: 0, hi: 99 }) }),
            build: (d) => mincFrames(d.cost),
            view: (b) => rows(b, [{ key: 'a' }, { key: 'd' }]),
            legend: [['active', 'filling now'], ['cmp', 'the two ways in'], ['done', 'already filled'], ['found', 'answer']],
            random: () => ({ cost: V.randInts(rnd(4, 9), 1, 30).join(', ') }),
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Two quick questions.</p>',
        quiz: [
          { q: 'Why are dp[0] and dp[1] both 0?', options: ['Prices start at 0', 'You are allowed to start on either step for free', 'It is a C++ default', 'They are never used'], answer: 1, why: 'The rules let you begin on step 0 or step 1, so standing there has cost nothing yet.' },
          { q: 'Time and extra space of this table solution?', options: ['O(n) time, O(n) space (O(1) with two variables)', 'O(n²) time, O(n) space', 'O(2ⁿ) time, O(1) space', 'O(n log n) time, O(1) space'], answer: 0, why: 'One pass, two lookups per box. Since each box uses only the two before it, two variables are enough.' },
        ],
      },
    ],
  });

  /* ===================== 3. House Robber ===================== */
  const ROB_CODE = `
int rob(vector<int>& nums) {
    int n = nums.size();
    if (n == 1) return nums[0];
    vector<int> dp(n);          // dp[i] = most money from houses 0..i
    dp[0] = nums[0];
    dp[1] = max(nums[0], nums[1]);
    for (int i = 2; i < n; i++) {
        // skip house i, or rob it plus the best from two houses back
        dp[i] = max(dp[i - 1], dp[i - 2] + nums[i]);
    }
    return dp[n - 1];
}`;
  function robFrames(nums) {
    const n = nums.length, F = [], dp = Array(n).fill(null);
    const fr = (o) => ({ a: Object.assign({ arr: nums.slice(), title: 'nums[i] = money in house i' }, o.a), d: Object.assign({ arr: show(dp), title: 'dp[i] = most money using houses 0..i' }, o.d), line: o.line, vars: o.vars, msg: o.msg, wait: o.wait });
    F.push(fr({ line: 4, vars: { n }, msg: `${n} houses in a row. You can't rob two <b>next-door</b> houses.` }));
    if (n === 1) {
      dp[0] = nums[0];
      F.push(fr({ a: { marks: { 0: 'found' } }, d: { arr: show(dp), marks: { 0: 'found' } }, line: 3, vars: { answer: nums[0] }, msg: `Only one house: take it. Answer <b>${nums[0]}</b>.`, wait: 2 }));
      return F;
    }
    dp[0] = nums[0];
    F.push(fr({ a: { marks: { 0: 'active' } }, d: { arr: show(dp), marks: { 0: 'active' } }, line: 5, vars: { 'dp[0]': dp[0] }, msg: `With only house 0, take it: dp[0] = <b>${dp[0]}</b>.` }));
    dp[1] = Math.max(nums[0], nums[1]);
    F.push(fr({ a: { marks: { 0: 'cmp', 1: 'cmp' } }, d: { arr: show(dp), marks: { 0: 'done', 1: 'active' } }, line: 6, vars: { 'dp[1]': dp[1] }, msg: `With houses 0 and 1, take the richer one: max(${nums[0]}, ${nums[1]}) = <b>${dp[1]}</b>.` }));
    for (let i = 2; i < n; i++) {
      const skip = dp[i - 1], take = dp[i - 2] + nums[i];
      const dm = fill(i, () => 'done');
      F.push(fr({ a: { marks: { [i]: 'active' }, ptrs: { i } }, d: { arr: show(dp), marks: Object.assign({}, dm, { [i - 1]: 'cmp', [i - 2]: 'cmp', [i]: 'active' }), ptrs: { i } }, line: [9, 8], vars: { i, skip, rob: take }, msg: `House ${i} (${nums[i]}): <b>skip</b> it → keep dp[${i - 1}] = ${skip}. <b>Rob</b> it → dp[${i - 2}] + ${nums[i]} = ${take}.` }));
      dp[i] = Math.max(skip, take);
      F.push(fr({ a: { marks: { [i]: take > skip ? 'yes' : 'dim' }, ptrs: { i } }, d: { arr: show(dp), marks: Object.assign({}, dm, { [take > skip ? i - 2 : i - 1]: 'cmp', [i]: 'done' }), ptrs: { i } }, line: 9, vars: { i, 'dp[i]': dp[i] }, msg: take > skip ? `Robbing is better: dp[${i}] = <b>${dp[i]}</b>.` : `Skipping is ${take === skip ? 'just as good' : 'better'}: dp[${i}] = <b>${dp[i]}</b>.` }));
    }
    // walk back to show which houses were robbed
    const picked = [];
    for (let i = n - 1; i >= 0;) {
      if (i > 0 && dp[i] === dp[i - 1]) i--;
      else { picked.push(i); i -= 2; }
    }
    const am = fill(n, (k) => (picked.includes(k) ? 'found' : 'dim'));
    const m = fill(n, () => 'done'); m[n - 1] = 'found';
    F.push(fr({ a: { marks: am }, d: { arr: show(dp), marks: m, ptrsUp: { ans: n - 1 } }, line: 11, vars: { answer: dp[n - 1] }, msg: `Most money: <b>${dp[n - 1]}</b>, robbing houses ${picked.reverse().join(', ')} (green). 🎉`, wait: 2.5 }));
    return F;
  }

  DSA.problem({
    slug: 'house-robber', cat: 'dp-1d', n: 3,
    title: 'House Robber', diff: 'Medium', pattern: 'DP: take it or skip it', chapter: 'dynamic-programming',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>Houses stand in a row, each with some money. You may take money from any houses, but <b>never from two neighbours</b> (the alarm goes off). What's the <b>most</b> you can collect?</p>
<p>Example: <code>[3, 5, 6, 2, 9]</code> → <b>18</b> (houses 0, 2, 4: 3 + 6 + 9).</p>`,
        visual(stage) {
          DSA.scene(stage, {
            build: () => [
              { arr: [3, 5, 6, 2, 9], msg: 'Pick houses, no two side by side.' },
              { arr: [3, 5, 6, 2, 9], marks: { 1: 'cmp', 4: 'cmp' }, msg: '5 + 9 = 14. Allowed, but can we do better?' },
              { arr: [3, 5, 6, 2, 9], marks: { 1: 'no', 2: 'no' }, msg: '5 and 6 are neighbours: <b>not allowed</b>.' },
              { arr: [3, 5, 6, 2, 9], marks: { 0: 'found', 2: 'found', 4: 'found' }, msg: '3 + 6 + 9 = <b>18</b>. That is the best.' },
            ],
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'The slow way: try every choice', tag: 'Idea',
        text: `<p>For each house, branch on "rob" or "skip": <code>best(i) = max(best(i-1), nums[i] + best(i-2))</code>.</p>
<p>Plain recursion re-solves the same <code>best(k)</code> again and again → about <b>O(2ⁿ)</b>.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 900,
            build: () => callTreeFrames(4, (k) => (k >= 1 ? [k - 1, k >= 2 ? k - 2 : null] : [null, null]), (k) => 'b' + k),
            view: (b) => V.treeView(b, { width: 760, r: 18, maxWidth: 600, minDepth: 4 }),
            vizClass: 'tall',
          });
        },
      },
      {
        title: 'The key idea: one decision per house', tag: 'Analogy',
        text: `<p>Walk down the street with a notebook. At house i there are only two choices:</p>
<ul><li><b>Skip it</b>: you keep the best total up to the house before, dp[i−1].</li>
<li><b>Rob it</b>: you can't have robbed house i−1, so take dp[i−2] + nums[i].</li></ul>
<p><b>dp[i] = max(dp[i−1], dp[i−2] + nums[i])</b>. One pass → <b>O(n)</b>.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1600,
            build: () => [
              { a: { arr: [3, 5, 6, 2, 9], marks: { 2: 'active' } }, d: { arr: [3, 5, '?', '', ''], marks: { 2: 'active' } }, msg: 'At house 2 (money 6). dp so far: 3, 5.' },
              { a: { arr: [3, 5, 6, 2, 9], marks: { 2: 'dim' } }, d: { arr: [3, 5, '?', '', ''], marks: { 1: 'cmp', 2: 'active' } }, msg: 'Skip it: keep <b>5</b>.' },
              { a: { arr: [3, 5, 6, 2, 9], marks: { 2: 'yes' } }, d: { arr: [3, 5, '?', '', ''], marks: { 0: 'cmp', 2: 'active' } }, msg: 'Rob it: 3 + 6 = <b>9</b>.' },
              { a: { arr: [3, 5, 6, 2, 9], marks: { 2: 'yes' } }, d: { arr: [3, 5, 9, '', ''], marks: { 2: 'done' } }, msg: 'Keep the bigger: dp[2] = <b>9</b>. Move on.' },
            ],
            view: (b) => rows(b, [{ key: 'a', title: 'houses' }, { key: 'd', title: 'dp' }]),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>Top row: the houses. Bottom row: <code>dp[i]</code>, the most money from houses 0..i.</p>
<ol><li><code>dp[0] = nums[0]</code>, <code>dp[1] = max(nums[0], nums[1])</code>.</li><li><code>dp[i] = max(dp[i-1], dp[i-2] + nums[i])</code>.</li></ol>
<p>At the end we walk back to see which houses were robbed.</p>`,
        visual(stage) {
          V.player(stage, {
            code: ROB_CODE, codeTitle: 'house_robber.cpp',
            inputs: [{ name: 'nums', label: 'nums', value: '3, 5, 6, 2, 9, 4, 1' }],
            parse: (v) => ({ nums: V.parseNums(v.nums, { min: 1, max: 12, lo: 0, hi: 99 }) }),
            build: (d) => robFrames(d.nums),
            view: (b) => rows(b, [{ key: 'a' }, { key: 'd' }]),
            legend: [['active', 'deciding now'], ['cmp', 'boxes it uses'], ['done', 'already filled'], ['found', 'robbed / answer']],
            random: () => ({ nums: V.randInts(rnd(5, 10), 1, 20).join(', ') }),
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'dp[2] = 11, dp[3] = 11 and nums[4] = 6. What is dp[4]?', options: ['11', '17', '22', '6'], answer: 1, why: 'max(skip = dp[3] = 11, rob = dp[2] + 6 = 17) = 17.' },
          { q: 'Why does "rob house i" use dp[i-2] and not dp[i-1]?', options: ['dp[i-1] might include house i-1, a neighbour', 'dp[i-2] is always bigger', 'To save memory', 'No reason'], answer: 0, why: 'If you rob house i, house i−1 is off limits. dp[i−2] is the best that surely does not touch house i−1.' },
          { q: 'Time and extra space?', options: ['O(n) time, O(n) space (O(1) with two variables)', 'O(n²) time, O(n) space', 'O(2ⁿ) time, O(n) space', 'O(n log n) time, O(1) space'], answer: 0, why: 'One pass; each box needs only the two before it.' },
        ],
      },
    ],
  });

  /* ===================== 4. House Robber II ===================== */
  const ROB2_CODE = `
int robLine(vector<int>& nums, int lo, int hi) {  // houses lo..hi
    int prev2 = 0, prev1 = 0;   // best two houses back / one house back
    for (int i = lo; i <= hi; i++) {
        int cur = max(prev1, prev2 + nums[i]);  // skip i, or rob i
        prev2 = prev1;
        prev1 = cur;
    }
    return prev1;
}
int rob(vector<int>& nums) {
    int n = nums.size();
    if (n == 1) return nums[0];
    int skipLast  = robLine(nums, 0, n - 2);   // house n-1 is off
    int skipFirst = robLine(nums, 1, n - 1);   // house 0 is off
    return max(skipLast, skipFirst);
}`;
  function rob2Frames(nums) {
    const n = nums.length, F = [];
    const fr = (o) => ({ a: Object.assign({ arr: nums.slice(), title: 'houses (in a circle: the last one touches the first)' }, o.a), d: Object.assign({ title: 'best total so far in this pass' }, o.d), line: o.line, vars: o.vars, msg: o.msg, wait: o.wait });
    F.push(fr({ d: { arr: Array(n).fill('') }, line: 11, vars: { n }, msg: `${n} houses in a <b>circle</b>: house 0 and house ${n - 1} are neighbours too.` }));
    if (n === 1) {
      F.push(fr({ a: { marks: { 0: 'found' } }, d: { arr: [nums[0]], marks: { 0: 'found' } }, line: 12, vars: { answer: nums[0] }, msg: `Only one house: take it. Answer <b>${nums[0]}</b>.`, wait: 2 }));
      return F;
    }
    const results = [];
    const pass = (lo, hi, off, name, line) => {
      const best = Array(n).fill('');
      let prev2 = 0, prev1 = 0;
      const am = (extra) => Object.assign({ [off]: 'dim' }, extra || {});
      const lab = { [off]: ['off', 'no'] };
      F.push(fr({ a: { marks: am(), labels: lab }, d: { arr: best.slice() }, line, vars: { lo, hi }, msg: `Pass ${name === 'skipLast' ? 1 : 2}: pretend house <b>${off}</b> doesn't exist. Now houses ${lo}..${hi} are a plain row.` }));
      F.push(fr({ a: { marks: am(), labels: lab }, d: { arr: best.slice() }, line: 2, vars: { prev2, prev1 }, msg: 'Start with prev2 = prev1 = 0 (nothing robbed yet).' }));
      for (let i = lo; i <= hi; i++) {
        const take = prev2 + nums[i];
        const dm = {};
        for (let k = lo; k < i; k++) dm[k] = 'done';
        if (i - 1 >= lo) dm[i - 1] = 'cmp';
        if (i - 2 >= lo) dm[i - 2] = 'cmp';
        dm[i] = 'active';
        F.push(fr({ a: { marks: am({ [i]: 'active' }), labels: lab, ptrs: { i } }, d: { arr: best.slice(), marks: dm, ptrs: { i } }, line: 4, vars: { i, prev2, prev1, skip: prev1, rob: take }, msg: `House ${i} (${nums[i]}): skip → <b>${prev1}</b>, or rob → ${prev2} + ${nums[i]} = <b>${take}</b>.` }));
        const cur = Math.max(prev1, take);
        best[i] = cur;
        prev2 = prev1; prev1 = cur;
        dm[i] = 'done';
        F.push(fr({ a: { marks: am({ [i]: take > (prev2) ? 'yes' : '' }), labels: lab, ptrs: { i } }, d: { arr: best.slice(), marks: dm, ptrs: { i } }, line: [6, 5], vars: { i, cur, prev2, prev1 }, msg: `Best so far = <b>${cur}</b>. Slide forward: prev2 = ${prev2}, prev1 = ${prev1}.`, wait: 0.8 }));
      }
      results.push(prev1);
      const dm = {}; for (let k = lo; k <= hi; k++) dm[k] = 'done'; dm[hi] = 'found';
      F.push(fr({ a: { marks: am(), labels: lab }, d: { arr: best.slice(), marks: dm }, line: 8, vars: { [name]: prev1 }, msg: `This pass gives <b>${prev1}</b>.` }));
    };
    pass(0, n - 2, n - 1, 'skipLast', 13);
    pass(1, n - 1, 0, 'skipFirst', 14);
    const ans = Math.max(results[0], results[1]);
    F.push(fr({ d: { arr: Array(n).fill('') }, line: 15, vars: { skipLast: results[0], skipFirst: results[1], answer: ans }, msg: `Take the better pass: max(${results[0]}, ${results[1]}) = <b>${ans}</b>. 🎉`, wait: 2.5 }));
    return F;
  }
  // houses drawn around a circle (graphView)
  function ringGraph(vals) {
    const n = vals.length, cx = 300, cy = 150, R = 105;
    const nodes = vals.map((v, i) => ({ id: 'h' + i, label: String(v), x: cx + R * Math.sin((2 * Math.PI * i) / n), y: cy - R * Math.cos((2 * Math.PI * i) / n) }));
    const edges = vals.map((_, i) => ({ a: 'h' + i, b: 'h' + ((i + 1) % n) }));
    return { nodes, edges, width: 600, height: 300, maxWidth: 420 };
  }
  const ringMarks = (set, cls) => { const m = {}; set.forEach((i) => (m['h' + i] = cls)); return m; };

  DSA.problem({
    slug: 'house-robber-ii', cat: 'dp-1d', n: 4,
    title: 'House Robber II', diff: 'Medium', pattern: 'DP twice: break the circle', chapter: 'dynamic-programming',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>Same as House Robber (never take from two neighbours), but now the houses stand in a <b>circle</b>. The first and last house are neighbours too. What's the most money you can take?</p>
<p>Example: <code>[4, 2, 5]</code> → <b>5</b>. You can't take both 4 and 5, since they touch around the circle.</p>`,
        visual(stage) {
          const g = ringGraph([4, 2, 5]);
          DSA.scene(stage, {
            build: () => [
              { marks: {}, msg: 'Three houses in a circle.' },
              { marks: ringMarks([0, 2], 'no'), msg: 'House 0 (4) and house 2 (5) are <b>neighbours</b> around the circle. Not both!' },
              { marks: ringMarks([2], 'done'), msg: 'Best: take only the 5 → answer <b>5</b>.' },
            ],
            view: (b) => V.graphView(b, g),
          });
        },
      },
      {
        title: 'The slow way: try every set of houses', tag: 'Idea',
        text: `<p>List every group of houses with no two neighbours (remembering the circle), add up each one, keep the biggest.</p>
<p>With n houses there are up to <b>2ⁿ</b> groups to check. Far too many for 50 houses.</p>`,
        visual(stage) {
          const vals = [4, 1, 2, 6, 3];
          const g = ringGraph(vals);
          DSA.scene(stage, {
            speed: 900,
            build() {
              const F = [], n = vals.length;
              let best = 0, tried = 0;
              for (let mask = 1; mask < 1 << n; mask++) {
                const set = []; for (let i = 0; i < n; i++) if (mask & (1 << i)) set.push(i);
                const ok = set.every((i) => !set.includes((i + 1) % n));
                if (!ok) continue;
                tried++;
                const sum = set.reduce((s, i) => s + vals[i], 0);
                best = Math.max(best, sum);
                F.push({ marks: ringMarks(set, sum === best ? 'done' : 'cmp'), vars: { groups: tried, sum, best }, msg: `Houses {${set.join(', ')}} → ${sum}.`, wait: 0.6 });
              }
              F.push({ marks: ringMarks([0, 3], 'found'), vars: { groups: tried, best }, msg: `Checked every valid group. Best = <b>${best}</b>. Works, but the count doubles with every new house.`, wait: 2.5 });
              return F;
            },
            view: (b) => V.graphView(b, g),
          });
        },
      },
      {
        title: 'The key idea: cut the circle open', tag: 'Analogy',
        text: `<p>The only new trouble is that house 0 and house n−1 touch. But in any answer, <b>at least one of them is not robbed</b>.</p>
<p>So solve two plain rows (House Robber) and keep the bigger answer:</p>
<ul><li>Row A: houses 0..n−2 (pretend the last house is gone).</li><li>Row B: houses 1..n−1 (pretend the first house is gone).</li></ul>
<p>Like cutting a bracelet to lay it flat. Two O(n) passes → <b>O(n)</b>.</p>`,
        visual(stage) {
          const vals = [4, 1, 2, 6, 3];
          const g = ringGraph(vals);
          DSA.scene(stage, {
            speed: 1700,
            build: () => [
              { marks: {}, msg: 'Houses 0 and 4 touch.' },
              { marks: Object.assign(ringMarks([4], 'dim'), ringMarks([0, 3], 'done')), emarks: {}, msg: 'Row A: ignore house 4. Best of the row 4, 1, 2, 6 is 4 + 6 = <b>10</b>.' },
              { marks: Object.assign(ringMarks([0], 'dim'), ringMarks([1, 3], 'done')), msg: 'Row B: ignore house 0. Best of the row 1, 2, 6, 3 is 1 + 6 = <b>7</b> (or 2 + 3 = 5).' },
              { marks: ringMarks([0, 3], 'found'), msg: 'Answer = max(10, 7) = <b>10</b>.' },
            ],
            view: (b) => V.graphView(b, g),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p><code>robLine</code> is plain House Robber using two variables: <code>prev1</code> (best up to the last house) and <code>prev2</code> (best up to the one before).</p>
<p>We run it twice: once without the last house, once without the first. The bottom row shows the best total after each house in the current pass.</p>`,
        visual(stage) {
          V.player(stage, {
            code: ROB2_CODE, codeTitle: 'house_robber_ii.cpp',
            inputs: [{ name: 'nums', label: 'nums', value: '4, 1, 2, 6, 3' }],
            parse: (v) => ({ nums: V.parseNums(v.nums, { min: 1, max: 10, lo: 0, hi: 99 }) }),
            build: (d) => rob2Frames(d.nums),
            view: (b) => rows(b, [{ key: 'a' }, { key: 'd' }]),
            legend: [['active', 'deciding now'], ['cmp', 'prev1 / prev2'], ['done', 'best so far'], ['dim', 'house left out']],
            random: () => ({ nums: V.randInts(rnd(4, 9), 1, 20).join(', ') }),
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Two quick questions.</p>',
        quiz: [
          { q: 'Why is it safe to solve "without the first house" and "without the last house" separately?', options: ['Every valid answer leaves out the first or the last house (or both)', 'The first house is always empty', 'Circles are easier than rows', 'It is just a guess'], answer: 0, why: 'They are neighbours, so no answer can use both. Every answer fits in at least one of the two rows.' },
          { q: 'Time and extra space of this solution?', options: ['O(n) time, O(1) space', 'O(n²) time, O(n) space', 'O(2ⁿ) time, O(1) space', 'O(n) time, O(n²) space'], answer: 0, why: 'Two linear passes, each keeping only two variables.' },
        ],
      },
    ],
  });

  /* ===================== 5. Longest Palindromic Substring ===================== */
  const LPS_CODE = `
int expand(const string& s, int l, int r) {
    while (l >= 0 && r < s.size() && s[l] == s[r]) {
        l--; r++;                  // both ends match: grow outward
    }
    return r - l - 1;              // length of the palindrome found
}
string longestPalindrome(string s) {
    int start = 0, best = 0;
    for (int c = 0; c < s.size(); c++) {
        int odd  = expand(s, c, c);      // middle is one letter
        int even = expand(s, c, c + 1);  // middle is between two letters
        int len = max(odd, even);
        if (len > best) {
            best = len;
            start = c - (len - 1) / 2;   // where it begins
        }
    }
    return s.substr(start, best);
}`;
  // Expand around center: shared by problems 5 and 6. Calls onStep(kind, l, r) for each moment.
  function lpsFrames(s) {
    const n = s.length, F = [], chars = s.split('');
    const lenAt = Array(n).fill('');
    let start = 0, best = 0;
    const bestMarks = () => fill(n, (k) => (best && k >= start && k < start + best ? 'purple' : ''));
    const fr = (o) => ({ a: Object.assign({ arr: chars, title: 's' }, o.a), d: Object.assign({ arr: lenAt.slice(), title: 'longest palindrome with its middle at c' }, o.d), line: o.line, vars: o.vars, msg: o.msg, wait: o.wait });
    F.push(fr({ a: {}, line: 8, vars: { best: 0 }, msg: 'Try every possible <b>middle</b> and grow outward while both ends match.' }));
    for (let c = 0; c < n; c++) {
      const lens = [];
      for (const kind of ['odd', 'even']) {
        let l = c, r = kind === 'odd' ? c : c + 1;
        const line = kind === 'odd' ? 10 : 11;
        const base = { c, best, kind };
        F.push(fr({ a: { marks: Object.assign(bestMarks(), { [c]: 'active' }), ptrs: { l, r: Math.min(r, n - 1) } }, d: { marks: { [c]: 'active' }, ptrs: { c } }, line, vars: base, msg: kind === 'odd' ? `Middle = letter ${c} ('${s[c]}'). Start with l = r = ${c}.` : `Middle = between ${c} and ${c + 1}. Start with l = ${c}, r = ${c + 1}.`, wait: 0.6 }));
        while (l >= 0 && r < n && s[l] === s[r]) {
          const m = bestMarks(); for (let k = l; k <= r; k++) m[k] = 'done';
          F.push(fr({ a: { marks: m, ptrs: { l, r }, range: [l, r] }, d: { marks: { [c]: 'active' }, ptrs: { c } }, line: [3, 2], vars: Object.assign({}, base, { l, r }), msg: `s[${l}] = s[${r}] = '${s[l]}' → "<b>${s.slice(l, r + 1)}</b>" is a palindrome. Grow.`, wait: 0.7 }));
          l--; r++;
        }
        const len = r - l - 1;
        lens.push(len);
        const why = l < 0 || r >= n ? 'we hit the edge' : `'${s[l]}' ≠ '${s[r]}'`;
        const m = bestMarks();
        if (l >= 0) m[l] = 'no';
        if (r < n) m[r] = 'no';
        const p = {}; if (l >= 0) p.l = l; if (r < n) p.r = r;
        F.push(fr({ a: { marks: m, ptrs: p, range: len ? [l + 1, r - 1] : null }, d: { marks: { [c]: 'active' }, ptrs: { c } }, line: 5, vars: Object.assign({}, base, { [kind]: len }), msg: `Stop: ${why}. ${kind} length = <b>${len}</b>.`, wait: 0.7 }));
      }
      const len = Math.max(lens[0], lens[1]);
      lenAt[c] = len;
      if (len > best) {
        best = len;
        start = c - Math.floor((len - 1) / 2);
        F.push(fr({ a: { marks: bestMarks(), range: [start, start + best - 1] }, d: { marks: { [c]: 'yes' }, ptrs: { c } }, line: [15, 16], vars: { c, len, best, start }, msg: `New best! "<b>${s.substr(start, best)}</b>" (length ${best}).` }));
      } else {
        F.push(fr({ a: { marks: bestMarks() }, d: { marks: { [c]: 'done' }, ptrs: { c } }, line: 13, vars: { c, len, best }, msg: `Length ${len} is not longer than ${best}. Keep "${s.substr(start, best)}".`, wait: 0.6 }));
      }
    }
    const ans = s.substr(start, best);
    F.push(fr({ a: { marks: fill(n, (k) => (k >= start && k < start + best ? 'found' : 'dim')), range: [start, start + best - 1] }, d: {}, line: 19, vars: { answer: ans }, msg: `Longest palindrome: "<b>${ans}</b>". 🎉`, wait: 2.5 }));
    return F;
  }

  DSA.problem({
    slug: 'longest-palindromic-substring', cat: 'dp-1d', n: 5,
    title: 'Longest Palindromic Substring', diff: 'Medium', pattern: 'Expand around each middle', chapter: 'dynamic-programming',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>A <b>palindrome</b> reads the same forwards and backwards ("level", "noon"). Given a string, return its <b>longest piece (substring) that is a palindrome</b>. The piece must be one unbroken block of letters.</p>
<p>Example: <code>"cabad"</code> → <b>"aba"</b>.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            build: () => [
              { arr: 'cabad'.split(''), msg: 'Which block of letters reads the same both ways?' },
              { arr: 'cabad'.split(''), marks: { 1: 'cmp', 3: 'cmp' }, msg: '\'a\' at both ends of "aba"…' },
              { arr: 'cabad'.split(''), marks: { 1: 'found', 2: 'found', 3: 'found' }, range: [1, 3], msg: '"<b>aba</b>" reads the same backwards. Length 3, the longest here.' },
            ],
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'The slow way: check every piece', tag: 'Idea',
        text: `<p>Try every start and every end (about n²/2 pieces), and check each piece letter by letter (up to n steps).</p>
<p>That's <b>O(n³)</b> time. A 1,000-letter string would need around a billion steps.</p>`,
        visual(stage) {
          const s = 'abac';
          DSA.scene(stage, {
            speed: 700,
            build() {
              const F = []; let c = 0, best = '';
              for (let i = 0; i < s.length; i++) for (let j = i; j < s.length; j++) {
                c++;
                const piece = s.slice(i, j + 1), ok = piece === piece.split('').reverse().join('');
                if (ok && piece.length > best.length) best = piece;
                F.push({ arr: s.split(''), range: [i, j], marks: fill(s.length, (k) => (k >= i && k <= j ? (ok ? 'done' : 'no') : '')), vars: { checked: c, best: '"' + best + '"' }, msg: `"${piece}" ${ok ? 'is' : 'is not'} a palindrome.` });
              }
              return F;
            },
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'The key idea: grow from the middle', tag: 'Analogy',
        text: `<p>A palindrome is a <b>mirror</b> around its middle. Like ripples from a stone dropped in water, start at a middle and step outward one letter on each side, as long as the two letters match.</p>
<p>A middle can be one letter ("aba") or the gap between two letters ("abba"), so there are about 2n middles. Each grows at most n → <b>O(n²)</b> time, <b>O(1)</b> space.</p>`,
        visual(stage) {
          const s = 'xracecary'.split('');
          DSA.scene(stage, {
            speed: 1200,
            build: () => [
              { arr: s, marks: { 4: 'active' }, ptrs: { l: 4, r: 4 }, msg: 'Middle at \'e\'.' },
              { arr: s, marks: { 3: 'done', 4: 'done', 5: 'done' }, ptrs: { l: 3, r: 5 }, range: [3, 5], msg: '\'c\' = \'c\' → grow.' },
              { arr: s, marks: { 2: 'done', 3: 'done', 4: 'done', 5: 'done', 6: 'done' }, ptrs: { l: 2, r: 6 }, range: [2, 6], msg: '\'a\' = \'a\' → grow.' },
              { arr: s, marks: fill(9, (k) => (k >= 1 && k <= 7 ? 'done' : '')), ptrs: { l: 1, r: 7 }, range: [1, 7], msg: '\'r\' = \'r\' → grow.' },
              { arr: s, marks: Object.assign(fill(9, (k) => (k >= 1 && k <= 7 ? 'found' : '')), { 0: 'no', 8: 'no' }), ptrs: { l: 0, r: 8 }, range: [1, 7], msg: '\'x\' ≠ \'y\' → stop. "<b>racecar</b>", length 7.' },
            ],
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>For every position c:</p>
<ol><li>Grow around the single letter c (odd lengths).</li><li>Grow around the gap between c and c+1 (even lengths).</li><li>If the longer one beats the best, remember where it starts.</li></ol>
<p>Bottom row: the longest palindrome found with its middle at each c. Purple = best so far.</p>`,
        visual(stage) {
          V.player(stage, {
            code: LPS_CODE, codeTitle: 'longest_palindrome.cpp',
            inputs: [{ name: 's', label: 's', value: 'bananas' }],
            hint: 'Up to 10 lowercase letters.',
            speed: 900,
            parse: (v) => ({ s: parseWord(v.s.toLowerCase(), 's', { max: 10 }) }),
            build: (d) => lpsFrames(d.s),
            view: (b) => rows(b, [{ key: 'a' }, { key: 'd' }]),
            legend: [['active', 'current middle'], ['done', 'matching so far'], ['no', 'mismatch'], ['purple', 'best so far']],
            random: () => ({ s: randWord(rnd(5, 10), 'aabbc') }),
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'Why do we also grow from the gap between c and c+1?', options: ['To find even-length palindromes like "abba"', 'To go faster', 'To skip letters', 'It finds the same thing twice'], answer: 0, why: 'An even-length palindrome has no middle letter; its middle is a gap.' },
          { q: 'What is the time and extra space of expanding around centers?', options: ['O(n) time, O(n) space', 'O(n²) time, O(1) space', 'O(n³) time, O(1) space', 'O(n log n) time, O(n) space'], answer: 1, why: 'About 2n middles, each grows at most n steps; we only store a few numbers.' },
          { q: 'Expanding "abcba" from the middle \'c\', how many grow steps succeed (counting the start)?', options: ['1', '2', '3', '5'], answer: 2, why: '"c", then "bcb", then "abcba": 3 successful steps, length 5.' },
        ],
      },
    ],
  });

  /* ===================== 6. Palindromic Substrings ===================== */
  const PS_CODE = `
int countFrom(const string& s, int l, int r) {
    int found = 0;
    while (l >= 0 && r < s.size() && s[l] == s[r]) {
        found++;                   // s[l..r] is a palindrome
        l--; r++;                  // try one size bigger
    }
    return found;
}
int countSubstrings(string s) {
    int total = 0;
    for (int c = 0; c < s.size(); c++) {
        total += countFrom(s, c, c);      // odd lengths
        total += countFrom(s, c, c + 1);  // even lengths
    }
    return total;
}`;
  function psFrames(s) {
    const n = s.length, F = [], chars = s.split('');
    const cnt = Array(n).fill('');
    let total = 0;
    const fr = (o) => ({ a: Object.assign({ arr: chars, title: 's' }, o.a), d: Object.assign({ arr: cnt.slice(), title: 'palindromes found with their middle at c' }, o.d), line: o.line, vars: o.vars, msg: o.msg, wait: o.wait });
    F.push(fr({ line: 11, vars: { total }, msg: 'Every palindrome has a middle. Visit each middle and count how far it can grow.' }));
    for (let c = 0; c < n; c++) {
      let here = 0;
      for (const kind of ['odd', 'even']) {
        let l = c, r = kind === 'odd' ? c : c + 1;
        F.push(fr({ a: { marks: { [c]: 'active' }, ptrs: { l, r: Math.min(r, n - 1) } }, d: { marks: { [c]: 'active' }, ptrs: { c } }, line: kind === 'odd' ? 13 : 14, vars: { c, total }, msg: kind === 'odd' ? `Middle = letter ${c} ('${s[c]}').` : `Middle = gap between ${c} and ${c + 1}.`, wait: 0.6 }));
        while (l >= 0 && r < n && s[l] === s[r]) {
          total++; here++;
          cnt[c] = here;
          const m = {}; for (let k = l; k <= r; k++) m[k] = 'done';
          F.push(fr({ a: { marks: m, ptrs: { l, r }, range: [l, r] }, d: { marks: { [c]: 'yes' }, ptrs: { c } }, line: [4, 3], vars: { c, l, r, total }, msg: `"<b>${s.slice(l, r + 1)}</b>" is a palindrome. total = <b>${total}</b>.`, wait: 0.8 }));
          l--; r++;
        }
        const m = {}; if (l >= 0 && r < n) { m[l] = 'no'; m[r] = 'no'; }
        if (cnt[c] === '') cnt[c] = 0;
        F.push(fr({ a: { marks: m }, d: { marks: { [c]: 'done' }, ptrs: { c } }, line: 7, vars: { c, total }, msg: l < 0 || r >= n ? 'Reached the edge. Stop growing.' : `'${s[l]}' ≠ '${s[r]}'. Stop growing.`, wait: 0.5 }));
      }
    }
    F.push(fr({ d: { marks: fill(n, () => 'done') }, line: 16, vars: { answer: total }, msg: `Total palindromic substrings: <b>${total}</b> (the bottom row adds up to it). 🎉`, wait: 2.5 }));
    return F;
  }

  DSA.problem({
    slug: 'palindromic-substrings', cat: 'dp-1d', n: 6,
    title: 'Palindromic Substrings', diff: 'Medium', pattern: 'Expand around each middle, count', chapter: 'dynamic-programming',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>Count <b>how many substrings are palindromes</b>. Pieces at different positions count separately, even if they look the same.</p>
<p>Example: <code>"aba"</code> → <b>4</b>: "a", "b", "a", "aba".</p>`,
        visual(stage) {
          const s = 'aba'.split('');
          DSA.scene(stage, {
            speed: 1200,
            build: () => [
              { arr: s, msg: 'Count palindromic pieces of "aba".' },
              { arr: s, marks: { 0: 'done' }, range: [0, 0], vars: { count: 1 }, msg: '"a"' },
              { arr: s, marks: { 1: 'done' }, range: [1, 1], vars: { count: 2 }, msg: '"b"' },
              { arr: s, marks: { 2: 'done' }, range: [2, 2], vars: { count: 3 }, msg: '"a" (a different position, so it counts again)' },
              { arr: s, marks: { 0: 'no', 1: 'no' }, range: [0, 1], vars: { count: 3 }, msg: '"ab" is not a palindrome.' },
              { arr: s, marks: { 0: 'found', 1: 'found', 2: 'found' }, range: [0, 2], vars: { count: 4 }, msg: '"aba" is! Total <b>4</b>.' },
            ],
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'The slow way: test every piece', tag: 'Idea',
        text: `<p>Loop over all start/end pairs (about n²/2 pieces) and test each one by comparing letters from both ends.</p>
<p>Testing a piece is up to n steps, so <b>O(n³)</b> overall.</p>`,
        visual(stage) {
          const s = 'abba';
          DSA.scene(stage, {
            speed: 700,
            build() {
              const F = []; let c = 0, found = 0;
              for (let i = 0; i < s.length; i++) for (let j = i; j < s.length; j++) {
                c++;
                const piece = s.slice(i, j + 1), ok = piece === piece.split('').reverse().join('');
                if (ok) found++;
                F.push({ arr: s.split(''), range: [i, j], marks: fill(s.length, (k) => (k >= i && k <= j ? (ok ? 'done' : 'no') : '')), vars: { checked: c, palindromes: found }, msg: `"${piece}" ${ok ? 'yes' : 'no'}.` });
              }
              return F;
            },
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'The key idea: one middle, many palindromes', tag: 'Analogy',
        text: `<p>Picture each middle as an onion: "b" → "aba" → "xabax". Every layer that matches is <b>one more palindrome</b>, and the first mismatch means no bigger layer can work.</p>
<p>So grow from each of the ~2n middles and add 1 per successful grow step. <b>O(n²)</b> time, <b>O(1)</b> space.</p>`,
        visual(stage) {
          const s = 'xbxbx'.split('');
          DSA.scene(stage, {
            speed: 1200,
            build: () => [
              { arr: s, marks: { 2: 'active' }, range: [2, 2], vars: { 'from this middle': 1 }, msg: 'Middle = letter 2: "x" counts.' },
              { arr: s, marks: { 1: 'done', 2: 'done', 3: 'done' }, range: [1, 3], vars: { 'from this middle': 2 }, msg: 'Grow: "bxb" counts too.' },
              { arr: s, marks: fill(5, () => 'done'), range: [0, 4], vars: { 'from this middle': 3 }, msg: 'Grow: "xbxbx" counts too. Edge reached.' },
              { arr: s, marks: fill(5, () => 'found'), vars: { 'from this middle': 3 }, msg: 'One middle gave <b>3</b> palindromes in one sweep, no re-checking.' },
            ],
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>For each c, call <code>countFrom</code> twice: middle on the letter, and middle on the gap after it. Each matching step adds one to <code>total</code>.</p>
<p>The bottom row shows how many palindromes each middle produced. Its sum is the answer.</p>`,
        visual(stage) {
          V.player(stage, {
            code: PS_CODE, codeTitle: 'palindromic_substrings.cpp',
            inputs: [{ name: 's', label: 's', value: 'abaab' }],
            hint: 'Up to 10 lowercase letters.',
            speed: 900,
            parse: (v) => ({ s: parseWord(v.s.toLowerCase(), 's', { max: 10 }) }),
            build: (d) => psFrames(d.s),
            view: (b) => rows(b, [{ key: 'a' }, { key: 'd' }]),
            legend: [['active', 'current middle'], ['done', 'palindrome found'], ['no', 'mismatch: stop']],
            random: () => ({ s: randWord(rnd(4, 9), 'aab') }),
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Two quick questions.</p>',
        quiz: [
          { q: 'How many palindromic substrings does "abba" have?', options: ['4', '5', '6', '8'], answer: 2, why: 'Four single letters, "bb", and "abba": 6.' },
          { q: 'Time and extra space of the expand-around-middles approach?', options: ['O(n²) time, O(1) space', 'O(n) time, O(n) space', 'O(n³) time, O(n²) space', 'O(2ⁿ) time, O(1) space'], answer: 0, why: '2n − 1 middles, each grows at most n steps, using a few variables.' },
        ],
      },
    ],
  });

  /* ===================== 7. Decode Ways ===================== */
  const DEC_CODE = `
int numDecodings(string s) {
    int n = s.size();
    vector<int> dp(n + 1, 0);    // dp[i] = ways to read the first i digits
    dp[0] = 1;                   // empty start: 1 way (read nothing)
    for (int i = 1; i <= n; i++) {
        if (s[i - 1] != '0') {
            dp[i] += dp[i - 1];          // last digit alone: 1..9
        }
        if (i >= 2) {
            int two = (s[i - 2] - '0') * 10 + (s[i - 1] - '0');
            if (two >= 10 && two <= 26) {
                dp[i] += dp[i - 2];      // last two digits: 10..26
            }
        }
    }
    return dp[n];
}`;
  const letter = (k) => String.fromCharCode(64 + k);
  function decFrames(s) {
    const n = s.length, F = [], dig = s.split(''), dp = Array(n + 1).fill(null);
    const fr = (o) => ({ a: Object.assign({ arr: dig, title: 's (digits)' }, o.a), d: Object.assign({ arr: show(dp), title: 'dp[i] = ways to read the first i digits' }, o.d), line: o.line, vars: o.vars, msg: o.msg, wait: o.wait });
    F.push(fr({ line: 3, vars: { n }, msg: `1 = A, 2 = B, …, 26 = Z. Box i of dp is about the first <b>i</b> digits, so dp has ${n + 1} boxes.` }));
    dp[0] = 1;
    F.push(fr({ d: { arr: show(dp), marks: { 0: 'active' } }, line: 4, vars: { 'dp[0]': 1 }, msg: 'Reading zero digits: <b>1</b> way (do nothing). This makes the sums work.' }));
    for (let i = 1; i <= n; i++) {
      dp[i] = 0;
      const dm = fill(i, () => 'done');
      F.push(fr({ a: { marks: { [i - 1]: 'active' }, range: [0, i - 1] }, d: { arr: show(dp), marks: Object.assign({}, dm, { [i]: 'active' }), ptrs: { i } }, line: 5, vars: { i, 'dp[i]': 0 }, msg: `Prefix "${s.slice(0, i)}": how did the reading <b>end</b>?` }));
      const one = s[i - 1];
      if (one !== '0') {
        dp[i] += dp[i - 1];
        F.push(fr({ a: { marks: { [i - 1]: 'yes' }, labels: { [i - 1]: [letter(+one), 'yes'] } }, d: { arr: show(dp), marks: Object.assign({}, dm, { [i - 1]: 'cmp', [i]: 'active' }), ptrs: { i } }, line: [7, 6], vars: { i, 'dp[i]': dp[i] }, msg: `Last digit '${one}' alone is <b>${letter(+one)}</b>. Add dp[${i - 1}] = ${dp[i - 1]} → ${dp[i]}.` }));
      } else {
        F.push(fr({ a: { marks: { [i - 1]: 'no' } }, d: { arr: show(dp), marks: Object.assign({}, dm, { [i]: 'active' }), ptrs: { i } }, line: 6, vars: { i, 'dp[i]': dp[i] }, msg: "Last digit is '0'. No letter is 0, so it can't stand alone." }));
      }
      if (i >= 2) {
        const two = +s.slice(i - 2, i);
        const ok = two >= 10 && two <= 26;
        if (ok) dp[i] += dp[i - 2];
        F.push(fr({ a: { marks: { [i - 2]: ok ? 'yes' : 'no', [i - 1]: ok ? 'yes' : 'no' }, labels: ok ? { [i - 1]: [letter(two), 'yes'] } : {} }, d: { arr: show(dp), marks: Object.assign({}, dm, ok ? { [i - 2]: 'cmp', [i]: 'active' } : { [i]: 'active' }), ptrs: { i } }, line: ok ? [12, 11] : 11, vars: { i, two: s.slice(i - 2, i), 'dp[i]': dp[i] }, msg: ok ? `Last two digits "${s.slice(i - 2, i)}" = <b>${letter(two)}</b>. Add dp[${i - 2}] = ${dp[i - 2]} → ${dp[i]}.` : `"${s.slice(i - 2, i)}" is not between 10 and 26. No pair here.` }));
      }
      F.push(fr({ d: { arr: show(dp), marks: Object.assign({}, dm, { [i]: dp[i] ? 'done' : 'no' }), ptrs: { i } }, line: 5, vars: { i, 'dp[i]': dp[i] }, msg: `dp[${i}] = <b>${dp[i]}</b>.${dp[i] === 0 ? ' Zero ways: this prefix can\'t be read.' : ''}`, wait: 0.6 }));
    }
    const m = fill(n + 1, (k) => (dp[k] ? 'done' : 'no')); m[n] = dp[n] ? 'found' : 'no';
    F.push(fr({ d: { arr: show(dp), marks: m, ptrsUp: { ans: n } }, line: 17, vars: { answer: dp[n] }, msg: `"${s}" can be read in <b>${dp[n]}</b> way${dp[n] === 1 ? '' : 's'}. 🎉`, wait: 2.5 }));
    return F;
  }

  DSA.problem({
    slug: 'decode-ways', cat: 'dp-1d', n: 7,
    title: 'Decode Ways', diff: 'Medium', pattern: 'DP: last piece is 1 or 2 digits', chapter: 'dynamic-programming',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>Letters were turned into numbers: A = 1, B = 2, …, Z = 26, and then glued together. Given the digit string, <b>count how many ways</b> it could be read back as letters.</p>
<p>Example: <code>"125"</code> → <b>3</b>: 1·2·5 (ABE), 12·5 (LE), 1·25 (AY). A '0' can't be a letter on its own.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1400,
            build: () => [
              { lines: ['"125"'], lm: { 0: 'active' }, msg: 'Where can we cut the digits?' },
              { lines: ['"125"', '1 | 2 | 5 → A B E'], lm: { 1: 'done' }, msg: 'Each digit alone.' },
              { lines: ['"125"', '1 | 2 | 5 → A B E', '12 | 5 → L E'], lm: { 1: 'done', 2: 'done' }, msg: '12 is L.' },
              { lines: ['"125"', '1 | 2 | 5 → A B E', '12 | 5 → L E', '1 | 25 → A Y'], lm: { 1: 'done', 2: 'done', 3: 'done' }, msg: '25 is Y. Total <b>3</b> ways.' },
            ],
            view: (b) => linesView(b),
          });
        },
      },
      {
        title: 'The slow way: try every cut', tag: 'Idea',
        text: `<p>From the current position, try reading <b>one digit</b> or <b>two digits</b>, then recurse on the rest. Count the paths that reach the end.</p>
<p>Each spot branches in two, so the tree grows like <b>O(2ⁿ)</b>, and the same leftover strings are solved again and again.</p>`,
        visual(stage) {
          const s = '1226';
          const ok2 = (p) => p + 1 < s.length && (+s.slice(p, p + 2)) >= 10 && (+s.slice(p, p + 2)) <= 26;
          DSA.scene(stage, {
            speed: 900,
            build: () => callTreeFrames(0, (p) => (p >= s.length ? [null, null] : [s[p] !== '0' ? p + 1 : null, ok2(p) ? p + 2 : null]), (p) => (p >= s.length ? '✓' : s.slice(p)), 'Every ✓ is one way to read "1226". With 40 digits the tree would be enormous.'),
            view: (b) => V.treeView(b, { width: 760, r: 20, maxWidth: 600, minDepth: 4 }),
            vizClass: 'tall',
          });
        },
      },
      {
        title: 'The key idea: how did the reading end?', tag: 'Analogy',
        text: `<p>Think of reading the digits left to right like walking on stepping stones: each step covers <b>1 digit</b> (1..9) or <b>2 digits</b> (10..26).</p>
<p>So the number of ways to read the first i digits is:</p>
<p><b>dp[i] = (dp[i−1] if the last digit is not '0') + (dp[i−2] if the last two digits are 10..26).</b></p>
<p>It's Climbing Stairs with rules about which steps are allowed. <b>O(n)</b>.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1600,
            build: () => [
              { a: { arr: ['1', '2', '5'] }, d: { arr: [1, 1, 2, '?'], marks: { 3: 'active' } }, msg: 'dp for "", "1", "12" is 1, 1, 2. Now "125".' },
              { a: { arr: ['1', '2', '5'], marks: { 2: 'yes' } }, d: { arr: [1, 1, 2, '?'], marks: { 2: 'cmp', 3: 'active' } }, msg: 'End with "5" alone: all the ways for "12" → <b>2</b>.' },
              { a: { arr: ['1', '2', '5'], marks: { 1: 'yes', 2: 'yes' } }, d: { arr: [1, 1, 2, '?'], marks: { 1: 'cmp', 3: 'active' } }, msg: 'End with "25": all the ways for "1" → <b>1</b>.' },
              { a: { arr: ['1', '2', '5'] }, d: { arr: [1, 1, 2, 3], marks: { 3: 'found' } }, msg: '2 + 1 = <b>3</b>.' },
            ],
            view: (b) => rows(b, [{ key: 'a', title: 'digits' }, { key: 'd', title: 'dp' }]),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p><code>dp[i]</code> counts the ways to read the first i digits. <code>dp[0] = 1</code>.</p>
<ol><li>If digit i−1 is not '0': add <code>dp[i-1]</code>.</li><li>If digits i−2, i−1 make 10..26: add <code>dp[i-2]</code>.</li></ol>
<p>Try inputs with zeros, like <code>"1020"</code> or <code>"30"</code>.</p>`,
        visual(stage) {
          V.player(stage, {
            code: DEC_CODE, codeTitle: 'decode_ways.cpp',
            inputs: [{ name: 's', label: 's', value: '11226' }],
            hint: 'Up to 12 digits.',
            parse: (v) => ({ s: parseWord(v.s, 's', { max: 12, re: /^[0-9]+$/, what: 'digits 0–9' }) }),
            build: (d) => decFrames(d.s),
            view: (b) => rows(b, [{ key: 'a' }, { key: 'd' }]),
            legend: [['active', 'filling now'], ['cmp', 'box it adds'], ['yes', 'readable piece'], ['no', 'not readable'], ['done', 'filled']],
            random: () => ({ s: randWord(rnd(4, 9), '1112226') }),
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'How many ways can "301" be read?', options: ['0', '1', '2', '3'], answer: 0, why: 'The 0 must join a neighbour, but "30" is above 26 and "01" is below 10. So there is no valid reading.' },
          { q: 'Why is dp[0] = 1?', options: ['So that pieces at the very start are counted once', 'Because s[0] is 1', 'It should be 0', 'To avoid division by zero'], answer: 0, why: 'When the first digit (or first two) form one piece, they add dp[0]. That must count as exactly one way.' },
          { q: 'Time and extra space?', options: ['O(n) time, O(n) space (O(1) with two variables)', 'O(2ⁿ) time, O(1) space', 'O(n²) time, O(n) space', 'O(n log n) time, O(1) space'], answer: 0, why: 'One pass with two checks per box; each box needs only the two before it.' },
        ],
      },
    ],
  });

  /* ===================== 8. Coin Change ===================== */
  const COIN_CODE = `
int coinChange(vector<int>& coins, int amount) {
    const int BIG = amount + 1;           // "impossible" marker
    vector<int> dp(amount + 1, BIG);      // dp[a] = fewest coins for a
    dp[0] = 0;                            // amount 0 needs no coins
    for (int a = 1; a <= amount; a++) {
        for (int c : coins) {
            if (c <= a) {
                dp[a] = min(dp[a], dp[a - c] + 1);  // last coin is c
            }
        }
    }
    return dp[amount] > amount ? -1 : dp[amount];
}`;
  function coinFrames(coins, amount) {
    const F = [], INF = Infinity, dp = Array(amount + 1).fill(INF);
    const fr = (o) => ({ a: Object.assign({ arr: coins.slice(), title: 'coins', noIdx: true }, o.a), d: Object.assign({ arr: show(dp), title: 'dp[a] = fewest coins that add up to a' }, o.d), line: o.line, vars: o.vars, msg: o.msg, wait: o.wait });
    const last = Array(amount + 1).fill(null);
    const lab = () => { const L = {}; last.forEach((c, k) => { if (c != null) L[k] = ['+' + c, 'yes']; }); return L; };
    F.push(fr({ d: { labels: lab() }, line: 3, vars: { amount }, msg: 'Fill every box with <b>∞</b>, meaning "can\'t make this amount yet".' }));
    dp[0] = 0;
    F.push(fr({ d: { arr: show(dp), marks: { 0: 'active' }, labels: lab() }, line: 4, vars: { amount }, msg: 'Amount 0 needs <b>0</b> coins.' }));
    for (let a = 1; a <= amount; a++) {
      const dm = fill(a, (k) => (dp[k] === INF ? 'no' : 'done'));
      F.push(fr({ d: { arr: show(dp), marks: Object.assign({}, dm, { [a]: 'active' }), ptrs: { a }, labels: lab() }, line: 5, vars: { a, 'dp[a]': S(dp[a]) }, msg: `Amount <b>${a}</b>: try each coin as the <b>last</b> coin.`, wait: 0.6 }));
      coins.forEach((c, ci) => {
        const base = { a, coin: c, 'dp[a]': S(dp[a]) };
        if (c > a) {
          F.push(fr({ a: { marks: { [ci]: 'dim' } }, d: { arr: show(dp), marks: Object.assign({}, dm, { [a]: 'active' }), ptrs: { a }, labels: lab() }, line: 7, vars: base, msg: `Coin ${c} is bigger than ${a}. Skip.`, wait: 0.5 }));
          return;
        }
        const marks = Object.assign({}, dm, { [a - c]: 'cmp', [a]: 'active' });
        const ptrs = { a }; if (a - c !== a) ptrs['a-' + c] = a - c;
        if (dp[a - c] === INF) {
          F.push(fr({ a: { marks: { [ci]: 'active' } }, d: { arr: show(dp), marks, ptrs, labels: lab() }, line: 8, vars: base, msg: `Coin ${c}: we'd need to make ${a - c} first, but dp[${a - c}] = ∞. No help.` }));
        } else if (dp[a - c] + 1 < dp[a]) {
          const old = dp[a];
          dp[a] = dp[a - c] + 1; last[a] = c;
          F.push(fr({ a: { marks: { [ci]: 'active' } }, d: { arr: show(dp), marks, ptrs, labels: lab() }, line: 8, vars: Object.assign(base, { 'dp[a]': dp[a] }), msg: `Coin ${c}: dp[${a - c}] + 1 = <b>${dp[a]}</b>. Better than ${S(old)}, keep it.` }));
        } else {
          F.push(fr({ a: { marks: { [ci]: 'active' } }, d: { arr: show(dp), marks, ptrs, labels: lab() }, line: 8, vars: base, msg: `Coin ${c}: dp[${a - c}] + 1 = ${dp[a - c] + 1}. Not better than ${dp[a]}.` }));
        }
      });
    }
    const m = fill(amount + 1, (k) => (dp[k] === INF ? 'no' : 'done'));
    if (dp[amount] === INF) {
      m[amount] = 'no';
      F.push(fr({ d: { arr: show(dp), marks: m, labels: lab() }, line: 12, vars: { answer: -1 }, msg: `dp[${amount}] is still ∞: these coins <b>can't</b> make ${amount}. Return <b>-1</b>.`, wait: 2.5 }));
    } else {
      const pick = []; for (let x = amount; x > 0; x -= last[x]) pick.push(last[x]);
      m[amount] = 'found';
      F.push(fr({ d: { arr: show(dp), marks: m, ptrsUp: { ans: amount }, labels: lab() }, line: 12, vars: { answer: dp[amount] }, msg: `Fewest coins for ${amount}: <b>${dp[amount]}</b> (${pick.join(' + ')}). Follow the green "+coin" labels back to 0. 🎉`, wait: 2.5 }));
    }
    return F;
  }

  DSA.problem({
    slug: 'coin-change', cat: 'dp-1d', n: 8,
    title: 'Coin Change', diff: 'Medium', pattern: 'DP: try each coin as the last one', chapter: 'dynamic-programming',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>You have coin types (unlimited of each) and an <b>amount</b>. What is the <b>fewest number of coins</b> that add up exactly to the amount? If it can't be done, return −1.</p>
<p>Example: coins <code>[1, 3, 4]</code>, amount 6 → <b>2</b> (3 + 3).</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1500,
            build: () => [
              { lines: ['coins 1, 3, 4 → make 6'], lm: { 0: 'active' }, msg: 'Fewest coins that make 6?' },
              { lines: ['coins 1, 3, 4 → make 6', '1+1+1+1+1+1 → 6 coins'], lm: { 1: 'dim' }, msg: 'Works, but many coins.' },
              { lines: ['coins 1, 3, 4 → make 6', '1+1+1+1+1+1 → 6 coins', '4 + 1 + 1 → 3 coins'], lm: { 1: 'dim', 2: 'cmp' }, msg: 'Better.' },
              { lines: ['coins 1, 3, 4 → make 6', '1+1+1+1+1+1 → 6 coins', '4 + 1 + 1 → 3 coins', '3 + 3 → 2 coins'], lm: { 1: 'dim', 2: 'dim', 3: 'done' }, msg: 'Best: <b>2</b> coins.' },
            ],
            view: (b) => linesView(b),
          });
        },
      },
      {
        title: 'The slow (or wrong) way', tag: 'Idea',
        text: `<p><b>Greedy</b> (always grab the biggest coin that fits) feels right but can be <b>wrong</b>: for 6 with [1, 3, 4] it takes 4 + 1 + 1 = 3 coins, but 3 + 3 is only 2.</p>
<p>Trying <b>every</b> combination is correct but exponential: each amount branches into one call per coin.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1300,
            build: () => [
              { arr: [1, 3, 4], vars: { left: 6, used: '' }, msg: 'Greedy: need 6.' },
              { arr: [1, 3, 4], marks: { 2: 'active' }, vars: { left: 2, used: '4' }, msg: 'Biggest that fits is 4. Left: 2.' },
              { arr: [1, 3, 4], marks: { 0: 'active' }, vars: { left: 1, used: '4+1' }, msg: '3 and 4 are too big. Take 1. Left: 1.' },
              { arr: [1, 3, 4], marks: { 0: 'active' }, vars: { left: 0, used: '4+1+1' }, msg: 'Take 1. Done with <b>3</b> coins.' },
              { arr: [1, 3, 4], marks: { 1: 'found' }, vars: { left: 0, used: '3+3' }, msg: 'But 3 + 3 uses only <b>2</b>. Greedy was wrong!' },
            ],
            view: (b) => V.arrayView(b, { noIdx: true }),
          });
        },
      },
      {
        title: 'The key idea: what was the last coin?', tag: 'Analogy',
        text: `<p>Think of paying at a shop. Whatever the best answer for amount a is, it has a <b>last coin</b> c. Take that coin away and you are left with the best answer for <b>a − c</b>.</p>
<p>So <b>dp[a] = 1 + the smallest dp[a − c]</b> over all coins c that fit. Fill amounts 0, 1, 2, … in order: <b>O(amount × coins)</b>.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1600,
            build: () => [
              { a: { arr: [1, 3, 4] }, d: { arr: [0, 1, 2, 1, 1, 2, '?'], marks: { 6: 'active' } }, msg: 'Amounts 0..5 are done. Now amount 6.' },
              { a: { arr: [1, 3, 4], marks: { 0: 'active' } }, d: { arr: [0, 1, 2, 1, 1, 2, '?'], marks: { 5: 'cmp', 6: 'active' } }, msg: 'Last coin 1 → dp[5] + 1 = 3.' },
              { a: { arr: [1, 3, 4], marks: { 1: 'active' } }, d: { arr: [0, 1, 2, 1, 1, 2, '?'], marks: { 3: 'cmp', 6: 'active' } }, msg: 'Last coin 3 → dp[3] + 1 = <b>2</b>.' },
              { a: { arr: [1, 3, 4], marks: { 2: 'active' } }, d: { arr: [0, 1, 2, 1, 1, 2, '?'], marks: { 2: 'cmp', 6: 'active' } }, msg: 'Last coin 4 → dp[2] + 1 = 3.' },
              { a: { arr: [1, 3, 4] }, d: { arr: [0, 1, 2, 1, 1, 2, 2], marks: { 6: 'found' } }, msg: 'Smallest is <b>2</b>.' },
            ],
            view: (b) => rows(b, [{ key: 'a', title: 'coins', opts: { noIdx: true } }, { key: 'd', title: 'dp' }]),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>Top: the coins. Bottom: <code>dp[a]</code> for every amount from 0 up.</p>
<ol><li><code>dp[0] = 0</code>, everything else "impossible".</li><li>For each amount a and each coin c ≤ a: <code>dp[a] = min(dp[a], dp[a-c] + 1)</code>.</li></ol>
<p>The code uses <code>amount + 1</code> as "impossible" (no answer can need that many coins); the picture shows it as ∞.</p>`,
        visual(stage) {
          V.player(stage, {
            code: COIN_CODE, codeTitle: 'coin_change.cpp',
            inputs: [{ name: 'coins', label: 'coins', value: '1, 3, 4' }, { name: 'amount', label: 'amount', value: '6', small: true, numeric: true }],
            hint: 'Up to 5 coins (1–13) and an amount from 1 to 13.',
            speed: 900,
            parse: (v) => ({ coins: V.parseNums(v.coins, { min: 1, max: 5, lo: 1, hi: 13, unique: true }), amount: V.parseInt1(v.amount, 'the amount', 1, 13) }),
            build: (d) => coinFrames(d.coins, d.amount),
            view: (b) => rows(b, [{ key: 'a', opts: { noIdx: true } }, { key: 'd' }]),
            legend: [['active', 'amount / coin now'], ['cmp', 'dp[a − coin]'], ['done', 'filled'], ['no', 'impossible'], ['found', 'answer']],
            random: () => { const set = new Set(); const k = rnd(2, 3); while (set.size < k) set.add(rnd(2, 7)); return { coins: [...set].sort((x, y) => x - y).join(', '), amount: String(rnd(6, 13)) }; },
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'Coins [4], amount 6. What is the answer?', options: ['1', '2', '-1', '0'], answer: 2, why: 'With only 4s you can make 4, 8, 12… never 6. Impossible: −1.' },
          { q: 'Why does greedy (biggest coin first) fail for coins [1, 3, 4], amount 6?', options: ['It gives 4+1+1 (3 coins) but 3+3 (2 coins) is better', 'It never finishes', 'It returns -1', 'It works fine'], answer: 0, why: 'Taking the 4 first leaves 2, which needs two 1s. Grabbing big coins early can block the best answer.' },
          { q: 'Time and extra space with amount A and k coins?', options: ['O(A·k) time, O(A) space', 'O(kᴬ) time, O(1) space', 'O(A + k) time, O(k) space', 'O(A²) time, O(A²) space'], answer: 0, why: 'For each of the A amounts we try all k coins; the table has A + 1 boxes.' },
        ],
      },
    ],
  });

  /* ===================== 9. Maximum Product Subarray ===================== */
  const MPS_CODE = `
int maxProduct(vector<int>& nums) {
    int best = nums[0];
    int hi = nums[0], lo = nums[0];  // biggest / smallest product ending here
    for (int i = 1; i < nums.size(); i++) {
        int x = nums[i];
        if (x < 0) swap(hi, lo);     // a negative flips big and small
        hi = max(x, hi * x);         // start fresh at x, or extend
        lo = min(x, lo * x);
        best = max(best, hi);
    }
    return best;
}`;
  function mpsFrames(nums) {
    const n = nums.length, F = [];
    const H = Array(n).fill(''), L = Array(n).fill('');
    const fr = (o) => ({ a: Object.assign({ arr: nums.slice(), title: 'nums' }, o.a), h: Object.assign({ arr: H.slice(), title: 'hi = biggest product of a block ending here' }, o.h), l: Object.assign({ arr: L.slice(), title: 'lo = smallest product of a block ending here' }, o.l), line: o.line, vars: o.vars, msg: o.msg, wait: o.wait });
    let best = nums[0], hi = nums[0], lo = nums[0], bestAt = 0;
    H[0] = hi; L[0] = lo;
    F.push(fr({ a: { marks: { 0: 'active' } }, h: { marks: { 0: 'done' } }, l: { marks: { 0: 'done' } }, line: [3, 2], vars: { hi, lo, best }, msg: `The only block ending at index 0 is [${nums[0]}]. hi = lo = best = <b>${nums[0]}</b>.` }));
    for (let i = 1; i < n; i++) {
      const x = nums[i];
      const done = fill(i, () => 'done');
      F.push(fr({ a: { marks: { [i]: 'active' }, ptrs: { i } }, h: { marks: Object.assign({}, done, { [i - 1]: 'cmp' }) }, l: { marks: Object.assign({}, done, { [i - 1]: 'cmp' }) }, line: 5, vars: { i, x, hi, lo, best }, msg: `x = <b>${x}</b>. Every block ending here is either just [${x}] or the block ending at ${i - 1} times ${x}.` }));
      if (x < 0) {
        [hi, lo] = [lo, hi];
        F.push(fr({ a: { marks: { [i]: 'no' }, ptrs: { i } }, h: { marks: Object.assign({}, done, { [i - 1]: 'swap' }) }, l: { marks: Object.assign({}, done, { [i - 1]: 'swap' }) }, line: 6, vars: { i, x, hi, lo, best }, msg: `x is negative! Multiplying flips signs: the smallest product becomes the biggest. <b>Swap</b> hi and lo → hi = ${hi}, lo = ${lo}.` }));
      }
      const nh = Math.max(x, hi * x), nl = Math.min(x, lo * x);
      F.push(fr({ a: { marks: { [i]: 'active' }, ptrs: { i } }, h: { marks: Object.assign({}, done, { [i - 1]: 'cmp' }) }, l: { marks: Object.assign({}, done, { [i - 1]: 'cmp' }) }, line: [7, 8], vars: { i, x, hi, lo }, msg: `hi = max(${x}, ${hi} × ${x}) = <b>${nh}</b>. lo = min(${x}, ${lo} × ${x}) = <b>${nl}</b>.` }));
      hi = nh; lo = nl; H[i] = hi; L[i] = lo;
      const improved = hi > best;
      if (improved) { best = hi; bestAt = i; }
      F.push(fr({ a: { ptrs: { i } }, h: { marks: Object.assign({}, done, { [i]: improved ? 'yes' : 'done' }) }, l: { marks: Object.assign({}, done, { [i]: 'done' }) }, line: 9, vars: { i, hi, lo, best }, msg: improved ? `${hi} beats the old best. best = <b>${best}</b>.` : `best stays <b>${best}</b>.`, wait: 0.7 }));
    }
    const hm = fill(n, () => 'done'); hm[bestAt] = 'found';
    F.push(fr({ h: { marks: hm, ptrsUp: { ans: bestAt } }, l: { marks: fill(n, () => 'done') }, line: 11, vars: { answer: best }, msg: `The biggest product of any block is <b>${best}</b> (a block ending at index ${bestAt}). 🎉`, wait: 2.5 }));
    return F;
  }

  DSA.problem({
    slug: 'max-product-subarray', cat: 'dp-1d', n: 9,
    title: 'Maximum Product Subarray', diff: 'Medium', pattern: 'DP: track biggest and smallest', chapter: 'dynamic-programming',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>Find the <b>block of neighbouring numbers (subarray)</b> whose <b>product</b> is as big as possible, and return that product. Numbers can be negative or zero.</p>
<p>Example: <code>[4, -1, 2, 5]</code> → <b>10</b> (block [2, 5]). And <code>[-3, 2, -2]</code> → <b>12</b>: two negatives multiply to a positive.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1500,
            build: () => [
              { arr: [4, -1, 2, 5], msg: 'Which block has the biggest product?' },
              { arr: [4, -1, 2, 5], marks: { 2: 'found', 3: 'found' }, range: [2, 3], msg: '2 × 5 = <b>10</b>. Reaching back to the −1 would ruin it.' },
              { arr: [-3, 2, -2], msg: 'Now this one.' },
              { arr: [-3, 2, -2], marks: { 0: 'found', 1: 'found', 2: 'found' }, range: [0, 2], msg: '−3 × 2 × −2 = <b>12</b>. Two negatives cancel out!' },
            ],
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'The slow way: multiply every block', tag: 'Idea',
        text: `<p>For each start, extend to every end, keeping a running product. That's every block: about n²/2 of them → <b>O(n²)</b>.</p>`,
        visual(stage) {
          const arr = [2, -3, -2, 1];
          DSA.scene(stage, {
            speed: 700,
            build() {
              const F = []; let best = -Infinity, c = 0;
              for (let i = 0; i < arr.length; i++) { let p = 1; for (let j = i; j < arr.length; j++) { p *= arr[j]; c++; best = Math.max(best, p); F.push({ arr, range: [i, j], marks: fill(arr.length, (k) => (k >= i && k <= j ? 'cmp' : '')), vars: { blocks: c, product: p, best }, msg: `Block ${i}..${j}: product ${p}.` }); } }
              F.push({ arr, marks: { 0: 'found', 1: 'found', 2: 'found' }, range: [0, 2], vars: { blocks: c, best }, msg: `Best = <b>${best}</b> after checking all ${c} blocks.`, wait: 2 });
              return F;
            },
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'The key idea: keep the worst too', tag: 'Analogy',
        text: `<p>With sums, a bad (negative) running total is useless. With products, it's a <b>hidden treasure</b>: one more negative number flips the most negative product into the most positive one.</p>
<p>So at each spot keep two numbers: <b>hi</b> (biggest product ending here) and <b>lo</b> (smallest). When x is negative, they swap roles. One pass → <b>O(n)</b>.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1700,
            build: () => [
              { a: { arr: [-3, 2, -2], marks: { 0: 'active' } }, h: { arr: [-3, '', ''] }, l: { arr: [-3, '', ''] }, msg: 'Start: hi = lo = −3.' },
              { a: { arr: [-3, 2, -2], marks: { 1: 'active' } }, h: { arr: [-3, 2, ''] }, l: { arr: [-3, -6, ''] }, msg: 'x = 2: hi = max(2, −3×2) = 2. lo = min(2, −6) = <b>−6</b>. Keep that −6!' },
              { a: { arr: [-3, 2, -2], marks: { 2: 'no' } }, h: { arr: [-3, 2, ''], marks: { 1: 'swap' } }, l: { arr: [-3, -6, ''], marks: { 1: 'swap' } }, msg: 'x = −2 is negative: swap, so hi = −6, lo = 2.' },
              { a: { arr: [-3, 2, -2] }, h: { arr: [-3, 2, 12], marks: { 2: 'found' } }, l: { arr: [-3, -6, -4] }, msg: 'hi = max(−2, −6 × −2) = <b>12</b>. The "worst" became the best.' },
            ],
            view: (b) => rows(b, [{ key: 'a', title: 'nums' }, { key: 'h', title: 'hi' }, { key: 'l', title: 'lo' }]),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>Top: the numbers. Middle: <code>hi</code>, the biggest product of a block ending at each index. Bottom: <code>lo</code>, the smallest.</p>
<ol><li>If x &lt; 0, swap hi and lo.</li><li><code>hi = max(x, hi·x)</code>, <code>lo = min(x, lo·x)</code>.</li><li><code>best = max(best, hi)</code>.</li></ol>
<p>A zero resets both to 0, and the next number starts a fresh block.</p>`,
        visual(stage) {
          V.player(stage, {
            code: MPS_CODE, codeTitle: 'max_product_subarray.cpp',
            inputs: [{ name: 'nums', label: 'nums', value: '2, -3, 0, -2, 4, -1' }],
            hint: 'Up to 10 numbers from -9 to 9.',
            parse: (v) => ({ nums: V.parseNums(v.nums, { min: 1, max: 10, lo: -9, hi: 9 }) }),
            build: (d) => mpsFrames(d.nums),
            view: (b) => rows(b, [{ key: 'a' }, { key: 'h' }, { key: 'l' }]),
            vizClass: 'tall',
            legend: [['active', 'current number'], ['cmp', 'previous hi / lo'], ['swap', 'swapped'], ['done', 'filled'], ['found', 'best']],
            random: () => ({ nums: V.randInts(rnd(5, 8), -5, 5).join(', ') }),
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'Why do we track the smallest product (lo) as well?', options: ['A later negative number can turn it into the biggest', 'To find the minimum product too', 'For zeros only', 'It is not needed'], answer: 0, why: 'A very negative product times a negative number becomes a very large positive one.' },
          { q: 'hi = 3, lo = −6, next x = −4. After the step, what is hi?', options: ['−12', '24', '12', '−4'], answer: 1, why: 'x is negative, so swap (hi = −6, lo = 3). Then hi = max(−4, −6 × −4) = 24.' },
          { q: 'Time and extra space?', options: ['O(n) time, O(1) space', 'O(n²) time, O(1) space', 'O(n) time, O(n) space only', 'O(n log n) time, O(1) space'], answer: 0, why: 'One pass with three variables.' },
        ],
      },
    ],
  });

  /* ===================== 10. Word Break ===================== */
  const WB_CODE = `
bool wordBreak(string s, vector<string>& words) {
    int n = s.size();
    vector<bool> dp(n + 1, false);  // dp[i]: first i letters split into words
    dp[0] = true;                   // the empty start is fine
    for (int i = 1; i <= n; i++) {
        for (string& w : words) {
            int L = w.size();
            if (L <= i && dp[i - L] && s.substr(i - L, L) == w) {
                dp[i] = true;       // good start + the word w
                break;
            }
        }
    }
    return dp[n];
}`;
  function wbFrames(s, words) {
    const n = s.length, F = [], chars = s.split(''), dp = Array(n + 1).fill(false);
    const fr = (o) => ({ a: Object.assign({ arr: chars, title: 's' }, o.a), d: Object.assign({ arr: show(dp), title: 'dp[i] = can the first i letters be split into words? (T / F)' }, o.d), line: o.line, vars: o.vars, msg: o.msg, wait: o.wait });
    const dmk = (upto) => fill(upto + 1, (k) => (dp[k] ? 'done' : 'dim'));
    F.push(fr({ line: 3, vars: { words: words.join(',') }, msg: `Words: ${words.map((w) => '"' + w + '"').join(', ')}. Box i answers: can "first i letters" be cut into words?` }));
    dp[0] = true;
    F.push(fr({ d: { arr: show(dp), marks: { 0: 'active' } }, line: 4, vars: { words: words.join(',') }, msg: 'Zero letters: <b>T</b> (nothing to cut).' }));
    for (let i = 1; i <= n; i++) {
      const dm = dmk(i - 1);
      F.push(fr({ a: { range: [0, i - 1] }, d: { arr: show(dp), marks: Object.assign({}, dm, { [i]: 'active' }), ptrs: { i } }, line: 5, vars: { i, prefix: s.slice(0, i) }, msg: `"<b>${s.slice(0, i)}</b>": does some word end exactly here?`, wait: 0.6 }));
      for (const w of words) {
        const L = w.length;
        if (L > i) continue;
        const piece = s.slice(i - L, i);
        const am = fill(n, (k) => (k >= i - L && k < i ? (piece === w ? 'yes' : 'no') : ''));
        const vv = { i, w, 'dp[i-L]': S(dp[i - L]), piece };
        if (!dp[i - L]) {
          F.push(fr({ a: { marks: am, range: [i - L, i - 1] }, d: { arr: show(dp), marks: Object.assign({}, dm, { [i - L]: 'no', [i]: 'active' }), ptrs: { i } }, line: 8, vars: vv, msg: `"${w}" would start at ${i - L}, but dp[${i - L}] = F (the part before can't be split).`, wait: 0.7 }));
          continue;
        }
        if (piece !== w) {
          F.push(fr({ a: { marks: am, range: [i - L, i - 1] }, d: { arr: show(dp), marks: Object.assign({}, dm, { [i - L]: 'cmp', [i]: 'active' }), ptrs: { i } }, line: 8, vars: vv, msg: `dp[${i - L}] = T, but the last ${L} letters are "${piece}", not "${w}".`, wait: 0.7 }));
          continue;
        }
        dp[i] = true;
        F.push(fr({ a: { marks: am, range: [i - L, i - 1] }, d: { arr: show(dp), marks: Object.assign({}, dm, { [i - L]: 'cmp', [i]: 'done' }), ptrs: { i } }, line: [9, 8], vars: vv, msg: `dp[${i - L}] = T and the last ${L} letters are "<b>${w}</b>". So dp[${i}] = <b>T</b>.` }));
        break;
      }
      if (!dp[i]) F.push(fr({ a: { range: [0, i - 1] }, d: { arr: show(dp), marks: Object.assign({}, dm, { [i]: 'no' }), ptrs: { i } }, line: 5, vars: { i, 'dp[i]': 'F' }, msg: `No word fits. dp[${i}] stays <b>F</b>.`, wait: 0.7 }));
    }
    const m = dmk(n); m[n] = dp[n] ? 'found' : 'no';
    F.push(fr({ d: { arr: show(dp), marks: m, ptrsUp: { ans: n } }, line: 14, vars: { answer: dp[n] ? 'true' : 'false' }, msg: dp[n] ? `dp[${n}] = T: "${s}" <b>can</b> be split into words. 🎉` : `dp[${n}] = F: "${s}" <b>can't</b> be split into these words.`, wait: 2.5 }));
    return F;
  }

  DSA.problem({
    slug: 'word-break', cat: 'dp-1d', n: 10,
    title: 'Word Break', diff: 'Medium', pattern: 'DP: good prefix + one word', chapter: 'dynamic-programming',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>You get a string with no spaces and a list of words. Can you put spaces in the string so that <b>every piece is a word from the list</b>? Words may be used more than once.</p>
<p>Example: <code>"icecream"</code> with words [ice, cream, am] → <b>true</b> ("ice cream").</p>`,
        visual(stage) {
          const s = 'icecream'.split('');
          DSA.scene(stage, {
            speed: 1400,
            build: () => [
              { arr: s, msg: 'Words: ice, cream, am.' },
              { arr: s, marks: { 0: 'done', 1: 'done', 2: 'done' }, range: [0, 2], msg: '"ice" is a word…' },
              { arr: s, marks: fill(8, (k) => (k < 3 ? 'done' : 'purple')), range: [3, 7], msg: '…and "cream" is a word. So the answer is <b>true</b>.' },
            ],
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'The slow way: try every cut', tag: 'Idea',
        text: `<p>Recursively: try every word that matches at the front, then solve the rest of the string.</p>
<p>The same leftover pieces get solved many times. In bad cases (like "aaaa…b" with words a, aa) this is <b>exponential</b>.</p>`,
        visual(stage) {
          const s = 'aaaab';
          DSA.scene(stage, {
            speed: 850,
            build: () => callTreeFrames(0, (p) => (p >= 4 ? [null, null] : [p + 1 <= 4 ? p + 1 : null, p + 2 <= 4 ? p + 2 : null]), (p) => s.slice(p), 'None of them can finish, since "b" is never a word, yet we explored every path.'),
            view: (b) => V.treeView(b, { width: 760, r: 22, maxWidth: 600, minDepth: 4 }),
            vizClass: 'tall',
          });
        },
      },
      {
        title: 'The key idea: remember good cut points', tag: 'Analogy',
        text: `<p>Think of laying tiles (words) from left to right. Mark every position where tiling so far <b>works perfectly</b>.</p>
<p>Position i is good if some word w <b>ends exactly at i</b> and the position just before it (i − |w|) was good:</p>
<p><b>dp[i] = true if for some word w: dp[i − len(w)] and s ends with w at i.</b></p>
<p>That's O(n × words × word length) instead of exponential.</p>`,
        visual(stage) {
          const s = 'icecream'.split('');
          DSA.scene(stage, {
            speed: 1500,
            build: () => [
              { a: { arr: s }, d: { arr: ['T', 'F', 'F', '?', '', '', '', '', ''], marks: { 3: 'active' } }, msg: 'Position 3 ("ice").' },
              { a: { arr: s, marks: { 0: 'yes', 1: 'yes', 2: 'yes' }, range: [0, 2] }, d: { arr: ['T', 'F', 'F', 'T', '', '', '', '', ''], marks: { 0: 'cmp', 3: 'done' } }, msg: '"ice" ends here and dp[0] = T → dp[3] = <b>T</b>.' },
              { a: { arr: s, marks: fill(8, (k) => (k >= 3 ? 'yes' : '')), range: [3, 7] }, d: { arr: ['T', 'F', 'F', 'T', 'F', 'F', 'F', 'F', '?'], marks: { 3: 'cmp', 8: 'active' } }, msg: 'At the end: "cream" ends here and dp[3] = T…' },
              { a: { arr: s }, d: { arr: ['T', 'F', 'F', 'T', 'F', 'F', 'F', 'F', 'T'], marks: { 8: 'found' } }, msg: '…so dp[8] = <b>T</b>.' },
            ],
            view: (b) => rows(b, [{ key: 'a', title: 's' }, { key: 'd', title: 'dp' }]),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>Top: the letters (bracket = the piece we're testing). Bottom: <code>dp</code>, T/F for each cut position 0..n.</p>
<p>For every i, try each word: it must fit, the box where it would start must be T, and the letters must match.</p>`,
        visual(stage) {
          V.player(stage, {
            code: WB_CODE, codeTitle: 'word_break.cpp',
            inputs: [{ name: 's', label: 's', value: 'redcarpet' }, { name: 'words', label: 'words', value: 'red, car, carp, pet, et' }],
            hint: 'Up to 12 letters, and up to 6 words.',
            speed: 900,
            parse: (v) => {
              const s = parseWord(v.s.toLowerCase(), 's', { max: 12 });
              const words = String(v.words).toLowerCase().split(/[\s,]+/).filter(Boolean);
              if (!words.length) throw new Error('Please type at least one word.');
              if (words.length > 6) throw new Error('Please use at most 6 words.');
              words.forEach((w) => parseWord(w, 'each word', { max: 8 }));
              return { s, words: [...new Set(words)] };
            },
            build: (d) => wbFrames(d.s, d.words),
            view: (b) => rows(b, [{ key: 'a' }, { key: 'd' }]),
            legend: [['active', 'position now'], ['cmp', 'where the word starts (T)'], ['yes', 'letters match'], ['no', 'no match / F'], ['done', 'T']],
            random: () => {
              const pool = ['ab', 'ba', 'a', 'bab', 'abb', 'b'];
              const words = pool.filter(() => Math.random() < 0.5).slice(0, 4);
              if (!words.length) words.push('ab');
              let s = ''; while (s.length < 7) s += words[rnd(0, words.length - 1)];
              s = s.slice(0, 10);
              if (Math.random() < 0.4) s = s.slice(0, -1) + 'c';
              return { s, words: words.join(', ') };
            },
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Two quick questions.</p>',
        quiz: [
          { q: 'What does dp[i] = true mean?', options: ['The first i letters can be split into words from the list', 'Letter i is a word', 'There are i words', 'The word at i is the longest'], answer: 0, why: 'dp is about prefixes: s[0..i−1] can be fully cut into dictionary words.' },
          { q: 'n letters and m words of length up to L. Time of this DP?', options: ['O(n · m · L)', 'O(2ⁿ)', 'O(n + m)', 'O(m²)'], answer: 0, why: 'For each of n positions we try m words, and comparing a word costs up to L.' },
        ],
      },
    ],
  });

  /* ===================== 11. Longest Increasing Subsequence ===================== */
  const LIS_CODE = `
int lengthOfLIS(vector<int>& nums) {
    int n = nums.size(), best = 1;
    vector<int> dp(n, 1);        // dp[i] = longest rising chain ending at i
    for (int i = 1; i < n; i++) {
        for (int j = 0; j < i; j++) {
            if (nums[j] < nums[i]) {
                dp[i] = max(dp[i], dp[j] + 1);   // put nums[i] after j's chain
            }
        }
        best = max(best, dp[i]);
    }
    return best;
}`;
  function lisFrames(nums) {
    const n = nums.length, F = [], dp = Array(n).fill(null), from = Array(n).fill(-1);
    const fr = (o) => ({ a: Object.assign({ arr: nums.slice(), title: 'nums' }, o.a), d: Object.assign({ arr: show(dp), title: 'dp[i] = longest increasing chain that ends at i' }, o.d), line: o.line, vars: o.vars, msg: o.msg, wait: o.wait });
    let best = 1;
    dp.fill(1);
    F.push(fr({ d: { arr: show(dp) }, line: [3, 2], vars: { best }, msg: 'Every number alone is a chain of length <b>1</b>, so start all boxes at 1.' }));
    for (let i = 1; i < n; i++) {
      const dm = fill(i, () => 'done');
      F.push(fr({ a: { marks: { [i]: 'active' }, ptrs: { i } }, d: { arr: show(dp), marks: Object.assign({}, dm, { [i]: 'active' }), ptrs: { i } }, line: 4, vars: { i, 'nums[i]': nums[i], 'dp[i]': dp[i] }, msg: `Which earlier chain can <b>${nums[i]}</b> be added to the end of?`, wait: 0.6 }));
      for (let j = 0; j < i; j++) {
        const am = { [i]: 'active', [j]: nums[j] < nums[i] ? 'cmp' : 'no' };
        const ptrs = { j, i };
        if (nums[j] < nums[i]) {
          if (dp[j] + 1 > dp[i]) {
            dp[i] = dp[j] + 1; from[i] = j;
            F.push(fr({ a: { marks: am, ptrs }, d: { arr: show(dp), marks: Object.assign({}, dm, { [j]: 'cmp', [i]: 'active' }), ptrs }, line: [7, 6], vars: { i, j, 'dp[j]': dp[j], 'dp[i]': dp[i] }, msg: `${nums[j]} &lt; ${nums[i]}: add ${nums[i]} to j's chain → dp[${j}] + 1 = <b>${dp[i]}</b>. Better!`, wait: 0.8 }));
          } else {
            F.push(fr({ a: { marks: am, ptrs }, d: { arr: show(dp), marks: Object.assign({}, dm, { [j]: 'cmp', [i]: 'active' }), ptrs }, line: 6, vars: { i, j, 'dp[j]': dp[j], 'dp[i]': dp[i] }, msg: `${nums[j]} &lt; ${nums[i]}: dp[${j}] + 1 = ${dp[j] + 1}, not better than ${dp[i]}.`, wait: 0.6 }));
          }
        } else {
          F.push(fr({ a: { marks: am, ptrs }, d: { arr: show(dp), marks: Object.assign({}, dm, { [i]: 'active' }), ptrs }, line: 6, vars: { i, j, 'dp[i]': dp[i] }, msg: `${nums[j]} is not smaller than ${nums[i]}. Can't go after it.`, wait: 0.45 }));
        }
      }
      best = Math.max(best, dp[i]);
      F.push(fr({ a: { ptrs: { i } }, d: { arr: show(dp), marks: Object.assign({}, dm, { [i]: 'done' }), ptrs: { i } }, line: 10, vars: { i, 'dp[i]': dp[i], best }, msg: `dp[${i}] = <b>${dp[i]}</b>. best = ${best}.`, wait: 0.6 }));
    }
    let end = 0; for (let k = 1; k < n; k++) if (dp[k] > dp[end]) end = k;
    const chain = []; for (let k = end; k >= 0; k = from[k]) chain.push(k);
    const am = fill(n, (k) => (chain.includes(k) ? 'found' : 'dim'));
    const m = fill(n, () => 'done'); m[end] = 'found';
    F.push(fr({ a: { marks: am }, d: { arr: show(dp), marks: m, ptrsUp: { ans: end } }, line: 12, vars: { answer: best }, msg: `Longest increasing subsequence: length <b>${best}</b>, e.g. ${chain.reverse().map((k) => nums[k]).join(' → ')} (green). 🎉`, wait: 2.5 }));
    return F;
  }

  DSA.problem({
    slug: 'lis', cat: 'dp-1d', n: 11,
    title: 'Longest Increasing Subsequence', diff: 'Medium', pattern: 'DP: best chain ending here', chapter: 'dynamic-programming',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>Pick some numbers from the list, <b>keeping their order</b> (you may skip numbers), so that each picked number is <b>bigger than the one before</b>. How many can you pick at most?</p>
<p>Example: <code>[5, 2, 8, 6, 3, 6, 9, 7]</code> → <b>4</b>, e.g. 2, 3, 6, 9.</p>`,
        visual(stage) {
          const a = [5, 2, 8, 6, 3, 6, 9, 7];
          DSA.scene(stage, {
            speed: 1500,
            build: () => [
              { arr: a, msg: 'Pick numbers left to right, each bigger than the last.' },
              { arr: a, marks: { 0: 'cmp', 2: 'cmp', 6: 'cmp' }, msg: '5, 8, 9 works: length 3.' },
              { arr: a, marks: { 1: 'found', 4: 'found', 5: 'found', 6: 'found' }, msg: '2, 3, 6, 9 is longer: <b>4</b>. Nothing longer exists.' },
            ],
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'The slow way: try every selection', tag: 'Idea',
        text: `<p>Each number is either picked or not, so there are <b>2ⁿ</b> selections. Check each one for "always going up".</p>
<p>For 30 numbers that's over a billion selections.</p>`,
        visual(stage) {
          const a = [3, 1, 2, 4];
          DSA.scene(stage, {
            speed: 650,
            build() {
              const F = []; let best = 0, c = 0;
              for (let mask = 1; mask < 16; mask++) {
                const pick = []; for (let k = 0; k < 4; k++) if (mask & (1 << k)) pick.push(k);
                c++;
                const ok = pick.every((k, t) => t === 0 || a[pick[t - 1]] < a[k]);
                if (ok) best = Math.max(best, pick.length);
                F.push({ arr: a, marks: fill(4, (k) => (pick.includes(k) ? (ok ? 'done' : 'no') : '')), vars: { tried: c, best }, msg: `${pick.map((k) => a[k]).join(', ')} → ${ok ? 'rising' : 'not rising'}.` });
              }
              return F;
            },
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'The key idea: the best chain that ENDS here', tag: 'Analogy',
        text: `<p>Imagine stacking boxes where each new box must be bigger than the one under it. For each number, ask: <b>"what's the tallest stack I can finish with this number on top?"</b></p>
<p>Look back at every smaller number j before it: you can put nums[i] on top of j's stack.</p>
<p><b>dp[i] = 1 + max(dp[j]) over j &lt; i with nums[j] &lt; nums[i]</b> (or 1 if none). Answer = the biggest dp. Time <b>O(n²)</b>.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1600,
            build: () => [
              { a: { arr: [5, 2, 8, 6], marks: { 3: 'active' } }, d: { arr: [1, 1, 2, '?'], marks: { 3: 'active' } }, msg: 'dp for 5, 2, 8 is 1, 1, 2. Now 6.' },
              { a: { arr: [5, 2, 8, 6], marks: { 0: 'cmp', 1: 'cmp', 2: 'no', 3: 'active' } }, d: { arr: [1, 1, 2, '?'], marks: { 0: 'cmp', 1: 'cmp', 3: 'active' } }, msg: '5 and 2 are smaller (6 can go on top); 8 is bigger (no).' },
              { a: { arr: [5, 2, 8, 6] }, d: { arr: [1, 1, 2, 2], marks: { 3: 'done' } }, msg: 'Best is 1 + max(1, 1) = <b>2</b> (e.g. 5 → 6).' },
            ],
            view: (b) => rows(b, [{ key: 'a', title: 'nums' }, { key: 'd', title: 'dp' }]),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>For each i, look at every j before it. If <code>nums[j] &lt; nums[i]</code>, nums[i] can extend j's chain: <code>dp[i] = max(dp[i], dp[j] + 1)</code>.</p>
<p>At the end we follow the chain back to show one longest subsequence.</p>
<div class="tip blue">There's also an O(n log n) method (keep the smallest possible tail for each length, and binary search). Learn this one first.</div>`,
        visual(stage) {
          V.player(stage, {
            code: LIS_CODE, codeTitle: 'lis.cpp',
            inputs: [{ name: 'nums', label: 'nums', value: '5, 2, 8, 6, 3, 6, 9, 7' }],
            hint: 'Up to 10 numbers.',
            speed: 900,
            parse: (v) => ({ nums: V.parseNums(v.nums, { min: 1, max: 10 }) }),
            build: (d) => lisFrames(d.nums),
            view: (b) => rows(b, [{ key: 'a' }, { key: 'd' }]),
            legend: [['active', 'nums[i]'], ['cmp', 'smaller j it can follow'], ['no', 'not smaller'], ['done', 'filled'], ['found', 'the chain']],
            random: () => ({ nums: V.randInts(rnd(6, 10), 1, 20).join(', ') }),
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'Why does dp[i] mean "longest chain ENDING at i" instead of "longest chain in nums[0..i]"?', options: ['So we know the last number and can check if nums[i] is bigger than it', 'It uses less memory', 'It is the same thing', 'To make the answer dp[n-1]'], answer: 0, why: 'To extend a chain we must compare with its last element. Fixing the end at j tells us that element: nums[j].' },
          { q: 'What is the final answer?', options: ['dp[n-1]', 'The largest value in dp', 'dp[0]', 'The sum of dp'], answer: 1, why: 'The longest chain can end anywhere, so take the maximum over all i.' },
          { q: 'Time and space of this DP?', options: ['O(n²) time, O(n) space', 'O(n) time, O(1) space', 'O(2ⁿ) time, O(n) space', 'O(n³) time, O(n²) space'], answer: 0, why: 'Two nested loops over i and j < i; one dp array of size n.' },
        ],
      },
    ],
  });

  /* ===================== 12. Partition Equal Subset Sum ===================== */
  const PART_CODE = `
bool canPartition(vector<int>& nums) {
    int total = 0;
    for (int x : nums) total += x;
    if (total % 2 == 1) return false;     // odd total: can't split evenly
    int target = total / 2;
    vector<bool> dp(target + 1, false);   // dp[s]: some numbers add up to s
    dp[0] = true;                         // pick nothing -> sum 0
    for (int x : nums) {
        for (int s = target; s >= x; s--) {   // go DOWN so x is used once
            if (dp[s - x]) dp[s] = true;      // make s-x, then add x
        }
    }
    return dp[target];
}`;
  function partFrames(nums) {
    const F = [], total = nums.reduce((a, b) => a + b, 0);
    const fr = (o) => ({ a: Object.assign({ arr: nums.slice(), title: 'nums' }, o.a), d: Object.assign({ arr: o.dp ? show(o.dp) : [], title: 'dp[s] = can some of the numbers so far add up to s? (T / F)' }, o.d), line: o.line, vars: o.vars, msg: o.msg, wait: o.wait });
    F.push(fr({ line: 3, vars: { total }, msg: `Add everything up: total = <b>${total}</b>.` }));
    if (total % 2 === 1) {
      F.push(fr({ a: { marks: fill(nums.length, () => 'no') }, line: 4, vars: { total, answer: 'false' }, msg: `${total} is odd, so it can't be split into two equal halves. Return <b>false</b>.`, wait: 2.5 }));
      return F;
    }
    const target = total / 2, dp = Array(target + 1).fill(false);
    F.push(fr({ dp, line: [6, 5], vars: { total, target }, msg: `Each half must be <b>${target}</b>. If some numbers add up to ${target}, the rest do too. So: can we reach sum ${target}?` }));
    dp[0] = true;
    const dmk = () => fill(target + 1, (k) => (dp[k] ? 'done' : ''));
    F.push(fr({ dp, d: { marks: { 0: 'active' } }, line: 7, vars: { target }, msg: 'Picking nothing gives sum 0: dp[0] = <b>T</b>.' }));
    for (let xi = 0; xi < nums.length; xi++) {
      const x = nums[xi];
      const am = fill(nums.length, (k) => (k < xi ? 'done' : k === xi ? 'active' : ''));
      F.push(fr({ dp, a: { marks: am, ptrs: { x: xi } }, d: { marks: dmk() }, line: 8, vars: { x, target }, msg: `Number <b>${x}</b>: every sum we could already make, plus ${x}, is now possible too.`, wait: 0.8 }));
      const added = [];
      for (let s = target; s >= x; s--) {
        if (dp[s - x] && !dp[s]) {
          dp[s] = true; added.push(s);
          F.push(fr({ dp, a: { marks: am, ptrs: { x: xi } }, d: { marks: Object.assign(dmk(), { [s - x]: 'cmp', [s]: 'active' }), ptrs: { s, ['s-' + x]: s - x } }, line: 10, vars: { x, s, 'dp[s-x]': 'T' }, msg: `dp[${s - x}] is T → ${s - x} + ${x} = <b>${s}</b>. dp[${s}] = T.`, wait: 0.75 }));
        }
      }
      F.push(fr({ dp, a: { marks: am, ptrs: { x: xi } }, d: { marks: Object.assign(dmk(), dp[target] ? { [target]: 'found' } : {}) }, line: 9, vars: { x, target, 'dp[target]': S(dp[target]) }, msg: added.length ? `After ${x}: new sums ${added.slice().sort((p, q) => p - q).join(', ')}.${dp[target] ? ` We can reach ${target}!` : ''}` : `${x} made no new sums up to ${target}.`, wait: 0.8 }));
    }
    const m = dmk(); m[target] = dp[target] ? 'found' : 'no';
    F.push(fr({ dp, a: { marks: fill(nums.length, () => 'done') }, d: { marks: m, ptrsUp: { ans: target } }, line: 13, vars: { target, answer: dp[target] ? 'true' : 'false' }, msg: dp[target] ? `dp[${target}] = T: the numbers <b>can</b> be split into two groups of ${target}. 🎉` : `dp[${target}] = F: no group adds up to ${target}, so <b>no</b> equal split.`, wait: 2.5 }));
    return F;
  }

  DSA.problem({
    slug: 'partition-equal-subset', cat: 'dp-1d', n: 12,
    title: 'Partition Equal Subset Sum', diff: 'Medium', pattern: 'DP: which sums can I reach?', chapter: 'dynamic-programming',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>Can you split the list of positive numbers into <b>two groups with the same sum</b>? Every number goes into exactly one group.</p>
<p>Example: <code>[3, 7, 2, 8]</code> → <b>true</b>: {3, 7} and {2, 8} both add up to 10.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1500,
            build: () => [
              { arr: [3, 7, 2, 8], vars: { total: 20 }, msg: 'The total is 20, so each group needs 10.' },
              { arr: [3, 7, 2, 8], marks: { 0: 'purple', 1: 'purple' }, vars: { groupA: 10 }, msg: 'Group A: 3 + 7 = 10.' },
              { arr: [3, 7, 2, 8], marks: { 0: 'purple', 1: 'purple', 2: 'done', 3: 'done' }, vars: { groupA: 10, groupB: 10 }, msg: 'Group B: 2 + 8 = 10. Equal → <b>true</b>.' },
            ],
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'The slow way: try every group', tag: 'Idea',
        text: `<p>Try every possible group A (each number in or out) and check if it adds up to half the total.</p>
<p>That's <b>2ⁿ</b> groups. 40 numbers would mean about a trillion.</p>`,
        visual(stage) {
          const a = [3, 1, 4, 2];
          DSA.scene(stage, {
            speed: 700,
            build() {
              const F = []; let c = 0;
              for (let mask = 1; mask < 16; mask++) {
                const pick = []; for (let k = 0; k < 4; k++) if (mask & (1 << k)) pick.push(k);
                const sum = pick.reduce((t, k) => t + a[k], 0);
                c++;
                const hit = sum === 5;
                F.push({ arr: a, marks: fill(4, (k) => (pick.includes(k) ? (hit ? 'found' : 'cmp') : '')), vars: { tried: c, sum, need: 5 }, msg: hit ? `{${pick.map((k) => a[k]).join(', ')}} = 5. Found a half! (after ${c} tries)` : `{${pick.map((k) => a[k]).join(', ')}} = ${sum}.`, wait: hit ? 2.5 : 1 });
                if (hit) break;
              }
              return F;
            },
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'The key idea: a list of reachable sums', tag: 'Analogy',
        text: `<p>Picture a kitchen scale and a bag of weights. Keep a checklist of <b>every total you can put on the scale</b>. At the start only 0 is possible.</p>
<p>Each new weight x adds new totals: <b>every old total + x</b>. After all weights, check whether half the total is on the list.</p>
<p><b>dp[s] becomes true if dp[s − x] was already true.</b> Time <b>O(n × target)</b>.</p>
<div class="tip">Go through s from <b>big to small</b>. Otherwise x could be added twice in the same round.</div>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1500,
            build: () => [
              { a: { arr: [1, 5, 5] }, d: { arr: ['T', 'F', 'F', 'F', 'F', 'F', 'F'] }, msg: 'Sums 0..6. Only 0 is reachable.' },
              { a: { arr: [1, 5, 5], marks: { 0: 'active' } }, d: { arr: ['T', 'T', 'F', 'F', 'F', 'F', 'F'], marks: { 0: 'cmp', 1: 'active' } }, msg: 'Weight 1: 0 + 1 → <b>1</b>.' },
              { a: { arr: [1, 5, 5], marks: { 1: 'active' } }, d: { arr: ['T', 'T', 'F', 'F', 'F', 'T', 'T'], marks: { 0: 'cmp', 1: 'cmp', 5: 'active', 6: 'active' } }, msg: 'Weight 5: 0 + 5 → <b>5</b>, 1 + 5 → <b>6</b>.' },
              { a: { arr: [1, 5, 5], marks: { 2: 'active' } }, d: { arr: ['T', 'T', 'F', 'F', 'F', 'T', 'T'], marks: { 5: 'found' } }, msg: 'Total 11 is odd, so no split here. But the idea is the same: look at dp[target].' },
            ],
            view: (b) => rows(b, [{ key: 'a', title: 'weights' }, { key: 'd', title: 'reachable sums' }]),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>Top: the numbers. Bottom: <code>dp[s]</code> for every sum from 0 to half the total.</p>
<ol><li>If the total is odd → false.</li><li>For each x, for s from target down to x: if <code>dp[s-x]</code>, set <code>dp[s]</code>.</li><li>Answer: <code>dp[target]</code>.</li></ol>`,
        visual(stage) {
          V.player(stage, {
            code: PART_CODE, codeTitle: 'partition_equal_subset.cpp',
            inputs: [{ name: 'nums', label: 'nums', value: '3, 7, 2, 8, 4' }],
            hint: 'Up to 8 numbers from 1 to 20, total at most 40.',
            speed: 1000,
            parse: (v) => {
              const nums = V.parseNums(v.nums, { min: 1, max: 8, lo: 1, hi: 20 });
              if (nums.reduce((a, b) => a + b, 0) > 40) throw new Error('Please keep the total at most 40 so the table fits on screen.');
              return { nums };
            },
            build: (d) => partFrames(d.nums),
            view: (b) => rows(b, [{ key: 'a' }, { key: 'd' }]),
            legend: [['active', 'number / sum now'], ['cmp', 'dp[s − x] it comes from'], ['done', 'reachable (T)'], ['found', 'target reached']],
            random: () => { let a; do { a = V.randInts(rnd(3, 6), 1, 9); } while (a.reduce((p, q) => p + q, 0) > 40); return { nums: a.join(', ') }; },
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'nums = [2, 3, 4]. Can it be split evenly?', options: ['Yes', 'No: the total 9 is odd', 'No: 4 is too big', 'Yes: {2, 3} and {4}'], answer: 1, why: 'Equal halves need an even total. 9 is odd, so the answer is false right away.' },
          { q: 'Why does the inner loop go from target DOWN to x?', options: ['So each number is used at most once', 'It is faster', 'To find the biggest sum first', 'No reason'], answer: 0, why: 'Going down, dp[s − x] still holds last round\'s value. Going up, a sum we just made with x could be used again with the same x.' },
          { q: 'Time and space with n numbers and target T (half the total)?', options: ['O(n·T) time, O(T) space', 'O(2ⁿ) time, O(1) space', 'O(n log n) time, O(n) space', 'O(T²) time, O(T²) space'], answer: 0, why: 'For each of the n numbers we sweep the T + 1 boxes once.' },
        ],
      },
    ],
  });
})();
