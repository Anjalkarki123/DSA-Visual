/* Practice — Bit manipulation
   Each DSA.problem() is one small lesson: problem → slow way → key idea → watch it run → check yourself.
   Problem statements and explanations are written in our own words. */
(function () {
  const h = V.h;

  /* ---------- custom view: numbers as rows of 0/1 boxes ----------
     frame: nbits (8 default), rows [{label, v (number or null = empty boxes), marks {bit: cls}, hl, line, note, dec}]
     Bit index 0 is the rightmost box (the "ones" place). */
  function bitView(box, opts = {}) {
    const outer = h('div', { style: { display: 'flex', justifyContent: 'center', width: '100%' } });
    const wrap = h('div', { style: { display: 'flex', flexDirection: 'column', gap: '7px', alignItems: 'flex-start' } });
    outer.appendChild(wrap);
    box.appendChild(outer);
    let sig = '', rowEls = [], nb = 8, bw = 32;
    const gapAfter = (i) => (i > 0 && i % (nb > 16 ? 8 : 4) === 0 ? (nb > 16 ? 7 : 9) : 3); // extra space between groups
    function boxStyle() { return { width: bw + 'px', height: bw + 'px', borderRadius: '6px', border: '2px solid var(--line)', background: 'var(--surface)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--mono)', fontSize: (bw < 20 ? 11 : bw < 28 ? 13 : 16) + 'px', transition: 'background .3s, border-color .3s, color .3s, opacity .3s', boxSizing: 'border-box' }; }
    function bitsRow(makeCell) {
      const r = h('div', { style: { display: 'flex', alignItems: 'center' } });
      const cells = [];
      for (let i = nb - 1; i >= 0; i--) { const c = makeCell(i); c.style.marginRight = (i > 0 ? gapAfter(i) : 0) + 'px'; r.appendChild(c); cells[i] = c; }
      return { r, cells };
    }
    function rebuild(n) {
      wrap.innerHTML = '';
      rowEls = [];
      // header: place values (8 bits or fewer) or bit positions
      const head = h('div', { style: { display: 'flex', alignItems: 'center' } }, h('div', { style: { width: '96px' } }));
      const hb = bitsRow((i) => h('div', { style: { width: bw + 'px', textAlign: 'center', fontFamily: 'var(--mono)', fontSize: (nb > 8 ? 9 : 10) + 'px', color: 'var(--muted)' } }, nb <= 8 ? String(2 ** i) : (nb <= 16 || i % 4 === 0 ? String(i) : '')));
      head.appendChild(hb.r);
      wrap.appendChild(head);
      for (let k = 0; k < n; k++) {
        const row = h('div', { style: { display: 'flex', alignItems: 'center', paddingTop: '0', borderTop: '0' } });
        const lab = h('div', { style: { width: '96px', paddingRight: '10px', textAlign: 'right', fontFamily: 'var(--mono)', fontWeight: '700', fontSize: '13px', color: 'var(--muted)', boxSizing: 'border-box' } });
        const br = bitsRow(() => h('div', { style: boxStyle() }));
        const eqEl = h('div', { style: { paddingLeft: '10px', fontFamily: 'var(--mono)', fontWeight: '700', minWidth: '64px', whiteSpace: 'nowrap' } });
        const note = h('div', { style: { paddingLeft: '6px', fontSize: '12px', color: 'var(--muted)', whiteSpace: 'nowrap' } });
        row.append(lab, br.r, eqEl, note);
        wrap.appendChild(row);
        rowEls.push({ row, lab, cells: br.cells, eqEl, note });
      }
    }
    return {
      update(f) {
        const rows = f.rows || [];
        nb = f.nbits || opts.nbits || 8;
        bw = nb > 16 ? 17 : nb > 8 ? 24 : 32;
        const sg = nb + ':' + rows.length;
        if (sg !== sig) { sig = sg; rebuild(rows.length); }
        rows.forEach((rw, k) => {
          const E = rowEls[k];
          E.lab.textContent = rw.label || '';
          E.lab.style.color = rw.hl ? 'var(--accent)' : 'var(--muted)';
          E.row.style.borderTop = rw.line ? '2px solid var(--line)' : '0';
          E.row.style.paddingTop = rw.line ? '7px' : '0';
          const has = rw.v !== null && rw.v !== undefined;
          for (let i = 0; i < nb; i++) {
            const c = E.cells[i];
            const bit = has ? Math.floor(rw.v / 2 ** i) % 2 : null;
            const m = rw.marks && rw.marks[i];
            c.textContent = bit === null ? '' : String(bit);
            c.style.fontWeight = bit === 1 ? '800' : '400';
            c.style.color = bit === 1 ? 'var(--ink)' : 'var(--muted)';
            c.style.borderStyle = has ? 'solid' : 'dashed';
            c.style.opacity = m === 'dim' ? '0.3' : '1';
            c.style.borderColor = m && m !== 'dim' ? `var(--c-${m})` : 'var(--line)';
            c.style.background = m && m !== 'dim' ? `var(--c-${m}-soft)` : has ? 'var(--surface)' : 'transparent';
          }
          E.eqEl.textContent = has ? '= ' + (rw.dec != null ? rw.dec : rw.v) : '';
          E.note.textContent = rw.note || '';
        });
        // shrink to fit narrow screens
        let need = 96 + 170; for (let i = 0; i < nb; i++) need += bw + (i > 0 ? gapAfter(i) : 0);
        const avail = Math.max(120, box.clientWidth - 24);
        wrap.style.zoom = need > avail ? String(avail / need) : '';
      },
    };
  }
  // an array on top, bits underneath
  function arrBitsView(box, aopts) {
    const col = h('div', { style: { display: 'flex', flexDirection: 'column', gap: '6px', width: '100%', alignItems: 'stretch' } });
    const a = h('div', { style: { display: 'flex', justifyContent: 'center' } }), b = h('div');
    col.append(a, b);
    box.appendChild(col);
    const av = V.arrayView(a, aopts || {}), bv = bitView(b);
    return { update(f, i, fr) { av.update(f, i, fr); bv.update(f); } };
  }
  // several named arrays stacked: frame { [name]: {arr, marks, ptrs} }
  function stackedArrays(box, names, cellW) {
    const col = h('div', { style: { display: 'flex', flexDirection: 'column', gap: '2px', width: '100%', alignItems: 'stretch' } });
    box.appendChild(col);
    const views = names.map((nm) => {
      const row = h('div', { style: { display: 'flex', alignItems: 'center', gap: '10px', width: '100%' } });
      const lab = h('div', { class: 'mono', style: { minWidth: '52px', textAlign: 'right', fontWeight: '700', color: 'var(--muted)' } }, nm);
      const b = h('div', { style: { flex: '1', display: 'flex', justifyContent: 'center', minWidth: '0' } });
      row.append(lab, b);
      col.appendChild(row);
      return V.arrayView(b, { cellW: cellW || 40, gap: 5 });
    });
    return { update(f) { names.forEach((nm, k) => views[k].update(f[nm] || { arr: [] })); } };
  }
  const bin = (v, nb) => { let s = ''; for (let i = nb - 1; i >= 0; i--) s += Math.floor(v / 2 ** i) % 2; return s; };
  const widthFor = (max) => (max <= 255 ? 8 : max <= 65535 ? 16 : 32);
  const allMarks = (nb, cls, v) => { const m = {}; for (let i = 0; i < nb; i++) if (v == null || Math.floor(v / 2 ** i) % 2) m[i] = cls; return m; };
  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const parseBig = (s, name, hi) => {
    const t = String(s).trim();
    if (!/^\d+$/.test(t)) throw new Error(`Please type a whole number (0 or more) for ${name}.`);
    const n = Number(t);
    if (n > hi) throw new Error(`Please keep ${name} between 0 and ${hi}.`);
    return n;
  };

  /* ===================== 1. Single Number ===================== */
  const SINGLE_CODE = `
int singleNumber(vector<int>& nums) {
    int x = 0;
    for (int v : nums)
        x ^= v;      // equal pairs cancel out: a ^ a = 0
    return x;        // only the lonely number is left
}`;
  function singleFrames(nums) {
    const F = [], cnt = {};
    let x = 0;
    const arrMarks = (cur) => { const m = {}; for (let k = 0; k < cur; k++) m[k] = cnt[nums[k]] % 2 === 0 ? 'dim' : 'cmp'; return m; };
    F.push({ arr: nums, rows: [{ label: 'x', v: 0, hl: true }, { label: 'v', v: null }, { label: 'x ^ v', v: null, line: true }], vars: { x: 0 }, line: 2, msg: 'Start with <b>x = 0</b>: all bits off.' });
    for (let i = 0; i < nums.length; i++) {
      const v = nums[i], nx = x ^ v;
      cnt[v] = (cnt[v] || 0) + 1;
      const flip = {}; for (let b = 0; b < 8; b++) if (Math.floor(v / 2 ** b) % 2) flip[b] = 'swap';
      F.push({ arr: nums, marks: Object.assign(arrMarks(i + 1), { [i]: 'active' }), ptrs: { i }, rows: [{ label: 'x', v: x }, { label: 'v', v, marks: flip }, { label: 'x ^ v', v: nx, marks: flip, line: true, hl: true }], vars: { v, x: nx }, line: [4, 3],
        msg: `x ^ ${v}: wherever <b>${v}</b> has a 1, the bit of x <b>flips</b>. x becomes <b>${nx}</b>.${cnt[v] % 2 === 0 ? ` (${v} appeared twice, so its flips cancelled out — both copies are dimmed.)` : ''}` });
      x = nx;
    }
    const single = nums.find((v) => cnt[v] === 1);
    const fm = {}; nums.forEach((v, k) => (fm[k] = v === single ? 'found' : 'dim'));
    F.push({ arr: nums, marks: fm, rows: [{ label: 'x', v: x, hl: true, marks: allMarks(8, 'done', x) }, { label: 'v', v: null }, { label: 'x ^ v', v: null, line: true }], vars: { x }, line: 5, msg: `Every pair cancelled. What is left is <b>${x}</b> — the number that appears only once.` });
    return F;
  }

  DSA.problem({
    slug: 'single-number', cat: 'bit-manipulation', n: 1,
    title: 'Single Number', diff: 'Easy', pattern: 'XOR cancels pairs', chapter: 'intro',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>You get a list where <b>every number appears twice, except one</b> that appears once. Find that lonely number, in O(n) time and with <b>O(1) extra memory</b>.</p>
<p>Example: <code>[6, 3, 9, 3, 6]</code> → <b>9</b>.</p>
<div class="tip blue">Quick refresher: a computer stores a number as <b>bits</b> (0s and 1s). 13 is <code>00001101</code> = 8 + 4 + 1. Each box below is one bit.</div>`,
        visual(stage) {
          DSA.scene(stage, {
            build: () => [
              { arr: [6, 3, 9, 3, 6], rows: [{ label: '13', v: 13 }], msg: 'Bits refresher: 13 = 8 + 4 + 1 → <b>00001101</b>.' },
              { arr: [6, 3, 9, 3, 6], marks: { 0: 'cmp', 4: 'cmp' }, rows: [{ label: '6', v: 6 }], msg: '6 appears twice…' },
              { arr: [6, 3, 9, 3, 6], marks: { 0: 'dim', 4: 'dim', 1: 'cmp', 3: 'cmp' }, rows: [{ label: '3', v: 3 }], msg: '…3 appears twice…' },
              { arr: [6, 3, 9, 3, 6], marks: { 0: 'dim', 4: 'dim', 1: 'dim', 3: 'dim', 2: 'found' }, rows: [{ label: '9', v: 9, hl: true }], msg: '…and <b>9</b> appears only once. That is the answer.' },
            ],
            view: (b) => arrBitsView(b),
          });
        },
      },
      {
        title: 'The slow way: count each number', tag: 'Idea',
        text: `<p>For each number, scan the whole list and count how many times it appears. Stop at the one with count 1.</p>
<p>A loop inside a loop is <b>O(n²)</b>. A hash map of counts makes it O(n), but needs <b>O(n) extra memory</b>. The task wants O(1) memory.</p>`,
        visual(stage) {
          const arr = [2, 7, 4, 7, 2];
          DSA.scene(stage, {
            speed: 550,
            build() {
              const F = []; let steps = 0;
              for (let i = 0; i < arr.length; i++) {
                let c = 0;
                for (let j = 0; j < arr.length; j++) {
                  steps++; const same = arr[i] === arr[j]; if (same) c++;
                  F.push({ arr, ptrs: { i, j }, marks: { [i]: 'active', [j]: same ? 'cmp' : 'dim' }, vars: { count: c, steps }, msg: `Is ${arr[j]} equal to ${arr[i]}? ${same ? 'Yes' : 'No'}. Count of ${arr[i]} = ${c}.` });
                }
                if (c === 1) { F.push({ arr, ptrs: { i }, marks: { [i]: 'found' }, vars: { count: c, steps }, msg: `${arr[i]} appears once! But it took <b>${steps}</b> comparisons.` }); break; }
              }
              return F;
            },
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'The key idea: XOR cancels pairs', tag: 'Analogy',
        text: `<p><b>XOR</b> (written <code>^</code> in C++) compares two numbers bit by bit: the result bit is <b>1 if the two bits are different</b>, 0 if they are the same.</p>
<p>Think of each bit as a <b>light switch</b>: XOR-ing with a 1 flips it. Flip a switch twice and it is back where it started. So:</p>
<ul><li><code>a ^ a = 0</code> (a number cancels itself)</li><li><code>a ^ 0 = a</code></li><li>order does not matter</li></ul>
<p>XOR everything together: pairs cancel, and only the lonely number is left. One pass, one variable.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1700,
            build: () => [
              { rows: [{ label: 'a', v: 5 }, { label: 'b', v: 3 }, { label: 'a ^ b', v: 6, line: true, marks: { 1: 'swap', 2: 'swap' } }], msg: 'XOR: 1 where the bits <b>differ</b>. 5 ^ 3 = <b>6</b>.' },
              { rows: [{ label: 'a', v: 5 }, { label: 'b', v: 5 }, { label: 'a ^ b', v: 0, line: true }], msg: 'Same number: every bit is the same, so <b>5 ^ 5 = 0</b>.' },
              { rows: [{ label: '3', v: 3 }, { label: '^ 9', v: 9 }, { label: '^ 3', v: 3, line: true, note: '' }], msg: 'Now 3 ^ 9 ^ 3…' },
              { rows: [{ label: '3 ^ 9', v: 10 }, { label: '^ 3', v: 3 }, { label: 'result', v: 9, line: true, hl: true, marks: allMarks(8, 'done', 9) }], msg: '…the two 3s flip the same switches twice, so they cancel: the result is <b>9</b>.' },
            ],
            view: (b) => bitView(b),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>Start with <code>x = 0</code> and do <code>x ^= v</code> for every number.</p>
<p>Watch the bits: each copy of a number flips the same switches, so after its second copy those flips are undone. Numbers here are 0–255 so they fit in 8 bits.</p>`,
        visual(stage) {
          V.player(stage, {
            code: SINGLE_CODE, codeTitle: 'single_number.cpp',
            inputs: [{ name: 'nums', label: 'nums', value: '6, 3, 9, 3, 6' }],
            hint: 'Every number must appear exactly twice, except one.',
            parse: (v) => {
              const nums = V.parseNums(v.nums, { min: 1, max: 11, lo: 0, hi: 255 });
              const c = {}; nums.forEach((x) => (c[x] = (c[x] || 0) + 1));
              const ones = Object.keys(c).filter((k) => c[k] === 1), bad = Object.keys(c).filter((k) => c[k] !== 1 && c[k] !== 2);
              if (ones.length !== 1 || bad.length) throw new Error('Every number must appear exactly twice, except exactly one number that appears once.');
              return { nums };
            },
            build: (d) => singleFrames(d.nums),
            view: (b) => arrBitsView(b),
            legend: [['active', 'current number'], ['swap', 'bits that flip'], ['dim', 'cancelled pair'], ['found', 'the lonely number']],
            random: () => { const k = 2 + Math.floor(Math.random() * 3); const vals = shuffle(Array.from({ length: 30 }, (_, i) => i + 1)).slice(0, k + 1); const a = []; vals.slice(0, k).forEach((x) => a.push(x, x)); a.push(vals[k]); return { nums: shuffle(a).join(', ') }; },
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'Time and extra space of the XOR solution?', options: ['O(n) time, O(1) space', 'O(n) time, O(n) space', 'O(n²) time, O(1) space', 'O(n log n) time, O(1) space'], answer: 0, why: 'One pass and one integer variable.' },
          { q: 'What is 6 ^ 6 ^ 4?', options: ['16', '6', '4', '0'], answer: 2, why: '6 ^ 6 = 0, and 0 ^ 4 = 4.' },
          { q: 'What is 12 ^ 10? (12 = 1100, 10 = 1010)', options: ['6', '8', '14', '2'], answer: 0, why: 'Bits differ in the 4s and 2s places: 0110 = 6.' },
        ],
      },
    ],
  });

  /* ===================== 2. Number of 1 Bits ===================== */
  const ONES_CODE = `
int hammingWeight(uint32_t n) {
    int count = 0;
    while (n != 0) {
        n &= (n - 1);    // erase the lowest 1 bit
        count++;
    }
    return count;
}`;
  const lowBit = (n) => { for (let i = 0; i < 32; i++) if (Math.floor(n / 2 ** i) % 2) return i; return -1; };
  function onesFrames(n0) {
    const F = [], nb = widthFor(n0);
    let n = n0, count = 0;
    F.push({ nbits: nb, rows: [{ label: 'n', v: n, hl: true }, { label: 'n - 1', v: null }, { label: 'n & (n-1)', v: null, line: true }], vars: { n, count }, line: 2, msg: `n = ${n} is <b>${bin(n, nb)}</b> in binary. count starts at 0.` });
    while (n !== 0) {
      const lb = lowBit(n), m1 = (n - 1) >>> 0, r = (n & m1) >>> 0;
      const chg = {}; for (let i = 0; i <= lb; i++) chg[i] = 'swap';
      F.push({ nbits: nb, rows: [{ label: 'n', v: n, marks: { [lb]: 'active' } }, { label: 'n - 1', v: m1, marks: chg }, { label: 'n & (n-1)', v: r, line: true, hl: true, marks: { [lb]: 'no' } }], vars: { n, count }, line: [4, 3],
        msg: `n − 1 flips the lowest 1 (bit ${lb}) and every 0 below it. <b>AND</b> keeps only bits that are 1 in both, so that lowest 1 is <b>erased</b>: ${n} → <b>${r}</b>.` });
      n = r; count++;
      F.push({ nbits: nb, rows: [{ label: 'n', v: n, hl: true }, { label: 'n - 1', v: null }, { label: 'n & (n-1)', v: null, line: true }], vars: { n, count }, line: 5, msg: `One 1 erased → count = <b>${count}</b>.${n ? '' : ' n is now 0.'}`, wait: 0.7 });
    }
    F.push({ nbits: nb, rows: [{ label: 'n', v: 0 }, { label: 'n - 1', v: null }, { label: 'n & (n-1)', v: null, line: true }], vars: { n: 0, count }, line: 7, msg: `No 1 bits left. ${n0} has <b>${count}</b> one-bit${count === 1 ? '' : 's'}. The loop ran ${count} time${count === 1 ? '' : 's'}, not 32.` });
    return F;
  }

  DSA.problem({
    slug: 'number-of-1-bits', cat: 'bit-manipulation', n: 2,
    title: 'Number of 1 Bits', diff: 'Easy', pattern: 'n & (n − 1) drops the lowest 1', chapter: 'intro',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>Given an unsigned 32-bit number, return <b>how many of its bits are 1</b>.</p>
<p>Example: 13 is <code>1101</code> in binary → <b>3</b> ones. 64 is <code>1000000</code> → <b>1</b>.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            build: () => [
              { rows: [{ label: '13', v: 13 }], msg: '13 = 8 + 4 + 1 → <b>00001101</b>.' },
              { rows: [{ label: '13', v: 13, marks: allMarks(8, 'done', 13) }], msg: 'Count the 1s: <b>3</b>.' },
              { rows: [{ label: '64', v: 64, marks: allMarks(8, 'done', 64) }], msg: '64 → <b>01000000</b>: just <b>1</b>.' },
            ],
            view: (b) => bitView(b),
          });
        },
      },
      {
        title: 'The simple way: check every bit', tag: 'Idea',
        text: `<p>Look at the last bit with <code>n &amp; 1</code>, then slide everything right with <code>n &gt;&gt;= 1</code>. Repeat 32 times.</p>
<ul><li><b>AND</b> (<code>&amp;</code>): a result bit is 1 only if <b>both</b> bits are 1. So <code>n &amp; 1</code> keeps just the last bit.</li>
<li><b>Right shift</b> (<code>&gt;&gt;</code>): slide all bits one place right; the last bit falls off. Like dividing by 2.</li></ul>
<p>It is O(32), which is fine, but it always does 32 steps, even for a number with a single 1.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 900,
            build() {
              const F = []; let n = 44, c = 0;
              for (let s = 0; s < 8; s++) {
                const b = n % 2; if (b) c++;
                F.push({ rows: [{ label: 'n', v: n, marks: { 0: b ? 'done' : 'active' } }, { label: 'n & 1', v: b, line: true }], vars: { step: s + 1, count: c }, msg: `Last bit is ${b}${b ? ' → count it' : ''}. Then n >>= 1.` });
                n = Math.floor(n / 2);
              }
              F.push({ rows: [{ label: 'n', v: n }, { label: 'n & 1', v: 0, line: true }], vars: { step: 8, count: c }, msg: `44 has <b>${c}</b> ones, but we checked every bit (and a real int has 32).` });
              return F;
            },
            view: (b) => bitView(b),
          });
        },
      },
      {
        title: 'The key idea: n & (n − 1) erases one 1', tag: 'Analogy',
        text: `<p>Subtracting 1 from n works like an odometer going backwards: the <b>lowest 1 becomes 0</b>, and all the 0s below it become 1s.</p>
<p>Now AND n with n − 1: those changed bits never match, so they all become 0. Result: <b>n with its lowest 1 erased</b>. Keep doing it until n is 0, counting the steps. The loop runs <b>once per 1 bit</b>.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1700,
            build: () => [
              { rows: [{ label: 'n', v: 44, marks: { 2: 'active' } }, { label: 'n - 1', v: null }, { label: 'n & (n-1)', v: null, line: true }], msg: 'n = 44. Its lowest 1 is in the 4s place.' },
              { rows: [{ label: 'n', v: 44, marks: { 2: 'active' } }, { label: 'n - 1', v: 43, marks: { 0: 'swap', 1: 'swap', 2: 'swap' } }, { label: 'n & (n-1)', v: null, line: true }], msg: 'n − 1 = 43: that 1 turned to 0, the two 0s below it turned to 1.' },
              { rows: [{ label: 'n', v: 44, marks: { 2: 'active' } }, { label: 'n - 1', v: 43, marks: { 0: 'swap', 1: 'swap', 2: 'swap' } }, { label: 'n & (n-1)', v: 40, line: true, hl: true, marks: { 2: 'no' } }], msg: 'AND keeps only matching 1s: <b>40</b>. Exactly one 1 erased!' },
            ],
            view: (b) => bitView(b),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>While n is not 0: <code>n &amp;= n − 1</code> and add 1 to the count.</p>
<p>Try a number with few 1s like 64 (1 loop), and one with many like 255 (8 loops). Bigger numbers switch to 16 or 32 boxes.</p>`,
        visual(stage) {
          V.player(stage, {
            code: ONES_CODE, codeTitle: 'number_of_1_bits.cpp',
            inputs: [{ name: 'n', label: 'n', value: '44', small: true, numeric: true }],
            parse: (v) => ({ n: parseBig(v.n, 'n', 4294967295) }),
            build: (d) => onesFrames(d.n),
            view: (b) => bitView(b),
            legend: [['active', 'lowest 1 bit'], ['swap', 'bits flipped by −1'], ['no', 'erased']],
            random: () => ({ n: String(1 + Math.floor(Math.random() * 255)) }),
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'How many times does the loop run for n = 96 (binary 1100000)?', options: ['7', '32', '2', '96'], answer: 2, why: 'Once per 1 bit, and 96 has two 1 bits.' },
          { q: 'What is 12 & 11? (1100 & 1011)', options: ['8', '15', '7', '0'], answer: 0, why: 'Only the 8s bit is 1 in both: 1000 = 8. That is 12 with its lowest 1 erased.' },
          { q: 'Time complexity in terms of k, the number of 1 bits?', options: ['O(32) always', 'O(k)', 'O(k²)', 'O(log k)'], answer: 1, why: 'Each loop erases exactly one 1 bit, so it runs k times (at most 32).' },
        ],
      },
    ],
  });

  /* ===================== 3. Counting Bits ===================== */
  const CB_CODE = `
vector<int> countBits(int n) {
    vector<int> ans(n + 1, 0);           // ans[0] = 0
    for (int i = 1; i <= n; i++)
        ans[i] = ans[i >> 1] + (i & 1);  // ones in i/2, plus i's last bit
    return ans;
}`;
  function cbFrames(n) {
    const F = [], ans = Array(n + 1).fill(null);
    ans[0] = 0;
    const amarks = (upto) => { const m = {}; for (let k = 0; k <= n; k++) m[k] = k <= upto ? 'done' : 'empty'; return m; };
    F.push({ arr: ans.slice(), marks: amarks(0), rows: [{ label: 'i', v: 0 }, { label: 'i >> 1', v: null }, { label: 'i & 1', v: null }], vars: { n }, line: 2, msg: `Make ans with ${n + 1} slots. ans[0] = 0 (zero has no 1 bits).` });
    for (let i = 1; i <= n; i++) {
      const half = i >> 1, last = i & 1;
      ans[i] = ans[half] + last;
      F.push({ arr: ans.slice(), marks: Object.assign(amarks(i - 1), { [half]: 'cmp', [i]: 'active' }), ptrs: { i }, ptrsUp: { 'i>>1': half },
        rows: [{ label: 'i', v: i, marks: { 0: 'active' } }, { label: 'i >> 1', v: half, marks: allMarks(4, 'cmp', half), note: `ans = ${ans[half]}` }, { label: 'i & 1', v: last, marks: { 0: 'active' } }],
        vars: { i, 'i>>1': half, 'i&1': last, 'ans[i]': ans[i] }, line: [4, 3],
        msg: `${i} = ${bin(i, 4)}. Drop the last bit → ${half} (${bin(half, 4)}), which has <b>${ans[half]}</b> ones (already known). Last bit is ${last}. So ans[${i}] = ${ans[half]} + ${last} = <b>${ans[i]}</b>.` });
    }
    F.push({ arr: ans.slice(), marks: amarks(n), rows: [{ label: 'i', v: n }, { label: 'i >> 1', v: null }, { label: 'i & 1', v: null }], vars: { n }, line: 5, msg: `Done: <b>[${ans.join(', ')}]</b>. One O(1) step per number.` });
    return F;
  }

  DSA.problem({
    slug: 'counting-bits', cat: 'bit-manipulation', n: 3,
    title: 'Counting Bits', diff: 'Easy', pattern: 'DP on bits: ans[i] = ans[i/2] + last bit', chapter: 'dynamic-programming',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>Given n, return a list where position i holds <b>the number of 1 bits in i</b>, for every i from 0 to n.</p>
<p>Example: n = 6 → <b>[0, 1, 1, 2, 1, 2, 2]</b> (0=000, 1=001, 2=010, 3=011, 4=100, 5=101, 6=110).</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1000,
            build() {
              const F = [], ans = [];
              for (let i = 0; i <= 6; i++) { const c = bin(i, 3).split('').filter((x) => x === '1').length; ans.push(c); F.push({ arr: ans.concat(Array(6 - i).fill(null)), marks: { [i]: 'active' }, rows: [{ label: 'i = ' + i, v: i, marks: allMarks(8, 'done', i) }], msg: `${i} has <b>${c}</b> one-bit${c === 1 ? '' : 's'}.` }); }
              F.push({ arr: ans, marks: Object.fromEntries(ans.map((_, k) => [k, 'done'])), rows: [{ label: 'i = 6', v: 6 }], msg: 'Answer: <b>[0, 1, 1, 2, 1, 2, 2]</b>' });
              return F;
            },
            view: (b) => arrBitsView(b),
          });
        },
      },
      {
        title: 'The slow way: count each one separately', tag: 'Idea',
        text: `<p>For every i, count its bits from scratch (check each bit, or use the n &amp; (n−1) trick).</p>
<p>Each count costs up to about log n steps, so the total is <b>O(n log n)</b>. We are throwing away work: the count for 6 is almost the count for 3!</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 450,
            build() {
              const F = []; let steps = 0;
              for (let i = 1; i <= 7; i++) {
                let c = 0;
                for (let b = 0; b < 3; b++) { steps++; const on = Math.floor(i / 2 ** b) % 2; if (on) c++; F.push({ rows: [{ label: 'i = ' + i, v: i, marks: { [b]: on ? 'done' : 'active' } }], vars: { i, count: c, 'total steps': steps }, msg: `Checking bit ${b} of ${i}…` }); }
              }
              F.push({ rows: [{ label: 'i = 7', v: 7 }], vars: { 'total steps': steps }, msg: `${steps} bit checks for just 7 numbers. It grows like n log n.` });
              return F;
            },
            view: (b) => bitView(b),
          });
        },
      },
      {
        title: 'The key idea: reuse the answer for i / 2', tag: 'Analogy',
        text: `<p><code>i &gt;&gt; 1</code> (shift right by one) drops i's last bit, which is the same as i / 2. <code>i &amp; 1</code> (AND with 1) is just that last bit.</p>
<p>So i has exactly the 1s of <b>i / 2, plus its last bit</b>. Since i / 2 is smaller, its answer is already in the list: <code>ans[i] = ans[i &gt;&gt; 1] + (i &amp; 1)</code>. Like knowing a word's letters by looking up the word without its last letter.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1700,
            build: () => [
              { rows: [{ label: '13', v: 13 }, { label: '13 >> 1', v: null }], msg: '13 = <b>1101</b>. How many 1s?' },
              { rows: [{ label: '13', v: 13, marks: { 0: 'active' } }, { label: '13 >> 1', v: 6, marks: { 1: 'cmp', 2: 'cmp' } }], msg: 'Shift right: 6 = <b>110</b>. Same bits, minus the last one.' },
              { rows: [{ label: '13', v: 13, marks: { 0: 'active', 2: 'cmp', 3: 'cmp' } }, { label: '13 >> 1', v: 6, marks: { 1: 'cmp', 2: 'cmp' } }], msg: 'ans[6] = 2 (already computed) + last bit 1 = <b>3</b>.' },
            ],
            view: (b) => bitView(b),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>Fill <code>ans</code> from left to right. For each i, look back at <code>ans[i &gt;&gt; 1]</code> (blue, above the array) and add i's last bit.</p>
<p>Because i &gt;&gt; 1 is always smaller than i, that answer is always ready.</p>`,
        visual(stage) {
          V.player(stage, {
            code: CB_CODE, codeTitle: 'counting_bits.cpp',
            inputs: [{ name: 'n', label: 'n', value: '9', small: true, numeric: true }],
            hint: 'n from 0 to 15.',
            parse: (v) => ({ n: V.parseInt1(v.n, 'n', 0, 15) }),
            build: (d) => cbFrames(d.n),
            view: (b) => arrBitsView(b, { cellW: 40, gap: 5 }),
            legend: [['active', 'filling ans[i]'], ['cmp', 'reused ans[i >> 1]'], ['done', 'finished']],
            random: () => ({ n: String(5 + Math.floor(Math.random() * 11)) }),
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'Time and extra space (besides the answer)?', options: ['O(n log n), O(1)', 'O(n), O(1)', 'O(n²), O(n)', 'O(log n), O(1)'], answer: 1, why: 'Each entry is one O(1) formula; we only use the output list.' },
          { q: 'ans[10] uses which earlier entry?', options: ['ans[9]', 'ans[5]', 'ans[20]', 'ans[1]'], answer: 1, why: '10 >> 1 = 5. 10 = 1010 has ans[5] = 2 ones plus last bit 0 → 2.' },
          { q: 'What is 11 >> 1?', options: ['22', '5', '6', '10'], answer: 1, why: '1011 shifted right is 101 = 5 (like 11 / 2 rounded down).' },
        ],
      },
    ],
  });

  /* ===================== 4. Reverse Bits ===================== */
  const RB_CODE = `
uint32_t reverseBits(uint32_t n) {
    uint32_t out = 0;
    for (int i = 0; i < 32; i++) {
        out = (out << 1) | (n & 1);   // make room, then copy n's last bit
        n >>= 1;                      // move on to n's next bit
    }
    return out;
}`;
  function rbFrames(n0, NB) {
    NB = NB || 32;
    const F = [];
    let n = n0, out = 0;
    F.push({ nbits: NB, rows: [{ label: 'original', v: n0 }, { label: 'n', v: n, hl: true }, { label: 'out', v: 0, line: true }], vars: { i: '-', n, out }, line: 2, msg: `n = ${n0} = <b>${bin(n0, NB)}</b>. out starts as all zeros.` });
    for (let i = 0; i < NB; i++) {
      const b = n % 2;
      const om = {}; for (let k = 0; k < i; k++) om[k] = 'dim'; om[i] = 'active';
      const prevOut = out;
      out = (out * 2 + b) % 2 ** NB;
      const outM = { 0: 'done' }; for (let k = 1; k <= i && k < NB; k++) outM[k] = 'cmp';
      F.push({ nbits: NB, rows: [{ label: 'original', v: n0, marks: om }, { label: 'n', v: n, marks: { 0: 'active' } }, { label: 'out', v: out, line: true, hl: true, marks: outM }], vars: { i, 'n & 1': b, out }, line: [4, 3],
        msg: `i = ${i}: n's last bit is <b>${b}</b>. Shift out left (make room) and OR the bit in at the right${prevOut === 0 && b === 0 ? ' (still all zeros so far)' : ''}.`, wait: NB > 8 ? 0.45 : 1 });
      n = Math.floor(n / 2);
    }
    F.push({ nbits: NB, rows: [{ label: 'original', v: n0 }, { label: 'n', v: n }, { label: 'out', v: out, line: true, hl: true, marks: allMarks(NB, 'done', out) }], vars: { out }, line: 7, msg: `All ${NB} bits moved. The first bit we took ended up on the far left. Answer: <b>${out}</b>.` });
    return F;
  }

  DSA.problem({
    slug: 'reverse-bits', cat: 'bit-manipulation', n: 4,
    title: 'Reverse Bits', diff: 'Easy', pattern: 'Shift out of n, shift into the answer', chapter: 'intro',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>Given an unsigned 32-bit number, <b>reverse the order of its 32 bits</b> (the rightmost bit becomes the leftmost) and return the new number.</p>
<p>Example with 8 bits to keep it small: <code>00001011</code> (11) → <code>11010000</code> (208). The real problem does the same with 32 bits.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            build: () => [
              { rows: [{ label: 'n', v: 11 }, { label: 'reversed', v: null }], msg: '11 = <b>00001011</b> (8 bits shown).' },
              { rows: [{ label: 'n', v: 11, marks: { 0: 'active', 1: 'cmp', 3: 'purple' } }, { label: 'reversed', v: 208, marks: { 7: 'active', 6: 'cmp', 4: 'purple' } }], msg: 'Read it backwards: <b>11010000</b> = 208. Each colour shows where a bit moved.' },
            ],
            view: (b) => bitView(b),
          });
        },
      },
      {
        title: 'The roundabout way: use a string', tag: 'Idea',
        text: `<p>Turn the number into a text of 32 "0"/"1" characters, reverse the text, and turn it back into a number.</p>
<p>It works and is O(32), but it creates strings and converts back and forth. Interviewers want you to <b>move the bits directly</b> with shifts, using no extra memory.</p>`,
        visual(stage) {
          const s = '00001011'.split('');
          DSA.scene(stage, {
            speed: 1100,
            build() {
              const F = [{ arr: s.slice(), msg: 'The bits of 11 as a string of characters.' }];
              const a = s.slice();
              for (let l = 0, r = 7; l < r; l++, r--) { F.push({ arr: a.slice(), ptrs: { l, r }, marks: { [l]: 'swap', [r]: 'swap' }, msg: `Swap characters ${l} and ${r}.` }); [a[l], a[r]] = [a[r], a[l]]; }
              F.push({ arr: a.slice(), marks: Object.fromEntries(a.map((_, k) => [k, 'done'])), msg: '"11010000" → convert back to a number: 208. Lots of converting.' });
              return F;
            },
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'The key idea: move bits like cards between piles', tag: 'Analogy',
        text: `<p>Take cards one at a time off pile A and put each on pile B. The order flips! Do the same with bits:</p>
<ul><li><code>n &amp; 1</code> (AND with 1) picks up n's last bit.</li>
<li><code>out &lt;&lt; 1</code> (<b>left shift</b>) slides out's bits one place left, making an empty spot at the right.</li>
<li><b>OR</b> (<code>|</code>): a result bit is 1 if <b>either</b> bit is 1. So <code>| bit</code> drops the picked bit into that spot.</li>
<li><code>n &gt;&gt;= 1</code> (right shift) moves to n's next bit.</li></ul>`,
        visual(stage) {
          DSA.scene(stage, { speed: 1300, build: () => rbFrames(11, 8).map((f) => Object.assign({}, f, { line: undefined, vars: undefined })), view: (b) => bitView(b) });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>32 times: put n's last bit onto the right end of <code>out</code> (after shifting out left), then shift n right.</p>
<p>The top row is the original number; watch each of its bits land in the mirror position of <code>out</code>.</p>`,
        visual(stage) {
          V.player(stage, {
            code: RB_CODE, codeTitle: 'reverse_bits.cpp',
            inputs: [{ name: 'n', label: 'n', value: '2024', numeric: true }],
            hint: 'Any number from 0 to 4294967295. All 32 bits are shown.',
            parse: (v) => ({ n: parseBig(v.n, 'n', 4294967295) }),
            build: (d) => rbFrames(d.n, 32),
            view: (b) => bitView(b),
            legend: [['active', 'bit being moved'], ['done', 'just placed in out'], ['cmp', 'placed earlier'], ['dim', 'already moved']],
            random: () => ({ n: String(Math.floor(Math.random() * 100000)) }),
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'Time and extra space?', options: ['O(1) time and space (always 32 steps)', 'O(n) time', 'O(log n) space', 'O(32²) time'], answer: 0, why: 'The loop runs exactly 32 times for any input, using two variables.' },
          { q: 'What is 5 | 2? (101 | 010)', options: ['7', '0', '3', '10'], answer: 0, why: 'OR is 1 where either bit is 1: 111 = 7.' },
          { q: 'Reversing 8 bits, where does 00000001 go?', options: ['00000001', '10000000', '00010000', '11111110'], answer: 1, why: 'The last bit becomes the first bit: 10000000 (128).' },
        ],
      },
    ],
  });

  /* ===================== 5. Missing Number ===================== */
  const MISS_CODE = `
int missingNumber(vector<int>& nums) {
    int n = nums.size();
    int x = n;                 // n has no index of its own, so start with it
    for (int i = 0; i < n; i++)
        x ^= i ^ nums[i];      // each present number cancels its matching index
    return x;                  // only the missing number has no partner
}`;
  function missFrames(nums) {
    const n = nums.length, F = [];
    let x = n;
    F.push({ arr: nums, nbits: 4, rows: [{ label: 'x', v: x, hl: true }, { label: 'i', v: null }, { label: 'nums[i]', v: null }, { label: 'new x', v: null, line: true }], vars: { n, x }, line: 3, msg: `The list has n = ${n} numbers from 0..${n}, so one is missing. Start with <b>x = ${n}</b>.` });
    for (let i = 0; i < n; i++) {
      const nx = x ^ i ^ nums[i];
      const m = {}; for (let k = 0; k < i; k++) m[k] = 'dim'; m[i] = 'active';
      F.push({ arr: nums, marks: m, ptrs: { i }, nbits: 4, rows: [{ label: 'x', v: x }, { label: 'i', v: i, marks: allMarks(4, 'cmp', i) }, { label: 'nums[i]', v: nums[i], marks: allMarks(4, 'purple', nums[i]) }, { label: 'new x', v: nx, line: true, hl: true }], vars: { i, 'nums[i]': nums[i], x: nx }, line: [5, 4],
        msg: `x ^ ${i} ^ ${nums[i]} = <b>${nx}</b>. Index ${i} and value ${nums[i]} each get XORed in; any number that shows up as both an index and a value cancels.`, wait: 1.1 });
      x = nx;
    }
    F.push({ arr: nums, marks: Object.fromEntries(nums.map((_, k) => [k, 'dim'])), nbits: 4, rows: [{ label: 'x', v: x, hl: true, marks: allMarks(4, 'done', x) }, { label: 'i', v: null }, { label: 'nums[i]', v: null }, { label: 'new x', v: null, line: true }], vars: { x }, line: 6, msg: `Every number from 0..${n} was XORed in once as an index (or the start value), and every present number once more as a value. Pairs cancel, leaving <b>${x}</b>: the missing number.` });
    return F;
  }

  DSA.problem({
    slug: 'missing-number', cat: 'bit-manipulation', n: 5,
    title: 'Missing Number', diff: 'Easy', pattern: 'XOR indexes with values', chapter: 'intro',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>A list of n <b>different</b> numbers is taken from 0, 1, 2, …, n. That range has n + 1 numbers, so exactly <b>one is missing</b>. Find it in O(n) time and O(1) extra memory.</p>
<p>Example: <code>[2, 0, 3]</code> (n = 3, range 0..3) → <b>1</b>.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            build: () => [
              { have: { arr: [2, 0, 3] }, range: { arr: [0, 1, 2, 3] }, msg: 'The list, and the full range 0..3.' },
              { have: { arr: [2, 0, 3], marks: { 0: 'dim', 1: 'dim', 2: 'dim' } }, range: { arr: [0, 1, 2, 3], marks: { 0: 'dim', 2: 'dim', 3: 'dim', 1: 'found' } }, msg: 'Cross off what we have: <b>1</b> is missing.' },
            ],
            view: (b) => stackedArrays(b, ['have', 'range']),
          });
        },
      },
      {
        title: 'The slow way: search for each number', tag: 'Idea',
        text: `<p>For k = 0, 1, …, n, scan the list to see if k is there. The first k not found is the answer.</p>
<p>That is <b>O(n²)</b>. Sorting first is O(n log n), and a hash set is O(n) time but O(n) memory.</p>`,
        visual(stage) {
          const arr = [4, 0, 1, 5, 2];
          DSA.scene(stage, {
            speed: 500,
            build() {
              const F = []; let steps = 0;
              for (let k = 0; k <= 5; k++) {
                let found = -1;
                for (let j = 0; j < arr.length; j++) { steps++; const hit = arr[j] === k; F.push({ arr, ptrs: { j }, marks: { [j]: hit ? 'done' : 'cmp' }, vars: { k, steps }, msg: `Looking for ${k}: is it ${arr[j]}? ${hit ? 'Yes!' : 'No.'}` }); if (hit) { found = j; break; } }
                if (found < 0) { F.push({ arr, vars: { k, steps }, msg: `${k} is nowhere in the list → it is missing. Took <b>${steps}</b> checks.` }); break; }
              }
              return F;
            },
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'The key idea: match indexes with values', tag: 'Analogy',
        text: `<p>Picture a coat check with tickets 0..n and coats labelled 0..n, but one coat is missing. Pair each ticket with its coat; the ticket left without a partner names the missing coat.</p>
<p><b>XOR</b> (<code>^</code>: 1 where bits differ) does the pairing for us: <code>a ^ a = 0</code>. XOR all indexes 0..n and all values together. Every present number appears twice and cancels; the missing one appears once and survives.</p>
<div class="tip">Another O(1)-memory way: the sum 0 + 1 + … + n is n(n+1)/2. Subtract the list's sum.</div>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1400,
            build: () => [
              { have: { arr: [2, 0, 3] }, range: { arr: [0, 1, 2, 3] }, msg: 'Values (top) and every number 0..n (bottom). XOR them all together.' },
              { have: { arr: [2, 0, 3], marks: { 1: 'dim' } }, range: { arr: [0, 1, 2, 3], marks: { 0: 'dim' } }, msg: '0 ^ 0 = 0: cancelled.' },
              { have: { arr: [2, 0, 3], marks: { 0: 'dim', 1: 'dim' } }, range: { arr: [0, 1, 2, 3], marks: { 0: 'dim', 2: 'dim' } }, msg: '2 ^ 2 = 0: cancelled.' },
              { have: { arr: [2, 0, 3], marks: { 0: 'dim', 1: 'dim', 2: 'dim' } }, range: { arr: [0, 1, 2, 3], marks: { 0: 'dim', 2: 'dim', 3: 'dim' } }, msg: '3 ^ 3 = 0: cancelled.' },
              { have: { arr: [2, 0, 3], marks: { 0: 'dim', 1: 'dim', 2: 'dim' } }, range: { arr: [0, 1, 2, 3], marks: { 0: 'dim', 2: 'dim', 3: 'dim', 1: 'found' } }, msg: 'Only <b>1</b> has no partner, so the XOR of everything is 1.' },
            ],
            view: (b) => stackedArrays(b, ['have', 'range']),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>Start with <code>x = n</code> (the index loop only reaches n − 1, so we add n by hand). Then for each i: <code>x ^= i ^ nums[i]</code>.</p>
<p>Watch the bits of x: numbers appear and later disappear when their partner arrives. Bits are shown with 4 boxes (numbers up to 15).</p>`,
        visual(stage) {
          V.player(stage, {
            code: MISS_CODE, codeTitle: 'missing_number.cpp',
            inputs: [{ name: 'nums', label: 'nums', value: '4, 0, 1, 5, 2' }],
            hint: 'n different numbers from 0..n (n up to 12), one missing.',
            parse: (v) => {
              const nums = V.parseNums(v.nums, { min: 1, max: 12, lo: 0, hi: 12 });
              const n = nums.length;
              if (new Set(nums).size !== n) throw new Error('Please do not repeat numbers here.');
              const big = nums.find((x) => x > n);
              if (big != null) throw new Error(`With ${n} numbers the range is 0..${n}, so ${big} is too big.`);
              return { nums };
            },
            build: (d) => missFrames(d.nums),
            view: (b) => arrBitsView(b),
            legend: [['active', 'current index'], ['cmp', 'bits of i'], ['purple', 'bits of nums[i]'], ['done', 'the answer']],
            random: () => { const n = 3 + Math.floor(Math.random() * 7); const all = Array.from({ length: n + 1 }, (_, k) => k); all.splice(Math.floor(Math.random() * (n + 1)), 1); return { nums: shuffle(all).join(', ') }; },
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'Time and extra space of the XOR solution?', options: ['O(n) time, O(1) space', 'O(n log n) time, O(1) space', 'O(n) time, O(n) space', 'O(n²) time, O(1) space'], answer: 0, why: 'One pass with a single variable.' },
          { q: 'Why does x start at n instead of 0?', options: ['Style only', 'Indexes go 0..n−1, so n would never be XORed in as an index', 'Because nums[0] might be 0', 'To avoid overflow'], answer: 1, why: 'Every number 0..n must be included once on the "index side"; the loop misses n.' },
          { q: 'Missing number in [1, 2, 0, 4]?', options: ['5', '3', '0', '4'], answer: 1, why: 'n = 4, range 0..4; 3 is absent.' },
        ],
      },
    ],
  });

  /* ===================== 6. Sum of Two Integers ===================== */
  const SUM_CODE = `
int getSum(int a, int b) {
    while (b != 0) {
        int carry = (unsigned)(a & b) << 1;  // both 1 → carry moves left
        a = a ^ b;                           // add without carrying
        b = carry;                           // next: add the carries
    }
    return a;
}`;
  function sumFrames(a0, b0) {
    const F = [];
    let a = a0, b = b0, loop = 0;
    const rows = (A, B, C, S, mA, mB, mC, mS) => [{ label: 'a', v: A, marks: mA }, { label: 'b', v: B, marks: mB }, { label: 'carry', v: C, marks: mC, line: true }, { label: 'a ^ b', v: S, marks: mS }];
    F.push({ rows: rows(a, b, null, null), vars: { a, b }, line: 2, msg: `Add <b>${a0} + ${b0}</b> without using + or −.` });
    while (b !== 0) {
      loop++;
      const both = {}; for (let i = 0; i < 8; i++) if (Math.floor(a / 2 ** i) % 2 && Math.floor(b / 2 ** i) % 2) both[i] = 'active';
      const carry = (a & b) << 1;
      const cm = {}; for (const i in both) cm[+i + 1] = 'swap';
      F.push({ rows: rows(a, b, carry, null, both, both, cm), vars: { a, b, carry }, line: [3, 2], msg: Object.keys(both).length ? `Columns where <b>both</b> a and b have a 1 make a carry (AND), and the carry moves one place left (<<): carry = <b>${carry}</b>.` : 'No column has two 1s, so there is no carry: carry = <b>0</b>.' });
      const s = a ^ b;
      const sm = {}; for (let i = 0; i < 8; i++) if (Math.floor(s / 2 ** i) % 2) sm[i] = 'done';
      F.push({ rows: rows(a, b, carry, s, {}, {}, cm, sm), vars: { a, b, carry, 'a ^ b': s }, line: 4, msg: `XOR adds each column on its own, ignoring carries (1+0 = 1, 1+1 = 0): a ^ b = <b>${s}</b>.` });
      a = s; b = carry;
      F.push({ rows: rows(a, b, null, null, {}, cm), vars: { a, b, loop }, line: 5, msg: b ? `Now we still need to add the carries: a = ${a}, b = ${b}. Go again.` : `a = ${a}, and no carries are left (b = 0).`, wait: 0.8 });
    }
    F.push({ rows: rows(a, 0, null, null, allMarks(8, 'done', a)), vars: { a }, line: 7, msg: `Done after ${loop} loop${loop === 1 ? '' : 's'}: ${a0} + ${b0} = <b>${a}</b>.` });
    return F;
  }

  DSA.problem({
    slug: 'sum-two-integers', cat: 'bit-manipulation', n: 6,
    title: 'Sum of Two Integers', diff: 'Medium', pattern: 'XOR = sum, AND << 1 = carry', chapter: 'intro',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>Return <b>a + b</b>, but you are <b>not allowed to use the + or − operators</b>. You have to build addition out of bit operations.</p>
<p>Example: a = 5, b = 3 → <b>8</b>.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            build: () => [
              { rows: [{ label: 'a', v: 5 }, { label: 'b', v: 3 }, { label: 'a + b', v: null, line: true }], msg: '5 = 0101 and 3 = 0011. No + allowed!' },
              { rows: [{ label: 'a', v: 5 }, { label: 'b', v: 3 }, { label: 'a + b', v: 8, line: true, hl: true, marks: { 3: 'done' } }], msg: 'We want <b>8</b> = 1000, using only bit tricks.' },
            ],
            view: (b) => bitView(b),
          });
        },
      },
      {
        title: 'The simple way: one column at a time', tag: 'Idea',
        text: `<p>Do it like on paper: go column by column from the right, keeping a carry, with a little table of cases (0+0, 0+1, 1+1, plus carry…).</p>
<p>It works, but you write 32 steps of fiddly logic. There is a neat way to add <b>all columns at once</b>.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1100,
            build() {
              const F = []; const A = 5, B = 3; let carry = 0, out = 0;
              for (let i = 0; i < 4; i++) {
                const x = Math.floor(A / 2 ** i) % 2, y = Math.floor(B / 2 ** i) % 2, s = x + y + carry;
                out += (s % 2) * 2 ** i; const c0 = carry; carry = s >= 2 ? 1 : 0;
                F.push({ rows: [{ label: 'a', v: A, marks: { [i]: 'active' } }, { label: 'b', v: B, marks: { [i]: 'active' } }, { label: 'answer', v: out, line: true, marks: { [i]: 'done' } }], vars: { column: i, carry }, msg: `Column ${i}: ${x} + ${y} + carry ${c0} = ${s} → write ${s % 2}, carry ${carry}.` });
              }
              F.push({ rows: [{ label: 'a', v: A }, { label: 'b', v: B }, { label: 'answer', v: out, line: true, hl: true }], vars: { carry }, msg: `Answer ${out}, one column at a time (32 columns for a real int).` });
              return F;
            },
            view: (b) => bitView(b),
          });
        },
      },
      {
        title: 'The key idea: split adding into two parts', tag: 'Analogy',
        text: `<p>Adding is really two jobs: write the column digit, and pass carries left.</p>
<ul><li><b>XOR</b> (<code>^</code>, 1 where bits differ) is adding every column but <b>forgetting the carries</b>: 1+1 gives 0.</li>
<li><b>AND</b> (<code>&amp;</code>, 1 where both are 1) finds the columns that <b>make a carry</b>. <b>Left shift</b> (<code>&lt;&lt; 1</code>) moves each carry one column left, where it belongs.</li></ul>
<p>Now add the carries to the partial sum: same trick again. Repeat until there are no carries.</p>`,
        visual(stage) {
          DSA.scene(stage, { speed: 1500, build: () => sumFrames(5, 3).map((f) => Object.assign({}, f, { line: undefined })), view: (b) => bitView(b) });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>While there are carries (<code>b != 0</code>):</p>
<ol><li><code>carry = (a &amp; b) &lt;&lt; 1</code></li><li><code>a = a ^ b</code> (sum without carries)</li><li><code>b = carry</code></li></ol>
<p>Each loop pushes carries further left, so it ends within 32 loops. (The <code>unsigned</code> cast keeps the shift well-defined for negative numbers too.) The demo uses 0–127 to fit 8 bits.</p>`,
        visual(stage) {
          V.player(stage, {
            code: SUM_CODE, codeTitle: 'sum_two_integers.cpp',
            inputs: [{ name: 'a', label: 'a', value: '27', small: true, numeric: true }, { name: 'b', label: 'b', value: '15', small: true, numeric: true }],
            parse: (v) => ({ a: V.parseInt1(v.a, 'a', 0, 127), b: V.parseInt1(v.b, 'b', 0, 127) }),
            build: (d) => sumFrames(d.a, d.b),
            view: (b) => bitView(b),
            legend: [['active', 'both 1 → carry'], ['swap', 'carry bits'], ['done', 'sum without carry']],
            random: () => ({ a: String(Math.floor(Math.random() * 128)), b: String(Math.floor(Math.random() * 128)) }),
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'For a = 6 (110) and b = 3 (011), what are a ^ b and (a & b) << 1?', options: ['5 and 4', '9 and 0', '3 and 6', '7 and 2'], answer: 0, why: '110 ^ 011 = 101 = 5; 110 & 011 = 010, shifted left = 100 = 4. Then 5 + 4 = 9.' },
          { q: 'When does the loop stop?', options: ['After exactly 32 loops', 'When the carry (b) becomes 0', 'When a becomes 0', 'When a equals b'], answer: 1, why: 'No carries left means the partial sum is the full sum.' },
          { q: 'Time complexity for 32-bit ints?', options: ['O(1): at most about 32 loops', 'O(a + b)', 'O(a · b)', 'O(log a · log b)'], answer: 0, why: 'Each loop moves the carries at least one place left, so it is bounded by the word size.' },
        ],
      },
    ],
  });

  /* ===================== 7. Reverse Integer ===================== */
  const RI_CODE = `
int reverse(int x) {
    int out = 0;
    while (x != 0) {
        int d = x % 10;      // last digit (negative if x < 0)
        x /= 10;             // drop it
        if (out > INT_MAX / 10 || (out == INT_MAX / 10 && d > 7)) return 0;
        if (out < INT_MIN / 10 || (out == INT_MIN / 10 && d < -8)) return 0;
        out = out * 10 + d;  // glue d onto the right of out
    }
    return out;
}`;
  const IMAX = 2147483647, IMIN = -2147483648;
  const digs = (v) => (v === 0 ? [] : String(v).split(''));
  function riFrames(x0) {
    const F = [];
    let x = x0, out = 0;
    const snap = (line, msg, xm, om, vars, wait) => F.push({ x: { arr: digs(x), marks: xm }, out: { arr: digs(out), marks: om }, vars: Object.assign({ x, out }, vars), line, msg, wait });
    const overflowEnd = (line) => { F.push({ x: { arr: digs(x) }, out: { arr: ['0'], marks: { 0: 'no' } }, vars: { x, out: 0 }, line, msg: `The reversed number does not fit in an int, so the answer is <b>0</b>.` }); return F; };
    snap(2, `Reverse the digits of <b>${x0}</b>. out starts at 0.`, {}, {});
    while (x !== 0) {
      const d = x % 10;
      const xa = digs(x);
      snap(4, `Pop the last digit: x % 10 = <b>${d}</b>.`, { [xa.length - 1]: 'active' }, {}, { d }, 0.8);
      x = Math.trunc(x / 10);
      snap(5, `Drop it from x: x / 10 = ${x}.`, {}, {}, { d }, 0.6);
      const lim = Math.trunc(IMAX / 10), limN = Math.trunc(IMIN / 10);
      if (out > lim || (out === lim && d > 7)) { snap(6, `out × 10 + ${d} would be bigger than INT_MAX (2147483647). That <b>overflows</b>, so return <b>0</b>.`, {}, Object.fromEntries(digs(out).map((_, k) => [k, 'no'])), { d }); return overflowEnd(6); }
      if (out < limN || (out === limN && d < -8)) { snap(7, `out × 10 + (${d}) would be smaller than INT_MIN (−2147483648). That <b>overflows</b>, so return <b>0</b>.`, {}, Object.fromEntries(digs(out).map((_, k) => [k, 'no'])), { d }); return overflowEnd(7); }
      out = out * 10 + d;
      const oa = digs(out);
      snap([8, 6, 7], `Safe to grow. out = out × 10 + ${d} = <b>${out}</b>.`, {}, { [oa.length - 1]: 'found' }, { d });
    }
    snap(10, `x is 0, all digits moved. Answer: <b>${out}</b>.`, {}, Object.fromEntries(digs(out).map((_, k) => [k, 'done'])));
    return F;
  }

  DSA.problem({
    slug: 'reverse-integer', cat: 'bit-manipulation', n: 7,
    title: 'Reverse Integer', diff: 'Medium', pattern: 'Pop digits, check overflow before pushing', chapter: 'intro',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>Given a 32-bit signed integer x, return it with its <b>digits reversed</b> (the sign stays). If the reversed number does not fit in a 32-bit int (−2147483648 … 2147483647), return <b>0</b>. Pretend you cannot use 64-bit numbers.</p>
<p>Examples: 482 → <b>284</b>. −560 → <b>−65</b>. 1000000009 → 9000000001 is too big → <b>0</b>.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            build: () => [
              { x: { arr: ['4', '8', '2'] }, out: { arr: [] }, msg: 'x = 482.' },
              { x: { arr: ['4', '8', '2'] }, out: { arr: ['2', '8', '4'], marks: { 0: 'done', 1: 'done', 2: 'done' } }, msg: 'Reversed: <b>284</b>.' },
              { x: { arr: ['-', '5', '6', '0'] }, out: { arr: ['-', '6', '5'], marks: { 1: 'done', 2: 'done' } }, msg: '−560 → −065 = <b>−65</b>. The sign stays, the leading zero disappears.' },
            ],
            view: (b) => stackedArrays(b, ['x', 'out'], 36),
          });
        },
      },
      {
        title: 'The easy way: strings and a bigger type', tag: 'Idea',
        text: `<p>Turn x into a string, reverse it, convert back into a <code>long long</code> (64-bit), and check whether it fits in an int.</p>
<p>That works, but it builds a string, and the rules say we must <b>not use 64-bit numbers</b>. So we need to detect overflow <b>before</b> it happens, using only ints.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1300,
            build: () => [
              { arr: ['1', '0', '0', '0', '0', '0', '0', '0', '0', '9'], msg: 'x = 1000000009 as a string.' },
              { arr: ['9', '0', '0', '0', '0', '0', '0', '0', '0', '1'], marks: { 0: 'cmp', 9: 'cmp' }, msg: 'Reversed: "9000000001".' },
              { arr: ['9', '0', '0', '0', '0', '0', '0', '0', '0', '1'], marks: Object.fromEntries([0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((k) => [k, 'no'])), msg: '9000000001 needs a 64-bit long long to even hold it. Not allowed here!' },
            ],
            view: (b) => V.arrayView(b, { noIdx: true }),
          });
        },
      },
      {
        title: 'The key idea: pop, check, push', tag: 'Analogy',
        text: `<p>Peel digits off the end of x (<code>x % 10</code>, then <code>x /= 10</code>) and glue each onto the end of out (<code>out = out * 10 + d</code>).</p>
<p>Like pouring water into a nearly full jar: <b>check before you pour</b>. out × 10 + d overflows if out is already bigger than INT_MAX / 10 = 214748364, or equal to it and d &gt; 7 (because INT_MAX ends in 7). Same idea on the negative side with −8.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1300,
            build: () => [
              { x: { arr: ['4', '5', '6'] }, out: { arr: [] }, msg: 'x = 456, out = 0.' },
              { x: { arr: ['4', '5'] }, out: { arr: ['6'], marks: { 0: 'found' } }, msg: 'Pop 6, push it: out = 0 × 10 + 6 = 6.' },
              { x: { arr: ['4'] }, out: { arr: ['6', '5'], marks: { 1: 'found' } }, msg: 'Pop 5: out = 6 × 10 + 5 = 65.' },
              { x: { arr: [] }, out: { arr: ['6', '5', '4'], marks: { 2: 'found' } }, msg: 'Pop 4: out = 65 × 10 + 4 = <b>654</b>. Before each push we check for overflow.' },
            ],
            view: (b) => stackedArrays(b, ['x', 'out'], 36),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>While x is not 0: pop its last digit d, check that <code>out * 10 + d</code> stays inside the int range, then push d onto out.</p>
<p>In C++, <code>%</code> and <code>/</code> keep the sign, so negative numbers work without special cases. Try <b>1999999999</b> to see the overflow check fire.</p>`,
        visual(stage) {
          V.player(stage, {
            code: RI_CODE, codeTitle: 'reverse_integer.cpp',
            inputs: [{ name: 'x', label: 'x', value: '-4170' }],
            hint: 'Any int from −2147483648 to 2147483647.',
            parse: (v) => ({ x: V.parseInt1(v.x, 'x', IMIN, IMAX) }),
            build: (d) => riFrames(d.x),
            view: (b) => stackedArrays(b, ['x', 'out'], 34),
            legend: [['active', 'digit being popped'], ['found', 'digit just pushed'], ['no', 'would overflow'], ['done', 'answer']],
            random: () => {
              if (Math.random() < 0.3) return { x: String((Math.random() < 0.5 ? -1 : 1) * (1000000000 + Math.floor(Math.random() * 999999999))) };
              const len = 1 + Math.floor(Math.random() * 7); let s = String(1 + Math.floor(Math.random() * 9)); for (let k = 1; k < len; k++) s += Math.floor(Math.random() * 10);
              return { x: (Math.random() < 0.3 ? '-' : '') + s };
            },
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'Time and extra space?', options: ['O(log |x|) time (one step per digit), O(1) space', 'O(x) time', 'O(1) time, O(n) space', 'O(n²) time'], answer: 0, why: 'A 32-bit int has at most 10 digits; we only keep a few ints.' },
          { q: 'In C++, what is −47 % 10?', options: ['3', '7', '−7', '−4'], answer: 2, why: 'C++ keeps the sign of the left side, so −47 % 10 = −7 and −47 / 10 = −4.' },
          { q: 'out = 214748364 and the next digit d = 9. What happens?', options: ['out becomes 2147483649', 'Return 0: it would overflow INT_MAX', 'Skip the digit', 'out becomes negative'], answer: 1, why: 'out equals INT_MAX / 10 and d > 7, so out × 10 + d would pass 2147483647.' },
        ],
      },
    ],
  });
})();
