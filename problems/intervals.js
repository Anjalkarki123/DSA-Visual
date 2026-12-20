/* Practice — Intervals
   Each DSA.problem() is one small lesson: problem → slow way → key idea → watch it run → check yourself.
   Problem statements, explanations and code are written in our own words. */
(function () {
  const h = V.h, s = V.s;

  /* ---------- small shared helpers (local to this file) ---------- */
  const lineOf = (code) => {
    const ls = code.replace(/^\n/, '').split('\n');
    return (t) => { const i = ls.findIndex((l) => l.includes(t)); if (i < 0) throw new Error('line not found: ' + t); return i + 1; };
  };
  const rint = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1));
  const fmt = (iv) => `[${iv[0]},${iv[1]}]`;
  const fmtList = (list) => (list.length ? list.map(fmt).join(' ') : '(none)');
  const bounds = (list, extra = []) => {
    const all = list.flat().concat(extra);
    return { lo: Math.min(...all) - 1, hi: Math.max(...all) + 1 };
  };

  // "1-3, 2-6, 8-10" or "[1,3] [2,6]" -> [[1,3],[2,6],[8,10]]
  function parseIntervals(str, { max = 7, min = 1, allowPoint = false, name = 'intervals' } = {}) {
    const ns = (String(str).match(/\d+/g) || []).map(Number);
    if (ns.length < 2 * min) throw new Error(`Please type at least ${min} interval${min > 1 ? 's' : ''}, like: 1-3, 2-6, 8-10`);
    if (ns.length % 2) throw new Error('Each interval needs a start and an end, like 2-5.');
    if (ns.length / 2 > max) throw new Error(`Please use at most ${max} ${name} so everything fits on screen.`);
    const out = [];
    for (let i = 0; i < ns.length; i += 2) {
      const a = ns[i], b = ns[i + 1];
      if (a > 30 || b > 30) throw new Error('Please keep the numbers between 0 and 30.');
      if (allowPoint ? a > b : a >= b) throw new Error(`In ${a}-${b} the start must be ${allowPoint ? 'at most' : 'smaller than'} the end.`);
      out.push([a, b]);
    }
    return out;
  }
  function randIntervals(n, { span = 6, top = 20, allowPoint = false } = {}) {
    return Array.from({ length: n }, () => { const a = rint(0, top - 2); const b = Math.min(top, a + rint(allowPoint ? 0 : 1, span)); return [a, b]; });
  }
  const ivText = (list) => list.map(([a, b]) => a + '-' + b).join(', ');

  /* ---------- interval view: bars on a number line ----------
     frame: bars [{a, b, lane, cls, text}], lanes [label per row], pts [{x, cls, text}] (vertical markers),
            lo, hi (number line range)
  */
  function ivView(box) {
    const wrap = h('div', { style: { width: '100%', overflowX: 'auto', textAlign: 'center' } });
    box.appendChild(wrap);
    const colors = (cls) => (cls && cls !== 'dim'
      ? { fill: `var(--c-${cls}-soft)`, stroke: `var(--c-${cls})` }
      : { fill: 'var(--accent-soft)', stroke: 'var(--accent)' });
    return {
      update(f) {
        const bars = f.bars || [], pts = f.pts || [];
        const vals = bars.flatMap((b) => [b.a, b.b]).concat(pts.map((p) => p.x));
        const lo = f.lo != null ? f.lo : Math.min(0, ...vals), hi = f.hi != null ? f.hi : Math.max(lo + 1, ...vals);
        const span = Math.max(1, hi - lo);
        const unit = Math.max(16, Math.min(44, 560 / span));
        const lanesN = Math.max(f.lanes ? f.lanes.length : 0, 1, ...bars.map((b) => (b.lane || 0) + 1));
        const left = f.lanes && f.lanes.some((x) => x) ? 74 : 18;
        const laneH = 32, top = pts.length ? 24 : 8;
        const axisY = top + lanesN * laneH + 8;
        const W = left + span * unit + 22, H = axisY + 28;
        const X = (v) => left + (v - lo) * unit;
        const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, style: { maxWidth: '100%', height: 'auto', fontFamily: 'var(--mono)' } });
        // lane guides + labels
        for (let k = 0; k < lanesN; k++) {
          const y = top + k * laneH + laneH / 2;
          svg.appendChild(s('line', { x1: X(lo), x2: X(hi), y1: y, y2: y, style: { stroke: 'var(--line)', strokeDasharray: '2 4' } }));
          const lab = f.lanes && f.lanes[k];
          if (lab) svg.appendChild(s('text', { x: left - 8, y: y + 4, 'text-anchor': 'end', 'font-size': 12, style: { fill: 'var(--muted)', fontFamily: 'var(--font)' }, text: lab }));
        }
        // axis
        svg.appendChild(s('line', { x1: X(lo), x2: X(hi), y1: axisY, y2: axisY, style: { stroke: 'var(--muted)', strokeWidth: 1.5 } }));
        const step = span <= 24 ? 1 : span <= 48 ? 2 : 5;
        for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) {
          svg.appendChild(s('line', { x1: X(v), x2: X(v), y1: axisY - 4, y2: axisY + 4, style: { stroke: 'var(--muted)' } }));
          svg.appendChild(s('text', { x: X(v), y: axisY + 18, 'text-anchor': 'middle', 'font-size': 11, style: { fill: 'var(--muted)' }, text: String(v) }));
        }
        // vertical markers (query points, sweep line)
        pts.forEach((p) => {
          const c = p.cls ? `var(--c-${p.cls})` : 'var(--muted)';
          svg.appendChild(s('line', { x1: X(p.x), x2: X(p.x), y1: top - 6, y2: axisY, style: { stroke: c, strokeWidth: p.cls === 'active' ? 2.5 : 1.5, strokeDasharray: p.cls === 'active' ? '' : '4 3', opacity: p.cls === 'dim' ? 0.35 : 1 } }));
          svg.appendChild(s('circle', { cx: X(p.x), cy: axisY, r: 4.5, style: { fill: c } }));
          if (p.text) svg.appendChild(s('text', { x: X(p.x), y: top - 10, 'text-anchor': 'middle', 'font-size': 11, 'font-weight': 700, style: { fill: c, opacity: p.cls === 'dim' ? 0.5 : 1 }, text: p.text }));
        });
        // bars
        bars.forEach((b) => {
          const y = top + (b.lane || 0) * laneH + 5;
          const w = Math.max(6, (b.b - b.a) * unit);
          const x = b.a === b.b ? X(b.a) - 3 : X(b.a);
          const col = colors(b.cls);
          const g = s('g', { style: { opacity: b.cls === 'dim' ? 0.3 : 1, transition: 'opacity .3s' } });
          g.appendChild(s('rect', { x, y, width: w, height: laneH - 10, rx: 6, style: { fill: col.fill, stroke: col.stroke, strokeWidth: 2 } }));
          const label = b.text != null ? b.text : fmt([b.a, b.b]);
          if (label && w >= 30) g.appendChild(s('text', { x: x + w / 2, y: y + (laneH - 10) / 2 + 4, 'text-anchor': 'middle', 'font-size': 11, 'font-weight': 700, style: { fill: 'var(--ink)' }, text: label }));
          svg.appendChild(g);
        });
        wrap.innerHTML = '';
        if (f.title) wrap.appendChild(h('div', { class: 'center small muted' }, f.title));
        wrap.appendChild(svg);
      },
    };
  }
  const view = (b) => ivView(b);

  /* ===================== 1. Insert Interval ===================== */
  const INS_CODE = `
vector<vector<int>> insert(vector<vector<int>>& list, vector<int> add) {
    vector<vector<int>> out;
    int i = 0, n = list.size();
    // 1) intervals that end before "add" starts: copy them
    while (i < n && list[i][1] < add[0]) out.push_back(list[i++]);
    // 2) intervals that overlap "add": swallow them into it
    while (i < n && list[i][0] <= add[1]) {
        add[0] = min(add[0], list[i][0]);
        add[1] = max(add[1], list[i][1]);
        i++;
    }
    out.push_back(add);
    // 3) intervals after "add": copy them
    while (i < n) out.push_back(list[i++]);
    return out;
}`;
  function insFrames(list, add0) {
    const L = lineOf(INS_CODE), F = [];
    const n = list.length, add = add0.slice(), out = [];
    const { lo, hi } = bounds(list.concat([add0]));
    const cls = Array(n).fill('');
    const snap = (o, curAdd = add, addCls = 'purple') => {
      const bars = list.map((iv, k) => ({ a: iv[0], b: iv[1], lane: 0, cls: cls[k] }));
      if (curAdd) bars.push({ a: curAdd[0], b: curAdd[1], lane: 1, cls: addCls });
      out.forEach((iv) => bars.push({ a: iv[0], b: iv[1], lane: 2, cls: 'done' }));
      F.push(Object.assign({ bars, lanes: ['list', 'new', 'result'], lo, hi }, o));
    };
    snap({ line: 1, vars: { add: fmt(add) }, msg: `The list is sorted and has no overlaps. We want to slot in <b>${fmt(add)}</b> and keep it that way.` });
    let i = 0;
    while (i < n && list[i][1] < add[0]) {
      cls[i] = 'active';
      snap({ line: L('while (i < n && list[i][1] < add[0])'), vars: { i, add: fmt(add) }, msg: `${fmt(list[i])} ends at ${list[i][1]}, before ${add[0]} where the new one starts. It's untouched → <b>copy it</b>.`, wait: 0.9 });
      out.push(list[i]); cls[i] = 'dim'; i++;
    }
    if (i < n) {
      cls[i] = 'cmp';
      snap({ line: L('while (i < n && list[i][1] < add[0])'), vars: { i, add: fmt(add) }, msg: `${fmt(list[i])} ends at ${list[i][1]} ≥ ${add[0]}, so it doesn't end before the new one. Part 1 is over.`, wait: 0.8 });
      cls[i] = '';
    }
    while (i < n && list[i][0] <= add[1]) {
      cls[i] = 'swap';
      const was = fmt(add), oldEnd = add[1];
      add[0] = Math.min(add[0], list[i][0]); add[1] = Math.max(add[1], list[i][1]);
      snap({ line: [L('add[0] = min'), L('add[1] = max')], vars: { i, add: fmt(add) }, msg: `${fmt(list[i])} starts at ${list[i][0]} ≤ ${oldEnd} (where the new one ends): it <b>overlaps</b>. Swallow it: ${was} grows to <b>${fmt(add)}</b>.`, wait: 1.1 });
      cls[i] = 'dim'; i++;
    }
    out.push(add.slice());
    snap({ line: L('out.push_back(add)'), vars: { i, add: fmt(add) }, msg: `Nothing else overlaps. Put the (grown) interval <b>${fmt(add)}</b> into the result.` }, null);
    while (i < n) {
      cls[i] = 'active';
      snap({ line: L('while (i < n) out.push_back'), vars: { i }, msg: `${fmt(list[i])} starts after the new interval ends → <b>copy it</b>.` }, null);
      out.push(list[i]); cls[i] = 'dim'; i++;
    }
    snap({ line: L('return out'), vars: { result: fmtList(out) }, msg: `Done in one pass: <b>${fmtList(out)}</b>.`, ans: out.map(fmt).join(' ') }, null);
    return F;
  }

  DSA.problem({
    slug: 'insert-interval', cat: 'intervals', n: 1,
    title: 'Insert Interval', diff: 'Medium', pattern: 'One pass: before / overlap / after', chapter: 'sorting',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>You have a list of intervals that is <b>sorted</b> by start and has <b>no overlaps</b>. Add one new interval, merging anything it overlaps, so the list stays sorted and overlap-free.</p>
<p>Example: <code>[1,2] [4,6] [9,10]</code> + <code>[5,8]</code> → <b>[1,2] [4,8] [9,10]</b> (4–6 and 5–8 overlap, so they join).</p>`,
        visual(stage) {
          const lo = 0, hi = 11, lanes = ['list', 'new'];
          DSA.scene(stage, {
            build: () => [
              { bars: [{ a: 1, b: 2 }, { a: 4, b: 6 }, { a: 9, b: 10 }, { a: 5, b: 8, lane: 1, cls: 'purple' }], lanes, lo, hi, msg: 'A tidy list, and a new interval [5,8].' },
              { bars: [{ a: 1, b: 2 }, { a: 4, b: 6, cls: 'swap' }, { a: 9, b: 10 }, { a: 5, b: 8, lane: 1, cls: 'swap' }], lanes, lo, hi, msg: '[4,6] and [5,8] overlap…' },
              { bars: [{ a: 1, b: 2, cls: 'done' }, { a: 4, b: 8, cls: 'done' }, { a: 9, b: 10, cls: 'done' }], lanes, lo, hi, msg: '…so they become one block [4,8]. Result: <b>[1,2] [4,8] [9,10]</b>.' },
            ],
            view,
          });
        },
      },
      {
        title: 'The slow way: add it, sort, merge everything', tag: 'Idea',
        text: `<p>You could push the new interval onto the end, <b>sort</b> the whole list again, and run a full merge.</p>
<p>That works, but sorting costs <b>O(n log n)</b> — wasted, because the list was already sorted.</p>`,
        visual(stage) {
          const lo = 0, hi = 11, lanes = ['', '', '', ''];
          DSA.scene(stage, {
            build: () => [
              { bars: [{ a: 1, b: 2, lane: 0 }, { a: 4, b: 6, lane: 1 }, { a: 9, b: 10, lane: 2 }, { a: 5, b: 8, lane: 3, cls: 'purple' }], lanes, lo, hi, msg: 'Step 1: stick the new one at the end.' },
              { bars: [{ a: 1, b: 2, lane: 0, cls: 'cmp' }, { a: 4, b: 6, lane: 1, cls: 'cmp' }, { a: 5, b: 8, lane: 2, cls: 'cmp' }, { a: 9, b: 10, lane: 3, cls: 'cmp' }], lanes, lo, hi, msg: 'Step 2: sort all of them again — <b>O(n log n)</b>.' },
              { bars: [{ a: 1, b: 2, lane: 0, cls: 'done' }, { a: 4, b: 8, lane: 1, cls: 'done' }, { a: 9, b: 10, lane: 3, cls: 'done' }], lanes, lo, hi, msg: 'Step 3: merge. Correct, but the sort was unnecessary work.' },
            ],
            view,
          });
        },
      },
      {
        title: 'The key idea: three zones', tag: 'Analogy',
        text: `<p>Think of fitting a new meeting into a day planner that's already in time order. Walking from morning to night, the old meetings fall into <b>three zones</b>:</p>
<ol><li><b>Before</b>: they end before the new one starts → copy.</li>
<li><b>Overlapping</b>: they start before the new one ends → swallow them, the new one grows.</li>
<li><b>After</b>: everything left → copy.</li></ol>
<p>One walk over the list: <b>O(n)</b>.</p>`,
        visual(stage) {
          const lo = 0, hi = 16, lanes = ['list', 'new'];
          const base = [[1, 2], [3, 4], [6, 7], [8, 10], [12, 13], [14, 15]];
          const mk = (c) => base.map(([a, b], k) => ({ a, b, cls: c[k] }));
          DSA.scene(stage, {
            speed: 1700,
            build: () => [
              { bars: mk([]).concat([{ a: 5, b: 9, lane: 1, cls: 'purple' }]), lanes, lo, hi, msg: 'New interval [5,9].' },
              { bars: mk(['done', 'done']).concat([{ a: 5, b: 9, lane: 1, cls: 'purple' }]), lanes, lo, hi, msg: 'Zone 1: [1,2] and [3,4] end before 5 → <b>copy</b>.' },
              { bars: mk(['done', 'done', 'swap', 'swap']).concat([{ a: 5, b: 10, lane: 1, cls: 'swap' }]), lanes, lo, hi, msg: 'Zone 2: [6,7] and [8,10] start before 9 → <b>swallow</b>. New becomes [5,10].' },
              { bars: mk(['done', 'done', 'dim', 'dim', 'cmp', 'cmp']).concat([{ a: 5, b: 10, lane: 1, cls: 'done' }]), lanes, lo, hi, msg: 'Zone 3: the rest start after 10 → <b>copy</b>.' },
            ],
            view,
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>One index <code>i</code> walks the list through the three zones:</p>
<ol><li>While <code>list[i]</code> ends before <code>add</code> starts → copy.</li>
<li>While <code>list[i]</code> starts before <code>add</code> ends → grow <code>add</code>.</li>
<li>Push <code>add</code>, then copy the rest.</li></ol>`,
        visual(stage) {
          V.player(stage, {
            code: INS_CODE, codeTitle: 'insert_interval.cpp',
            inputs: [{ name: 'list', label: 'list', value: '1-2, 4-6, 9-10, 12-14' }, { name: 'add', label: 'new', value: '5-9', small: true }],
            hint: 'Sorted, non-overlapping intervals like 1-2, 4-6 (numbers 0–30).',
            speed: 1200,
            parse(v) {
              const list = parseIntervals(v.list, { min: 1, max: 6 });
              for (let k = 1; k < list.length; k++) if (list[k][0] <= list[k - 1][1]) throw new Error(`The list must be sorted with no overlaps: ${fmt(list[k - 1])} and ${fmt(list[k])} clash.`);
              const add = parseIntervals(v.add, { min: 1, max: 1, name: 'new interval' });
              return { list, add: add[0] };
            },
            build: (d) => insFrames(d.list, d.add),
            view,
            legend: [['active', 'copying'], ['swap', 'swallowed'], ['purple', 'new interval'], ['done', 'result']],
            random() {
              const list = []; let x = rint(0, 2);
              const k = rint(3, 5);
              while (list.length < k && x < 27) { const len = rint(1, 3); list.push([x, x + len]); x += len + rint(1, 3); }
              const a = rint(0, 20); return { list: ivText(list), add: a + '-' + (a + rint(1, 7)) };
            },
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'Time and space of the one-pass solution?', options: ['O(n log n) time', 'O(n) time, O(n) space for the output', 'O(n²) time', 'O(log n) time'], answer: 1, why: 'Each interval is looked at once. The output list can hold up to n + 1 intervals.' },
          { q: 'List [2,3] [6,8], new [4,5]. What is the result?', options: ['[2,8]', '[2,3] [4,5] [6,8]', '[2,5] [6,8]', '[2,3] [4,8]'], answer: 1, why: '[4,5] touches neither neighbour: 3 < 4 and 5 < 6. It just slots in between.' },
          { q: 'In zone 2, what is the test for "overlaps the new interval"?', options: ['list[i][1] < add[0]', 'list[i][0] <= add[1]', 'list[i][0] == add[0]', 'list[i][1] > add[1]'], answer: 1, why: 'Zone 1 already removed everything ending too early, so an interval overlaps if it starts no later than add ends.' },
        ],
      },
    ],
  });

  /* ===================== 2. Merge Intervals ===================== */
  const MRG_CODE = `
vector<vector<int>> merge(vector<vector<int>>& v) {
    sort(v.begin(), v.end());                      // by start time
    vector<vector<int>> out;
    for (auto& cur : v) {
        if (!out.empty() && cur[0] <= out.back()[1]) {
            out.back()[1] = max(out.back()[1], cur[1]);   // overlap: stretch
        } else {
            out.push_back(cur);                            // gap: new block
        }
    }
    return out;
}`;
  function mrgFrames(input) {
    const L = lineOf(MRG_CODE), F = [];
    const v = input.map((x) => x.slice()).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const n = v.length, out = [];
    const { lo, hi } = bounds(input);
    const lanes = Array(n).fill('').concat(['merged']);
    F.push({ bars: input.map(([a, b], k) => ({ a, b, lane: k })), lanes, lo, hi, line: 1, vars: { n }, msg: 'The intervals come in any order. Overlapping ones must be joined into blocks.' });
    const cls = Array(n).fill('');
    const snap = (o, outCls = {}) => F.push(Object.assign({ bars: v.map(([a, b], k) => ({ a, b, lane: k, cls: cls[k] })).concat(out.map(([a, b], k) => ({ a, b, lane: n, cls: outCls[k] || 'done' }))), lanes, lo, hi }, o));
    snap({ line: L('sort('), vars: { n }, msg: '<b>Sort by start.</b> Now any interval can only overlap the block we built just before it.' });
    v.forEach((cur, k) => {
      cls[k] = 'active';
      const last = out[out.length - 1];
      if (last && cur[0] <= last[1]) {
        const was = fmt(last);
        last[1] = Math.max(last[1], cur[1]);
        snap({ line: [L('out.back()[1] = max'), L('if (!out.empty()')], vars: { cur: fmt(cur), last: fmt(last) }, msg: `${fmt(cur)} starts at ${cur[0]} ≤ ${was}'s end. <b>Overlap</b>: stretch the block to <b>${fmt(last)}</b>.`, wait: 1.1 }, { [out.length - 1]: 'swap' });
      } else {
        out.push(cur.slice());
        snap({ line: [L('out.push_back(cur)'), L('if (!out.empty()')], vars: { cur: fmt(cur), last: last ? fmt(last) : 'none' }, msg: last ? `${fmt(cur)} starts at ${cur[0]}, after the block ends at ${last[1]}. A gap → <b>start a new block</b>.` : `${fmt(cur)} is the first one: it <b>starts the first block</b>.`, wait: 1 }, { [out.length - 1]: 'purple' });
      }
      cls[k] = 'dim';
    });
    snap({ line: L('return out'), vars: { result: fmtList(out) }, msg: `Merged: <b>${fmtList(out)}</b>.`, ans: out.map(fmt).join(' ') });
    return F;
  }

  DSA.problem({
    slug: 'merge-intervals', cat: 'intervals', n: 2,
    title: 'Merge Intervals', diff: 'Medium', pattern: 'Sort by start, then sweep', chapter: 'sorting',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>You get a jumble of intervals. Join every group that overlaps (touching ends count as overlapping) and return the blocks that are left.</p>
<p>Example: <code>[6,8] [1,3] [2,4] [9,10]</code> → <b>[1,4] [6,8] [9,10]</b>.</p>`,
        visual(stage) {
          const lo = 0, hi = 11;
          DSA.scene(stage, {
            build: () => [
              { bars: [{ a: 6, b: 8, lane: 0 }, { a: 1, b: 3, lane: 1 }, { a: 2, b: 4, lane: 2 }, { a: 9, b: 10, lane: 3 }], lo, hi, msg: 'Four intervals in no particular order.' },
              { bars: [{ a: 6, b: 8, lane: 0 }, { a: 1, b: 3, lane: 1, cls: 'swap' }, { a: 2, b: 4, lane: 2, cls: 'swap' }, { a: 9, b: 10, lane: 3 }], lo, hi, msg: '[1,3] and [2,4] overlap.' },
              { bars: [{ a: 1, b: 4, lane: 0, cls: 'done' }, { a: 6, b: 8, lane: 0, cls: 'done' }, { a: 9, b: 10, lane: 0, cls: 'done' }], lo, hi, msg: 'Result: <b>[1,4] [6,8] [9,10]</b>.' },
            ],
            view,
          });
        },
      },
      {
        title: 'The slow way: compare every pair', tag: 'Idea',
        text: `<p>Check every pair; if two overlap, join them and start checking again. That's at least <b>O(n²)</b> comparisons, and the restarts make it worse.</p>`,
        visual(stage) {
          const iv = [[6, 8], [1, 3], [2, 4], [9, 10]], lo = 0, hi = 11;
          DSA.scene(stage, {
            speed: 800,
            build() {
              const F = []; let c = 0;
              for (let i = 0; i < iv.length; i++) for (let j = i + 1; j < iv.length; j++) {
                c++;
                const ov = iv[i][0] <= iv[j][1] && iv[j][0] <= iv[i][1];
                F.push({ bars: iv.map(([a, b], k) => ({ a, b, lane: k, cls: k === i || k === j ? (ov ? 'swap' : 'cmp') : 'dim' })), lo, hi, vars: { comparisons: c }, msg: `${fmt(iv[i])} vs ${fmt(iv[j])}: ${ov ? '<b>overlap</b>' : 'no overlap'}.` });
              }
              F.push({ bars: iv.map(([a, b], k) => ({ a, b, lane: k })), lo, hi, vars: { comparisons: c }, msg: 'n·(n−1)/2 comparisons just for one round. Too many.', wait: 2 });
              return F;
            },
            view,
          });
        },
      },
      {
        title: 'The key idea: sort first, then one sweep', tag: 'Analogy',
        text: `<p>Lay the intervals on a timeline <b>from left to right</b> (sort by start). Now walk along it holding the current block:</p>
<ul><li>Next interval starts <b>inside</b> the block → stretch the block's end.</li>
<li>It starts <b>after</b> the block ends → the block is finished; start a new one.</li></ul>
<p>Sorting is <b>O(n log n)</b>, the sweep is O(n).</p>`,
        visual(stage) {
          const lo = 0, hi = 11, lanes = ['', '', '', 'merged'];
          const sorted = [[1, 3], [2, 4], [6, 8], [9, 10]];
          const B = (c, out) => sorted.map(([a, b], k) => ({ a, b, lane: k, cls: c[k] })).concat(out.map(([a, b, cl]) => ({ a, b, lane: 4, cls: cl || 'done' })));
          DSA.scene(stage, {
            speed: 1500,
            build: () => [
              { bars: B([], []), lanes: lanes.concat(['']), lo, hi, msg: 'Sorted by start.' },
              { bars: B(['active'], [[1, 3, 'purple']]), lanes: ['', '', '', '', 'merged'], lo, hi, msg: '[1,3] starts a block.' },
              { bars: B(['dim', 'active'], [[1, 4, 'swap']]), lanes: ['', '', '', '', 'merged'], lo, hi, msg: '[2,4] starts inside it → stretch to [1,4].' },
              { bars: B(['dim', 'dim', 'active'], [[1, 4], [6, 8, 'purple']]), lanes: ['', '', '', '', 'merged'], lo, hi, msg: '[6,8] starts after 4 → new block.' },
              { bars: B(['dim', 'dim', 'dim', 'active'], [[1, 4], [6, 8], [9, 10, 'purple']]), lanes: ['', '', '', '', 'merged'], lo, hi, msg: '[9,10] starts after 8 → new block. Done.' },
            ],
            view,
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>Sort by start. For each interval <code>cur</code>:</p>
<ol><li>If it starts at or before the last block's end → <b>stretch</b> that end to <code>max(end, cur end)</code>.</li>
<li>Otherwise → <b>push</b> it as a new block.</li></ol>`,
        visual(stage) {
          V.player(stage, {
            code: MRG_CODE, codeTitle: 'merge_intervals.cpp',
            inputs: [{ name: 'iv', label: 'intervals', value: '8-10, 1-3, 2-6, 15-18, 17-20, 11-12' }],
            hint: '1–7 intervals like 1-3, numbers 0–30.',
            speed: 1200,
            parse: (v) => ({ iv: parseIntervals(v.iv) }),
            build: (d) => mrgFrames(d.iv),
            view,
            legend: [['active', 'current interval'], ['purple', 'new block'], ['swap', 'block stretched'], ['done', 'merged blocks']],
            random: () => ({ iv: ivText(randIntervals(rint(4, 7))) }),
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'Time and space?', options: ['O(n) time', 'O(n log n) time (the sort), O(n) space for the output', 'O(n²) time', 'O(log n) time'], answer: 1, why: 'Sorting dominates. The sweep is linear.' },
          { q: 'Why do we use max(end, cur end) instead of just cur end?', options: ['It is faster', 'cur might sit completely inside the block, e.g. [1,10] then [2,3]', 'To handle negative numbers', 'It is not needed'], answer: 1, why: 'If cur ends earlier than the block, the block must keep its own (larger) end.' },
          { q: 'Do [1,4] and [4,6] merge here?', options: ['Yes, touching ends count (4 ≤ 4)', 'No, they only touch', 'Only if sorted by end', 'Only in Python'], answer: 0, why: 'The test is cur[0] <= last end, and 4 <= 4 is true, so they become [1,6].' },
        ],
      },
    ],
  });

  /* ===================== 3. Non-overlapping Intervals ===================== */
  const NOV_CODE = `
int eraseOverlapIntervals(vector<vector<int>>& v) {
    // sort by END: finishing early leaves the most room for the rest
    sort(v.begin(), v.end(), [](auto& x, auto& y) { return x[1] < y[1]; });
    int removed = 0, lastEnd = INT_MIN;
    for (auto& cur : v) {
        if (cur[0] >= lastEnd) {
            lastEnd = cur[1];          // fits after the last kept one: keep it
        } else {
            removed++;                 // overlaps the last kept one: drop it
        }
    }
    return removed;
}`;
  function novFrames(input) {
    const L = lineOf(NOV_CODE), F = [];
    const v = input.map((x) => x.slice()).sort((a, b) => a[1] - b[1]);
    const n = v.length;
    const { lo, hi } = bounds(input);
    const lanes = Array(n).fill('');
    F.push({ bars: input.map(([a, b], k) => ({ a, b, lane: k })), lanes, lo, hi, line: 1, vars: { n }, msg: 'Remove as few intervals as possible so the rest never overlap (touching is fine).' });
    const cls = Array(n).fill('');
    let removed = 0, lastEnd = null;
    const snap = (o) => F.push(Object.assign({ bars: v.map(([a, b], k) => ({ a, b, lane: k, cls: cls[k] })), pts: lastEnd === null ? [] : [{ x: lastEnd, cls: 'done', text: 'lastEnd' }], lanes, lo, hi }, o));
    snap({ line: L('sort('), vars: { removed: 0, lastEnd: '−∞' }, msg: '<b>Sort by end time.</b> The one that finishes first is the safest to keep.' });
    v.forEach((cur, k) => {
      cls[k] = 'active';
      snap({ line: L('if (cur[0] >= lastEnd)'), vars: { cur: fmt(cur), removed, lastEnd: lastEnd === null ? '−∞' : lastEnd }, msg: lastEnd === null ? `${fmt(cur)}: nothing kept yet.` : `${fmt(cur)} starts at ${cur[0]}. The last kept one ends at ${lastEnd}.`, wait: 0.8 });
      if (lastEnd === null || cur[0] >= lastEnd) {
        lastEnd = cur[1]; cls[k] = 'done';
        snap({ line: L('lastEnd = cur[1]'), vars: { cur: fmt(cur), removed, lastEnd }, msg: `It fits → <b>keep</b> it. lastEnd = <b>${lastEnd}</b>.` });
      } else {
        removed++; cls[k] = 'no';
        snap({ line: L('removed++'), vars: { cur: fmt(cur), removed, lastEnd }, msg: `${cur[0]} < ${lastEnd}: it <b>overlaps</b>. Drop it (it ends later than the one we kept, so it's the worse choice). removed = <b>${removed}</b>.` });
      }
    });
    snap({ line: L('return removed'), vars: { removed }, msg: `Green ones never overlap. We removed <b>${removed}</b> interval${removed === 1 ? '' : 's'}.`, ans: removed });
    return F;
  }

  DSA.problem({
    slug: 'non-overlapping-intervals', cat: 'intervals', n: 3,
    title: 'Non-overlapping Intervals', diff: 'Medium', pattern: 'Greedy: keep the earliest end', chapter: 'sorting',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>Given some intervals, what is the <b>fewest</b> you must remove so that none of the rest overlap? Intervals that only <b>touch</b> (like [1,3] and [3,5]) are fine.</p>
<p>Example: <code>[1,3] [2,4] [3,5]</code> → remove <b>1</b> ([2,4]); [1,3] and [3,5] just touch.</p>`,
        visual(stage) {
          const lo = 0, hi = 6;
          DSA.scene(stage, {
            build: () => [
              { bars: [{ a: 1, b: 3, lane: 0 }, { a: 2, b: 4, lane: 1 }, { a: 3, b: 5, lane: 2 }], lo, hi, msg: 'Three intervals.' },
              { bars: [{ a: 1, b: 3, lane: 0, cls: 'swap' }, { a: 2, b: 4, lane: 1, cls: 'swap' }, { a: 3, b: 5, lane: 2, cls: 'swap' }], lo, hi, msg: '[2,4] overlaps both others.' },
              { bars: [{ a: 1, b: 3, lane: 0, cls: 'done' }, { a: 2, b: 4, lane: 1, cls: 'no' }, { a: 3, b: 5, lane: 2, cls: 'done' }], lo, hi, msg: 'Remove it, and [1,3], [3,5] only touch. Answer <b>1</b>.' },
            ],
            view,
          });
        },
      },
      {
        title: 'The slow way: try every set to keep', tag: 'Idea',
        text: `<p>Try every subset of intervals, check it has no overlaps, and keep the biggest. With n intervals there are <b>2ⁿ</b> subsets — far too many.</p>`,
        visual(stage) {
          const iv = [[1, 3], [2, 4], [3, 5]], lo = 0, hi = 6;
          DSA.scene(stage, {
            speed: 750,
            build() {
              const F = []; let best = 0;
              for (let m = 1; m < 8; m++) {
                const pick = iv.map((_, k) => (m >> k) & 1);
                const kept = iv.filter((_, k) => pick[k]).sort((a, b) => a[0] - b[0]);
                const ok = kept.every((x, k) => !k || x[0] >= kept[k - 1][1]);
                if (ok) best = Math.max(best, kept.length);
                F.push({ bars: iv.map(([a, b], k) => ({ a, b, lane: k, cls: pick[k] ? (ok ? 'done' : 'no') : 'dim' })), lo, hi, vars: { subset: m, valid: ok, 'best kept': best }, msg: `Keep ${kept.map(fmt).join(' ')}: ${ok ? 'no overlaps' : 'overlap!'}` });
              }
              F.push({ bars: iv.map(([a, b], k) => ({ a, b, lane: k })), lo, hi, vars: { 'best kept': best }, msg: `Best keeps ${best}, so remove ${iv.length - best}. But 2ⁿ subsets is hopeless for big n.`, wait: 2 });
              return F;
            },
            view,
          });
        },
      },
      {
        title: 'The key idea: keep whatever ends first', tag: 'Analogy',
        text: `<p>You want to attend as many events as possible. Smart move: always pick the event that <b>ends earliest</b> — it leaves the most time for everything else.</p>
<p>Sort by <b>end</b>. Walk through: if an interval starts at or after the last kept end, keep it; otherwise remove it. Keeping the most = removing the fewest. <b>O(n log n)</b>.</p>`,
        visual(stage) {
          const lo = 0, hi = 11;
          const iv = [[1, 9], [2, 4], [5, 7], [8, 10]];
          DSA.scene(stage, {
            speed: 1700,
            build: () => [
              { bars: iv.map(([a, b], k) => ({ a, b, lane: k })), lo, hi, msg: 'The long [1,9] starts first, but it blocks almost everything.' },
              { bars: iv.map(([a, b], k) => ({ a, b, lane: k, cls: k === 0 ? 'no' : 'dim' })), lo, hi, msg: 'Picking by earliest <b>start</b> would keep [1,9] and lose three others.' },
              { bars: iv.map(([a, b], k) => ({ a, b, lane: k, cls: k === 0 ? 'no' : 'done' })), lo, hi, msg: 'Picking by earliest <b>end</b>: [2,4], [5,7], [8,10] all fit. Remove only <b>1</b>.' },
            ],
            view,
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>Sort by end. Keep a marker <code>lastEnd</code> (the end of the last kept interval):</p>
<ol><li>Starts at or after <code>lastEnd</code> → <b>keep</b> it, move the marker.</li>
<li>Starts before → <b>remove</b> it (count it).</li></ol>`,
        visual(stage) {
          V.player(stage, {
            code: NOV_CODE, codeTitle: 'non_overlapping.cpp',
            inputs: [{ name: 'iv', label: 'intervals', value: '1-4, 2-3, 3-6, 5-7, 6-9, 8-10' }],
            hint: '1–7 intervals like 1-3, numbers 0–30.',
            speed: 1200,
            parse: (v) => ({ iv: parseIntervals(v.iv) }),
            build: (d) => novFrames(d.iv),
            view,
            legend: [['active', 'checking'], ['done', 'kept'], ['no', 'removed']],
            random: () => ({ iv: ivText(randIntervals(rint(4, 7), { span: 5, top: 16 })) }),
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'Time and space?', options: ['O(n log n) time, O(1) extra space (besides sorting)', 'O(n²) time', 'O(2ⁿ) time', 'O(n) time, O(n) space'], answer: 0, why: 'The sort is O(n log n); the greedy pass is O(n) with two variables.' },
          { q: 'Why sort by END and not by start?', options: ['Ends are smaller', 'The interval finishing first leaves the most room for the others', 'It makes no difference', 'Starts may repeat'], answer: 1, why: 'A long interval can start early but block many others; ending early never hurts.' },
          { q: 'lastEnd is 5. Next interval is [5,8]. What happens?', options: ['Removed: it overlaps', 'Kept: touching at 5 is allowed', 'Both are removed', 'lastEnd becomes 5'], answer: 1, why: 'The test is cur[0] >= lastEnd, and 5 >= 5, so it is kept and lastEnd becomes 8.' },
        ],
      },
    ],
  });

  /* ===================== 4. Meeting Rooms ===================== */
  const MR_CODE = `
bool canAttendMeetings(vector<vector<int>>& v) {
    sort(v.begin(), v.end());                    // by start time
    for (int i = 1; i < v.size(); i++) {
        if (v[i][0] < v[i - 1][1]) {
            return false;                        // starts before the previous ends
        }
    }
    return true;                                 // no clashes
}`;
  function mrFrames(input) {
    const L = lineOf(MR_CODE), F = [];
    const v = input.map((x) => x.slice()).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const n = v.length;
    const { lo, hi } = bounds(input);
    F.push({ bars: input.map(([a, b], k) => ({ a, b, lane: k })), lo, hi, line: 1, vars: { n }, msg: 'Can one person go to <b>every</b> meeting? Only if no two overlap.' });
    const bars = (c) => v.map(([a, b], k) => ({ a, b, lane: k, cls: c[k] || '' }));
    F.push({ bars: bars([]), lo, hi, line: L('sort('), vars: { n }, msg: '<b>Sort by start time.</b> Now a clash can only happen between neighbours.' });
    for (let i = 1; i < n; i++) {
      const c = {}; for (let k = 0; k < i - 1; k++) c[k] = 'done';
      const clash = v[i][0] < v[i - 1][1];
      F.push({ bars: bars(Object.assign(c, { [i - 1]: 'cmp', [i]: 'active' })), pts: [{ x: v[i - 1][1], cls: 'cmp', text: 'prev end' }], lo, hi, line: L('if (v[i][0] < v[i - 1][1])'), vars: { i, start: v[i][0], 'prev end': v[i - 1][1] }, msg: `${fmt(v[i])} starts at ${v[i][0]}; the previous meeting ends at ${v[i - 1][1]}. ${clash ? '' : 'No clash.'}`, wait: 0.9 });
      if (clash) {
        F.push({ bars: bars(Object.assign(c, { [i - 1]: 'no', [i]: 'no' })), lo, hi, line: L('return false'), vars: { i, answer: false }, msg: `${v[i][0]} < ${v[i - 1][1]}: these two <b>overlap</b>. You can't attend both → <b>false</b>.`, ans: false });
        return F;
      }
    }
    F.push({ bars: bars(Object.fromEntries(v.map((_, k) => [k, 'done']))), lo, hi, line: L('return true'), vars: { answer: true }, msg: 'Every meeting starts after the one before it ends → <b>true</b>.', ans: true });
    return F;
  }

  DSA.problem({
    slug: 'meeting-rooms', cat: 'intervals', n: 4,
    title: 'Meeting Rooms', diff: 'Easy', pattern: 'Sort by start, check neighbours', chapter: 'sorting',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>You get a list of meeting times [start, end). Can one person attend <b>all</b> of them? A meeting ending at 3 and another starting at 3 is fine.</p>
<p>Example: <code>[5,8] [1,4] [9,10]</code> → <b>true</b>. <code>[1,4] [3,6]</code> → <b>false</b>.</p>`,
        visual(stage) {
          const lo = 0, hi = 11;
          DSA.scene(stage, {
            build: () => [
              { bars: [{ a: 5, b: 8, lane: 0, cls: 'done' }, { a: 1, b: 4, lane: 1, cls: 'done' }, { a: 9, b: 10, lane: 2, cls: 'done' }], lo, hi, msg: 'No two overlap → <b>true</b>.' },
              { bars: [{ a: 1, b: 4, lane: 0, cls: 'no' }, { a: 3, b: 6, lane: 1, cls: 'no' }], lo, hi, msg: '[1,4] and [3,6] share time 3–4 → <b>false</b>.' },
            ],
            view,
          });
        },
      },
      {
        title: 'The slow way: compare every pair', tag: 'Idea',
        text: `<p>Check every pair of meetings for overlap: <b>O(n²)</b> comparisons.</p>`,
        visual(stage) {
          const iv = [[5, 8], [1, 4], [9, 10], [4, 5]], lo = 0, hi = 11;
          DSA.scene(stage, {
            speed: 800,
            build() {
              const F = []; let c = 0;
              for (let i = 0; i < iv.length; i++) for (let j = i + 1; j < iv.length; j++) {
                c++;
                F.push({ bars: iv.map(([a, b], k) => ({ a, b, lane: k, cls: k === i || k === j ? 'cmp' : 'dim' })), lo, hi, vars: { comparisons: c }, msg: `${fmt(iv[i])} vs ${fmt(iv[j])}: no overlap.` });
              }
              F.push({ bars: iv.map(([a, b], k) => ({ a, b, lane: k, cls: 'done' })), lo, hi, vars: { comparisons: c }, msg: `${c} comparisons for 4 meetings. It grows like n².`, wait: 2 });
              return F;
            },
            view,
          });
        },
      },
      {
        title: 'The key idea: sort, then only neighbours matter', tag: 'Analogy',
        text: `<p>Write the meetings in your calendar in time order. If any two clash, then some meeting starts before the one <b>right before it</b> has finished.</p>
<p>So: sort by start (<b>O(n log n)</b>), then compare each meeting only with its neighbour (O(n)).</p>`,
        visual(stage) {
          const lo = 0, hi = 11;
          const v = [[1, 4], [4, 5], [5, 8], [7, 10]];
          DSA.scene(stage, {
            speed: 1500,
            build: () => [
              { bars: v.map(([a, b], k) => ({ a, b, lane: k })), lo, hi, msg: 'Sorted by start.' },
              { bars: v.map(([a, b], k) => ({ a, b, lane: k, cls: k < 2 ? 'cmp' : '' })), lo, hi, msg: '[4,5] starts at 4 = end of [1,4]: fine.' },
              { bars: v.map(([a, b], k) => ({ a, b, lane: k, cls: k === 1 || k === 2 ? 'cmp' : k < 1 ? 'done' : '' })), lo, hi, msg: '[5,8] starts at 5 = end of [4,5]: fine.' },
              { bars: v.map(([a, b], k) => ({ a, b, lane: k, cls: k >= 2 ? 'no' : 'done' })), lo, hi, msg: '[7,10] starts at 7, before 8: <b>clash</b> found with one look.' },
            ],
            view,
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>Sort by start. For each meeting from the second one on: if it <b>starts before the previous one ends</b>, return false. If we get through them all, return true.</p>`,
        visual(stage) {
          V.player(stage, {
            code: MR_CODE, codeTitle: 'meeting_rooms.cpp',
            inputs: [{ name: 'iv', label: 'meetings', value: '9-11, 1-3, 4-6, 6-8, 12-14' }],
            hint: '1–7 meetings like 1-3, numbers 0–30.',
            speed: 1200,
            parse: (v) => ({ iv: parseIntervals(v.iv, { name: 'meetings' }) }),
            build: (d) => mrFrames(d.iv),
            view,
            legend: [['active', 'current meeting'], ['cmp', 'previous meeting'], ['done', 'checked'], ['no', 'clash']],
            random() {
              if (Math.random() < 0.5) { const out = []; let x = rint(0, 2); for (let k = 0; k < rint(3, 6); k++) { const l = rint(1, 3); out.push([x, x + l]); x += l + rint(0, 2); } out.sort(() => Math.random() - 0.5); return { iv: ivText(out) }; }
              return { iv: ivText(randIntervals(rint(3, 6), { span: 4 })) };
            },
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Two quick questions.</p>',
        quiz: [
          { q: 'Time and space?', options: ['O(n²) time', 'O(n log n) time (the sort), O(1) extra space', 'O(n) time, O(n) space', 'O(log n) time'], answer: 1, why: 'Sorting dominates; the check is one pass with no extra storage.' },
          { q: 'Why is it enough to compare each meeting only with the one before it (after sorting)?', options: ['Because meetings are short', 'Sorted by start, if any two meetings overlap then some pair of neighbours overlaps too', 'It is not enough', 'Because the sort keeps equal items in order'], answer: 1, why: 'If meeting j overlaps an earlier meeting i, every meeting between them starts inside i too, so the clash shows up between neighbours somewhere along the way.' },
        ],
      },
    ],
  });

  /* ===================== 5. Meeting Rooms II ===================== */
  const MR2_CODE = `
int minMeetingRooms(vector<vector<int>>& v) {
    sort(v.begin(), v.end());                            // by start time
    priority_queue<int, vector<int>, greater<int>> ends;   // end times of busy rooms
    for (auto& m : v) {
        if (!ends.empty() && ends.top() <= m[0]) {
            ends.pop();                                  // earliest room is free again
        }
        ends.push(m[1]);                                 // this meeting takes a room
    }
    return ends.size();                                  // rooms we ever needed
}`;
  function mr2Frames(input) {
    const L = lineOf(MR2_CODE), F = [];
    const v = input.map((x) => x.slice()).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const { lo, hi } = bounds(input);
    const rooms = [];          // rooms[k] = end time of the last meeting in room k
    const placed = [];         // {a, b, room}
    const heapStr = () => '{ ' + rooms.slice().sort((a, b) => a - b).join(', ') + ' }';
    const snap = (o, cur, extra = {}) => {
      const bars = placed.map((p) => ({ a: p.a, b: p.b, lane: p.room + 1, cls: extra[p.room] || '' }));
      if (cur) bars.push({ a: cur[0], b: cur[1], lane: 0, cls: 'active' });
      F.push(Object.assign({ bars, lanes: ['next'].concat(rooms.map((_, k) => 'room ' + (k + 1))), lo, hi, pts: cur ? [{ x: cur[0], cls: 'active', text: 'now' }] : [] }, o));
    };
    F.push({ bars: input.map(([a, b], k) => ({ a, b, lane: k })), lo, hi, line: 1, vars: { meetings: input.length }, msg: 'How many rooms do we need so no two meetings share a room at the same time?' });
    snap({ line: [L('sort('), L('priority_queue')], vars: { ends: '{ }' }, msg: '<b>Sort by start.</b> A min-heap <b>ends</b> holds the end time of every busy room; the top is the room that frees up first.' });
    v.forEach((m) => {
      let free = -1;
      if (rooms.length) { let best = 0; rooms.forEach((e, k) => { if (e < rooms[best]) best = k; }); if (rooms[best] <= m[0]) free = best; }
      if (rooms.length) {
        const top = Math.min(...rooms);
        snap({ line: L('if (!ends.empty() && ends.top() <= m[0])'), vars: { meeting: fmt(m), 'ends.top()': top, ends: heapStr() }, msg: `Next meeting ${fmt(m)} starts at ${m[0]}. Earliest free time of any room: <b>${top}</b>. ${free >= 0 ? `${top} ≤ ${m[0]}, so that room is free.` : `${top} > ${m[0]}: every room is still busy.`}`, wait: 1 }, m, free >= 0 ? { [free]: 'cmp' } : {});
      }
      if (free >= 0) {
        rooms[free] = m[1];
        placed.push({ a: m[0], b: m[1], room: free });
        snap({ line: [L('ends.push(m[1])'), L('ends.pop()')], vars: { meeting: fmt(m), ends: heapStr(), rooms: rooms.length }, msg: `<b>Reuse room ${free + 1}</b>: pop its old end time, push ${m[1]}.` }, null, { [free]: 'done' });
      } else {
        rooms.push(m[1]);
        placed.push({ a: m[0], b: m[1], room: rooms.length - 1 });
        snap({ line: L('ends.push(m[1])'), vars: { meeting: fmt(m), ends: heapStr(), rooms: rooms.length }, msg: `<b>Open room ${rooms.length}</b> and push its end time ${m[1]}.` }, null, { [rooms.length - 1]: 'purple' });
      }
    });
    snap({ line: L('return ends.size()'), vars: { answer: rooms.length }, msg: `The heap holds ${rooms.length} end time${rooms.length === 1 ? '' : 's'}: we need <b>${rooms.length}</b> room${rooms.length === 1 ? '' : 's'}.`, ans: rooms.length });
    return F;
  }

  DSA.problem({
    slug: 'meeting-rooms-ii', cat: 'intervals', n: 5,
    title: 'Meeting Rooms II', diff: 'Medium', pattern: 'Sort + min-heap of end times', chapter: 'heaps',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>You get meeting times [start, end). What is the <b>smallest number of rooms</b> so that every meeting has a room? A room is free again right at its meeting's end time.</p>
<p>Example: <code>[0,5] [1,3] [4,7]</code> → <b>2</b> rooms. [1,3] needs a second room, but [4,7] can reuse it since it starts after 3.</p>`,
        visual(stage) {
          const lo = -1, hi = 8, lanes = ['room 1', 'room 2'];
          DSA.scene(stage, {
            build: () => [
              { bars: [{ a: 0, b: 5, lane: 0 }], lanes, lo, hi, msg: '[0,5] takes room 1.' },
              { bars: [{ a: 0, b: 5, lane: 0 }, { a: 1, b: 3, lane: 1, cls: 'purple' }], lanes, lo, hi, msg: '[1,3] clashes, so it opens room 2.' },
              { bars: [{ a: 0, b: 5, lane: 0 }, { a: 1, b: 3, lane: 1 }, { a: 4, b: 7, lane: 1, cls: 'done' }], lanes, lo, hi, msg: '[4,7] starts after room 2 is free (3). Answer <b>2</b>.' },
            ],
            view,
          });
        },
      },
      {
        title: 'The slow way: check every moment', tag: 'Idea',
        text: `<p>Walk through every time step and count how many meetings are running; the biggest count is the answer. That's O(n × length of the day) — slow when times are big numbers.</p>`,
        visual(stage) {
          const iv = [[0, 5], [1, 3], [4, 7], [2, 6]], lo = -1, hi = 8;
          DSA.scene(stage, {
            speed: 700,
            build() {
              const F = []; let best = 0;
              for (let t = 0; t < 7; t++) {
                const on = iv.map(([a, b]) => a <= t && t < b);
                const c = on.filter(Boolean).length; best = Math.max(best, c);
                F.push({ bars: iv.map(([a, b], k) => ({ a, b, lane: k, cls: on[k] ? 'active' : 'dim' })), pts: [{ x: t + 0.5, cls: 'cmp', text: 't=' + t }], lo, hi, vars: { time: t, running: c, most: best }, msg: `From ${t} to ${t + 1}: <b>${c}</b> meeting${c === 1 ? '' : 's'} running.` });
              }
              F.push({ bars: iv.map(([a, b], k) => ({ a, b, lane: k })), lo, hi, vars: { most: best }, msg: `Most at once: <b>${best}</b>. Correct, but we visited every single time step.`, wait: 2 });
              return F;
            },
            view,
          });
        },
      },
      {
        title: 'The key idea: which room frees up first?', tag: 'Analogy',
        text: `<p>Picture a hotel front desk. When a new guest arrives, the clerk only cares about one thing: <b>which room checks out the soonest?</b> If that room is already free, give it out; otherwise open a new room.</p>
<p>A <b>min-heap</b> of end times answers "soonest checkout" in O(1) and updates in O(log n). Process meetings by start time: <b>O(n log n)</b>.</p>`,
        visual(stage) {
          const lo = -1, hi = 9, lanes = ['next', 'room 1', 'room 2'];
          DSA.scene(stage, {
            speed: 1800,
            build: () => [
              { bars: [{ a: 0, b: 4, lane: 1 }, { a: 1, b: 6, lane: 2 }, { a: 5, b: 8, lane: 0, cls: 'active' }], lanes, lo, hi, vars: { ends: '{ 4, 6 }' }, msg: 'Next meeting starts at 5. Heap top = <b>4</b> (room 1).' },
              { bars: [{ a: 0, b: 4, lane: 1, cls: 'cmp' }, { a: 1, b: 6, lane: 2 }, { a: 5, b: 8, lane: 0, cls: 'active' }], lanes, lo, hi, vars: { ends: '{ 4, 6 }' }, msg: '4 ≤ 5: room 1 is free already.' },
              { bars: [{ a: 0, b: 4, lane: 1 }, { a: 1, b: 6, lane: 2 }, { a: 5, b: 8, lane: 1, cls: 'done' }], lanes, lo, hi, vars: { ends: '{ 6, 8 }' }, msg: 'Pop 4, push 8. Still only 2 rooms.' },
            ],
            view,
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>Sort by start. For each meeting:</p>
<ol><li>If the heap's smallest end time ≤ this start → that room is free: <b>pop</b> it.</li>
<li><b>Push</b> this meeting's end time (it takes a room).</li></ol>
<p>The heap's size at the end is the number of rooms.</p>`,
        visual(stage) {
          V.player(stage, {
            code: MR2_CODE, codeTitle: 'meeting_rooms_ii.cpp',
            inputs: [{ name: 'iv', label: 'meetings', value: '0-6, 1-3, 2-5, 4-8, 7-9, 8-11' }],
            hint: '1–7 meetings like 1-3, numbers 0–30.',
            speed: 1200,
            parse: (v) => ({ iv: parseIntervals(v.iv, { name: 'meetings' }) }),
            build: (d) => mr2Frames(d.iv),
            view,
            legend: [['active', 'meeting to place'], ['cmp', 'room that frees first'], ['done', 'reused room'], ['purple', 'new room']],
            random: () => ({ iv: ivText(randIntervals(rint(4, 7), { span: 6, top: 16 })) }),
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'Time and space?', options: ['O(n) time', 'O(n log n) time, O(n) space for the heap', 'O(n²) time', 'O(n · day length) time'], answer: 1, why: 'Sorting plus n heap operations of O(log n) each. The heap can hold up to n end times.' },
          { q: 'Why a MIN-heap of end times?', options: ['To find the longest meeting', 'Its top is the room that becomes free first — the only one worth checking', 'To sort meetings by start', 'Any container works the same'], answer: 1, why: 'If even the earliest-ending room is busy, every room is busy.' },
          { q: 'Heap top is 6 and the next meeting starts at 6. What happens?', options: ['Open a new room', 'Pop 6 and reuse that room', 'Skip the meeting', 'Push 6 again'], answer: 1, why: 'The test is top <= start; a room is free exactly at its end time.' },
        ],
      },
    ],
  });

  /* ===================== 6. Minimum Interval to Include Each Query ===================== */
  const MIQ_CODE = `
vector<int> minInterval(vector<vector<int>>& iv, vector<int>& queries) {
    sort(iv.begin(), iv.end());                        // by left end
    vector<int> order(queries.size());
    for (int k = 0; k < order.size(); k++) order[k] = k;
    sort(order.begin(), order.end(),                   // queries small to big
         [&](int x, int y) { return queries[x] < queries[y]; });
    // min-heap of {size, right end}: the smallest interval is on top
    priority_queue<pair<int, int>, vector<pair<int, int>>, greater<>> heap;
    vector<int> ans(queries.size(), -1);
    int i = 0;
    for (int k : order) {
        int q = queries[k];
        while (i < iv.size() && iv[i][0] <= q) {       // started by q: add it
            heap.push({iv[i][1] - iv[i][0] + 1, iv[i][1]});
            i++;
        }
        while (!heap.empty() && heap.top().second < q) {
            heap.pop();                                // ended before q: useless now
        }
        if (!heap.empty()) ans[k] = heap.top().first;  // smallest one covering q
    }
    return ans;
}`;
  function miqFrames(input, queries) {
    const L = lineOf(MIQ_CODE), F = [];
    const iv = input.map((x) => x.slice()).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const { lo, hi } = bounds(input, queries);
    const order = queries.map((_, k) => k).sort((x, y) => queries[x] - queries[y]);
    const ans = queries.map(() => -1);
    const state = iv.map(() => '');      // '', 'cmp' (in heap), 'dim' (popped)
    let heap = [];                        // [size, right, idx]
    const sizeLbl = iv.map(([a, b]) => 'size ' + (b - a + 1));
    const heapStr = () => '{ ' + heap.slice().sort((x, y) => x[0] - y[0] || x[1] - y[1]).map(([sz, r]) => `${sz}(→${r})`).join(', ') + ' }';
    const ansStr = () => '[' + ans.join(', ') + ']';
    const snap = (o, qk = null, extra = {}) => {
      const pts = queries.map((q, k) => ({ x: q, cls: k === qk ? 'active' : ans[k] !== -1 || (qk !== null && order.indexOf(k) < order.indexOf(qk)) ? 'dim' : '', text: k === qk ? 'q=' + q : '' }));
      if (qk === null) pts.forEach((p) => (p.text = 'q=' + p.x));
      F.push(Object.assign({ bars: iv.map(([a, b], k) => ({ a, b, lane: k, cls: extra[k] || state[k] })), lanes: sizeLbl, pts, lo, hi }, o));
    };
    snap({ line: 1, vars: { queries: '[' + queries.join(', ') + ']' }, msg: 'For each query point, find the <b>smallest interval that covers it</b> (size = right − left + 1).' });
    snap({ line: [L('sort(iv.begin()'), L('sort(order.begin()')], vars: { order: '[' + order.map((k) => queries[k]).join(', ') + ']' }, msg: 'Sort intervals by left end, and answer queries from <b>smallest to biggest</b>.' });
    let i = 0;
    for (const k of order) {
      const q = queries[k];
      snap({ line: L('int q = queries[k]'), vars: { q, heap: heapStr(), ans: ansStr() }, msg: `Query <b>${q}</b>.`, wait: 0.7 }, k);
      while (i < iv.length && iv[i][0] <= q) {
        heap.push([iv[i][1] - iv[i][0] + 1, iv[i][1], i]); state[i] = 'cmp';
        snap({ line: [L('heap.push'), L('while (i < iv.size()')], vars: { q, heap: heapStr(), ans: ansStr() }, msg: `${fmt(iv[i])} starts at ${iv[i][0]} ≤ ${q}: add it to the heap (size ${iv[i][1] - iv[i][0] + 1}).`, wait: 0.8 }, k);
        i++;
      }
      heap.sort((x, y) => x[0] - y[0] || x[1] - y[1]);
      while (heap.length && heap[0][1] < q) {
        const [sz, r, idx] = heap.shift(); state[idx] = 'dim';
        snap({ line: L('heap.pop()'), vars: { q, heap: heapStr(), ans: ansStr() }, msg: `Smallest in heap ${fmt(iv[idx])} (size ${sz}) ends at ${r} < ${q}: it can't cover this or any later query. <b>Pop</b> it.`, wait: 0.9 }, k);
      }
      if (heap.length) {
        ans[k] = heap[0][0];
        snap({ line: L('ans[k] = heap.top().first'), vars: { q, heap: heapStr(), ans: ansStr() }, msg: `Heap top ${fmt(iv[heap[0][2]])} covers ${q}. Smallest size → ans = <b>${ans[k]}</b>.` }, k, { [heap[0][2]]: 'done' });
      } else {
        snap({ line: L('if (!heap.empty())'), vars: { q, heap: heapStr(), ans: ansStr() }, msg: `The heap is empty: no interval covers ${q}. ans stays <b>−1</b>.` }, k);
      }
    }
    snap({ line: L('return ans'), vars: { ans: ansStr() }, msg: `Answers in the original query order: <b>${ansStr()}</b>.`, ans: ansStr() });
    return F;
  }

  DSA.problem({
    slug: 'min-interval-query', cat: 'intervals', n: 6,
    title: 'Minimum Interval to Include Each Query', diff: 'Hard', pattern: 'Sort queries + min-heap by size', chapter: 'heaps',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>You get intervals [left, right] (both ends included, size = right − left + 1) and some query numbers. For each query, report the <b>size of the smallest interval that contains it</b>, or −1 if none does.</p>
<p>Example: intervals <code>[1,6] [3,4] [8,9]</code>, queries <code>4, 7</code> → <b>[2, −1]</b>. 4 is in [1,6] (size 6) and [3,4] (size 2); nothing contains 7.</p>`,
        visual(stage) {
          const lo = 0, hi = 10, iv = [[1, 6], [3, 4], [8, 9]], lanes = ['size 6', 'size 2', 'size 2'];
          DSA.scene(stage, {
            build: () => [
              { bars: iv.map(([a, b], k) => ({ a, b, lane: k })), lanes, pts: [{ x: 4, text: 'q=4' }, { x: 7, text: 'q=7' }], lo, hi, msg: 'Three intervals and two queries.' },
              { bars: iv.map(([a, b], k) => ({ a, b, lane: k, cls: k === 1 ? 'done' : k === 0 ? 'cmp' : 'dim' })), lanes, pts: [{ x: 4, cls: 'active', text: 'q=4' }, { x: 7, text: 'q=7' }], lo, hi, msg: '4 is inside [1,6] and [3,4]. The smaller one has size <b>2</b>.' },
              { bars: iv.map(([a, b], k) => ({ a, b, lane: k, cls: 'dim' })), lanes, pts: [{ x: 4, cls: 'dim', text: 'q=4' }, { x: 7, cls: 'no', text: 'q=7' }], lo, hi, msg: 'Nothing covers 7 → <b>−1</b>. Answer [2, −1].' },
            ],
            view,
          });
        },
      },
      {
        title: 'The slow way: scan all intervals for each query', tag: 'Idea',
        text: `<p>For every query, look at every interval and keep the smallest one that covers it. That's <b>O(n · q)</b> — with 100,000 of each, ten billion checks.</p>`,
        visual(stage) {
          const lo = 0, hi = 10, iv = [[1, 6], [3, 4], [8, 9], [2, 8]], qs = [4, 7];
          DSA.scene(stage, {
            speed: 750,
            build() {
              const F = []; let checks = 0;
              qs.forEach((q) => {
                let best = -1;
                iv.forEach(([a, b], k) => {
                  checks++;
                  const ok = a <= q && q <= b; if (ok && (best === -1 || b - a + 1 < best)) best = b - a + 1;
                  F.push({ bars: iv.map(([x, y], j) => ({ a: x, b: y, lane: j, cls: j === k ? (ok ? 'done' : 'no') : 'dim' })), pts: [{ x: q, cls: 'active', text: 'q=' + q }], lo, hi, vars: { q, checks, best }, msg: `${fmt([a, b])} ${ok ? 'covers' : 'misses'} ${q}.` });
                });
              });
              F.push({ bars: iv.map(([a, b], k) => ({ a, b, lane: k })), lo, hi, vars: { checks }, msg: `${checks} checks = intervals × queries. Way too many for big inputs.`, wait: 2 });
              return F;
            },
            view,
          });
        },
      },
      {
        title: 'The key idea: sweep left to right with a heap', tag: 'Analogy',
        text: `<p>Answer the queries <b>from small to big</b>, like walking along the number line.</p>
<ul><li>Any interval whose left end you've passed joins a <b>min-heap ordered by size</b>.</li>
<li>If the smallest one has already <b>ended</b> before where you stand, throw it away — later queries are even further right, so it will never help again.</li>
<li>Now the heap top is the smallest interval covering you.</li></ul>
<p>Every interval is pushed and popped at most once: <b>O(n log n + q log q)</b>.</p>`,
        visual(stage) {
          const lo = 0, hi = 11, iv = [[1, 3], [2, 9], [5, 6]], lanes = ['size 3', 'size 8', 'size 2'];
          DSA.scene(stage, {
            speed: 1800,
            build: () => [
              { bars: iv.map(([a, b], k) => ({ a, b, lane: k, cls: k < 2 ? 'cmp' : '' })), lanes, pts: [{ x: 2, cls: 'active', text: 'q=2' }, { x: 6, text: 'q=6' }], lo, hi, vars: { heap: '{ 3, 8 }' }, msg: 'At q = 2: [1,3] and [2,9] have started. Heap top = size 3.' },
              { bars: iv.map(([a, b], k) => ({ a, b, lane: k, cls: k === 0 ? 'done' : k === 1 ? 'cmp' : '' })), lanes, pts: [{ x: 2, cls: 'active', text: 'q=2' }, { x: 6, text: 'q=6' }], lo, hi, vars: { heap: '{ 3, 8 }' }, msg: '[1,3] covers 2 → answer <b>3</b>.' },
              { bars: iv.map(([a, b], k) => ({ a, b, lane: k, cls: k === 0 ? 'dim' : 'cmp' })), lanes, pts: [{ x: 2, cls: 'dim', text: 'q=2' }, { x: 6, cls: 'active', text: 'q=6' }], lo, hi, vars: { heap: '{ 2, 8 }' }, msg: 'At q = 6: add [5,6]. [1,3] ended at 3 < 6 → thrown away for good.' },
              { bars: iv.map(([a, b], k) => ({ a, b, lane: k, cls: k === 2 ? 'done' : k === 0 ? 'dim' : 'cmp' })), lanes, pts: [{ x: 2, cls: 'dim', text: 'q=2' }, { x: 6, cls: 'active', text: 'q=6' }], lo, hi, vars: { heap: '{ 2, 8 }' }, msg: 'Heap top [5,6] covers 6 → answer <b>2</b>.' },
            ],
            view,
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>Labels on the left show each interval's size. For each query q (small to big):</p>
<ol><li>Push every interval with <code>left ≤ q</code> as {size, right}.</li>
<li>Pop from the top while its <code>right &lt; q</code>.</li>
<li>The top's size is the answer (or −1 if the heap is empty).</li></ol>`,
        visual(stage) {
          V.player(stage, {
            code: MIQ_CODE, codeTitle: 'min_interval_query.cpp',
            inputs: [{ name: 'iv', label: 'intervals', value: '1-4, 2-9, 3-5, 7-8, 11-14' }, { name: 'q', label: 'queries', value: '4, 8, 10, 2' }],
            hint: 'Up to 6 intervals (0–30, ends included) and up to 5 queries.',
            speed: 1200,
            parse: (v) => ({ iv: parseIntervals(v.iv, { max: 6, allowPoint: true }), q: V.parseNums(v.q, { max: 5, lo: 0, hi: 30 }) }),
            build: (d) => miqFrames(d.iv, d.q),
            view,
            legend: [['active', 'current query'], ['cmp', 'in the heap'], ['done', 'smallest cover'], ['dim', 'popped / done']],
            random: () => ({ iv: ivText(randIntervals(rint(3, 6), { span: 7, top: 18, allowPoint: true })), q: V.randInts(rint(3, 5), 0, 18).join(', ') }),
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'Time complexity for n intervals and q queries?', options: ['O(n · q)', 'O(n log n + q log q)', 'O(n + q)', 'O(q²)'], answer: 1, why: 'Two sorts, and each interval is pushed and popped from the heap at most once (O(log n) each).' },
          { q: 'Why is it safe to pop an interval forever once it ends before q?', options: ['Because heaps can\'t hold it', 'Queries are handled in increasing order, so every later query is even further right', 'Because it is the largest', 'It is not safe'], answer: 1, why: 'An interval ending before q also ends before every bigger query.' },
          { q: 'What is the size of [3,7] here?', options: ['4', '5', '7', '10'], answer: 1, why: 'Both ends are included: 7 − 3 + 1 = 5.' },
        ],
      },
    ],
  });
})();
