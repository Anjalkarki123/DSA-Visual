/* Practice — Greedy
   Each DSA.problem() is one small lesson: problem → slow way → key idea → watch it run → check yourself.
   Problem statements and explanations are written in our own words. */
(function () {
  const h = V.h;

  /* ---------- small local helpers ---------- */
  const fill = (n, fn) => { const m = {}; for (let k = 0; k < n; k++) { const c = fn(k); if (c) m[k] = c; } return m; };
  const rnd = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1));

  // Several array rows stacked. parts: [{key, title, opts}]; frame f[key] is a normal arrayView frame (+ optional title).
  function rows(box, parts) {
    const wrap = h('div', { style: { display: 'flex', flexDirection: 'column', gap: '2px', width: '100%', alignItems: 'center' } });
    box.appendChild(wrap);
    const vs = parts.map((p) => {
      const cap = h('div', { class: 'small muted', style: { fontWeight: '700', marginTop: '4px' } }, p.title || '');
      const el = h('div', { style: { display: 'flex', justifyContent: 'center', width: '100%' } });
      wrap.append(cap, el);
      return { p, cap, v: V.arrayView(el, p.opts || {}), src: null, cache: null };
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

  /* ===================== 1. Maximum Subarray ===================== */
  const MAXSUB_CODE = `
int maxSubArray(vector<int>& nums) {
    int cur = 0, best = nums[0];
    for (int x : nums) {
        if (cur < 0) cur = 0;   // a negative running sum only hurts: drop it
        cur += x;               // add x to the current block
        best = max(best, cur);
    }
    return best;
}`;
  function maxSubFrames(nums) {
    const n = nums.length, F = [], run = Array(n).fill('');
    let cur = 0, best = nums[0], start = 0, bL = 0, bR = 0;
    const fr = (o) => ({ a: Object.assign({ arr: nums.slice(), title: 'nums' }, o.a), b: Object.assign({ arr: run.slice(), title: 'cur = sum of the current block, ending here' }, o.b), line: o.line, vars: o.vars, msg: o.msg, wait: o.wait });
    F.push(fr({ line: 2, vars: { cur, best }, msg: `Start with an empty block (cur = 0). best starts at the first number, <b>${nums[0]}</b>.` }));
    for (let i = 0; i < n; i++) {
      const x = nums[i];
      F.push(fr({ a: { marks: Object.assign(fill(n, (k) => (k >= start && k < i ? 'cmp' : '')), { [i]: 'active' }), ptrs: { i }, range: i > start ? [start, i - 1] : null }, b: { marks: fill(i, () => 'done') }, line: 3, vars: { x, cur, best }, msg: `Next number: <b>${x}</b>. Current block sum is ${cur}.`, wait: 0.7 }));
      if (cur < 0) {
        F.push(fr({ a: { marks: Object.assign(fill(n, (k) => (k >= start && k < i ? 'no' : '')), { [i]: 'active' }), ptrs: { i } }, b: { marks: fill(i, (k) => (k === i - 1 ? 'no' : 'done')) }, line: 4, vars: { x, cur: 0, best }, msg: `The block so far sums to ${cur}, which is negative. Carrying it would only <b>lower</b> any future sum. Drop it: cur = 0.` }));
        cur = 0; start = i;
      }
      cur += x; run[i] = cur;
      F.push(fr({ a: { marks: fill(n, (k) => (k >= start && k <= i ? 'cmp' : '')), ptrs: { i }, range: [start, i] }, b: { marks: Object.assign(fill(i, () => 'done'), { [i]: 'active' }) }, line: 5, vars: { x, cur, best }, msg: `Add ${x}: block ${start}..${i} sums to <b>${cur}</b>.` }));
      if (cur > best || i === 0) { best = cur; bL = start; bR = i; }
      const got = best === cur && bL === start && bR === i;
      F.push(fr({ a: { marks: fill(n, (k) => (k >= bL && k <= bR ? 'purple' : '')), ptrs: { i }, range: [bL, bR] }, b: { marks: Object.assign(fill(i, () => 'done'), { [i]: got ? 'yes' : 'done' }) }, line: 6, vars: { x, cur, best }, msg: got ? `New best: <b>${best}</b> (block ${bL}..${bR}).` : `${cur} doesn't beat best = ${best}.`, wait: 0.7 }));
    }
    F.push(fr({ a: { marks: fill(n, (k) => (k >= bL && k <= bR ? 'found' : 'dim')), range: [bL, bR] }, b: { marks: fill(n, () => 'done') }, line: 8, vars: { answer: best }, msg: `Largest block sum: <b>${best}</b>, from index ${bL} to ${bR}. 🎉`, wait: 2.5 }));
    return F;
  }

  DSA.problem({
    slug: 'max-subarray', cat: 'greedy', n: 1,
    title: 'Maximum Subarray', diff: 'Medium', pattern: 'Running sum, drop it when negative', chapter: 'arrays',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>Find the <b>block of neighbouring numbers (subarray)</b> with the <b>biggest sum</b>, and return that sum. The block must have at least one number.</p>
<p>Example: <code>[3, -5, 4, -1, 3, -6, 2]</code> → <b>6</b>, from the block [4, −1, 3].</p>`,
        visual(stage) {
          const a = [3, -5, 4, -1, 3, -6, 2];
          DSA.scene(stage, {
            speed: 1500,
            build: () => [
              { arr: a, msg: 'Which block of neighbours adds up to the most?' },
              { arr: a, marks: { 0: 'cmp' }, range: [0, 0], vars: { sum: 3 }, msg: '[3] alone: 3.' },
              { arr: a, marks: { 2: 'found', 3: 'found', 4: 'found' }, range: [2, 4], vars: { sum: 6 }, msg: '4 − 1 + 3 = <b>6</b>. The −1 is worth keeping because the 3 after it pays it back.' },
            ],
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'The slow way: add up every block', tag: 'Idea',
        text: `<p>For every start, extend to every end, keeping a running sum. There are about n²/2 blocks, so <b>O(n²)</b>.</p>`,
        visual(stage) {
          const a = [2, -3, 4, -1];
          DSA.scene(stage, {
            speed: 650,
            build() {
              const F = []; let best = -Infinity, c = 0;
              for (let i = 0; i < a.length; i++) { let s = 0; for (let j = i; j < a.length; j++) { s += a[j]; c++; best = Math.max(best, s); F.push({ arr: a, range: [i, j], marks: fill(a.length, (k) => (k >= i && k <= j ? 'cmp' : '')), vars: { blocks: c, sum: s, best }, msg: `Block ${i}..${j}: sum ${s}.` }); } }
              F.push({ arr: a, marks: { 2: 'found' }, range: [2, 2], vars: { blocks: c, best }, msg: `Best = <b>${best}</b>, after checking all ${c} blocks.`, wait: 2 });
              return F;
            },
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'The key idea: never carry a debt', tag: 'Analogy',
        text: `<p>Walk along the numbers carrying a running total, like money in your pocket. If your pocket ever goes <b>negative</b>, you're in debt: anything you add later would be bigger <b>without</b> that debt.</p>
<p>So the greedy rule is: <b>if the running sum is negative, throw it away and start fresh</b> at the next number. Keep track of the best total you ever held. One pass → <b>O(n)</b>.</p>`,
        visual(stage) {
          const a = [2, -5, 3, 1];
          DSA.scene(stage, {
            speed: 1500,
            build: () => [
              { a: { arr: a, marks: { 0: 'cmp' }, range: [0, 0] }, b: { arr: [2, '', '', ''] }, msg: 'Pocket: 2.' },
              { a: { arr: a, marks: { 0: 'cmp', 1: 'cmp' }, range: [0, 1] }, b: { arr: [2, -3, '', ''], marks: { 1: 'no' } }, msg: 'Pocket: 2 − 5 = −3. In debt!' },
              { a: { arr: a, marks: { 2: 'cmp' }, range: [2, 2] }, b: { arr: [2, -3, 3, ''] }, msg: 'Drop the debt. Start fresh at 3 (instead of −3 + 3 = 0).' },
              { a: { arr: a, marks: { 2: 'found', 3: 'found' }, range: [2, 3] }, b: { arr: [2, -3, 3, 4], marks: { 3: 'found' } }, msg: '3 + 1 = <b>4</b>. Best block.' },
            ],
            view: (b) => rows(b, [{ key: 'a', title: 'nums' }, { key: 'b', title: 'running sum' }]),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>For each number x:</p>
<ol><li>If <code>cur &lt; 0</code>, reset it to 0 (start a new block).</li><li><code>cur += x</code>.</li><li><code>best = max(best, cur)</code>.</li></ol>
<p>Top: the current block (bracket) and the best block (purple). Bottom: the running sum after each number.</p>`,
        visual(stage) {
          V.player(stage, {
            code: MAXSUB_CODE, codeTitle: 'max_subarray.cpp',
            inputs: [{ name: 'nums', label: 'nums', value: '2, -4, 5, -1, 3, -6, 4, -2' }],
            parse: (v) => ({ nums: V.parseNums(v.nums, { min: 1, max: 12, lo: -50, hi: 50 }) }),
            build: (d) => maxSubFrames(d.nums),
            view: (b) => rows(b, [{ key: 'a' }, { key: 'b' }]),
            legend: [['active', 'current number'], ['cmp', 'current block'], ['no', 'dropped (negative)'], ['purple', 'best block so far'], ['found', 'answer']],
            random: () => ({ nums: V.randInts(rnd(6, 10), -9, 9).join(', ') }),
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'cur = −2 and the next number is 5. What is cur after this step?', options: ['3', '5', '−2', '7'], answer: 1, why: 'cur is negative, so it is reset to 0 first, then 5 is added: 5.' },
          { q: 'All numbers are negative, e.g. [−4, −1, −3]. What does the code return?', options: ['0', '−1', '−8', '−4'], answer: 1, why: 'best starts at nums[0] and every single number is tried as a fresh block, so the largest one, −1, wins.' },
          { q: 'Time and extra space?', options: ['O(n) time, O(1) space', 'O(n²) time, O(1) space', 'O(n log n) time, O(n) space', 'O(n) time, O(n) space'], answer: 0, why: 'One pass with two variables.' },
        ],
      },
    ],
  });

  /* ===================== 2. Jump Game ===================== */
  const JUMP_CODE = `
bool canJump(vector<int>& nums) {
    int reach = 0;                         // farthest index we can get to
    for (int i = 0; i < nums.size(); i++) {
        if (i > reach) return false;       // stuck: we can't even get here
        reach = max(reach, i + nums[i]);   // from i we can jump this far
    }
    return true;
}`;
  function jumpFrames(nums) {
    const n = nums.length, F = [];
    let reach = 0;
    const base = (i, extra) => Object.assign(fill(n, (k) => (k <= reach ? 'done' : '')), extra || {});
    const up = () => ({ reach: Math.min(reach, n - 1) });
    F.push({ arr: nums, marks: base(0), ptrsUp: up(), line: 2, vars: { reach }, msg: 'We start on index 0, so for now the farthest we can reach is <b>0</b>. Green = reachable.' });
    for (let i = 0; i < n; i++) {
      if (i > reach) {
        F.push({ arr: nums, marks: base(i, { [i]: 'no' }), ptrs: { i }, ptrsUp: up(), line: 4, vars: { i, reach }, msg: `Index ${i} is past the farthest reachable index (${reach}). We're stuck. Return <b>false</b>.`, wait: 2 });
        F.push({ arr: nums, marks: Object.assign(base(i), fill(n, (k) => (k > reach ? 'no' : ''))), ptrsUp: up(), line: 4, vars: { answer: 'false' }, msg: `Can't reach the last index. Answer: <b>false</b>.`, wait: 2.5 });
        return F;
      }
      const old = reach;
      F.push({ arr: nums, marks: base(i, { [i]: 'active' }), ptrs: { i }, ptrsUp: up(), line: 4, vars: { i, 'nums[i]': nums[i], reach }, msg: `Index ${i} is reachable (≤ ${reach}). From here we can jump up to ${nums[i]} → index ${i + nums[i]}.`, wait: 0.8 });
      reach = Math.max(reach, i + nums[i]);
      F.push({ arr: nums, marks: base(i, { [i]: 'active' }), ptrs: { i }, ptrsUp: up(), labels: { [i]: ['→' + (i + nums[i]), reach > old ? 'yes' : ''] }, line: 5, vars: { i, reach }, msg: reach > old ? `The reach grows to <b>${reach}</b>.${reach >= n - 1 ? ' That covers the last index!' : ''}` : `${i + nums[i]} is not farther than ${reach}. The reach stays.`, wait: 0.8 });
    }
    F.push({ arr: nums, marks: Object.assign(fill(n, () => 'done'), { [n - 1]: 'found' }), ptrsUp: up(), line: 7, vars: { answer: 'true' }, msg: 'We walked through every index without getting stuck: the last index is reachable. Answer: <b>true</b>. 🎉', wait: 2.5 });
    return F;
  }

  DSA.problem({
    slug: 'jump-game', cat: 'greedy', n: 2,
    title: 'Jump Game', diff: 'Medium', pattern: 'Greedy: farthest reach', chapter: 'arrays',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>You start on index 0. The number at each index is your <b>longest possible jump</b> from there (you may jump shorter). Can you reach the <b>last index</b>?</p>
<p>Example: <code>[1, 2, 0, 1, 3]</code> → <b>true</b> (0 → 1 → 3 → 4). <code>[2, 1, 0, 3]</code> → <b>false</b>: every path lands on the 0.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1300,
            build: () => [
              { arr: [1, 2, 0, 1, 3], ptrs: { at: 0 }, marks: { 0: 'active' }, msg: 'Start at index 0, max jump 1.' },
              { arr: [1, 2, 0, 1, 3], ptrs: { at: 1 }, marks: { 0: 'done', 1: 'active' }, msg: 'Jump to 1. Max jump here is 2.' },
              { arr: [1, 2, 0, 1, 3], ptrs: { at: 3 }, marks: { 0: 'done', 1: 'done', 3: 'active' }, msg: 'Jump 2 → index 3 (skipping the 0).' },
              { arr: [1, 2, 0, 1, 3], ptrs: { at: 4 }, marks: { 0: 'done', 1: 'done', 3: 'done', 4: 'found' }, msg: 'Jump 1 → the end. <b>true</b>.' },
              { arr: [2, 1, 0, 3], marks: { 2: 'no' }, msg: 'Here, from 0 or 1 you can only land on index 2, which holds 0. <b>false</b>.' },
            ],
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'The slow way: try every jump', tag: 'Idea',
        text: `<p>From each index, try every jump length and recurse. Without memory this explodes (exponential). Even with a "can I reach the end from here?" table it's <b>O(n²)</b>, because each index tries up to n jumps.</p>`,
        visual(stage) {
          const a = [2, 1, 0, 3];
          DSA.scene(stage, {
            speed: 1100,
            build: () => [
              { arr: a, ptrs: { at: 0 }, marks: { 0: 'active' }, vars: { tries: 0 }, msg: 'From 0, try a jump of 1 and a jump of 2.' },
              { arr: a, ptrs: { at: 1 }, marks: { 0: 'done', 1: 'active' }, vars: { tries: 1 }, msg: 'Path 0 → 1. From 1, jump 1…' },
              { arr: a, ptrs: { at: 2 }, marks: { 0: 'done', 1: 'done', 2: 'no' }, vars: { tries: 2 }, msg: '…lands on 2: max jump 0. Dead end.' },
              { arr: a, ptrs: { at: 2 }, marks: { 0: 'done', 2: 'no' }, vars: { tries: 3 }, msg: 'Path 0 → 2: the same dead end, explored <b>again</b>.' },
              { arr: a, marks: { 2: 'no', 3: 'dim' }, vars: { tries: 3 }, msg: 'Every path fails. Lots of repeated work on longer lists.', wait: 2 },
            ],
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'The key idea: only the farthest reach matters', tag: 'Analogy',
        text: `<p>Think of a flashlight beam lighting up the floor ahead of you. Every index inside the beam is reachable. Standing on a lit index i, you can stretch the beam to <b>i + nums[i]</b>.</p>
<p>We don't need to know <b>how</b> we get somewhere, just <b>the farthest lit index</b>. If we ever step onto a dark index, we're stuck. One pass → <b>O(n)</b>.</p>`,
        visual(stage) {
          const a = [2, 0, 2, 0, 1];
          DSA.scene(stage, {
            speed: 1300,
            build: () => [
              { arr: a, marks: { 0: 'done' }, ptrsUp: { reach: 0 }, msg: 'Only index 0 is lit.' },
              { arr: a, marks: { 0: 'active', 1: 'done', 2: 'done' }, ptrsUp: { reach: 2 }, msg: 'From 0: the beam reaches 0 + 2 = <b>2</b>.' },
              { arr: a, marks: { 0: 'done', 1: 'active', 2: 'done' }, ptrsUp: { reach: 2 }, msg: 'From 1: 1 + 0 = 1. No change.' },
              { arr: a, marks: { 0: 'done', 1: 'done', 2: 'active', 3: 'done', 4: 'done' }, ptrsUp: { reach: 4 }, msg: 'From 2: 2 + 2 = <b>4</b>. The last index is lit!' },
              { arr: a, marks: { 0: 'done', 1: 'done', 2: 'done', 3: 'done', 4: 'found' }, ptrsUp: { reach: 4 }, msg: 'Reachable → <b>true</b>.' },
            ],
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>Keep one number, <code>reach</code>: the farthest index we know we can get to.</p>
<ol><li>If <code>i &gt; reach</code>, we can't get to i → false.</li><li>Otherwise <code>reach = max(reach, i + nums[i])</code>.</li></ol>
<p>Green cells are reachable. Try a list with a 0 that blocks the way.</p>`,
        visual(stage) {
          V.player(stage, {
            code: JUMP_CODE, codeTitle: 'jump_game.cpp',
            inputs: [{ name: 'nums', label: 'nums', value: '2, 0, 3, 0, 0, 1, 4' }],
            parse: (v) => ({ nums: V.parseNums(v.nums, { min: 1, max: 12, lo: 0, hi: 9 }) }),
            build: (d) => jumpFrames(d.nums),
            view: (b) => V.arrayView(b),
            legend: [['active', 'standing here'], ['done', 'reachable'], ['no', 'stuck'], ['found', 'end reached']],
            random: () => ({ nums: Array.from({ length: rnd(6, 10) }, () => (Math.random() < 0.3 ? 0 : rnd(1, 3))).join(', ') }),
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Two quick questions.</p>',
        quiz: [
          { q: 'nums = [3, 0, 0, 0, 2]. Reachable?', options: ['Yes', 'No: from index 0 the farthest is 3, and indexes 1–3 hold zeros', 'Yes: jump 3 then 1', 'Only if we jump backwards'], answer: 1, why: 'reach becomes 3 and never grows (1+0, 2+0, 3+0). Index 4 is never reached.' },
          { q: 'Time and extra space?', options: ['O(n) time, O(1) space', 'O(n²) time, O(n) space', 'O(2ⁿ) time, O(1) space', 'O(n log n) time, O(1) space'], answer: 0, why: 'One pass, one variable.' },
        ],
      },
    ],
  });

  /* ===================== 3. Jump Game II ===================== */
  const JUMP2_CODE = `
int jump(vector<int>& nums) {
    int jumps = 0, end = 0, far = 0;
    for (int i = 0; i + 1 < nums.size(); i++) {
        far = max(far, i + nums[i]);   // farthest the next jump can land
        if (i == end) {                // used up this jump's range
            jumps++;                   // so take another jump
            end = far;                 // its range ends at far
        }
    }
    return jumps;
}`;
  const canReachEnd = (a) => { let r = 0; for (let i = 0; i < a.length; i++) { if (i > r) return false; r = Math.max(r, i + a[i]); } return true; };
  function jump2Frames(nums) {
    const n = nums.length, F = [], lvl = Array(n).fill(null);
    let jumps = 0, end = 0, far = 0, ws = 0;
    lvl[0] = 0;
    const lab = () => { const L = {}; lvl.forEach((v, k) => { if (v != null) L[k] = [v + (v === 1 ? ' jump' : ' jumps'), v === jumps ? 'yes' : '']; }); return L; };
    const mk = (i, extra) => Object.assign(fill(n, (k) => (lvl[k] != null && lvl[k] < jumps ? 'done' : k >= ws && k <= end ? 'cmp' : '')), extra || {});
    F.push({ arr: nums, marks: mk(0), labels: lab(), range: [0, 0], ptrsUp: { far: 0 }, line: 2, vars: { jumps, end, far }, msg: 'With 0 jumps we can only be on index 0. The bracket shows <b>where the current number of jumps can get us</b>.' });
    if (n === 1) {
      F.push({ arr: nums, marks: { 0: 'found' }, labels: lab(), line: 10, vars: { answer: 0 }, msg: 'We are already at the last index: <b>0</b> jumps. 🎉', wait: 2.5 });
      return F;
    }
    for (let i = 0; i + 1 < n; i++) {
      const old = far;
      far = Math.max(far, i + nums[i]);
      F.push({ arr: nums, marks: mk(i, { [i]: 'active' }), labels: lab(), range: [ws, end], ptrs: { i }, ptrsUp: { far: Math.min(far, n - 1) }, line: 4, vars: { i, jumps, end, far }, msg: `From ${i} one more jump lands as far as ${i + nums[i]}.${far > old ? ` far = <b>${far}</b>.` : ` far stays ${far}.`}`, wait: 0.8 });
      if (i === end) {
        jumps++;
        const ns = end + 1;
        end = far;
        for (let k = ns; k <= Math.min(end, n - 1); k++) lvl[k] = jumps;
        ws = ns;
        F.push({ arr: nums, marks: mk(i, { [i]: 'active' }), labels: lab(), range: [ws, Math.min(end, n - 1)], ptrs: { i }, ptrsUp: { far: Math.min(far, n - 1) }, line: [6, 7], vars: { i, jumps, end, far }, msg: `i reached the end of the current range, so we must take jump number <b>${jumps}</b>. It can land anywhere in ${ws}..${Math.min(end, n - 1)}.${end >= n - 1 ? ' That covers the last index!' : ''}` });
      }
    }
    F.push({ arr: nums, marks: Object.assign(fill(n, (k) => (lvl[k] != null ? 'done' : '')), { [n - 1]: 'found' }), labels: lab(), line: 10, vars: { answer: jumps }, msg: `The last index needs <b>${jumps}</b> jump${jumps === 1 ? '' : 's'} at minimum. 🎉`, wait: 2.5 });
    return F;
  }

  DSA.problem({
    slug: 'jump-game-ii', cat: 'greedy', n: 3,
    title: 'Jump Game II', diff: 'Medium', pattern: 'Greedy: jump ranges like BFS levels', chapter: 'arrays',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>Same jumping rules as Jump Game (each number is your longest jump), and this time the end is <b>always reachable</b>. What is the <b>fewest jumps</b> needed to reach the last index?</p>
<p>Example: <code>[1, 3, 1, 2, 1, 1]</code> → <b>3</b> (0 → 1 → 3 → 5).</p>`,
        visual(stage) {
          const a = [1, 3, 1, 2, 1, 1];
          DSA.scene(stage, {
            speed: 1300,
            build: () => [
              { arr: a, ptrs: { at: 0 }, marks: { 0: 'active' }, vars: { jumps: 0 }, msg: 'Start at index 0.' },
              { arr: a, ptrs: { at: 1 }, marks: { 0: 'done', 1: 'active' }, vars: { jumps: 1 }, msg: 'The only choice: jump to 1.' },
              { arr: a, ptrs: { at: 3 }, marks: { 0: 'done', 1: 'done', 3: 'active' }, vars: { jumps: 2 }, msg: 'Jump to 3 (its 2 reaches the end).' },
              { arr: a, ptrs: { at: 5 }, marks: { 0: 'done', 1: 'done', 3: 'done', 5: 'found' }, vars: { jumps: 3 }, msg: 'Jump to 5. <b>3</b> jumps, and no route does it in 2.' },
            ],
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'The slow way: best answer for every index', tag: 'Idea',
        text: `<p>Fill a table: <code>best[j]</code> = fewest jumps to reach j. For each index i, update every index it can reach: <code>best[i+k] = min(best[i+k], best[i] + 1)</code>.</p>
<p>Each index may touch up to n others, so this is <b>O(n²)</b>.</p>`,
        visual(stage) {
          const a = [2, 3, 1, 1, 2];
          DSA.scene(stage, {
            speed: 650,
            build() {
              const F = [], best = [0, '∞', '∞', '∞', '∞'].map((x) => x); let c = 0;
              for (let i = 0; i < a.length; i++) for (let k = 1; k <= a[i] && i + k < a.length; k++) {
                c++;
                const t = i + k; const cand = best[i] + 1;
                if (best[t] === '∞' || cand < best[t]) best[t] = cand;
                F.push({ arr: best.slice(), ptrs: { i, t }, marks: { [i]: 'active', [t]: 'cmp' }, vars: { updates: c }, msg: `From ${i} (best ${best[i]}) to ${t}: best[${t}] = ${best[t]}.` });
              }
              F.push({ arr: best.slice(), marks: { 4: 'found' }, vars: { updates: c }, msg: `best[4] = <b>${best[4]}</b>, after ${c} updates. Correct, but quadratic.`, wait: 2 });
              return F;
            },
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'The key idea: think in ranges', tag: 'Analogy',
        text: `<p>Picture ripples in a pond. With 0 jumps you're at index 0. With 1 jump you can land anywhere in a <b>range</b>. With 2 jumps, anywhere in the next range, and so on.</p>
<p>While walking through the current range, track <code>far</code>, the farthest any of its indexes can jump. When you reach the end of the range, you <b>must</b> jump once more, and the next range ends at <code>far</code>. One pass → <b>O(n)</b>.</p>`,
        visual(stage) {
          const a = [2, 3, 1, 1, 2];
          DSA.scene(stage, {
            speed: 1500,
            build: () => [
              { arr: a, marks: { 0: 'cmp' }, range: [0, 0], labels: { 0: ['0', 'yes'] }, msg: 'Range for 0 jumps: just index 0.' },
              { arr: a, marks: { 0: 'done', 1: 'cmp', 2: 'cmp' }, range: [1, 2], labels: { 0: ['0', ''], 1: ['1', 'yes'], 2: ['1', 'yes'] }, msg: 'From 0 we reach up to 2. Range for 1 jump: <b>1..2</b>.' },
              { arr: a, marks: { 0: 'done', 1: 'done', 2: 'done', 3: 'cmp', 4: 'cmp' }, range: [3, 4], labels: { 0: ['0', ''], 1: ['1', ''], 2: ['1', ''], 3: ['2', 'yes'], 4: ['2', 'yes'] }, msg: 'Best reach from 1..2 is 1 + 3 = 4. Range for 2 jumps: <b>3..4</b>. The end is inside → <b>2</b> jumps.' },
            ],
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>Three numbers: <code>jumps</code>, <code>end</code> (last index the current jumps can reach) and <code>far</code> (how far one more jump could go).</p>
<ol><li>Update <code>far</code> with <code>i + nums[i]</code>.</li><li>When <code>i == end</code>: jump (<code>jumps++</code>) and set <code>end = far</code>.</li></ol>
<p>Labels show how many jumps each index needs. The bracket is the current range.</p>`,
        visual(stage) {
          V.player(stage, {
            code: JUMP2_CODE, codeTitle: 'jump_game_ii.cpp',
            inputs: [{ name: 'nums', label: 'nums', value: '2, 1, 3, 1, 1, 2, 1, 1' }],
            parse: (v) => {
              const nums = V.parseNums(v.nums, { min: 1, max: 12, lo: 0, hi: 9 });
              if (!canReachEnd(nums)) throw new Error('This list can\'t reach the last index (a 0 blocks it). This problem promises the end is reachable, so please change it.');
              return { nums };
            },
            build: (d) => jump2Frames(d.nums),
            view: (b) => V.arrayView(b),
            legend: [['active', 'index i'], ['cmp', 'current range'], ['done', 'earlier ranges'], ['found', 'last index']],
            random: () => { let a; do { a = Array.from({ length: rnd(6, 11) }, () => rnd(0, 3)); } while (!canReachEnd(a)); return { nums: a.join(', ') }; },
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Two quick questions.</p>',
        quiz: [
          { q: 'Why does the loop stop before the last index (i + 1 < n)?', options: ['Once we stand on the last index we never need to jump from it', 'To avoid going out of bounds only', 'It is a mistake', 'To save one jump at the start'], answer: 0, why: 'If i reached the last index and i == end, the code would count one extra, useless jump.' },
          { q: 'Time and extra space?', options: ['O(n) time, O(1) space', 'O(n²) time, O(n) space', 'O(n log n) time, O(1) space', 'O(2ⁿ) time, O(n) space'], answer: 0, why: 'Each index is visited once, using three variables.' },
        ],
      },
    ],
  });

  /* ===================== 4. Gas Station ===================== */
  const GAS_CODE = `
int canCompleteCircuit(vector<int>& gas, vector<int>& cost) {
    int total = 0, tank = 0, start = 0;
    for (int i = 0; i < gas.size(); i++) {
        int gain = gas[i] - cost[i];   // fuel won or lost on the trip i -> i+1
        total += gain;
        tank += gain;
        if (tank < 0) {                // ran dry before reaching i+1
            start = i + 1;             // no start in start..i can work
            tank = 0;
        }
    }
    return total >= 0 ? start : -1;   // is there enough fuel overall?
}`;
  function gasFrames(gas, cost) {
    const n = gas.length, F = [], tankRow = Array(n).fill('');
    let total = 0, tank = 0, start = 0;
    const fr = (o) => ({ g: Object.assign({ arr: gas.slice(), title: 'gas[i] = fuel you get at station i' }, o.g), c: Object.assign({ arr: cost.slice(), title: 'cost[i] = fuel to drive from i to the next station' }, o.c), t: Object.assign({ arr: tankRow.slice(), title: 'tank after leaving station i (from the current start)' }, o.t), line: o.line, vars: o.vars, msg: o.msg, wait: o.wait });
    const dimBefore = (s, extra) => Object.assign(fill(n, (k) => (k < s ? 'dim' : '')), extra || {});
    F.push(fr({ g: { ptrsUp: { start: 0 } }, line: 2, vars: { total, tank, start }, msg: `${n} stations in a circle. Try starting at station <b>0</b> with an empty tank.` }));
    for (let i = 0; i < n; i++) {
      const gain = gas[i] - cost[i];
      total += gain; tank += gain;
      tankRow[i] = tank;
      F.push(fr({ g: { marks: dimBefore(start, { [i]: 'active' }), ptrs: { i }, ptrsUp: { start: Math.min(start, n - 1) } }, c: { marks: dimBefore(start, { [i]: 'active' }) }, t: { marks: dimBefore(start, { [i]: tank < 0 ? 'no' : 'done' }) }, line: [6, 4], vars: { i, gain, tank, total }, msg: `At station ${i}: +${gas[i]} fuel, −${cost[i]} to drive on. gain = ${gain >= 0 ? '+' : ''}${gain}. tank = <b>${tank}</b>.` }));
      if (tank < 0) {
        const old = start;
        start = i + 1; tank = 0;
        F.push(fr({ g: { marks: dimBefore(start), ptrs: { i }, ptrsUp: start < n ? { start } : {} }, c: { marks: dimBefore(start) }, t: { marks: dimBefore(start, { [i]: 'no' }) }, line: [8, 7], vars: { i, tank, total, start }, msg: `The tank went negative: starting at ${old} can't get past station ${i}. Starting anywhere in ${old}..${i} would be no better, so try <b>start = ${start}</b>${start >= n ? ' (past the end: no start left)' : ''}.` }));
      }
    }
    const ok = total >= 0;
    F.push(fr({ g: { marks: ok ? Object.assign(dimBefore(start), { [start]: 'found' }) : fill(n, () => 'no'), ptrsUp: ok ? { start } : {} }, t: { marks: dimBefore(start) }, line: 12, vars: { total, start, answer: ok ? start : -1 }, msg: ok ? `Total gain is ${total} ≥ 0, so a full loop is possible, and it must start at <b>${start}</b>. 🎉` : `Total gain is ${total} &lt; 0: there isn't enough fuel overall. Return <b>-1</b>.`, wait: 2.5 }));
    return F;
  }
  const simLoop = (gas, cost, s) => { let t = 0; for (let k = 0; k < gas.length; k++) { const j = (s + k) % gas.length; t += gas[j] - cost[j]; if (t < 0) return j; } return -1; };

  DSA.problem({
    slug: 'gas-station', cat: 'greedy', n: 4,
    title: 'Gas Station', diff: 'Medium', pattern: 'Greedy: restart after running dry', chapter: 'arrays',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>Stations stand on a circular road. At station i you pick up <code>gas[i]</code> fuel; driving to the next station uses <code>cost[i]</code>. You start with an empty tank. Which station should you start from to drive <b>all the way around</b>? Return −1 if none works (the answer is unique if it exists).</p>
<p>Example: gas <code>[2, 3, 4]</code>, cost <code>[3, 4, 2]</code> → <b>2</b>.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1500,
            build: () => [
              { g: { arr: [2, 3, 4] }, c: { arr: [3, 4, 2] }, msg: 'Three stations in a loop.' },
              { g: { arr: [2, 3, 4], marks: { 0: 'no' } }, c: { arr: [3, 4, 2], marks: { 0: 'no' } }, msg: 'Start at 0: get 2, need 3. Stuck right away.' },
              { g: { arr: [2, 3, 4], marks: { 2: 'active' } }, c: { arr: [3, 4, 2], marks: { 2: 'active' } }, msg: 'Start at 2: get 4, use 2 → tank 2.' },
              { g: { arr: [2, 3, 4], marks: { 2: 'done', 0: 'active' } }, c: { arr: [3, 4, 2], marks: { 2: 'done', 0: 'active' } }, msg: 'At 0: 2 + 2 − 3 → tank 1.' },
              { g: { arr: [2, 3, 4], marks: { 0: 'done', 1: 'done', 2: 'found' } }, c: { arr: [3, 4, 2], marks: { 0: 'done', 1: 'done', 2: 'done' } }, msg: 'At 1: 1 + 3 − 4 → tank 0. Back at 2! Answer <b>2</b>.' },
            ],
            view: (b) => rows(b, [{ key: 'g', title: 'gas' }, { key: 'c', title: 'cost' }]),
          });
        },
      },
      {
        title: 'The slow way: try every start', tag: 'Idea',
        text: `<p>For each starting station, drive around the loop and see if the tank ever goes negative.</p>
<p>n starts × n stations each = <b>O(n²)</b>.</p>`,
        visual(stage) {
          const gas = [1, 4, 1, 3], cost = [2, 2, 3, 1];
          DSA.scene(stage, {
            speed: 1300,
            build() {
              const F = [];
              for (let s = 0; s < gas.length; s++) {
                const fail = simLoop(gas, cost, s);
                const visited = []; for (let k = 0; k < gas.length; k++) { const j = (s + k) % gas.length; visited.push(j); if (j === fail) break; }
                F.push({ g: { arr: gas, marks: Object.assign(fill(4, (k) => (visited.includes(k) ? 'cmp' : '')), fail >= 0 ? { [fail]: 'no' } : {}), ptrsUp: { start: s } }, c: { arr: cost }, vars: { start: s, 'stations driven': visited.length }, msg: fail >= 0 ? `Start ${s}: runs dry leaving station ${fail}.` : `Start ${s}: makes it all the way around!`, wait: fail >= 0 ? 1 : 2.5 });
                if (fail < 0) break;
              }
              return F;
            },
            view: (b) => rows(b, [{ key: 'g', title: 'gas' }, { key: 'c', title: 'cost' }]),
          });
        },
      },
      {
        title: 'The key idea: two facts', tag: 'Analogy',
        text: `<p><b>Fact 1:</b> if the total gas is less than the total cost, no start can work. If it's at least the total cost, some start works.</p>
<p><b>Fact 2:</b> if you start at s and run dry leaving station i, then starting at any station between s and i is <b>also</b> hopeless. You arrived at each of them with ≥ 0 fuel, and starting there means arriving with exactly 0, which can only be worse. So jump straight to <b>i + 1</b>.</p>
<p>Like a road trip: if you broke down, don't retry from the towns you already passed. One pass → <b>O(n)</b>.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1600,
            build: () => [
              { g: { arr: [1, 4, 1, 3], ptrsUp: { start: 0 } }, c: { arr: [2, 2, 3, 1] }, t: { arr: ['', '', '', ''] }, msg: 'Start at 0.' },
              { g: { arr: [1, 4, 1, 3], marks: { 0: 'no' }, ptrsUp: { start: 0 } }, c: { arr: [2, 2, 3, 1] }, t: { arr: [-1, '', '', ''], marks: { 0: 'no' } }, msg: 'Dry after 0. Next try: start = 1.' },
              { g: { arr: [1, 4, 1, 3], marks: { 0: 'dim', 1: 'done', 2: 'no' }, ptrsUp: { start: 1 } }, c: { arr: [2, 2, 3, 1] }, t: { arr: [-1, 2, 0, ''], marks: { 0: 'dim', 1: 'done' } }, msg: '1: tank 2. 2: 2 + 1 − 3 = 0, still OK.' },
              { g: { arr: [1, 4, 1, 3], marks: { 0: 'dim', 1: 'found', 2: 'done', 3: 'done' }, ptrsUp: { start: 1 } }, c: { arr: [2, 2, 3, 1] }, t: { arr: [-1, 2, 0, 2], marks: { 0: 'dim', 1: 'done', 2: 'done', 3: 'done' } }, msg: '3: 0 + 3 − 1 = 2. Total gas 9 ≥ total cost 8, so start <b>1</b> works.' },
            ],
            view: (b) => rows(b, [{ key: 'g', title: 'gas' }, { key: 'c', title: 'cost' }, { key: 't', title: 'tank' }]),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>One pass, three numbers:</p>
<ul><li><code>total</code>: all gains added up (decides if any answer exists).</li><li><code>tank</code>: fuel since the current start.</li><li><code>start</code>: the current candidate.</li></ul>
<p>When <code>tank</code> drops below 0, move <code>start</code> to the next station and empty the tank.</p>`,
        visual(stage) {
          V.player(stage, {
            code: GAS_CODE, codeTitle: 'gas_station.cpp',
            inputs: [{ name: 'gas', label: 'gas', value: '3, 1, 2, 5, 1' }, { name: 'cost', label: 'cost', value: '2, 3, 4, 1, 2' }],
            hint: 'Two lists of the same length (2–10 numbers each).',
            parse: (v) => {
              const gas = V.parseNums(v.gas, { min: 2, max: 10, lo: 0, hi: 20 });
              const cost = V.parseNums(v.cost, { min: 2, max: 10, lo: 0, hi: 20 });
              if (gas.length !== cost.length) throw new Error('gas and cost need the same number of values (one per station).');
              return { gas, cost };
            },
            build: (d) => gasFrames(d.gas, d.cost),
            view: (b) => rows(b, [{ key: 'g' }, { key: 'c' }, { key: 't' }]),
            vizClass: 'tall',
            legend: [['active', 'station now'], ['done', 'tank OK'], ['no', 'ran dry'], ['dim', 'ruled out'], ['found', 'answer']],
            random: () => { const n = rnd(4, 7); return { gas: V.randInts(n, 0, 6).join(', '), cost: V.randInts(n, 0, 6).join(', ') }; },
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Two quick questions.</p>',
        quiz: [
          { q: 'Starting at 2 you run dry leaving station 5. What should you try next?', options: ['Start 3', 'Start 6', 'Start 0', 'Give up'], answer: 1, why: 'Every start from 2 to 5 is ruled out, so the next candidate is 6.' },
          { q: 'Time and extra space?', options: ['O(n) time, O(1) space', 'O(n²) time, O(1) space', 'O(n log n) time, O(n) space', 'O(n) time, O(n) space'], answer: 0, why: 'One pass with three variables.' },
        ],
      },
    ],
  });

  /* ===================== 5. Hand of Straights ===================== */
  const HAND_CODE = `
bool isNStraightHand(vector<int>& hand, int k) {
    if (hand.size() % k != 0) return false;   // groups can't come out even
    map<int, int> count;                       // card -> copies left (sorted)
    for (int c : hand) count[c]++;
    while (!count.empty()) {
        int first = count.begin()->first;      // smallest card must start a group
        for (int c = first; c < first + k; c++) {
            if (count[c] == 0) return false;   // a card is missing from the run
            if (--count[c] == 0) count.erase(c);
        }
    }
    return true;
}`;
  function handFrames(hand, k) {
    const F = [], keys = [...new Set(hand)].sort((a, b) => a - b);
    const cnt = {}; hand.forEach((c) => (cnt[c] = (cnt[c] || 0) + 1));
    const groups = [];
    const counts = () => keys.map((c) => cnt[c] || 0);
    const cm = (extra) => Object.assign(fill(keys.length, (i) => (!cnt[keys[i]] ? 'dim' : '')), extra || {});
    const gv = () => groups.map((g) => '[' + g.join(',') + ']').join(' ') || '—';
    const fr = (o) => ({ a: Object.assign({ arr: keys.slice(), title: 'card values (sorted)', noIdx: true }, o.a), d: Object.assign({ arr: counts(), title: 'copies left', noIdx: true }, o.d), line: o.line, vars: o.vars, msg: o.msg, wait: o.wait });
    F.push(fr({ d: { arr: keys.map(() => '') }, line: 2, vars: { cards: hand.length, k }, msg: `${hand.length} cards, groups of ${k}. ${hand.length % k ? 'That doesn\'t divide evenly!' : `${hand.length} ÷ ${k} = ${hand.length / k} groups.`}` }));
    if (hand.length % k) {
      F.push(fr({ d: { arr: keys.map(() => '') }, line: 2, vars: { answer: 'false' }, msg: `${hand.length} is not a multiple of ${k}, so return <b>false</b>.`, wait: 2.5 }));
      return F;
    }
    F.push(fr({ line: [4, 3], vars: { k, groups: gv() }, msg: 'Count the copies of each card. A sorted map keeps the values in order.' }));
    while (keys.some((c) => cnt[c])) {
      const first = keys.find((c) => cnt[c]);
      const fi = keys.indexOf(first);
      F.push(fr({ a: { marks: cm({ [fi]: 'active' }), ptrs: { first: fi } }, d: { marks: cm({ [fi]: 'active' }) }, line: 6, vars: { first, k, groups: gv() }, msg: `The smallest card left is <b>${first}</b>. Nothing smaller remains to go before it, so it <b>must start</b> a group: ${first}..${first + k - 1}.` }));
      const g = [];
      for (let c = first; c < first + k; c++) {
        const ci = keys.indexOf(c);
        if (!cnt[c]) {
          const m = cm(); g.forEach((x) => (m[keys.indexOf(x)] = 'cmp'));
          if (ci >= 0) m[ci] = 'no';
          F.push(fr({ a: { marks: m }, d: { marks: m }, line: 8, vars: { first, need: c, groups: gv() }, msg: `We need a <b>${c}</b> next, but ${ci >= 0 ? 'none are left' : 'there is no ' + c + ' in the hand'}. The run breaks. Return <b>false</b>.` }));
          F.push(fr({ a: { marks: m }, d: { marks: m }, line: 8, vars: { answer: 'false' }, msg: `These cards can't be split into runs of ${k}. Answer: <b>false</b>.`, wait: 2.5 }));
          return F;
        }
        cnt[c]--; g.push(c);
        const m = cm(); g.forEach((x) => (m[keys.indexOf(x)] = 'cmp')); m[ci] = 'active';
        F.push(fr({ a: { marks: m }, d: { marks: m }, line: 9, vars: { first, c, groups: gv() + ' + [' + g.join(',') + ']' }, msg: `Take one <b>${c}</b>. ${cnt[c]} left.`, wait: 0.7 }));
      }
      groups.push(g);
      F.push(fr({ a: { marks: cm() }, d: { marks: cm() }, line: 5, vars: { groups: gv() }, msg: `Group [${g.join(', ')}] done.`, wait: 0.8 }));
    }
    F.push(fr({ a: { marks: fill(keys.length, () => 'done') }, d: { marks: fill(keys.length, () => 'done') }, line: 12, vars: { groups: gv(), answer: 'true' }, msg: `Every card is used: ${gv()}. Answer: <b>true</b>. 🎉`, wait: 2.5 }));
    return F;
  }

  DSA.problem({
    slug: 'hand-of-straights', cat: 'greedy', n: 5,
    title: 'Hand of Straights', diff: 'Medium', pattern: 'Greedy: smallest card starts a run', chapter: 'arrays',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>You hold some numbered cards and a group size k. Can you split <b>all</b> the cards into groups of k <b>consecutive</b> numbers (like 4, 5, 6)?</p>
<p>Example: <code>[5, 1, 3, 2, 4, 6]</code>, k = 3 → <b>true</b>: [1, 2, 3] and [4, 5, 6].</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1500,
            build: () => [
              { arr: [5, 1, 3, 2, 4, 6], msg: 'Six cards, groups of 3 in a row.' },
              { arr: [1, 2, 3, 4, 5, 6], msg: 'Sorted, it is easier to see.' },
              { arr: [1, 2, 3, 4, 5, 6], marks: { 0: 'done', 1: 'done', 2: 'done', 3: 'purple', 4: 'purple', 5: 'purple' }, msg: '[1, 2, 3] and [4, 5, 6] → <b>true</b>.' },
            ],
            view: (b) => V.arrayView(b, { noIdx: true }),
          });
        },
      },
      {
        title: 'The slow way: search and remove', tag: 'Idea',
        text: `<p>Sort the cards. Repeatedly take the first remaining card x, then <b>scan</b> the list to find and remove x+1, x+2, …</p>
<p>Each search can scan the whole list, so this is about <b>O(n²)</b>.</p>`,
        visual(stage) {
          const a = [1, 2, 2, 3, 3, 4];
          DSA.scene(stage, {
            speed: 900,
            build() {
              const F = [], used = new Set(); let scans = 0;
              while (used.size < a.length) {
                const s = a.findIndex((_, i) => !used.has(i)); used.add(s);
                F.push({ arr: a, marks: Object.assign(fill(a.length, (i) => (used.has(i) ? 'dim' : '')), { [s]: 'active' }), vars: { scans }, msg: `Start a group with ${a[s]}.` });
                for (let need = a[s] + 1; need < a[s] + 3; need++) {
                  let found = -1;
                  for (let j = 0; j < a.length; j++) { if (used.has(j)) continue; scans++; F.push({ arr: a, marks: Object.assign(fill(a.length, (i) => (used.has(i) ? 'dim' : '')), { [j]: a[j] === need ? 'found' : 'cmp' }), vars: { scans, need }, msg: `Looking for ${need}…`, wait: 0.5 }); if (a[j] === need) { found = j; break; } }
                  used.add(found);
                }
              }
              F.push({ arr: a, marks: fill(a.length, () => 'done'), vars: { scans }, msg: `Done: [1,2,3] [2,3,4]. But we scanned ${scans} times.`, wait: 2 });
              return F;
            },
            view: (b) => V.arrayView(b, { noIdx: true }),
          });
        },
      },
      {
        title: 'The key idea: the smallest card has no choice', tag: 'Analogy',
        text: `<p>Look at the <b>smallest</b> card left. No smaller card exists to come before it, so it <b>must be the first card</b> of its group. That forces the whole group: smallest, smallest+1, …, smallest+k−1.</p>
<p>Use a sorted map of counts, so finding the smallest and removing cards is fast. About <b>O(n log n)</b>.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1500,
            build: () => [
              { a: { arr: [1, 2, 3, 4] }, d: { arr: [1, 2, 2, 1] }, msg: 'Cards 1, 2, 2, 3, 3, 4 as counts. k = 3.' },
              { a: { arr: [1, 2, 3, 4], marks: { 0: 'active', 1: 'cmp', 2: 'cmp' } }, d: { arr: [0, 1, 1, 1], marks: { 0: 'dim' } }, msg: 'Smallest is 1 → it forces [1, 2, 3].' },
              { a: { arr: [1, 2, 3, 4], marks: { 0: 'dim', 1: 'active', 2: 'cmp', 3: 'cmp' } }, d: { arr: [0, 0, 0, 0], marks: { 0: 'dim', 1: 'dim', 2: 'dim', 3: 'dim' } }, msg: 'Smallest is now 2 → it forces [2, 3, 4]. All used: <b>true</b>.' },
            ],
            view: (b) => rows(b, [{ key: 'a', title: 'card', opts: { noIdx: true } }, { key: 'd', title: 'copies', opts: { noIdx: true } }]),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>Top: each card value (sorted). Bottom: how many copies are left.</p>
<ol><li>If the number of cards isn't a multiple of k → false.</li><li>Take the smallest card left; remove one copy each of it and the next k−1 values.</li><li>If one of them is missing → false.</li></ol>`,
        visual(stage) {
          V.player(stage, {
            code: HAND_CODE, codeTitle: 'hand_of_straights.cpp',
            inputs: [{ name: 'hand', label: 'hand', value: '1, 2, 3, 3, 4, 4, 5, 6' }, { name: 'k', label: 'k', value: '4', small: true, numeric: true }],
            hint: 'Up to 14 cards from 0 to 30.',
            speed: 1000,
            parse: (v) => {
              const hand = V.parseNums(v.hand, { min: 1, max: 14, lo: 0, hi: 30 });
              const k = V.parseInt1(v.k, 'k', 1, hand.length);
              return { hand, k };
            },
            build: (d) => handFrames(d.hand, d.k),
            view: (b) => rows(b, [{ key: 'a', opts: { noIdx: true } }, { key: 'd', opts: { noIdx: true } }]),
            legend: [['active', 'card now'], ['cmp', 'in the group'], ['no', 'missing'], ['dim', 'used up']],
            random: () => {
              const k = rnd(2, 4), g = rnd(2, 3), hand = [];
              for (let t = 0; t < g; t++) { const s = rnd(1, 8); for (let c = s; c < s + k; c++) hand.push(c); }
              if (Math.random() < 0.35) hand[rnd(0, hand.length - 1)] += 1;
              hand.sort(() => Math.random() - 0.5);
              return { hand: hand.join(', '), k: String(k) };
            },
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Two quick questions.</p>',
        quiz: [
          { q: 'Why must the smallest remaining card start a group?', options: ['No smaller card is left to come before it in a run', 'It is the most common card', 'Sorting puts it first', 'It doesn\'t have to'], answer: 0, why: 'In a run of consecutive numbers, any card except the first has a smaller neighbour. The smallest card has none left, so it must be first.' },
          { q: 'Time of the sorted-map solution with n cards?', options: ['O(n log n)', 'O(n)', 'O(n²) always', 'O(2ⁿ)'], answer: 0, why: 'Each card is inserted and removed once from a balanced tree map: O(log n) each.' },
        ],
      },
    ],
  });

  /* ===================== 6. Merge Triplets to Form Target ===================== */
  const MT_CODE = `
bool mergeTriplets(vector<vector<int>>& triplets, vector<int>& target) {
    vector<bool> got(3, false);           // matched target[0], [1], [2] yet?
    for (auto& t : triplets) {
        if (t[0] > target[0] || t[1] > target[1] || t[2] > target[2]) {
            continue;                     // it would overshoot forever: skip
        }
        for (int k = 0; k < 3; k++) {
            if (t[k] == target[k]) got[k] = true;   // t can supply slot k
        }
    }
    return got[0] && got[1] && got[2];
}`;
  function mtFrames(trips, target) {
    const n = trips.length, F = [], got = [false, false, false], merged = [null, null, null];
    const rowState = Array(n).fill('');
    const grid = () => trips.map((t) => t.slice()).concat([target.slice(), merged.map((x) => (x == null ? null : x))]);
    const rl = trips.map((_, i) => 't' + i).concat(['target', 'merged']);
    const base = () => {
      const m = {};
      trips.forEach((t, i) => { for (let c = 0; c < 3; c++) if (rowState[i] === 'skip') m[i + ',' + c] = 'dim'; });
      for (let c = 0; c < 3; c++) { m[n + ',' + c] = 'purple'; if (got[c]) m[(n + 1) + ',' + c] = 'done'; }
      return m;
    };
    const fr = (o) => ({ grid: grid(), rowLabels: rl, colLabels: ['a', 'b', 'c'], marks: o.marks, line: o.line, vars: o.vars, msg: o.msg, wait: o.wait });
    const gs = () => got.map((g) => (g ? '✓' : '·')).join(' ');
    F.push(fr({ marks: base(), line: 2, vars: { got: gs() }, msg: `Merging keeps the <b>larger</b> value in each slot. Goal: [${target.join(', ')}].` }));
    trips.forEach((t, i) => {
      const m = base(); for (let c = 0; c < 3; c++) m[i + ',' + c] = 'active';
      F.push(fr({ marks: m, line: 3, vars: { t: '[' + t.join(',') + ']', got: gs() }, msg: `Look at t${i} = [${t.join(', ')}].`, wait: 0.7 }));
      const over = [0, 1, 2].filter((c) => t[c] > target[c]);
      if (over.length) {
        rowState[i] = 'skip';
        const m2 = base(); over.forEach((c) => (m2[i + ',' + c] = 'no'));
        F.push(fr({ marks: m2, line: [5, 4], vars: { t: '[' + t.join(',') + ']', got: gs() }, msg: `${over.map((c) => `${t[c]} &gt; ${target[c]}`).join(' and ')}. Merging can only make values bigger, so using t${i} would <b>overshoot forever</b>. Skip it.` }));
        return;
      }
      rowState[i] = 'use';
      for (let c = 0; c < 3; c++) merged[c] = merged[c] == null ? t[c] : Math.max(merged[c], t[c]);
      const hit = [0, 1, 2].filter((c) => t[c] === target[c]);
      hit.forEach((c) => (got[c] = true));
      const m3 = base(); for (let c = 0; c < 3; c++) m3[i + ',' + c] = hit.includes(c) ? 'done' : 'cmp';
      F.push(fr({ marks: m3, line: [8, 7], vars: { t: '[' + t.join(',') + ']', got: gs() }, msg: `All values fit, so merging t${i} is safe.${hit.length ? ` It matches the goal in slot${hit.length > 1 ? 's' : ''} ${hit.map((c) => 'abc'[c]).join(', ')}.` : ' It matches no slot exactly, but it doesn\'t hurt.'}` }));
    });
    const ok = got.every(Boolean);
    const m = base(); for (let c = 0; c < 3; c++) m[(n + 1) + ',' + c] = got[c] ? 'done' : 'no';
    F.push(fr({ marks: m, line: 11, vars: { got: gs(), answer: ok ? 'true' : 'false' }, msg: ok ? `Every slot can be matched, and merging all the safe triplets gives exactly [${target.join(', ')}]. Answer: <b>true</b>. 🎉` : `Slot${got.filter((g) => !g).length > 1 ? 's' : ''} ${[0, 1, 2].filter((c) => !got[c]).map((c) => 'abc'[c]).join(', ')} can't be matched by any safe triplet. Answer: <b>false</b>.`, wait: 2.5 }));
    return F;
  }
  function parseTrips(str) {
    const parts = String(str).split(';').map((p) => p.trim()).filter(Boolean);
    if (!parts.length) throw new Error('Please type at least one triplet, like 1, 4, 2; 3, 1, 5');
    if (parts.length > 6) throw new Error('Please use at most 6 triplets so they fit on screen.');
    return parts.map((p) => {
      const t = V.parseNums(p, { min: 3, max: 3, lo: 1, hi: 20 });
      return t;
    });
  }

  DSA.problem({
    slug: 'merge-triplets', cat: 'greedy', n: 6,
    title: 'Merge Triplets to Form Target', diff: 'Medium', pattern: 'Greedy: drop anything that overshoots', chapter: 'arrays',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>You have a list of triplets (groups of 3 numbers). <b>Merging</b> two triplets keeps the larger number in each position: merge([2,1,3], [1,5,2]) = [2,5,3]. Can you merge some of them to get exactly the <b>target</b> triplet?</p>
<p>Example: [2,1,3], [1,5,2], [4,6,1] with target [2,5,3] → <b>true</b> (merge the first two).</p>`,
        visual(stage) {
          const g = [[2, 1, 3], [1, 5, 2], [4, 6, 1], [2, 5, 3]];
          DSA.scene(stage, {
            speed: 1500,
            build: () => [
              { grid: g, rowLabels: ['t0', 't1', 't2', 'target'], colLabels: ['a', 'b', 'c'], marks: { '3,0': 'purple', '3,1': 'purple', '3,2': 'purple' }, msg: 'Can we build [2, 5, 3]?' },
              { grid: g, rowLabels: ['t0', 't1', 't2', 'target'], colLabels: ['a', 'b', 'c'], marks: { '0,0': 'done', '0,2': 'done', '0,1': 'cmp', '1,1': 'done', '1,0': 'cmp', '1,2': 'cmp', '3,0': 'purple', '3,1': 'purple', '3,2': 'purple' }, msg: 'Merge t0 and t1: [max(2,1), max(1,5), max(3,2)] = [2, 5, 3]. <b>true</b>!' },
              { grid: g, rowLabels: ['t0', 't1', 't2', 'target'], colLabels: ['a', 'b', 'c'], marks: { '2,0': 'no', '2,1': 'no', '3,0': 'purple', '3,1': 'purple', '3,2': 'purple' }, msg: 't2 has 4 and 6, bigger than the target: using it would ruin the result.' },
            ],
            view: (b) => V.gridView(b),
          });
        },
      },
      {
        title: 'The slow way: try every group of triplets', tag: 'Idea',
        text: `<p>Try every subset of triplets, merge it, and compare with the target. With n triplets there are <b>2ⁿ</b> subsets.</p>`,
        visual(stage) {
          const T = [[2, 1, 3], [1, 5, 2], [4, 6, 1]], target = [2, 5, 3];
          DSA.scene(stage, {
            speed: 1000,
            build() {
              const F = []; let c = 0;
              for (let mask = 1; mask < 8; mask++) {
                c++;
                const pick = [0, 1, 2].filter((i) => mask & (1 << i));
                const mg = [0, 1, 2].map((k) => Math.max(...pick.map((i) => T[i][k])));
                const ok = mg.every((v, k) => v === target[k]);
                const marks = {}; pick.forEach((i) => { for (let k = 0; k < 3; k++) marks[i + ',' + k] = 'cmp'; });
                for (let k = 0; k < 3; k++) marks['3,' + k] = ok ? 'done' : 'no';
                F.push({ grid: T.concat([mg]), rowLabels: ['t0', 't1', 't2', 'merged'], colLabels: ['a', 'b', 'c'], marks, vars: { tried: c }, msg: `Merge {${pick.map((i) => 't' + i).join(', ')}} → [${mg.join(', ')}] ${ok ? '= target!' : ''}`, wait: ok ? 2 : 1 });
                if (ok) break;
              }
              return F;
            },
            view: (b) => V.gridView(b),
          });
        },
      },
      {
        title: 'The key idea: merging only goes up', tag: 'Analogy',
        text: `<p>Merging is like a "high score" board: each slot only ever goes <b>up</b>. So any triplet with a value <b>above</b> the target is poison. Once merged, that slot can never come back down. Throw those away.</p>
<p>Every other triplet is <b>safe</b>: merging it can't push any slot past the target. So just merge all the safe ones and check that each slot hits its target value somewhere. One pass → <b>O(n)</b>.</p>`,
        visual(stage) {
          const g = [[2, 1, 3], [1, 5, 2], [4, 6, 1], [2, 5, 3]];
          DSA.scene(stage, {
            speed: 1500,
            build: () => [
              { grid: g, rowLabels: ['t0', 't1', 't2', 'target'], colLabels: ['a', 'b', 'c'], marks: { '2,0': 'no', '2,1': 'no', '3,0': 'purple', '3,1': 'purple', '3,2': 'purple' }, msg: 't2 overshoots: throw it away.' },
              { grid: g, rowLabels: ['t0', 't1', 't2', 'target'], colLabels: ['a', 'b', 'c'], marks: { '2,0': 'dim', '2,1': 'dim', '2,2': 'dim', '0,0': 'done', '0,2': 'done', '3,0': 'purple', '3,1': 'purple', '3,2': 'purple' }, msg: 't0 is safe and hits slots a and c.' },
              { grid: g, rowLabels: ['t0', 't1', 't2', 'target'], colLabels: ['a', 'b', 'c'], marks: { '2,0': 'dim', '2,1': 'dim', '2,2': 'dim', '0,0': 'done', '0,2': 'done', '1,1': 'done', '3,0': 'purple', '3,1': 'purple', '3,2': 'purple' }, msg: 't1 is safe and hits slot b. All three slots hit → <b>true</b>.' },
            ],
            view: (b) => V.gridView(b),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>For each triplet:</p>
<ol><li>If any value is bigger than the target's → skip it.</li><li>Otherwise mark every slot where it equals the target.</li></ol>
<p>At the end, all three slots must be marked. The "merged" row shows the merge of all safe triplets so far.</p>`,
        visual(stage) {
          V.player(stage, {
            code: MT_CODE, codeTitle: 'merge_triplets.cpp',
            inputs: [{ name: 'trips', label: 'triplets', value: '1, 4, 2; 3, 1, 5; 3, 4, 1; 5, 2, 6' }, { name: 'target', label: 'target', value: '3, 4, 5' }],
            hint: 'Separate triplets with ";". Up to 6 triplets, numbers 1–20.',
            parse: (v) => ({ trips: parseTrips(v.trips), target: V.parseNums(v.target, { min: 3, max: 3, lo: 1, hi: 20 }) }),
            build: (d) => mtFrames(d.trips, d.target),
            view: (b) => V.gridView(b),
            legend: [['active', 'triplet now'], ['no', 'overshoots'], ['done', 'matches the target'], ['dim', 'skipped'], ['purple', 'target']],
            random: () => {
              const target = V.randInts(3, 3, 8);
              const trips = Array.from({ length: rnd(3, 5) }, () => target.map((x) => Math.max(1, x + rnd(-3, 1))));
              return { trips: trips.map((t) => t.join(', ')).join('; '), target: target.join(', ') };
            },
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Two quick questions.</p>',
        quiz: [
          { q: 'Target [4, 4, 4]. Should [5, 1, 1] ever be used?', options: ['No: its 5 can never come back down to 4', 'Yes: it is small elsewhere', 'Only if merged last', 'Only with [4, 4, 4]'], answer: 0, why: 'Merging keeps the maximum, so slot a would be at least 5 forever.' },
          { q: 'Time and extra space?', options: ['O(n) time, O(1) space', 'O(2ⁿ) time, O(n) space', 'O(n log n) time, O(1) space', 'O(n²) time, O(1) space'], answer: 0, why: 'One pass over the triplets, keeping three true/false flags.' },
        ],
      },
    ],
  });

  /* ===================== 7. Partition Labels ===================== */
  const PL_CODE = `
vector<int> partitionLabels(string s) {
    vector<int> last(26, 0);
    for (int i = 0; i < s.size(); i++) last[s[i] - 'a'] = i;  // final spot of each letter
    vector<int> sizes;
    int start = 0, end = 0;
    for (int i = 0; i < s.size(); i++) {
        end = max(end, last[s[i] - 'a']);   // this part must reach that far
        if (i == end) {                     // nothing inside goes further: cut
            sizes.push_back(end - start + 1);
            start = i + 1;
        }
    }
    return sizes;
}`;
  function plFrames(s) {
    const n = s.length, F = [], chars = s.split(''), lastRow = Array(n).fill('');
    const last = {}; chars.forEach((c, i) => (last[c] = i));
    const sizes = [], partOf = Array(n).fill(-1);
    const doneMarks = () => fill(n, (k) => (partOf[k] >= 0 ? (partOf[k] % 2 ? 'purple' : 'done') : ''));
    const fr = (o) => ({ a: Object.assign({ arr: chars, title: 's' }, o.a), b: Object.assign({ arr: lastRow.slice(), title: 'last[s[i]] = last position of this letter' }, o.b), line: o.line, vars: o.vars, msg: o.msg, wait: o.wait });
    F.push(fr({ line: 2, vars: {}, msg: 'Each letter may appear in only one part. First, find where each letter appears for the <b>last</b> time.' }));
    chars.forEach((c, i) => (lastRow[i] = last[c]));
    F.push(fr({ b: { marks: fill(n, () => 'cmp') }, line: 3, vars: { last: Object.keys(last).map((c) => c + ':' + last[c]).join(' ') }, msg: 'Now every position knows how far its letter stretches.' }));
    let start = 0, end = 0;
    for (let i = 0; i < n; i++) {
      const old = end;
      end = Math.max(end, last[s[i]]);
      F.push(fr({ a: { marks: Object.assign(doneMarks(), fill(n, (k) => (k >= start && k <= end && partOf[k] < 0 ? 'cmp' : '')), { [i]: 'active' }), ptrs: { i }, ptrsUp: { end }, range: [start, end] }, b: { marks: { [i]: 'active' } }, line: 7, vars: { i, letter: s[i], end, start }, msg: end > old ? `'${s[i]}' shows up again at ${last[s[i]]}, so this part must stretch to at least <b>${end}</b>.` : `'${s[i]}' last appears at ${last[s[i]]}, inside the part already. end stays ${end}.`, wait: 0.8 }));
      if (i === end) {
        sizes.push(end - start + 1);
        for (let k = start; k <= end; k++) partOf[k] = sizes.length - 1;
        F.push(fr({ a: { marks: doneMarks(), ptrs: { i }, range: [start, end] }, b: {}, line: [9, 8], vars: { i, sizes: '[' + sizes.join(', ') + ']' }, msg: `i reached end: no letter in "${s.slice(start, end + 1)}" appears later. <b>Cut here!</b> Part size ${end - start + 1}.` }));
        start = i + 1;
      }
    }
    F.push(fr({ a: { marks: doneMarks() }, line: 13, vars: { answer: '[' + sizes.join(', ') + ']' }, msg: `Part sizes: <b>[${sizes.join(', ')}]</b>. 🎉`, wait: 2.5 }));
    return F;
  }

  DSA.problem({
    slug: 'partition-labels', cat: 'greedy', n: 7,
    title: 'Partition Labels', diff: 'Medium', pattern: 'Greedy: stretch to the last appearance', chapter: 'arrays',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>Cut a string into <b>as many parts as possible</b> so that each letter appears in <b>only one</b> part. Return the sizes of the parts, in order.</p>
<p>Example: <code>"abaccd"</code> → <b>[3, 2, 1]</b>: "aba", "cc", "d".</p>`,
        visual(stage) {
          const s = 'abaccd'.split('');
          DSA.scene(stage, {
            speed: 1500,
            build: () => [
              { arr: s, msg: 'Cut into as many parts as possible; no letter may be in two parts.' },
              { arr: s, marks: { 0: 'cmp', 2: 'cmp' }, msg: 'Both \'a\'s must be in the same part, so "aba" stays together.' },
              { arr: s, marks: { 0: 'done', 1: 'done', 2: 'done', 3: 'purple', 4: 'purple', 5: 'done' }, msg: '"aba" | "cc" | "d" → sizes <b>[3, 2, 1]</b>.' },
            ],
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'The slow way: test every cut', tag: 'Idea',
        text: `<p>For each place you might cut, check whether any letter on the left also appears on the right. Checking means scanning both sides, so it's about <b>O(n²)</b>.</p>`,
        visual(stage) {
          const s = 'abaccd';
          DSA.scene(stage, {
            speed: 1100,
            build() {
              const F = []; let start = 0;
              for (let c = 0; c < s.length; c++) {
                const left = s.slice(start, c + 1), right = s.slice(c + 1);
                const bad = [...left].find((ch) => right.includes(ch));
                F.push({ arr: s.split(''), range: [start, c], marks: fill(s.length, (k) => (k >= start && k <= c ? (bad ? 'no' : 'done') : k > c && bad && s[k] === bad ? 'no' : '')), vars: { 'cut after': c }, msg: bad ? `Cut after ${c}? '${bad}' also appears on the right. No.` : `Cut after ${c}? No letter crosses. Yes!` });
                if (!bad) start = c + 1;
              }
              return F;
            },
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'The key idea: stretch to the last appearance', tag: 'Analogy',
        text: `<p>Think of each letter as a rope from its first to its last appearance. A part can't cut through any rope.</p>
<p>So walk left to right keeping <code>end</code> = the farthest last-appearance of any letter in the current part. When your position reaches <code>end</code>, no rope crosses: <b>cut</b>. Cutting as early as possible gives the most parts. <b>O(n)</b>.</p>`,
        visual(stage) {
          const s = 'abaccd'.split('');
          DSA.scene(stage, {
            speed: 1300,
            build: () => [
              { arr: s, marks: { 0: 'active' }, ptrs: { i: 0 }, ptrsUp: { end: 2 }, range: [0, 2], msg: '\'a\' last appears at 2 → end = 2.' },
              { arr: s, marks: { 1: 'active' }, ptrs: { i: 1 }, ptrsUp: { end: 2 }, range: [0, 2], msg: '\'b\' last appears at 1, inside. end stays 2.' },
              { arr: s, marks: { 0: 'done', 1: 'done', 2: 'done' }, ptrs: { i: 2 }, ptrsUp: { end: 2 }, range: [0, 2], msg: 'i = end → cut! Part "aba".' },
              { arr: s, marks: { 0: 'done', 1: 'done', 2: 'done', 3: 'purple', 4: 'purple' }, ptrs: { i: 4 }, ptrsUp: { end: 4 }, range: [3, 4], msg: '\'c\' reaches 4. At i = 4, cut: "cc".' },
              { arr: s, marks: { 0: 'done', 1: 'done', 2: 'done', 3: 'purple', 4: 'purple', 5: 'done' }, ptrs: { i: 5 }, ptrsUp: { end: 5 }, range: [5, 5], msg: '"d" alone. Sizes <b>[3, 2, 1]</b>.' },
            ],
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>Pass 1: record the last position of every letter (bottom row).</p>
<p>Pass 2: grow <code>end = max(end, last[s[i]])</code>. When <code>i == end</code>, cut and start a new part.</p>`,
        visual(stage) {
          V.player(stage, {
            code: PL_CODE, codeTitle: 'partition_labels.cpp',
            inputs: [{ name: 's', label: 's', value: 'abacdcdeff' }],
            hint: 'Up to 14 lowercase letters.',
            parse: (v) => {
              const t = String(v.s).trim().toLowerCase();
              if (!t.length) throw new Error('Please type a word.');
              if (t.length > 14) throw new Error('Please keep it to at most 14 letters so it fits on screen.');
              if (!/^[a-z]+$/.test(t)) throw new Error('Please use only lowercase letters a–z.');
              return { s: t };
            },
            build: (d) => plFrames(d.s),
            view: (b) => rows(b, [{ key: 'a' }, { key: 'b' }]),
            legend: [['active', 'letter i'], ['cmp', 'current part'], ['done', 'finished part'], ['purple', 'finished part']],
            random: () => {
              const pools = ['ab', 'cd', 'ef', 'gh', 'xy'];
              let out = '';
              pools.slice(0, rnd(2, 4)).forEach((p) => { const len = rnd(1, 4); for (let k = 0; k < len; k++) out += p[rnd(0, 1)]; });
              return { s: out.slice(0, 14) };
            },
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Two quick questions.</p>',
        quiz: [
          { q: 'What are the part sizes for "abab"?', options: ['[4]', '[2, 2]', '[1, 1, 1, 1]', '[1, 3]'], answer: 0, why: '\'a\' spans 0..2 and \'b\' spans 1..3, so the ropes overlap all the way: one part of size 4.' },
          { q: 'Time and extra space?', options: ['O(n) time, O(1) extra space (26 letters)', 'O(n²) time, O(n) space', 'O(n log n) time, O(n) space', 'O(26ⁿ) time'], answer: 0, why: 'Two passes over the string; the last[] table has a fixed 26 entries.' },
        ],
      },
    ],
  });

  /* ===================== 8. Valid Parenthesis String ===================== */
  const VPS_CODE = `
bool checkValidString(string s) {
    int lo = 0, hi = 0;          // fewest / most '(' that could be open
    for (char c : s) {
        if (c == '(') { lo++; hi++; }
        else if (c == ')') { lo--; hi--; }
        else { lo--; hi++; }        // '*' could be ')', empty, or '('
        if (hi < 0) return false;   // too many ')' whatever we choose
        if (lo < 0) lo = 0;         // open count can't go below 0
    }
    return lo == 0;              // some choice closes everything
}`;
  function vpsFrames(s) {
    const n = s.length, F = [], chars = s.split(''), H = Array(n).fill(''), L = Array(n).fill('');
    let lo = 0, hi = 0;
    const fr = (o) => ({ a: Object.assign({ arr: chars, title: 's' }, o.a), h: Object.assign({ arr: H.slice(), title: 'hi = most "(" that could be open' }, o.h), l: Object.assign({ arr: L.slice(), title: 'lo = fewest "(" that could be open' }, o.l), line: o.line, vars: o.vars, msg: o.msg, wait: o.wait });
    F.push(fr({ line: 2, vars: { lo, hi }, msg: 'Track a <b>range</b> of how many "(" might still be open: from lo to hi. Start with 0..0.' }));
    for (let i = 0; i < n; i++) {
      const c = s[i];
      const done = fill(i, () => 'done');
      let line, why;
      if (c === '(') { lo++; hi++; line = 4; why = '"(" opens one more: both go up.'; }
      else if (c === ')') { lo--; hi--; line = 5; why = '")" closes one: both go down.'; }
      else { lo--; hi++; line = 6; why = '"*" could close one (lo − 1) or open one (hi + 1), or be empty.'; }
      H[i] = hi; L[i] = lo;
      F.push(fr({ a: { marks: { [i]: 'active' }, ptrs: { i } }, h: { marks: Object.assign({}, done, { [i]: 'active' }) }, l: { marks: Object.assign({}, done, { [i]: 'active' }) }, line, vars: { c, lo, hi }, msg: `${why} Range now ${lo}..${hi}.`, wait: 0.9 }));
      if (hi < 0) {
        F.push(fr({ a: { marks: { [i]: 'no' }, ptrs: { i } }, h: { marks: Object.assign({}, done, { [i]: 'no' }) }, l: { marks: done }, line: 7, vars: { lo, hi, answer: 'false' }, msg: `hi = ${hi} &lt; 0: even if every "*" were "(", there are too many ")". Return <b>false</b>.`, wait: 2.5 }));
        return F;
      }
      if (lo < 0) {
        lo = 0; L[i] = 0;
        F.push(fr({ a: { marks: { [i]: 'active' }, ptrs: { i } }, h: { marks: Object.assign({}, done, { [i]: 'done' }) }, l: { marks: Object.assign({}, done, { [i]: 'swap' }) }, line: 8, vars: { c, lo, hi }, msg: 'lo went below 0, but you can\'t have −1 open brackets. That choice was bad, so raise lo back to <b>0</b>.', wait: 0.9 }));
      }
    }
    const ok = lo === 0;
    F.push(fr({ a: { marks: fill(n, () => (ok ? 'done' : 'no')) }, h: { marks: fill(n, () => 'done') }, l: { marks: Object.assign(fill(n, () => 'done'), { [n - 1]: ok ? 'found' : 'no' }) }, line: 10, vars: { lo, hi, answer: ok ? 'true' : 'false' }, msg: ok ? `lo = 0: there is a way to choose each "*" so every "(" gets closed. Answer: <b>true</b>. 🎉` : `lo = ${lo}: even in the best case ${lo} "(" stay open. Answer: <b>false</b>.`, wait: 2.5 }));
    return F;
  }

  DSA.problem({
    slug: 'valid-parenthesis-string', cat: 'greedy', n: 8,
    title: 'Valid Parenthesis String', diff: 'Medium', pattern: 'Greedy: track a range of open counts', chapter: 'stacks-queues',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>A string has "(", ")" and "*". Each "*" is a wildcard: it can act as "(", as ")", or as nothing. Can you choose so the brackets are <b>balanced</b> (every "(" closed later by a ")")?</p>
<p>Example: <code>"((*)"</code> → <b>true</b> (make the * a ")"). <code>")*("</code> → <b>false</b>: it starts with a ")" that nothing can open.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1500,
            build: () => [
              { arr: ['(', '(', '*', ')'], msg: 'Can the * fix this?' },
              { arr: ['(', '(', ')', ')'], marks: { 2: 'yes' }, msg: 'Make it ")": "(())" is balanced → <b>true</b>.' },
              { arr: [')', '*', '('], marks: { 0: 'no' }, msg: 'Here the first ")" has nothing before it to close. <b>false</b>.' },
            ],
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'The slow way: try every choice', tag: 'Idea',
        text: `<p>Replace each "*" with each of its 3 options and check every resulting string. With k stars that's <b>3ᵏ</b> strings.</p>`,
        visual(stage) {
          const opts = ['(', ')', ''];
          DSA.scene(stage, {
            speed: 900,
            build() {
              const F = []; let c = 0;
              for (const x of opts) for (const y of opts) {
                c++;
                const t = '(' + x + y + ')';
                let bal = 0, ok = true; for (const ch of t) { bal += ch === '(' ? 1 : -1; if (bal < 0) ok = false; } ok = ok && bal === 0;
                F.push({ lines: ['"(**)"  →  "' + t + '"'], lm: { 0: ok ? 'done' : 'no' }, vars: { tried: c }, msg: ok ? 'Balanced!' : 'Not balanced.', wait: 0.7 });
              }
              F.push({ lines: ['"(**)": 9 strings for just 2 stars'], lm: { 0: 'cmp' }, vars: { tried: c }, msg: 'Each star triples the work: 10 stars → 59,049 strings.', wait: 2 });
              return F;
            },
            view(box) {
              const el = h('div', { style: { fontFamily: 'var(--mono)', fontWeight: '700', fontSize: '18px', padding: '10px 16px', borderRadius: '10px', border: '2px solid var(--line)', margin: '20px auto', width: 'fit-content' } });
              box.appendChild(el);
              return { update(f) { el.textContent = f.lines[0]; const m = f.lm[0]; el.style.borderColor = `var(--c-${m})`; el.style.background = `var(--c-${m}-soft)`; } };
            },
          });
        },
      },
      {
        title: 'The key idea: keep a range, not one count', tag: 'Analogy',
        text: `<p>Without stars you'd keep one counter of open brackets. With stars you don't know the count, but you know its <b>range</b>: like a guest list where some guests might or might not show up.</p>
<ul><li><b>hi</b>: the most "(" that could be open (every * is "(").</li><li><b>lo</b>: the fewest (every * closes one, but never below 0).</li></ul>
<p>If hi drops below 0, it's hopeless. At the end, if lo is 0, some choice balances everything. One pass → <b>O(n)</b>.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1500,
            build: () => [
              { a: { arr: ['(', '*', ')'], marks: { 0: 'active' } }, h: { arr: [1, '', ''] }, l: { arr: [1, '', ''] }, msg: '"(": range 1..1.' },
              { a: { arr: ['(', '*', ')'], marks: { 1: 'active' } }, h: { arr: [1, 2, ''] }, l: { arr: [1, 0, ''] }, msg: '"*": could be 0, 1 or 2 open → range 0..2.' },
              { a: { arr: ['(', '*', ')'], marks: { 2: 'active' } }, h: { arr: [1, 2, 1] }, l: { arr: [1, 0, -1], marks: { 2: 'no' } }, msg: '")": range −1..1. But −1 is impossible…' },
              { a: { arr: ['(', '*', ')'] }, h: { arr: [1, 2, 1] }, l: { arr: [1, 0, 0], marks: { 2: 'found' } }, msg: '…so lo = 0. It ends at 0 → <b>true</b> (the * was empty).' },
            ],
            view: (b) => rows(b, [{ key: 'a', title: 's' }, { key: 'h', title: 'hi' }, { key: 'l', title: 'lo' }]),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>Top: the string. Middle: <code>hi</code> after each character. Bottom: <code>lo</code>.</p>
<ol><li>"(" → both +1. ")" → both −1. "*" → lo −1, hi +1.</li><li>If hi &lt; 0 → false. If lo &lt; 0 → set lo to 0.</li><li>At the end: true if lo == 0.</li></ol>`,
        visual(stage) {
          V.player(stage, {
            code: VPS_CODE, codeTitle: 'valid_parenthesis_string.cpp',
            inputs: [{ name: 's', label: 's', value: '(*()*))' }],
            hint: 'Up to 12 characters, only ( ) and *.',
            parse: (v) => {
              const t = String(v.s).replace(/\s+/g, '');
              if (!t.length) throw new Error('Please type a string of ( ) and *.');
              if (t.length > 12) throw new Error('Please use at most 12 characters so it fits on screen.');
              if (!/^[()*]+$/.test(t)) throw new Error('Only the characters ( ) and * are allowed.');
              return { s: t };
            },
            build: (d) => vpsFrames(d.s),
            view: (b) => rows(b, [{ key: 'a' }, { key: 'h' }, { key: 'l' }]),
            vizClass: 'tall',
            legend: [['active', 'character now'], ['swap', 'lo raised back to 0'], ['no', 'fails'], ['done', 'processed'], ['found', 'ends at 0']],
            random: () => ({ s: Array.from({ length: rnd(4, 10) }, () => '(()**)'[rnd(0, 5)]).join('') }),
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Two quick questions.</p>',
        quiz: [
          { q: 'After reading "(**", what is the range lo..hi?', options: ['0..3', '1..3', '0..1', '1..1'], answer: 0, why: '"(" gives 1..1. First "*": 0..2. Second "*": −1..3, and lo is raised to 0 → 0..3.' },
          { q: 'Time and extra space?', options: ['O(n) time, O(1) space', 'O(3ᵏ) time, O(n) space', 'O(n²) time, O(n) space', 'O(n log n) time, O(1) space'], answer: 0, why: 'One pass, two counters.' },
        ],
      },
    ],
  });
})();
