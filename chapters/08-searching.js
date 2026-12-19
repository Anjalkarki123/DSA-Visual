/* Chapter 8 — Searching: linear search, then binary search from basic to advanced */
(function () {
  const h = V.h;

  /* ---------- shared helpers ---------- */
  function dimOutside(n, lo, hi, extra) {
    const m = {};
    for (let i = 0; i < n; i++) if (i < lo || i > hi) m[i] = 'dim';
    return Object.assign(m, extra || {});
  }

  /* ---------- 1. exact-match binary search ---------- */
  const BS_CODE = `
int binarySearch(vector<int>& arr, int target) {
    int lo = 0, hi = arr.size() - 1;
    while (lo <= hi) {
        int mid = lo + (hi - lo) / 2;
        if (arr[mid] == target) {
            return mid;              // found it!
        } else if (arr[mid] < target) {
            lo = mid + 1;            // answer is to the RIGHT
        } else {
            hi = mid - 1;            // answer is to the LEFT
        }
    }
    return -1;                       // not in the array
}`;
  function bsFrames(arr, target) {
    const F = [], n = arr.length;
    let lo = 0, hi = n - 1, guesses = 0;
    const base = (extra) => Object.assign({ arr, ptrs: { lo, hi }, range: [lo, hi], marks: dimOutside(n, lo, hi), vars: { target, lo, hi, mid: '—', guesses } }, extra);
    F.push(base({ line: 2, msg: `We want <b>${target}</b>. At first it could be anywhere, so <b>lo = 0</b> (left end) and <b>hi = ${n - 1}</b> (right end).` }));
    while (true) {
      if (lo > hi) {
        F.push({ arr, ptrs: { hi: hi < 0 ? null : hi, lo: lo >= n ? null : lo }, marks: dimOutside(n, 1, 0), vars: { target, lo, hi, mid: '—', guesses }, line: 3, msg: `Now <b>lo (${lo}) &gt; hi (${hi})</b>. The search area is empty, so ${target} is not here.` });
        F.push({ arr, marks: dimOutside(n, 1, 0), vars: { target, lo, hi, guesses }, line: 13, msg: `Return <b>-1</b>, which means "not found". We only needed ${guesses} guess${guesses === 1 ? '' : 'es'} to be sure.` });
        break;
      }
      F.push(base({ line: 3, msg: `Is <b>lo (${lo}) ≤ hi (${hi})</b>? Yes, so there is still something left to search.` }));
      const mid = lo + Math.floor((hi - lo) / 2);
      guesses++;
      const mk = dimOutside(n, lo, hi, { [mid]: 'active' });
      F.push({ arr, ptrs: { lo, mid, hi }, range: [lo, hi], marks: mk, vars: { target, lo, hi, mid, guesses }, line: 4, msg: `Guess the middle: mid = ${lo} + (${hi} - ${lo}) / 2 = <b>${mid}</b>. Look at arr[${mid}] = <b>${arr[mid]}</b>.` });
      if (arr[mid] === target) {
        F.push({ arr, ptrs: { lo, mid, hi }, range: [lo, hi], marks: dimOutside(n, lo, hi, { [mid]: 'found' }), vars: { target, lo, hi, mid, guesses }, line: 5, msg: `arr[${mid}] is <b>${arr[mid]}</b>. That is exactly ${target}!` });
        F.push({ arr, ptrs: { mid }, marks: Object.assign(dimOutside(n, mid, mid), { [mid]: 'found' }), vars: { target, mid, guesses }, line: 6, msg: `Found it at index <b>${mid}</b> after only <b>${guesses}</b> guess${guesses === 1 ? '' : 'es'}. 🎉` });
        break;
      } else if (arr[mid] < target) {
        F.push({ arr, ptrs: { lo, mid, hi }, range: [lo, hi], marks: dimOutside(n, lo, hi, { [mid]: 'no' }), vars: { target, lo, hi, mid, guesses }, line: 7, msg: `${arr[mid]} is <b>smaller</b> than ${target}. The list is sorted, so ${target} can only be to the <b>right</b> of mid.` });
        lo = mid + 1;
        F.push(base({ line: 8, ptrs: { lo, hi }, msg: `Throw away mid and everything left of it: <b>lo = mid + 1 = ${lo}</b>. Half the list is gone!` }));
      } else {
        F.push({ arr, ptrs: { lo, mid, hi }, range: [lo, hi], marks: dimOutside(n, lo, hi, { [mid]: 'no' }), vars: { target, lo, hi, mid, guesses }, line: 9, msg: `${arr[mid]} is <b>bigger</b> than ${target}. The list is sorted, so ${target} can only be to the <b>left</b> of mid.` });
        hi = mid - 1;
        F.push(base({ line: 10, ptrs: { lo, hi }, msg: `Throw away mid and everything right of it: <b>hi = mid - 1 = ${hi}</b>. Half the list is gone!` }));
      }
    }
    return F;
  }
  DSA.lib.bsFrames = bsFrames;

  /* ---------- 2. first YES (lower / upper bound) ---------- */
  function boundCode(strict) {
    const op = strict ? '>' : '>=';
    return `
// first index where arr[i] ${op} target  (${strict ? 'upper' : 'lower'} bound)
int ${strict ? 'upperBound' : 'lowerBound'}(vector<int>& arr, int target) {
    int lo = 0, hi = arr.size() - 1;
    int ans = arr.size();          // no YES found yet
    while (lo <= hi) {
        int mid = lo + (hi - lo) / 2;
        if (arr[mid] ${op} target) {  // YES
            ans = mid;             // maybe the first YES...
            hi = mid - 1;          // ...look LEFT for an earlier one
        } else {                   // NO
            lo = mid + 1;          // first YES is to the RIGHT
        }
    }
    return ans;
}`;
  }
  // generic "first YES" frames. yes(i) -> bool, ask(i) -> question text, show(i) -> how to describe cell i
  function firstYesFrames(arr, yes, ask, L, o) {
    o = Object.assign({ show: (i) => i, noun: 'index', cell: 'cell', none: null }, o || {});
    const S = o.show;
    const F = [], n = arr.length;
    let lo = 0, hi = n - 1, ans = n, checks = 0;
    const labels = {};
    const noneTxt = o.none != null ? o.none : `${n} (none yet)`;
    const vv = (mid) => ({ lo: lo < n ? S(lo) : S(lo), hi: S(hi), mid: mid == null ? '—' : S(mid), ans: ans === n ? noneTxt : S(ans), checks });
    const snap = (extra) => Object.assign({ arr, labels: Object.assign({}, labels), ptrs: Object.assign({ lo: lo < n ? lo : null, hi: hi >= 0 ? hi : null }, extra.ptrs || {}), ptrsUp: ans < n ? { ans } : {}, range: lo <= hi ? [lo, hi] : null, marks: dimOutside(n, lo, hi, extra.mk), vars: vv(extra.mid) }, extra);
    F.push(snap({ line: L.start, msg: o.intro || `Every ${o.cell} gets a YES/NO answer to: <b>${ask('i')}</b>. The answers look like NO NO … YES YES. We want the <b>first YES</b>. ans starts at ${n}, meaning "none found yet".` }));
    while (lo <= hi) {
      F.push(snap({ line: L.loop, msg: `lo (${S(lo)}) ≤ hi (${S(hi)}), keep going.` }));
      const mid = lo + Math.floor((hi - lo) / 2);
      checks++;
      F.push(snap({ line: L.mid, mid, ptrs: { mid }, mk: { [mid]: 'active' }, msg: `mid = <b>${S(mid)}</b>. Ask: ${ask(mid)}` }));
      if (yes(mid)) {
        for (let k = mid; k < n; k++) labels[k] = ['YES', 'yes'];
        F.push(snap({ line: L.ifyes, mid, ptrs: { mid }, mk: { [mid]: 'yes' }, msg: `<b>YES.</b> So every ${o.cell} to the right is YES too (the answers flip NO→YES only once).` }));
        ans = mid;
        F.push(snap({ line: L.ans, mid, ptrs: { mid }, mk: { [mid]: 'yes' }, msg: `Remember it: <b>ans = ${S(mid)}</b>. It might be the first YES, but an earlier one could exist.` }));
        hi = mid - 1;
        F.push(snap({ line: L.hi, msg: `Look left for an earlier YES: <b>hi = mid - 1 = ${S(hi)}</b>.` }));
      } else {
        for (let k = 0; k <= mid; k++) labels[k] = ['NO', 'no'];
        F.push(snap({ line: L.ifno, mid, ptrs: { mid }, mk: { [mid]: 'no' }, msg: `<b>NO.</b> So every ${o.cell} to the left is NO too. The first YES must be to the right.` }));
        lo = mid + 1;
        F.push(snap({ line: L.lo, msg: `Move right: <b>lo = mid + 1 = ${S(lo)}</b>.` }));
      }
    }
    const fm = {};
    for (let i = 0; i < n; i++) fm[i] = i === ans ? 'found' : 'dim';
    F.push({ arr, labels: Object.assign({}, labels), ptrs: {}, ptrsUp: ans < n ? { ans } : {}, marks: fm, vars: vv(), line: L.loop, msg: `lo (${S(lo)}) &gt; hi (${S(hi)}), so the search is over.` });
    F.push({ arr, labels: Object.assign({}, labels), ptrsUp: ans < n ? { ans } : {}, marks: fm, vars: { ans: ans === n ? noneTxt : S(ans), checks }, line: L.ret, msg: ans < n ? `The first YES is ${o.noun} <b>${S(ans)}</b>. Found with only ${checks} checks. 🎉` : `There was no YES at all, so we return <b>${n}</b> (one past the end). That is the normal "not found" answer for a bound.` });
    return F;
  }
  const BOUND_LINES = { start: 4, loop: 5, mid: 6, ifyes: 7, ans: 8, hi: 9, ifno: 10, lo: 11, ret: 14 };

  /* ---------- 3. binary search on the answer ---------- */
  const ANS_CODE = `
// can we finish all piles in h hours at speed k?
bool canFinish(vector<int>& piles, int k, int h) {
    int hours = 0;
    for (int p : piles)
        hours += (p + k - 1) / k;  // round up
    return hours <= h;
}

int minSpeed(vector<int>& piles, int h) {
    int lo = 1, hi = *max_element(piles.begin(), piles.end());
    int ans = hi;
    while (lo <= hi) {
        int mid = lo + (hi - lo) / 2;
        if (canFinish(piles, mid, h)) {  // YES
            ans = mid;
            hi = mid - 1;   // try slower
        } else {                         // NO
            lo = mid + 1;   // need faster
        }
    }
    return ans;
}`;

  /* ---------- 4. rotated sorted array ---------- */
  const ROT_CODE = `
int searchRotated(vector<int>& a, int target) {
    int lo = 0, hi = a.size() - 1;
    while (lo <= hi) {
        int mid = lo + (hi - lo) / 2;
        if (a[mid] == target) return mid;
        if (a[lo] <= a[mid]) {              // LEFT half is sorted
            if (a[lo] <= target && target < a[mid])
                hi = mid - 1;               // target is in it
            else
                lo = mid + 1;
        } else {                            // RIGHT half is sorted
            if (a[mid] < target && target <= a[hi])
                lo = mid + 1;               // target is in it
            else
                hi = mid - 1;
        }
    }
    return -1;
}`;
  function rotFrames(a, target) {
    const F = [], n = a.length;
    let lo = 0, hi = n - 1;
    const half = (from, to) => { const m = {}; for (let i = from; i <= to; i++) m[i] = 'purple'; return m; };
    F.push({ arr: a, ptrs: { lo, hi }, range: [lo, hi], marks: dimOutside(n, lo, hi), vars: { target, lo, hi, mid: '—' }, line: 2, msg: `This list was sorted, then "rotated" (a chunk moved from the front to the back). We still want <b>${target}</b>.` });
    while (lo <= hi) {
      const mid = lo + Math.floor((hi - lo) / 2);
      F.push({ arr: a, ptrs: { lo, mid, hi }, range: [lo, hi], marks: dimOutside(n, lo, hi, { [mid]: 'active' }), vars: { target, lo, hi, mid }, line: 4, msg: `mid = <b>${mid}</b>, a[mid] = <b>${a[mid]}</b>.` });
      if (a[mid] === target) {
        F.push({ arr: a, ptrs: { mid }, marks: dimOutside(n, mid, mid, { [mid]: 'found' }), vars: { target, mid }, line: 5, msg: `a[${mid}] = ${target}. Found it! 🎉` });
        return F;
      }
      if (a[lo] <= a[mid]) {
        F.push({ arr: a, ptrs: { lo, mid, hi }, range: [lo, hi], marks: dimOutside(n, lo, hi, Object.assign(half(lo, mid), { [mid]: 'active' })), vars: { target, lo, hi, mid }, line: 6, msg: `a[lo] = ${a[lo]} ≤ a[mid] = ${a[mid]}, so the <b>left half (purple) is in order</b>. In an ordered piece we can tell if the target is inside just by looking at its two ends.` });
        if (a[lo] <= target && target < a[mid]) {
          F.push({ arr: a, ptrs: { lo, mid, hi }, range: [lo, hi], marks: dimOutside(n, lo, hi, half(lo, mid)), vars: { target, lo, hi, mid }, line: 7, msg: `Is ${a[lo]} ≤ ${target} &lt; ${a[mid]}? <b>Yes</b>, so ${target} must be in the left half.` });
          hi = mid - 1;
          F.push({ arr: a, ptrs: { lo, hi }, range: [lo, hi], marks: dimOutside(n, lo, hi), vars: { target, lo, hi, mid }, line: 8, msg: `Keep the left half: <b>hi = ${hi}</b>.` });
        } else {
          F.push({ arr: a, ptrs: { lo, mid, hi }, range: [lo, hi], marks: dimOutside(n, lo, hi, half(lo, mid)), vars: { target, lo, hi, mid }, line: 7, msg: `Is ${a[lo]} ≤ ${target} &lt; ${a[mid]}? <b>No</b>, so ${target} is not in the ordered left half. It must be on the right.` });
          lo = mid + 1;
          F.push({ arr: a, ptrs: { lo, hi }, range: [lo, hi], marks: dimOutside(n, lo, hi), vars: { target, lo, hi, mid }, line: 10, msg: `Go right: <b>lo = ${lo}</b>.` });
        }
      } else {
        F.push({ arr: a, ptrs: { lo, mid, hi }, range: [lo, hi], marks: dimOutside(n, lo, hi, Object.assign(half(mid, hi), { [mid]: 'active' })), vars: { target, lo, hi, mid }, line: 11, msg: `a[lo] = ${a[lo]} &gt; a[mid] = ${a[mid]}, so the "jump" is on the left. That means the <b>right half (purple) is in order</b>.` });
        if (a[mid] < target && target <= a[hi]) {
          F.push({ arr: a, ptrs: { lo, mid, hi }, range: [lo, hi], marks: dimOutside(n, lo, hi, half(mid, hi)), vars: { target, lo, hi, mid }, line: 12, msg: `Is ${a[mid]} &lt; ${target} ≤ ${a[hi]}? <b>Yes</b>, so ${target} is in the right half.` });
          lo = mid + 1;
          F.push({ arr: a, ptrs: { lo, hi }, range: [lo, hi], marks: dimOutside(n, lo, hi), vars: { target, lo, hi, mid }, line: 13, msg: `Keep the right half: <b>lo = ${lo}</b>.` });
        } else {
          F.push({ arr: a, ptrs: { lo, mid, hi }, range: [lo, hi], marks: dimOutside(n, lo, hi, half(mid, hi)), vars: { target, lo, hi, mid }, line: 12, msg: `Is ${a[mid]} &lt; ${target} ≤ ${a[hi]}? <b>No</b>, so it must be on the left.` });
          hi = mid - 1;
          F.push({ arr: a, ptrs: { lo, hi }, range: [lo, hi], marks: dimOutside(n, lo, hi), vars: { target, lo, hi, mid }, line: 15, msg: `Go left: <b>hi = ${hi}</b>.` });
        }
      }
    }
    F.push({ arr: a, marks: dimOutside(n, 1, 0), vars: { target, lo, hi }, line: 18, msg: `lo passed hi. ${target} is not in the list, return <b>-1</b>.` });
    return F;
  }

  const LIN_CODE = `
int linearSearch(vector<int>& arr, int target) {
    for (int i = 0; i < arr.size(); i++) {
        if (arr[i] == target) {
            return i;      // found it at index i
        }
    }
    return -1;             // checked everything: not here
}`;
  function linFrames(arr, target) {
    const F = [], n = arr.length;
    F.push({ arr, vars: { target, i: '—', checks: 0 }, line: 1, msg: `Looking for <b>${target}</b>. We start at the left and check every box, one at a time.` });
    for (let i = 0; i < n; i++) {
      const done = {}; for (let k = 0; k < i; k++) done[k] = 'dim';
      F.push({ arr, ptrs: { i }, marks: Object.assign({}, done, { [i]: 'active' }), vars: { target, i, checks: i + 1 }, line: 2, msg: `i = ${i}. Look at arr[${i}].` });
      if (arr[i] === target) {
        F.push({ arr, ptrs: { i }, marks: Object.assign({}, done, { [i]: 'found' }), vars: { target, i, checks: i + 1 }, line: [3, 4], msg: `arr[${i}] = ${arr[i]}. That is it! Return <b>${i}</b> after ${i + 1} check${i ? 's' : ''}.` });
        return F;
      }
      F.push({ arr, ptrs: { i }, marks: Object.assign({}, done, { [i]: 'no' }), vars: { target, i, checks: i + 1 }, line: 3, msg: `${arr[i]} ≠ ${target}. Not this one, move to the next box.` });
    }
    const all = {}; for (let k = 0; k < n; k++) all[k] = 'dim';
    F.push({ arr, marks: all, vars: { target, checks: n }, line: 7, msg: `We checked all ${n} boxes and never saw ${target}. Return <b>-1</b>.` });
    return F;
  }

  const sortedHint = 'Type sorted numbers separated by commas (up to 14).';
  const legendBS = [['active', 'mid (the guess)'], ['no', 'checked, not it'], ['found', 'found'], ['cmp', 'lo / hi pointers']];

  DSA.chapter({
    id: 'binary-search',
    num: 8,
    icon: '🔎',
    title: 'Searching: linear & binary search',
    blurb: 'How to find things fast. Start by checking one box at a time, then learn binary search from the basic version all the way to interview-level tricks.',
    learn: [
      'Linear search: check one by one',
      'The binary search idea (halving)',
      'lo, mid, hi and the exact-match code',
      'The "first YES" pattern: lower & upper bound',
      'Binary search on the answer',
      'Rotated arrays & common bugs',
    ],
    steps: [
      {
        title: 'What does "searching" mean?',
        tag: 'Idea', learn: 0,
        text: `<p>Searching means <b>finding where something is</b>. Given a list of numbers and a <span class="key">target</span>, we want its <b>index</b> (its position), or to know it is not there.</p>
<p>In C++ we usually return the index, or <code>-1</code> if it is missing.</p>
<div class="tip">Indexes start at <b>0</b>. The first box is index 0, the second is index 1, and so on.</div>`,
        visual(stage) {
          const arr = [14, 3, 27, 8, 19, 5, 31];
          DSA.scene(stage, {
            build: () => [
              { arr, msg: 'Here is a list of 7 numbers. The small grey numbers on top are the indexes.' },
              { arr, ptrsUp: {}, marks: { 4: 'active' }, msg: 'Question: where is <b>19</b>?' },
              { arr, ptrs: { 'index 4': 4 }, marks: { 4: 'found' }, msg: 'Answer: <b>19</b> is at <b>index 4</b>. Easy for us to spot, but a computer has to look box by box…' },
            ],
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'Linear search: check every box',
        tag: 'Try it', learn: 0,
        text: `<p>The simplest way: start at the left and <b>check each box in turn</b> until you find the target or run out of boxes.</p>
<p>This is like looking for your friend in a line of people by walking past each person.</p>
<p>Press <b>Play</b>, or use the arrow buttons to go one step at a time. Then type your own list.</p>
<div class="tip good">It works on <b>any</b> list, sorted or not.</div>`,
        visual(stage) {
          V.player(stage, {
            code: LIN_CODE, codeTitle: 'linear_search.cpp',
            inputs: [{ name: 'arr', label: 'List', value: '14, 3, 27, 8, 19, 5, 31' }, { name: 't', label: 'Find', value: '19', small: true }],
            parse: (v) => ({ arr: V.parseNums(v.arr), t: V.parseInt1(v.t, 'the target') }),
            build: (d) => linFrames(d.arr, d.t),
            view: (b) => V.arrayView(b),
            legend: [['active', 'checking now'], ['no', 'not it'], ['found', 'found']],
            random: () => { const a = V.randInts(8, 1, 40); return { arr: a.join(', '), t: String(Math.random() < .8 ? a[Math.floor(Math.random() * 8)] : 50) }; },
          });
        },
      },
      {
        title: 'The dictionary trick',
        tag: 'Analogy', learn: 1,
        text: `<p>How do you find the word <b>"monkey"</b> in a paper dictionary? You don't read from page 1.</p>
<ol><li>Open it near the <b>middle</b>. You land on "H".</li>
<li>"M" comes <b>after</b> "H", so the word is in the <b>right half</b>. Ignore the left half completely.</li>
<li>Open the middle of what is left. Repeat.</li></ol>
<p>Each look <b>cuts the pages in half</b>. That is binary search!</p>`,
        visual(stage) {
          const L = 'ABCDEFGHIJKLMNOP'.split('');
          const target = 'M';
          DSA.scene(stage, {
            speed: 1700,
            build() {
              const F = [];
              let lo = 0, hi = L.length - 1, k = 0;
              F.push({ arr: L, ptrs: { lo, hi }, range: [lo, hi], msg: 'The dictionary has sections A to P. We want a word starting with <b>M</b>.' });
              while (lo <= hi) {
                const mid = lo + Math.floor((hi - lo) / 2); k++;
                F.push({ arr: L, ptrs: { lo, mid, hi }, range: [lo, hi], marks: dimOutside(L.length, lo, hi, { [mid]: 'active' }), msg: `Look #${k}: open the middle. We land on <b>${L[mid]}</b>.` });
                if (L[mid] === target) { F.push({ arr: L, ptrs: { mid }, marks: dimOutside(L.length, mid, mid, { [mid]: 'found' }), msg: `<b>M</b>! Found the right section in just ${k} looks, out of 16 sections.` }); break; }
                if (L[mid] < target) { F.push({ arr: L, ptrs: { lo, mid, hi }, range: [lo, hi], marks: dimOutside(L.length, lo, hi, { [mid]: 'no' }), msg: `M comes <b>after</b> ${L[mid]}. Rip off the left part (we never look there again).` }); lo = mid + 1; }
                else { F.push({ arr: L, ptrs: { lo, mid, hi }, range: [lo, hi], marks: dimOutside(L.length, lo, hi, { [mid]: 'no' }), msg: `M comes <b>before</b> ${L[mid]}. Rip off the right part.` }); hi = mid - 1; }
              }
              return F;
            },
            view: (b) => V.arrayView(b, { cellW: 38, gap: 5 }),
          });
        },
      },
      {
        title: 'The one rule: the list must be sorted',
        tag: 'Idea', learn: 1,
        text: `<p>Throwing away half only works if the list is <b>sorted</b> (small to big). Then "too small" really means "everything to the left is too small too".</p>
<p>Watch what goes wrong on an <b>unsorted</b> list: binary search throws away the half that actually had the answer.</p>
<div class="tip">If your data is not sorted, either sort it first (cost: O(n log n)) or use linear search.</div>`,
        visual(stage) {
          const arr = [21, 4, 30, 8, 17, 3, 12];
          DSA.scene(stage, {
            speed: 1800,
            build: () => [
              { arr, msg: 'This list is <b>NOT</b> sorted. We are looking for <b>30</b> (it is at index 2).' },
              { arr, ptrs: { lo: 0, hi: 6 }, range: [0, 6], msg: 'Start with the whole list: lo = 0, hi = 6.' },
              { arr, ptrs: { lo: 0, mid: 3, hi: 6 }, range: [0, 6], marks: { 3: 'active' }, msg: 'mid = 3, and arr[3] = <b>8</b>.' },
              { arr, ptrs: { lo: 0, mid: 3, hi: 6 }, range: [0, 6], marks: { 3: 'no', 0: 'dim', 1: 'dim', 2: 'dim' }, msg: '8 &lt; 30, so binary search assumes 30 is on the right and throws away the left…' },
              { arr, ptrs: { lo: 4, hi: 6 }, range: [4, 6], marks: { 0: 'dim', 1: 'dim', 2: 'swap', 3: 'dim' }, msg: '…but <b>30 was on the left</b> (pink)! It is gone forever. Binary search will wrongly say "not found".' },
              { arr: [3, 4, 8, 12, 17, 21, 30], marks: { 6: 'found' }, msg: 'Fix: sort first → 3, 4, 8, 12, 17, 21, 30. Now "too small" really means "look right".' },
            ],
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'Meet lo, mid and hi',
        tag: 'Idea', learn: 2,
        text: `<p>Binary search keeps track of the part of the list that <b>might still hold the answer</b> using two pointers:</p>
<ul><li><b>lo</b>: the left edge of that part</li><li><b>hi</b>: the right edge</li></ul>
<p>Each round we look at the middle, <b>mid</b>:</p>
<p><code>mid = lo + (hi - lo) / 2</code></p>
<p>Then one edge jumps past mid, and the part shrinks by half.</p>
<div class="tip blue">Why not <code>(lo + hi) / 2</code>? With huge numbers, <code>lo + hi</code> can overflow an <code>int</code>. <code>lo + (hi - lo) / 2</code> gives the same answer safely. Interviewers love this detail.</div>`,
        visual(stage) {
          const arr = [5, 9, 13, 18, 24, 31, 37, 42, 50];
          DSA.scene(stage, {
            speed: 1700,
            build: () => [
              { arr, ptrs: { lo: 0 }, msg: '<b>lo</b> starts at the very first index, 0.' },
              { arr, ptrs: { lo: 0, hi: 8 }, range: [0, 8], msg: '<b>hi</b> starts at the last index, 8. The bracket on top shows the part we still search.' },
              { arr, ptrs: { lo: 0, mid: 4, hi: 8 }, range: [0, 8], marks: { 4: 'active' }, msg: '<b>mid</b> = 0 + (8 - 0) / 2 = 4. That is the middle box.' },
              { arr, ptrs: { lo: 5, hi: 8 }, range: [5, 8], marks: { 0: 'dim', 1: 'dim', 2: 'dim', 3: 'dim', 4: 'dim' }, msg: 'If the answer is to the right, <b>lo jumps to mid + 1</b>. The search part halves.' },
              { arr, ptrs: { lo: 5, mid: 6, hi: 8 }, range: [5, 8], marks: { 0: 'dim', 1: 'dim', 2: 'dim', 3: 'dim', 4: 'dim', 6: 'active' }, msg: 'New mid = 5 + (8 - 5) / 2 = 6. (Integer division drops the .5)' },
              { arr, ptrs: { lo: 5, hi: 5 }, range: [5, 5], marks: { 0: 'dim', 1: 'dim', 2: 'dim', 3: 'dim', 4: 'dim', 6: 'dim', 7: 'dim', 8: 'dim' }, msg: 'If the answer is to the left, <b>hi jumps to mid - 1</b>. Only one box is left now.' },
            ],
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'Binary search, step by step',
        tag: 'Try it', learn: 2,
        text: `<p>Now the real thing. Each round:</p>
<ol><li>Find <b>mid</b>.</li><li>If <code>arr[mid] == target</code>: done!</li><li>If it is <b>too small</b>: answer is right → <code>lo = mid + 1</code></li><li>If it is <b>too big</b>: answer is left → <code>hi = mid - 1</code></li></ol>
<p>Watch the highlighted C++ line and the variables change. Try your own sorted list and target.</p>`,
        visual(stage) {
          V.player(stage, {
            code: BS_CODE, codeTitle: 'binary_search.cpp',
            inputs: [{ name: 'arr', label: 'Sorted list', value: '3, 8, 12, 17, 21, 26, 30, 34, 41' }, { name: 't', label: 'Find', value: '30', small: true }],
            hint: sortedHint,
            parse: (v) => ({ arr: V.parseNums(v.arr, { sorted: true }), t: V.parseInt1(v.t, 'the target') }),
            build: (d) => bsFrames(d.arr, d.t),
            view: (b) => V.arrayView(b),
            legend: legendBS,
            random: () => { const a = [...new Set(V.randInts(11, 1, 60))].sort((x, y) => x - y); return { arr: a.join(', '), t: String(a[Math.floor(Math.random() * a.length)]) }; },
          });
        },
      },
      {
        title: 'When the target is not there',
        tag: 'Try it', learn: 2,
        text: `<p>What if the number is missing? The search part keeps shrinking until it is <b>empty</b>.</p>
<p>"Empty" means <b>lo has moved past hi</b> (<code>lo &gt; hi</code>). The <code>while (lo &lt;= hi)</code> loop stops and we return <code>-1</code>.</p>
<div class="tip">That is why the loop says <code>&lt;=</code> and not <code>&lt;</code>: when <code>lo == hi</code> there is still <b>one</b> box left to check.</div>`,
        visual(stage) {
          V.player(stage, {
            code: BS_CODE, codeTitle: 'binary_search.cpp',
            inputs: [{ name: 'arr', label: 'Sorted list', value: '2, 6, 9, 14, 20, 25, 33' }, { name: 't', label: 'Find', value: '15', small: true }],
            hint: sortedHint,
            parse: (v) => ({ arr: V.parseNums(v.arr, { sorted: true }), t: V.parseInt1(v.t, 'the target') }),
            build: (d) => bsFrames(d.arr, d.t),
            view: (b) => V.arrayView(b),
            legend: legendBS,
          });
        },
      },
      {
        title: 'Why it is so fast: O(log n)',
        tag: 'Idea', learn: 1,
        text: `<p>Every guess cuts the list in half. So the question is: <b>how many times can you halve n before you reach 1?</b></p>
<p>That number is <b>log₂ n</b>. It grows super slowly:</p>
<ul><li>1,000 items → about <b>10</b> guesses</li><li>1,000,000 items → about <b>20</b> guesses</li><li>1,000,000,000 items → about <b>30</b> guesses</li></ul>
<p>Linear search could need a billion checks for that last one. Type any size and watch it halve.</p>`,
        visual(stage) {
          V.player(stage, {
            inputs: [{ name: 'n', label: 'List size n', value: '1000000', numeric: true }],
            speed: 700,
            parse: (v) => { const n = V.parseInt1(String(v.n).replace(/[,_ ]/g, ''), 'n', 1, 2000000000); return { n }; },
            build({ n }) {
              const F = [];
              let left = n, k = 0;
              F.push({ left, n, k, msg: `Start: <b>${n.toLocaleString()}</b> items might hold the answer. Linear search could need ${n.toLocaleString()} checks.`, vars: { guesses: 0, 'items left': n.toLocaleString() } });
              while (left > 1) {
                left = Math.floor(left / 2); k++;
                F.push({ left, n, k, msg: `Guess #${k}: half is thrown away → <b>${left.toLocaleString()}</b> left.`, vars: { guesses: k, 'items left': left.toLocaleString() } });
              }
              F.push({ left, n, k, msg: `Done after only <b>${k + 1}</b> guesses (at most), instead of ${n.toLocaleString()}. That is O(log n). 🚀`, vars: { guesses: k + 1, 'items left': 1 } });
              return F;
            },
            view(box) {
              const wrap = h('div', { style: { width: '100%', maxWidth: '560px' } });
              const lab1 = h('div', { class: 'small muted' }, 'Items still in play');
              const bar = h('div', { style: { height: '34px', background: 'var(--accent)', borderRadius: '8px', transition: 'width .5s', minWidth: '4px' } });
              const track = h('div', { style: { background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: '10px', padding: '4px', margin: '6px 0 16px' } }, bar);
              const big = h('div', { class: 'row' });
              wrap.append(lab1, track, big);
              box.appendChild(wrap);
              return {
                update(f) {
                  bar.style.width = Math.max(0.6, (f.left / f.n) * 100) + '%';
                  big.innerHTML = '';
                  big.append(h('div', { class: 'box-lg' }, h('div', { class: 't' }, 'Binary search guesses'), h('div', { class: 'v', style: { color: 'var(--accent)' } }, String(f.k))),
                    h('div', { class: 'box-lg' }, h('div', { class: 't' }, 'Linear search (worst case)'), h('div', { class: 'v', style: { color: 'var(--c-no)' } }, f.n.toLocaleString())));
                },
              };
            },
          });
        },
      },
      {
        title: 'A new way to see it: NO NO YES YES',
        tag: 'Idea', learn: 3,
        text: `<p>Here is the idea that unlocks the advanced problems. Ask every box the <b>same yes/no question</b>, for example <b>"is arr[i] ≥ 7?"</b></p>
<p>In a sorted list the answers always look like:</p>
<p style="font-family:var(--mono);font-weight:700"><span style="color:var(--c-no)">NO NO NO</span> <span style="color:var(--c-done)">YES YES YES</span></p>
<p>They flip from NO to YES <b>exactly once</b>. Many problems are really asking: <b>where is the first YES?</b> Binary search finds that flip point fast.</p>`,
        visual(stage) {
          const arr = [2, 5, 7, 7, 9, 12, 15, 18];
          DSA.scene(stage, {
            speed: 900,
            build() {
              const F = [{ arr, msg: 'Sorted list. Question for every box: <b>is arr[i] ≥ 7?</b>' }];
              const labels = {};
              arr.forEach((v, i) => {
                labels[i] = v >= 7 ? ['YES', 'yes'] : ['NO', 'no'];
                F.push({ arr, labels: Object.assign({}, labels), marks: { [i]: v >= 7 ? 'yes' : 'no' }, msg: `arr[${i}] = ${v}. Is it ≥ 7? <b>${v >= 7 ? 'YES' : 'NO'}</b>` });
              });
              F.push({ arr, labels: Object.assign({}, labels), marks: { 2: 'found' }, ptrsUp: {}, ptrs: { 'first YES': 2 }, msg: 'See the pattern? NO NO <b>YES</b> YES… The <b>first YES</b> is at index 2. That is the "lower bound" of 7.', wait: 2 });
              return F;
            },
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'Lower bound: the first YES',
        tag: 'Try it', learn: 3,
        text: `<p><b>Lower bound</b> = the first index where <code>arr[i] ≥ target</code>. It works even when the target appears many times, or not at all.</p>
<p>The trick is a variable <b>ans</b>:</p>
<ul><li>If mid says <b>YES</b>: save <code>ans = mid</code>, then look <b>left</b> for an earlier YES.</li><li>If mid says <b>NO</b>: the first YES is to the <b>right</b>.</li></ul>
<p>Watch the YES/NO labels fill in: one check tells us about a whole side at once.</p>
<div class="tip blue">C++ has this built in: <code>lower_bound(v.begin(), v.end(), x)</code>.</div>`,
        visual(stage) {
          V.player(stage, {
            code: boundCode(false), codeTitle: 'lower_bound.cpp',
            inputs: [{ name: 'arr', label: 'Sorted list', value: '1, 3, 3, 5, 5, 5, 8, 9, 12' }, { name: 't', label: 'target', value: '5', small: true }],
            hint: 'Repeats are fine here. Try a target that is missing, like 4 or 20.',
            parse: (v) => ({ arr: V.parseNums(v.arr, { sorted: true }), t: V.parseInt1(v.t, 'the target') }),
            build: (d) => firstYesFrames(d.arr, (i) => d.arr[i] >= d.t, (i) => i === 'i' ? `is arr[i] ≥ ${d.t}?` : `is arr[${i}] = ${d.arr[i]} ≥ ${d.t}?`, BOUND_LINES),
            view: (b) => V.arrayView(b),
            legend: [['active', 'mid'], ['yes', 'YES'], ['no', 'NO'], ['found', 'first YES (answer)']],
          });
        },
      },
      {
        title: 'Upper bound, and counting copies',
        tag: 'Try it', learn: 3,
        text: `<p><b>Upper bound</b> = the first index where <code>arr[i] &gt; target</code> (strictly bigger). The only change in the code is <code>&gt;=</code> becomes <code>&gt;</code>.</p>
<p>Neat trick: <b>how many times does x appear?</b></p>
<p><code>count = upperBound(x) - lowerBound(x)</code></p>
<p>In <code>1, 3, 3, 5, 5, 5, 8</code>: lower bound of 5 is 3, upper bound is 6, so 5 appears <b>6 - 3 = 3</b> times. Both found in O(log n).</p>`,
        visual(stage) {
          V.player(stage, {
            code: boundCode(true), codeTitle: 'upper_bound.cpp',
            inputs: [{ name: 'arr', label: 'Sorted list', value: '1, 3, 3, 5, 5, 5, 8, 9, 12' }, { name: 't', label: 'target', value: '5', small: true }],
            hint: 'Compare with the previous step: same list, same target, different question.',
            parse: (v) => ({ arr: V.parseNums(v.arr, { sorted: true }), t: V.parseInt1(v.t, 'the target') }),
            build: (d) => firstYesFrames(d.arr, (i) => d.arr[i] > d.t, (i) => i === 'i' ? `is arr[i] &gt; ${d.t}?` : `is arr[${i}] = ${d.arr[i]} &gt; ${d.t}?`, BOUND_LINES),
            view: (b) => V.arrayView(b),
            legend: [['active', 'mid'], ['yes', 'YES'], ['no', 'NO'], ['found', 'first YES (answer)']],
          });
        },
      },
      {
        title: 'First YES works on anything',
        tag: 'Try it', learn: 3,
        text: `<p>The list does not even need numbers. You only need a yes/no question whose answers go <b>NO…NO, YES…YES</b>.</p>
<p>Example: your app has versions 1 to 12. One version added a bug, and every version after it is also broken. <b>Find the first bad version</b> while running as few tests as possible.</p>
<p>Question: <b>"is version v bad?"</b> → good, good, good, <b>bad</b>, bad, bad. Same pattern, same code!</p>`,
        visual(stage) {
          const code = `
// isBad(v) is given: true if version v is broken
int firstBadVersion(int n) {
    int lo = 1, hi = n;
    int ans = n + 1;               // none found yet
    while (lo <= hi) {
        int mid = lo + (hi - lo) / 2;
        if (isBad(mid)) {          // YES
            ans = mid;
            hi = mid - 1;          // an earlier one might be bad
        } else {                   // NO (good version)
            lo = mid + 1;
        }
    }
    return ans;
}`;
          V.player(stage, {
            code, codeTitle: 'first_bad_version.cpp',
            inputs: [{ name: 'n', label: 'Versions', value: '12', small: true }, { name: 'bad', label: 'First bad (secret)', value: '8', small: true }],
            parse: (v) => { const n = V.parseInt1(v.n, 'versions', 2, 20); const bad = V.parseInt1(v.bad, 'first bad', 1, n); return { n, bad }; },
            build(d) {
              const arr = Array.from({ length: d.n }, (_, i) => 'v' + (i + 1));
              const F = firstYesFrames(arr, (i) => i + 1 >= d.bad, (i) => i === 'i' ? 'is this version bad?' : `is version ${i + 1} bad? (run the tests)`, { start: 4, loop: 5, mid: 6, ifyes: 7, ans: 8, hi: 9, ifno: 10, lo: 11, ret: 14 }, { show: (i) => i + 1, noun: 'version', cell: 'version', none: 'none yet' });
              return F;
            },
            view: (b) => V.arrayView(b, { cellW: 42, gap: 6 }),
            legend: [['active', 'testing now'], ['yes', 'bad'], ['no', 'good'], ['found', 'first bad']],
          });
        },
      },
      {
        title: 'Binary search on the answer',
        tag: 'Try it', learn: 4,
        text: `<p>Sometimes there is no list at all. Instead you search over <b>possible answers</b>.</p>
<p>Story: you have piles of pages to read: <code>3, 6, 7, 11</code>. You read <b>k pages per hour</b> (one pile at a time, a pile of 7 at speed 3 takes 3 hours). You have <b>8 hours</b>. What is the <b>slowest speed k</b> that still finishes?</p>
<p>Ask each speed: <b>"can I finish in time at speed k?"</b> Slow speeds say NO, fast speeds say YES. NO NO YES YES again! So binary search the speeds from 1 to the biggest pile.</p>
<div class="tip good">Clue in a problem: "find the <b>minimum</b> value that still works" (or maximum). That usually means binary search on the answer.</div>`,
        visual(stage) {
          V.player(stage, {
            code: ANS_CODE, codeTitle: 'min_speed.cpp',
            inputs: [{ name: 'piles', label: 'Piles', value: '3, 6, 7, 11' }, { name: 'h', label: 'Hours', value: '8', small: true }],
            hint: 'Pile sizes 1–20 so every speed fits on screen. Hours must be at least the number of piles.',
            parse(v) {
              const piles = V.parseNums(v.piles, { max: 8, lo: 1, hi: 20 });
              const hh = V.parseInt1(v.h, 'hours', 1, 200);
              if (hh < piles.length) throw new Error(`With ${piles.length} piles you need at least ${piles.length} hours (one pile per hour at best).`);
              return { piles, h: hh };
            },
            build(d) {
              const mx = Math.max(...d.piles);
              const speeds = Array.from({ length: mx }, (_, i) => i + 1);
              const hours = (k) => d.piles.reduce((s, p) => s + Math.ceil(p / k), 0);
              const F = firstYesFrames(speeds, (i) => hours(i + 1) <= d.h, (i) => i === 'i' ? `can I finish within ${d.h} hours at speed k?` : `at speed ${i + 1}: ${d.piles.map((p) => Math.ceil(p / (i + 1))).join(' + ')} = <b>${hours(i + 1)} hours</b>. Is that ≤ ${d.h}?`, { start: 11, loop: 12, mid: 13, ifyes: 14, ans: 15, hi: 16, ifno: 17, lo: 18, ret: 21 },
                { show: (i) => i + 1, noun: 'speed', cell: 'speed', none: mx + ' (biggest pile)', intro: `Try speeds from <b>1</b> to <b>${mx}</b> (the biggest pile: at that speed every pile takes 1 hour). For each speed k ask: <b>can I finish within ${d.h} hours?</b> Slow = NO, fast = YES. Find the first YES.` });
              return F;
            },
            view: (b) => V.arrayView(b, { cellW: 38, gap: 5, noIdx: true }),
            legend: [['active', 'speed being tried'], ['yes', 'finishes in time'], ['no', 'too slow'], ['found', 'slowest speed that works']],
          });
        },
      },
      {
        title: 'Rotated sorted arrays',
        tag: 'Try it', learn: 5,
        text: `<p>A <b>rotated</b> array is a sorted array where a chunk from the front was moved to the back: <code>15, 18, 22, 3, 5, 9, 12</code>.</p>
<p>It is not fully sorted, but here is the key fact: <b>if you cut it at mid, at least one half is in order.</b></p>
<ol><li>Find which half is in order (compare <code>a[lo]</code> with <code>a[mid]</code>).</li><li>Check if the target fits between that half's two ends.</li><li>If yes, keep that half. If no, keep the other half.</li></ol>`,
        visual(stage) {
          V.player(stage, {
            code: ROT_CODE, codeTitle: 'search_rotated.cpp',
            inputs: [{ name: 'arr', label: 'Rotated list', value: '15, 18, 22, 3, 5, 9, 12' }, { name: 't', label: 'Find', value: '5', small: true }],
            hint: 'No repeats. Example: 30, 40, 50, 10, 20',
            parse(v) {
              const a = V.parseNums(v.arr, { unique: true });
              let drops = 0;
              for (let i = 1; i < a.length; i++) if (a[i] < a[i - 1]) drops++;
              if (drops > 1 || (drops === 1 && a[a.length - 1] > a[0])) throw new Error('That is not a rotated sorted list. It should go up, drop once, then go up again, e.g. 30, 40, 50, 10, 20.');
              return { a, t: V.parseInt1(v.t, 'the target') };
            },
            build: (d) => rotFrames(d.a, d.t),
            view: (b) => V.arrayView(b),
            legend: [['active', 'mid'], ['purple', 'the half that is in order'], ['found', 'found']],
          });
        },
      },
      {
        title: 'Cheat sheet and common bugs',
        tag: 'Idea', learn: 5,
        text: `<p>Almost every binary search problem is one of these. Find the <b>yes/no question</b> and the <b>range</b>, then use the same loop.</p>
<p><b>Bugs to avoid:</b></p>
<ul><li><code>(lo + hi) / 2</code> can overflow. Use <code>lo + (hi - lo) / 2</code>.</li>
<li>Writing <code>lo = mid</code> or <code>hi = mid</code> with <code>while (lo &lt;= hi)</code> can loop forever. Always move <b>past</b> mid.</li>
<li>Using <code>&lt;</code> instead of <code>&lt;=</code> in the loop skips the last box.</li>
<li>Forgetting the list must be sorted (or the answers must flip only once).</li></ul>`,
        visual(stage) {
          const rows = [
            ['Exact match', 'arr[mid] == target?', 'return mid, or -1'],
            ['Lower bound', 'arr[i] ≥ target?', 'first YES'],
            ['Upper bound', 'arr[i] > target?', 'first YES'],
            ['First bad version', 'isBad(v)?', 'first YES'],
            ['Answer search', 'does value k work?', 'smallest k that works'],
            ['Rotated array', 'which half is in order?', 'keep the half that can hold target'],
          ];
          stage.appendChild(h('table', { class: 'big-o-table' }, h('tr', null, h('th', null, 'Problem'), h('th', null, 'Yes/no question'), h('th', null, 'What you return')), rows.map((r) => h('tr', null, r.map((c) => h('td', null, c))))));
          const tmpl = V.code(`
// the "first YES" template: memorise this one
int lo = LOW, hi = HIGH, ans = NOT_FOUND;
while (lo <= hi) {
    int mid = lo + (hi - lo) / 2;
    if (isYes(mid)) {
        ans = mid;      // save it
        hi = mid - 1;   // look for an earlier YES
    } else {
        lo = mid + 1;   // YES is further right
    }
}
return ans;`, 'template.cpp');
          stage.appendChild(tmpl.el);
        },
      },
      {
        title: 'Check yourself',
        tag: 'Quiz', learn: 5,
        text: `<p>Five quick questions. Pick an answer to see if you are right and why.</p><p>No pressure: you can always go back to any step.</p>`,
        quiz: [
          { q: 'Binary search needs the list to be…', options: ['Short', 'Sorted', 'Made of unique numbers', 'Stored in a linked list'], answer: 1, why: 'Only a sorted list lets us say "too small, so everything to the left is too small too" and safely throw away half.' },
          { q: 'About how many guesses does binary search need for 1,000,000 sorted items?', options: ['About 20', 'About 1,000', 'About 500,000', 'About 1,000,000'], answer: 0, why: '2^20 is about one million, so halving a million down to one takes about 20 steps. That is O(log n).' },
          { q: 'arr = 2, 4, 4, 4, 7. What is the lower bound of 4 (first index with arr[i] ≥ 4)?', options: ['0', '1', '3', '4'], answer: 1, why: 'The answers to "is arr[i] ≥ 4?" are NO, YES, YES, YES, YES. The first YES is index 1.' },
          { q: 'Why write mid = lo + (hi - lo) / 2 instead of (lo + hi) / 2?', options: ['It is faster', 'It rounds up', 'lo + hi can overflow for very large values', 'It only works for even sizes'], answer: 2, why: 'If lo and hi are both near the int limit, lo + hi overflows. lo + (hi - lo) / 2 gives the same middle without overflow.' },
          { q: '"Find the smallest ship capacity that ships all boxes within D days." Which idea fits best?', options: ['Linear search on the boxes', 'Binary search on the answer (capacity)', 'Sort the boxes, then return the middle one', 'Hash table'], answer: 1, why: 'Ask "can capacity c finish in D days?" Small c says NO, big c says YES. Find the first YES: binary search on the answer.' },
        ],
      },
    ],
  });
})();
