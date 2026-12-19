/* Chapter 5 — Hash tables: key -> bucket, collisions & chaining, resizing, unordered_map / unordered_set */
(function () {
  const h = V.h;

  /* ---------- shared helpers ---------- */
  const codeSum = (key) => key.split('').reduce((s, c) => s + c.charCodeAt(0), 0);
  const hashOf = (key, size) => codeSum(key) % size;
  const emptyTable = (n) => Array.from({ length: n }, () => []);
  const cloneT = (t) => t.map((b) => b.slice());

  function parseKey(str) {
    const s = String(str).trim().toLowerCase();
    if (!s) throw new Error('Type a key first, for example "cat".');
    if (!/^[a-z]+$/.test(s)) throw new Error('Please use letters a to z only (no spaces or digits).');
    if (s.length > 8) throw new Error('Please keep keys to 8 letters or fewer.');
    return s;
  }

  // Keep one view alive across button presses so only the change animates.
  function keepView(make) {
    let p = null;
    return (b) => {
      if (!p) { const holder = h('div', { style: { width: '100%' } }); p = { holder, v: make(holder) }; }
      b.appendChild(p.holder);
      return p.v;
    };
  }

  /* ---------- the "hash machine" panel ----------
     calc: {key, upto, size, mod}  -> letter chips with codes, running sum, then  sum % size = bucket
           {num, size}             -> num % size = bucket
  */
  function calcPanel() {
    const el = h('div', { style: { minHeight: '64px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px', fontFamily: 'var(--mono)' } });
    const chip = (ch, code, cls) => h('span', {
      style: {
        display: 'inline-flex', flexDirection: 'column', alignItems: 'center', padding: '3px 8px', borderRadius: '8px', fontWeight: '700',
        border: '2px solid ' + (cls === 'on' ? 'var(--c-active)' : cls === 'done' ? 'var(--c-done)' : 'var(--line)'),
        background: cls === 'on' ? 'var(--c-active-soft)' : cls === 'done' ? 'var(--c-done-soft)' : 'var(--surface)',
        transition: 'background .3s, border-color .3s',
      },
    }, h('span', null, ch), h('span', { style: { fontSize: '11px', color: 'var(--muted)', fontWeight: '600' } }, String(code)));
    return {
      el,
      update(c) {
        el.innerHTML = '';
        if (!c) return;
        if (c.num != null) {
          el.appendChild(h('div', { class: 'fade-in', style: { fontSize: '16px' }, html: `${c.num} % ${c.size} = <b style="color:var(--accent)">${c.num % c.size}</b>` }));
          return;
        }
        const key = c.key, upto = c.upto == null ? key.length - 1 : c.upto;
        const row = h('div', { class: 'row', style: { gap: '6px' } });
        let sum = 0;
        key.split('').forEach((ch, i) => {
          if (i <= upto) sum += ch.charCodeAt(0);
          row.appendChild(chip(ch, ch.charCodeAt(0), i === upto && !c.mod ? 'on' : i <= upto ? 'done' : ''));
        });
        el.appendChild(row);
        const parts = key.split('').slice(0, upto + 1).map((ch) => ch.charCodeAt(0)).join(' + ');
        let line = upto < 0 ? 'sum = 0' : `sum = ${parts} = <b>${sum}</b>`;
        if (c.mod) line = `${sum} % ${c.size} = <b style="color:var(--accent)">${sum % c.size}</b>`;
        el.appendChild(h('div', { style: { fontSize: '14px' }, html: line }));
      },
    };
  }
  // calc panel + bucket table
  function hashView(box) {
    const wrap = h('div', { class: 'scene' });
    const cp = calcPanel();
    const bd = h('div', { style: { width: '100%' } });
    wrap.append(cp.el, bd);
    box.appendChild(wrap);
    const bv = V.bucketView(bd);
    return { update(f) { cp.update(f.calc); bv.update(f); } };
  }

  /* ---------- 1. hash one word (pure) ---------- */
  const HASH_CODE = `
int hashOf(string key, int size) {
    int sum = 0;
    for (char c : key)
        sum += c;          // letter code: 'a' = 97
    return sum % size;     // always 0 .. size-1
}`;
  function hashFrames(key, size) {
    const F = [], T = emptyTable(size);
    let sum = 0;
    F.push({ calc: { key, upto: -1, size }, buckets: cloneT(T), vars: { key, sum: 0, size }, line: 2, msg: `Hash the key <b>"${key}"</b> into one of <b>${size}</b> buckets. Start with sum = 0.` });
    key.split('').forEach((ch, i) => {
      sum += ch.charCodeAt(0);
      F.push({ calc: { key, upto: i, size }, buckets: cloneT(T), vars: { key, c: ch, sum, size }, line: 4, msg: `Add the code for <b>${ch}</b> (${ch.charCodeAt(0)}). Sum is now <b>${sum}</b>.` });
    });
    const b = sum % size;
    F.push({ calc: { key, size, mod: true }, buckets: cloneT(T), marks: { [b]: 'active' }, vars: { key, sum, size, bucket: b }, line: 5, msg: `Squash it into range: ${sum} % ${size} = <b>${b}</b>. The remainder is always 0 to ${size - 1}.` });
    T[b].push(key);
    F.push({ calc: { key, size, mod: true }, buckets: cloneT(T), marks: { [b]: 'active', [b + ',0']: 'done' }, vars: { key, sum, size, bucket: b }, line: 5, msg: `"${key}" lives in <b>bucket ${b}</b>. Same key, same math, same bucket, every time.`, wait: 1.5 });
    return F;
  }

  /* ---------- 2. insert / find with chaining (pure) ---------- */
  const TABLE_SIZE = 7;
  const TABLE_CODE = `
vector<list<string>> table(7);   // 7 buckets

void insert(string key) {
    int b = hashOf(key, 7);
    for (string& k : table[b])
        if (k == key) return;     // already there
    table[b].push_back(key);      // add to the chain
}

bool find(string key) {
    int b = hashOf(key, 7);
    for (string& k : table[b])
        if (k == key) return true;
    return false;
}`;
  // returns {table, frames}
  function tableOp(table, op, key) {
    const T = cloneT(table), F = [], size = T.length;
    const count = () => T.reduce((s, b) => s + b.length, 0);
    const b = hashOf(key, size);
    const L = op === 'insert' ? { hash: 4, loop: 5, eq: 6, add: 7 } : { hash: 11, loop: 12, eq: 13, miss: 14 };
    if (op === 'insert' && count() >= 14) throw new Error('The table is full enough for this demo (14 keys). Press Reset.');
    F.push({ calc: { key, size, mod: true }, buckets: cloneT(T), marks: { [b]: 'active' }, vars: { key, bucket: b, checks: 0 }, line: L.hash, msg: `${op === 'insert' ? 'Insert' : 'Find'} <b>"${key}"</b>. Hash it: bucket <b>${b}</b>. Jump straight there.` });
    let checks = 0;
    for (let i = 0; i < T[b].length; i++) {
      checks++;
      const k = T[b][i];
      if (k === key) {
        F.push({ calc: { key, size, mod: true }, buckets: cloneT(T), marks: { [b]: 'active', [b + ',' + i]: 'done' }, vars: { key, bucket: b, checks }, line: L.eq, msg: op === 'insert' ? `"${k}" is already here. No duplicates, so we stop.` : `"${k}" matches. <b>Found</b> after ${checks} check${checks > 1 ? 's' : ''}! 🎉` });
        return { table: T, frames: F };
      }
      F.push({ calc: { key, size, mod: true }, buckets: cloneT(T), marks: { [b]: 'active', [b + ',' + i]: 'cmp' }, vars: { key, bucket: b, checks }, line: L.eq, msg: `Compare with "${k}". Not the same, keep walking the chain.` });
    }
    if (op === 'insert') {
      T[b].push(key);
      const i = T[b].length - 1;
      F.push({ calc: { key, size, mod: true }, buckets: cloneT(T), marks: { [b]: 'active', [b + ',' + i]: 'done' }, vars: { key, bucket: b, checks }, line: L.add, msg: i ? `Add "${key}" to the end of bucket ${b}'s chain. It shares the bucket.` : `Bucket ${b} was empty. "${key}" moves in.` });
    } else {
      F.push({ calc: { key, size, mod: true }, buckets: cloneT(T), marks: { [b]: 'active' }, vars: { key, bucket: b, checks }, line: L.miss, msg: `End of bucket ${b}. "${key}" is <b>not</b> in the table. We never looked at the other buckets.` });
    }
    return { table: T, frames: F };
  }
  function startTable() {
    let T = emptyTable(TABLE_SIZE);
    ['cat', 'dog', 'owl'].forEach((k) => { T = tableOp(T, 'insert', k).table; });
    return T;
  }

  /* ---------- 3. load factor + rehash (pure) ---------- */
  const REHASH_CODE = `
// keep load factor = count / buckets <= 1
void insert(int key) {
    int b = key % table.size();
    table[b].push_back(key);
    count++;
    if ((double)count / table.size() > 1.0)
        rehash(2 * table.size());   // grow!
}

void rehash(int newSize) {
    vector<list<int>> bigger(newSize);
    for (auto& chain : table)
        for (int k : chain)
            bigger[k % newSize].push_back(k);
    table = bigger;
}`;
  function loadFrames(nums) {
    const F = [];
    let T = emptyTable(4), count = 0;
    const lf = () => (count / T.length).toFixed(2);
    F.push({ buckets: cloneT(T), vars: { count, buckets: T.length, load: lf() }, line: 3, msg: 'Start small: <b>4 buckets</b>. Bucket = key % 4.' });
    for (const k of nums) {
      const b = k % T.length;
      if (T.some((ch) => ch.includes(k))) {
        F.push({ buckets: cloneT(T), calc: { num: k, size: T.length }, marks: { [b]: 'active' }, vars: { count, buckets: T.length, load: lf() }, line: 3, msg: `${k} is already in the table. Skip it.` });
        continue;
      }
      F.push({ buckets: cloneT(T), calc: { num: k, size: T.length }, marks: { [b]: 'active' }, vars: { key: k, count, buckets: T.length, load: lf() }, line: 3, msg: `Insert <b>${k}</b>: ${k} % ${T.length} = <b>${b}</b>.` });
      T[b].push(k); count++;
      F.push({ buckets: cloneT(T), calc: { num: k, size: T.length }, marks: { [b]: 'active', [b + ',' + (T[b].length - 1)]: 'done' }, vars: { key: k, count, buckets: T.length, load: lf() }, line: [5, 4], msg: `Load factor = ${count} / ${T.length} = <b>${lf()}</b>.` });
      if (count / T.length > 1) {
        const n2 = T.length * 2;
        const N = emptyTable(n2);
        F.push({ buckets: cloneT(T), vars: { count, buckets: T.length, load: lf() }, line: 6, msg: `${lf()} is more than 1. Chains are getting long. <b>Time to grow!</b>`, wait: 1.4 });
        F.push({ buckets: cloneT(T), nbuckets: cloneT(N), vars: { count, buckets: T.length, 'new buckets': n2 }, line: 11, msg: `Make a new table <b>twice as big</b>: ${n2} buckets.` });
        const old = cloneT(T);
        for (let bi = 0; bi < old.length; bi++) {
          while (old[bi].length) {
            const key = old[bi][0];
            const nb = key % n2;
            F.push({ buckets: cloneT(old), nbuckets: cloneT(N), calc: { num: key, size: n2 }, marks: { [bi]: 'active', [bi + ',0']: 'cmp' }, nmarks: { [nb]: 'active' }, vars: { key, count, 'new buckets': n2 }, line: 14, msg: `Move <b>${key}</b>: its bucket must be worked out again. ${key} % ${n2} = <b>${nb}</b>.` });
            old[bi].shift();
            N[nb].push(key);
            F.push({ buckets: cloneT(old), nbuckets: cloneT(N), calc: { num: key, size: n2 }, nmarks: { [nb]: 'active', [nb + ',' + (N[nb].length - 1)]: 'done' }, vars: { key, count, 'new buckets': n2 }, line: 14, msg: `${key} lands in new bucket ${nb}.` });
          }
        }
        T = N;
        F.push({ buckets: cloneT(T), vars: { count, buckets: T.length, load: lf() }, line: 15, msg: `Done! Load factor is now ${count} / ${T.length} = <b>${lf()}</b>. Short chains again.`, wait: 1.5 });
      }
    }
    F.push({ buckets: cloneT(T), vars: { count, buckets: T.length, load: lf() }, line: 8, msg: `All keys inserted. ${T.length} buckets, load factor <b>${lf()}</b>.` });
    return F;
  }
  function rehashView(box) {
    const wrap = h('div', { class: 'row', style: { width: '100%', alignItems: 'flex-start', gap: '18px' } });
    const col = (title) => {
      const c = h('div', { style: { flex: '1 1 220px', maxWidth: '300px', display: 'flex', flexDirection: 'column', gap: '6px', transition: 'opacity .4s' } });
      const t = h('div', { class: 'small muted center' }, title);
      const b = h('div');
      c.append(t, b);
      return { c, t, b };
    };
    const left = col('table'), right = col('new, bigger table');
    const cp = calcPanel();
    const outer = h('div', { class: 'scene' });
    wrap.append(left.c, right.c);
    outer.append(cp.el, wrap);
    box.appendChild(outer);
    const lv = V.bucketView(left.b), rv = V.bucketView(right.b);
    return {
      update(f) {
        cp.update(f.calc);
        lv.update(f);
        right.c.style.display = f.nbuckets ? '' : 'none';
        left.t.textContent = f.nbuckets ? 'old table' : 'table';
        if (f.nbuckets) rv.update({ buckets: f.nbuckets, marks: f.nmarks });
      },
    };
  }

  /* ---------- 4. "have I seen it?" pair finder (pure) ---------- */
  const PAIR_CODE = `
bool hasPairWithSum(vector<int>& nums, int target) {
    unordered_set<int> seen;
    for (int x : nums) {
        int need = target - x;
        if (seen.count(need)) {
            return true;      // need + x == target
        }
        seen.insert(x);       // remember x for later
    }
    return false;
}`;
  function pairFrames(nums, target) {
    const F = [], n = nums.length, seen = [];
    const done = {};
    const snap = (extra) => Object.assign({ arr: nums, marks: Object.assign({}, done), seen: seen.slice(), smarks: {} }, extra);
    F.push(snap({ line: 2, vars: { target, x: '—', need: '—' }, msg: `Find two numbers that add up to <b>${target}</b>. Start with an empty set called <b>seen</b>.` }));
    for (let i = 0; i < n; i++) {
      const x = nums[i], need = target - x;
      F.push(snap({ line: 4, ptrs: { i }, marks: Object.assign({}, done, { [i]: 'active' }), vars: { target, x, need }, msg: `x = <b>${x}</b>. Its partner would be ${target} - ${x} = <b>${need}</b>.` }));
      const at = seen.indexOf(need);
      if (at >= 0) {
        const j = nums.indexOf(need);
        F.push(snap({ line: [6, 5], ptrs: { i }, marks: Object.assign({}, done, { [i]: 'found', [j]: 'found' }), smarks: { [at]: 'done' }, vars: { target, x, need }, msg: `Have we seen ${need}? <b>Yes!</b> ${need} + ${x} = ${target}. One O(1) look-up did it. 🎉` }));
        return F;
      }
      F.push(snap({ line: 5, ptrs: { i }, marks: Object.assign({}, done, { [i]: 'active' }), vars: { target, x, need }, msg: `Have we seen <b>${need}</b> before? Ask the set: <b>no</b>.` }));
      if (!seen.includes(x)) seen.push(x);
      done[i] = 'cmp';
      F.push(snap({ line: 8, ptrs: { i }, marks: Object.assign({}, done, { [i]: 'cmp' }), smarks: { [seen.indexOf(x)]: 'active' }, vars: { target, x, need }, msg: `Remember <b>${x}</b> in the set, in case its partner shows up later.` }));
    }
    F.push(snap({ line: 10, vars: { target }, msg: `Reached the end. No two numbers add up to ${target}. Return <b>false</b>.` }));
    return F;
  }
  function pairView(box) {
    const wrap = h('div', { class: 'scene' });
    const top = h('div', { style: { width: '100%' } });
    const setRow = h('div', { class: 'bucket', style: { justifyContent: 'center', minHeight: '44px' } });
    wrap.append(top, setRow);
    box.appendChild(wrap);
    const av = V.arrayView(top);
    let prev = [];
    return {
      update(f) {
        av.update(f);
        setRow.innerHTML = '';
        setRow.appendChild(h('div', { class: 'bi', style: { width: '56px' } }, 'seen'));
        const chain = h('div', { class: 'chain' });
        if (!f.seen.length) chain.appendChild(h('span', { class: 'empty' }, 'empty set { }'));
        f.seen.forEach((v, i) => {
          const m = f.smarks && f.smarks[i];
          const el = h('span', { class: 'entry' + (m ? ' m-' + m : '') }, String(v));
          if (prev.includes(v)) el.style.animation = 'none';
          chain.appendChild(el);
        });
        setRow.appendChild(chain);
        prev = f.seen.slice();
      },
    };
  }

  /* ---------- 5. C++ map/set walkthrough view ---------- */
  function mapRows(obj) { return Object.keys(obj).map((k) => [k, obj[k]]); }

  DSA.chapter({
    id: 'hash-tables',
    num: 5,
    icon: '🗂️',
    title: 'Hash tables',
    blurb: 'Turn any key into an array index, so you can store and find things in (almost) one step. The secret weapon behind countless interview answers.',
    learn: [
      'Why a key needs to become an index',
      'Hash functions and buckets',
      'Collisions and chaining',
      'Load factor, resizing and Big-O',
      'unordered_map and unordered_set in C++',
      'The "have I seen it before?" pattern',
    ],
    steps: [
      {
        title: 'The coat check',
        tag: 'Analogy', learn: 0,
        text: `<p>At a theatre you hand your coat to the <b>coat check</b>. They hang it on a hook and give you a <b>ticket with the hook number</b>.</p>
<p>When you come back, they do not search every coat. They read your ticket and walk <b>straight to that hook</b>.</p>
<p>A <span class="key">hash table</span> works the same way. It turns your key (like a name) into a hook number, so finding it is instant.</p>`,
        visual(stage) {
          const T = (pairs) => { const t = emptyTable(6); pairs.forEach(([b, v]) => t[b].push(v)); return t; };
          DSA.scene(stage, {
            speed: 1600,
            build: () => [
              { buckets: T([]), msg: 'Six empty hooks, numbered 0 to 5.' },
              { buckets: T([[3, "Ana's coat"]]), marks: { 3: 'active', '3,0': 'done' }, msg: 'Ana hands over a coat. Ticket <b>#3</b>. It goes on hook 3.' },
              { buckets: T([[3, "Ana's coat"], [0, "Ben's coat"]]), marks: { 0: 'active', '0,0': 'done' }, msg: 'Ben gets ticket <b>#0</b>.' },
              { buckets: T([[3, "Ana's coat"], [0, "Ben's coat"], [5, "Cy's coat"]]), marks: { 5: 'active', '5,0': 'done' }, msg: 'Cy gets ticket <b>#5</b>.' },
              { buckets: T([[3, "Ana's coat"], [0, "Ben's coat"], [5, "Cy's coat"]]), msg: 'Later, Ana comes back with ticket #3…' },
              { buckets: T([[3, "Ana's coat"], [0, "Ben's coat"], [5, "Cy's coat"]]), marks: { 3: 'active', '3,0': 'done' }, msg: '…straight to hook 3. <b>One step.</b> No searching.', wait: 1.5 },
            ],
            view: (b) => V.bucketView(b),
          });
        },
      },
      {
        title: 'Arrays are fast, if you know the index',
        tag: 'Idea', learn: 0,
        text: `<p>An array can jump to any box in one step: <code>arr[3]</code> is <b>O(1)</b>. But only if you already know the <b>index</b>.</p>
<p>Real questions are usually about <b>keys</b>, not indexes: "what is Maya's phone number?" Then we have to check box after box: <b>O(n)</b>.</p>
<div class="tip blue">Big idea: what if we could <b>calculate</b> the index from the key itself? Then any key gets the O(1) jump.</div>`,
        visual(stage) {
          const arr = ['Raj', 'Lea', 'Tom', 'Maya', 'Kim', 'Zed'];
          DSA.scene(stage, {
            speed: 1300,
            build: () => {
              const F = [
                { arr, vars: { steps: 0 }, msg: 'Six names stored in an array.' },
                { arr, ptrs: { 'arr[3]': 3 }, marks: { 3: 'found' }, vars: { steps: 1 }, msg: 'Give me <b>arr[3]</b>: jump straight there. <b>1 step.</b>' },
                { arr, vars: { steps: 0 }, msg: 'Now: <b>where is "Maya"?</b> We do not know which index holds it…' },
              ];
              for (let i = 0; i <= 3; i++) {
                const m = {}; for (let k = 0; k < i; k++) m[k] = 'no';
                m[i] = i === 3 ? 'found' : 'active';
                F.push({ arr, ptrs: { i }, marks: m, vars: { steps: i + 1 }, msg: i === 3 ? 'Found Maya after <b>4 steps</b>. With a million names this could take a million.' : `Check "${arr[i]}". Not Maya.` });
              }
              F.push({ arr, marks: { 3: 'purple' }, vars: { steps: '?' }, msg: 'What if "Maya" could <b>tell us</b> its own index? That is what hashing does.', wait: 1.5 });
              return F;
            },
            view: (b) => V.arrayView(b, { cellW: 58 }),
          });
        },
      },
      {
        title: 'A hash function turns a key into a number',
        tag: 'Idea', learn: 1,
        text: `<p>A <span class="key">hash function</span> takes a key and returns a <b>bucket number</b>. Here is a simple one for words:</p>
<ol><li>Every letter has a code: <code>'a' = 97</code>, <code>'b' = 98</code>, … <code>'z' = 122</code>.</li><li><b>Add up</b> the codes.</li><li>Take the remainder <b>% size</b> so the answer fits the table.</li></ol>
<p>For <code>"cat"</code> with 7 buckets: 99 + 97 + 116 = 312, and 312 % 7 = <b>4</b>.</p>
<div class="tip">The one rule: the <b>same key must always give the same number</b>. Otherwise we could never find it again.</div>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1500,
            build: () => hashFrames('cat', 7),
            view: (b) => hashView(b),
            vizClass: 'tall',
          });
        },
      },
      {
        title: 'Try the hash function',
        tag: 'Try it', learn: 1,
        text: `<p>Type any word and a table size. Watch the letter codes add up, then the <b>%</b> squash the big sum into a bucket number.</p>
<p>Try <code>cat</code>, then <code>act</code>. Notice anything? Same letters means the same sum, so the <b>same bucket</b>. Hold that thought.</p>
<div class="tip blue">Real libraries use smarter math that mixes the letters' positions too, but the job is the same: key in, bucket number out.</div>`,
        visual(stage) {
          V.player(stage, {
            code: HASH_CODE, codeTitle: 'hash.cpp',
            inputs: [{ name: 'k', label: 'Key', value: 'cat' }, { name: 'n', label: 'Buckets', value: '7', small: true, numeric: true }],
            hint: 'Letters a–z, up to 8. Buckets 2 to 10.',
            parse: (v) => ({ key: parseKey(v.k), size: V.parseInt1(v.n, 'the number of buckets', 2, 10) }),
            build: (d) => hashFrames(d.key, d.size),
            view: (b) => hashView(b),
            legend: [['active', 'letter being added / chosen bucket'], ['done', 'stored']],
            vizClass: 'tall',
            random: () => { const w = ['dog', 'owl', 'tiger', 'lemon', 'zebra', 'apple', 'kiwi', 'act', 'tac']; return { k: w[Math.floor(Math.random() * w.length)], n: String(5 + Math.floor(Math.random() * 6)) }; },
          });
        },
      },
      {
        title: 'Collisions and chaining',
        tag: 'Idea', learn: 2,
        text: `<p>There are endless possible keys but only a few buckets, so sometimes two keys land in the <b>same bucket</b>. That is a <span class="key">collision</span>.</p>
<p>The common fix is <b>chaining</b>: each bucket holds a small <b>list</b>. A new key just joins the end of its bucket's list.</p>
<p>To find a key, hash it, go to its bucket, then walk the short list comparing keys.</p>
<div class="tip">Collisions are normal, not a bug. What matters is that the lists stay <b>short</b>.</div>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1500,
            build: () => {
              let T = emptyTable(7);
              const F = [{ buckets: cloneT(T), msg: '7 empty buckets.' }];
              for (const k of ['cat', 'dog', 'owl']) {
                const b = hashOf(k, 7); T[b].push(k);
                F.push({ calc: { key: k, size: 7, mod: true }, buckets: cloneT(T), marks: { [b]: 'active', [b + ',0']: 'done' }, msg: `"${k}" goes to bucket <b>${b}</b>.` });
              }
              const b = hashOf('act', 7);
              F.push({ calc: { key: 'act', size: 7, mod: true }, buckets: cloneT(T), marks: { [b]: 'active', [b + ',0']: 'no' }, msg: `"act" also hashes to <b>${b}</b>, but "cat" is there. <b>Collision!</b>` });
              T[b].push('act');
              F.push({ calc: { key: 'act', size: 7, mod: true }, buckets: cloneT(T), marks: { [b]: 'active', [b + ',1']: 'done' }, msg: `Chaining: "act" joins bucket ${b}'s list, right after "cat".` });
              F.push({ calc: { key: 'act', size: 7, mod: true }, buckets: cloneT(T), marks: { [b]: 'active', [b + ',0']: 'cmp' }, msg: `Find "act": go to bucket ${b}. First is "cat". Not it.` });
              F.push({ calc: { key: 'act', size: 7, mod: true }, buckets: cloneT(T), marks: { [b]: 'active', [b + ',1']: 'done' }, msg: 'Next is "act". <b>Found</b>, after just 2 checks.', wait: 1.5 });
              return F;
            },
            view: (b) => hashView(b),
            vizClass: 'tall',
          });
        },
      },
      {
        title: 'Insert and find',
        tag: 'Try it', learn: 2,
        text: `<p>Here is a real table with <b>7 buckets</b> using chaining. It already holds <code>cat</code>, <code>dog</code> and <code>owl</code>.</p>
<ul><li><b>Insert</b>: hash the key, check the chain for a copy, then add it.</li><li><b>Find</b>: hash the key, walk that one chain.</li></ul>
<p>Type a key and press <b>Insert</b> (or Enter) or <b>Find</b>. Try <code>act</code> or <code>tac</code> to cause a collision, and find a key that is not there.</p>`,
        visual(stage) {
          let table = null;
          const fresh = (m) => { table = startTable(); return { table, frames: [{ buckets: cloneT(table), vars: { keys: 3, buckets: 7 }, line: 1, msg: m }] }; };
          V.player(stage, {
            code: TABLE_CODE, codeTitle: 'hash_table.cpp',
            inputs: [{ name: 'k', label: 'Key', value: 'act' }],
            runLabel: 'Insert',
            hint: 'Letters a–z, up to 8 letters.',
            parse(v) {
              if (!table) return fresh('A table holding <b>cat</b>, <b>dog</b> and <b>owl</b>. Insert or find a key!');
              const r = tableOp(table, 'insert', parseKey(v.k)); table = r.table; return r;
            },
            actions: [
              { label: 'Find', run(v) { const r = tableOp(table, 'find', parseKey(v.k)); table = r.table; return r; } },
              { label: 'Reset', run() { return fresh('Back to cat, dog and owl.'); } },
            ],
            build: (d) => d.frames,
            view: keepView((b) => hashView(b)),
            legend: [['active', 'the bucket we jump to'], ['cmp', 'compared, not it'], ['done', 'found / added']],
            vizClass: 'tall',
          });
        },
      },
      {
        title: 'Load factor and resizing',
        tag: 'Try it', learn: 3,
        text: `<p>The <span class="key">load factor</span> is <b>keys ÷ buckets</b>. It tells you how long the chains are on average.</p>
<p>As it grows, chains get longer and look-ups slow down. So when it passes a limit (C++ uses <b>1.0</b> by default), the table <b>grows</b>:</p>
<ol><li>Make a table about <b>twice as big</b>.</li><li><b>Rehash</b> every key, since <code>key % size</code> changes when size changes.</li></ol>
<p>Rehashing costs O(n), but it happens rarely, so on average each insert is still <b>O(1)</b>.</p>`,
        visual(stage) {
          V.player(stage, {
            code: REHASH_CODE, codeTitle: 'rehash.cpp',
            inputs: [{ name: 'nums', label: 'Keys to insert', value: '12, 7, 5, 20, 9, 14' }],
            hint: 'Up to 8 whole numbers from 0 to 99. The table starts with 4 buckets.',
            parse: (v) => ({ nums: V.parseNums(v.nums, { max: 8, lo: 0, hi: 99 }) }),
            build: (d) => loadFrames(d.nums),
            view: (b) => rehashView(b),
            legend: [['active', 'bucket being used'], ['cmp', 'moving now'], ['done', 'just placed']],
            vizClass: 'tall',
            speed: 1000,
            random: () => ({ nums: [...new Set(V.randInts(8, 0, 99))].join(', ') }),
          });
        },
      },
      {
        title: 'Average O(1), worst case O(n)',
        tag: 'Idea', learn: 3,
        text: `<p>With a good hash function, keys spread out evenly. Each chain holds about one key, so insert, find and erase take <b>O(1) on average</b>.</p>
<p>But if the hash function is bad, or someone picks keys on purpose, <b>every key can land in one bucket</b>. Then the table is just one long list and a find is <b>O(n)</b>.</p>
<div class="tip">In interviews say: "hash map operations are <b>O(1) average</b>, O(n) worst case."</div>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1400,
            build: () => {
              const F = [];
              const good = emptyTable(5);
              [3, 11, 7, 19, 24].forEach((k) => good[k % 5].push(k));
              F.push({ buckets: cloneT(good), vars: { hash: 'key % 5', checks: 0 }, msg: 'Keys 3, 11, 7, 19, 24 with key % 5. Nicely <b>spread out</b>.' });
              F.push({ buckets: cloneT(good), marks: { 4: 'active', '4,0': 'cmp' }, vars: { hash: 'key % 5', checks: 1 }, msg: 'Find 24: bucket 4. Compare with 19…' });
              F.push({ buckets: cloneT(good), marks: { 4: 'active', '4,1': 'done' }, vars: { hash: 'key % 5', checks: 2 }, msg: '…then 24. Found in <b>2 checks</b>. That is the normal case.' });
              const bad = emptyTable(5);
              [5, 10, 15, 20, 25, 30].forEach((k) => bad[0].push(k));
              F.push({ buckets: cloneT(bad), vars: { hash: 'key % 5', checks: 0 }, msg: 'Now keys 5, 10, 15, 20, 25, 30. All are multiples of 5, so they <b>all land in bucket 0</b>!' });
              for (let i = 0; i < 6; i++) {
                const m = { 0: 'active' };
                for (let k = 0; k < i; k++) m['0,' + k] = 'no';
                m['0,' + i] = i === 5 ? 'done' : 'cmp';
                F.push({ buckets: cloneT(bad), marks: m, vars: { hash: 'key % 5', checks: i + 1 }, msg: i === 5 ? 'Found 30 after <b>6 checks</b>, one per key. That is the <b>O(n)</b> worst case.' : `Find 30: check ${bad[0][i]}…` });
              }
              return F;
            },
            view: (b) => V.bucketView(b),
          });
        },
      },
      {
        title: 'C++: unordered_map and unordered_set',
        tag: 'Code', learn: 4,
        text: `<p>You will rarely build a hash table yourself. C++ has two ready-made ones:</p>
<ul><li><code>unordered_map&lt;K, V&gt;</code>: stores <b>key → value</b> pairs (like a phone book).</li><li><code>unordered_set&lt;K&gt;</code>: stores <b>keys only</b> (like a guest list). Great for "have I seen this?".</li></ul>
<p>Both give average <b>O(1)</b> insert, look-up (<code>count</code>, <code>find</code>) and <code>erase</code>.</p>
<div class="tip">Trap: <code>age["cy"]</code> on a missing key quietly <b>inserts</b> "cy" with value 0. To only check, use <code>count</code> or <code>find</code>.</div>
<div class="tip blue">Need the keys in sorted order? Use <code>map</code> / <code>set</code> instead. They are O(log n).</div>`,
        visual(stage) {
          const code = `
#include <unordered_map>
#include <unordered_set>

unordered_map<string, int> age;
age["ana"] = 20;            // insert
age["ben"] = 31;
age["ana"] = 21;            // same key: update
cout << age["ben"];         // 31
if (age.count("cy") == 0)   // is "cy" a key?
    cout << "no cy";
age.erase("ben");           // remove

unordered_set<int> seen;    // keys only
seen.insert(4);
seen.insert(4);             // duplicate: ignored
cout << seen.count(4);      // 1 means yes`;
          const M = (o) => mapRows(o);
          const mapF = (o, extra) => Object.assign({ grid: M(o).length ? M(o) : [[null, null]], colLabels: ['key', 'value'], title: 'age (unordered_map)' }, extra);
          const setF = (arr, extra) => Object.assign({ grid: arr.length ? [arr] : [[null]], colLabels: null, title: 'seen (unordered_set)' }, extra);
          DSA.scene(stage, {
            code, codeTitle: 'map_set_demo.cpp', speed: 1500,
            build: () => [
              mapF({}, { line: 4, msg: 'An empty map from names to ages.' }),
              mapF({ ana: 20 }, { line: 5, marks: { '0,0': 'done', '0,1': 'done' }, msg: 'Store <b>ana → 20</b>.' }),
              mapF({ ana: 20, ben: 31 }, { line: 6, marks: { '1,0': 'done', '1,1': 'done' }, msg: 'Store <b>ben → 31</b>.' }),
              mapF({ ana: 21, ben: 31 }, { line: 7, marks: { '0,1': 'active' }, msg: 'Keys are unique. Same key again just <b>updates</b> the value to 21.' }),
              mapF({ ana: 21, ben: 31 }, { line: 8, marks: { '1,0': 'cmp', '1,1': 'cmp' }, vars: { printed: 31 }, msg: 'Look up "ben": <b>31</b>, in O(1) on average.' }),
              mapF({ ana: 21, ben: 31 }, { line: 9, vars: { 'count("cy")': 0 }, msg: '<code>count("cy")</code> is 0: not a key. Nothing is inserted.' }),
              mapF({ ana: 21 }, { line: 11, vars: { 'count("cy")': 0 }, msg: '<code>erase("ben")</code> removes that pair.' }),
              setF([], { line: 13, msg: 'A set stores just keys, no values.' }),
              setF([4], { line: 14, marks: { '0,0': 'done' }, msg: 'Insert <b>4</b>.' }),
              setF([4], { line: 15, marks: { '0,0': 'active' }, msg: 'Insert 4 again: already there, so <b>nothing changes</b>.' }),
              setF([4], { line: 16, marks: { '0,0': 'cmp' }, vars: { 'count(4)': 1 }, msg: '<code>count(4)</code> is 1: yes, 4 is in the set.' }),
            ],
            view: (b) => V.gridView(b),
          });
        },
      },
      {
        title: 'Have I seen this before?',
        tag: 'Try it', learn: 5,
        text: `<p>Story: you have a gift card worth exactly <b>target</b> dollars and a list of prices. Can you buy <b>two</b> items that use the card exactly?</p>
<p>Checking every pair is O(n²). The hash set trick is one pass, <b>O(n)</b>:</p>
<ol><li>For each price <code>x</code>, the partner you need is <code>target - x</code>.</li><li>Ask the set: <b>have I seen that partner?</b> If yes, done!</li><li>If not, put <code>x</code> in the set and move on.</li></ol>
<div class="tip good">"Have I seen this before?" in O(1) is the hash table's superpower. It also spots duplicates and counts things.</div>`,
        visual(stage) {
          V.player(stage, {
            code: PAIR_CODE, codeTitle: 'pair_sum.cpp',
            inputs: [{ name: 'arr', label: 'Prices', value: '8, 3, 11, 6, 2, 9' }, { name: 't', label: 'Target', value: '15', small: true, numeric: true }],
            hint: 'Up to 10 whole numbers. Try a target that has no pair, like 100.',
            parse: (v) => ({ nums: V.parseNums(v.arr, { max: 10, lo: -99, hi: 999 }), t: V.parseInt1(v.t, 'the target', -999, 1999) }),
            build: (d) => pairFrames(d.nums, d.t),
            view: (b) => pairView(b),
            legend: [['active', 'current x'], ['cmp', 'remembered'], ['found', 'the pair']],
            random: () => { const a = [...new Set(V.randInts(7, 1, 20))]; const i = Math.floor(Math.random() * a.length); let j = Math.floor(Math.random() * a.length); if (j === i) j = (i + 1) % a.length; return { arr: a.join(', '), t: String(Math.random() < 0.8 ? a[i] + a[j] : 99) }; },
          });
        },
      },
      {
        title: 'Check yourself',
        tag: 'Quiz', learn: 5,
        text: `<p>Five quick questions. Pick an answer to see if you are right and why.</p><p>You can always go back to any step.</p>`,
        quiz: [
          { q: 'With our hash "sum of letter codes % 7", which key always lands in the same bucket as "cat"?', options: ['"car"', '"act"', '"cats"', '"dog"'], answer: 1, why: '"act" uses the exact same letters, so the codes add up to the same sum (312), and 312 % 7 is 4 both times.' },
          { q: 'Two different keys hash to the same bucket. What is that called?', options: ['A rehash', 'A collision', 'An overflow', 'A load factor'], answer: 1, why: 'It is a collision. With chaining, both keys simply live in that bucket\'s list.' },
          { q: 'A table has 8 buckets and 10 keys. What is the load factor?', options: ['0.8', '1.25', '2', '18'], answer: 1, why: 'Load factor = keys ÷ buckets = 10 ÷ 8 = 1.25. That is above 1.0, so C++ would grow the table.' },
          { q: 'What is the honest Big-O of looking up a key in an unordered_map?', options: ['Always O(1)', 'O(1) on average, O(n) in the worst case', 'O(log n)', 'O(n) on average'], answer: 1, why: 'Usually chains are short, so O(1) on average. If many keys collide, a look-up must walk a long chain: O(n).' },
          { q: 'You want to know if a list has any duplicate numbers, as fast as possible. Best tool?', options: ['A stack', 'An unordered_set: check, then insert each number', 'Compare every pair of numbers', 'Binary search on the unsorted list'], answer: 1, why: 'For each number ask "have I seen it?" in O(1), then insert it. One pass: O(n) on average.' },
        ],
      },
    ],
  });
})();
