/* Chapter 12 — Dynamic programming basics: memoization, tabulation, stairs, grid paths, coin change */
(function () {
  const h = V.h;
  const cl = (o) => JSON.parse(JSON.stringify(o));
  const fibVal = (k) => { let a = 0, b = 1; for (let i = 0; i < k; i++) [a, b] = [b, a + b]; return a; };
  const plainCalls = (n) => 2 * fibVal(n + 1) - 1;          // calls made by plain recursive fib(n)
  const memoCalls = (n) => (n < 2 ? 1 : 2 * n - 1);          // calls made by memoized fib(n)

  /* ---------- small custom views ---------- */

  // Several views in one visual. Each part maps the frame to what its view expects.
  function combo(box, parts) {
    const wrap = h('div', { style: { display: 'flex', flexDirection: 'column', gap: '4px', width: '100%', alignItems: 'center' } });
    box.appendChild(wrap);
    const views = parts.map((p) => {
      const el = h('div', { style: { display: 'flex', justifyContent: 'center', width: '100%' } });
      wrap.appendChild(el);
      return { v: p.make(el), map: p.map };
    });
    return { update(f, i, all) { views.forEach((x) => x.v.update(x.map ? x.map(f) : f, i, all)); } };
  }

  // A column of text lines. frame: lines [html], lm {i: cls}
  function linesView(box, opts = {}) {
    const wrap = h('div', { style: { display: 'flex', flexDirection: 'column', gap: '6px', width: '100%', maxWidth: (opts.maxW || 440) + 'px', margin: '0 auto' } });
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

  // A staircase. frame: vals [number|null] for steps 0..n, marks {i: cls}, who (step the climber stands on)
  function stairsView(box) {
    const W = 48, STEP = 15, BASE = 30;
    const wrap = h('div', { style: { position: 'relative', margin: '40px auto 30px', transformOrigin: 'top center' } });
    box.appendChild(wrap);
    const person = h('div', { style: { position: 'absolute', fontSize: '26px', lineHeight: '1', transition: 'transform .45s cubic-bezier(.4,.1,.2,1)', zIndex: '2' } }, '🧗');
    wrap.appendChild(person);
    let els = [];
    return {
      update(f) {
        const vals = f.vals || [];
        const n = vals.length;
        const H = BASE + (n - 1) * STEP;
        const needW = n * W;
        wrap.style.width = needW + 'px';
        wrap.style.height = H + 'px';
        if (els.length !== n) {
          els.forEach((e) => e.remove());
          els = vals.map((_, i) => {
            const e = h('div', { style: { position: 'absolute', bottom: '0', left: i * W + 'px', width: W - 2 + 'px', height: BASE + i * STEP + 'px', borderRadius: '8px 8px 2px 2px', border: '2px solid var(--line)', background: 'var(--surface)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-start', paddingTop: '4px', fontFamily: 'var(--mono)', fontWeight: '700', fontSize: '15px', transition: 'background .3s, border-color .3s' } },
              h('span', { class: 'v' }), h('span', { style: { position: 'absolute', bottom: '-20px', fontSize: '11px', color: 'var(--muted)', fontWeight: '500' } }, String(i)));
            wrap.appendChild(e);
            return e;
          });
        }
        els.forEach((e, i) => {
          const m = f.marks && f.marks[i];
          e.style.borderColor = m ? `var(--c-${m})` : 'var(--line)';
          e.style.background = m ? `var(--c-${m}-soft)` : 'var(--surface)';
          e.querySelector('.v').textContent = vals[i] == null ? '?' : vals[i];
          e.querySelector('.v').style.color = vals[i] == null ? 'var(--muted)' : 'var(--ink)';
        });
        const w = f.who == null ? 0 : f.who;
        person.style.transform = `translate(${w * W + W / 2 - 14}px, ${H - (BASE + w * STEP) - 30}px)`;
        const avail = Math.max(120, box.clientWidth - 24);
        const sc = Math.min(1, avail / (needW + 20));
        wrap.style.transform = sc < 1 ? `scale(${sc})` : '';
      },
    };
  }

  // Two growing bars: plain recursion calls vs memo calls. frame: k, plain, memo, max
  function racesView(box) {
    const wrap = h('div', { style: { width: '100%', maxWidth: '560px', display: 'flex', flexDirection: 'column', gap: '10px' } });
    const mk = (label, color) => {
      const bar = h('div', { style: { height: '30px', background: color, borderRadius: '8px', transition: 'width .5s', minWidth: '4px', width: '0' } });
      const num = h('div', { style: { fontFamily: 'var(--mono)', fontWeight: '700', fontSize: '18px', color } });
      const row = h('div', null, h('div', { class: 'small muted' }, label), h('div', { style: { background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: '10px', padding: '4px', margin: '4px 0' } }, bar), num);
      wrap.appendChild(row);
      return { bar, num };
    };
    const A = mk('Plain recursion: calls made', 'var(--c-no)');
    const B = mk('With memo (or a table): calls made', 'var(--c-done)');
    box.appendChild(wrap);
    return {
      update(f) {
        A.bar.style.width = Math.max(0.6, (f.plain / f.max) * 100) + '%';
        B.bar.style.width = Math.max(0.6, (f.memo / f.max) * 100) + '%';
        A.num.textContent = f.plain.toLocaleString();
        B.num.textContent = f.memo.toLocaleString();
      },
    };
  }

  /* ---------- 1. the repeated work in fib ---------- */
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
    const F = [{ tree, badges, msg: `Remember this? The call tree of plain recursive <b>fib(${n})</b> from Chapter 6.` }];
    [[n - 2, 'purple'], [n - 3, 'swap'], [1, 'active']].forEach(([k, cls]) => {
      if (k < 1) return;
      const marks = {};
      all.filter((nd) => nd.v === k).forEach((nd) => (marks[nd.id] = cls));
      F.push({ tree, badges, marks, msg: `<b>fib(${k})</b> is solved <b>${Object.keys(marks).length} times</b>. Each time from scratch.` });
    });
    const allMarks = {};
    all.forEach((nd) => (allMarks[nd.id] = 'swap'));
    let seen = {};
    all.forEach((nd) => { if (!seen[nd.v]) { seen[nd.v] = 1; allMarks[nd.id] = 'done'; } });
    F.push({ tree, badges, marks: allMarks, msg: `Only <b>${n + 1}</b> different questions (green), but <b>${all.length}</b> calls. Everything pink is wasted work.` });
    F.push({ tree, badges, marks: allMarks, msg: `For fib(40) it would be over <b>${(Math.floor(plainCalls(40) / 1e6)).toLocaleString()} million</b> calls. We need a memory!`, wait: 2 });
    return F;
  }

  /* ---------- 2. memoization (top-down) ---------- */
  const MEMO_CODE = `
vector<int> memo(50, -1);   // -1 means "not known yet"

int fib(int n) {
    if (n < 2) return n;                 // base case
    if (memo[n] != -1) return memo[n];   // already written down!
    memo[n] = fib(n - 1) + fib(n - 2);   // work it out once...
    return memo[n];                      // ...then reuse it
}`;
  function memoFrames(n) {
    const F = [];
    let tree = null, calls = 0, hits = 0;
    const memo = Array(n + 1).fill(null);
    const state = {}, path = [], badges = {};
    const snap = (extra, am) => {
      const tmarks = {};
      for (const id in state) tmarks[id] = state[id];
      path.forEach((id, i) => (tmarks[id] = i === path.length - 1 ? 'active' : 'cmp'));
      const marks = {};
      memo.forEach((v, k) => (marks[k] = k < 2 ? 'purple' : v == null ? 'empty' : 'done'));
      Object.assign(marks, am || {});
      const labels = {};
      for (let k = 0; k <= Math.min(1, n); k++) labels[k] = ['base', 'yes'];
      return Object.assign({ tree: cl(tree), tmarks, badges: Object.assign({}, badges), arr: memo.map((v, k) => (k < 2 ? k : v == null ? '?' : v)), marks, labels, vars: { calls, 'memo hits': hits } }, extra);
    };
    F.push(snap({ line: 1, msg: `The memo starts empty: <b>?</b> means "not known yet". fib(0) = 0 and fib(1) = 1 are base cases, always known.` }));
    const rec = (k, id, parent, side) => {
      const node = { id, v: k, l: null, r: null };
      if (!parent) tree = node; else parent[side] = node;
      calls++;
      path.push(id);
      F.push(snap({ line: 3, msg: `Call <b>fib(${k})</b>.` }, { [k]: 'active' }));
      let v;
      if (k < 2) {
        v = k;
        badges[id] = '=' + v;
        F.push(snap({ line: 4, msg: `${k} &lt; 2: base case, return <b>${v}</b>.` }, { [k]: 'active' }));
        state[id] = 'done';
      } else if (memo[k] != null) {
        v = memo[k];
        hits++;
        badges[id] = '=' + v;
        state[id] = 'purple';
        path.pop();
        F.push(snap({ line: 5, msg: `memo[${k}] is already <b>${v}</b>. Just read it, no more calls! 📒` }, { [k]: 'found' }));
        return v;
      } else {
        F.push(snap({ line: 6, msg: `memo[${k}] is unknown, so work it out: fib(${k - 1}) + fib(${k - 2}).` }, { [k]: 'active' }));
        const a = rec(k - 1, id + 'L', node, 'l');
        const b = rec(k - 2, id + 'R', node, 'r');
        v = a + b;
        memo[k] = v;
        badges[id] = '=' + v;
        F.push(snap({ line: 6, msg: `Write it down: <b>memo[${k}] = ${a} + ${b} = ${v}</b>.` }, { [k]: 'active' }));
        state[id] = 'done';
        path.pop();
        F.push(snap({ line: 7, msg: `Return <b>${v}</b>.` }, { [k]: 'done' }));
        return v;
      }
      path.pop();
      return v;
    };
    const res = rec(n, 'r', null, null);
    F.push(snap({ line: 7, msg: `fib(${n}) = <b>${res}</b> with only <b>${calls}</b> calls. Plain recursion needed <b>${plainCalls(n)}</b>. 🎉`, wait: 2 }, { [n]: 'found' }));
    return F;
  }

  /* ---------- 3. tabulation (bottom-up) ---------- */
  const TAB_CODE = `
int fib(int n) {
    if (n < 2) return n;
    vector<int> dp(n + 1);
    dp[0] = 0;                          // base cases first
    dp[1] = 1;
    for (int i = 2; i <= n; i++) {      // small -> big
        dp[i] = dp[i - 1] + dp[i - 2];  // both already in the table
    }
    return dp[n];
}`;
  function tabFrames(n) {
    const F = [];
    const dp = Array(n + 1).fill(null);
    const em = () => { const m = {}; dp.forEach((v, k) => (m[k] = v == null ? 'empty' : 'done')); return m; };
    F.push({ arr: dp.slice(), marks: em(), line: 3, msg: `Make a table <b>dp</b> with ${n + 1} empty boxes. dp[i] will hold fib(i).`, vars: { n } });
    dp[0] = 0;
    F.push({ arr: dp.slice(), marks: Object.assign(em(), { 0: 'active' }), line: 4, msg: 'Fill in the <b>base cases</b>: dp[0] = 0…', vars: { n } });
    dp[1] = 1;
    F.push({ arr: dp.slice(), marks: Object.assign(em(), { 1: 'active' }), line: 5, msg: '…and dp[1] = 1.', vars: { n } });
    for (let i = 2; i <= n; i++) {
      F.push({ arr: dp.slice(), ptrs: { i }, marks: Object.assign(em(), { [i - 1]: 'cmp', [i - 2]: 'cmp', [i]: 'active' }), line: 6, msg: `i = ${i}. The two answers we need, dp[${i - 1}] and dp[${i - 2}], are <b>already</b> in the table.`, vars: { n, i } });
      dp[i] = dp[i - 1] + dp[i - 2];
      F.push({ arr: dp.slice(), ptrs: { i }, marks: Object.assign(em(), { [i - 1]: 'cmp', [i - 2]: 'cmp', [i]: 'active' }), line: 7, msg: `dp[${i}] = ${dp[i - 1]} + ${dp[i - 2]} = <b>${dp[i]}</b>.`, vars: { n, i } });
    }
    F.push({ arr: dp.slice(), ptrsUp: { ans: n }, marks: Object.assign(em(), { [n]: 'found' }), line: 9, msg: `Return dp[${n}] = <b>${dp[n]}</b>. One pass, left to right: <b>O(n)</b> time, no recursion at all.`, vars: { n, 'fib(n)': dp[n] }, wait: 2 });
    return F;
  }

  /* ---------- 4. climbing stairs ---------- */
  const STAIRS_CODE = `
int climbStairs(int n) {
    vector<int> ways(n + 1);
    ways[0] = 1;   // at the bottom: 1 way (do nothing)
    ways[1] = 1;   // step 1: only one 1-step
    for (int i = 2; i <= n; i++) {
        // last move: a 1-step from i-1, or a 2-step from i-2
        ways[i] = ways[i - 1] + ways[i - 2];
    }
    return ways[n];
}`;
  function stairsFrames(n) {
    const F = [];
    const w = Array(n + 1).fill(null);
    const dm = () => { const m = {}; w.forEach((v, k) => { if (v != null) m[k] = 'done'; }); return m; };
    F.push({ vals: w.slice(), who: 0, line: 2, msg: `A staircase with <b>${n}</b> step${n > 1 ? 's' : ''}. Each box will hold "how many ways to reach this step".`, vars: { n } });
    w[0] = 1;
    F.push({ vals: w.slice(), who: 0, marks: { 0: 'active' }, line: 3, msg: 'Step 0 (the floor): <b>1 way</b>, you are already there.', vars: { n } });
    w[1] = 1;
    F.push({ vals: w.slice(), who: 1, marks: Object.assign(dm(), { 1: 'active' }), line: 4, msg: 'Step 1: <b>1 way</b>, a single 1-step.', vars: { n } });
    for (let i = 2; i <= n; i++) {
      F.push({ vals: w.slice(), who: i - 1, marks: Object.assign(dm(), { [i - 1]: 'cmp', [i - 2]: 'cmp', [i]: 'active' }), line: 6, msg: `To land on step ${i}, the last move came from step <b>${i - 1}</b> (1-step) or step <b>${i - 2}</b> (2-step).`, vars: { n, i } });
      w[i] = w[i - 1] + w[i - 2];
      F.push({ vals: w.slice(), who: i, marks: Object.assign(dm(), { [i - 1]: 'cmp', [i - 2]: 'cmp', [i]: 'active' }), line: 7, msg: `ways[${i}] = ${w[i - 1]} + ${w[i - 2]} = <b>${w[i]}</b>.`, vars: { n, i } });
    }
    F.push({ vals: w.slice(), who: n, marks: Object.assign(dm(), { [n]: 'done' }), line: 9, msg: `There are <b>${w[n]}</b> ways to climb ${n} step${n > 1 ? 's' : ''}. 🎉 (Look familiar? It is Fibonacci again.)`, vars: { n, answer: w[n] }, wait: 2 });
    return F;
  }
  function stairsStoryFrames() {
    const ways = ['1 + 1 + 1 + 1', '1 + 1 + 2', '1 + 2 + 1', '2 + 1 + 1', '2 + 2'];
    const F = [{ lines: [], msg: 'You are at the bottom of <b>4 steps</b>. Each move climbs <b>1 or 2</b> steps. How many different ways can you reach the top?' }];
    for (let i = 0; i < ways.length; i++) F.push({ lines: ways.slice(0, i + 1), lm: { [i]: 'active' }, msg: `Way ${i + 1}: <b>${ways[i]}</b>` });
    F.push({ lines: ways, msg: '<b>5 ways</b> in total. Listing them gets painful for bigger staircases. Is there a pattern?' });
    const by = {};
    ways.forEach((w, i) => (by[i] = w.endsWith('1') ? 'cmp' : 'purple'));
    const ones = {}, twos = {};
    ways.forEach((w, i) => { ones[i] = w.endsWith('1') ? 'cmp' : 'dim'; twos[i] = w.endsWith('2') ? 'purple' : 'dim'; });
    F.push({ lines: ways, lm: by, msg: 'Sort them by the <b>last move</b>: blue ones end with a 1-step, purple ones with a 2-step.' });
    F.push({ lines: ways, lm: ones, msg: 'Ending with a 1-step means you were on step 3 first. These are exactly the <b>3 ways to reach step 3</b>.' });
    F.push({ lines: ways, lm: twos, msg: 'Ending with a 2-step means you were on step 2 first: the <b>2 ways to reach step 2</b>.' });
    F.push({ lines: ways.concat(['ways(4) = ways(3) + ways(2) = 3 + 2 = <b>5</b>']), lm: Object.assign({}, by, { 5: 'done' }), msg: 'So <b>ways(4) = ways(3) + ways(2)</b>. A big answer built from two smaller ones!', wait: 2.5 });
    return F;
  }

  /* ---------- 5. grid paths ---------- */
  const GRID_CODE = `
int gridPaths(int R, int C) {
    vector<vector<int>> dp(R, vector<int>(C, 0));
    for (int r = 0; r < R; r++) {
        for (int c = 0; c < C; c++) {
            if (r == 0 || c == 0) dp[r][c] = 1;      // edge: one straight path
            else dp[r][c] = dp[r-1][c] + dp[r][c-1]; // from top + from left
        }
    }
    return dp[R-1][C-1];
}`;
  function gridFrames(R, C) {
    const F = [];
    const g = Array.from({ length: R }, () => Array(C).fill(null));
    const rowLabels = Array.from({ length: R }, (_, i) => 'r' + i), colLabels = Array.from({ length: C }, (_, i) => 'c' + i);
    const start = cl(g);
    start[0][0] = '🤖';
    start[R - 1][C - 1] = R * C > 1 ? '🏁' : '🤖';
    F.push({ grid: start, rowLabels, colLabels, marks: { '0,0': 'active', [(R - 1) + ',' + (C - 1)]: 'done' }, line: 2, msg: `The robot starts top-left and wants the 🏁 bottom-right. It can only move <b>right</b> or <b>down</b>. How many different paths?`, vars: { R, C } });
    for (let r = 0; r < R; r++) {
      for (let c = 0; c < C; c++) {
        const marks = { [r + ',' + c]: 'active' };
        let msg;
        if (r === 0 || c === 0) {
          g[r][c] = 1;
          msg = r === 0 && c === 0 ? 'The start cell: <b>1</b> way (stand still).' : r === 0 ? `Top row: only reachable by moving right, right… <b>1</b> way.` : `Left column: only reachable by moving down, down… <b>1</b> way.`;
          F.push({ grid: cl(g), rowLabels, colLabels, marks, line: 5, msg, vars: { r, c, 'dp[r][c]': 1 } });
        } else {
          g[r][c] = g[r - 1][c] + g[r][c - 1];
          marks[(r - 1) + ',' + c] = 'cmp';
          marks[r + ',' + (c - 1)] = 'cmp';
          F.push({ grid: cl(g), rowLabels, colLabels, marks, line: 6, msg: `Arrive from the top (<b>${g[r - 1][c]}</b>) or from the left (<b>${g[r][c - 1]}</b>): ${g[r - 1][c]} + ${g[r][c - 1]} = <b>${g[r][c]}</b>.`, vars: { r, c, 'dp[r][c]': g[r][c] } });
        }
      }
    }
    F.push({ grid: cl(g), rowLabels, colLabels, marks: { [(R - 1) + ',' + (C - 1)]: 'done' }, line: 9, msg: `The robot has <b>${g[R - 1][C - 1]}</b> different paths. 🎉 Each cell only needed the two cells it can be reached from.`, vars: { R, C, paths: g[R - 1][C - 1] }, wait: 2 });
    return F;
  }

  /* ---------- 6. coin change (fewest coins) ---------- */
  const COIN_CODE = `
int minCoins(vector<int>& coins, int amount) {
    vector<int> dp(amount + 1, INF);   // INF = "can't make it (yet)"
    dp[0] = 0;                         // 0 coins make amount 0
    for (int i = 1; i <= amount; i++) {
        for (int c : coins) {
            if (c <= i && dp[i - c] + 1 < dp[i]) {
                dp[i] = dp[i - c] + 1;   // coin c + best way to make i-c
            }
        }
    }
    return dp[amount] == INF ? -1 : dp[amount];
}`;
  function coinFrames(coins, amount) {
    const F = [], INF = Infinity;
    const dp = Array(amount + 1).fill(INF);
    const used = Array(amount + 1).fill(null);
    const show = () => dp.map((v) => (v === INF ? '∞' : v));
    const lab = () => { const L = {}; used.forEach((c, i) => { if (c != null) L[i] = ['+' + c, 'yes']; }); return L; };
    const dm = (upto) => { const m = {}; for (let k = 0; k <= upto; k++) m[k] = dp[k] === INF ? 'no' : 'done'; return m; };
    F.push({ arr: show(), labels: lab(), line: 2, msg: `dp[i] = fewest coins that make amount i. Start everything at <b>∞</b> ("can't make it yet").`, vars: { coins: coins.join(','), amount } });
    dp[0] = 0;
    F.push({ arr: show(), labels: lab(), marks: { 0: 'active' }, line: 3, msg: 'Base case: amount 0 needs <b>0 coins</b>.', vars: { coins: coins.join(','), amount } });
    for (let i = 1; i <= amount; i++) {
      F.push({ arr: show(), labels: lab(), ptrs: { i }, marks: Object.assign(dm(i - 1), { [i]: 'active' }), line: 4, msg: `Amount <b>${i}</b>: try each coin as the <b>last</b> coin.`, vars: { i, 'dp[i]': '∞' } });
      for (const c of coins) {
        const vv = { i, coin: c, 'dp[i]': dp[i] === INF ? '∞' : dp[i] };
        if (c > i) {
          F.push({ arr: show(), labels: lab(), ptrs: { i }, marks: Object.assign(dm(i - 1), { [i]: 'active' }), line: 6, msg: `Coin ${c} is bigger than ${i}. Skip it.`, vars: vv, wait: 0.6 });
          continue;
        }
        const ptrs = { i, ['i-' + c]: i - c };
        const marks = Object.assign(dm(i - 1), { [i - c]: 'cmp', [i]: 'active' });
        if (dp[i - c] === INF) {
          F.push({ arr: show(), labels: lab(), ptrs, marks, line: 6, msg: `Use coin ${c}? Then we must make ${i - c}, but dp[${i - c}] is ∞ (impossible). No help.`, vars: vv });
        } else if (dp[i - c] + 1 < dp[i]) {
          const old = dp[i];
          dp[i] = dp[i - c] + 1;
          used[i] = c;
          F.push({ arr: show(), labels: lab(), ptrs, marks, line: 7, msg: `Use coin ${c}: dp[${i - c}] + 1 = ${dp[i - c]} + 1 = <b>${dp[i]}</b>. Better than ${old === INF ? '∞' : old}, so keep it.`, vars: Object.assign(vv, { 'dp[i]': dp[i] }) });
        } else {
          F.push({ arr: show(), labels: lab(), ptrs, marks, line: 6, msg: `Use coin ${c}: dp[${i - c}] + 1 = <b>${dp[i - c] + 1}</b>. Not better than ${dp[i]}. Keep ${dp[i]}.`, vars: vv });
        }
      }
    }
    const fm = dm(amount);
    if (dp[amount] === INF) {
      fm[amount] = 'no';
      F.push({ arr: show(), labels: lab(), marks: fm, line: 11, msg: `dp[${amount}] is still ∞: these coins <b>cannot</b> make ${amount}. Return <b>-1</b>.`, vars: { answer: -1 }, wait: 2 });
    } else {
      const pick = [];
      for (let a = amount; a > 0; a -= used[a]) pick.push(used[a]);
      fm[amount] = 'found';
      F.push({ arr: show(), labels: lab(), marks: fm, ptrsUp: { ans: amount }, line: 11, msg: `Fewest coins for ${amount}: <b>${dp[amount]}</b> (${pick.join(' + ')}). Follow the green "+coin" labels back to 0 to see them. 🎉`, vars: { answer: dp[amount] }, wait: 2.5 });
    }
    return F;
  }

  /* ---------- 7. the recipe table ---------- */
  function recipeFrames() {
    const rowLabels = ['1. State', '2. Choice', '3. Base case', '4. Order'];
    const colLabels = ['Stairs', 'Robot grid', 'Coins'];
    const full = [
      ['ways[i]', 'dp[r][c]', 'dp[a]'],
      ['1-step or 2-step', 'from top or left', 'which coin last'],
      ['ways[0]=ways[1]=1', 'edges = 1', 'dp[0] = 0'],
      ['i: small → big', 'row by row', 'a: 0 → amount'],
    ];
    const ask = [
      'What does one box of the table mean?',
      'What was the last decision that got us here?',
      'What tiny answer do we know without any work?',
      'Which boxes must be filled before this one?',
    ];
    const g = full.map((r) => r.map(() => null));
    const F = [{ grid: cl(g), rowLabels, colLabels, msg: 'Four questions crack most DP problems. Let us answer them for the three problems we solved.' }];
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 3; c++) {
        g[r][c] = full[r][c];
        F.push({ grid: cl(g), rowLabels, colLabels, marks: { [r + ',' + c]: 'active' }, msg: `<b>${rowLabels[r].slice(3)}</b>: ${ask[r]}` });
      }
    }
    const m = {};
    for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) m[r + ',' + c] = 'done';
    F.push({ grid: cl(g), rowLabels, colLabels, marks: m, msg: 'Answer the four questions, and the code almost writes itself.', wait: 2.5 });
    return F;
  }

  /* ---------- 8. two directions ---------- */
  function directionFrames(n) {
    const F = [];
    let arr = Array(n + 1).fill(null);
    const em = (extra) => { const m = {}; arr.forEach((v, k) => (m[k] = v == null ? 'empty' : 'done')); return Object.assign(m, extra || {}); };
    F.push({ arr: arr.slice(), marks: em({ [n]: 'active' }), ptrsUp: { ask: n }, msg: `<b>Top-down</b> (memoization): start from the big question, fib(${n}).` });
    for (let k = n - 1; k >= 1; k--) {
      const w = {}; for (let j = k + 1; j <= n; j++) w[j] = 'cmp';
      F.push({ arr: arr.slice(), marks: em(Object.assign(w, { [k]: 'active' })), ptrsUp: { ask: k }, msg: `…which needs fib(${k}) first…`, wait: 0.7 });
    }
    arr[0] = 0; arr[1] = 1;
    F.push({ arr: arr.slice(), marks: em(Object.fromEntries(Array.from({ length: n - 1 }, (_, j) => [j + 2, 'cmp']))), msg: 'Down at the <b>base cases</b>: fib(0) = 0, fib(1) = 1.' });
    for (let k = 2; k <= n; k++) {
      arr[k] = arr[k - 1] + arr[k - 2];
      const w = {}; for (let j = k + 1; j <= n; j++) w[j] = 'cmp';
      F.push({ arr: arr.slice(), marks: em(Object.assign(w, { [k]: 'active' })), ptrsUp: { ans: k }, msg: `Answers flow back up and get <b>written down</b>: fib(${k}) = ${arr[k]}.`, wait: 0.7 });
    }
    arr = Array(n + 1).fill(null);
    F.push({ arr: arr.slice(), marks: em(), msg: '<b>Bottom-up</b> (tabulation): no recursion. Start from the <b>smallest</b> answers instead.' });
    arr[0] = 0; arr[1] = 1;
    F.push({ arr: arr.slice(), marks: em({ 0: 'active', 1: 'active' }), msg: 'Fill the base cases first.' });
    for (let k = 2; k <= n; k++) {
      arr[k] = arr[k - 1] + arr[k - 2];
      F.push({ arr: arr.slice(), ptrs: { i: k }, marks: em({ [k - 1]: 'cmp', [k - 2]: 'cmp', [k]: 'active' }), msg: `Then fill left to right: dp[${k}] = ${arr[k - 1]} + ${arr[k - 2]} = <b>${arr[k]}</b>.`, wait: 0.8 });
    }
    F.push({ arr: arr.slice(), marks: em({ [n]: 'found' }), msg: 'Same table, same answers, <b>opposite direction</b>. Both are dynamic programming.', wait: 2 });
    return F;
  }

  /* ---------- 9. the "remember it" analogy ---------- */
  function analogyFrames() {
    const F = [];
    const eight = Array(8).fill(1);
    F.push({ arr: eight, msg: 'A friend writes <b>1 + 1 + 1 + 1 + 1 + 1 + 1 + 1</b> and asks: "what is the total?"' });
    for (let i = 0; i < 8; i++) {
      const m = {}; for (let k = 0; k < i; k++) m[k] = 'done'; m[i] = 'active';
      F.push({ arr: eight, marks: m, ptrs: { count: i }, labels: { [i]: ['=' + (i + 1), 'yes'] }, msg: `You count them one by one… <b>${i + 1}</b>.`, wait: 0.5 });
    }
    const done8 = {}; for (let k = 0; k < 8; k++) done8[k] = 'done';
    F.push({ arr: eight, marks: done8, labels: { 7: ['=8', 'yes'] }, msg: 'The total is <b>8</b>. You remember that.' });
    const nine = Array(9).fill(1);
    const m9 = {}; for (let k = 0; k < 8; k++) m9[k] = 'dim'; m9[8] = 'active';
    F.push({ arr: nine, marks: m9, range: [0, 7], msg: 'Now they add <b>one more "+ 1"</b>. What is the total?' });
    F.push({ arr: nine, marks: Object.assign({}, m9, { 8: 'found' }), range: [0, 7], labels: { 8: ['=9', 'yes'] }, msg: '<b>9</b>, instantly! You did not recount. You reused the 8 you already knew.' });
    F.push({ arr: nine, marks: Object.assign({}, m9, { 8: 'found' }), range: [0, 7], labels: { 8: ['=9', 'yes'] }, msg: 'That is dynamic programming: <b>remember answers to smaller problems</b> so you never redo them.', wait: 2 });
    return F;
  }

  /* ---------- 10. Big-O race ---------- */
  function raceFrames(n) {
    const F = [];
    const max = plainCalls(n);
    for (let k = 1; k <= n; k++) {
      F.push({ k, plain: plainCalls(k), memo: memoCalls(k), max, msg: `fib(${k}): plain recursion makes <b>${plainCalls(k).toLocaleString()}</b> calls, memo makes <b>${memoCalls(k)}</b>.`, vars: { n: k } });
    }
    F.push({ k: n, plain: plainCalls(n), memo: memoCalls(n), max, msg: `Each step up in n almost <b>doubles</b> the red bar: O(2ⁿ). The green bar grows by just 2: <b>O(n)</b>.`, vars: { n }, wait: 2.5 });
    return F;
  }

  DSA.lib.dp = { repeatFrames, memoFrames, tabFrames, stairsFrames, stairsStoryFrames, gridFrames, coinFrames, recipeFrames, directionFrames, analogyFrames, raceFrames };

  DSA.chapter({
    id: 'dynamic-programming',
    num: 12,
    icon: '🧩',
    title: 'Dynamic programming basics',
    blurb: 'Write answers down so you never solve the same small problem twice. Learn memoization and tabulation, then use them on stairs, robot paths and coin change.',
    learn: [
      'Why remembering answers saves so much time',
      'Memoization (top-down)',
      'Tabulation (bottom-up)',
      '1-D problems: climbing stairs and coin change',
      '2-D DP on a grid',
      'The 4-question recipe and the Big-O win',
    ],
    steps: [
      {
        title: 'Write it down so you don\'t redo it',
        tag: 'Analogy', learn: 0,
        text: `<p>Someone asks you to add up eight 1s. You count: 8. Then they add <b>one more</b> 1 and ask again.</p>
<p>You don't count all nine. You think <b>"8 + 1 = 9"</b>, because you <b>remembered</b> the earlier answer.</p>
<p><span class="key">Dynamic programming</span> (DP) is exactly that: break a problem into smaller problems, solve each one <b>once</b>, and <b>write the answer down</b> so you can reuse it.</p>`,
        visual(stage) {
          DSA.scene(stage, { speed: 1400, build: () => analogyFrames(), view: (b) => V.arrayView(b, { noIdx: true }) });
        },
      },
      {
        title: 'The repeated work in fib',
        tag: 'Idea', learn: 0,
        text: `<p>In Chapter 6, plain recursive <code>fib(n)</code> called <code>fib(n-1)</code> and <code>fib(n-2)</code>, and both of those called the same smaller ones again.</p>
<p>The result: the <b>same questions</b> are answered over and over. The number of calls almost doubles every time n grows by 1: <b>O(2ⁿ)</b>.</p>
<div class="tip">Two signs a problem wants DP: (1) it breaks into <b>smaller versions of itself</b>, and (2) those smaller versions <b>repeat</b>.</div>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 2000,
            build: () => repeatFrames(5),
            view: (b) => V.treeView(b, { width: 760, r: 18, maxWidth: 680, minDepth: 4 }),
            vizClass: 'tall',
          });
        },
      },
      {
        title: 'Two ways to remember',
        tag: 'Idea', learn: 1,
        text: `<p>There are two styles of DP. Both fill the same table of answers; they just go in <b>opposite directions</b>.</p>
<ul><li><span class="key">Top-down (memoization)</span>: keep the recursive code, but before solving, check a <b>memo</b> ("notebook"). After solving, write the answer in it.</li>
<li><span class="key">Bottom-up (tabulation)</span>: no recursion. Fill a table starting from the <b>smallest</b> answers, moving up to the one you want.</li></ul>
<div class="tip blue">Top-down is often easier to write from a recursive idea. Bottom-up avoids deep recursion and is usually a bit faster.</div>`,
        visual(stage) {
          DSA.scene(stage, { speed: 1300, build: () => directionFrames(6), view: (b) => V.arrayView(b) });
        },
      },
      {
        title: 'Memoization: recursion with a notebook',
        tag: 'Try it', learn: 1,
        text: `<p>Same recursive <code>fib</code>, plus a <b>memo</b> array. Each call first checks: <b>"did I already write this down?"</b></p>
<ul><li>If <b>yes</b>: return the saved answer at once (purple). No more calls below it.</li>
<li>If <b>no</b>: work it out, <b>save it</b> in the memo, then return it.</li></ul>
<p>Top: the calls actually made. Bottom: the memo table filling up. Compare the number of calls with plain recursion!</p>`,
        visual(stage) {
          V.player(stage, {
            code: MEMO_CODE, codeTitle: 'fib_memo.cpp',
            inputs: [{ name: 'n', label: 'n', value: '5', small: true, numeric: true }],
            hint: 'Pick n from 2 to 7.',
            speed: 900,
            parse: (v) => ({ n: V.parseInt1(v.n, 'n', 2, 7) }),
            build: (d) => memoFrames(d.n),
            view: (b, d) => combo(b, [
              { make: (el) => V.treeView(el, { width: 760, r: 18, maxWidth: 520, minDepth: Math.max(2, d.n - 1) }), map: (f) => ({ tree: f.tree, marks: f.tmarks, badges: f.badges }) },
              { make: (el) => V.arrayView(el, { cellW: 44 }), map: (f) => ({ arr: f.arr, marks: f.marks, labels: f.labels }) },
            ]),
            vizClass: 'tall',
            legend: [['active', 'running now'], ['cmp', 'waiting'], ['purple', 'read from memo'], ['done', 'finished / saved']],
          });
        },
      },
      {
        title: 'Tabulation: fill the table left to right',
        tag: 'Try it', learn: 2,
        text: `<p>Bottom-up DP skips recursion completely. Make a table <code>dp</code>, fill in the base cases, then use a plain <b>loop</b>.</p>
<p>When we reach <code>dp[i]</code>, the two boxes it needs (<code>dp[i-1]</code> and <code>dp[i-2]</code>) are <b>already filled</b>, because we go from small to big.</p>
<div class="tip good">The <b>order</b> matters: always fill a box only after every box it depends on.</div>`,
        visual(stage) {
          V.player(stage, {
            code: TAB_CODE, codeTitle: 'fib_table.cpp',
            inputs: [{ name: 'n', label: 'n', value: '8', small: true, numeric: true }],
            hint: 'Pick n from 2 to 14.',
            speed: 900,
            parse: (v) => ({ n: V.parseInt1(v.n, 'n', 2, 14) }),
            build: (d) => tabFrames(d.n),
            view: (b) => V.arrayView(b),
            legend: [['active', 'filling now'], ['cmp', 'the two answers it uses'], ['done', 'already filled']],
            random: () => ({ n: String(4 + Math.floor(Math.random() * 10)) }),
          });
        },
      },
      {
        title: 'A staircase story',
        tag: 'Analogy', learn: 3,
        text: `<p>You want to climb a staircase. Each move you climb either <b>1 step</b> or <b>2 steps</b>. In how many different ways can you reach the top?</p>
<p>Listing every way works for small staircases, but it explodes quickly. The DP trick is to think about the <b>last move</b>:</p>
<p>To stand on step <code>n</code>, you were last on step <code>n-1</code> or step <code>n-2</code>. So:</p>
<p><code>ways(n) = ways(n-1) + ways(n-2)</code></p>`,
        visual(stage) {
          DSA.scene(stage, { speed: 1700, build: () => stairsStoryFrames(), view: (b) => linesView(b) });
        },
      },
      {
        title: 'Climbing stairs, bottom-up',
        tag: 'Try it', learn: 3,
        text: `<p>Now let the table do the work. Each step of the staircase holds <b>how many ways</b> there are to reach it.</p>
<ul><li>Step 0 (the floor) and step 1 each have <b>1</b> way.</li>
<li>Every other step = (ways to the step below) + (ways to two steps below).</li></ul>
<p>The climber 🧗 shows which step we are filling. Try a taller staircase.</p>`,
        visual(stage) {
          V.player(stage, {
            code: STAIRS_CODE, codeTitle: 'climb_stairs.cpp',
            inputs: [{ name: 'n', label: 'Steps', value: '5', small: true, numeric: true }],
            hint: 'Pick 1 to 10 steps.',
            parse: (v) => ({ n: V.parseInt1(v.n, 'the number of steps', 1, 10) }),
            build: (d) => stairsFrames(d.n),
            view: (b) => stairsView(b),
            vizClass: 'tall',
            legend: [['active', 'filling now'], ['cmp', 'steps we can come from'], ['done', 'already known']],
            random: () => ({ n: String(3 + Math.floor(Math.random() * 8)) }),
          });
        },
      },
      {
        title: 'Robot paths on a grid (2-D DP)',
        tag: 'Try it', learn: 4,
        text: `<p>A robot starts in the <b>top-left</b> cell of a grid and wants to reach the <b>bottom-right</b>. It can only move <b>right</b> or <b>down</b>. How many different paths are there?</p>
<p>Think about the last move again: you can only enter a cell <b>from above</b> or <b>from the left</b>. So:</p>
<p><code>dp[r][c] = dp[r-1][c] + dp[r][c-1]</code></p>
<p>The top row and left column are <b>1</b> (only one straight path). Then fill row by row.</p>
<div class="tip blue">Now the state needs <b>two numbers</b> (row and column), so the table is 2-D.</div>`,
        visual(stage) {
          V.player(stage, {
            code: GRID_CODE, codeTitle: 'grid_paths.cpp',
            inputs: [{ name: 'R', label: 'Rows', value: '3', small: true, numeric: true }, { name: 'C', label: 'Columns', value: '4', small: true, numeric: true }],
            hint: 'Rows 1–5, columns 1–6.',
            speed: 1000,
            parse: (v) => ({ R: V.parseInt1(v.R, 'rows', 1, 5), C: V.parseInt1(v.C, 'columns', 1, 6) }),
            build: (d) => gridFrames(d.R, d.C),
            view: (b) => V.gridView(b),
            legend: [['active', 'filling now'], ['cmp', 'top and left neighbours'], ['done', 'goal']],
            random: () => ({ R: String(2 + Math.floor(Math.random() * 4)), C: String(2 + Math.floor(Math.random() * 5)) }),
          });
        },
      },
      {
        title: 'Coin change: fewest coins',
        tag: 'Try it', learn: 3,
        text: `<p>You have coins of some values (as many of each as you like). What is the <b>fewest coins</b> that add up to an amount?</p>
<p><code>dp[i]</code> = fewest coins to make <code>i</code>. To make <code>i</code>, pick a <b>last coin</b> <code>c</code>; the rest is <code>i - c</code>, which we already solved:</p>
<p><code>dp[i] = min over coins of dp[i - c] + 1</code></p>
<div class="tip">Why not just grab the biggest coin each time? With coins <b>1, 3, 4</b> and amount <b>6</b>, "biggest first" gives 4 + 1 + 1 (3 coins). DP finds <b>3 + 3</b> (2 coins).</div>`,
        visual(stage) {
          V.player(stage, {
            code: COIN_CODE, codeTitle: 'min_coins.cpp',
            inputs: [{ name: 'coins', label: 'Coins', value: '1, 3, 4' }, { name: 'amt', label: 'Amount', value: '6', small: true, numeric: true }],
            hint: 'Up to 4 different coin values (1–20), amount 1–15.',
            speed: 1000,
            parse(v) {
              const coins = V.parseNums(v.coins, { max: 4, lo: 1, hi: 20, unique: true });
              const amt = V.parseInt1(v.amt, 'the amount', 1, 15);
              return { coins: coins.slice().sort((a, b) => a - b), amt };
            },
            build: (d) => coinFrames(d.coins, d.amt),
            view: (b) => V.arrayView(b),
            legend: [['active', 'amount being solved'], ['cmp', 'the smaller amount we reuse'], ['done', 'solved'], ['no', 'impossible (∞)']],
            random: () => {
              const pool = [1, 2, 3, 4, 5, 6, 7];
              const k = 2 + Math.floor(Math.random() * 2);
              const coins = pool.sort(() => Math.random() - 0.5).slice(0, k).sort((a, b) => a - b);
              return { coins: coins.join(', '), amt: String(5 + Math.floor(Math.random() * 9)) };
            },
          });
        },
      },
      {
        title: 'The 4-question recipe',
        tag: 'Idea', learn: 5,
        text: `<p>Stuck on a DP problem? Answer these four questions, in order:</p>
<ol><li><b>State</b>: what does one box <code>dp[...]</code> mean, in words?</li>
<li><b>Choice</b>: what was the <b>last decision</b>? (This gives the formula.)</li>
<li><b>Base case</b>: which tiny answers do you know for free?</li>
<li><b>Order</b>: fill boxes so every box comes <b>after</b> the ones it needs.</li></ol>
<div class="tip good">In an interview, say your answers to these four out loud before writing code. It shows clear thinking, even if you get stuck later.</div>`,
        visual(stage) {
          DSA.scene(stage, { speed: 1300, build: () => recipeFrames(), view: (b) => V.gridView(b) });
        },
      },
      {
        title: 'Why it matters: O(2ⁿ) vs O(n)',
        tag: 'Try it', learn: 5,
        text: `<p>Plain recursive fib makes about <b>2ⁿ</b> calls. With a memo (or a table), each <code>fib(k)</code> is solved <b>once</b>, so it takes about <b>n</b> steps.</p>
<ul><li>n = 10: 177 calls vs 19</li><li>n = 20: 21,891 calls vs 39</li><li>n = 30: 2,692,537 calls vs 59</li></ul>
<p>Type an n and watch the two bars grow.</p>
<div class="tip blue">DP trades a little <b>memory</b> (the table, O(n)) for a huge saving in <b>time</b>.</div>`,
        visual(stage) {
          V.player(stage, {
            inputs: [{ name: 'n', label: 'n', value: '20', small: true, numeric: true }],
            hint: 'Pick n from 1 to 30.',
            speed: 500,
            parse: (v) => ({ n: V.parseInt1(v.n, 'n', 1, 30) }),
            build: (d) => raceFrames(d.n),
            view: (b) => racesView(b),
          });
        },
      },
      {
        title: 'Check yourself',
        tag: 'Quiz', learn: 5,
        text: `<p>Five quick questions. Pick an answer to see if you are right and why.</p><p>You can always go back to any step.</p>`,
        quiz: [
          { q: 'What is the main idea of dynamic programming?', options: ['Always pick the biggest option first', 'Solve each smaller problem once and save its answer', 'Sort the input first', 'Use as little memory as possible'], answer: 1, why: 'DP avoids repeated work: each subproblem is solved once and its answer is reused.' },
          { q: 'What is the difference between memoization and tabulation?', options: ['Memoization is top-down recursion with a cache; tabulation fills a table bottom-up with a loop', 'They are unrelated', 'Tabulation is always wrong', 'Memoization never uses memory'], answer: 0, why: 'Both store answers. Memoization starts from the big question and recurses; tabulation starts from the base cases and loops upward.' },
          { q: 'Climbing stairs with 1 or 2 steps: ways(1) = 1, ways(2) = 2. What is ways(4)?', options: ['4', '5', '6', '8'], answer: 1, why: 'ways(3) = 2 + 1 = 3, then ways(4) = ways(3) + ways(2) = 3 + 2 = 5.' },
          { q: 'Robot moving only right or down. Which cells does dp[r][c] use?', options: ['dp[r+1][c] and dp[r][c+1]', 'dp[r-1][c] and dp[r][c-1]', 'Only dp[r-1][c-1]', 'All cells in the row'], answer: 1, why: 'You can only enter a cell from above (r-1) or from the left (c-1), so add those two.' },
          { q: 'Coins 1, 3, 4 and amount 6. What is the fewest number of coins?', options: ['1', '2', '3', '6'], answer: 1, why: '3 + 3 = 6 uses 2 coins. Grabbing the biggest coin first (4 + 1 + 1) uses 3, which is why we need DP.' },
        ],
      },
    ],
  });
})();
