/* Chapter 1 — What is a data structure? + Big-O explained simply */
(function () {
  const h = V.h;

  const MAX_CODE = `
int findMax(vector<int>& arr) {
    int best = arr[0];                 // start with the first one
    for (int i = 1; i < arr.size(); i++) {
        if (arr[i] > best) {
            best = arr[i];             // new biggest so far
        }
    }
    return best;
}`;
  function maxFrames(arr) {
    const F = [];
    let best = arr[0], bi = 0, steps = 0;
    const mk = (i, extra) => { const m = {}; for (let k = 0; k < arr.length; k++) if (k < i && k !== bi) m[k] = 'dim'; m[bi] = 'done'; return Object.assign(m, extra || {}); };
    F.push({ arr, ptrsUp: { best: 0 }, marks: { 0: 'done' }, vars: { best, i: '—', steps }, line: 2, msg: `Recipe step 1: pretend the <b>first</b> number (${best}) is the biggest. Call it <b>best</b>.` });
    for (let i = 1; i < arr.length; i++) {
      steps++;
      F.push({ arr, ptrs: { i }, ptrsUp: { best: bi }, marks: mk(i, { [i]: 'cmp' }), vars: { best, i, steps }, line: 3, msg: `Look at the next number, arr[${i}] = <b>${arr[i]}</b>.` });
      if (arr[i] > best) {
        F.push({ arr, ptrs: { i }, ptrsUp: { best: bi }, marks: mk(i, { [i]: 'active' }), vars: { best, i, steps }, line: 4, msg: `${arr[i]} &gt; ${best}? <b>Yes!</b> We found a bigger one.` });
        best = arr[i]; bi = i;
        F.push({ arr, ptrs: { i }, ptrsUp: { best: bi }, marks: mk(i + 1), vars: { best, i, steps }, line: 5, msg: `Update: <b>best = ${best}</b>.` });
      } else {
        F.push({ arr, ptrs: { i }, ptrsUp: { best: bi }, marks: mk(i, { [i]: 'no' }), vars: { best, i, steps }, line: 4, msg: `${arr[i]} &gt; ${best}? No. Keep best as it is.` });
      }
    }
    const fm = {}; arr.forEach((_, k) => (fm[k] = k === bi ? 'found' : 'dim'));
    F.push({ arr, ptrsUp: { best: bi }, marks: fm, vars: { best, steps }, line: 8, msg: `Checked every number once. The biggest is <b>${best}</b>. With ${arr.length} numbers we needed ${steps} comparisons.` });
    return F;
  }

  // custom view: growth bars for several Big-O classes
  const CLASSES = [
    { name: 'O(1)', f: () => 1, color: 'var(--c-done)' },
    { name: 'O(log n)', f: (n) => Math.max(1, Math.ceil(Math.log2(n))), color: 'var(--accent)' },
    { name: 'O(n)', f: (n) => n, color: 'var(--c-cmp)' },
    { name: 'O(n log n)', f: (n) => Math.max(1, Math.round(n * Math.log2(n))), color: 'var(--c-active)' },
    { name: 'O(n²)', f: (n) => n * n, color: 'var(--c-no)' },
  ];
  function growthView(box) {
    const wrap = h('div', { style: { width: '100%', maxWidth: '600px', display: 'flex', flexDirection: 'column', gap: '10px' } });
    const title = h('div', { class: 'center', style: { fontWeight: '700' } });
    wrap.appendChild(title);
    const rows = CLASSES.map((c) => {
      const bar = h('div', { style: { height: '26px', background: c.color, borderRadius: '7px', width: '0%', transition: 'width .6s ease', minWidth: '3px' } });
      const num = h('span', { class: 'mono', style: { fontWeight: '700', minWidth: '64px', textAlign: 'right' } });
      const row = h('div', { style: { display: 'grid', gridTemplateColumns: '92px 1fr 70px', alignItems: 'center', gap: '10px' } },
        h('span', { class: 'mono', style: { fontWeight: '700', color: c.color } }, c.name),
        h('div', { style: { background: 'var(--surface)', borderRadius: '9px', padding: '3px', border: '1px solid var(--line)' } }, bar), num);
      wrap.appendChild(row);
      return { bar, num, c, row };
    });
    box.appendChild(wrap);
    return {
      update(f) {
        title.innerHTML = `n = ${f.n.toLocaleString()} items → how many steps?`;
        const max = Math.max(...CLASSES.filter((c) => !f.only || f.only.includes(c.name)).map((c) => c.f(f.n)));
        rows.forEach((r) => {
          const v = r.c.f(f.n);
          const show = !f.only || f.only.includes(r.c.name);
          r.row.style.opacity = show ? '1' : '.15';
          r.bar.style.width = Math.min(100, (v / max) * 100) + '%';
          r.num.textContent = v.toLocaleString();
        });
      },
    };
  }

  const PAIRS_CODE = `
int countPairs(int n) {
    int steps = 0;
    for (int i = 0; i < n; i++) {        // each person...
        for (int j = 0; j < n; j++) {    // ...meets each person
            steps++;
        }
    }
    return steps;                        // n * n steps
}`;

  DSA.chapter({
    id: 'intro',
    num: 1,
    icon: '🧰',
    title: 'Data structures & Big-O',
    blurb: 'What a data structure is, what an algorithm is, and how to tell if code is fast or slow using Big-O, explained with no maths background needed.',
    learn: [
      'What a data structure is',
      'What an algorithm is',
      'Counting steps instead of seconds',
      'O(1), O(n), O(n²) and O(log n)',
      'Big-O rules and space',
    ],
    steps: [
      {
        title: 'What is a data structure?',
        tag: 'Analogy', learn: 0,
        text: `<p>A <b>data structure</b> is simply a <b>way of organising data</b> so it is easy to use.</p>
<p>Think of a kitchen. You could throw every spice into one big box, or put them on a rack in alphabetical order. Both hold the same spices, but finding the cinnamon is much faster on the rack.</p>
<p>Programs are the same. The way you <b>arrange</b> data decides how fast you can find, add or remove things.</p>`,
        visual(stage) {
          const vals = [42, 7, 19, 3, 88, 25, 61, 14];
          const ids = vals.map((v) => 'v' + v);
          const sorted = vals.slice().sort((a, b) => a - b);
          DSA.scene(stage, {
            speed: 1800,
            build: () => [
              { arr: vals, ids, msg: 'Here are 8 numbers thrown in a pile, in no order. Where is <b>61</b>? You have to look at every one.', marks: {} },
              { arr: vals, ids, marks: { 6: 'found' }, msg: 'Found it, but only after scanning. The bigger the pile, the longer this takes.' },
              { arr: sorted, ids: sorted.map((v) => 'v' + v), msg: 'Now we <b>organise</b> them: smallest to biggest. Same numbers, new arrangement.' },
              { arr: sorted, ids: sorted.map((v) => 'v' + v), marks: { 6: 'found' }, msg: 'Organised data lets us use smart tricks (like binary search in chapter 8) to find things fast. That is the whole point of data structures.' },
            ],
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'What is an algorithm?',
        tag: 'Try it', learn: 1,
        text: `<p>An <b>algorithm</b> is a <b>recipe</b>: a clear list of steps that solves a problem.</p>
<p>Recipe for "find the biggest number":</p>
<ol><li>Pretend the first number is the biggest.</li><li>Look at each other number.</li><li>If it is bigger, it becomes the new biggest.</li></ol>
<p>Press <b>Play</b> to watch the recipe run. The yellow line in the C++ code is the step running right now.</p>`,
        visual(stage) {
          V.player(stage, {
            code: MAX_CODE, codeTitle: 'find_max.cpp',
            inputs: [{ name: 'arr', label: 'Numbers', value: '12, 45, 7, 23, 56, 9, 31' }],
            parse: (v) => ({ arr: V.parseNums(v.arr, { min: 2 }) }),
            build: (d) => maxFrames(d.arr),
            view: (b) => V.arrayView(b),
            legend: [['cmp', 'looking at'], ['done', 'best so far'], ['found', 'answer']],
            random: () => ({ arr: V.randInts(8, 1, 99).join(', ') }),
          });
        },
      },
      {
        title: 'The main data structures',
        tag: 'Idea', learn: 0,
        text: `<p>Here are the data structures you will meet in this course. Each one is good at something different:</p>
<ul><li><b>Array</b>: a numbered row of boxes</li><li><b>Linked list</b>: boxes joined by arrows</li><li><b>Stack / Queue</b>: a pile of plates / a line at a shop</li><li><b>Hash table</b>: a coat check with tickets</li><li><b>Tree</b>: a family tree</li><li><b>Graph</b>: a map of cities and roads</li></ul>
<p>Don't memorise them now. Each gets its own chapter.</p>`,
        visual(stage) {
          const cards = [
            ['▦', 'Array', 'Jump to any box by its number'],
            ['⛓', 'Linked list', 'Easy to add things in the middle'],
            ['🥞', 'Stack', 'Last in, first out'],
            ['🚶', 'Queue', 'First in, first out'],
            ['🗂', 'Hash table', 'Find by name almost instantly'],
            ['🌳', 'Tree', 'Things with parents and children'],
            ['🕸', 'Graph', 'Things connected to each other'],
          ];
          DSA.scene(stage, {
            speed: 900,
            build: () => cards.map((_, i) => ({ k: i + 1, msg: `<b>${cards[i][1]}</b>: ${cards[i][2]}.` })),
            view(box) {
              const grid = h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: '10px', width: '100%' } });
              const els = cards.map((c) => h('div', { class: 'box-lg', style: { opacity: '0', transition: 'opacity .4s, transform .4s', transform: 'translateY(10px)' } }, h('div', { style: { fontSize: '26px' } }, c[0]), h('div', { style: { fontWeight: '700' } }, c[1]), h('div', { class: 't' }, c[2])));
              els.forEach((e) => grid.appendChild(e));
              box.appendChild(grid);
              return { update(f) { els.forEach((e, i) => { const on = i < f.k; e.style.opacity = on ? '1' : '0'; e.style.transform = on ? 'none' : 'translateY(10px)'; e.style.borderColor = i === f.k - 1 ? 'var(--accent)' : ''; }); } };
            },
          });
        },
      },
      {
        title: 'Measure steps, not seconds',
        tag: 'Idea', learn: 2,
        text: `<p>How do we say if code is fast? Timing it with a stopwatch is unfair: a gaming PC is faster than an old phone running the <b>same</b> code.</p>
<p>Instead we <b>count the steps</b> the code takes, and ask: <b>when the input gets bigger, how fast does the step count grow?</b></p>
<div class="tip">The input size is always called <b>n</b>. For a list of 1,000 numbers, n = 1,000.</div>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1000,
            build() {
              const F = [];
              for (let k = 0; k <= 8; k++) F.push({ k, msg: k < 8 ? `Both machines run "check every item" on 8 items… steps so far: <b>${k}</b>` : 'Same code, same input → <b>same 8 steps</b> on both. The fast PC just does each step quicker. Step counts are fair; seconds are not.' });
              return F;
            },
            view(box) {
              const mk = (name, speed) => {
                const bar = h('div', { style: { height: '14px', background: 'var(--accent)', borderRadius: '7px', width: '0%', transition: `width ${speed}s linear` } });
                const cnt = h('div', { class: 'v' });
                const el = h('div', { class: 'box-lg', style: { minWidth: '220px' } }, h('div', { class: 't' }, name), cnt, h('div', { style: { background: 'var(--surface-2)', borderRadius: '7px', marginTop: '8px' } }, bar));
                return { el, bar, cnt };
              };
              const a = mk('💻 Fast gaming PC', 0.2), b = mk('📱 Old phone', 0.9);
              const timeA = h('div', { class: 'small muted' }), timeB = h('div', { class: 'small muted' });
              a.el.appendChild(timeA); b.el.appendChild(timeB);
              box.appendChild(h('div', { class: 'row' }, a.el, b.el));
              return { update(f) { [a, b].forEach((m) => { m.cnt.textContent = f.k + ' steps'; m.bar.style.width = (f.k / 8) * 100 + '%'; }); timeA.textContent = `time: ${(f.k * 0.1).toFixed(1)} ms`; timeB.textContent = `time: ${(f.k * 0.9).toFixed(1)} ms`; } };
            },
          });
        },
      },
      {
        title: 'Big-O: how the work grows',
        tag: 'Idea', learn: 2,
        text: `<p><b>Big-O</b> is a short label that says <b>how the number of steps grows as n grows</b>.</p>
<p>Watch n get bigger. Some bars barely move. One explodes.</p>
<ul><li><code>O(1)</code>: same work no matter what</li><li><code>O(log n)</code>: grows very slowly</li><li><code>O(n)</code>: double the input, double the work</li><li><code>O(n²)</code>: double the input, <b>4×</b> the work</li></ul>
<p>Type your own n to compare.</p>`,
        visual(stage) {
          V.player(stage, {
            inputs: [{ name: 'n', label: 'Biggest n', value: '64', numeric: true, small: true }],
            speed: 1100, autoplay: true,
            parse: (v) => ({ n: V.parseInt1(v.n, 'n', 2, 100000) }),
            build({ n }) {
              const F = [];
              for (let k = 1; k <= n; k *= 2) F.push({ n: k, msg: `n = <b>${k.toLocaleString()}</b>: O(n) needs ${k.toLocaleString()} steps but O(n²) needs <b>${(k * k).toLocaleString()}</b>.` });
              if (F[F.length - 1].n !== n) F.push({ n, msg: `n = <b>${n.toLocaleString()}</b>: O(log n) is only ${Math.ceil(Math.log2(n))} steps, O(n²) is <b>${(n * n).toLocaleString()}</b>!` });
              F[F.length - 1].wait = 2;
              return F;
            },
            view: (b) => growthView(b),
          });
        },
      },
      {
        title: 'O(1): constant time',
        tag: 'Analogy', learn: 3,
        text: `<p><code>O(1)</code> means the work <b>does not depend on n</b> at all.</p>
<p>Taking the top plate off a stack takes one move, whether the stack has 5 plates or 5,000.</p>
<p>In code: reading <code>arr[i]</code> is O(1). The computer jumps straight to box <code>i</code>; it doesn't walk past the others. (You'll see why in the Arrays chapter.)</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1500,
            build() {
              const F = [];
              [5, 9, 14].forEach((n) => {
                const arr = Array.from({ length: n }, (_, i) => (i * 7 + 3) % 50);
                F.push({ arr, msg: `A list with <b>${n}</b> items. We want arr[3].` });
                F.push({ arr, ptrs: { 'arr[3]': 3 }, marks: { 3: 'found' }, msg: `Jump straight to index 3: <b>1 step</b>. The size (${n}) did not matter.` });
              });
              return F;
            },
            view: (b) => V.arrayView(b, { cellW: 40, gap: 6 }),
          });
        },
      },
      {
        title: 'O(n): linear time',
        tag: 'Try it', learn: 3,
        text: `<p><code>O(n)</code> means the work grows <b>in step with n</b>. Twice as many items, twice as much work.</p>
<p>Example: checking every ticket in a line of people. 10 people, 10 checks. 100 people, 100 checks.</p>
<p>Any single loop that visits every item once is O(n), like the "find the biggest" recipe from step 2.</p>`,
        visual(stage) {
          V.player(stage, {
            inputs: [{ name: 'n', label: 'n', value: '8', numeric: true, small: true }],
            code: `
int total = 0;
for (int i = 0; i < n; i++) {   // runs n times
    total += arr[i];            // 1 step each time
}`, codeTitle: 'linear.cpp',
            speed: 600,
            parse: (v) => ({ n: V.parseInt1(v.n, 'n', 1, 14) }),
            build({ n }) {
              const arr = Array.from({ length: n }, (_, i) => (i * 5 + 2) % 10);
              const F = [{ arr, vars: { n, steps: 0 }, line: 1, msg: `n = ${n}. Let's add them all up.` }];
              for (let i = 0; i < n; i++) {
                const m = {}; for (let k = 0; k < i; k++) m[k] = 'done'; m[i] = 'active';
                F.push({ arr, ptrs: { i }, marks: m, vars: { n, steps: i + 1 }, line: [3, 2], msg: `Visit item ${i}. Steps so far: <b>${i + 1}</b>.` });
              }
              const m = {}; for (let k = 0; k < n; k++) m[k] = 'done';
              F.push({ arr, marks: m, vars: { n, steps: n }, line: 4, msg: `Done: <b>${n} items → ${n} steps</b>. Try a different n: steps always equal n. That is O(n).` });
              return F;
            },
            view: (b) => V.arrayView(b, { cellW: 40, gap: 6 }),
          });
        },
      },
      {
        title: 'O(n²): a loop inside a loop',
        tag: 'Try it', learn: 3,
        text: `<p><code>O(n²)</code> ("n squared") usually comes from a <b>loop inside a loop</b>.</p>
<p>Picture a party where <b>every person shakes hands with every person</b>. With 4 people that is 4 × 4 = 16 handshake checks. With 100 people it is 10,000!</p>
<p>Watch the grid fill: each square is one step. Make n bigger and see how fast it grows.</p>
<div class="tip">If n doubles, O(n²) work becomes <b>four times</b> bigger. That is why interviewers ask "can you do better than O(n²)?"</div>`,
        visual(stage) {
          V.player(stage, {
            inputs: [{ name: 'n', label: 'n (people)', value: '4', numeric: true, small: true }],
            code: PAIRS_CODE, codeTitle: 'pairs.cpp',
            speed: 450,
            parse: (v) => ({ n: V.parseInt1(v.n, 'n', 1, 8) }),
            build({ n }) {
              const F = [];
              const grid = Array.from({ length: n }, () => Array(n).fill(null));
              const labels = Array.from({ length: n }, (_, i) => 'P' + i);
              F.push({ grid: V.clone(grid), rowLabels: labels, colLabels: labels, vars: { n, steps: 0 }, line: 2, msg: `${n} people. Rows = person i, columns = person j.` });
              let steps = 0;
              for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
                steps++; grid[i][j] = steps;
                F.push({ grid: V.clone(grid), rowLabels: labels, colLabels: labels, marks: { [i + ',' + j]: 'active' }, vars: { n, i, j, steps }, line: 5, msg: `P${i} meets P${j}. Step <b>${steps}</b>.` });
              }
              F.push({ grid: V.clone(grid), rowLabels: labels, colLabels: labels, vars: { n, steps }, line: 8, msg: `Total: <b>${n} × ${n} = ${steps}</b> steps. That is O(n²).`, wait: 2 });
              return F;
            },
            view: (b) => V.gridView(b),
          });
        },
      },
      {
        title: 'O(log n): cut it in half',
        tag: 'Idea', learn: 3,
        text: `<p><code>O(log n)</code> happens when each step <b>throws away half</b> of what is left.</p>
<p>Guess-my-number from 1 to 100: guess 50, "higher", guess 75, "lower"… You always win in about <b>7 guesses</b>, because 100 → 50 → 25 → 13 → 7 → 4 → 2 → 1.</p>
<p>log₂ n just means "how many times can I halve n until I reach 1?" For a million items that is only about 20. This is binary search, and it gets a whole chapter later.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1100,
            build() {
              const F = []; let left = 100, k = 0;
              F.push({ left, k, msg: 'Guess my number between 1 and 100. <b>100</b> possibilities.' });
              while (left > 1) { left = Math.ceil(left / 2); k++; F.push({ left, k, msg: `Guess #${k}: the hint cuts it in half → <b>${left}</b> left.` }); }
              F.push({ left, k, msg: `Only <b>${k} guesses</b> for 100 numbers. For 1,000,000 numbers it would be about 20.`, wait: 2 });
              return F;
            },
            view(box) {
              const dots = h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(20, 1fr)', gap: '4px', width: '100%', maxWidth: '460px' } });
              const ds = Array.from({ length: 100 }, () => { const d = h('div', { style: { aspectRatio: '1', borderRadius: '50%', background: 'var(--accent)', transition: 'opacity .4s, transform .4s' } }); dots.appendChild(d); return d; });
              const cap = h('div', { class: 'center', style: { fontWeight: '700', marginTop: '10px' } });
              box.appendChild(h('div', { class: 'scene' }, dots, cap));
              return { update(f) { ds.forEach((d, i) => { const on = i < f.left; d.style.opacity = on ? '1' : '.12'; d.style.transform = on ? 'none' : 'scale(.6)'; }); cap.textContent = `${f.left} possible numbers left · ${f.k} guesses`; } };
            },
          });
        },
      },
      {
        title: 'Two rules for writing Big-O',
        tag: 'Idea', learn: 4,
        text: `<p>When you count steps you might get something messy like <code>3n² + 5n + 20</code>. Big-O keeps only what matters when n is <b>huge</b>:</p>
<ol><li><b>Keep the fastest-growing part.</b> For big n, n² dwarfs 5n and 20.</li><li><b>Drop the constant in front.</b> 3n² and n² grow the same way.</li></ol>
<p>So <code>3n² + 5n + 20</code> is just <b>O(n²)</b>.</p>
<div class="tip blue">We usually describe the <b>worst case</b>: the input that makes the code work hardest.</div>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1600,
            build() {
              return [10, 100, 1000, 10000].map((n) => {
                const a = 3 * n * n, b = 5 * n, c = 20, tot = a + b + c;
                return { n, a, b, c, tot, msg: `n = <b>${n.toLocaleString()}</b>: the 3n² part is <b>${((a / tot) * 100).toFixed(n < 100 ? 1 : 3)}%</b> of all the work.` };
              }).concat([{ n: 10000, a: 3e8, b: 5e4, c: 20, tot: 3e8 + 5e4 + 20, final: true, msg: 'The small parts stop mattering. Keep the biggest part, drop the 3 → <b>O(n²)</b>.', wait: 2 }]);
            },
            view(box) {
              const wrap = h('div', { style: { width: '100%', maxWidth: '560px' } });
              const expr = h('div', { class: 'center mono', style: { fontSize: '24px', fontWeight: '700', marginBottom: '14px' } });
              const bar = h('div', { style: { display: 'flex', height: '36px', borderRadius: '9px', overflow: 'hidden', border: '1px solid var(--line)' } });
              const pa = h('div', { style: { background: 'var(--c-no)', transition: 'width .6s' } }), pb = h('div', { style: { background: 'var(--c-cmp)', transition: 'width .6s' } }), pc = h('div', { style: { background: 'var(--c-active)', transition: 'width .6s' } });
              bar.append(pa, pb, pc);
              const leg = h('div', { class: 'legend', style: { justifyContent: 'center', marginTop: '10px' } });
              wrap.append(expr, bar, leg);
              box.appendChild(wrap);
              return {
                update(f) {
                  expr.innerHTML = f.final ? '3n² + 5n + 20 → <span style="color:var(--accent)">O(n²)</span>' : '3n² + 5n + 20';
                  pa.style.width = (f.a / f.tot) * 100 + '%'; pb.style.width = Math.max(0.4, (f.b / f.tot) * 100) + '%'; pc.style.width = Math.max(0.4, (f.c / f.tot) * 100) + '%';
                  leg.innerHTML = `<span><i style="background:var(--c-no);border-color:var(--c-no)"></i>3n² = ${f.a.toLocaleString()}</span><span><i style="background:var(--c-cmp);border-color:var(--c-cmp)"></i>5n = ${f.b.toLocaleString()}</span><span><i style="background:var(--c-active);border-color:var(--c-active)"></i>20</span>`;
                },
              };
            },
          });
        },
      },
      {
        title: 'Space: how much memory?',
        tag: 'Idea', learn: 4,
        text: `<p>Big-O can also measure <b>memory</b>, called <b>space complexity</b>.</p>
<ul><li>Using a few variables like <code>best</code> and <code>i</code> is <b>O(1) space</b>: the same no matter how big the input is.</li><li>Making a copy of the whole list is <b>O(n) space</b>: one extra box per item.</li></ul>
<p>Interviewers often ask for both: "What is the time and space complexity?"</p>`,
        visual(stage) {
          const arr = [4, 9, 2, 7, 5, 8];
          DSA.scene(stage, {
            speed: 1500,
            build: () => [
              { k: 0, msg: 'The input list takes n boxes. That part we were given.' },
              { k: 1, msg: '<b>O(1) extra space</b>: findMax only needs two small variables, best and i, however long the list is.' },
              { k: 2, msg: '<b>O(n) extra space</b>: making a copy needs n more boxes. Double the list, double the memory.' },
            ],
            view(box) {
              const top = h('div'), mid = h('div'), bot = h('div');
              box.appendChild(h('div', { class: 'scene' }, h('div', { class: 'small muted' }, 'input (n boxes)'), top, mid, bot));
              const a = V.arrayView(top, { cellW: 40, noIdx: true });
              a.update({ arr });
              return {
                update(f) {
                  mid.innerHTML = ''; bot.innerHTML = '';
                  if (f.k >= 1) mid.appendChild(h('div', { class: 'row fade-in' }, h('div', { class: 'var' }, 'best'), h('div', { class: 'var' }, 'i'), h('span', { class: 'small', style: { color: 'var(--c-done)', fontWeight: '700' } }, '← O(1) extra')));
                  if (f.k >= 2) { const b = h('div', { class: 'fade-in' }); bot.append(h('div', { class: 'small muted center' }, 'copy (n more boxes) ← O(n) extra'), b); V.arrayView(b, { cellW: 40, noIdx: true }).update({ arr, marks: Object.fromEntries(arr.map((_, i) => [i, 'cmp'])) }); }
                },
              };
            },
          });
        },
      },
      {
        title: 'Big-O cheat sheet',
        tag: 'Idea', learn: 4,
        text: `<p>From fastest to slowest. You will see every one of these in the coming chapters.</p>
<p>A rough guide for interviews: with n around 100,000, aim for <b>O(n)</b> or <b>O(n log n)</b>. O(n²) would be 10 billion steps: too slow.</p>`,
        visual(stage) {
          const rows = [
            ['O(1)', 'Constant', 'array index, hash table lookup', 'var(--c-done)'],
            ['O(log n)', 'Logarithmic', 'binary search, balanced tree', 'var(--accent)'],
            ['O(n)', 'Linear', 'one loop over the data', 'var(--c-cmp)'],
            ['O(n log n)', 'n log n', 'merge sort, quick sort (average)', 'var(--c-active)'],
            ['O(n²)', 'Quadratic', 'loop inside a loop, bubble sort', 'var(--c-no)'],
            ['O(2ⁿ)', 'Exponential', 'naive recursive Fibonacci', 'var(--c-swap)'],
          ];
          const t = h('table', { class: 'big-o-table' }, h('tr', null, h('th', null, 'Big-O'), h('th', null, 'Name'), h('th', null, 'Example')));
          rows.forEach((r, i) => { const tr = h('tr', { class: 'fade-in', style: { animationDelay: i * 0.15 + 's' } }, h('td', { style: { color: r[3] } }, r[0]), h('td', null, r[1]), h('td', null, r[2])); t.appendChild(tr); });
          stage.appendChild(t);
          V.player(stage, { bare: true, loop: true, speed: 1200, build: () => [16, 32, 64, 128].map((n) => ({ n })), view: (b) => growthView(b) });
        },
      },
      {
        title: 'Check yourself',
        tag: 'Quiz', learn: 4,
        text: '<p>Quick check before moving on. Tap an answer to see the explanation.</p>',
        quiz: [
          { q: 'What is a data structure?', options: ['A programming language', 'A way of organising data so it is easy to use', 'A type of computer', 'A sorting algorithm'], answer: 1, why: 'A data structure is just an arrangement of data (row of boxes, pile, tree…) chosen to make certain operations fast.' },
          { q: 'A loop runs once for every item in a list of n items. Its time is…', options: ['O(1)', 'O(log n)', 'O(n)', 'O(n²)'], answer: 2, why: 'One step per item means the work grows in step with n: O(n).' },
          { q: 'Two nested loops, each running n times. Time?', options: ['O(n)', 'O(2n)', 'O(n²)', 'O(log n)'], answer: 2, why: 'The inner loop runs n times for each of the n outer runs: n × n = n².' },
          { q: 'Simplify 4n + 100 in Big-O.', options: ['O(4n)', 'O(n)', 'O(100)', 'O(n + 100)'], answer: 1, why: 'Keep the fastest-growing part (4n) and drop the constant 4: O(n).' },
          { q: 'Which grows the slowest as n gets huge?', options: ['O(n)', 'O(n log n)', 'O(log n)', 'O(n²)'], answer: 2, why: 'O(log n) barely grows: a million items is only about 20 steps.' },
        ],
      },
    ],
  });
})();
