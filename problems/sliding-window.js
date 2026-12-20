/* Practice — Sliding window
   Each DSA.problem() is one small lesson: problem → slow way → key idea → watch it run → check yourself.
   Problem statements and explanations are written in our own words. */
(function () {
  const h = V.h;

  /* ---------- small helpers for this file ---------- */
  // An array on top, a second view (counts table or deque) under it.
  // The second view reads the frame's `sub` field.
  function combo(makeTop, makeSub) {
    return (box) => {
      const col = h('div', { style: { display: 'flex', flexDirection: 'column', alignItems: 'center', width: '100%', gap: '6px' } });
      const top = h('div', { style: { width: '100%', display: 'flex', justifyContent: 'center' } });
      const sub = h('div', { style: { width: '100%', display: 'flex', justifyContent: 'center' } });
      col.append(top, sub);
      box.appendChild(col);
      const a = makeTop(top), b = makeSub(sub);
      return {
        update(f, i, fr) {
          a.update(f, i, fr);
          if (f.sub) { sub.style.display = 'flex'; b.update(f.sub, i); } else sub.style.display = 'none';
        },
      };
    };
  }
  function parseWord(str, name, { min = 1, max = 14, upper = false, lower = false } = {}) {
    let s = String(str).replace(/\s+/g, '');
    if (upper) s = s.toUpperCase();
    if (lower) s = s.toLowerCase();
    if (s.length < min) throw new Error(`Please type at least ${min} letter${min > 1 ? 's' : ''} for ${name}.`);
    if (s.length > max) throw new Error(`Please keep ${name} to at most ${max} letters so it fits on screen.`);
    if (!/^[a-zA-Z]+$/.test(s)) throw new Error(`Please use only letters (a–z) for ${name}.`);
    return s;
  }
  const randWord = (n, letters) => Array.from({ length: n }, () => letters[Math.floor(Math.random() * letters.length)]).join('');
  const range = (a, b, cls) => { const m = {}; for (let k = a; k <= b; k++) m[k] = cls; return m; };
  const uniq = (s) => Array.from(new Set(s.split(''))).sort();
  const setStr = (arr) => '{ ' + arr.join(', ') + ' }';

  /* ===================== 1. Best Time to Buy and Sell Stock ===================== */
  const STOCK_CODE = `
int maxProfit(vector<int>& prices) {
    int buy = 0, best = 0;            // buy = cheapest day so far
    for (int sell = 1; sell < prices.size(); sell++) {
        if (prices[sell] < prices[buy]) {
            buy = sell;               // cheaper day: buy here instead
        } else {
            best = max(best, prices[sell] - prices[buy]);
        }
    }
    return best;
}`;
  function stockFrames(p) {
    const F = [];
    let buy = 0, best = 0, bb = -1, bs = -1;
    F.push({ arr: p, ptrs: { buy: 0 }, marks: { 0: 'purple' }, vars: { buy: 0, best: 0 }, line: 2, msg: `Start by buying on day 0 (price <b>${p[0]}</b>). Best profit so far: <b>0</b>.` });
    for (let sell = 1; sell < p.length; sell++) {
      const base = { arr: p, ptrs: { buy, sell }, vars: { buy, sell, best } };
      F.push(Object.assign({}, base, { marks: { [buy]: 'purple', [sell]: 'active' }, line: 4, msg: `Day ${sell}: price <b>${p[sell]}</b>. Is it cheaper than our buy price ${p[buy]}?` }));
      if (p[sell] < p[buy]) {
        buy = sell;
        F.push({ arr: p, ptrs: { buy, sell }, marks: { [buy]: 'purple' }, vars: { buy, sell, best }, line: 5, msg: `Yes! ${p[sell]} &lt; old price. Move <b>buy</b> to day ${sell}. Any later sale is better from here.` });
      } else {
        const profit = p[sell] - p[buy];
        const better = profit > best;
        if (better) { best = profit; bb = buy; bs = sell; }
        F.push({ arr: p, ptrs: { buy, sell }, range: [buy, sell], marks: { [buy]: 'purple', [sell]: better ? 'found' : 'cmp' }, vars: { buy, sell, profit, best }, line: 7, msg: `Sell now: ${p[sell]} − ${p[buy]} = <b>${profit}</b>. ${better ? 'A new best!' : `Not better than ${best}.`}` });
      }
    }
    const fin = { arr: p, vars: { best }, line: 10, result: best };
    if (bb >= 0) Object.assign(fin, { ptrs: { buy: bb, sell: bs }, range: [bb, bs], marks: { [bb]: 'found', [bs]: 'found' }, msg: `Done. Buy on day ${bb} (${p[bb]}), sell on day ${bs} (${p[bs]}): best profit <b>${best}</b>.` });
    else Object.assign(fin, { marks: {}, msg: 'Prices only went down, so no sale makes money. Answer: <b>0</b>.' });
    F.push(fin);
    return F;
  }

  DSA.problem({
    slug: 'buy-sell-stock', cat: 'sliding-window', n: 1,
    title: 'Best Time to Buy and Sell Stock', diff: 'Easy', pattern: 'Two pointers: cheapest day so far', chapter: 'arrays',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>You get the price of one item for each day. You may <b>buy once</b> and <b>sell once, on a later day</b>. What is the <b>biggest profit</b>? If no sale makes money, the answer is 0.</p>
<p>Example: <code>[6, 2, 5, 1, 4]</code> → <b>3</b> (buy at 2, sell at 5).</p>`,
        visual(stage) {
          DSA.scene(stage, {
            build: () => [
              { arr: [6, 2, 5, 1, 4], msg: 'One price per day. Buy one day, sell on a <b>later</b> day.' },
              { arr: [6, 2, 5, 1, 4], ptrs: { buy: 1, sell: 2 }, range: [1, 2], marks: { 1: 'purple', 2: 'found' }, msg: 'Buy at 2, sell at 5 → profit <b>3</b>. That is the best.' },
              { arr: [6, 2, 5, 1, 4], ptrs: { buy: 3, sell: 4 }, range: [3, 4], marks: { 3: 'purple', 4: 'cmp' }, msg: 'Buy at 1, sell at 4 → profit 3 too. Same answer: <b>3</b>.' },
              { arr: [5, 4, 2], marks: { 0: 'dim', 1: 'dim', 2: 'dim' }, msg: 'If prices only fall, never trade. Answer <b>0</b>.' },
            ],
            view: (b) => V.arrayView(b, { bars: true }),
          });
        },
      },
      {
        title: 'The slow way: try every buy/sell pair', tag: 'Idea',
        text: `<p>Try every buy day, and for each one every later sell day. Keep the biggest difference.</p>
<p>Two nested loops → <b>O(n²)</b> time. With a year of prices that is fine; with millions of prices it is far too slow.</p>`,
        visual(stage) {
          const arr = [4, 7, 1, 5, 3];
          DSA.scene(stage, {
            speed: 650,
            build() {
              const F = []; let best = 0, tries = 0;
              for (let i = 0; i < arr.length; i++) for (let j = i + 1; j < arr.length; j++) {
                tries++;
                const pr = arr[j] - arr[i];
                const nb = pr > best; if (nb) best = pr;
                F.push({ arr, ptrs: { buy: i, sell: j }, marks: { [i]: 'purple', [j]: nb ? 'found' : 'cmp' }, vars: { tries, best }, msg: `Buy ${arr[i]}, sell ${arr[j]}: profit ${pr}${nb ? ' — new best!' : '.'}` });
              }
              return F;
            },
            view: (b) => V.arrayView(b, { bars: true }),
          });
        },
      },
      {
        title: 'The key idea: remember the cheapest day', tag: 'Analogy',
        text: `<p>Pretend you are on the last day you could sell. Which buy day is best? Simply the <b>cheapest day before now</b>.</p>
<p>So walk left to right with two markers: <b>buy</b> sits on the cheapest price seen so far, <b>sell</b> is today. If today is even cheaper, move <b>buy</b> here. One pass → <b>O(n)</b>.</p>`,
        visual(stage) {
          const a = [4, 7, 1, 5, 3];
          DSA.scene(stage, {
            speed: 1500,
            build: () => [
              { arr: a, ptrs: { buy: 0, sell: 1 }, marks: { 0: 'purple', 1: 'found' }, vars: { best: 3 }, msg: 'Buy at 4, sell at 7: profit 3.' },
              { arr: a, ptrs: { buy: 2, sell: 2 }, marks: { 2: 'purple' }, vars: { best: 3 }, msg: 'Price 1 is cheaper than 4. <b>Move buy here.</b> Old days no longer matter.' },
              { arr: a, ptrs: { buy: 2, sell: 3 }, range: [2, 3], marks: { 2: 'purple', 3: 'found' }, vars: { best: 4 }, msg: 'Sell at 5: 5 − 1 = <b>4</b>. New best.' },
              { arr: a, ptrs: { buy: 2, sell: 4 }, marks: { 2: 'purple', 4: 'cmp' }, vars: { best: 4 }, msg: 'Sell at 3: only 2. Best stays <b>4</b>. Only one pass!' },
            ],
            view: (b) => V.arrayView(b, { bars: true }),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>Walk <code>sell</code> from day 1 to the end:</p>
<ol><li>If today is cheaper than <code>prices[buy]</code> → move <code>buy</code> to today.</li><li>Otherwise → work out today's profit and keep the best.</li></ol>
<p>Try a list where the price falls all the time, too.</p>`,
        visual(stage) {
          V.player(stage, {
            code: STOCK_CODE, codeTitle: 'max_profit.cpp',
            inputs: [{ name: 'p', label: 'prices', value: '8, 3, 6, 2, 9, 4, 7' }],
            parse: (v) => ({ p: V.parseNums(v.p, { min: 2, max: 12, lo: 0, hi: 99 }) }),
            build: (d) => stockFrames(d.p),
            view: (b) => V.arrayView(b, { bars: true }),
            legend: [['purple', 'buy day (cheapest so far)'], ['active', 'today'], ['cmp', 'a sale, not better'], ['found', 'best sale']],
            random: () => ({ p: V.randInts(8, 1, 20).join(', ') }),
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'What are the time and extra space of the one-pass solution?', options: ['O(n²) time, O(1) space', 'O(n) time, O(n) space', 'O(n) time, O(1) space', 'O(n log n) time, O(1) space'], answer: 2, why: 'We look at each price once and keep only two indexes and the best profit.' },
          { q: 'Prices [9, 4, 6, 1, 3]. What is the answer?', options: ['2', '5', '3', '0'], answer: 0, why: 'Buy at 4 and sell at 6 (profit 2), or buy at 1 and sell at 3 (also 2). Nothing beats 2.' },
          { q: 'Why can we just jump buy to a cheaper day?', options: ['Because the array is sorted', 'Any later sale makes more money from the cheaper price', 'To save memory', 'It is a guess that usually works'], answer: 1, why: 'For every future day, selling minus a lower buy price is always bigger, so the old buy day can never win again.' },
        ],
      },
    ],
  });

  /* ===================== 2. Longest Substring Without Repeating Characters ===================== */
  const LSUB_CODE = `
int lengthOfLongestSubstring(string s) {
    unordered_set<char> window;      // letters inside the window
    int left = 0, best = 0;
    for (int right = 0; right < s.size(); right++) {
        while (window.count(s[right])) {
            window.erase(s[left]);   // shrink from the left
            left++;
        }
        window.insert(s[right]);     // grow on the right
        best = max(best, right - left + 1);
    }
    return best;
}`;
  function lsubFrames(s) {
    const a = s.split(''), F = [], win = [];
    let left = 0, best = 0, bl = 0, br = -1;
    const winMarks = (l, r) => range(l, r, 'done');
    F.push({ arr: a, vars: { left: 0, best: 0, window: '{ }' }, line: 3, msg: 'The window starts empty. <b>right</b> will grow it, <b>left</b> will shrink it.' });
    for (let right = 0; right < a.length; right++) {
      const c = a[right];
      const dupAt = win.includes(c) ? a.indexOf(c, left) : -1;
      F.push({ arr: a, ptrs: { left, right }, range: left < right ? [left, right - 1] : null, marks: Object.assign(winMarks(left, right - 1), { [right]: dupAt >= 0 ? 'no' : 'active' }, dupAt >= 0 ? { [dupAt]: 'no' } : {}), vars: { left, right, best, window: setStr(win) }, line: 5, msg: `Next letter: <b>'${c}'</b>. ${dupAt >= 0 ? `It is already in the window (index ${dupAt}). We must shrink.` : 'Not in the window. Good.'}` });
      while (win.includes(c)) {
        const out = a[left];
        win.splice(win.indexOf(out), 1);
        left++;
        F.push({ arr: a, ptrs: { left, right }, range: left < right ? [left, right - 1] : null, marks: Object.assign({ [left - 1]: 'dim' }, winMarks(left, right - 1), { [right]: win.includes(c) ? 'no' : 'active' }), vars: { left, right, best, window: setStr(win) }, line: [6, 7], msg: `Drop <b>'${out}'</b> from the left. ${win.includes(c) ? `'${c}' is still inside, keep shrinking.` : `Now '${c}' is no longer inside.`}` });
      }
      win.push(c);
      const len = right - left + 1;
      const nb = len > best;
      if (nb) { best = len; bl = left; br = right; }
      F.push({ arr: a, ptrs: { left, right }, range: [left, right], marks: Object.assign(winMarks(left, right), nb ? range(left, right, 'found') : {}), vars: { left, right, size: len, best, window: setStr(win) }, line: [9, 10], msg: `Add '${c}'. The window "${a.slice(left, right + 1).join('')}" has ${len} letter${len > 1 ? 's' : ''}. ${nb ? '<b>New best!</b>' : `Best stays ${best}.`}` });
    }
    F.push({ arr: a, range: br >= 0 ? [bl, br] : null, marks: br >= 0 ? range(bl, br, 'found') : {}, vars: { best }, line: 12, result: best, msg: `Done. The longest stretch with no repeats is "${a.slice(bl, br + 1).join('')}": length <b>${best}</b>.` });
    return F;
  }

  DSA.problem({
    slug: 'longest-substring-no-repeat', cat: 'sliding-window', n: 2,
    title: 'Longest Substring Without Repeating Characters', diff: 'Medium', pattern: 'Sliding window + hash set', chapter: 'hash-tables',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>You get a string. Find the <b>longest unbroken stretch of letters with no letter repeated</b>, and return its length.</p>
<p>Example: <code>"mamba"</code> → <b>3</b> ("amb" or "mba"). The stretch must be connected: you can't skip letters.</p>`,
        visual(stage) {
          const a = 'mamba'.split('');
          DSA.scene(stage, {
            build: () => [
              { arr: a, msg: 'Which connected stretch has no repeated letter?' },
              { arr: a, range: [0, 2], marks: { 0: 'no', 2: 'no' }, msg: '"mam" repeats m. Not allowed.' },
              { arr: a, range: [1, 3], marks: range(1, 3, 'found'), msg: '"amb": all different, length 3.' },
              { arr: a, range: [1, 4], marks: { 1: 'no', 4: 'no' }, msg: '"amba" repeats a. So the answer is <b>3</b>.' },
            ],
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'The slow way: check every substring', tag: 'Idea',
        text: `<p>Start at each position and stretch right until a letter repeats. Track the longest.</p>
<p>Many starts × many lengths → about <b>O(n²)</b> work. Worse, we keep re-checking letters we already looked at.</p>`,
        visual(stage) {
          const a = 'abcab'.split('');
          DSA.scene(stage, {
            speed: 650,
            build() {
              const F = []; let best = 0;
              for (let i = 0; i < a.length; i++) {
                const seen = new Set();
                for (let j = i; j < a.length; j++) {
                  if (seen.has(a[j])) { F.push({ arr: a, range: [i, j], marks: Object.assign(range(i, j - 1, 'cmp'), { [j]: 'no' }), vars: { start: i, best }, msg: `From ${i}: '${a[j]}' repeats. Stop.` }); break; }
                  seen.add(a[j]); best = Math.max(best, j - i + 1);
                  F.push({ arr: a, range: [i, j], marks: range(i, j, 'cmp'), vars: { start: i, best }, msg: `From ${i}: "${a.slice(i, j + 1).join('')}" is fine.` });
                }
              }
              return F;
            },
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'The key idea: a window that grows and shrinks', tag: 'Analogy',
        text: `<p>Think of a <b>caterpillar</b> crawling along the string. Its head (<b>right</b>) moves forward one letter at a time. If the head lands on a letter already inside its body, the tail (<b>left</b>) moves forward until that old copy is gone.</p>
<p>A <b>hash set</b> tells us in O(1) what's in the body. Each letter enters once and leaves once → <b>O(n)</b>.</p>`,
        visual(stage) {
          const a = 'abcab'.split('');
          DSA.scene(stage, {
            speed: 1400,
            build: () => [
              { arr: a, ptrs: { left: 0, right: 2 }, range: [0, 2], marks: range(0, 2, 'done'), vars: { window: '{ a, b, c }' }, msg: 'The body holds "abc". Head at c.' },
              { arr: a, ptrs: { left: 0, right: 3 }, range: [0, 2], marks: Object.assign(range(0, 2, 'done'), { 0: 'no', 3: 'no' }), vars: { window: '{ a, b, c }' }, msg: 'Head moves to <b>a</b>, but a is already in the body!' },
              { arr: a, ptrs: { left: 1, right: 3 }, range: [1, 3], marks: Object.assign({ 0: 'dim' }, range(1, 3, 'done')), vars: { window: '{ b, c, a }' }, msg: 'Tail steps forward past the old a. Body: "bca". No re-checking needed.' },
            ],
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>For each new letter at <code>right</code>:</p>
<ol><li>While it is already in the window → remove <code>s[left]</code> and move <code>left</code> on.</li><li>Add the letter, and update <code>best</code> with the window size.</li></ol>`,
        visual(stage) {
          V.player(stage, {
            code: LSUB_CODE, codeTitle: 'longest_substring.cpp',
            inputs: [{ name: 's', label: 's', value: 'zxyzabyc' }],
            parse: (v) => ({ s: parseWord(v.s, 's', { lower: true }) }),
            build: (d) => lsubFrames(d.s),
            view: (b) => V.arrayView(b),
            legend: [['done', 'inside the window'], ['active', 'new letter'], ['no', 'repeat'], ['found', 'best window']],
            random: () => ({ s: randWord(10, 'abcde') }),
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'What are the time and extra space?', options: ['O(n²) time, O(1) space', 'O(n) time, O(k) space (k = different letters)', 'O(n log n) time, O(n) space', 'O(n) time, O(1) space always'], answer: 1, why: 'Each letter is added once and removed at most once, so O(n). The set holds at most one copy of each different letter.' },
          { q: 'What is the answer for "aaaa"?', options: ['0', '4', '1', '2'], answer: 2, why: 'Any stretch of two letters repeats a, so the best is a single letter.' },
          { q: 'Why is the inner while loop not O(n²) overall?', options: ['It never runs', 'left only moves forward, at most n times in total', 'The set is sorted', 'Because strings are short'], answer: 1, why: 'Across the whole run, left goes from 0 to at most n. The inner loop shares that budget.' },
        ],
      },
    ],
  });

  /* ===================== 3. Longest Repeating Character Replacement ===================== */
  const REP_CODE = `
int characterReplacement(string s, int k) {
    int count[26] = {0};            // letters inside the window
    int left = 0, maxf = 0, best = 0;
    for (int right = 0; right < s.size(); right++) {
        maxf = max(maxf, ++count[s[right] - 'A']);
        // letters to change = window size - most common letter
        while ((right - left + 1) - maxf > k) {
            count[s[left] - 'A']--; // too many changes: shrink
            left++;
        }
        best = max(best, right - left + 1);
    }
    return best;
}`;
  function repFrames(s, k) {
    const a = s.split(''), letters = uniq(s), cnt = {}, F = [];
    let left = 0, maxf = 0, best = 0, bl = 0, br = -1;
    const sub = (hi) => ({ grid: [letters.map((c) => cnt[c] || 0)], colLabels: letters, rowLabels: ['count'], marks: hi ? { ['0,' + letters.indexOf(hi[0])]: hi[1] } : {} });
    F.push({ arr: a, sub: sub(), vars: { k, left: 0, maxf: 0, best: 0 }, line: 3, msg: `We may change up to <b>${k}</b> letter${k === 1 ? '' : 's'}. The table counts the letters inside the window.` });
    for (let right = 0; right < a.length; right++) {
      const c = a[right];
      cnt[c] = (cnt[c] || 0) + 1;
      maxf = Math.max(maxf, cnt[c]);
      let len = right - left + 1;
      F.push({ arr: a, ptrs: { left, right }, range: [left, right], marks: Object.assign(range(left, right - 1, 'done'), { [right]: 'active' }), sub: sub([c, 'active']), vars: { k, left, right, size: len, maxf, changes: len - maxf, best }, line: 5, msg: `Add <b>${c}</b> (count ${cnt[c]}). Most common letter appears <b>${maxf}</b> time${maxf === 1 ? "" : "s"}, so we'd change ${len} − ${maxf} = <b>${len - maxf}</b> letter${len - maxf === 1 ? '' : 's'}.` });
      while (right - left + 1 - maxf > k) {
        const out = a[left];
        len = right - left + 1;
        F.push({ arr: a, ptrs: { left, right }, range: [left, right], marks: Object.assign(range(left, right, 'done'), { [left]: 'no' }), sub: sub([out, 'no']), vars: { k, left, right, size: len, maxf, changes: len - maxf, best }, line: 7, msg: `${len - maxf} changes &gt; k = ${k}. Too many! Drop <b>${out}</b> from the left.` });
        cnt[out]--; left++;
        F.push({ arr: a, ptrs: { left, right }, range: [left, right], marks: Object.assign({ [left - 1]: 'dim' }, range(left, right, 'done')), sub: sub(), vars: { k, left, right, size: right - left + 1, maxf, best }, line: [8, 9], msg: `Window is now "${a.slice(left, right + 1).join('')}".` });
      }
      len = right - left + 1;
      const nb = len > best;
      if (nb) { best = len; bl = left; br = right; }
      F.push({ arr: a, ptrs: { left, right }, range: [left, right], marks: range(left, right, nb ? 'found' : 'done'), sub: sub(), vars: { k, left, right, size: len, maxf, best }, line: 11, msg: `This window is OK (size ${len}). ${nb ? '<b>New best!</b>' : `Best stays ${best}.`}` });
    }
    F.push({ arr: a, range: [bl, br], marks: range(bl, br, 'found'), sub: sub(), vars: { k, best }, line: 13, result: best, msg: `Done. Window "${a.slice(bl, br + 1).join('')}" can become all one letter with ≤ ${k} change${k === 1 ? '' : 's'}. Answer: <b>${best}</b>.` });
    return F;
  }

  DSA.problem({
    slug: 'char-replacement', cat: 'sliding-window', n: 3,
    title: 'Longest Repeating Character Replacement', diff: 'Medium', pattern: 'Sliding window + letter counts', chapter: 'arrays',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>You get a string of capital letters and a number <b>k</b>. You may change up to k letters into any other letter. What is the <b>longest stretch of one repeated letter</b> you can make?</p>
<p>Example: <code>"BBAB"</code>, k = 1 → <b>4</b>: change the A to B and get "BBBB".</p>`,
        visual(stage) {
          DSA.scene(stage, {
            build: () => [
              { arr: ['B', 'B', 'A', 'B'], vars: { k: 1 }, msg: 'We may change <b>1</b> letter.' },
              { arr: ['B', 'B', 'A', 'B'], marks: { 2: 'active' }, vars: { k: 1 }, msg: 'Change the A…' },
              { arr: ['B', 'B', 'B', 'B'], marks: range(0, 3, 'found'), vars: { k: 1 }, msg: '…and we get four B in a row. Answer: <b>4</b>.' },
            ],
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'The slow way: test every substring', tag: 'Idea',
        text: `<p>For every start and every end, count the letters, and check if <code>size − (most common count) ≤ k</code>.</p>
<p>That is <b>O(n²)</b> windows (or worse if you recount each time). Too slow for long strings.</p>`,
        visual(stage) {
          const a = ['A', 'B', 'A', 'C'], k = 1;
          DSA.scene(stage, {
            speed: 650,
            build() {
              const F = []; let best = 0;
              for (let i = 0; i < a.length; i++) {
                const c = {}; let mf = 0;
                for (let j = i; j < a.length; j++) {
                  c[a[j]] = (c[a[j]] || 0) + 1; mf = Math.max(mf, c[a[j]]);
                  const ch = j - i + 1 - mf, ok = ch <= k;
                  if (ok) best = Math.max(best, j - i + 1);
                  F.push({ arr: a, range: [i, j], marks: range(i, j, ok ? 'cmp' : 'no'), vars: { k, changes: ch, best }, msg: `"${a.slice(i, j + 1).join('')}" needs ${ch} change${ch === 1 ? '' : 's'}: ${ok ? 'OK' : 'too many'}.` });
                }
              }
              return F;
            },
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'The key idea: keep the majority, change the rest', tag: 'Analogy',
        text: `<p>Picture a row of shirts. To make them all one colour, keep the <b>most common colour</b> and repaint the others. Repaints needed = <b>window size − most common count</b>.</p>
<p>So slide a window. Grow it on the right. If repaints needed go above <b>k</b>, shrink from the left. Count letters in a small table so each check is O(1) → <b>O(n)</b> total.</p>`,
        visual(stage) {
          const a = ['A', 'A', 'B', 'C', 'A'];
          const g = (A, B, C) => ({ grid: [[A, B, C]], colLabels: ['A', 'B', 'C'], rowLabels: ['count'] });
          DSA.scene(stage, {
            speed: 1600,
            build: () => [
              { arr: a, range: [0, 2], marks: range(0, 2, 'done'), sub: g(2, 1, 0), vars: { k: 1, changes: 1 }, msg: '"AAB": most common is A (2). Repaint 3 − 2 = <b>1</b>. OK with k = 1.' },
              { arr: a, range: [0, 3], marks: Object.assign(range(0, 3, 'done'), { 3: 'no' }), sub: g(2, 1, 1), vars: { k: 1, changes: 2 }, msg: '"AABC": repaint 4 − 2 = <b>2</b> &gt; 1. Too many!' },
              { arr: a, range: [1, 3], marks: Object.assign({ 0: 'dim' }, range(1, 3, 'done')), sub: g(1, 1, 1), vars: { k: 1, changes: 2 }, msg: 'Shrink from the left. The table updates in O(1).' },
            ],
            view: combo((b) => V.arrayView(b), (b) => V.gridView(b)),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>For each new letter at <code>right</code>:</p>
<ol><li>Count it and update <code>maxf</code> (the most common count).</li><li>While <code>size − maxf &gt; k</code> → drop <code>s[left]</code>.</li><li>Update <code>best</code>.</li></ol>
<div class="tip">Trick: we never lower <code>maxf</code> when shrinking. A smaller maxf can't give a bigger answer, so the result stays correct.</div>`,
        visual(stage) {
          V.player(stage, {
            code: REP_CODE, codeTitle: 'char_replacement.cpp',
            inputs: [{ name: 's', label: 's', value: 'ABAABCBBA' }, { name: 'k', label: 'k', value: '1', small: true, numeric: true }],
            parse: (v) => ({ s: parseWord(v.s, 's', { upper: true }), k: V.parseInt1(v.k, 'k', 0, 13) }),
            build: (d) => repFrames(d.s, d.k),
            view: combo((b) => V.arrayView(b), (b) => V.gridView(b)),
            legend: [['done', 'inside the window'], ['active', 'new letter'], ['no', 'leaving'], ['found', 'best window']],
            random: () => ({ s: randWord(10, 'ABC'), k: String(Math.floor(Math.random() * 3)) }),
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'Window "ABBAB", k = 1. How many changes does it need?', options: ['1', '2', '3', '0'], answer: 1, why: 'Size 5, most common letter B appears 3 times: 5 − 3 = 2 changes, which is more than k = 1.' },
          { q: 'Time and extra space of the window solution?', options: ['O(n) time, O(1) space (26 counters)', 'O(n²) time, O(n) space', 'O(n log n) time, O(1) space', 'O(n · k) time, O(k) space'], answer: 0, why: 'left and right each move at most n times, and the count table has a fixed 26 slots.' },
          { q: '"AAAA", k = 2. Answer?', options: ['2', '6', '4', '3'], answer: 2, why: 'The whole string is already one letter: length 4. Changes cannot make the string longer.' },
        ],
      },
    ],
  });

  /* ===================== 4. Permutation in String ===================== */
  const PERM_CODE = `
bool checkInclusion(string s1, string s2) {
    if (s1.size() > s2.size()) return false;
    vector<int> need(26, 0), have(26, 0);
    for (char c : s1) need[c - 'a']++;      // letters we want
    int w = s1.size();                       // the window width never changes
    for (int i = 0; i < s2.size(); i++) {
        have[s2[i] - 'a']++;                 // a letter enters on the right
        if (i >= w) have[s2[i - w] - 'a']--; // a letter leaves on the left
        if (have == need) return true;       // same counts = a reordering!
    }
    return false;
}`;
  function permFrames(s1, s2) {
    const a = s2.split(''), F = [];
    const letters = Array.from(new Set((s1 + s2).split(''))).sort();
    const need = {}, have = {};
    for (const c of s1) need[c] = (need[c] || 0) + 1;
    const w = s1.length;
    const sub = (full) => {
      const marks = {};
      letters.forEach((c, j) => { if (full && ((need[c] || 0) || (have[c] || 0))) marks['1,' + j] = (need[c] || 0) === (have[c] || 0) ? 'done' : 'no'; });
      return { grid: [letters.map((c) => need[c] || 0), letters.map((c) => have[c] || 0)], colLabels: letters, rowLabels: ['need', 'have'], marks };
    };
    if (w > a.length) {
      F.push({ arr: a, sub: sub(false), vars: { w }, line: 2, result: false, msg: `s1 is longer than s2, so it can't fit. Return <b>false</b>.` });
      return F;
    }
    F.push({ arr: a, sub: sub(false), vars: { s1, w }, line: [4, 5], msg: `Count the letters of "<b>${s1}</b>". We slide a window of exactly <b>${w}</b> letters over s2.` });
    for (let i = 0; i < a.length; i++) {
      have[a[i]] = (have[a[i]] || 0) + 1;
      const l = Math.max(0, i - w + 1);
      F.push({ arr: a, ptrs: { i }, range: [l, i], marks: Object.assign(range(l, i - 1, 'done'), { [i]: 'active' }, i >= w ? { [i - w]: 'no' } : {}), sub: sub(false), vars: { w, i }, line: 7, msg: `<b>${a[i]}</b> enters the window.${i >= w ? ` <b>${a[i - w]}</b> is about to leave.` : ''}` });
      if (i >= w) {
        have[a[i - w]]--;
        F.push({ arr: a, ptrs: { i }, range: [l, i], marks: Object.assign({ [i - w]: 'dim' }, range(l, i, 'done')), sub: sub(false), vars: { w, i }, line: 8, msg: `${a[i - w]} leaves. The window is "${a.slice(l, i + 1).join('')}".` });
      }
      if (i >= w - 1) {
        const eq = letters.every((c) => (need[c] || 0) === (have[c] || 0));
        if (eq) {
          F.push({ arr: a, ptrs: { i }, range: [l, i], marks: range(l, i, 'found'), sub: sub(true), vars: { w, i }, line: 9, result: true, msg: `Every count matches! "${a.slice(l, i + 1).join('')}" is a reordering of "${s1}". Return <b>true</b>.` });
          return F;
        }
        F.push({ arr: a, ptrs: { i }, range: [l, i], marks: range(l, i, 'done'), sub: sub(true), vars: { w, i }, line: 9, msg: 'Compare the two rows: the red cells differ, so not a match yet.' });
      } else {
        F.push({ arr: a, ptrs: { i }, range: [l, i], marks: range(l, i, 'done'), sub: sub(false), vars: { w, i }, line: 9, msg: `Only ${i + 1} of ${w} letters so far. Keep filling the window.` });
      }
    }
    F.push({ arr: a, marks: Object.fromEntries(a.map((_, k) => [k, 'dim'])), sub: sub(false), vars: { w }, line: 11, result: false, msg: `No window matched. Return <b>false</b>.` });
    return F;
  }

  DSA.problem({
    slug: 'permutation-in-string', cat: 'sliding-window', n: 4,
    title: 'Permutation in String', diff: 'Medium', pattern: 'Fixed-size window + letter counts', chapter: 'hash-tables',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>You get two strings, <b>s1</b> and <b>s2</b>. Does s2 contain a <b>connected piece that uses exactly the letters of s1, in any order</b>?</p>
<p>Example: s1 = <code>"tab"</code>, s2 = <code>"xbatz"</code> → <b>true</b>, because "bat" is "tab" reordered.</p>`,
        visual(stage) {
          const a = 'xbatz'.split('');
          DSA.scene(stage, {
            build: () => [
              { arr: a, vars: { s1: 'tab' }, msg: 'Is some 3-letter piece of s2 a shuffle of "tab"?' },
              { arr: a, range: [0, 2], marks: range(0, 2, 'no'), vars: { s1: 'tab' }, msg: '"xba": has an x. No.' },
              { arr: a, range: [1, 3], marks: range(1, 3, 'found'), vars: { s1: 'tab' }, msg: '"bat": same letters as "tab"! Answer <b>true</b>.' },
            ],
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'The slow way: recount every window', tag: 'Idea',
        text: `<p>Look at every piece of s2 with the same length as s1, and count its letters from scratch (or sort it) to compare.</p>
<p>With n windows and m letters each, that is <b>O(n · m)</b> work. We keep recounting letters the windows share.</p>`,
        visual(stage) {
          const a = 'cbdab'.split(''), m = 2;
          DSA.scene(stage, {
            speed: 900,
            build() {
              const F = [];
              for (let i = 0; i + m <= a.length; i++) {
                const piece = a.slice(i, i + m);
                const ok = piece.slice().sort().join('') === 'ab';
                F.push({ arr: a, range: [i, i + m - 1], marks: range(i, i + m - 1, ok ? 'found' : 'cmp'), vars: { s1: 'ab', recounted: m * (i + 1) }, msg: `Recount "${piece.join('')}" from scratch: ${ok ? 'match!' : 'no.'}` });
                if (ok) break;
              }
              return F;
            },
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'The key idea: slide, adding one and removing one', tag: 'Analogy',
        text: `<p>Two words are reorderings of each other when they have <b>the same letter counts</b>. Think of a bag of Scrabble tiles.</p>
<p>Slide a window of fixed width over s2. Each step, <b>one tile enters on the right and one leaves on the left</b>, so updating the counts costs O(1). Comparing two 26-slot tables is also constant → <b>O(n)</b> total.</p>`,
        visual(stage) {
          const a = 'cbdab'.split('');
          const g = (hv) => ({ grid: [[1, 1, 0, 0], hv], colLabels: ['a', 'b', 'c', 'd'], rowLabels: ['need', 'have'] });
          DSA.scene(stage, {
            speed: 1500,
            build: () => [
              { arr: a, range: [0, 1], marks: range(0, 1, 'done'), sub: g([0, 1, 1, 0]), msg: 'Window "cb". Need one a and one b.' },
              { arr: a, range: [1, 2], marks: Object.assign({ 0: 'dim' }, range(1, 2, 'done')), sub: g([0, 1, 0, 1]), msg: 'Slide: d enters, c leaves. Just two counts change.' },
              { arr: a, range: [2, 3], marks: Object.assign({ 1: 'dim' }, range(2, 3, 'done')), sub: g([1, 0, 0, 1]), msg: 'a enters, b leaves.' },
              { arr: a, range: [3, 4], marks: range(3, 4, 'found'), sub: Object.assign(g([1, 1, 0, 0]), { marks: { '1,0': 'done', '1,1': 'done' } }), msg: 'b enters, d leaves. The rows match: <b>true</b>!' },
            ],
            view: combo((b) => V.arrayView(b), (b) => V.gridView(b)),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>Count the letters of s1 into <code>need</code>. Then for each index <code>i</code> of s2:</p>
<ol><li>Add <code>s2[i]</code> to <code>have</code>.</li><li>If the window is too wide, remove <code>s2[i − w]</code>.</li><li>If <code>have == need</code> → true.</li></ol>`,
        visual(stage) {
          V.player(stage, {
            code: PERM_CODE, codeTitle: 'permutation_in_string.cpp',
            inputs: [{ name: 's1', label: 's1', value: 'odg', small: true }, { name: 's2', label: 's2', value: 'xgodkdog' }],
            parse: (v) => ({ s1: parseWord(v.s1, 's1', { max: 5, lower: true }), s2: parseWord(v.s2, 's2', { max: 12, lower: true }) }),
            build: (d) => permFrames(d.s1, d.s2),
            view: combo((b) => V.arrayView(b), (b) => V.gridView(b)),
            legend: [['done', 'in the window / count matches'], ['active', 'entering'], ['no', 'leaving / count differs'], ['found', 'match']],
            random: () => ({ s1: randWord(3, 'abcd'), s2: randWord(9, 'abcd') }),
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'Why does the window always have the same width?', options: ['To save memory', 'A reordering of s1 has exactly s1.size() letters', 'Because s2 is sorted', 'It does not need to'], answer: 1, why: 'Any piece that is a shuffle of s1 must be exactly as long as s1.' },
          { q: 'Time of this solution (n = length of s2)?', options: ['O(n²)', 'O(n log n)', 'O(n) (each step does 26 work at most)', 'O(26ⁿ)'], answer: 2, why: 'One pass; each step does O(1) updates plus a 26-slot comparison, a constant.' },
          { q: 's1 = "ab", s2 = "xbyaoo". Answer?', options: ['true', 'false'], answer: 1, why: 'The two-letter pieces are xb, by, ya, ao, oo. None has exactly one a and one b.' },
        ],
      },
    ],
  });

  /* ===================== 5. Minimum Window Substring ===================== */
  const MINW_CODE = `
string minWindow(string s, string t) {
    unordered_map<char, int> need, have;
    for (char c : t) need[c]++;
    int formed = 0, left = 0;          // formed = letters we have enough of
    int bestLen = INT_MAX, bestL = 0;
    for (int right = 0; right < s.size(); right++) {
        char c = s[right];
        have[c]++;
        if (need.count(c) && have[c] == need[c]) formed++;
        while (formed == need.size()) {     // window covers t: try to shrink
            if (right - left + 1 < bestLen) {
                bestLen = right - left + 1;
                bestL = left;
            }
            char out = s[left++];
            have[out]--;
            if (need.count(out) && have[out] < need[out]) formed--;
        }
    }
    return bestLen == INT_MAX ? "" : s.substr(bestL, bestLen);
}`;
  function minwFrames(s, t) {
    const a = s.split(''), F = [];
    const letters = uniq(t), need = {}, have = {};
    for (const c of t) need[c] = (need[c] || 0) + 1;
    const req = letters.length;
    let formed = 0, left = 0, bestLen = Infinity, bestL = 0;
    const sub = () => ({
      grid: [letters.map((c) => need[c]), letters.map((c) => have[c] || 0)], colLabels: letters, rowLabels: ['need', 'have'],
      marks: Object.fromEntries(letters.map((c, j) => ['1,' + j, (have[c] || 0) >= need[c] ? 'done' : 'no'])),
    });
    const bestStr = () => (bestLen === Infinity ? '—' : '"' + s.substr(bestL, bestLen) + '"');
    const vv = (o) => Object.assign({ formed: formed + ' / ' + req }, o, { best: bestStr() });
    F.push({ arr: a, sub: sub(), vars: vv({}), line: [3, 4], msg: `Count what "<b>${t}</b>" needs. <b>formed</b> counts how many different letters we have enough of: we need all <b>${req}</b>.` });
    for (let right = 0; right < a.length; right++) {
      const c = a[right];
      have[c] = (have[c] || 0) + 1;
      const hit = need[c] && have[c] === need[c];
      if (hit) formed++;
      F.push({ arr: a, ptrs: { left, right }, range: [left, right], marks: Object.assign(range(left, right - 1, 'cmp'), { [right]: 'active' }), sub: sub(), vars: vv({ left, right }), line: hit ? [9, 8] : 8, msg: `Add <b>${c}</b>. ${need[c] ? (hit ? `Now we have enough ${c}: formed = ${formed}.` : `We need ${c}, but ${have[c] < need[c] ? 'not enough yet' : 'we already had enough'}.`) : 'Not a letter we need.'}` });
      while (formed === req) {
        const len = right - left + 1;
        const nb = len < bestLen;
        if (nb) { bestLen = len; bestL = left; }
        F.push({ arr: a, ptrs: { left, right }, range: [left, right], marks: range(left, right, nb ? 'found' : 'done'), sub: sub(), vars: vv({ left, right, size: len }), line: nb ? [11, 12, 13] : 10, msg: `The window "${a.slice(left, right + 1).join('')}" covers everything. ${nb ? `<b>Smallest so far</b> (${len}).` : `Not smaller than ${bestLen}.`} Try shrinking.` });
        const out = a[left++];
        have[out]--;
        const lost = need[out] && have[out] < need[out];
        if (lost) formed--;
        F.push({ arr: a, ptrs: { left, right }, range: left <= right ? [left, right] : null, marks: Object.assign({ [left - 1]: lost ? 'no' : 'dim' }, range(left, right, 'cmp')), sub: sub(), vars: vv({ left, right }), line: lost ? [17, 15, 16] : [15, 16], msg: `Drop <b>${out}</b> from the left. ${lost ? `Now we're short of ${out}: formed = ${formed}. Grow again.` : 'Still covered, keep shrinking.'}` });
      }
    }
    const ans = bestLen === Infinity ? '' : s.substr(bestL, bestLen);
    F.push({ arr: a, range: ans ? [bestL, bestL + bestLen - 1] : null, marks: ans ? range(bestL, bestL + bestLen - 1, 'found') : {}, sub: sub(), vars: { best: ans ? '"' + ans + '"' : '""' }, line: 20, result: ans, msg: ans ? `Done. The smallest window is <b>"${ans}"</b> (length ${bestLen}).` : `No window covers all of "${t}". Return an empty string <b>""</b>.` });
    return F;
  }

  DSA.problem({
    slug: 'min-window-substring', cat: 'sliding-window', n: 5,
    title: 'Minimum Window Substring', diff: 'Hard', pattern: 'Sliding window: grow until valid, then shrink', chapter: 'hash-tables',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>You get a long string <b>s</b> and a short string <b>t</b>. Find the <b>shortest connected piece of s that contains every letter of t</b> (repeats count too). If none exists, return "".</p>
<p>Example: s = <code>"XAYBAB"</code>, t = <code>"AB"</code> → <b>"BA"</b>.</p>`,
        visual(stage) {
          const a = 'XAYBAB'.split('');
          DSA.scene(stage, {
            build: () => [
              { arr: a, vars: { t: 'AB' }, msg: 'Find the shortest piece containing an A and a B.' },
              { arr: a, range: [1, 3], marks: range(1, 3, 'cmp'), vars: { t: 'AB' }, msg: '"AYB" works (length 3)…' },
              { arr: a, range: [3, 4], marks: range(3, 4, 'found'), vars: { t: 'AB' }, msg: '…but "BA" is shorter (length 2). Answer: <b>"BA"</b>.' },
            ],
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'The slow way: test every piece', tag: 'Idea',
        text: `<p>Try every start and every end, and check whether the piece contains all of t.</p>
<p>There are about n² pieces and each check costs time too → <b>O(n²)</b> or worse. Much too slow for long texts.</p>`,
        visual(stage) {
          const a = 'BXAB'.split('');
          DSA.scene(stage, {
            speed: 600,
            build() {
              const F = []; let best = '—';
              for (let i = 0; i < a.length; i++) for (let j = i; j < a.length; j++) {
                const p = a.slice(i, j + 1).join('');
                const ok = p.includes('A') && p.includes('B');
                if (ok && (best === '—' || p.length < best.length)) best = p;
                F.push({ arr: a, range: [i, j], marks: range(i, j, ok ? 'found' : 'cmp'), vars: { t: 'AB', best }, msg: `"${p}": ${ok ? 'covers A and B' : 'missing a letter'}.` });
              }
              return F;
            },
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'The key idea: stretch, then squeeze', tag: 'Analogy',
        text: `<p>Think of a <b>rubber band</b> on the string. Stretch the right end until the band holds everything t needs. Then <b>squeeze the left end</b> as far as you can while it still holds everything. Record the size, then stretch again.</p>
<p>A counter called <b>formed</b> tells us in O(1) whether the window is complete. Each end only moves forward → <b>O(n)</b>.</p>`,
        visual(stage) {
          const a = 'XAYBAB'.split('');
          DSA.scene(stage, {
            speed: 1400,
            build: () => [
              { arr: a, ptrs: { left: 0, right: 3 }, range: [0, 3], marks: range(0, 3, 'done'), vars: { formed: '2 / 2' }, msg: 'Stretch right until A and B are both inside: "XAYB".' },
              { arr: a, ptrs: { left: 1, right: 3 }, range: [1, 3], marks: Object.assign({ 0: 'dim' }, range(1, 3, 'found')), vars: { formed: '2 / 2' }, msg: 'Squeeze: drop X. Still complete. Best: "AYB".' },
              { arr: a, ptrs: { left: 2, right: 4 }, range: [2, 4], marks: range(2, 4, 'cmp'), vars: { formed: '2 / 2' }, msg: 'Dropping A broke it, so stretch right to the next A.' },
              { arr: a, ptrs: { left: 3, right: 4 }, range: [3, 4], marks: range(3, 4, 'found'), vars: { formed: '2 / 2' }, msg: 'Squeeze off Y: "BA". New best, length 2!' },
            ],
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>Move <code>right</code> forward one letter at a time:</p>
<ol><li>Count the letter. If it now has enough copies, <code>formed++</code>.</li><li>While <code>formed</code> equals the number of different letters in t: record the window, then drop <code>s[left]</code>.</li></ol>`,
        visual(stage) {
          V.player(stage, {
            code: MINW_CODE, codeTitle: 'min_window.cpp',
            inputs: [{ name: 's', label: 's', value: 'CBWAXEFCAEB' }, { name: 't', label: 't', value: 'CAE', small: true }],
            parse: (v) => ({ s: parseWord(v.s, 's', { upper: true, max: 14 }), t: parseWord(v.t, 't', { upper: true, max: 4 }) }),
            build: (d) => minwFrames(d.s, d.t),
            view: combo((b) => V.arrayView(b), (b) => V.gridView(b)),
            legend: [['cmp', 'inside the window'], ['active', 'new letter'], ['done', 'enough of this letter'], ['no', 'short of it'], ['found', 'smallest window']],
            random: () => ({ s: randWord(11, 'ABCDE'), t: randWord(2 + Math.floor(Math.random() * 2), 'ABC') }),
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'When do we try to shrink the window?', options: ['After every letter', 'Only when the window contains all of t', 'When the window is longer than t', 'Never'], answer: 1, why: 'Shrinking only makes sense once the window is complete: we look for the smallest complete window.' },
          { q: 't = "AAB". How many different letters must formed reach?', options: ['3', '1', '2', '0'], answer: 2, why: 'formed counts different letters with enough copies: A (needs 2) and B (needs 1), so 2.' },
          { q: 'Time of this solution?', options: ['O(n²)', 'O(n + m) (n = |s|, m = |t|)', 'O(n log n)', 'O(n · m)'], answer: 1, why: 'Counting t is O(m). Then left and right each move forward at most n times.' },
        ],
      },
    ],
  });

  /* ===================== 6. Sliding Window Maximum ===================== */
  const SWM_CODE = `
vector<int> maxSlidingWindow(vector<int>& nums, int k) {
    deque<int> dq;                    // indexes; values get smaller front -> back
    vector<int> ans;
    for (int i = 0; i < nums.size(); i++) {
        if (!dq.empty() && dq.front() <= i - k)
            dq.pop_front();           // the front slid out of the window
        while (!dq.empty() && nums[dq.back()] <= nums[i])
            dq.pop_back();            // smaller values can never be the max now
        dq.push_back(i);
        if (i >= k - 1)
            ans.push_back(nums[dq.front()]);  // the front is the biggest
    }
    return ans;
}`;
  function swmFrames(nums, k) {
    const F = [], dq = [], ans = [];
    const items = () => dq.map((j) => ({ id: 'd' + j, v: `${nums[j]} (i${j})` }));
    const fr = (i, o) => {
      const l = Math.max(0, i - k + 1);
      return Object.assign({ arr: nums, ptrs: i >= 0 ? { i } : {}, range: i >= 0 ? [l, i] : null, vars: { k, ans: '[' + ans.join(', ') + ']' } }, o, { sub: Object.assign({ items: items(), tags: dq.length ? { front: 0, back: dq.length - 1 } : {} }, o.sub || {}) });
    };
    const winMarks = (i) => range(Math.max(0, i - k + 1), i, 'cmp');
    F.push(fr(-1, { line: [2, 3], msg: `The deque holds <b>indexes</b> of possible maximums, biggest value at the front. Window size k = <b>${k}</b>.` }));
    for (let i = 0; i < nums.length; i++) {
      F.push(fr(i, { marks: Object.assign(winMarks(i), { [i]: 'active' }), line: 4, msg: `Slide to i = ${i}: the window now ends at <b>${nums[i]}</b>.` }));
      if (dq.length && dq[0] <= i - k) {
        const j = dq[0];
        F.push(fr(i, { marks: Object.assign(winMarks(i), { [j]: 'no', [i]: 'active' }), sub: { marks: { 0: 'no' } }, line: 5, msg: `Index ${j} is no longer inside the window. Remove it from the front.` }));
        dq.shift();
        F.push(fr(i, { marks: Object.assign(winMarks(i), { [i]: 'active' }), line: 6, msg: 'Removed.' }));
      }
      while (dq.length && nums[dq[dq.length - 1]] <= nums[i]) {
        const j = dq[dq.length - 1];
        F.push(fr(i, { marks: Object.assign(winMarks(i), { [j]: 'no', [i]: 'active' }), sub: { marks: { [dq.length - 1]: 'no' } }, line: 7, msg: `${nums[j]} ≤ ${nums[i]}: ${nums[j]} is older and not bigger, so it can never be a maximum again. Pop it from the back.` }));
        dq.pop();
      }
      dq.push(i);
      F.push(fr(i, { marks: Object.assign(winMarks(i), { [i]: 'active' }), sub: { marks: { [dq.length - 1]: 'active' } }, line: 9, msg: `Push index ${i} (value ${nums[i]}) on the back.` }));
      if (i >= k - 1) {
        ans.push(nums[dq[0]]);
        F.push(fr(i, { marks: Object.assign(winMarks(i), { [dq[0]]: 'found' }), sub: { marks: { 0: 'found' } }, line: [11, 10], msg: `The window is full. Its maximum is the front of the deque: <b>${nums[dq[0]]}</b>.` }));
      }
    }
    F.push(fr(-1, { marks: {}, line: 13, result: ans.slice(), msg: `Done. The maximum of each window: <b>[${ans.join(', ')}]</b>.` }));
    return F;
  }

  DSA.problem({
    slug: 'sliding-window-max', cat: 'sliding-window', n: 6,
    title: 'Sliding Window Maximum', diff: 'Hard', pattern: 'Monotonic deque', chapter: 'stacks-queues',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>You get a list of numbers and a window size <b>k</b>. Slide a window of k numbers from left to right, one step at a time. For <b>each window position, report the biggest number</b>.</p>
<p>Example: <code>[2, 5, 1, 3, 4]</code>, k = 3 → <b>[5, 5, 4]</b>.</p>`,
        visual(stage) {
          const a = [2, 5, 1, 3, 4];
          DSA.scene(stage, {
            build: () => [
              { arr: a, range: [0, 2], marks: Object.assign(range(0, 2, 'cmp'), { 1: 'found' }), vars: { ans: '[5]' }, msg: 'Window [2, 5, 1]: max <b>5</b>.' },
              { arr: a, range: [1, 3], marks: Object.assign(range(1, 3, 'cmp'), { 1: 'found' }), vars: { ans: '[5, 5]' }, msg: 'Window [5, 1, 3]: max <b>5</b>.' },
              { arr: a, range: [2, 4], marks: Object.assign(range(2, 4, 'cmp'), { 4: 'found' }), vars: { ans: '[5, 5, 4]' }, msg: 'Window [1, 3, 4]: max <b>4</b>. Answer: [5, 5, 4].' },
            ],
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'The slow way: scan each window', tag: 'Idea',
        text: `<p>For every window position, look at all k numbers and take the largest.</p>
<p>That is about n windows × k numbers → <b>O(n · k)</b>. When k is large (say half the list) this is O(n²).</p>`,
        visual(stage) {
          const a = [2, 5, 1, 3, 4], k = 3;
          DSA.scene(stage, {
            speed: 550,
            build() {
              const F = []; let looks = 0;
              for (let s = 0; s + k <= a.length; s++) {
                let m = s;
                for (let j = s; j < s + k; j++) {
                  looks++; if (a[j] > a[m]) m = j;
                  F.push({ arr: a, range: [s, s + k - 1], marks: Object.assign(range(s, s + k - 1, 'cmp'), { [j]: 'active' }), vars: { looks }, msg: `Window ${s}: look at ${a[j]}.` });
                }
                F.push({ arr: a, range: [s, s + k - 1], marks: Object.assign(range(s, s + k - 1, 'cmp'), { [m]: 'found' }), vars: { looks }, msg: `Max of this window: ${a[m]}. We re-look at numbers we've seen before!` });
              }
              return F;
            },
            view: (b) => V.arrayView(b),
          });
        },
      },
      {
        title: 'The key idea: a line where nobody shorter stands behind', tag: 'Analogy',
        text: `<p>Imagine people waiting in a line, tallest at the front. A new, taller person arrives: everyone <b>shorter and older</b> behind gives up. They'll leave the window sooner <b>and</b> they are shorter, so they can never be the tallest.</p>
<p>This line is a <b>deque</b> (a queue you can pop from both ends) that stays in decreasing order. The front is always the window's max. Each index enters and leaves once → <b>O(n)</b>.</p>`,
        visual(stage) {
          const a = [2, 5, 1, 3, 4];
          const it = (js) => ({ items: js.map((j) => ({ id: 'd' + j, v: `${a[j]} (i${j})` })), tags: js.length ? { front: 0 } : {} });
          DSA.scene(stage, {
            speed: 1500,
            build: () => [
              { arr: a, marks: { 0: 'active' }, sub: it([0]), msg: '2 joins the line.' },
              { arr: a, marks: { 1: 'active', 0: 'no' }, sub: it([1]), msg: '5 arrives. 2 is shorter and older: it gives up.' },
              { arr: a, marks: { 2: 'active' }, sub: it([1, 2]), msg: '1 is shorter than 5, so it waits behind. Front = 5 = max.' },
              { arr: a, marks: { 3: 'active', 2: 'no' }, sub: it([1, 3]), msg: '3 arrives. 1 gives up. 5 is still the front.' },
              { arr: a, marks: { 4: 'active', 1: 'dim' }, sub: it([4]), msg: '5 slides out of the window, and 3 gives up to 4. Front = <b>4</b>.' },
            ],
            view: combo((b) => V.arrayView(b), (b) => V.stackView(b, { mode: 'queue', itemW: 64, itemH: 44, cap: 5 })),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>For each index <code>i</code>:</p>
<ol><li>If the front index has slid out of the window, pop it from the front.</li><li>Pop from the back every value ≤ <code>nums[i]</code>.</li><li>Push <code>i</code> on the back.</li><li>Once the window is full, the front holds the max.</li></ol>`,
        visual(stage) {
          V.player(stage, {
            code: SWM_CODE, codeTitle: 'sliding_window_max.cpp',
            inputs: [{ name: 'nums', label: 'nums', value: '4, 2, 6, 3, 1, 5, 2, 7' }, { name: 'k', label: 'k', value: '3', small: true, numeric: true }],
            parse(v) {
              const nums = V.parseNums(v.nums, { min: 1, max: 10, lo: -99, hi: 99 });
              const k = V.parseInt1(v.k, 'k', 1, 10);
              if (k > nums.length) throw new Error('k cannot be bigger than the number of values.');
              return { nums, k };
            },
            build: (d) => swmFrames(d.nums, d.k),
            view: (b, d) => combo((x) => V.arrayView(x), (x) => V.stackView(x, { mode: 'queue', itemW: 64, itemH: 44, cap: Math.max(3, Math.min(d.nums.length, 6)) }))(b),
            legend: [['cmp', 'inside the window'], ['active', 'new number'], ['no', 'removed'], ['found', 'window max']],
            random: () => ({ nums: V.randInts(8, 1, 9).join(', '), k: String(2 + Math.floor(Math.random() * 3)) }),
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'Why does the deque store indexes, not values?', options: ['Indexes are smaller', 'So we can tell when the front has slid out of the window', 'Deques cannot hold values', 'For sorting'], answer: 1, why: 'With an index we can check dq.front() <= i - k to see if it is outside the window.' },
          { q: 'Time and extra space?', options: ['O(n · k) time, O(1) space', 'O(n log n) time, O(n) space', 'O(n) time, O(k) space', 'O(n²) time, O(k) space'], answer: 2, why: 'Each index is pushed once and popped at most once. The deque never holds more than k indexes.' },
          { q: 'nums = [1, 3, 2], k = 2. Answer?', options: ['[3, 3]', '[1, 3]', '[3, 2]', '[2, 3]'], answer: 0, why: 'Windows [1, 3] → 3 and [3, 2] → 3.' },
        ],
      },
    ],
  });
})();
