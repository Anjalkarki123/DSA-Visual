/* Practice — Two pointers
   Each DSA.problem() is one small lesson: problem → slow way → key idea → watch it run → check yourself.
   Problem statements and explanations are written in our own words. */
(function () {
  const h = V.h;

  /* ---------- small helpers ---------- */
  const range = (a, b, cls, m = {}) => { for (let k = a; k <= b; k++) m[k] = cls; return m; };
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const tripStr = (res) => '[' + res.map((t) => '[' + t.join(', ') + ']').join(', ') + ']';

  // Bars with water, drawn in SVG (CSS variables, so dark mode works).
  // frame: hs (heights), marks {i: cls}, ptrs {name: i}, tank {l, r, level, text} (one box of water between two walls),
  //        water [amount per bar] (water sitting on top of each bar), lines {name: height} (dashed level lines)
  function waterView(box) {
    const W = 600, H = 260;
    const svg = V.s('svg', { class: 'sv', viewBox: `0 0 ${W} ${H}` });
    svg.style.maxWidth = '640px';
    box.appendChild(svg);
    const COL = { active: 'active', cmp: 'cmp', done: 'done', found: 'done', no: 'no', purple: 'purple', swap: 'swap' };
    return {
      update(f) {
        const hs = f.hs || [], n = Math.max(hs.length, 1);
        const maxH = Math.max(1, ...hs, ...Object.values(f.lines || {}));
        const top = 30, base = H - 66, unit = (base - top) / maxH;
        const slot = Math.min(56, (W - 20) / n), bw = slot * 0.72, x0 = (W - slot * n) / 2;
        const cx = (i) => x0 + slot * i + slot / 2;
        svg.innerHTML = '';
        const add = (tag, a) => svg.appendChild(V.s(tag, a));
        if (f.tank && f.tank.r > f.tank.l) {
          const { l, r, level } = f.tank;
          add('rect', { x: cx(l), y: base - level * unit, width: cx(r) - cx(l), height: level * unit, style: { fill: 'var(--c-cmp-soft)', stroke: 'var(--c-cmp)', strokeWidth: '1.5', strokeDasharray: '5 3' } });
          if (f.tank.text) add('text', { x: (cx(l) + cx(r)) / 2, y: base - (level * unit) / 2, style: { fontSize: '13px', fill: 'var(--c-cmp)' }, text: f.tank.text });
        }
        if (f.water) f.water.forEach((w, i) => {
          if (w > 0) add('rect', { x: cx(i) - slot / 2, y: base - (hs[i] + w) * unit, width: slot, height: w * unit, style: { fill: 'var(--c-cmp-soft)', stroke: 'var(--c-cmp)', strokeWidth: '1' } });
        });
        hs.forEach((v, i) => {
          const m = f.marks && f.marks[i];
          const c = m && COL[m];
          add('rect', { x: cx(i) - bw / 2, y: base - v * unit, width: bw, height: Math.max(v * unit, 2), rx: 3, style: { fill: c ? `var(--c-${c}-soft)` : 'var(--surface)', stroke: c ? `var(--c-${c})` : 'var(--line)', strokeWidth: c ? '2.5' : '2', opacity: m === 'dim' ? '0.35' : '1' } });
          add('text', { x: cx(i), y: base - v * unit - 10, style: { fontSize: '12px' }, text: String(v) });
          if (f.water && f.water[i] > 0) add('text', { x: cx(i), y: base - (v + f.water[i] / 2) * unit, style: { fontSize: '11px', fill: 'var(--c-cmp)' }, text: '+' + f.water[i] });
          add('text', { x: cx(i), y: base + 14, style: { fontSize: '11px', fill: 'var(--muted)', fontWeight: '400' }, text: String(i) });
        });
        add('line', { x1: x0 - 6, y1: base, x2: x0 + slot * n + 6, y2: base, style: { stroke: 'var(--muted)', strokeWidth: '1.5' } });
        for (const k in f.lines || {}) {
          const y = base - f.lines[k] * unit;
          add('line', { x1: x0 - 6, y1: y, x2: x0 + slot * n + 6, y2: y, style: { stroke: 'var(--c-purple)', strokeWidth: '1', strokeDasharray: '3 4', opacity: '0.7' } });
        }
        const cnt = {};
        for (const k in f.ptrs || {}) {
          const i = f.ptrs[k];
          if (i == null || i < 0 || i >= hs.length) continue;
          const row = cnt[i] || 0; cnt[i] = row + 1;
          add('text', { x: cx(i), y: base + 34 + row * 16, style: { fontSize: '12px', fill: k[0] === 'l' ? 'var(--c-active)' : 'var(--c-purple)' }, text: '▲ ' + k });
        }
      },
    };
  }
  function parseHeights(str) {
    return V.parseNums(str, { min: 2, max: 12, lo: 0, hi: 9 });
  }

  /* ===================== 1. Valid Palindrome ===================== */
  const PAL_CODE = `
bool isPalindrome(string s) {
    int l = 0, r = s.size() - 1;
    while (l < r) {
        if (!isalnum(s[l])) { l++; continue; }   // skip spaces, commas...
        if (!isalnum(s[r])) { r--; continue; }
        if (tolower(s[l]) != tolower(s[r]))
            return false;                        // the two ends differ
        l++; r--;                                // both match: move inward
    }
    return true;
}`;
  const isAlnum = (c) => /[a-z0-9]/i.test(c);
  const shown = (c) => (c === ' ' ? '␣' : c);
  function palFrames(s) {
    const F = [], A = s.split('').map(shown), m = {};
    let l = 0, r = s.length - 1;
    const snap = (extra) => Object.assign({}, m, extra || {});
    F.push({ arr: A, ptrs: { l, r }, marks: snap(), vars: { l, r }, line: 2, msg: 'Put <b>l</b> at the first character and <b>r</b> at the last.' });
    while (l < r) {
      if (!isAlnum(s[l])) {
        m[l] = 'dim';
        F.push({ arr: A, ptrs: { l, r }, marks: snap(), vars: { l, r }, line: 4, msg: `'${shown(s[l])}' is not a letter or digit. Skip it: <b>l++</b>.`, wait: 0.7 });
        l++; continue;
      }
      if (!isAlnum(s[r])) {
        m[r] = 'dim';
        F.push({ arr: A, ptrs: { l, r }, marks: snap(), vars: { l, r }, line: 5, msg: `'${shown(s[r])}' is not a letter or digit. Skip it: <b>r--</b>.`, wait: 0.7 });
        r--; continue;
      }
      const a = s[l].toLowerCase(), b = s[r].toLowerCase();
      if (a !== b) {
        F.push({ arr: A, ptrs: { l, r }, marks: snap({ [l]: 'no', [r]: 'no' }), vars: { l, r, 's[l]': `'${s[l]}'`, 's[r]': `'${s[r]}'` }, line: [7, 6], msg: `'${a}' and '${b}' are different, so it is not a palindrome. Return <b>false</b>.` });
        return F;
      }
      F.push({ arr: A, ptrs: { l, r }, marks: snap({ [l]: 'cmp', [r]: 'cmp' }), vars: { l, r, 's[l]': `'${s[l]}'`, 's[r]': `'${s[r]}'` }, line: 6, msg: `Compare '${s[l]}' and '${s[r]}' (ignoring case): <b>same</b>.` });
      m[l] = 'done'; m[r] = 'done';
      F.push({ arr: A, ptrs: { l: l + 1, r: r - 1 }, marks: snap(), vars: { l: l + 1, r: r - 1 }, line: 8, msg: 'Both ends match. Move both pointers inward.', wait: 0.7 });
      l++; r--;
    }
    if (l === r && isAlnum(s[l])) m[l] = 'done';
    F.push({ arr: A, marks: snap(), vars: { l, r }, line: 10, msg: 'The pointers met without finding a mismatch. Return <b>true</b>.' });
    return F;
  }
  function parsePhrase(str) {
    const s = String(str);
    if (!s.trim()) throw new Error('Please type a word or a short phrase.');
    if (s.length > 18) throw new Error('Please keep it to at most 18 characters so it fits on screen.');
    if (!/^[\x20-\x7e]+$/.test(s)) throw new Error('Please use plain keyboard characters (letters, digits, spaces, punctuation).');
    return s;
  }

  DSA.problem({
    slug: 'valid-palindrome', cat: 'two-pointers', n: 1,
    title: 'Valid Palindrome', diff: 'Easy', pattern: 'Two pointers from both ends', chapter: 'arrays',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>You get a piece of text. Throw away everything that is <b>not a letter or digit</b> and treat upper and lower case as the same. Does what is left read the <b>same forwards and backwards</b>?</p>
<p>Example: <code>"Top spot!"</code> → "topspot" → <b>true</b>. <code>"Hello"</code> → <b>false</b>.</p>`,
        visual(stage) {
          const A = 'Top spot!'.split('').map(shown);
          DSA.scene(stage, {
            build: () => [
              { arr: A, msg: 'The text "Top spot!".' },
              { arr: A, marks: { 3: 'dim', 8: 'dim' }, msg: 'Ignore the space and the "!".' },
              { arr: A, marks: { 3: 'dim', 8: 'dim', 0: 'cmp', 7: 'cmp', 1: 'purple', 6: 'purple', 2: 'active', 5: 'active', 4: 'done' }, msg: 'T↔t, o↔o, p↔p, with s in the middle: it reads the same both ways → <b>true</b>.' },
            ],
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'The simple way: clean, reverse, compare', tag: 'Idea',
        text: `<p>Build a new string with only the lowercase letters and digits. Make a reversed copy. Compare the two.</p>
<p>That is <b>O(n)</b> time, which is fine, but it uses <b>O(n) extra memory</b> for the copies. Interviewers usually ask: can you do it with O(1) extra space?</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1500,
            build: () => [
              { arr: 'Top spot!'.split('').map(shown), msg: 'Start with "Top spot!".' },
              { arr: 'topspot'.split(''), marks: range(0, 6, 'cmp'), msg: 'Copy 1: only letters, lowercase → "topspot".' },
              { arr: 'topspot'.split('').reverse(), marks: range(0, 6, 'purple'), msg: 'Copy 2: reversed → "topspot".' },
              { arr: 'topspot'.split(''), marks: range(0, 6, 'done'), msg: 'They are equal → true. Correct, but we built <b>two extra strings</b>.' },
            ],
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'The key idea: read from both ends', tag: 'Analogy',
        text: `<p>Imagine two friends reading the text, one starting at the <b>front</b> and one at the <b>back</b>, walking toward each other. Each skips anything that is not a letter or digit. At every stop they compare their letters.</p>
<p>If they ever disagree → false. If they meet in the middle → true. Only two index variables: <b>O(1)</b> extra space, <b>O(n)</b> time.</p>`,
        visual(stage) {
          const s = 'No, on!', A = s.split('').map(shown);
          DSA.scene(stage, {
            speed: 1300,
            build: () => [
              { arr: A, ptrs: { l: 0, r: 6 }, msg: 'l at the front, r at the back.' },
              { arr: A, ptrs: { l: 0, r: 6 }, marks: { 6: 'dim' }, msg: '"!" is not a letter: r skips it.' },
              { arr: A, ptrs: { l: 0, r: 5 }, marks: { 6: 'dim', 0: 'cmp', 5: 'cmp' }, msg: '"N" vs "n": same (ignoring case).' },
              { arr: A, ptrs: { l: 1, r: 4 }, marks: { 6: 'dim', 0: 'done', 5: 'done', 1: 'cmp', 4: 'cmp' }, msg: '"o" vs "o": same.' },
              { arr: A, ptrs: { l: 2, r: 3 }, marks: { 6: 'dim', 0: 'done', 5: 'done', 1: 'done', 4: 'done', 2: 'dim', 3: 'dim' }, msg: 'Only "," and a space are left: they get skipped and the pointers meet → <b>true</b>.' },
            ],
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>While <code>l &lt; r</code>:</p>
<ol><li>Skip non-letters/digits on either side.</li><li>Compare the two characters (lowercase). Different → false.</li><li>Same → move both inward.</li></ol>
<p>Spaces are drawn as ␣.</p>`,
        visual(stage) {
          V.player(stage, {
            code: PAL_CODE, codeTitle: 'valid_palindrome.cpp',
            inputs: [{ name: 's', label: 's', value: 'Taco, cat!' }],
            parse: (v) => ({ s: parsePhrase(v.s) }),
            build: (d) => palFrames(d.s),
            view: (b) => V.arrayView(b),
            legend: [['cmp', 'being compared'], ['done', 'matched'], ['dim', 'skipped'], ['no', 'mismatch']],
            random: () => {
              const abc = 'abcdeilmnorst';
              const half = Array.from({ length: 3 + Math.floor(Math.random() * 2) }, () => abc[Math.floor(Math.random() * abc.length)]);
              let chars = half.concat(Math.random() < 0.5 ? [abc[Math.floor(Math.random() * abc.length)]] : [], half.slice().reverse());
              if (Math.random() < 0.35) chars[Math.floor(Math.random() * chars.length)] = 'x';
              chars = chars.map((c) => (Math.random() < 0.25 ? c.toUpperCase() : c));
              const out = [];
              chars.forEach((c) => { out.push(c); if (Math.random() < 0.25) out.push([' ', ',', '!', '.'][Math.floor(Math.random() * 4)]); });
              return { s: out.join('').slice(0, 18) };
            },
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'Is "Ab, 1 ba" a valid palindrome under these rules?', options: ['Yes', 'No', 'Only if digits are removed', 'It depends on the language'], answer: 0, why: 'Keeping letters and digits in lowercase gives "ab1ba", which reads the same both ways.' },
          { q: 'What are the time and extra space of the two-pointer solution?', options: ['O(n) time, O(n) space', 'O(n) time, O(1) space', 'O(n²) time, O(1) space', 'O(log n) time, O(1) space'], answer: 1, why: 'Each pointer moves at most n steps in total, and we only store two indexes.' },
          { q: 'Why is the loop condition l < r and not l <= r?', options: ['To avoid a crash', 'When l == r it is the middle character, which always matches itself', 'It makes the code faster', 'No reason'], answer: 1, why: 'A single middle character has nothing to compare against, so we can stop once the pointers meet.' },
        ],
      },
    ],
  });

  /* ===================== 2. Two Sum II (sorted input) ===================== */
  const TS2_CODE = `
vector<int> twoSum(vector<int>& nums, int target) {
    int l = 0, r = nums.size() - 1;
    while (l < r) {
        int sum = nums[l] + nums[r];
        if (sum == target) return {l + 1, r + 1};  // 1-based positions
        if (sum < target) l++;     // too small: use a bigger left number
        else r--;                  // too big: use a smaller right number
    }
    return {};                     // no pair adds up to target
}`;
  function ts2Frames(nums, t) {
    const F = [];
    let l = 0, r = nums.length - 1;
    const out = () => Object.assign(range(0, l - 1, 'dim'), range(r + 1, nums.length - 1, 'dim'));
    F.push({ arr: nums, ptrs: { l, r }, marks: out(), vars: { target: t, l, r }, line: 2, msg: `The list is sorted. Start with the <b>smallest</b> (l) and the <b>biggest</b> (r) number.` });
    while (l < r) {
      const sum = nums[l] + nums[r];
      if (sum === t) {
        F.push({ arr: nums, ptrs: { l, r }, marks: Object.assign(out(), { [l]: 'found', [r]: 'found' }), vars: { target: t, l, r, sum }, line: [5, 4], msg: `${nums[l]} + ${nums[r]} = ${sum} = target! Return the 1-based positions <b>[${l + 1}, ${r + 1}]</b>.` });
        return F;
      }
      const small = sum < t;
      F.push({ arr: nums, ptrs: { l, r }, marks: Object.assign(out(), { [l]: 'cmp', [r]: 'cmp' }), vars: { target: t, l, r, sum }, line: [small ? 6 : 7, 4],
        msg: small ? `${nums[l]} + ${nums[r]} = ${sum} is <b>too small</b>. Nothing pairs with ${nums[l]}: even the biggest number was not enough. Move <b>l right</b>.` : `${nums[l]} + ${nums[r]} = ${sum} is <b>too big</b>. Nothing pairs with ${nums[r]}: even the smallest number is too much. Move <b>r left</b>.` });
      if (small) l++; else r--;
    }
    F.push({ arr: nums, marks: range(0, nums.length - 1, 'dim'), vars: { target: t }, line: 9, msg: 'The pointers met. <b>No pair</b> adds up to the target.' });
    return F;
  }

  DSA.problem({
    slug: 'two-sum-ii', cat: 'two-pointers', n: 2,
    title: 'Two Sum II (sorted input)', diff: 'Medium', pattern: 'Two pointers on a sorted array', chapter: 'arrays',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>You get a list sorted from <b>small to big</b> and a <b>target</b>. Find two different positions whose numbers add up to the target, and return them <b>counting from 1</b>. Use only <b>O(1) extra memory</b>.</p>
<p>Example: <code>[1, 3, 4, 6, 9]</code>, target 13 → <b>[3, 5]</b>, because 4 + 9 = 13.</p>`,
        visual(stage) {
          const A = [1, 3, 4, 6, 9];
          DSA.scene(stage, {
            build: () => [
              { arr: A, msg: 'Sorted list, target <b>13</b>.' },
              { arr: A, marks: { 2: 'found', 4: 'found' }, labels: { 2: ['pos 3', 'yes'], 4: ['pos 5', 'yes'] }, msg: '4 + 9 = 13. Positions counted from 1: <b>[3, 5]</b>.' },
            ],
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'The slow way: try every pair', tag: 'Idea',
        text: `<p>Check every pair (i, j): <b>O(n²)</b> time. A hash map (like plain Two Sum) gets O(n) time, but needs <b>O(n) extra memory</b>, which this problem does not allow.</p>
<p>Neither idea uses the most useful fact we have: the list is <b>sorted</b>.</p>`,
        visual(stage) {
          const A = [1, 3, 4, 6, 9], t = 13;
          DSA.scene(stage, {
            speed: 600,
            build() {
              const F = []; let c = 0;
              for (let i = 0; i < A.length; i++) for (let j = i + 1; j < A.length; j++) {
                c++;
                const ok = A[i] + A[j] === t;
                F.push({ arr: A, ptrs: { i, j }, marks: { [i]: ok ? 'found' : 'cmp', [j]: ok ? 'found' : 'cmp' }, vars: { target: t, tries: c }, msg: `${A[i]} + ${A[j]} = ${A[i] + A[j]}${ok ? ' = target!' : ''}` });
                if (ok) return F;
              }
              return F;
            },
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'The key idea: squeeze from both ends', tag: 'Analogy',
        text: `<p>Put one finger on the smallest number and one on the biggest. Add them.</p>
<ul><li><b>Too small?</b> The left number is useless: even with the biggest partner it falls short. Move the left finger right (bigger).</li>
<li><b>Too big?</b> The right number is useless. Move the right finger left (smaller).</li></ul>
<p>Every step throws away one number for good, so it takes at most n steps: <b>O(n)</b> time, <b>O(1)</b> space.</p>`,
        visual(stage) {
          const A = [1, 3, 4, 6, 9];
          DSA.scene(stage, {
            speed: 1500,
            build: () => [
              { arr: A, ptrs: { l: 0, r: 4 }, marks: { 0: 'cmp', 4: 'cmp' }, msg: '1 + 9 = 10 < 13: too small. 1 cannot be in the answer → move l.' },
              { arr: A, ptrs: { l: 1, r: 4 }, marks: { 0: 'dim', 1: 'cmp', 4: 'cmp' }, msg: '3 + 9 = 12 < 13: still too small → move l.' },
              { arr: A, ptrs: { l: 2, r: 4 }, marks: { 0: 'dim', 1: 'dim', 2: 'found', 4: 'found' }, msg: '4 + 9 = 13: <b>found</b> in 3 steps.' },
            ],
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>While <code>l &lt; r</code>, add <code>nums[l] + nums[r]</code>:</p>
<ol><li>Equal to target → return <code>{l + 1, r + 1}</code>.</li><li>Too small → <code>l++</code>.</li><li>Too big → <code>r--</code>.</li></ol>
<p>Grey numbers have been ruled out for good. The list must be sorted.</p>`,
        visual(stage) {
          V.player(stage, {
            code: TS2_CODE, codeTitle: 'two_sum_sorted.cpp',
            inputs: [{ name: 'nums', label: 'nums (sorted)', value: '1, 3, 4, 6, 9, 12, 15' }, { name: 't', label: 'target', value: '15', small: true }],
            parse: (v) => {
              const nums = V.parseNums(v.nums, { min: 2, max: 12 });
              for (let k = 1; k < nums.length; k++) if (nums[k] < nums[k - 1]) throw new Error('This problem needs a sorted list (small to big). Try: ' + nums.slice().sort((a, b) => a - b).join(', '));
              return { nums, t: V.parseInt1(v.t, 'the target') };
            },
            build: (d) => ts2Frames(d.nums, d.t),
            view: (b) => V.arrayView(b),
            legend: [['cmp', 'l and r'], ['dim', 'ruled out'], ['found', 'the pair']],
            random: () => {
              const a = V.randInts(8, 1, 30).sort((x, y) => x - y);
              const i = Math.floor(Math.random() * 4), j = 4 + Math.floor(Math.random() * 4);
              return { nums: a.join(', '), t: String(a[i] + a[j]) };
            },
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'nums = [2, 5, 7, 12], target 14. After checking 2 + 12 = 14…', options: ['We move r', 'We move l', 'We found the answer [1, 4]', 'We move both'], answer: 2, why: '2 + 12 is exactly 14, so we return the 1-based positions [1, 4].' },
          { q: 'Why is it safe to move l when the sum is too small?', options: ['Because l is always smaller than r', 'nums[l] plus the largest remaining number is still too small, so nums[l] can never be in the answer', 'Because the list has no duplicates', 'It is not always safe'], answer: 1, why: 'nums[r] is the largest number still in play. If even that is not enough for nums[l], no partner for nums[l] exists.' },
          { q: 'Time and extra space?', options: ['O(n log n), O(1)', 'O(n), O(n)', 'O(n), O(1)', 'O(n²), O(1)'], answer: 2, why: 'Each step moves one pointer inward, so at most n steps, with just two index variables.' },
        ],
      },
    ],
  });

  /* ===================== 3. 3Sum ===================== */
  const THREE_CODE = `
vector<vector<int>> threeSum(vector<int>& nums) {
    sort(nums.begin(), nums.end());
    vector<vector<int>> res;
    for (int i = 0; i < nums.size(); i++) {
        if (i > 0 && nums[i] == nums[i - 1]) continue;  // same first number
        int l = i + 1, r = nums.size() - 1;
        while (l < r) {
            int sum = nums[i] + nums[l] + nums[r];
            if (sum < 0) l++;              // need bigger
            else if (sum > 0) r--;         // need smaller
            else {
                res.push_back({nums[i], nums[l], nums[r]});
                l++; r--;
                while (l < r && nums[l] == nums[l - 1]) l++;  // skip repeats
            }
        }
    }
    return res;
}`;
  function threeFrames(orig) {
    const F = [], n = orig.length;
    const idx = orig.map((v, k) => ({ v, id: 'c' + k }));
    F.push({ arr: orig, ids: idx.map((x) => x.id), vars: { res: '[]' }, line: 1, msg: 'Find every group of three numbers that adds up to <b>0</b>, with no repeated groups.' });
    const sorted = idx.slice().sort((a, b) => a.v - b.v);
    const A = sorted.map((x) => x.v), ids = sorted.map((x) => x.id);
    F.push({ arr: A, ids, vars: { res: '[]' }, line: 2, msg: 'First <b>sort</b>. Now equal numbers sit side by side, and we can use two pointers.' });
    const res = [];
    for (let i = 0; i < n; i++) {
      const base = range(0, i - 1, 'dim');
      if (i > 0 && A[i] === A[i - 1]) {
        F.push({ arr: A, ids, ptrs: { i }, marks: Object.assign({}, base, { [i]: 'no' }), vars: { i, res: tripStr(res) }, line: 5, msg: `nums[${i}] = ${A[i]} is the same as the number before it. Any group starting with ${A[i]} was already found. <b>Skip</b>.`, wait: 0.8 });
        continue;
      }
      let l = i + 1, r = n - 1;
      if (l >= r) break;
      F.push({ arr: A, ids, ptrs: { i, l, r }, marks: Object.assign({}, base, { [i]: 'active' }), vars: { i, 'nums[i]': A[i], res: tripStr(res) }, line: 6, msg: `Fix <b>${A[i]}</b> as the first number. Now find two numbers to its right that add up to <b>${-A[i]}</b>.` });
      while (l < r) {
        const sum = A[i] + A[l] + A[r];
        const m = Object.assign({}, base, { [i]: 'active', [l]: 'cmp', [r]: 'cmp' });
        if (sum < 0) {
          F.push({ arr: A, ids, ptrs: { i, l, r }, marks: m, vars: { i, l, r, sum, res: tripStr(res) }, line: [9, 8], msg: `${A[i]} + ${A[l]} + ${A[r]} = ${sum} < 0. Too small → <b>l++</b>.` });
          l++;
        } else if (sum > 0) {
          F.push({ arr: A, ids, ptrs: { i, l, r }, marks: m, vars: { i, l, r, sum, res: tripStr(res) }, line: [10, 8], msg: `${A[i]} + ${A[l]} + ${A[r]} = ${sum} > 0. Too big → <b>r--</b>.` });
          r--;
        } else {
          res.push([A[i], A[l], A[r]]);
          F.push({ arr: A, ids, ptrs: { i, l, r }, marks: Object.assign({}, base, { [i]: 'found', [l]: 'found', [r]: 'found' }), vars: { i, l, r, sum, res: tripStr(res) }, line: [12, 8], msg: `${A[i]} + ${A[l]} + ${A[r]} = <b>0</b>! Save [${A[i]}, ${A[l]}, ${A[r]}].` });
          l++; r--;
          let skipped = 0;
          while (l < r && A[l] === A[l - 1]) { l++; skipped++; }
          if (skipped) F.push({ arr: A, ids, ptrs: { i, l, r }, marks: Object.assign({}, base, { [i]: 'active' }, range(l - skipped, l - 1, 'no')), vars: { i, l, r, res: tripStr(res) }, line: 14, msg: `Move both pointers in, and skip ${skipped} more copy${skipped > 1 ? ' copies' : ''} of ${A[l - 1]} so the same group is not saved twice.`, wait: 0.8 });
        }
      }
    }
    F.push({ arr: A, ids, marks: {}, vars: { res: tripStr(res) }, line: 18, msg: res.length ? `Done. <b>${res.length}</b> group${res.length > 1 ? 's' : ''}: ${tripStr(res)}.` : 'Done. <b>No</b> three numbers add up to 0: return [].' });
    return F;
  }

  DSA.problem({
    slug: 'three-sum', cat: 'two-pointers', n: 3,
    title: '3Sum', diff: 'Medium', pattern: 'Sort + fix one + two pointers', chapter: 'sorting',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>You get a list of numbers. Find <b>every group of three</b> (at three different positions) whose sum is <b>0</b>. Each group of values should appear only <b>once</b> in the answer.</p>
<p>Example: <code>[1, -2, 2, 0, -1, 1]</code> → <b>[-2, 0, 2], [-2, 1, 1], [-1, 0, 1]</b>.</p>`,
        visual(stage) {
          const A = [1, -2, 2, 0, -1, 1];
          DSA.scene(stage, {
            build: () => [
              { arr: A, msg: 'Which triples add up to 0?' },
              { arr: A, marks: { 1: 'found', 3: 'found', 2: 'found' }, msg: '−2 + 0 + 2 = 0.' },
              { arr: A, marks: { 1: 'found', 0: 'found', 5: 'found' }, msg: '−2 + 1 + 1 = 0.' },
              { arr: A, marks: { 4: 'found', 3: 'found', 0: 'found' }, msg: '−1 + 0 + 1 = 0. (Using the other 1 gives the same values, so it does not count again.)' },
            ],
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'The slow way: three loops', tag: 'Idea',
        text: `<p>Try every triple with three nested loops, and put each sorted triple into a set to remove repeats.</p>
<p>That is <b>O(n³)</b>: 1,000 numbers means about 166 million triples. Too slow.</p>`,
        visual(stage) {
          const A = [1, -2, 2, 0, -1];
          DSA.scene(stage, {
            speed: 450,
            build() {
              const F = []; let c = 0;
              for (let i = 0; i < A.length; i++) for (let j = i + 1; j < A.length; j++) for (let k = j + 1; k < A.length; k++) {
                c++;
                const ok = A[i] + A[j] + A[k] === 0;
                F.push({ arr: A, ptrs: { i, j, k }, marks: { [i]: ok ? 'found' : 'cmp', [j]: ok ? 'found' : 'cmp', [k]: ok ? 'found' : 'cmp' }, vars: { tries: c }, msg: `${A[i]} + ${A[j]} + ${A[k]} = ${A[i] + A[j] + A[k]}${ok ? ' ✓' : ''}` });
              }
              F.push({ arr: A, vars: { tries: c }, msg: `${c} triples for only 5 numbers. It grows like <b>n³</b>.` });
              return F;
            },
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'The key idea: fix one, then Two Sum II', tag: 'Analogy',
        text: `<p><b>Sort</b> the list. Then pick the first number <code>nums[i]</code> and keep it fixed. Now you need two numbers to its right that add up to <code>−nums[i]</code>, which is exactly <b>Two Sum II</b> on a sorted list: squeeze with l and r.</p>
<p>To avoid repeated groups, <b>skip a number that equals its neighbour</b> (for i, and for l after a hit). n choices of i × O(n) squeeze = <b>O(n²)</b>.</p>`,
        visual(stage) {
          const A = [-2, -1, 0, 1, 1, 2];
          DSA.scene(stage, {
            speed: 1500,
            build: () => [
              { arr: A, msg: 'Sorted: [−2, −1, 0, 1, 1, 2].' },
              { arr: A, ptrs: { i: 0, l: 1, r: 5 }, marks: { 0: 'active', 1: 'cmp', 5: 'cmp' }, msg: 'Fix −2. We need two numbers on the right that sum to <b>2</b>. −1 + 2 = 1: too small → l++.' },
              { arr: A, ptrs: { i: 0, l: 2, r: 5 }, marks: { 0: 'found', 2: 'found', 5: 'found' }, msg: '0 + 2 = 2 ✓ → [−2, 0, 2].' },
              { arr: A, ptrs: { i: 0, l: 3, r: 4 }, marks: { 0: 'found', 3: 'found', 4: 'found' }, msg: '1 + 1 = 2 ✓ → [−2, 1, 1]. Then fix −1 and repeat, and so on.' },
            ],
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<ol><li>Sort.</li><li>For each i (skipping repeats): l = i + 1, r = end.</li><li>Sum too small → l++. Too big → r--. Zero → save it, move both, skip repeated l values.</li></ol>
<p>Try a list with lots of repeats, like <code>0, 0, 0, 0</code>.</p>`,
        visual(stage) {
          V.player(stage, {
            code: THREE_CODE, codeTitle: 'three_sum.cpp',
            inputs: [{ name: 'nums', label: 'nums', value: '-1, 2, -4, 0, 1, -1, 3' }],
            parse: (v) => ({ nums: V.parseNums(v.nums, { min: 3, max: 10, lo: -9, hi: 9 }) }),
            build: (d) => threeFrames(d.nums),
            view: (b) => V.arrayView(b),
            legend: [['active', 'fixed nums[i]'], ['cmp', 'l and r'], ['found', 'sums to 0'], ['no', 'skipped repeat']],
            random: () => ({ nums: V.randInts(8, -5, 5).join(', ') }),
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'Why do we sort first?', options: ['So the output is sorted', 'So two pointers can move by "too small / too big", and equal numbers sit together for easy skipping', 'Sorting is required by C++', 'To remove negative numbers'], answer: 1, why: 'Sorting makes the squeeze logic work and puts duplicates side by side so we can skip them.' },
          { q: 'What is the time complexity?', options: ['O(n log n)', 'O(n²)', 'O(n³)', 'O(n)'], answer: 1, why: 'Sorting is O(n log n), then for each i the l/r squeeze is O(n): O(n²) in total.' },
          { q: 'For sorted [-1, -1, 0, 1], what happens at i = 1?', options: ['We find [-1, 0, 1] again', 'It is skipped because nums[1] == nums[0]', 'The loop ends', 'We fix 0'], answer: 1, why: 'Every group starting with −1 was already found at i = 0, so i = 1 is skipped to avoid a repeat.' },
        ],
      },
    ],
  });

  /* ===================== 4. Container With Most Water ===================== */
  const CONT_CODE = `
int maxArea(vector<int>& h) {
    int l = 0, r = h.size() - 1, best = 0;
    while (l < r) {
        int area = min(h[l], h[r]) * (r - l);  // shorter wall sets the height
        best = max(best, area);
        if (h[l] < h[r]) l++;                 // move the shorter wall
        else r--;
    }
    return best;
}`;
  function contFrames(hs) {
    const F = [];
    let l = 0, r = hs.length - 1, best = 0, bl = 0, br = hs.length - 1;
    const out = () => Object.assign(range(0, l - 1, 'dim'), range(r + 1, hs.length - 1, 'dim'));
    F.push({ hs, ptrs: { l, r }, marks: out(), vars: { l, r, best }, line: 2, msg: 'Start with the <b>widest</b> container: the first and the last wall.' });
    while (l < r) {
      const level = Math.min(hs[l], hs[r]), area = level * (r - l);
      const better = area > best;
      if (better) { best = area; bl = l; br = r; }
      F.push({ hs, ptrs: { l, r }, marks: Object.assign(out(), { [l]: 'active', [r]: 'purple' }), tank: { l, r, level, text: String(area) }, vars: { l, r, area, best }, line: [4, 5], msg: `Height = shorter wall = min(${hs[l]}, ${hs[r]}) = ${level}. Width = ${r} − ${l} = ${r - l}. Area = <b>${area}</b>. ${better ? 'New best!' : `best stays ${best}.`}` });
      const left = hs[l] < hs[r];
      F.push({ hs, ptrs: { l, r }, marks: Object.assign(out(), { [left ? l : r]: 'no' }), tank: { l, r, level }, vars: { l, r, area, best }, line: left ? 6 : 7, msg: `${left ? `Left wall (${hs[l]})` : `Right wall (${hs[r]})`} is ${hs[l] === hs[r] ? 'not taller' : 'shorter'}. Keeping it can never beat ${area}: any narrower box would still be stuck at height ≤ ${left ? hs[l] : hs[r]}. Move it ${left ? '<b>right</b>' : '<b>left</b>'}.`, wait: 0.9 });
      if (left) l++; else r--;
    }
    F.push({ hs, marks: { [bl]: 'found', [br]: 'found' }, tank: { l: bl, r: br, level: Math.min(hs[bl], hs[br]), text: String(best) }, vars: { best }, line: 9, msg: `The pointers met. The biggest container uses walls ${bl} and ${br}: return <b>${best}</b>.` });
    return F;
  }

  DSA.problem({
    slug: 'container-most-water', cat: 'two-pointers', n: 4,
    title: 'Container With Most Water', diff: 'Medium', pattern: 'Two pointers: move the shorter side', chapter: 'arrays',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>You get a row of walls with heights <code>h[i]</code>. Pick <b>two walls</b>; together with the floor they hold water. The water level is set by the <b>shorter wall</b>, and the width is the distance between them.</p>
<p>Find the <b>largest amount of water</b> (height × width). Example: <code>[2, 7, 3, 5, 6, 1]</code> → <b>18</b> (walls 1 and 4: min(7, 6) × 3).</p>`,
        visual(stage) {
          const H = [2, 7, 3, 5, 6, 1];
          DSA.scene(stage, {
            speed: 1600,
            build: () => [
              { hs: H, msg: 'Six walls.' },
              { hs: H, marks: { 0: 'active', 5: 'purple' }, tank: { l: 0, r: 5, level: 1, text: '5' }, msg: 'Walls 0 and 5: height min(2, 1) = 1, width 5 → 5.' },
              { hs: H, marks: { 1: 'active', 3: 'purple' }, tank: { l: 1, r: 3, level: 5, text: '10' }, msg: 'Walls 1 and 3: min(7, 5) × 2 = 10.' },
              { hs: H, marks: { 1: 'found', 4: 'found' }, tank: { l: 1, r: 4, level: 6, text: '18' }, msg: 'Walls 1 and 4: min(7, 6) × 3 = <b>18</b>, the best.' },
            ],
            view: waterView,
          });
        },
      },
      {
        title: 'The slow way: try every pair of walls', tag: 'Idea',
        text: `<p>Compute the water for every pair (l, r) and keep the best. There are about n²/2 pairs, so this is <b>O(n²)</b>.</p>`,
        visual(stage) {
          const H = [2, 7, 3, 5, 6];
          DSA.scene(stage, {
            speed: 550,
            build() {
              const F = []; let best = 0, c = 0;
              for (let l = 0; l < H.length; l++) for (let r = l + 1; r < H.length; r++) {
                c++;
                const lv = Math.min(H[l], H[r]), a = lv * (r - l);
                best = Math.max(best, a);
                F.push({ hs: H, marks: { [l]: 'active', [r]: 'purple' }, tank: { l, r, level: lv, text: String(a) }, vars: { pairs: c, best }, msg: `Walls ${l} and ${r}: ${a}.` });
              }
              F.push({ hs: H, vars: { pairs: c, best }, msg: `${c} pairs for 5 walls. It grows like <b>n²</b>.` });
              return F;
            },
            view: waterView,
          });
        },
      },
      {
        title: 'The key idea: start wide, move the shorter wall', tag: 'Analogy',
        text: `<p>Start with the two outer walls (the widest box). Any other box is <b>narrower</b>. So the only hope to do better is a <b>taller</b> short side.</p>
<p>Moving the taller wall cannot help: the water is still capped by the shorter wall, and the box got narrower. So always <b>move the shorter wall</b> inward. One pass: <b>O(n)</b> time, <b>O(1)</b> space.</p>
<div class="tip">Like a bucket with one low side: raising the high side does nothing, you have to fix the low side.</div>`,
        visual(stage) {
          const H = [2, 7, 3, 5, 6, 1];
          DSA.scene(stage, {
            speed: 1700,
            build: () => [
              { hs: H, marks: { 0: 'active', 5: 'purple' }, tank: { l: 0, r: 5, level: 1, text: '5' }, msg: 'Widest box: 5. The right wall (1) is shorter.' },
              { hs: H, marks: { 0: 'active', 4: 'purple', 5: 'dim' }, tank: { l: 0, r: 4, level: 2, text: '8' }, msg: 'Drop wall 5. Now min(2, 6) × 4 = 8. The left wall (2) is shorter.' },
              { hs: H, marks: { 0: 'dim', 1: 'active', 4: 'purple', 5: 'dim' }, tank: { l: 1, r: 4, level: 6, text: '18' }, msg: 'Drop wall 0. min(7, 6) × 3 = <b>18</b>. We skipped pairs that could never win.' },
            ],
            view: waterView,
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>While <code>l &lt; r</code>:</p>
<ol><li>area = min(h[l], h[r]) × (r − l). Update best.</li><li>Move the <b>shorter</b> wall inward (on a tie, either one is fine).</li></ol>
<p>Heights from 0 to 9.</p>`,
        visual(stage) {
          V.player(stage, {
            code: CONT_CODE, codeTitle: 'container_most_water.cpp',
            inputs: [{ name: 'h', label: 'heights', value: '1, 8, 6, 2, 5, 4, 8, 3' }],
            parse: (v) => ({ hs: parseHeights(v.h) }),
            build: (d) => contFrames(d.hs),
            view: waterView,
            vizClass: 'tall',
            legend: [['active', 'left wall (l)'], ['purple', 'right wall (r)'], ['no', 'wall we move'], ['found', 'best pair']],
            random: () => ({ h: V.randInts(8, 1, 9).join(', ') }),
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'Walls with heights 4 and 9, 3 apart. How much water?', options: ['27', '12', '36', '13'], answer: 1, why: 'The shorter wall (4) sets the level: 4 × 3 = 12.' },
          { q: 'Why do we move the shorter wall and not the taller one?', options: ['It is closer to the middle', 'Moving the taller wall makes the box narrower while the height stays capped by the shorter wall, so it can never help', 'To finish faster', 'It does not matter'], answer: 1, why: 'Every box that keeps the shorter wall is narrower and no taller, so the shorter wall has already given its best answer.' },
          { q: 'Time and space?', options: ['O(n²), O(1)', 'O(n log n), O(n)', 'O(n), O(1)', 'O(n), O(n)'], answer: 2, why: 'Each step moves one pointer, so n − 1 steps, with only a few variables.' },
        ],
      },
    ],
  });

  /* ===================== 5. Trapping Rain Water ===================== */
  const TRAP_CODE = `
int trap(vector<int>& h) {
    int l = 0, r = h.size() - 1;
    int leftMax = 0, rightMax = 0, water = 0;
    while (l < r) {
        if (h[l] < h[r]) {                // the left side is lower
            leftMax = max(leftMax, h[l]);
            water += leftMax - h[l];      // water above bar l
            l++;
        } else {                          // the right side is lower
            rightMax = max(rightMax, h[r]);
            water += rightMax - h[r];     // water above bar r
            r--;
        }
    }
    return water;
}`;
  function trapFrames(hs) {
    const F = [], n = hs.length, wat = Array(n).fill(0);
    let l = 0, r = n - 1, leftMax = 0, rightMax = 0, water = 0;
    const done = {};
    const snap = (extra) => Object.assign({}, done, extra);
    F.push({ hs, water: wat.slice(), ptrs: { l, r }, marks: snap({ [l]: 'active', [r]: 'purple' }), vars: { leftMax, rightMax, water }, line: [2, 3], msg: 'l at the left end, r at the right end. leftMax and rightMax = tallest bar seen so far from each side.' });
    while (l < r) {
      if (hs[l] < hs[r]) {
        leftMax = Math.max(leftMax, hs[l]);
        const add = leftMax - hs[l];
        water += add; wat[l] = add;
        F.push({ hs, water: wat.slice(), lines: { leftMax }, ptrs: { l, r }, marks: snap({ [l]: 'active', [r]: 'purple' }), vars: { 'h[l]': hs[l], 'h[r]': hs[r], leftMax, rightMax, water }, line: [7, 5, 6],
          msg: `h[l] = ${hs[l]} < h[r] = ${hs[r]}, so the <b>left side</b> is the limit. leftMax = ${leftMax}. Water on bar ${l}: ${leftMax} − ${hs[l]} = <b>${add}</b>.` });
        done[l] = 'dim'; l++;
      } else {
        rightMax = Math.max(rightMax, hs[r]);
        const add = rightMax - hs[r];
        water += add; wat[r] = add;
        F.push({ hs, water: wat.slice(), lines: { rightMax }, ptrs: { l, r }, marks: snap({ [l]: 'active', [r]: 'purple' }), vars: { 'h[l]': hs[l], 'h[r]': hs[r], leftMax, rightMax, water }, line: [11, 9, 10],
          msg: `h[l] = ${hs[l]} ≥ h[r] = ${hs[r]}, so the <b>right side</b> is the limit. rightMax = ${rightMax}. Water on bar ${r}: ${rightMax} − ${hs[r]} = <b>${add}</b>.` });
        done[r] = 'dim'; r--;
      }
    }
    F.push({ hs, water: wat.slice(), marks: {}, vars: { leftMax, rightMax, water }, line: 15, msg: `The pointers met (the tallest bar holds no water on top). Total trapped water: <b>${water}</b>.` });
    return F;
  }
  const trapEach = (H) => H.map((v, i) => Math.min(Math.max(...H.slice(0, i + 1)), Math.max(...H.slice(i))) - v);

  DSA.problem({
    slug: 'trapping-rain-water', cat: 'two-pointers', n: 5,
    title: 'Trapping Rain Water', diff: 'Hard', pattern: 'Two pointers with running maxes', chapter: 'arrays',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>Bars of width 1 stand side by side with heights <code>h[i]</code>. After a big rain, water collects in the dips between taller bars. <b>How many units of water</b> are trapped in total?</p>
<p>Example: <code>[3, 0, 2, 0, 4, 1, 2]</code> → <b>8</b> units (3 + 1 + 3 + 1).</p>`,
        visual(stage) {
          const H = [3, 0, 2, 0, 4, 1, 2];
          DSA.scene(stage, {
            speed: 1700,
            build: () => [
              { hs: H, msg: 'Seven bars before the rain.' },
              { hs: H, water: trapEach(H), msg: 'After the rain: water fills the dips. Bar 1 holds 3, bar 2 holds 1, bar 3 holds 3, bar 5 holds 1 → <b>8</b>.' },
            ],
            view: waterView,
          });
        },
      },
      {
        title: 'The slow way: look left and right for every bar', tag: 'Idea',
        text: `<p>The water above bar i is <code>min(tallest on its left, tallest on its right) − h[i]</code> (both sides include the bar itself).</p>
<p>The slow way scans left and right for every bar: n bars × n steps = <b>O(n²)</b>. (Storing the maxes in two arrays makes it O(n) time but O(n) space.)</p>`,
        visual(stage) {
          const H = [3, 0, 2, 0, 4, 1, 2], W = trapEach(H);
          DSA.scene(stage, {
            speed: 1100,
            build() {
              const F = [], got = Array(H.length).fill(0);
              for (let i = 1; i < H.length - 1; i++) {
                const L = Math.max(...H.slice(0, i + 1)), R = Math.max(...H.slice(i));
                got[i] = W[i];
                F.push({ hs: H, water: got.slice(), marks: Object.assign(range(0, i - 1, 'cmp'), range(i + 1, H.length - 1, 'purple'), { [i]: 'active' }), lines: { level: Math.min(L, R) }, msg: `Bar ${i}: tallest left ${L}, tallest right ${R} → min ${Math.min(L, R)} − ${H[i]} = <b>${W[i]}</b>. (Scanned the whole row.)` });
              }
              F.push({ hs: H, water: got, msg: 'Total 8. Correct, but every bar rescans the whole row: <b>O(n²)</b>.' });
              return F;
            },
            view: waterView,
          });
        },
      },
      {
        title: 'The key idea: the lower side decides', tag: 'Analogy',
        text: `<p>Water spills over the <b>lower</b> of the two walls around it, like a bathtub with one low edge. So put pointers at both ends and keep <b>leftMax</b> and <b>rightMax</b>.</p>
<p>If <code>h[l] &lt; h[r]</code>, there is a bar at least as tall as h[l] on the right, so the water on bar l is limited only by <b>leftMax</b>: add <code>leftMax − h[l]</code> and move l. Otherwise do the same on the right. One pass, <b>O(n)</b> time, <b>O(1)</b> space.</p>`,
        visual(stage) {
          const H = [3, 0, 2, 0, 4, 1, 2];
          DSA.scene(stage, {
            speed: 1800,
            build: () => [
              { hs: H, ptrs: { l: 0, r: 6 }, marks: { 0: 'active', 6: 'purple' }, msg: 'h[l] = 3, h[r] = 2. The right side is lower, so work there.' },
              { hs: H, ptrs: { l: 0, r: 5 }, water: [0, 0, 0, 0, 0, 1, 0], lines: { rightMax: 2 }, marks: { 0: 'active', 5: 'purple', 6: 'dim' }, msg: 'rightMax = 2. Bar 5 (height 1) holds 2 − 1 = <b>1</b>. The left wall is taller, so the water cannot spill out to the left.' },
              { hs: H, ptrs: { l: 0, r: 4 }, water: [0, 0, 0, 0, 0, 1, 0], marks: { 0: 'active', 4: 'purple', 5: 'dim', 6: 'dim' }, msg: 'Now h[l] = 3 < h[r] = 4: the left side is lower. leftMax will decide bars 1, 2, 3…' },
              { hs: H, water: trapEach(H), marks: {}, msg: '…giving 3 + 1 + 3. Total <b>8</b>, in a single pass.' },
            ],
            view: waterView,
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>While <code>l &lt; r</code>, work on the <b>lower</b> side:</p>
<ol><li>Update that side's max.</li><li>Add <code>max − h</code> water above that bar.</li><li>Move that pointer inward.</li></ol>
<p>The dashed line shows the max that limits the current bar. Heights from 0 to 9.</p>`,
        visual(stage) {
          V.player(stage, {
            code: TRAP_CODE, codeTitle: 'trapping_rain_water.cpp',
            inputs: [{ name: 'h', label: 'heights', value: '0, 2, 0, 3, 1, 0, 1, 4, 2, 1, 2' }],
            parse: (v) => ({ hs: parseHeights(v.h) }),
            build: (d) => trapFrames(d.hs),
            view: waterView,
            vizClass: 'tall',
            legend: [['active', 'left pointer (l)'], ['purple', 'right pointer (r)'], ['cmp', 'trapped water'], ['dim', 'finished bar']],
            random: () => ({ h: V.randInts(10, 0, 6).join(', ') }),
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'How much water does [4, 1, 3] trap?', options: ['3', '2', '1', '0'], answer: 1, why: 'The middle bar sits between 4 and 3. The lower side is 3, so it holds 3 − 1 = 2.' },
          { q: 'When h[l] < h[r], why is leftMax enough to decide the water on bar l?', options: ['Because leftMax is always smaller than rightMax', 'There is a bar at least h[r] > h[l] on the right, so the right side will never be the limit below leftMax', 'Because l moves first', 'It is not enough; we also need rightMax'], answer: 1, why: 'The right side already has a wall taller than h[l], so the water above bar l is capped by leftMax only.' },
          { q: 'Time and space of the two-pointer solution?', options: ['O(n²), O(1)', 'O(n), O(n)', 'O(n), O(1)', 'O(n log n), O(1)'], answer: 2, why: 'One pass with a few variables. The prefix/suffix-array version is also O(n) time but needs O(n) space.' },
        ],
      },
    ],
  });
})();
