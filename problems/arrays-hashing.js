/* Practice — Arrays & hashing
   Each DSA.problem() is one small lesson: problem → slow way → key idea → watch it run → check yourself.
   Problem statements and explanations are written in our own words. */
(function () {
  const h = V.h;

  /* ---------- small helpers used by the problems below ---------- */
  // Stack several views in one visual box. parts: [{ make(box), key, label, cap(frame) }].
  // A part with `key` draws frame[key] (a sub-frame); without a key it draws the whole frame.
  function combo(box, parts) {
    const col = h('div', { style: { width: '100%', display: 'flex', flexDirection: 'column', gap: '2px' } });
    box.appendChild(col);
    const views = parts.map((p) => {
      const lab = p.label || p.cap ? h('div', { class: 'center small muted' }, p.label || '') : null;
      if (lab) col.appendChild(lab);
      const sub = h('div', { style: { width: '100%' } });
      col.appendChild(sub);
      return { p, lab, v: p.make(sub), fr: null, sf: null };
    });
    return {
      update(f, i, frames) {
        views.forEach((x) => {
          if (x.p.cap) x.lab.textContent = x.p.cap(f);
          if (!x.p.key) return x.v.update(f, i, frames);
          if (frames !== x.fr) { x.fr = frames; x.sf = frames ? frames.map((g) => g[x.p.key] || {}) : null; }
          x.v.update(f[x.p.key] || {}, i, x.sf);
        });
      },
    };
  }
  const fmtSet = (a) => '{ ' + a.join(', ') + ' }';
  const fmtMap = (pairs) => '{ ' + pairs.map(([k, v]) => `${k}:${v}`).join(', ') + ' }';
  const fmtList = (a) => '[' + a.map((w) => '"' + w + '"').join(', ') + ']';
  const range = (a, b, cls, m = {}) => { for (let k = a; k <= b; k++) m[k] = cls; return m; };
  function parseWord(str, name, max = 12) {
    const w = String(str).trim().toLowerCase();
    if (!/^[a-z]+$/.test(w)) throw new Error(`Please type ${name} using only the letters a–z.`);
    if (w.length > max) throw new Error(`Please keep ${name} to at most ${max} letters so it fits on screen.`);
    return w;
  }
  const randWord = (len, abc) => Array.from({ length: len }, () => abc[Math.floor(Math.random() * abc.length)]).join('');
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  /* ===================== 1. Contains Duplicate ===================== */
  const DUP_CODE = `
bool containsDuplicate(vector<int>& nums) {
    unordered_set<int> seen;
    for (int x : nums) {
        if (seen.count(x)) {
            return true;        // saw it before!
        }
        seen.insert(x);         // remember it
    }
    return false;               // every number was new
}`;
  function dupFrames(nums) {
    const F = [], seen = [];
    F.push({ arr: nums, vars: { seen: '{ }' }, line: 2, msg: 'Start with an empty set called <b>seen</b>. It remembers every number we pass.' });
    for (let i = 0; i < nums.length; i++) {
      const x = nums[i];
      const m = {}; for (let k = 0; k < i; k++) m[k] = 'dim';
      F.push({ arr: nums, ptrs: { i }, marks: Object.assign({}, m, { [i]: 'active' }), vars: { x, seen: '{ ' + seen.join(', ') + ' }' }, line: 3, msg: `Look at <b>${x}</b>.` });
      if (seen.includes(x)) {
        const j = nums.indexOf(x);
        F.push({ arr: nums, ptrs: { i }, marks: Object.assign({}, m, { [i]: 'found', [j]: 'found' }), vars: { x, seen: '{ ' + seen.join(', ') + ' }' }, line: [4, 5], msg: `${x} is already in seen (from index ${j}). A duplicate! Return <b>true</b>.` });
        return F;
      }
      seen.push(x);
      F.push({ arr: nums, ptrs: { i }, marks: Object.assign({}, m, { [i]: 'done' }), vars: { x, seen: '{ ' + seen.join(', ') + ' }' }, line: 7, msg: `${x} is new. Add it to seen.` });
    }
    F.push({ arr: nums, marks: Object.fromEntries(nums.map((_, k) => [k, 'done'])), vars: { seen: '{ ' + seen.join(', ') + ' }' }, line: 9, msg: 'We reached the end and never saw a repeat. Return <b>false</b>.' });
    return F;
  }

  DSA.problem({
    slug: 'contains-duplicate', cat: 'arrays-hashing', n: 1,
    title: 'Contains Duplicate', diff: 'Easy', pattern: 'Hash set', chapter: 'hash-tables',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>You get a list of numbers. Answer one yes/no question: <b>does any number appear more than once?</b></p>
<p>Example: <code>[3, 8, 1, 8]</code> → <b>true</b> (8 shows up twice). <code>[4, 2, 7]</code> → <b>false</b>.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            build: () => [
              { arr: [3, 8, 1, 8], msg: 'Is any number repeated here?' },
              { arr: [3, 8, 1, 8], marks: { 1: 'found', 3: 'found' }, msg: 'Yes: <b>8</b> appears twice → return <b>true</b>.' },
              { arr: [4, 2, 7], msg: 'And here?' },
              { arr: [4, 2, 7], marks: { 0: 'done', 1: 'done', 2: 'done' }, msg: 'All different → return <b>false</b>.' },
            ],
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'The slow way: compare every pair', tag: 'Idea',
        text: `<p>The obvious idea: compare each number with <b>every number after it</b>.</p>
<p>That is a loop inside a loop: about n × n / 2 comparisons, so <b>O(n²)</b> time. Fine for 10 numbers, far too slow for 100,000.</p>`,
        visual(stage) {
          const arr = [5, 1, 9, 3, 9];
          DSA.scene(stage, {
            speed: 700,
            build() {
              const F = []; let c = 0;
              for (let i = 0; i < arr.length; i++) for (let j = i + 1; j < arr.length; j++) {
                c++;
                const same = arr[i] === arr[j];
                F.push({ arr, ptrs: { i, j }, marks: { [i]: 'cmp', [j]: same ? 'found' : 'cmp' }, vars: { comparisons: c }, msg: `Compare ${arr[i]} with ${arr[j]}: ${same ? '<b>same!</b>' : 'different.'}` });
                if (same) { F[F.length - 1].marks[i] = 'found'; return F; }
              }
              return F;
            },
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'The key idea: remember what you have seen', tag: 'Analogy',
        text: `<p>Imagine checking tickets at a door with a guest book. For each person, you glance at the book: <b>already signed?</b> Then they're a repeat. If not, they sign it.</p>
<p>A <b>hash set</b> is that guest book: checking and adding are both about <b>O(1)</b>. One pass over the list → <b>O(n)</b>.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1100,
            build: () => [
              { buckets: [[], [], [], []], msg: 'An empty set: 4 buckets. Number x goes to bucket x % 4.' },
              { buckets: [[], [5], [], []], marks: { 1: 'active' }, msg: '5 → bucket 1. Not there yet, so add it.' },
              { buckets: [[], [5], [], [3]], marks: { 3: 'active' }, msg: '3 → bucket 3. New, add it.' },
              { buckets: [[], [5, 9], [], [3]], marks: { 1: 'active' }, msg: '9 → bucket 1. Only 5 there, so 9 is new. Add it.' },
              { buckets: [[], [5, 9], [], [3]], marks: { 1: 'active', '1,1': 'done' }, msg: '9 again → bucket 1. <b>9 is already there!</b> Found a duplicate with one quick look.' },
            ],
            view: (b) => V.bucketView(b),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>Walk through the list once. For each number:</p>
<ol><li>If it is already in <code>seen</code> → return true.</li><li>Otherwise add it to <code>seen</code>.</li></ol>
<p>Type your own list and try one with and without repeats.</p>`,
        visual(stage) {
          V.player(stage, {
            code: DUP_CODE, codeTitle: 'contains_duplicate.cpp',
            inputs: [{ name: 'nums', label: 'nums', value: '4, 7, 2, 9, 7, 1' }],
            parse: (v) => ({ nums: V.parseNums(v.nums) }),
            build: (d) => dupFrames(d.nums),
            view: (b) => V.arrayView(b),
            legend: [['active', 'looking at'], ['done', 'in seen'], ['found', 'duplicate']],
            random: () => ({ nums: V.randInts(8, 1, 12).join(', ') }),
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Two quick questions.</p>',
        quiz: [
          { q: 'What are the time and extra space of the hash set solution?', options: ['O(n²) time, O(1) space', 'O(n) time, O(n) space', 'O(log n) time, O(1) space', 'O(n log n) time, O(n) space'], answer: 1, why: 'One pass with O(1) set operations is O(n) time, and the set may hold up to n numbers: O(n) space.' },
          { q: 'Another way with O(1) extra space?', options: ['Sort, then check neighbours (O(n log n))', 'Binary search each number', 'Use a stack', 'There is none'], answer: 0, why: 'After sorting, equal numbers sit next to each other, so one pass comparing nums[i] with nums[i-1] finds a repeat.' },
        ],
      },
    ],
  });

  /* ===================== 2. Valid Anagram ===================== */
  const ANA_CODE = `
bool isAnagram(string s, string t) {
    if (s.size() != t.size()) return false;   // lengths differ: impossible
    int count[26] = {0};                      // one counter per letter
    for (char c : s) count[c - 'a']++;        // add the letters of s
    for (char c : t) {
        count[c - 'a']--;                     // take away the letters of t
        if (count[c - 'a'] < 0) return false; // t has an extra c
    }
    return true;                              // every counter is back to 0
}`;
  function anaFrames(s, t) {
    const F = [];
    const letters = [...new Set((s + t).split(''))].sort();
    const cnt = {}; letters.forEach((c) => (cnt[c] = 0));
    const tbl = (marks) => ({ grid: [letters.map((c) => cnt[c])], colLabels: letters, rowLabels: ['count'], marks: marks || {} });
    const hi = (c, cls) => ({ ['0,' + letters.indexOf(c)]: cls });
    const S = s.split(''), T = t.split('');
    F.push({ arr: S, word: 's', b: tbl(), vars: { 's.size()': s.length, 't.size()': t.length }, line: 2, msg: `First a quick check: s has ${s.length} letters, t has ${t.length}.` });
    if (s.length !== t.length) {
      F.push({ arr: S, word: 's', marks: range(0, S.length - 1, 'no'), b: tbl(), vars: { 's.size()': s.length, 't.size()': t.length }, line: 2, msg: 'Different lengths, so they cannot use exactly the same letters. Return <b>false</b>.' });
      return F;
    }
    F.push({ arr: S, word: 's', b: tbl(), vars: {}, line: 3, msg: 'Same length. Make 26 counters, all 0. (We only draw the letters that appear.)' });
    S.forEach((c, i) => {
      cnt[c]++;
      F.push({ arr: S, word: 's', ptrs: { i }, marks: Object.assign(range(0, i - 1, 'done'), { [i]: 'active' }), b: tbl(hi(c, 'done')), vars: { c: `'${c}'`, [`count['${c}']`]: cnt[c] }, line: 4, msg: `'${c}' from s: count['${c}'] goes up to <b>${cnt[c]}</b>.` });
    });
    F.push({ arr: T, word: 't', b: tbl(), vars: {}, line: 5, msg: 'Now walk through t and <b>take letters away</b>.' });
    for (let i = 0; i < T.length; i++) {
      const c = T[i];
      cnt[c]--;
      const neg = cnt[c] < 0;
      F.push({ arr: T, word: 't', ptrs: { i }, marks: Object.assign(range(0, i - 1, 'done'), { [i]: neg ? 'no' : 'active' }), b: tbl(hi(c, neg ? 'no' : 'cmp')), vars: { c: `'${c}'`, [`count['${c}']`]: cnt[c] }, line: 6, msg: `'${c}' from t: count['${c}'] goes down to <b>${cnt[c]}</b>.` });
      if (neg) {
        F.push({ arr: T, word: 't', ptrs: { i }, marks: Object.assign(range(0, i - 1, 'done'), { [i]: 'no' }), b: tbl(hi(c, 'no')), vars: { c: `'${c}'`, [`count['${c}']`]: cnt[c] }, line: 7, msg: `count['${c}'] is below 0: t has more '${c}'s than s. Return <b>false</b>.` });
        return F;
      }
    }
    const all = {}; letters.forEach((_, k) => (all['0,' + k] = 'done'));
    F.push({ arr: T, word: 't', marks: range(0, T.length - 1, 'done'), b: tbl(all), vars: {}, line: 9, msg: 'Every counter is back to 0, so both words use exactly the same letters. Return <b>true</b>.' });
    return F;
  }
  const anaView = (b) => combo(b, [{ make: (x) => V.arrayView(x), cap: (f) => (f.word ? 'scanning ' + f.word : '') }, { make: (x) => V.gridView(x), key: 'b' }]);

  DSA.problem({
    slug: 'valid-anagram', cat: 'arrays-hashing', n: 2,
    title: 'Valid Anagram', diff: 'Easy', pattern: 'Count letters', chapter: 'hash-tables',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>You get two words, <b>s</b> and <b>t</b>. Is t just s with its letters <b>shuffled</b>? Same letters, same number of each, any order.</p>
<p>Example: <code>"stop"</code> and <code>"pots"</code> → <b>true</b>. <code>"moon"</code> and <code>"mono"</code> → true. <code>"cat"</code> and <code>"cut"</code> → <b>false</b>.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            build: () => [
              { arr: ['s', 't', 'o', 'p'], msg: 'Word 1: <b>stop</b>.' },
              { arr: ['p', 'o', 't', 's'], marks: range(0, 3, 'done'), msg: 'Word 2: <b>pots</b>. Same four letters, just moved around → <b>true</b>.' },
              { arr: ['c', 'a', 't'], msg: 'Word 1: <b>cat</b>.' },
              { arr: ['c', 'u', 't'], marks: { 0: 'done', 1: 'no', 2: 'done' }, msg: 'Word 2: <b>cut</b>. It has a u instead of an a → <b>false</b>.' },
            ],
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'The slow way: cross out matches', tag: 'Idea',
        text: `<p>For each letter of s, search t for the same letter that is not crossed out yet, and cross it out. If some letter has no partner, the answer is false.</p>
<p>Each search can scan all of t, so this is <b>O(n²)</b>. (Sorting both words and comparing them is better, O(n log n), but we can do even better.)</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 650,
            build() {
              const s = 'note', t = ['t', 'o', 'n', 'e'], used = {}, F = [];
              let checks = 0;
              for (const c of s) {
                for (let j = 0; j < t.length; j++) {
                  if (used[j]) continue;
                  checks++;
                  const ok = t[j] === c;
                  const m = {}; for (const k in used) m[k] = 'dim';
                  m[j] = ok ? 'found' : 'cmp';
                  F.push({ arr: t, ptrs: { j }, marks: m, vars: { 'looking for': `'${c}'`, checks }, msg: `Looking for '${c}' (from "note"). t[${j}] is '${t[j]}'${ok ? ': <b>match</b>, cross it out.' : '.'}` });
                  if (ok) { used[j] = true; break; }
                }
              }
              F.push({ arr: t, marks: range(0, 3, 'dim'), vars: { checks }, msg: `Every letter found a partner → anagram. It took <b>${checks}</b> checks for just 4 letters.` });
              return F;
            },
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'The key idea: count the letters', tag: 'Analogy',
        text: `<p>Think of a bag of letter tiles. Word s <b>drops its tiles into the bag</b>. Word t <b>takes tiles out</b>, one per letter.</p>
<p>If t ever reaches for a tile that is not there, it is not an anagram. If the bag ends empty, it is. Each letter costs one counter update, so it is <b>O(n)</b>, and 26 counters is <b>O(1)</b> space.</p>`,
        visual(stage) {
          const L = ['o', 'p', 's', 't'];
          const g = (a, marks) => ({ grid: [a], colLabels: L, rowLabels: ['count'], marks: marks || {} });
          DSA.scene(stage, {
            speed: 1300,
            build: () => [
              { ...g([0, 0, 0, 0]), msg: 'Empty bag: every counter is 0.' },
              { ...g([1, 1, 1, 1], { '0,0': 'done', '0,1': 'done', '0,2': 'done', '0,3': 'done' }), msg: '"stop" drops in s, t, o, p: each counter goes up to 1.' },
              { ...g([1, 0, 1, 1], { '0,1': 'cmp' }), msg: '"pots" takes out p → 0.' },
              { ...g([0, 0, 1, 1], { '0,0': 'cmp' }), msg: 'Takes out o → 0.' },
              { ...g([0, 0, 1, 0], { '0,3': 'cmp' }), msg: 'Takes out t → 0.' },
              { ...g([0, 0, 0, 0], { '0,0': 'done', '0,1': 'done', '0,2': 'done', '0,3': 'done' }), msg: 'Takes out s → 0. The bag is empty: <b>anagram!</b>' },
            ],
            view: (b) => V.gridView(b),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>Three parts:</p>
<ol><li>Different lengths → false right away.</li><li>Count every letter of s (+1).</li><li>Subtract every letter of t (−1). A counter below 0 means t has an extra letter → false.</li></ol>
<p>Try two words that are anagrams, and two that are not.</p>`,
        visual(stage) {
          V.player(stage, {
            code: ANA_CODE, codeTitle: 'valid_anagram.cpp',
            inputs: [{ name: 's', label: 's', value: 'listen' }, { name: 't', label: 't', value: 'silent' }],
            parse: (v) => ({ s: parseWord(v.s, 's'), t: parseWord(v.t, 't') }),
            build: (d) => anaFrames(d.s, d.t),
            view: anaView,
            vizClass: 'tall',
            legend: [['active', 'current letter'], ['done', 'counted'], ['cmp', 'counter going down'], ['no', 'problem found']],
            random: () => {
              const s = randWord(5 + Math.floor(Math.random() * 3), 'aeinrst');
              let t = shuffle(s.split('')).join('');
              if (Math.random() < 0.4) { const k = Math.floor(Math.random() * t.length); t = t.slice(0, k) + 'o' + t.slice(k + 1); }
              return { s, t };
            },
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'What are the time and extra space of the counting solution (lowercase letters only)?', options: ['O(n²) time, O(1) space', 'O(n log n) time, O(n) space', 'O(n) time, O(1) space', 'O(n) time, O(n) space'], answer: 2, why: 'Each letter is touched once: O(n). The 26 counters do not grow with the input, so the extra space is O(1).' },
          { q: 'Why can we stop as soon as a counter goes below 0?', options: ['Counters cannot be negative in C++', 't used a letter more times than s has it, so they cannot match', 'It means s is longer', 'We cannot stop early'], answer: 1, why: 'Below 0 means t has more of that letter than s. Since the lengths are equal, the answer is already false.' },
          { q: 'What if the words can contain any Unicode character?', options: ['Use an unordered_map<char, int> instead of 26 counters', 'The problem cannot be solved', 'Use a stack', 'Sort is the only way'], answer: 0, why: 'A hash map works for any characters. The idea (add for s, subtract for t) stays the same.' },
        ],
      },
    ],
  });

  /* ===================== 3. Two Sum ===================== */
  const TWO_CODE = `
vector<int> twoSum(vector<int>& nums, int target) {
    unordered_map<int, int> where;     // value -> index
    for (int i = 0; i < nums.size(); i++) {
        int need = target - nums[i];   // the partner we want
        if (where.count(need)) {
            return {where[need], i};   // found the pair!
        }
        where[nums[i]] = i;            // remember this number
    }
    return {};                         // no pair
}`;
  function twoFrames(nums, target) {
    const F = [], map = [];
    const mstr = () => '{ ' + map.map(([v, i]) => `${v}:${i}`).join(', ') + ' }';
    F.push({ arr: nums, vars: { target, where: '{ }' }, line: 2, msg: `Find two numbers that add up to <b>${target}</b>. The map <b>where</b> remembers value → index.` });
    for (let i = 0; i < nums.length; i++) {
      const need = target - nums[i];
      const m = {}; map.forEach(([, k]) => (m[k] = 'done'));
      F.push({ arr: nums, ptrs: { i }, marks: Object.assign({}, m, { [i]: 'active' }), vars: { target, 'nums[i]': nums[i], need, where: mstr() }, line: 4, msg: `nums[${i}] = ${nums[i]}. Its partner would be ${target} − ${nums[i]} = <b>${need}</b>.` });
      const hit = map.find(([v]) => v === need);
      if (hit) {
        F.push({ arr: nums, ptrs: { i }, marks: Object.assign({}, m, { [i]: 'found', [hit[1]]: 'found' }), vars: { target, need, where: mstr() }, line: [5, 6], msg: `${need} is in the map at index ${hit[1]}! Answer: <b>[${hit[1]}, ${i}]</b> because ${need} + ${nums[i]} = ${target}.` });
        return F;
      }
      F.push({ arr: nums, ptrs: { i }, marks: Object.assign({}, m, { [i]: 'no' }), vars: { target, need, where: mstr() }, line: 5, msg: `${need} is not in the map yet.` });
      map.push([nums[i], i]);
      m[i] = 'done';
      F.push({ arr: nums, ptrs: { i }, marks: m, vars: { target, where: mstr() }, line: 8, msg: `Remember ${nums[i]} at index ${i}, in case a later number needs it.` });
    }
    F.push({ arr: nums, marks: Object.fromEntries(nums.map((_, k) => [k, 'dim'])), vars: { target, where: mstr() }, line: 10, msg: 'No two numbers add up to the target.' });
    return F;
  }

  DSA.problem({
    slug: 'two-sum', cat: 'arrays-hashing', n: 3,
    title: 'Two Sum', diff: 'Easy', pattern: 'Hash map: look for the partner', chapter: 'hash-tables',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>You get a list of numbers and a <b>target</b>. Find the <b>positions (indexes) of two different numbers</b> that add up to the target. You can assume exactly one pair works.</p>
<p>Example: <code>[2, 7, 11, 15]</code>, target 9 → <b>[0, 1]</b>, because 2 + 7 = 9.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            build: () => [
              { arr: [2, 7, 11, 15], msg: 'Which two numbers add up to <b>9</b>?' },
              { arr: [2, 7, 11, 15], marks: { 0: 'found', 1: 'found' }, ptrs: { a: 0, b: 1 }, msg: '2 + 7 = 9, so the answer is the indexes <b>[0, 1]</b>.' },
            ],
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'The slow way: try every pair', tag: 'Idea',
        text: `<p>Try every pair (i, j) and check if they add up to the target.</p>
<p>Two nested loops → <b>O(n²)</b> time. It works, but an interviewer will ask you to do better.</p>`,
        visual(stage) {
          const arr = [3, 8, 4, 6, 1], t = 7;
          DSA.scene(stage, {
            speed: 650,
            build() {
              const F = []; let c = 0;
              for (let i = 0; i < arr.length; i++) for (let j = i + 1; j < arr.length; j++) {
                c++;
                const ok = arr[i] + arr[j] === t;
                F.push({ arr, ptrs: { i, j }, marks: { [i]: ok ? 'found' : 'cmp', [j]: ok ? 'found' : 'cmp' }, vars: { target: t, tries: c }, msg: `${arr[i]} + ${arr[j]} = ${arr[i] + arr[j]}${ok ? ' = target!' : ''}` });
                if (ok) return F;
              }
              return F;
            },
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'The key idea: look for the partner', tag: 'Analogy',
        text: `<p>Flip the question. When you stand on a number x, you already know its <b>partner</b>: <code>target − x</code>.</p>
<p>So keep a notebook (a <b>hash map</b>) of numbers you've passed and where they were. For each new number, ask the notebook: <b>"have I seen my partner?"</b> That is one O(1) lookup, so the whole thing is <b>O(n)</b>.</p>
<div class="tip">This "store what you've seen, look up what you need" trick solves many interview problems.</div>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1500,
            build: () => [
              { arr: [3, 8, 4, 6, 1], ptrs: { i: 0 }, marks: { 0: 'active' }, msg: 'Target 7. At 3, the partner would be <b>4</b>. Not seen yet; write 3 in the notebook.' },
              { arr: [3, 8, 4, 6, 1], ptrs: { i: 1 }, marks: { 0: 'done', 1: 'active' }, msg: 'At 8, the partner would be −1. Not seen. Write 8 down.' },
              { arr: [3, 8, 4, 6, 1], ptrs: { i: 2 }, marks: { 0: 'found', 1: 'done', 2: 'found' }, msg: 'At 4, the partner would be <b>3</b>, and 3 is in the notebook! Done after 3 looks, not 10.' },
            ],
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>One pass. For each <code>nums[i]</code>:</p>
<ol><li>Work out <code>need = target − nums[i]</code>.</li><li>If <code>need</code> is in the map → return both indexes.</li><li>Otherwise store <code>nums[i] → i</code>.</li></ol>
<p>We check <b>before</b> storing, so a number is never paired with itself.</p>`,
        visual(stage) {
          V.player(stage, {
            code: TWO_CODE, codeTitle: 'two_sum.cpp',
            inputs: [{ name: 'nums', label: 'nums', value: '3, 8, 11, 4, 6, 1' }, { name: 't', label: 'target', value: '10', small: true }],
            parse: (v) => ({ nums: V.parseNums(v.nums, { min: 2 }), t: V.parseInt1(v.t, 'the target') }),
            build: (d) => twoFrames(d.nums, d.t),
            view: (b) => V.arrayView(b),
            legend: [['active', 'current number'], ['done', 'stored in the map'], ['found', 'the pair']],
            random: () => { const a = V.randInts(7, 1, 20); const i = Math.floor(Math.random() * 7); let j = (i + 3) % 7; return { nums: a.join(', '), t: String(a[i] + a[j]) }; },
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Two quick questions.</p>',
        quiz: [
          { q: 'At nums[i] = 6 with target 10, what do we look up in the map?', options: ['6', '10', '4', '16'], answer: 2, why: 'The partner is target − nums[i] = 10 − 6 = 4.' },
          { q: 'Why check the map before inserting nums[i]?', options: ['It is faster', 'So a number is not paired with itself (e.g. target 8, nums[i] = 4)', 'Maps cannot hold duplicates', 'It does not matter'], answer: 1, why: 'If we inserted 4 first and target is 8, we would find "4" and wrongly use the same element twice.' },
        ],
      },
    ],
  });

  /* ===================== 4. Group Anagrams ===================== */
  const GROUP_CODE = `
vector<vector<string>> groupAnagrams(vector<string>& words) {
    unordered_map<string, vector<string>> groups;  // key -> its words
    for (string& w : words) {
        string key = w;
        sort(key.begin(), key.end());       // "tea" -> "aet"
        groups[key].push_back(w);           // same key = same group
    }
    vector<vector<string>> result;
    for (auto& [key, list] : groups) {
        result.push_back(list);             // one list per key
    }
    return result;
}`;
  function groupFrames(words) {
    const F = [], keys = [], groups = {};
    const bk = (hiKey, newIdx) => {
      const marks = {};
      keys.forEach((k, b) => { marks[b + ',0'] = 'cmp'; });
      if (hiKey != null) { const b = keys.indexOf(hiKey); marks[b] = 'active'; if (newIdx != null) marks[b + ',' + newIdx] = 'done'; }
      return { buckets: keys.map((k) => ['🔑 ' + k].concat(groups[k])), marks };
    };
    F.push({ arr: words, b: bk(), vars: { groups: 'empty' }, line: 2, msg: 'Start with an empty map. Each <b>key</b> will own a list of words.' });
    words.forEach((w, i) => {
      const key = w.split('').sort().join('');
      const m = Object.assign(range(0, i - 1, 'done'), { [i]: 'active' });
      F.push({ arr: words, ptrs: { i }, marks: m, b: bk(), vars: { w: `"${w}"`, key: `"${key}"` }, line: [4, 5], msg: `Take <b>"${w}"</b> and sort its letters: the key is <b>"${key}"</b>.` });
      const isNew = !(key in groups);
      if (isNew) { keys.push(key); groups[key] = []; }
      groups[key].push(w);
      F.push({ arr: words, ptrs: { i }, marks: m, b: bk(key, groups[key].length), vars: { w: `"${w}"`, key: `"${key}"`, groups: keys.length }, line: 6,
        msg: isNew ? `No group has key "${key}" yet, so a <b>new group</b> starts with "${w}".` : `Key "${key}" already exists. <b>"${w}" joins</b> ${fmtList(groups[key].slice(0, -1))}.` });
    });
    const res = keys.map((k) => fmtList(groups[k]));
    const allM = {}; keys.forEach((k, b) => { allM[b + ',0'] = 'cmp'; groups[k].forEach((_, j) => (allM[b + ',' + (j + 1)] = 'done')); });
    F.push({ arr: words, marks: range(0, words.length - 1, 'done'), b: { buckets: keys.map((k) => ['🔑 ' + k].concat(groups[k])), marks: allM }, vars: { groups: keys.length }, line: [10, 13], msg: `Copy each list into the answer: <b>${keys.length} group${keys.length > 1 ? 's' : ''}</b>: ${res.join(', ')}. (The order of groups does not matter.)` });
    return F;
  }
  function parseWords(str, { maxWords = 7, maxLen = 6 } = {}) {
    const parts = String(str).split(/[\s,]+/).filter(Boolean).map((w) => w.toLowerCase());
    if (parts.length < 1) throw new Error('Please type at least one word, separated by commas.');
    if (parts.length > maxWords) throw new Error(`Please use at most ${maxWords} words so everything fits on screen.`);
    parts.forEach((w) => {
      if (!/^[a-z]+$/.test(w)) throw new Error(`"${w}" should use only the letters a–z.`);
      if (w.length > maxLen) throw new Error(`Please keep each word to at most ${maxLen} letters ("${w}" is too long).`);
    });
    return parts;
  }

  DSA.problem({
    slug: 'group-anagrams', cat: 'arrays-hashing', n: 4,
    title: 'Group Anagrams', diff: 'Medium', pattern: 'Hash map with a sorted key', chapter: 'hash-tables',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>You get a list of words. Put words that are <b>anagrams of each other</b> (same letters, shuffled) into the same group. Return the groups in any order.</p>
<p>Example: <code>[ate, bat, eat, tab, tea]</code> → <b>[ate, eat, tea]</b> and <b>[bat, tab]</b>.</p>`,
        visual(stage) {
          const W = ['ate', 'bat', 'eat', 'tab', 'tea'];
          DSA.scene(stage, {
            build: () => [
              { arr: W, msg: 'Five words. Which ones use the same letters?' },
              { arr: W, marks: { 0: 'done', 2: 'done', 4: 'done' }, msg: '<b>ate, eat, tea</b> all use a, e, t: one group.' },
              { arr: W, marks: { 0: 'done', 2: 'done', 4: 'done', 1: 'purple', 3: 'purple' }, msg: '<b>bat, tab</b> both use a, b, t: a second group.' },
            ],
            view: (b) => V.arrayView(b, { cellW: 64 }),
          });
        },
      },
      {
        title: 'The slow way: compare every pair', tag: 'Idea',
        text: `<p>Take each word and check it against every other word with an anagram test, gluing matches into groups.</p>
<p>That is about n × n pair checks, each costing about k (the word length): <b>O(n² · k)</b>. With thousands of words that is far too slow.</p>`,
        visual(stage) {
          const W = ['ate', 'bat', 'eat', 'tab'];
          DSA.scene(stage, {
            speed: 700,
            build() {
              const F = []; let c = 0;
              const same = (a, b) => a.split('').sort().join('') === b.split('').sort().join('');
              for (let i = 0; i < W.length; i++) for (let j = i + 1; j < W.length; j++) {
                c++;
                const ok = same(W[i], W[j]);
                F.push({ arr: W, ptrs: { i, j }, marks: { [i]: ok ? 'found' : 'cmp', [j]: ok ? 'found' : 'cmp' }, vars: { 'pair checks': c }, msg: `Is "${W[i]}" an anagram of "${W[j]}"? ${ok ? '<b>Yes.</b>' : 'No.'}` });
              }
              F.push({ arr: W, vars: { 'pair checks': c }, msg: `${c} checks for 4 words. 1,000 words would need about <b>500,000</b>.` });
              return F;
            },
            view: (b) => V.arrayView(b, { cellW: 64 }),
          });
        },
      },
      {
        title: 'The key idea: give each word a label', tag: 'Analogy',
        text: `<p>Sort the letters of a word: <code>"tea"</code> → <code>"aet"</code>. Every anagram of "tea" becomes the <b>same sorted string</b>. That string is a perfect <b>label</b> (key).</p>
<p>Like sorting mail by postcode: each word goes straight into the bin with its label, a <b>hash map</b> from key → list. No pair comparisons at all: <b>O(n · k log k)</b>.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1300,
            build: () => [
              { buckets: [], msg: 'An empty map of bins.' },
              { buckets: [['🔑 aet', 'ate']], marks: { 0: 'active', '0,0': 'cmp', '0,1': 'done' }, msg: '"ate" → label <b>aet</b>. New bin.' },
              { buckets: [['🔑 aet', 'ate'], ['🔑 abt', 'bat']], marks: { 1: 'active', '0,0': 'cmp', '1,0': 'cmp', '1,1': 'done' }, msg: '"bat" → label <b>abt</b>. New bin.' },
              { buckets: [['🔑 aet', 'ate', 'eat'], ['🔑 abt', 'bat']], marks: { 0: 'active', '0,0': 'cmp', '1,0': 'cmp', '0,2': 'done' }, msg: '"eat" → label <b>aet</b>. That bin already exists: drop it in.' },
              { buckets: [['🔑 aet', 'ate', 'eat'], ['🔑 abt', 'bat', 'tab']], marks: { 1: 'active', '0,0': 'cmp', '1,0': 'cmp', '1,2': 'done' }, msg: '"tab" → <b>abt</b>. Into the second bin. Each word was handled once.' },
            ],
            view: (b) => V.bucketView(b),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>For each word:</p>
<ol><li>Make its key by sorting a copy of its letters.</li><li>Append the word to <code>groups[key]</code> (the list is created automatically the first time).</li></ol>
<p>At the end, every list in the map is one group. The 🔑 entry in each row shows the key.</p>`,
        visual(stage) {
          V.player(stage, {
            code: GROUP_CODE, codeTitle: 'group_anagrams.cpp',
            inputs: [{ name: 'w', label: 'words', value: 'ate, bat, eat, tab, tea, nab' }],
            parse: (v) => ({ words: parseWords(v.w) }),
            build: (d) => groupFrames(d.words),
            view: (b) => combo(b, [{ make: (x) => V.arrayView(x, { cellW: 64 }), label: 'words' }, { make: (x) => V.bucketView(x), key: 'b', label: 'groups (map: key → words)' }]),
            vizClass: 'tall',
            legend: [['active', 'current word / its group'], ['done', 'placed'], ['cmp', 'the key']],
            random: () => {
              const bases = shuffle(['ate', 'opt', 'arc', 'low', 'sit', 'rat']).slice(0, 3);
              const out = [];
              for (let k = 0; k < 6; k++) out.push(shuffle(bases[Math.floor(Math.random() * 3)].split('')).join(''));
              return { w: out.join(', ') };
            },
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'What is the key for the word "listen"?', options: ['"silent"', '"eilnst"', '"listen"', '"tsneil"'], answer: 1, why: 'Sorting the letters l, i, s, t, e, n gives e, i, l, n, s, t → "eilnst".' },
          { q: 'With n words of length up to k, what is the time?', options: ['O(n²)', 'O(n · k log k)', 'O(k²)', 'O(n log n)'], answer: 1, why: 'Each of the n words is sorted (k log k) and inserted into the map in about O(k).' },
          { q: 'How could you make a key without sorting?', options: ['Use the first letter', 'Count the 26 letters and use the counts (e.g. "1#0#0#...") as the key', 'Use the word length', 'You cannot'], answer: 1, why: 'Anagrams have identical letter counts, so a string built from the 26 counts works as a key in O(k) per word.' },
        ],
      },
    ],
  });

  /* ===================== 5. Top K Frequent Elements ===================== */
  const TOPK_CODE = `
vector<int> topKFrequent(vector<int>& nums, int k) {
    unordered_map<int, int> count;            // number -> how many times
    for (int x : nums) count[x]++;
    // bucket[f] holds the numbers that appear exactly f times
    vector<vector<int>> bucket(nums.size() + 1);
    for (auto& [x, f] : count) bucket[f].push_back(x);
    vector<int> result;
    for (int f = nums.size(); f >= 1; f--) {  // most frequent first
        for (int x : bucket[f]) {
            result.push_back(x);
            if (result.size() == k) return result;
        }
    }
    return result;
}`;
  function topkFrames(nums, k) {
    const F = [], cnt = new Map();
    const cstr = () => fmtMap([...cnt.entries()]);
    F.push({ arr: nums, vars: { k, count: '{ }' }, line: 2, msg: `Goal: the <b>${k}</b> number${k > 1 ? 's' : ''} that show up most often. First, count.` });
    nums.forEach((x, i) => {
      cnt.set(x, (cnt.get(x) || 0) + 1);
      const m = range(0, i - 1, 'done'); m[i] = 'active';
      F.push({ arr: nums, ptrs: { i }, marks: m, vars: { k, x, count: cstr() }, line: 3, msg: `${x} has now been seen <b>${cnt.get(x)}</b> time${cnt.get(x) > 1 ? 's' : ''}.`, wait: 0.7 });
    });
    const maxF = Math.max(...cnt.values());
    const B = Array.from({ length: maxF + 1 }, () => []);
    const bk = (marks) => ({ buckets: B.map((b) => b.slice()), marks: marks || {} });
    const note = nums.length > maxF ? ` (Buckets ${maxF + 1}…${nums.length} stay empty, so they are not drawn.)` : '';
    F.push({ arr: nums, marks: range(0, nums.length - 1, 'done'), b: bk(), vars: { k, count: cstr() }, line: 5, msg: `Make buckets numbered by <b>frequency</b>. A number can appear at most n = ${nums.length} times.${note}` });
    for (const [x, f] of cnt) {
      B[f].push(x);
      F.push({ arr: nums, b: bk({ [f]: 'active', [f + ',' + (B[f].length - 1)]: 'done' }), vars: { k, x, f, count: cstr() }, line: 6, msg: `${x} appears ${f} time${f > 1 ? 's' : ''} → put it in <b>bucket ${f}</b>.` });
    }
    const res = [], taken = {};
    F.push({ arr: nums, b: bk(), vars: { k, result: '[]' }, line: 8, msg: `Now walk the buckets from the <b>top</b> (most frequent) down, picking numbers until we have ${k}.` });
    for (let f = maxF; f >= 1; f--) {
      if (!B[f].length) continue;
      for (let j = 0; j < B[f].length; j++) {
        res.push(B[f][j]); taken[f + ',' + j] = 'done';
        F.push({ arr: nums, marks: Object.fromEntries(nums.map((v, q) => [q, res.includes(v) ? 'found' : 'dim'])), b: bk(Object.assign({}, taken, { [f]: 'active' })), vars: { k, f, result: '[' + res.join(', ') + ']' }, line: 10, msg: `Bucket ${f}: take <b>${B[f][j]}</b> (appears ${f} time${f > 1 ? 's' : ''}).` });
        if (res.length === k) {
          F.push({ arr: nums, marks: Object.fromEntries(nums.map((v, q) => [q, res.includes(v) ? 'found' : 'dim'])), b: bk(taken), vars: { k, result: '[' + res.join(', ') + ']' }, line: 11, msg: `We have ${k}. Return <b>[${res.join(', ')}]</b>.` });
          return F;
        }
      }
    }
    return F;
  }

  DSA.problem({
    slug: 'top-k-frequent-elements', cat: 'arrays-hashing', n: 5,
    title: 'Top K Frequent Elements', diff: 'Medium', pattern: 'Count + bucket by frequency', chapter: 'hash-tables',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>You get a list of numbers and a number <b>k</b>. Return the <b>k numbers that appear most often</b>, in any order. (The answer is always clear: no ties at the cut-off.)</p>
<p>Example: <code>[4, 4, 4, 2, 2, 9]</code>, k = 2 → <b>[4, 2]</b>. 4 appears 3 times, 2 appears twice, 9 once.</p>`,
        visual(stage) {
          const A = [4, 4, 4, 2, 2, 9];
          DSA.scene(stage, {
            build: () => [
              { arr: A, msg: 'Which 2 numbers appear the most?' },
              { arr: A, marks: { 0: 'found', 1: 'found', 2: 'found' }, labels: { 0: ['×3', 'yes'] }, msg: '4 appears <b>3 times</b>.' },
              { arr: A, marks: { 0: 'found', 1: 'found', 2: 'found', 3: 'purple', 4: 'purple' }, labels: { 0: ['×3', 'yes'], 3: ['×2', 'yes'] }, msg: '2 appears <b>2 times</b>.' },
              { arr: A, marks: { 0: 'found', 1: 'found', 2: 'found', 3: 'purple', 4: 'purple', 5: 'dim' }, labels: { 0: ['×3', 'yes'], 3: ['×2', 'yes'], 5: ['×1', 'no'] }, msg: '9 appears once. Answer for k = 2: <b>[4, 2]</b>.' },
            ],
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'The slow way: count, then sort', tag: 'Idea',
        text: `<p>Count each number with a hash map. Then <b>sort</b> the distinct numbers by their count (biggest first) and take the first k.</p>
<p>Counting is O(n), but sorting is <b>O(n log n)</b>. Good, but there is a neat way to skip the sort.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1300,
            build: () => [
              { arr: ['9:1', '2:2', '4:3'], msg: 'After counting: (number : count) pairs, in no particular order.' },
              { arr: ['4:3', '2:2', '9:1'], ids: ['c2', 'c1', 'c0'], marks: { 0: 'cmp', 1: 'cmp', 2: 'cmp' }, msg: 'Sort by count, biggest first. Sorting costs <b>O(n log n)</b>.' },
              { arr: ['4:3', '2:2', '9:1'], ids: ['c2', 'c1', 'c0'], marks: { 0: 'found', 1: 'found', 2: 'dim' }, msg: 'Take the first k = 2: <b>4 and 2</b>.' },
            ],
            view: (b) => V.arrayView(b, { cellW: 64 }),
          });
        },
      },
      {
        title: 'The key idea: shelves by frequency', tag: 'Analogy',
        text: `<p>Picture shelves labelled <b>"seen 1 time", "seen 2 times", …</b>. Put each number on the shelf for its count. A number can appear at most n times, so <b>n shelves are enough</b>.</p>
<p>Then read the shelves from the top down and grab numbers until you have k. No sorting: <b>O(n)</b> time. This is called <b>bucket sort</b>.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1300,
            build: () => [
              { buckets: [[], [], [], []], msg: 'Shelves 0 to 3 (counts 4, 2, 9 → 3, 2, 1).' },
              { buckets: [[], [], [], [4]], marks: { 3: 'active', '3,0': 'done' }, msg: '4 was seen 3 times → shelf 3.' },
              { buckets: [[], [], [2], [4]], marks: { 2: 'active', '2,0': 'done' }, msg: '2 was seen 2 times → shelf 2.' },
              { buckets: [[], [9], [2], [4]], marks: { 1: 'active', '1,0': 'done' }, msg: '9 was seen once → shelf 1.' },
              { buckets: [[], [9], [2], [4]], marks: { '3,0': 'done', '2,0': 'done', 3: 'active' }, msg: 'Read from the top: 4, then 2. k = 2 reached → <b>[4, 2]</b>.' },
            ],
            view: (b) => V.bucketView(b),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>Three phases:</p>
<ol><li><b>Count</b> each number in a hash map.</li><li>Put each number into <code>bucket[count]</code>.</li><li>Walk buckets from high to low, collecting until you have k.</li></ol>`,
        visual(stage) {
          V.player(stage, {
            code: TOPK_CODE, codeTitle: 'top_k_frequent.cpp',
            inputs: [{ name: 'nums', label: 'nums', value: '5, 1, 5, 3, 1, 5, 7, 1, 5' }, { name: 'k', label: 'k', value: '2', small: true }],
            parse: (v) => {
              const nums = V.parseNums(v.nums, { max: 10, lo: -99, hi: 99 });
              const distinct = new Set(nums).size;
              const k = V.parseInt1(v.k, 'k', 1, distinct);
              return { nums, k };
            },
            build: (d) => topkFrames(d.nums, d.k),
            view: (b) => combo(b, [{ make: (x) => V.arrayView(x), label: 'nums' }, { make: (x) => V.bucketView(x), key: 'b', label: 'bucket[f] = numbers seen f times' }]),
            vizClass: 'tall',
            legend: [['active', 'current'], ['done', 'counted / placed'], ['found', 'in the answer']],
            random: () => {
              const vals = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 4), reps = [4, 3, 1, 1], a = [];
              vals.forEach((v, q) => { for (let r = 0; r < reps[q]; r++) a.push(v); });
              return { nums: shuffle(a).join(', '), k: String(1 + Math.floor(Math.random() * 2)) };
            },
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'Why do we only need buckets 0 to n?', options: ['Because k ≤ n', 'A number cannot appear more than n times in a list of n numbers', 'To save memory', 'Because the numbers are at most n'], answer: 1, why: 'The highest possible count is n (every element is the same number), so bucket indexes never go past n.' },
          { q: 'What are the time and space of the bucket solution?', options: ['O(n log n) time, O(1) space', 'O(n) time, O(n) space', 'O(k) time, O(k) space', 'O(n²) time, O(n) space'], answer: 1, why: 'Counting, filling buckets and reading them are each O(n). The map and the buckets hold up to n entries.' },
          { q: 'Another common O(n log k) approach?', options: ['A min-heap of size k keyed by count', 'Binary search', 'Two pointers', 'A stack'], answer: 0, why: 'Push (count, number) into a min-heap and pop whenever it grows past k. The heap ends with the k most frequent.' },
        ],
      },
    ],
  });

  /* ===================== 6. Encode and Decode Strings ===================== */
  const CODEC_CODE = `
string encode(vector<string>& words) {
    string out;
    for (string& w : words) {
        out += to_string(w.size()) + "#" + w;   // length, '#', the word
    }
    return out;
}

vector<string> decode(string& s) {
    vector<string> words;
    int i = 0;
    while (i < s.size()) {
        int j = i;
        while (s[j] != '#') j++;                // the length ends at '#'
        int len = stoi(s.substr(i, j - i));     // read the length
        words.push_back(s.substr(j + 1, len));  // take exactly len chars
        i = j + 1 + len;                        // jump to the next length
    }
    return words;
}`;
  const showCh = (c) => (c === ' ' ? '␣' : c);
  function codecFrames(words) {
    const F = [];
    let out = '';
    const kinds = []; // per char: 'purple' (length), 'cmp' ('#'), 'done' (word)
    const arr = () => out.split('').map(showCh);
    F.push({ arr: [], vars: { out: '""' }, line: 2, msg: '<b>Encode</b>: start with an empty string.' });
    words.forEach((w, wi) => {
      const piece = w.length + '#' + w;
      const start = out.length;
      out += piece;
      String(w.length).split('').forEach(() => kinds.push('purple'));
      kinds.push('cmp');
      w.split('').forEach(() => kinds.push('done'));
      const m = {}; for (let q = 0; q < start; q++) m[q] = 'dim';
      for (let q = start; q < out.length; q++) m[q] = kinds[q];
      F.push({ arr: arr(), marks: m, range: [start, out.length - 1], vars: { w: `"${w}"`, out: `"${out}"` }, line: 4, msg: `Word ${wi + 1} is "${V.esc(w)}" (${w.length} char${w.length === 1 ? '' : 's'}). Append <b>${V.esc(piece)}</b>.` });
    });
    const allK = Object.fromEntries(kinds.map((k, q) => [q, k]));
    F.push({ arr: arr(), marks: allK, vars: { out: `"${out}"` }, line: 6, msg: `The encoded string is <b>"${V.esc(out)}"</b>. Now let's <b>decode</b> it back.` });
    const got = [];
    let i = 0;
    const done = {};
    F.push({ arr: arr(), marks: allK, ptrs: { i: 0 }, vars: { i, words: '[]' }, line: 11, msg: 'Start reading at i = 0. At i there is always a <b>length</b>.' });
    while (i < out.length) {
      let j = i;
      F.push({ arr: arr(), marks: Object.assign({}, done), ptrs: { i, j }, vars: { i, j, words: fmtList(got) }, line: 13, msg: 'j starts at i.', wait: 0.7 });
      while (out[j] !== '#') j++;
      const m1 = Object.assign({}, done, range(i, j - 1, 'purple'), { [j]: 'cmp' });
      F.push({ arr: arr(), marks: m1, ptrs: { i, j }, vars: { i, j, words: fmtList(got) }, line: 14, msg: `Slide j right to the first <b>'#'</b> (index ${j}).` });
      const len = parseInt(out.slice(i, j), 10);
      F.push({ arr: arr(), marks: m1, ptrs: { i, j }, vars: { i, j, len, words: fmtList(got) }, line: 15, msg: `The characters between i and j say <b>${len}</b>. So the next word is exactly ${len} character${len === 1 ? '' : 's'} long.` });
      const w = out.substr(j + 1, len);
      got.push(w);
      const m2 = Object.assign({}, m1);
      if (len) range(j + 1, j + len, 'found', m2);
      F.push({ arr: arr(), marks: m2, ptrs: { i, j }, range: len ? [j + 1, j + len] : null, vars: { i, j, len, words: fmtList(got) }, line: 16, msg: `Take the ${len} characters after '#': <b>"${V.esc(w)}"</b>. Even a '#' or a digit inside it is just data.` });
      range(i, j + len, 'dim', done);
      i = j + 1 + len;
      F.push({ arr: arr(), marks: Object.assign({}, done), ptrs: i < out.length ? { i } : {}, vars: { i, words: fmtList(got) }, line: 17, msg: i < out.length ? `Jump i to ${i}, the start of the next length.` : `i = ${i} is past the end. Done.`, wait: 0.7 });
    }
    F.push({ arr: arr(), marks: allK, vars: { words: fmtList(got) }, line: 19, msg: `Decoded: <b>${V.esc(fmtList(got))}</b>, exactly the list we started with.` });
    return F;
  }
  function parseCodec(str) {
    const words = String(str).split(',').map((w) => w.trim());
    if (words.length > 5) throw new Error('Please use at most 5 words (separate them with commas).');
    words.forEach((w) => { if (w.length > 7) throw new Error(`Please keep each word to at most 7 characters ("${w}" is too long).`); });
    const total = words.reduce((a, w) => a + String(w.length).length + 1 + w.length, 0);
    if (total > 24) throw new Error('The encoded string would be too long to show. Use fewer or shorter words.');
    return words;
  }

  DSA.problem({
    slug: 'encode-decode-strings', cat: 'arrays-hashing', n: 6,
    title: 'Encode and Decode Strings', diff: 'Medium', pattern: 'Length prefix', chapter: 'arrays',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>Write two functions. <b>encode</b> turns a list of strings into <b>one single string</b>. <b>decode</b> turns that string back into the <b>exact same list</b>.</p>
<p>The strings may contain <b>any character</b>, including commas, '#', digits or spaces. Example: <code>["hi", "a,b"]</code> → some string → <code>["hi", "a,b"]</code> again.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            build: () => [
              { arr: ['hi', 'a,b'], msg: 'A list of 2 strings.' },
              { arr: '2#hi3#a,b'.split(''), marks: { 0: 'purple', 1: 'cmp', 2: 'done', 3: 'done', 4: 'purple', 5: 'cmp', 6: 'done', 7: 'done', 8: 'done' }, msg: '<b>encode</b> packs it into one string (we will see how).' },
              { arr: ['hi', 'a,b'], marks: { 0: 'found', 1: 'found' }, msg: '<b>decode</b> must unpack it into the same list, even though "a,b" has a comma.' },
            ],
            view: (b) => V.arrayView(b, { cellW: 46 }),
          });
        },
      },
      {
        title: 'The simple way: a separator (and why it breaks)', tag: 'Idea',
        text: `<p>First idea: join the words with a comma, and split on commas when decoding.</p>
<p>It breaks as soon as a word <b>contains the separator</b>. Whatever symbol you pick, some word could contain it. We need a way that never confuses data with the separator.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1500,
            build: () => [
              { arr: ['hi', 'a,b'], msg: 'Start with ["hi", "a,b"].' },
              { arr: 'hi,a,b'.split(''), marks: { 2: 'cmp' }, msg: 'Join with commas: "hi,a,b".' },
              { arr: 'hi,a,b'.split(''), marks: { 2: 'no', 4: 'no' }, msg: 'Split on commas… there are <b>two</b> commas now!' },
              { arr: ['hi', 'a', 'b'], marks: { 1: 'no', 2: 'no' }, msg: 'We get ["hi", "a", "b"]: <b>3 words instead of 2</b>. Wrong.' },
            ],
            view: (b) => V.arrayView(b, { cellW: 46 }),
          });
        },
      },
      {
        title: 'The key idea: write the length first', tag: 'Analogy',
        text: `<p>Before each word, write its <b>length</b> and a <b>'#'</b>: <code>"a,b"</code> → <code>3#a,b</code>.</p>
<p>Like a parcel label saying "this box holds 3 items": the reader reads the number, then takes <b>exactly that many characters</b> without looking at what they are. A '#' or comma inside a word can never fool it. Both functions are <b>O(total length)</b>.</p>`,
        visual(stage) {
          const S = '2#hi3#a,b'.split('');
          DSA.scene(stage, {
            speed: 1400,
            build: () => [
              { arr: S, msg: 'The encoded string: "2#hi3#a,b".' },
              { arr: S, marks: { 0: 'purple', 1: 'cmp' }, msg: 'Read up to the first #: length <b>2</b>.' },
              { arr: S, marks: { 0: 'dim', 1: 'dim', 2: 'found', 3: 'found' }, range: [2, 3], msg: 'Take the next 2 characters: <b>"hi"</b>.' },
              { arr: S, marks: { 0: 'dim', 1: 'dim', 2: 'dim', 3: 'dim', 4: 'purple', 5: 'cmp' }, msg: 'Now at another length: <b>3</b>.' },
              { arr: S, marks: { 0: 'dim', 1: 'dim', 2: 'dim', 3: 'dim', 4: 'dim', 5: 'dim', 6: 'found', 7: 'found', 8: 'found' }, range: [6, 8], msg: 'Take 3 characters: <b>"a,b"</b>. The comma is just data.' },
            ],
            view: (b) => V.arrayView(b, { cellW: 46 }),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>Type words separated by commas (a word cannot hold a comma here only because of this input box; try '#' and digits!).</p>
<ol><li><b>Encode</b>: append <code>length + '#' + word</code> for each word.</li><li><b>Decode</b>: read digits up to '#', then take that many characters, and repeat.</li></ol>`,
        visual(stage) {
          V.player(stage, {
            code: CODEC_CODE, codeTitle: 'encode_decode.cpp',
            inputs: [{ name: 'w', label: 'words', value: 'hi, 4#u, dsa' }],
            parse: (v) => ({ words: parseCodec(v.w) }),
            build: (d) => codecFrames(d.words),
            view: (b) => V.arrayView(b, { cellW: 40 }),
            legend: [['purple', 'length digits'], ['cmp', "'#'"], ['done', 'word characters'], ['found', 'word just decoded']],
            random: () => {
              const pool = ['a#', 'x1', 'hey', '#', '12', 'ok', 'c++', 'a b', 'z'];
              return { w: shuffle(pool).slice(0, 3).join(', ') };
            },
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'What does encode produce for ["ab", "#1"]?', options: ['"ab#1"', '"2#ab2##1"', '"2ab2#1"', '"ab,#1"'], answer: 1, why: '"ab" → 2#ab, "#1" → 2##1. Joined: "2#ab2##1". Decode reads 2, takes "ab", reads 2, takes "#1".' },
          { q: 'Why does decode look for the FIRST \'#\' after i?', options: ['Any # works', 'The length is only digits, so the first # always ends it; later #s may belong to the word', 'To save time', 'Words cannot contain #'], answer: 1, why: 'A length contains only digits, so the first # after i is always the one we wrote. Characters after it are counted, not inspected.' },
          { q: 'What is the time of encode + decode for total length L?', options: ['O(L²)', 'O(L log L)', 'O(L)', 'O(1)'], answer: 2, why: 'Each character is written once and read once.' },
        ],
      },
    ],
  });

  /* ===================== 7. Product of Array Except Self ===================== */
  const PROD_CODE = `
vector<int> productExceptSelf(vector<int>& nums) {
    int n = nums.size();
    vector<int> ans(n, 1);
    int left = 1;                    // product of everything left of i
    for (int i = 0; i < n; i++) {
        ans[i] = left;
        left *= nums[i];
    }
    int right = 1;                   // product of everything right of i
    for (int i = n - 1; i >= 0; i--) {
        ans[i] *= right;
        right *= nums[i];
    }
    return ans;
}`;
  function prodFrames(nums) {
    const F = [], n = nums.length, ans = Array(n).fill(1);
    F.push({ arr: nums, b: { arr: ans.slice() }, vars: { n }, line: 3, msg: 'Make <b>ans</b> with n slots, all 1.' });
    let left = 1;
    F.push({ arr: nums, b: { arr: ans.slice() }, vars: { left }, line: 4, msg: '<b>Pass 1, left to right.</b> left = product of everything we have passed so far (1 means "nothing yet").' });
    for (let i = 0; i < n; i++) {
      ans[i] = left;
      F.push({ arr: nums, ptrs: { i }, marks: Object.assign(range(0, i - 1, 'cmp'), { [i]: 'active' }), b: { arr: ans.slice(), marks: { [i]: 'done' }, ptrs: { i } }, vars: { i, left }, line: 6, msg: i === 0 ? 'Nothing is left of index 0, so ans[0] = <b>1</b>.' : `Everything left of index ${i} multiplies to <b>${left}</b>. Store it in ans[${i}].` });
      left *= nums[i];
      F.push({ arr: nums, ptrs: { i }, marks: range(0, i, 'cmp'), b: { arr: ans.slice(), ptrs: { i } }, vars: { i, left }, line: 7, msg: `Include nums[${i}] = ${nums[i]} for the next index: left = <b>${left}</b>.`, wait: 0.8 });
    }
    let right = 1;
    F.push({ arr: nums, b: { arr: ans.slice() }, vars: { right }, line: 9, msg: '<b>Pass 2, right to left.</b> right = product of everything to the right. Each ans[i] already holds the left part.' });
    for (let i = n - 1; i >= 0; i--) {
      ans[i] *= right;
      F.push({ arr: nums, ptrs: { i }, marks: Object.assign(range(i + 1, n - 1, 'purple'), { [i]: 'active' }), b: { arr: ans.slice(), marks: Object.assign(range(i + 1, n - 1, 'found'), { [i]: 'found' }), ptrs: { i } }, vars: { i, right }, line: 11, msg: `Multiply ans[${i}] by the right part ${right}: ans[${i}] = <b>${ans[i]}</b>. This slot is final.` });
      right *= nums[i];
      F.push({ arr: nums, ptrs: { i }, marks: range(i, n - 1, 'purple'), b: { arr: ans.slice(), marks: range(i, n - 1, 'found'), ptrs: { i } }, vars: { i, right }, line: 12, msg: `Include nums[${i}] = ${nums[i]}: right = <b>${right}</b>.`, wait: 0.8 });
    }
    F.push({ arr: nums, b: { arr: ans.slice(), marks: range(0, n - 1, 'found') }, vars: {}, line: 14, msg: `Done in two passes, no division: <b>[${ans.join(', ')}]</b>.` });
    return F;
  }

  DSA.problem({
    slug: 'product-except-self', cat: 'arrays-hashing', n: 7,
    title: 'Product of Array Except Self', diff: 'Medium', pattern: 'Prefix and suffix products', chapter: 'arrays',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>You get a list of numbers. Build a new list where slot i holds the <b>product of every number except nums[i]</b>. You may <b>not use division</b>, and it should run in O(n).</p>
<p>Example: <code>[2, 3, 4, 5]</code> → <b>[60, 40, 30, 24]</b>. Slot 2 is 2 × 3 × 5 = 30.</p>`,
        visual(stage) {
          const A = [2, 3, 4, 5];
          DSA.scene(stage, {
            build: () => [
              { arr: A, msg: 'nums = [2, 3, 4, 5].' },
              { arr: A, marks: { 0: 'active', 1: 'cmp', 2: 'cmp', 3: 'cmp' }, msg: 'Slot 0: skip the 2 → 3 × 4 × 5 = <b>60</b>.' },
              { arr: A, marks: { 2: 'active', 0: 'cmp', 1: 'cmp', 3: 'cmp' }, msg: 'Slot 2: skip the 4 → 2 × 3 × 5 = <b>30</b>.' },
              { arr: [60, 40, 30, 24], marks: range(0, 3, 'found'), msg: 'The full answer: <b>[60, 40, 30, 24]</b>.' },
            ],
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'The slow way: multiply the others each time', tag: 'Idea',
        text: `<p>For every slot i, loop over the whole list and multiply everything except nums[i].</p>
<p>n slots × n multiplications = <b>O(n²)</b>. (Multiplying everything once and dividing by nums[i] is not allowed, and it breaks when a number is 0.)</p>`,
        visual(stage) {
          const A = [2, 3, 4, 5];
          DSA.scene(stage, {
            speed: 1000,
            build() {
              const F = []; let ops = 0;
              for (let i = 0; i < A.length; i++) {
                let p = 1; const m = { [i]: 'active' };
                for (let j = 0; j < A.length; j++) if (j !== i) { p *= A[j]; ops++; m[j] = 'cmp'; }
                F.push({ arr: A, ptrs: { i }, marks: m, vars: { 'ans[i]': p, multiplications: ops }, msg: `Slot ${i}: multiply the 3 other numbers → ${p}.` });
              }
              F.push({ arr: [60, 40, 30, 24], marks: range(0, 3, 'found'), vars: { multiplications: ops }, msg: 'Correct, but every slot redoes almost all the work: <b>O(n²)</b>.' });
              return F;
            },
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'The key idea: left part × right part', tag: 'Analogy',
        text: `<p>"Everything except i" is just <b>everything to the left of i</b> times <b>everything to the right of i</b>.</p>
<p>A running product from the left gives all the left parts in one pass. A running product from the right gives all the right parts in a second pass. Like two people walking toward each other, each carrying a tally. <b>O(n)</b> time, O(1) extra space (besides the answer).</p>`,
        visual(stage) {
          const A = [2, 3, 4, 5];
          DSA.scene(stage, {
            speed: 1500,
            build: () => [
              { arr: A, marks: { 2: 'active' }, ptrs: { i: 2 }, msg: 'Look at slot 2 (the 4).' },
              { arr: A, marks: { 2: 'active', 0: 'cmp', 1: 'cmp' }, ptrs: { i: 2 }, msg: 'Left part: 2 × 3 = <b>6</b>.' },
              { arr: A, marks: { 2: 'active', 0: 'cmp', 1: 'cmp', 3: 'purple' }, ptrs: { i: 2 }, msg: 'Right part: <b>5</b>.' },
              { arr: A, marks: { 2: 'found', 0: 'cmp', 1: 'cmp', 3: 'purple' }, labels: { 2: ['30', 'yes'] }, ptrs: { i: 2 }, msg: 'Answer for slot 2: 6 × 5 = <b>30</b>. Two running products give every slot this way.' },
            ],
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>Two passes over the list:</p>
<ol><li><b>Left to right</b>: ans[i] = product of everything before i.</li><li><b>Right to left</b>: multiply ans[i] by the product of everything after i.</li></ol>
<p>Try a list with a 0 in it: it still works.</p>`,
        visual(stage) {
          V.player(stage, {
            code: PROD_CODE, codeTitle: 'product_except_self.cpp',
            inputs: [{ name: 'nums', label: 'nums', value: '2, 3, 4, 5' }],
            parse: (v) => ({ nums: V.parseNums(v.nums, { min: 2, max: 7, lo: -9, hi: 9 }) }),
            build: (d) => prodFrames(d.nums),
            view: (b) => combo(b, [{ make: (x) => V.arrayView(x), label: 'nums' }, { make: (x) => V.arrayView(x), key: 'b', label: 'ans' }]),
            vizClass: 'tall',
            legend: [['cmp', 'left part'], ['purple', 'right part'], ['active', 'current index'], ['found', 'final answer']],
            random: () => ({ nums: V.randInts(5, -3, 6).join(', ') }),
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'For nums = [1, 2, 3, 4], what does ans hold after the first (left) pass?', options: ['[24, 12, 8, 6]', '[1, 1, 2, 6]', '[1, 2, 6, 24]', '[0, 1, 2, 3]'], answer: 1, why: 'ans[i] is the product of everything before i: 1 (nothing), 1, 1×2 = 2, 1×2×3 = 6.' },
          { q: 'Time and extra space (not counting the answer)?', options: ['O(n) time, O(1) space', 'O(n²) time, O(1) space', 'O(n) time, O(n) space', 'O(n log n) time, O(1) space'], answer: 0, why: 'Two linear passes, and only two variables (left and right) besides the output.' },
          { q: 'Why is "total product ÷ nums[i]" a bad idea even if division were allowed?', options: ['Division is slow', 'If some nums[i] is 0 you would divide by zero', 'It gives the wrong sign', 'It needs sorting'], answer: 1, why: 'With a zero in the list the total is 0 and dividing by that zero is undefined. Prefix/suffix products avoid the problem.' },
        ],
      },
    ],
  });

  /* ===================== 8. Valid Sudoku ===================== */
  const SUDO_CODE = `
bool isValidSudoku(vector<vector<char>>& board) {
    bool row[9][9] = {}, col[9][9] = {}, box[9][9] = {};
    for (int r = 0; r < 9; r++) {
        for (int c = 0; c < 9; c++) {
            if (board[r][c] == '.') continue;    // empty cell
            int d = board[r][c] - '1';           // digit 1-9 -> index 0-8
            int b = (r / 3) * 3 + c / 3;         // which 3x3 box (0-8)
            if (row[r][d] || col[c][d] || box[b][d])
                return false;                    // digit already used!
            row[r][d] = col[c][d] = box[b][d] = true;
        }
    }
    return true;
}`;
  // 9x9 table with small gaps between the 3x3 boxes. frame: grid (null = empty), marks {'r,c': cls}
  function sudokuView(box) {
    const wrap = h('div', { style: { overflowX: 'auto', maxWidth: '100%' } });
    box.appendChild(wrap);
    const gapTd = () => h('td', { style: { minWidth: '3px', width: '3px', padding: '0', border: '0', background: 'transparent' } });
    return {
      update(f) {
        const g = f.grid || [];
        const t = h('table', { class: 'gridv', style: { borderSpacing: '2px' } });
        g.forEach((row, r) => {
          if (r === 3 || r === 6) t.appendChild(h('tr', null, h('td', { colspan: '11', style: { height: '3px', padding: '0', border: '0', background: 'transparent' } })));
          const cells = [];
          row.forEach((v, c) => {
            if (c === 3 || c === 6) cells.push(gapTd());
            const m = (f.marks && f.marks[r + ',' + c]) || (v == null ? 'empty' : '');
            cells.push(h('td', { class: m ? m.split(' ').map((x) => 'm-' + x).join(' ') : '', style: { minWidth: '26px', height: '26px', padding: '0', fontSize: '13px' } }, v == null ? '' : String(v)));
          });
          t.appendChild(h('tr', null, cells));
        });
        wrap.innerHTML = '';
        wrap.appendChild(t);
      },
    };
  }
  const boxOf = (r, c) => Math.floor(r / 3) * 3 + Math.floor(c / 3);
  const boxCells = (b) => { const out = [], r0 = Math.floor(b / 3) * 3, c0 = (b % 3) * 3; for (let r = r0; r < r0 + 3; r++) for (let c = c0; c < c0 + 3; c++) out.push([r, c]); return out; };
  function makeSudoku(kind) {
    const rnd = kind === 'rand';
    if (rnd) kind = ['valid', 'valid', 'row', 'col', 'box'][Math.floor(Math.random() * 5)];
    const perm = rnd ? shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]) : [5, 3, 8, 1, 9, 2, 7, 4, 6];
    const B = [];
    for (let r = 0; r < 9; r++) {
      B.push([]);
      for (let c = 0; c < 9; c++) {
        const keep = rnd ? Math.random() < 0.3 : (r * 4 + c * 7 + r * c) % 3 === 0;
        B[r].push(keep ? perm[(r * 3 + Math.floor(r / 3) + c) % 9] : null); // a full valid grid, with holes
      }
    }
    if (kind !== 'valid') {
      let cells = [];
      for (let r = 0; r < 9; r++) for (let c = 0; c < 9; c++) if (B[r][c] == null) cells.push([r, c]);
      if (rnd) cells = shuffle(cells);
      outer: for (const [r, c] of cells) for (let d = 1; d <= 9; d++) {
        const inRow = B[r].includes(d), inCol = B.some((row) => row[c] === d), inBox = boxCells(boxOf(r, c)).some(([a, b]) => B[a][b] === d);
        const ok = kind === 'row' ? inRow && !inCol && !inBox : kind === 'col' ? inCol && !inRow && !inBox : inBox && !inRow && !inCol;
        if (ok) { B[r][c] = d; break outer; }
      }
    }
    return B;
  }
  function sudoFrames(B) {
    const F = [], rows = [], cols = [], boxes = [];
    for (let k = 0; k < 9; k++) { rows.push([]); cols.push([]); boxes.push([]); }
    const checked = {};
    const S = (a) => fmtSet(a.slice().sort((x, y) => x - y));
    F.push({ grid: B, vars: {}, line: 2, msg: 'Three tables: <b>row[r]</b>, <b>col[c]</b> and <b>box[b]</b> remember which digits each row, column and box already has.' });
    for (let r = 0; r < 9; r++) for (let c = 0; c < 9; c++) {
      const v = B[r][c];
      if (v == null) continue;
      const b = boxOf(r, c);
      const vars = { r, c, digit: v, b, ['row[' + r + ']']: S(rows[r]), ['col[' + c + ']']: S(cols[c]), ['box[' + b + ']']: S(boxes[b]) };
      const inR = rows[r].includes(v), inC = cols[c].includes(v), inB = boxes[b].includes(v);
      if (inR || inC || inB) {
        const unit = inR ? B[r].map((_, cc) => [r, cc]) : inC ? B.map((_, rr) => [rr, c]) : boxCells(b);
        const where = inR ? `row ${r}` : inC ? `column ${c}` : `box ${b}`;
        const m = {};
        unit.forEach(([a, q]) => (m[a + ',' + q] = 'cmp'));
        unit.forEach(([a, q]) => { if (B[a][q] === v && (a !== r || q !== c) && checked[a + ',' + q]) m[a + ',' + q] = 'no'; });
        m[r + ',' + c] = 'no';
        F.push({ grid: B, marks: m, vars, line: [8, 9], msg: `Cell (${r}, ${c}) holds <b>${v}</b>, but ${where} already has a ${v}. Return <b>false</b>.` });
        return F;
      }
      F.push({ grid: B, marks: Object.assign({}, checked, { [r + ',' + c]: 'active' }), vars, line: [6, 7, 8], msg: `Cell (${r}, ${c}) = <b>${v}</b>, in box ${b}. Not yet in row ${r}, column ${c} or box ${b}. OK!`, wait: 0.55 });
      rows[r].push(v); cols[c].push(v); boxes[b].push(v);
      checked[r + ',' + c] = 'done';
    }
    F.push({ grid: B, marks: checked, vars: {}, line: 13, msg: 'Every filled cell was checked and nothing repeats in any row, column or box. Return <b>true</b>.' });
    return F;
  }

  DSA.problem({
    slug: 'valid-sudoku', cat: 'arrays-hashing', n: 8,
    title: 'Valid Sudoku', diff: 'Medium', pattern: 'Hash sets per row, column and box', chapter: 'hash-tables',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>You get a 9×9 Sudoku board that is only <b>partly filled</b>. Check that the digits placed so far follow the rules: no digit repeats in any <b>row</b>, any <b>column</b>, or any of the nine <b>3×3 boxes</b>.</p>
<p>You do <b>not</b> need to solve it, only check what is there. Empty cells are ignored.</p>`,
        visual(stage) {
          const B = makeSudoku('valid'), Bad = makeSudoku('row');
          let br = 0, bc = 0;
          for (let r = 0; r < 9; r++) for (let c = 0; c < 9; c++) if (B[r][c] !== Bad[r][c]) { br = r; bc = c; }
          const dup = Bad[br].findIndex((v, c) => v === Bad[br][bc] && c !== bc);
          DSA.scene(stage, {
            speed: 1700,
            build: () => [
              { grid: B, msg: 'A partly filled board. Is it OK so far?' },
              { grid: B, marks: Object.fromEntries(B[0].map((_, c) => ['0,' + c, 'cmp'])), msg: 'Each <b>row</b> must not repeat a digit…' },
              { grid: B, marks: Object.fromEntries(B.map((_, r) => [r + ',0', 'cmp'])), msg: '…each <b>column</b> too…' },
              { grid: B, marks: Object.fromEntries(boxCells(4).map(([r, c]) => [r + ',' + c, 'cmp'])), msg: '…and each <b>3×3 box</b>. This board is valid.' },
              { grid: Bad, marks: { [br + ',' + bc]: 'no', [br + ',' + dup]: 'no' }, msg: `Here a second <b>${Bad[br][bc]}</b> was added to row ${br}: <b>not valid</b>.` },
            ],
            view: sudokuView,
          });
        },
      },
      {
        title: 'The simple way: three separate checks', tag: 'Idea',
        text: `<p>Check all 9 rows (a fresh set for each), then all 9 columns, then all 9 boxes. That is 27 groups of 9 cells, read in <b>three passes</b>.</p>
<p>It is correct, and since the board is always 9×9 it is already fast. But we can do it in <b>one pass</b> and the code is shorter. Interviewers like that version.</p>`,
        visual(stage) {
          const B = makeSudoku('valid');
          DSA.scene(stage, {
            speed: 750,
            build() {
              const F = [];
              const mk = (cells) => Object.fromEntries(cells.map(([r, c]) => [r + ',' + c, 'cmp']));
              for (let r = 0; r < 3; r++) F.push({ grid: B, marks: mk(B[r].map((_, c) => [r, c])), vars: { pass: 'rows', group: r }, msg: `Pass 1: check row ${r} with a fresh set.` });
              for (let c = 0; c < 3; c++) F.push({ grid: B, marks: mk(B.map((_, r) => [r, c])), vars: { pass: 'columns', group: c }, msg: `Pass 2: check column ${c}.` });
              for (let b = 0; b < 3; b++) F.push({ grid: B, marks: mk(boxCells(b)), vars: { pass: 'boxes', group: b }, msg: `Pass 3: check box ${b}.` });
              F.push({ grid: B, vars: { groups: 27 }, msg: '…and so on for all <b>27 groups</b>. Every cell is read 3 times.' });
              return F;
            },
            view: sudokuView,
          });
        },
      },
      {
        title: 'The key idea: one pass, three notebooks', tag: 'Analogy',
        text: `<p>Keep three "notebooks": one per row, one per column, one per box. Visit each filled cell <b>once</b> and ask all three: "have you seen this digit?"</p>
<p>The only trick is finding the box: <code>b = (r / 3) * 3 + c / 3</code> (integer division). <b>r/3</b> picks the band of rows (0, 1, 2), <b>c/3</b> picks the band of columns.</p>`,
        visual(stage) {
          const G = [];
          for (let r = 0; r < 9; r++) { G.push([]); for (let c = 0; c < 9; c++) G[r].push(boxOf(r, c)); }
          const boxM = (b, cls) => Object.fromEntries(boxCells(b).map(([r, c]) => [r + ',' + c, cls]));
          DSA.scene(stage, {
            speed: 1700,
            build: () => [
              { grid: G, msg: 'Each cell shows its <b>box number</b> b.' },
              { grid: G, marks: Object.assign(boxM(5, 'cmp'), { '4,7': 'active' }), msg: 'Cell (4, 7): 4/3 = 1, 7/3 = 2 → b = 1×3 + 2 = <b>5</b>.' },
              { grid: G, marks: Object.assign(boxM(6, 'cmp'), { '8,1': 'active' }), msg: 'Cell (8, 1): 8/3 = 2, 1/3 = 0 → b = 2×3 + 0 = <b>6</b>.' },
              { grid: G, marks: Object.assign(boxM(0, 'purple'), boxM(4, 'cmp'), boxM(8, 'done')), msg: 'So every cell maps to exactly one of the 9 boxes, with no special cases.' },
            ],
            view: sudokuView,
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>Go through the board row by row. For each filled cell:</p>
<ol><li>Work out its digit index d and box b.</li><li>If row r, column c or box b already has d → false.</li><li>Otherwise mark d as used in all three.</li></ol>
<p>Pick a board, or 🎲 for a random one (sometimes broken).</p>`,
        visual(stage) {
          V.player(stage, {
            code: SUDO_CODE, codeTitle: 'valid_sudoku.cpp',
            inputs: [{ name: 'kind', label: 'board', type: 'select', value: 'col', options: [['valid', 'A valid board'], ['row', 'A repeat in a row'], ['col', 'A repeat in a column'], ['box', 'A repeat in a box'], ['rand', 'A random board']] }],
            parse: (v) => ({ board: makeSudoku(v.kind) }),
            build: (d) => sudoFrames(d.board),
            view: sudokuView,
            vizClass: 'tall',
            speed: 900,
            legend: [['active', 'checking now'], ['done', 'checked, OK'], ['cmp', 'the group with the clash'], ['no', 'repeated digit']],
            random: () => ({ kind: 'rand' }),
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'Which box is cell (5, 3) in?', options: ['1', '3', '4', '5'], answer: 2, why: '5/3 = 1 and 3/3 = 1, so b = 1×3 + 1 = 4 (the middle box).' },
          { q: 'Does a valid board here have to be solvable?', options: ['Yes', 'No, we only check that the filled cells break no rule', 'Only if it has 17+ digits', 'Only for hard puzzles'], answer: 1, why: 'The task only asks whether the current digits follow the rules. Solving is a different (much harder) problem.' },
          { q: 'What is the time complexity for a general n×n board?', options: ['O(n)', 'O(n²): each cell is visited once', 'O(n³)', 'O(2ⁿ)'], answer: 1, why: 'There are n² cells and each check is O(1). For the fixed 9×9 board this is a constant, O(1).' },
        ],
      },
    ],
  });

  /* ===================== 9. Longest Consecutive Sequence ===================== */
  const LCS_CODE = `
int longestConsecutive(vector<int>& nums) {
    unordered_set<int> s(nums.begin(), nums.end());
    int best = 0;
    for (int x : s) {
        if (s.count(x - 1)) continue;     // not the start of a run
        int len = 1;
        while (s.count(x + len)) len++;   // walk up: x+1, x+2, ...
        best = max(best, len);
    }
    return best;
}`;
  function lcsFrames(nums) {
    const F = [];
    const set = [...new Set(nums)];
    const line = set.slice().sort((a, b) => a - b);
    const at = (v) => line.indexOf(v);
    let best = 0, bestRun = [];
    const bestM = () => Object.fromEntries(bestRun.map((v) => [at(v), 'purple']));
    F.push({ arr: set, b: { arr: line }, vars: { best }, line: 2, msg: `Put every number into a hash set (duplicates disappear). Below, the same set is drawn <b>in order</b> just to help you see runs.` });
    set.forEach((x, i) => {
      const top = Object.assign(range(0, i - 1, 'dim'), { [i]: 'active' });
      if (set.includes(x - 1)) {
        F.push({ arr: set, ptrs: { x: i }, marks: top, b: { arr: line, marks: Object.assign(bestM(), { [at(x)]: 'active', [at(x - 1)]: 'cmp' }) }, vars: { x, best }, line: 5, msg: `${x - 1} is in the set, so <b>${x} is not the start</b> of a run. Skip it.`, wait: 0.8 });
        return;
      }
      let len = 1;
      F.push({ arr: set, ptrs: { x: i }, marks: top, b: { arr: line, marks: Object.assign(bestM(), { [at(x)]: 'done' }) }, vars: { x, len, best }, line: 6, msg: `${x - 1} is not in the set, so <b>${x} starts a run</b>. len = 1.` });
      while (set.includes(x + len)) {
        len++;
        F.push({ arr: set, ptrs: { x: i }, marks: top, b: { arr: line, marks: Object.assign(bestM(), range(at(x), at(x + len - 1), 'done')) }, vars: { x, len, best }, line: 7, msg: `${x + len - 1} is in the set → len = <b>${len}</b>.`, wait: 0.8 });
      }
      const better = len > best;
      if (better) { best = len; bestRun = Array.from({ length: len }, (_, q) => x + q); }
      F.push({ arr: set, ptrs: { x: i }, marks: top, b: { arr: line, marks: better ? bestM() : Object.assign(bestM(), range(at(x), at(x + len - 1), 'done')) }, vars: { x, len, best }, line: 8, msg: `${x + len} is not in the set, so this run has length ${len}. ${better ? `New best: <b>${best}</b>.` : `best stays ${best}.`}` });
    });
    F.push({ arr: set, marks: range(0, set.length - 1, 'dim'), b: { arr: line, marks: bestM() }, vars: { best }, line: 10, msg: `The longest run is ${bestRun.join(', ')}. Return <b>${best}</b>.` });
    return F;
  }

  DSA.problem({
    slug: 'longest-consecutive-sequence', cat: 'arrays-hashing', n: 9,
    title: 'Longest Consecutive Sequence', diff: 'Medium', pattern: 'Hash set: start only at run beginnings', chapter: 'hash-tables',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>You get an <b>unsorted</b> list of numbers. Find the length of the longest run of <b>consecutive values</b> (like 4, 5, 6, 7). The numbers can be anywhere in the list. Aim for O(n).</p>
<p>Example: <code>[10, 4, 20, 1, 3, 2]</code> → <b>4</b>, because 1, 2, 3, 4 are all there.</p>`,
        visual(stage) {
          const A = [10, 4, 20, 1, 3, 2];
          DSA.scene(stage, {
            build: () => [
              { arr: A, msg: 'Scattered numbers.' },
              { arr: A, marks: { 1: 'found', 3: 'found', 4: 'found', 5: 'found' }, msg: '1, 2, 3, 4 are all present (in any order): a run of <b>4</b>.' },
              { arr: A, marks: { 1: 'found', 3: 'found', 4: 'found', 5: 'found', 0: 'dim', 2: 'dim' }, msg: '10 and 20 stand alone (runs of 1). Answer: <b>4</b>.' },
            ],
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'The slow way: count up from every number', tag: 'Idea',
        text: `<p>For every number x, count upward: is x+1 there? x+2? … Searching the list each time costs O(n), so this is <b>O(n²)</b> or worse.</p>
<p>Even with a set for fast lookups, starting from <b>every</b> number repeats work: from 1 we count 1-2-3-4, from 2 we count 2-3-4 again, and so on. (Sorting first works in O(n log n).)</p>`,
        visual(stage) {
          const L = [1, 2, 3, 4];
          DSA.scene(stage, {
            speed: 600,
            build() {
              const F = []; let steps = 0;
              for (let s = 0; s < L.length; s++) for (let e = s; e < L.length; e++) {
                steps++;
                F.push({ arr: L, ptrs: { x: s }, marks: Object.assign(range(s, e, 'cmp'), { [s]: 'active' }), vars: { 'start at': L[s], steps }, msg: `Starting at ${L[s]}: run so far ${L.slice(s, e + 1).join('-')}.` });
              }
              F.push({ arr: L, marks: range(0, 3, 'no'), vars: { steps }, msg: `${steps} steps for a run of 4: the same numbers are counted <b>again and again</b>.` });
              return F;
            },
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'The key idea: only start at the beginning', tag: 'Analogy',
        text: `<p>Think of a row of dominoes: you only push the <b>first</b> one. A number x is the first of its run exactly when <b>x − 1 is not in the set</b>.</p>
<p>So: put everything in a hash set. For each x, if x − 1 exists, skip it. Otherwise count up from x. Each number is counted in only one run, so the total work is <b>O(n)</b>.</p>`,
        visual(stage) {
          const L = [1, 2, 3, 4, 10, 20];
          DSA.scene(stage, {
            speed: 1400,
            build: () => [
              { arr: L, msg: 'The set, drawn in order.' },
              { arr: L, marks: { 1: 'no', 0: 'cmp' }, msg: '2? 1 exists, so 2 is not a start. <b>Skip.</b>' },
              { arr: L, marks: { 0: 'done' }, msg: '1? 0 does not exist, so <b>1 starts a run</b>.' },
              { arr: L, marks: range(0, 3, 'done'), msg: 'Count 2, 3, 4… 5 is missing. Length <b>4</b>.' },
              { arr: L, marks: Object.assign(range(0, 3, 'dim'), { 4: 'done', 5: 'done' }), msg: '10 and 20 are starts too (runs of 1). 3 and 4 get skipped. Best = <b>4</b>.' },
            ],
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>Top row: the set, in the order we visit it. Bottom row: the same numbers sorted, so runs are easy to see (the real code never sorts!).</p>
<ol><li>If x − 1 is in the set → skip.</li><li>Otherwise count x+1, x+2, … while they exist.</li><li>Keep the best length.</li></ol>`,
        visual(stage) {
          V.player(stage, {
            code: LCS_CODE, codeTitle: 'longest_consecutive.cpp',
            inputs: [{ name: 'nums', label: 'nums', value: '9, 3, 7, 1, 8, 2, 10, 4' }],
            parse: (v) => ({ nums: V.parseNums(v.nums, { max: 12 }) }),
            build: (d) => lcsFrames(d.nums),
            view: (b) => combo(b, [{ make: (x) => V.arrayView(x), label: 'the set (visit order)' }, { make: (x) => V.arrayView(x), key: 'b', label: 'same numbers in order (just for the picture)' }]),
            vizClass: 'tall',
            legend: [['active', 'current x'], ['cmp', 'x − 1 exists'], ['done', 'counting this run'], ['purple', 'best run so far']],
            random: () => {
              const start = 1 + Math.floor(Math.random() * 5), len = 3 + Math.floor(Math.random() * 3);
              const a = Array.from({ length: len }, (_, q) => start + q).concat(V.randInts(3, 12, 30));
              return { nums: shuffle(a).join(', ') };
            },
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'In the set {5, 6, 7, 9}, which numbers start a run?', options: ['5 only', '5 and 9', '7 and 9', 'All of them'], answer: 1, why: '4 is missing so 5 starts a run; 8 is missing so 9 starts a run. 6 and 7 have their x − 1 present.' },
          { q: 'Why is the whole algorithm O(n) even with a while loop inside the for loop?', options: ['The while loop runs at most once', 'Each number is walked over by the while loop only inside its own run, which is counted once', 'Hash sets are O(log n)', 'It is actually O(n²)'], answer: 1, why: 'Counting only starts at run beginnings, so each number is stepped on once by a while loop. Total steps ≈ 2n.' },
          { q: 'What are the time and space?', options: ['O(n log n) time, O(1) space', 'O(n) time, O(n) space', 'O(n²) time, O(n) space', 'O(n) time, O(1) space'], answer: 1, why: 'O(n) expected time with the hash set, which itself takes O(n) space.' },
        ],
      },
    ],
  });
})();
