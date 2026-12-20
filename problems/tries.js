/* Practice — Tries
   Each DSA.problem() is one small lesson: problem → slow way → key idea → watch it run → check yourself.
   Problem statements and explanations are written in our own words. */
(function () {
  const h = V.h, s = V.s;

  /* ===================== shared helpers ===================== */
  // 1-based line number of the first code line containing `str`
  function ln(code, str) {
    const L = code.replace(/^\n/, '').split('\n');
    const i = L.findIndex((x) => x.includes(str));
    if (i < 0) throw new Error('line not found: ' + str);
    return i + 1;
  }
  // several small views stacked in one box
  function combo(box, parts) {
    const col = h('div', { style: { display: 'flex', flexDirection: 'column', alignItems: 'center', width: '100%', gap: '2px' } });
    box.appendChild(col);
    const views = parts.map((p) => {
      const wrap = h('div', { style: { width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center' } });
      if (p.title) wrap.appendChild(h('div', { class: 'small muted', style: { marginTop: '2px' } }, p.title));
      const sub = h('div', { style: { width: '100%', display: 'flex', justifyContent: 'center' } });
      wrap.appendChild(sub);
      col.appendChild(wrap);
      return { p, v: p.make(sub) };
    });
    let lastF = null, mapped = [];
    return {
      update(f, i, F) {
        if (F && F !== lastF) { lastF = F; mapped = views.map(({ p }) => (p.pick ? F.map(p.pick) : F)); }
        views.forEach(({ p, v }, k) => v.update(p.pick ? p.pick(f) : f, i, F ? mapped[k] : F));
      },
    };
  }
  function marksFor(list, cls, extra) { const m = {}; list.forEach((id) => (m[id] = cls)); return Object.assign(m, extra || {}); }

  /* ---- the trie itself (ids are 'r' + the prefix, so they stay stable as the trie grows) ---- */
  const mkNode = (id, ch) => ({ id, ch, end: false, word: '', kids: {} });
  function trieInsert(root, w) {
    let n = root;
    for (const c of w) { if (!n.kids[c]) n.kids[c] = mkNode(n.id + c, c); n = n.kids[c]; }
    n.end = true; n.word = w;
    return n;
  }
  function buildTrie(words) { const root = mkNode('r', ''); words.forEach((w) => trieInsert(root, w)); return root; }
  // plain copy for a frame: kids become a sorted array
  function snapT(n) { return { id: n.id, ch: n.ch, end: n.end, word: n.word, kids: Object.keys(n.kids).sort().map((c) => snapT(n.kids[c])) }; }
  const countNodes = (n) => 1 + Object.values(n.kids).reduce((a, k) => a + countNodes(k), 0);
  const pathIds = (w) => { const out = ['r']; for (let i = 1; i <= w.length; i++) out.push('r' + w.slice(0, i)); return out; };
  const edgeMarks = (ids, cls) => { const m = {}; ids.slice(1).forEach((id) => (m[id] = cls)); return m; };

  /* ---- input helpers ---- */
  function parseWords(str, opt) {
    const { max = 6, maxLen = 6, min = 1, what = 'words' } = opt || {};
    const parts = String(str).toLowerCase().split(/[\s,]+/).filter(Boolean);
    if (parts.length < min) throw new Error(`Please type at least ${min} word${min > 1 ? 's' : ''} for ${what}, separated by commas.`);
    if (parts.length > max) throw new Error(`Please use at most ${max} ${what} so the picture fits.`);
    parts.forEach((p) => {
      if (!/^[a-z]+$/.test(p)) throw new Error(`"${p}" should only use the letters a to z.`);
      if (p.length > maxLen) throw new Error(`Please keep each word at most ${maxLen} letters ("${p}" is too long).`);
    });
    return [...new Set(parts)];
  }
  function parseWord(str, allowDot) {
    const w = String(str).trim().toLowerCase();
    const re = allowDot ? /^[a-z.]+$/ : /^[a-z]+$/;
    if (!w) throw new Error('Please type a word in the "word" box first.');
    if (!re.test(w)) throw new Error(allowDot ? 'Use only the letters a to z, and "." for "any one letter".' : 'Use only the letters a to z.');
    if (w.length > 6) throw new Error('Please keep the word at most 6 letters.');
    return w;
  }
  const POOL = ['cat', 'car', 'cart', 'care', 'cap', 'can', 'dog', 'dot', 'do', 'den', 'sun', 'sum', 'sea', 'seat', 'tea', 'ten', 'top', 'toy', 'bat', 'bad', 'bed', 'bee', 'pen', 'pet', 'pin', 'map', 'mat', 'art', 'arm', 'ant'];
  function pickWords(n) { const s2 = new Set(); while (s2.size < n) s2.add(POOL[Math.floor(Math.random() * POOL.length)]); return [...s2]; }
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

  /* ---- trie view: a small SVG of a trie (any number of children per node) ----
     frame: trie (from snapT), marks {id: cls}, emarks {childId: cls}, labels {id: text} (above), badges {id: text} (below)
     A green inner ring means "a word ends here". */
  function trieView(box, opts) {
    opts = opts || {};
    const svg = s('svg', { class: 'sv', viewBox: '0 0 320 200' });
    svg.style.maxWidth = (opts.maxWidth || 620) + 'px';
    const gE = s('g'), gN = s('g');
    svg.append(gE, gN);
    box.appendChild(svg);
    const els = new Map();
    return {
      update(f) {
        const root = f.trie;
        if (!root) return;
        const pos = {};
        let leaf = 0, maxD = 0;
        (function lay(n, d) {
          maxD = Math.max(maxD, d);
          if (!n.kids.length) { pos[n.id] = { x: leaf++, d }; return; }
          n.kids.forEach((k) => lay(k, d + 1));
          pos[n.id] = { x: (pos[n.kids[0].id].x + pos[n.kids[n.kids.length - 1].id].x) / 2, d };
        })(root, 0);
        const SX = 48, LH = opts.lh || 56, R = 16;
        const depth = Math.max(maxD, opts.minDepth || 3);
        const W = Math.max(leaf * SX, 320), H = 34 + depth * LH + 40;
        svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
        svg.style.maxWidth = Math.min(opts.maxWidth || 620, Math.max(320, W * 1.15)) + 'px';
        const off = (W - leaf * SX) / 2;
        const P = (id) => ({ x: off + (pos[id].x + 0.5) * SX, y: 30 + pos[id].d * LH });
        gE.innerHTML = '';
        const live = new Set();
        (function draw(n, parent) {
          const p = P(n.id);
          if (parent) {
            const a = P(parent.id);
            const m = f.emarks && f.emarks[n.id];
            gE.appendChild(s('line', { x1: a.x, y1: a.y, x2: p.x, y2: p.y, class: 'edge' + (m ? ' m-' + m : '') }));
          }
          live.add(n.id);
          let g = els.get(n.id);
          if (!g) {
            g = s('g', { class: 'nd' },
              s('circle', { r: R }),
              s('circle', { class: 'ring', r: R - 4, style: { fill: 'none', stroke: 'var(--c-done)', strokeWidth: '2.5' } }),
              s('text', { class: 'v' }),
              s('text', { class: 'nlabel', y: -R - 9 }),
              s('text', { class: 'bdg', y: R + 13, style: { fontSize: '11px', fill: 'var(--muted)' } }));
            g.style.opacity = '0';
            g.style.transform = `translate(${p.x}px, ${p.y - 24}px)`;
            gN.appendChild(g);
            els.set(n.id, g);
            requestAnimationFrame(() => requestAnimationFrame(() => { g.style.opacity = ''; g.style.transform = `translate(${p.x}px, ${p.y}px)`; }));
          } else g.style.transform = `translate(${p.x}px, ${p.y}px)`;
          const m = f.marks && f.marks[n.id];
          g.setAttribute('class', 'nd' + (m ? ' m-' + m : ''));
          g.querySelector('text.v').textContent = n.ch || '•';
          g.querySelector('circle.ring').style.display = n.end ? '' : 'none';
          g.querySelector('text.nlabel').textContent = (f.labels && f.labels[n.id]) || (n.id === 'r' ? 'root' : '');
          g.querySelector('text.bdg').textContent = (f.badges && f.badges[n.id]) || '';
          n.kids.forEach((k) => draw(k, n));
        })(root, null);
        for (const [id, g] of els) if (!live.has(id)) { g.style.opacity = '0'; els.delete(id); setTimeout(() => g.remove(), 400); }
      },
    };
  }
  // the word's letters on top (pointer i), the trie underneath
  const wordTrieView = (title) => (box) => combo(box, [
    { title: title || 'the word', make: (el) => V.arrayView(el, { cellW: 40, gap: 5 }), pick: (f) => ({ arr: f.letters || [], marks: f.lmarks || {}, ptrs: f.lptrs }) },
    { make: (el) => trieView(el), pick: (f) => ({ trie: f.trie, marks: f.marks, emarks: f.emarks, labels: f.labels, badges: f.badges }) },
  ]);

  /* ===================== 1. Implement Trie (Prefix Tree) ===================== */
  const TRIE_CODE = `
struct TrieNode {
    TrieNode* child[26] = {};      // one slot per letter a..z
    bool isEnd = false;            // does a word end here?
};

class Trie {
    TrieNode* root = new TrieNode();
public:
    void insert(string word) {
        TrieNode* node = root;
        for (char c : word) {
            int i = c - 'a';
            if (node->child[i] == nullptr)
                node->child[i] = new TrieNode();   // make the path
            node = node->child[i];                 // step down
        }
        node->isEnd = true;                        // mark: a word ends here
    }
    bool search(string word) {
        TrieNode* node = walk(word);
        return node != nullptr && node->isEnd;     // path AND a word end
    }
    bool startsWith(string prefix) {
        return walk(prefix) != nullptr;            // the path is enough
    }
private:
    TrieNode* walk(string s) {                     // follow s letter by letter
        TrieNode* node = root;
        for (char c : s) {
            node = node->child[c - 'a'];
            if (node == nullptr) return nullptr;   // the path breaks
        }
        return node;
    }
};`;
  function trieStartFrames(words) {
    const F = [];
    const root = mkNode('r', '');
    F.push({ trie: snapT(root), letters: [], line: ln(TRIE_CODE, 'TrieNode* root = new'), vars: { words: 0 }, msg: 'A trie starts as a single empty <b>root</b> node. Each step down the tree is one letter.' });
    words.forEach((w, k) => {
      const before = new Set(); (function c(n) { before.add(n.id); Object.values(n.kids).forEach(c); })(root);
      trieInsert(root, w);
      const ids = pathIds(w);
      const fresh = ids.filter((id) => !before.has(id));
      const reused = w.length - fresh.length;
      F.push({ trie: snapT(root), letters: w.split(''), lmarks: Object.fromEntries(w.split('').map((_, i) => [i, i < reused ? 'cmp' : 'done'])), marks: marksFor(ids, 'cmp', marksFor(fresh, 'done')), emarks: edgeMarks(ids, 'active'), line: [ln(TRIE_CODE, 'node->isEnd = true;'), ln(TRIE_CODE, 'void insert')], vars: { words: k + 1, nodes: countNodes(root) - 1 }, msg: `insert("<b>${w}</b>"): ${reused ? `the first ${reused} letter${reused > 1 ? 's were' : ' was'} already there (shared prefix "${w.slice(0, reused)}"), ` : ''}${fresh.length ? `${fresh.length} new node${fresh.length > 1 ? 's' : ''} made` : 'no new nodes needed'}. The ring marks where "${w}" ends.` });
    });
    F.push({ trie: snapT(root), letters: [], line: ln(TRIE_CODE, 'class Trie'), vars: { words: words.length, nodes: countNodes(root) - 1 }, msg: 'The trie is ready. Type a word and press <b>insert</b>, <b>search</b> or <b>startsWith</b>.' });
    return F;
  }
  function trieOpFrames(before, op, w) {
    const F = [];
    const root = buildTrie(before);
    const letters = w.split('');
    const path = ['r'];
    const lm = (i, cls) => { const m = {}; for (let k = 0; k < i; k++) m[k] = 'done'; if (i < letters.length && cls) m[i] = cls; return m; };
    const snap = (cur, cls, extra) => {
      const m = marksFor(path, 'cmp');
      if (cur) m[cur] = cls || 'active';
      return Object.assign({ trie: snapT(root), letters, marks: m, emarks: edgeMarks(path, 'active') }, extra);
    };
    const fn = op === 'insert' ? 'insert' : op === 'search' ? 'search' : 'startsWith';
    F.push(snap('r', 'active', { lmarks: {}, line: ln(TRIE_CODE, op === 'insert' ? 'void insert' : op === 'search' ? 'bool search' : 'bool startsWith'), vars: { word: w }, msg: `${fn}("<b>${w}</b>"): start at the root.` }));
    let node = root;
    for (let i = 0; i < letters.length; i++) {
      const c = letters[i];
      if (op === 'insert') {
        if (!node.kids[c]) {
          node.kids[c] = mkNode(node.id + c, c);
          node = node.kids[c]; path.push(node.id);
          F.push(snap(node.id, 'done', { lmarks: lm(i, 'active'), lptrs: { i }, line: [ln(TRIE_CODE, 'node->child[i] = new'), ln(TRIE_CODE, 'if (node->child[i] == nullptr)')], vars: { word: w, i, c }, msg: `No '<b>${c}</b>' child yet, so make a new node for it and step down.` }));
        } else {
          node = node.kids[c]; path.push(node.id);
          F.push(snap(node.id, 'active', { lmarks: lm(i, 'active'), lptrs: { i }, line: ln(TRIE_CODE, 'node = node->child[i];'), vars: { word: w, i, c }, msg: `A '<b>${c}</b>' child already exists (shared with another word). Just step down.` }));
        }
      } else {
        const nxt = node.kids[c];
        if (!nxt) {
          F.push(snap(node.id, 'no', { lmarks: lm(i, 'no'), lptrs: { i }, line: ln(TRIE_CODE, 'if (node == nullptr) return nullptr'), vars: { word: w, i, c, result: 'false' }, msg: `There is no '<b>${c}</b>' child here. The path breaks, so no stored word starts with "${w.slice(0, i + 1)}". ${fn} returns <b>false</b>.`, wait: 1.5 }));
          return F;
        }
        node = nxt; path.push(node.id);
        F.push(snap(node.id, 'active', { lmarks: lm(i, 'active'), lptrs: { i }, line: ln(TRIE_CODE, "node = node->child[c - 'a']"), vars: { word: w, i, c }, msg: `Follow the '<b>${c}</b>' child.` }));
      }
    }
    if (op === 'insert') {
      const was = node.end;
      node.end = true; node.word = w;
      F.push(snap(node.id, 'done', { lmarks: lm(letters.length), line: ln(TRIE_CODE, 'node->isEnd = true;'), vars: { word: w, nodes: countNodes(root) - 1 }, msg: was ? `"${w}" was already stored; isEnd stays true. Nothing changes.` : `Set isEnd = true here (green ring): "<b>${w}</b>" is now stored.` }));
    } else if (op === 'search') {
      F.push(snap(node.id, node.end ? 'done' : 'no', { lmarks: lm(letters.length), line: ln(TRIE_CODE, 'return node != nullptr && node->isEnd'), vars: { word: w, isEnd: String(node.end), result: String(node.end) }, msg: node.end ? `The whole path exists <b>and</b> a word ends here (ring). search returns <b>true</b>.` : `The path exists, but <b>no word ends here</b> (no ring): "${w}" is only a prefix of longer words. search returns <b>false</b>.`, wait: 1.5 }));
    } else {
      F.push(snap(node.id, 'done', { lmarks: lm(letters.length), line: ln(TRIE_CODE, 'return walk(prefix) != nullptr'), vars: { prefix: w, result: 'true' }, msg: `The whole path "${w}" exists, so at least one stored word starts with it. startsWith returns <b>true</b>. (A ring is not needed.)`, wait: 1.5 }));
    }
    return F;
  }
  function trieAction(op) {
    return (vals, prev) => {
      const w = parseWord(vals.word, false);
      const base = prev && prev.words ? prev.words : parseWords(vals.start);
      const words = op === 'insert' && !base.includes(w) ? base.concat([w]) : base.slice();
      if (countNodes(buildTrie(words)) > 30) throw new Error('The trie is getting too big to draw. Press Build to start again.');
      if (words.length > 10) throw new Error('That is plenty of words for the demo. Press Build to start again.');
      return { words, before: base, op, w };
    };
  }

  DSA.problem({
    slug: 'implement-trie', cat: 'tries', n: 1,
    title: 'Implement Trie (Prefix Tree)', diff: 'Medium', pattern: 'Trie: one node per letter, shared prefixes', chapter: 'trees',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>Build a <b>trie</b> (also called a prefix tree) with three operations:</p>
<ul><li><code>insert(word)</code>: store a word.</li><li><code>search(word)</code>: was this exact word stored?</li><li><code>startsWith(prefix)</code>: does any stored word begin with this?</li></ul>
<p>Example: after inserting "car" and "cat", search("ca") is <b>false</b> but startsWith("ca") is <b>true</b>.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1700,
            build: () => {
              const F = trieStartFrames(['car', 'cat']).slice(1, 3);
              const t = snapT(buildTrie(['car', 'cat']));
              F.push({ trie: t, letters: ['c', 'a'], marks: { r: 'cmp', rc: 'cmp', rca: 'no' }, msg: 'search("ca"): the path exists, but no word <b>ends</b> at "a" (no ring) → <b>false</b>.' });
              F.push({ trie: t, letters: ['c', 'a'], marks: { r: 'cmp', rc: 'cmp', rca: 'done' }, msg: 'startsWith("ca"): the path exists → <b>true</b>.' });
              return F;
            },
            view: wordTrieView(),
          });
        },
      },
      {
        title: 'The slow way: keep a plain list of words', tag: 'Idea',
        text: `<p>Store the words in a list (or a hash set). <code>search</code> with a hash set is fast, but <code>startsWith</code> has to check <b>every word</b>: O(N × L) for N words of length L.</p>
<p>With thousands of words (think of a search box suggesting completions as you type) that is far too slow.</p>`,
        visual(stage) {
          const words = ['dog', 'car', 'sun', 'cart', 'tea', 'care'];
          DSA.scene(stage, {
            speed: 800,
            build: () => words.map((w, i) => ({ arr: words, marks: Object.assign(Object.fromEntries(words.slice(0, i).map((x, k) => [k, x.startsWith('car') ? 'done' : 'dim'])), { [i]: w.startsWith('car') ? 'found' : 'cmp' }), ptrs: { i }, vars: { prefix: 'car', checked: i + 1 }, msg: `Does "${w}" start with "car"? ${w.startsWith('car') ? 'Yes.' : 'No.'}` })).concat([{ arr: words, marks: { 1: 'found', 3: 'found', 5: 'found', 0: 'dim', 2: 'dim', 4: 'dim' }, vars: { prefix: 'car', checked: 6 }, msg: 'We had to look at <b>every</b> word to answer one question.' }]),
            view: (b) => V.arrayView(b, { cellW: 62, gap: 6 }),
          });
        },
      },
      {
        title: 'The key idea: words that share a start share a path', tag: 'Analogy',
        text: `<p>Think of the thumb tabs on a big paper dictionary: open at <b>C</b>, then <b>CA</b>, then <b>CAR</b>. Each letter narrows the search, no matter how many words exist.</p>
<p>A trie is exactly that: each node has up to 26 children, one per letter. Words with the same start <b>share the same path</b>, and a flag marks where a word ends. Every operation walks one letter per step: <b>O(L)</b>, independent of how many words are stored.</p>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1700,
            build: () => {
              const F = trieStartFrames(['car', 'cart', 'cat', 'dog']).slice(1, 5);
              const t = snapT(buildTrie(['car', 'cart', 'cat', 'dog']));
              F.push({ trie: t, letters: ['c', 'a'], marks: { rc: 'purple', rca: 'purple' }, msg: '"car", "cart" and "cat" all share the path c → a. Only 9 nodes for 4 words.' });
              return F;
            },
            view: wordTrieView(),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>Press <b>Build</b> to insert the start words, then type a word and press <b>insert</b>, <b>search</b> or <b>startsWith</b>.</p>
<p>Try: search for a word that is only a prefix (like "ca"), then startsWith with the same letters.</p>`,
        visual(stage) {
          const P = V.player(stage, {
            code: TRIE_CODE, codeTitle: 'trie.cpp',
            inputs: [{ name: 'start', label: 'start words', value: 'car, cat, cart, dog' }, { name: 'word', label: 'word', value: 'ca', small: true }],
            hint: 'Lowercase words, up to 6 letters each.',
            runLabel: 'Build',
            parse: (v) => ({ words: parseWords(v.start, { what: 'the start words' }), op: null }),
            actions: [{ label: 'insert', run: trieAction('insert') }, { label: 'search', run: trieAction('search') }, { label: 'startsWith', run: trieAction('prefix') }],
            build: (d) => (d.op ? trieOpFrames(d.before, d.op, d.w) : trieStartFrames(d.words)),
            view: wordTrieView(),
            vizClass: 'tall',
            legend: [['active', 'current node'], ['cmp', 'path so far'], ['done', 'new node / success'], ['no', 'path breaks / not a word']],
            random: () => { const ws = pickWords(3 + Math.floor(Math.random() * 2)); const w = pick(ws); return { start: ws.join(', '), word: Math.random() < 0.5 ? w.slice(0, Math.max(1, w.length - 1)) : pick(POOL) }; },
          });
          void P;
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'Time of insert, search and startsWith for a word of length L?', options: ['O(L) each', 'O(N × L), N = number of words', 'O(log N)', 'O(1)'], answer: 0, why: 'Each operation takes one step per letter, no matter how many words are stored. Space is O(total letters inserted).' },
          { q: 'After inserting only "cart", what does search("car") return?', options: ['true', 'false', 'It crashes', 'It depends on the order'], answer: 1, why: 'The path c → a → r exists, but isEnd is false at "r": "car" was never inserted as a word.' },
          { q: 'Why does each node have an isEnd flag?', options: ['To save memory', 'A path can be a whole word AND a prefix of a longer word (like "car" in "cart")', 'To count children', 'It is not needed'], answer: 1, why: 'Without the flag we couldn\'t tell "car" (a stored word) from "ca" (just a prefix).' },
        ],
      },
    ],
  });

  /* ===================== 2. Design Add and Search Words ===================== */
  const WD_CODE = `
struct Node {
    Node* child[26] = {};
    bool isEnd = false;
};

class WordDictionary {
    Node* root = new Node();
public:
    void addWord(string word) {
        Node* node = root;
        for (char c : word) {
            if (!node->child[c - 'a']) node->child[c - 'a'] = new Node();
            node = node->child[c - 'a'];
        }
        node->isEnd = true;
    }
    bool search(string word) {
        return dfs(word, 0, root);
    }
private:
    bool dfs(string& w, int i, Node* node) {
        if (i == w.size()) return node->isEnd;     // used every letter
        char c = w[i];
        if (c == '.') {                            // wildcard: try every child
            for (Node* kid : node->child)
                if (kid && dfs(w, i + 1, kid)) return true;
            return false;                          // no child worked
        }
        Node* kid = node->child[c - 'a'];          // a normal letter:
        return kid && dfs(w, i + 1, kid);          // only one way to go
    }
};`;
  function wdAddFrames(before, w) {
    const root = buildTrie(before);
    const had = new Set(); (function c(n) { had.add(n.id); Object.values(n.kids).forEach(c); })(root);
    const F = [];
    const letters = w.split('');
    const path = ['r'];
    F.push({ trie: snapT(root), letters, marks: { r: 'active' }, line: ln(WD_CODE, 'void addWord'), vars: { word: w }, msg: `addWord("<b>${w}</b>"): exactly like a trie insert.` });
    let node = root;
    letters.forEach((c, i) => {
      const fresh = !node.kids[c];
      if (fresh) node.kids[c] = mkNode(node.id + c, c);
      node = node.kids[c]; path.push(node.id);
      F.push({ trie: snapT(root), letters, lmarks: Object.fromEntries(letters.map((_, k) => [k, k < i ? 'done' : k === i ? 'active' : ''])), lptrs: { i }, marks: marksFor(path, 'cmp', { [node.id]: fresh ? 'done' : 'active' }), emarks: edgeMarks(path, 'active'), line: fresh ? ln(WD_CODE, 'new Node()') : ln(WD_CODE, "node = node->child[c - 'a'];"), vars: { word: w, i, c }, msg: fresh ? `No '${c}' child: make one.` : `'${c}' already exists: step down.` });
    });
    node.end = true; node.word = w;
    F.push({ trie: snapT(root), letters, lmarks: Object.fromEntries(letters.map((_, k) => [k, 'done'])), marks: marksFor(path, 'cmp', { [node.id]: 'done' }), emarks: edgeMarks(path, 'active'), line: ln(WD_CODE, 'node->isEnd = true;'), vars: { word: w, nodes: countNodes(root) - 1 }, msg: `Mark the end (green ring). "<b>${w}</b>" is stored.` });
    void had;
    return F;
  }
  function wdSearchFrames(words, w) {
    const root = buildTrie(words);
    const t = snapT(root);
    const F = [], letters = w.split(''), path = [], dead = new Set();
    let calls = 0;
    const snap = (cur, cls, i, extra) => {
      const m = Object.assign(marksFor([...dead], 'no'), marksFor(path, 'cmp'));
      if (cur) m[cur] = cls || 'active';
      const lmarks = {}; for (let k = 0; k < i && k < letters.length; k++) lmarks[k] = 'done'; if (i < letters.length) lmarks[i] = letters[i] === '.' ? 'purple' : 'active';
      return Object.assign({ trie: t, letters, lmarks, lptrs: i < letters.length ? { i } : {}, marks: m, emarks: edgeMarks(path, 'active') }, extra);
    };
    F.push(snap('r', 'active', 0, { line: ln(WD_CODE, 'return dfs(word, 0, root)'), vars: { word: w, calls: 0 }, msg: `search("<b>${w}</b>"): a "." matches <b>any one letter</b>. Start a depth-first search at the root.` }));
    const dfs = (node, i) => {
      calls++;
      path.push(node.id);
      const sofar = node.id.slice(1) || '(root)';
      if (i === letters.length) {
        F.push(snap(node.id, node.end ? 'done' : 'no', i, { line: ln(WD_CODE, 'if (i == w.size())'), vars: { word: w, i, at: sofar, calls }, msg: node.end ? `All letters used at "${sofar}", and a word ends here (ring). <b>Match: "${sofar}"!</b>` : `All letters used at "${sofar}", but no word ends here. Dead end.`, wait: node.end ? 1.6 : 1 }));
        if (!node.end) { dead.add(node.id); path.pop(); }
        return node.end;
      }
      const c = letters[i];
      if (c === '.') {
        const kids = Object.keys(node.kids).sort();
        F.push(snap(node.id, 'active', i, { line: ln(WD_CODE, "if (c == '.')"), vars: { word: w, i, c, at: sofar, calls }, msg: kids.length ? `Letter ${i + 1} is "<b>.</b>": try every child of "${sofar}" in turn: ${kids.map((k) => "'" + k + "'").join(', ')}.` : `Letter ${i + 1} is "." but "${sofar}" has no children. Dead end.` }));
        for (const k of kids) {
          F.push(snap(node.kids[k].id, 'purple', i, { line: ln(WD_CODE, 'if (kid && dfs(w, i + 1, kid))'), vars: { word: w, i, c, try: k, calls }, msg: `Let "." be '<b>${k}</b>' and go down.` }));
          if (dfs(node.kids[k], i + 1)) return true;
        }
        if (kids.length) F.push(snap(node.id, 'no', i, { line: ln(WD_CODE, 'no child worked'), vars: { word: w, i, at: sofar, calls }, msg: `No child of "${sofar}" worked. Go back up.` }));
        dead.add(node.id); path.pop();
        return false;
      }
      const kid = node.kids[c];
      if (!kid) {
        F.push(snap(node.id, 'no', i, { line: ln(WD_CODE, 'return kid && dfs'), vars: { word: w, i, c, at: sofar, calls }, msg: `"${sofar}" has no '<b>${c}</b>' child. Dead end, go back.` }));
        dead.add(node.id); path.pop();
        return false;
      }
      F.push(snap(kid.id, 'active', i, { line: [ln(WD_CODE, 'return kid && dfs'), ln(WD_CODE, "Node* kid = node->child[c - 'a']")], vars: { word: w, i, c, calls }, msg: `A normal letter '<b>${c}</b>': only one way to go. Step down.` }));
      if (dfs(kid, i + 1)) return true;
      path.pop();
      return false;
    };
    const ok = dfs(root, 0);
    if (ok) F.push(snap(path[path.length - 1], 'done', letters.length, { marks: marksFor(path, 'done'), line: ln(WD_CODE, 'return dfs(word, 0, root)'), vars: { word: w, calls, result: 'true' }, msg: `Found a stored word matching "${w}": <b>${path[path.length - 1].slice(1)}</b>. search returns <b>true</b> (it stops at the first match).` }));
    else F.push(snap(null, null, letters.length, { line: ln(WD_CODE, 'return dfs(word, 0, root)'), vars: { word: w, calls, result: 'false' }, msg: `Every possible path failed. No stored word matches "${w}". search returns <b>false</b>.` }));
    return F;
  }
  function wdAction(op) {
    return (vals, prev) => {
      const w = parseWord(vals.word, op === 'search');
      const base = prev && prev.words ? prev.words : parseWords(vals.start);
      const words = op === 'add' && !base.includes(w) ? base.concat([w]) : base.slice();
      if (countNodes(buildTrie(words)) > 30) throw new Error('The trie is getting too big to draw. Press Build to start again.');
      if (words.length > 10) throw new Error('That is plenty of words for the demo. Press Build to start again.');
      return { words, before: base, op, w };
    };
  }

  DSA.problem({
    slug: 'add-search-words', cat: 'tries', n: 2,
    title: 'Design Add and Search Words', diff: 'Medium', pattern: 'Trie + DFS for "." wildcards', chapter: 'trees',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>Design a word store with two operations: <code>addWord(word)</code> and <code>search(pattern)</code>. The pattern may contain <b>"."</b>, which matches <b>any single letter</b>. search returns true if some stored word matches the whole pattern.</p>
<p>Example: stored "cab", "cot", "dog". search("c.t") → <b>true</b> (cot). search("..g") → <b>true</b> (dog). search("d.") → <b>false</b> (too short).</p>`,
        visual(stage) {
          const t = snapT(buildTrie(['cab', 'cot', 'dog']));
          DSA.scene(stage, {
            speed: 1700,
            build: () => [
              { trie: t, letters: ['c', '.', 't'], msg: 'Stored: cab, cot, dog. Pattern "c.t".' },
              { trie: t, letters: ['c', '.', 't'], lmarks: { 0: 'done', 1: 'purple', 2: 'done' }, marks: { rc: 'done', rco: 'done', rcot: 'done' }, emarks: { rc: 'active', rco: 'active', rcot: 'active' }, msg: '"." can be \'o\', giving "cot" → <b>true</b>.' },
              { trie: t, letters: ['d', '.'], lmarks: { 0: 'done', 1: 'purple' }, marks: { rd: 'cmp', rdo: 'no' }, msg: '"d." would need a 2-letter word starting with d. "do" is only a prefix → <b>false</b>.' },
            ],
            view: wordTrieView('the pattern'),
          });
        },
      },
      {
        title: 'The slow way: compare with every stored word', tag: 'Idea',
        text: `<p>Keep a list of words. For a search, compare the pattern with <b>each word</b>, letter by letter, letting "." match anything.</p>
<p>That is <b>O(N × L)</b> per search for N words. With a huge dictionary, every search touches every word, even ones that start with a totally different letter.</p>`,
        visual(stage) {
          const words = ['cab', 'cot', 'dog', 'cut', 'bat'];
          const ok = (w) => w.length === 3 && w[2] === 'g';
          DSA.scene(stage, {
            speed: 850,
            build: () => words.map((w, i) => ({ arr: words, ptrs: { i }, marks: Object.assign(Object.fromEntries(words.slice(0, i).map((x, k) => [k, ok(x) ? 'done' : 'dim'])), { [i]: ok(w) ? 'found' : 'cmp' }), vars: { pattern: '..g', compared: i + 1 }, msg: `Does "${w}" match "..g"? ${ok(w) ? 'Yes!' : 'No.'}` })),
            view: (b) => V.arrayView(b, { cellW: 58, gap: 6 }),
          });
        },
      },
      {
        title: 'The key idea: a trie, and "." means "try every branch"', tag: 'Analogy',
        text: `<p>Picture walking through a maze of doors labeled with letters. For a normal letter there is <b>one door</b> to take. For "." you may take <b>any door</b>: try one, and if it leads nowhere, come back and try the next (backtracking).</p>
<p>Store words in a trie. Normal letters cost O(1) per step. Only "." branches out, so searches without dots are <b>O(L)</b>; the worst case with many dots is O(26<sup>dots</sup> × L), still far less than scanning all words in practice.</p>`,
        visual(stage) {
          const t = snapT(buildTrie(['cab', 'cat', 'cot', 'dog']));
          DSA.scene(stage, {
            speed: 1500,
            build: () => [
              { trie: t, letters: ['.', '.', 'g'], lmarks: { 0: 'purple' }, marks: { r: 'active' }, msg: 'Pattern "..g". The first "." → try \'c\' first.' },
              { trie: t, letters: ['.', '.', 'g'], lmarks: { 0: 'done', 1: 'purple' }, marks: { rc: 'cmp', rca: 'no' }, msg: 'c → second "." → try \'a\': "ca" has children b and t, no \'g\'. Dead end.' },
              { trie: t, letters: ['.', '.', 'g'], lmarks: { 0: 'done', 1: 'purple' }, marks: { rc: 'no', rca: 'no', rco: 'no' }, msg: 'Try \'o\': "co" has only t. Dead end. Nothing under c works: go back.' },
              { trie: t, letters: ['.', '.', 'g'], lmarks: { 0: 'done', 1: 'done', 2: 'done' }, marks: { rc: 'no', rca: 'no', rco: 'no', rd: 'done', rdo: 'done', rdog: 'done' }, emarks: { rd: 'active', rdo: 'active', rdog: 'active' }, msg: 'First "." = \'d\', then \'o\', then g → "dog" ends here. <b>true</b>.' },
            ],
            view: wordTrieView('the pattern'),
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>Press <b>Build</b> for the start words. Type a word and press <b>addWord</b>, or a pattern with "." and press <b>search</b>.</p>
<p>Red nodes are dead ends the search already tried. Purple = the letter a "." is trying right now.</p>`,
        visual(stage) {
          V.player(stage, {
            code: WD_CODE, codeTitle: 'word_dictionary.cpp',
            inputs: [{ name: 'start', label: 'start words', value: 'cab, cat, cot, dog' }, { name: 'word', label: 'word', value: '..g', small: true }],
            hint: 'Lowercase words, up to 6 letters. In search, "." means any one letter.',
            runLabel: 'Build',
            parse: (v) => ({ words: parseWords(v.start, { what: 'the start words' }), op: null }),
            actions: [{ label: 'addWord', run: wdAction('add') }, { label: 'search', run: wdAction('search') }],
            build: (d) => (d.op === 'add' ? wdAddFrames(d.before, d.w) : d.op === 'search' ? wdSearchFrames(d.before, d.w) : trieStartFrames(d.words).map((f) => Object.assign(f, { line: f.line === ln(TRIE_CODE, 'class Trie') ? ln(WD_CODE, 'class WordDictionary') : ln(WD_CODE, 'void addWord'), msg: f.msg.replace('insert(', 'addWord(').replace('insert</b>, <b>search</b> or <b>startsWith</b>', 'addWord</b> or <b>search</b>') }))),
            view: wordTrieView(),
            vizClass: 'tall',
            legend: [['active', 'current node'], ['cmp', 'path so far'], ['purple', '"." trying a letter'], ['no', 'dead end'], ['done', 'match / new node']],
            random: () => { const ws = pickWords(4); const w = pick(ws).split(''); const k = Math.floor(Math.random() * w.length); w[k] = '.'; if (Math.random() < 0.3) w[(k + 1) % w.length] = '.'; return { start: ws.join(', '), word: Math.random() < 0.8 ? w.join('') : '.' + pick(POOL).slice(1) }; },
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'Time of search for a pattern with NO dots, length L?', options: ['O(L)', 'O(N × L)', 'O(26 × N)', 'O(log N)'], answer: 0, why: 'Without dots there is only one path to follow: one step per letter. addWord is also O(L).' },
          { q: 'What makes a "." expensive?', options: ['Nothing', 'At that letter the search may have to try every child (up to 26) and backtrack', 'It needs sorting', 'It copies the trie'], answer: 1, why: 'Each dot can branch into up to 26 paths, so many dots can multiply the work.' },
          { q: 'Stored: "cat". search("ca") returns…', options: ['true', 'false', 'error', 'depends on dots'], answer: 1, why: 'All letters are used at the "a" node, but isEnd is false there. Only whole words count.' },
        ],
      },
    ],
  });

  /* ===================== 3. Word Search II ===================== */
  const WS_CODE = `
struct Node {
    Node* child[26] = {};
    string word;                 // set when a word ends here
};
vector<string> found;

void dfs(vector<vector<char>>& b, int r, int c, Node* node) {
    if (r < 0 || c < 0 || r >= b.size() || c >= b[0].size()) return;
    char ch = b[r][c];
    if (ch == '#' || !node->child[ch - 'a']) return;   // used, or no word goes this way
    node = node->child[ch - 'a'];
    if (!node->word.empty()) {
        found.push_back(node->word);                    // a whole word!
        node->word.clear();                             // never report it twice
    }
    b[r][c] = '#';                                      // mark the cell as used
    dfs(b, r + 1, c, node); dfs(b, r - 1, c, node);
    dfs(b, r, c + 1, node); dfs(b, r, c - 1, node);
    b[r][c] = ch;                                       // un-mark it (backtrack)
}

vector<string> findWords(vector<vector<char>>& board, vector<string>& words) {
    Node* root = new Node();
    for (string& w : words) {                           // 1. all words into a trie
        Node* node = root;
        for (char ch : w) {
            if (!node->child[ch - 'a']) node->child[ch - 'a'] = new Node();
            node = node->child[ch - 'a'];
        }
        node->word = w;
    }
    for (int r = 0; r < board.size(); r++)              // 2. a DFS from every cell
        for (int c = 0; c < board[0].size(); c++)
            dfs(board, r, c, root);
    return found;
}`;
  const gridTrieView = (box) => combo(box, [
    { title: 'board', make: (el) => V.gridView(el), pick: (f) => ({ grid: f.grid, marks: f.gmarks || {} }) },
    { make: (el) => trieView(el, { minDepth: 2, lh: 50 }), pick: (f) => ({ trie: f.trie, marks: f.marks, emarks: f.emarks, badges: f.badges }) },
  ]);
  function wsFrames(board, words) {
    const F = [];
    const R = board.length, C = board[0].length;
    const root = mkNode('r', '');
    const grid = () => board.map((row) => row.slice());
    const badges = {};
    const found = [];
    F.push({ grid: grid(), trie: snapT(root), line: ln(WS_CODE, 'Node* root = new Node()'), vars: { found: '[]' }, msg: 'Step 1: put <b>every word</b> into one trie. Then one walk on the board can look for all of them at once.' });
    words.forEach((w) => {
      const end = trieInsert(root, w);
      badges[end.id] = w;
      const ids = pathIds(w);
      F.push({ grid: grid(), trie: snapT(root), marks: marksFor(ids, 'cmp', { [end.id]: 'done' }), emarks: edgeMarks(ids, 'active'), badges: Object.assign({}, badges), line: ln(WS_CODE, 'node->word = w;'), vars: { found: '[]' }, msg: `Add "<b>${w}</b>" to the trie. Its last node remembers the word.`, wait: 0.8 });
    });
    const used = new Set(), cells = [], tpath = ['r'];
    const fstr = () => '[' + found.join(', ') + ']';
    const snap = (extra) => {
      const gm = {}; cells.forEach((k, i) => (gm[k] = i === cells.length - 1 ? 'active' : 'cmp'));
      const m = marksFor(tpath, 'cmp'); m[tpath[tpath.length - 1]] = 'active';
      return Object.assign({ grid: grid(), gmarks: gm, trie: snapT(root), marks: m, emarks: edgeMarks(tpath, 'active'), badges: Object.assign({}, badges) }, extra);
    };
    function dfs(r, c, node) {
      const ch = board[r][c];
      const nxt = node.kids[ch];
      used.add(r + ',' + c); cells.push(r + ',' + c); tpath.push(nxt.id);
      const pre = nxt.id.slice(1);
      F.push(snap({ line: ln(WS_CODE, "node = node->child[ch - 'a'];"), vars: { cell: `(${r},${c})`, letters: pre, found: fstr() }, msg: `Step onto (${r},${c}) '<b>${ch}</b>'. The trie has a path for "<b>${pre}</b>", so some word may still be ahead.` }));
      if (nxt.word) {
        found.push(nxt.word);
        const w = nxt.word;
        nxt.word = '';
        badges[nxt.id] = '✓ ' + w;
        const fr = snap({ line: [ln(WS_CODE, 'found.push_back(node->word)'), ln(WS_CODE, 'node->word.clear()')], vars: { cell: `(${r},${c})`, letters: pre, found: fstr() }, msg: `"${pre}" is a whole word! Add <b>${w}</b> to the answer and clear it so it is never reported twice.`, wait: 1.6 });
        cells.forEach((k) => (fr.gmarks[k] = 'done'));
        fr.marks[nxt.id] = 'done';
        F.push(fr);
      }
      const nb = [[r + 1, c], [r - 1, c], [r, c + 1], [r, c - 1]];
      nb.forEach(([a, b]) => {
        if (a < 0 || b < 0 || a >= R || b >= C) return;
        if (used.has(a + ',' + b)) return;
        if (!nxt.kids[board[a][b]]) return;
        dfs(a, b, nxt);
      });
      used.delete(r + ',' + c); cells.pop(); tpath.pop();
      F.push(snap({ line: ln(WS_CODE, 'b[r][c] = ch;'), vars: { cell: `(${r},${c})`, letters: tpath[tpath.length - 1].slice(1) || '—', found: fstr() }, msg: `No neighbour of (${r},${c}) continues a word in the trie. Un-mark it and step back.`, wait: 0.7 }));
    }
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
      const ch = board[r][c];
      if (!root.kids[ch]) {
        const f = snap({ line: ln(WS_CODE, "if (ch == '#' || !node->child[ch - 'a'])"), vars: { cell: `(${r},${c})`, found: fstr() }, msg: `Start at (${r},${c}) '<b>${ch}</b>': no word begins with '${ch}', so the trie stops us at once.`, wait: 0.6 });
        f.gmarks[r + ',' + c] = 'no';
        f.marks = { r: 'no' };
        F.push(f);
        continue;
      }
      F.push(snap({ line: ln(WS_CODE, 'dfs(board, r, c, root)'), vars: { cell: `(${r},${c})`, found: fstr() }, msg: `Start a search at (${r},${c}) '<b>${ch}</b>'.`, wait: 0.7 }));
      dfs(r, c, root);
    }
    const missing = words.filter((w) => !found.includes(w));
    F.push(snap({ line: ln(WS_CODE, 'return found;'), vars: { found: fstr() }, msg: `Every cell was tried. Found <b>${found.length ? found.join(', ') : 'nothing'}</b>.${missing.length ? ` (${missing.join(', ')} cannot be traced on this board.)` : ''}` }));
    return F;
  }
  function wsParse(v) {
    const rows = String(v.board).toLowerCase().split(/[\s,\/]+/).filter(Boolean);
    if (rows.length < 1 || rows.length > 4) throw new Error('Please type 1 to 4 rows, separated by commas (e.g. cat, ore, dog).');
    rows.forEach((r) => { if (!/^[a-z]+$/.test(r)) throw new Error(`Row "${r}" should only use the letters a to z.`); });
    const C = rows[0].length;
    if (C > 4) throw new Error('Please keep rows at most 4 letters long.');
    if (rows.some((r) => r.length !== C)) throw new Error('Every row must have the same number of letters.');
    const words = parseWords(v.words, { max: 6, maxLen: 6, what: 'words' });
    if (countNodes(buildTrie(words)) > 26) throw new Error('Those words make a trie too big to draw. Use fewer or shorter words.');
    return { board: rows.map((r) => r.split('')), words };
  }
  function randomBoard() {
    const R = 3, C = 3 + Math.floor(Math.random() * 2);
    const letters = 'aeioucdgmnprst';
    const b = Array.from({ length: R }, () => Array.from({ length: C }, () => letters[Math.floor(Math.random() * letters.length)]));
    const words = new Set();
    let guard = 0;
    while (words.size < 3 && guard++ < 50) {
      let r = Math.floor(Math.random() * R), c = Math.floor(Math.random() * C);
      const seen = new Set([r + ',' + c]); let w = b[r][c];
      const L = 3 + Math.floor(Math.random() * 2);
      while (w.length < L) {
        const nb = [[r + 1, c], [r - 1, c], [r, c + 1], [r, c - 1]].filter(([a, d]) => a >= 0 && d >= 0 && a < R && d < C && !seen.has(a + ',' + d));
        if (!nb.length) break;
        [r, c] = pick(nb); seen.add(r + ',' + c); w += b[r][c];
      }
      if (w.length >= 3) words.add(w);
    }
    words.add(pick(POOL));
    return { board: b.map((row) => row.join('')).join(', '), words: [...words].join(', ') };
  }

  DSA.problem({
    slug: 'word-search-ii', cat: 'tries', n: 3,
    title: 'Word Search II', diff: 'Hard', pattern: 'Trie + DFS backtracking on a grid', chapter: 'trees',
    steps: [
      {
        title: 'The problem', tag: 'Idea',
        text: `<p>You get a grid of letters and a list of words. Return every word that can be <b>traced</b> on the grid: start on any cell and move up, down, left or right to a neighbour, using each cell at most once per word.</p>
<p>Example: in the grid below, "cat" runs along the top row and "cod" runs down the left column.</p>`,
        visual(stage) {
          const g = [['c', 'a', 't'], ['o', 'r', 'e'], ['d', 'o', 'g']];
          DSA.scene(stage, {
            speed: 1600,
            build: () => [
              { grid: g, msg: 'Words to find: cat, cod, ore, rag, dog.' },
              { grid: g, gmarks: { '0,0': 'done', '0,1': 'done', '0,2': 'done' }, msg: '"cat": c → a → t along the top. ✔' },
              { grid: g, gmarks: { '0,0': 'done', '1,0': 'done', '2,0': 'done' }, msg: '"cod": c → o → d down the left side. ✔' },
              { grid: g, gmarks: { '1,1': 'cmp', '0,1': 'cmp', '2,2': 'no' }, msg: '"rag": r → a works, but no g touches that a. ✘' },
              { grid: g, gmarks: { '1,0': 'done', '1,1': 'done', '1,2': 'done', '2,0': 'purple', '2,1': 'purple', '2,2': 'purple' }, msg: 'Also "ore" and "dog". Answer: cat, cod, ore, dog.' },
            ],
            view: (b) => V.gridView(b),
          });
        },
      },
      {
        title: 'The slow way: search for each word separately', tag: 'Idea',
        text: `<p>Run a normal single-word search (a DFS from every cell) <b>once for each word</b>.</p>
<p>Each search costs up to cells × 4<sup>L</sup>, and we repeat it for all W words: <b>O(W × cells × 4<sup>L</sup>)</b>. Words that share a beginning, like "cat" and "cab", redo the very same steps.</p>`,
        visual(stage) {
          const g = [['c', 'a', 't'], ['o', 'r', 'e'], ['d', 'o', 'g']];
          const ws = ['cat', 'cod', 'ore', 'rag', 'dog'];
          DSA.scene(stage, {
            speed: 1000,
            build: () => ws.map((w, k) => ({ grid: g, gmarks: Object.fromEntries(g.flatMap((row, r) => row.map((_, c) => [r + ',' + c, 'cmp']))), vars: { word: w, 'full board scans': k + 1 }, msg: `Search for "${w}": scan the whole board again from every cell.` })),
            view: (b) => V.gridView(b),
          });
        },
      },
      {
        title: 'The key idea: walk the board with a trie in your hand', tag: 'Analogy',
        text: `<p>Imagine walking over the letters with a little dictionary that answers one question instantly: <b>"does any word start with the letters I have so far?"</b> The moment it says no, you turn back.</p>
<p>That dictionary is a <b>trie</b> of all the words. One DFS from each cell follows the board and the trie <b>together</b>, so all words are searched at once and dead paths are cut immediately. When a trie node holds a word, we found it.</p>`,
        visual(stage) {
          const g = [['c', 'a', 't'], ['o', 'r', 'e'], ['d', 'o', 'g']];
          const t = snapT(buildTrie(['cat', 'cod', 'ore']));
          DSA.scene(stage, {
            speed: 1600,
            build: () => [
              { grid: g, trie: t, msg: 'Words cat, cod, ore in one trie.' },
              { grid: g, gmarks: { '0,0': 'active' }, trie: t, marks: { rc: 'active' }, emarks: { rc: 'active' }, msg: 'Start on c: the trie has a \'c\' branch. Keep going.' },
              { grid: g, gmarks: { '0,0': 'cmp', '0,1': 'cmp', '0,2': 'done' }, trie: t, marks: { rc: 'cmp', rca: 'cmp', rcat: 'done' }, emarks: { rc: 'active', rca: 'active', rcat: 'active' }, msg: 'c → a → t: the trie node holds "cat". Found!' },
              { grid: g, gmarks: { '0,1': 'no' }, trie: t, marks: { r: 'no' }, msg: 'Start on a: no word begins with \'a\', so the trie stops us after one look.' },
            ],
            view: gridTrieView,
          });
        },
      },
      {
        title: 'Watch the solution run', tag: 'Try it',
        text: `<p>First every word goes into the trie. Then a DFS starts at each cell. It only steps onto a neighbour if the trie has a child for that letter, marks cells as used, and un-marks them when it steps back.</p>
<p>Type rows separated by commas (up to 4×4) and up to 6 words.</p>`,
        visual(stage) {
          V.player(stage, {
            code: WS_CODE, codeTitle: 'word_search_ii.cpp',
            inputs: [{ name: 'board', label: 'board rows', value: 'cat, ore, dog' }, { name: 'words', label: 'words', value: 'cat, cod, ore, rag, dog' }],
            hint: 'Board: rows of letters separated by commas, all the same length. Words: up to 6, each up to 6 letters.',
            parse: wsParse,
            build: (d) => wsFrames(d.board, d.words),
            view: gridTrieView,
            vizClass: 'tall',
            legend: [['active', 'current cell / trie node'], ['cmp', 'current path'], ['done', 'word found'], ['no', 'no word starts here']],
            random: randomBoard,
          });
        },
      },
      {
        title: 'Check yourself', tag: 'Quiz',
        text: '<p>Three quick questions.</p>',
        quiz: [
          { q: 'Why build a trie of the WORDS rather than search for each word separately?', options: ['It uses less memory than the board', 'All words are searched in one pass, and a path stops as soon as no word starts with its letters', 'Tries sort the words', 'It is required by C++'], answer: 1, why: 'Shared prefixes are explored once, and impossible prefixes are cut right away.' },
          { q: 'Why set a cell to \'#\' during the DFS and restore it afterwards?', options: ['To print the board', 'So one word path can\'t use the same cell twice; restoring lets other paths use it later', 'To save memory', 'To find duplicates'], answer: 1, why: 'Marking prevents reuse within the current path; un-marking (backtracking) frees the cell for different paths.' },
          { q: 'Why clear node->word after finding it?', options: ['To free memory', 'So the same word is not added to the answer twice if it can be traced two ways', 'It speeds up the trie insert', 'No reason'], answer: 1, why: 'A word may appear along several paths; clearing it means we report it only once. Worst-case time is about O(cells × 4 × 3^(L−1)) for max word length L.' },
        ],
      },
    ],
  });
})();
