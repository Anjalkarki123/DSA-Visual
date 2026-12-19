/* ===========================================================
   viz.js — the visual toolkit every lesson uses.
   V.player  : the "try it yourself" stepper (back / play / next / speed)
   V.code    : C++ code panel with line highlighting
   Views     : arrayView, listView, stackView, treeView, graphView,
               gridView, bucketView
   V.quiz    : check-yourself questions
   =========================================================== */
(function () {
  'use strict';
  const V = (window.V = {});

  /* ---------- tiny DOM helper ---------- */
  V.h = function (tag, attrs, ...kids) {
    const el = document.createElement(tag);
    if (attrs) {
      for (const k in attrs) {
        const v = attrs[k];
        if (v == null || v === false) continue;
        if (k === 'class') el.className = v;
        else if (k === 'html') el.innerHTML = v;
        else if (k === 'text') el.textContent = v;
        else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
        else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
        else el.setAttribute(k, v === true ? '' : v);
      }
    }
    for (const kid of kids.flat()) {
      if (kid == null || kid === false) continue;
      el.appendChild(typeof kid === 'string' || typeof kid === 'number' ? document.createTextNode(String(kid)) : kid);
    }
    return el;
  };
  const h = V.h;
  const SVGNS = 'http://www.w3.org/2000/svg';
  V.s = function (tag, attrs, ...kids) {
    const el = document.createElementNS(SVGNS, tag);
    for (const k in attrs || {}) {
      const v = attrs[k];
      if (v == null) continue;
      if (k === 'text') el.textContent = v;
      else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
      else el.setAttribute(k, v);
    }
    for (const kid of kids.flat()) if (kid) el.appendChild(kid);
    return el;
  };
  const s = V.s;
  V.esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ---------- timers that are auto-cleared when the step changes ---------- */
  let timers = [];
  let cleanups = [];
  V.timeout = (fn, ms) => { const t = setTimeout(fn, ms); timers.push(t); return t; };
  V.interval = (fn, ms) => { const t = setInterval(fn, ms); timers.push(t); return t; };
  V.onCleanup = (fn) => cleanups.push(fn);
  V._players = [];
  V.clearAll = function () {
    V._players = [];
    timers.forEach((t) => { clearTimeout(t); clearInterval(t); });
    timers = [];
    cleanups.forEach((fn) => { try { fn(); } catch (e) { /* ignore */ } });
    cleanups = [];
  };

  /* ---------- icons ---------- */
  const ICON = {
    first: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 5v14M18 6l-8 6 8 6z"/></svg>',
    prev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6l-6 6 6 6"/></svg>',
    next: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>',
    play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 5l12 7-12 7z"/></svg>',
    pause: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>',
    redo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v5h5"/></svg>',
  };
  V.ICON = ICON;

  /* ---------- C++ code panel ---------- */
  const KW = new Set('if else for while do return break continue new delete struct class public private auto const true false nullptr using namespace void static template typename switch case default this operator sizeof'.split(' '));
  const TYPES = new Set('int long bool char double float string vector unordered_map unordered_set map set queue stack deque priority_queue pair Node ListNode TreeNode size_t std greater INT_MAX INF'.split(' '));
  function highlightLine(line) {
    const re = /(\/\/.*$)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')|(#\s*include\s*<[^>]*>|#\w+)|(\b\d+\b)|([A-Za-z_]\w*)|([^\w"'#/]+|\/)/g;
    let out = '', m;
    while ((m = re.exec(line))) {
      if (m[1]) out += '<span class="tok-com">' + V.esc(m[1]) + '</span>';
      else if (m[2]) out += '<span class="tok-str">' + V.esc(m[2]) + '</span>';
      else if (m[3]) out += '<span class="tok-kw">' + V.esc(m[3]) + '</span>';
      else if (m[4]) out += '<span class="tok-num">' + m[4] + '</span>';
      else if (m[5]) out += KW.has(m[5]) ? '<span class="tok-kw">' + m[5] + '</span>' : TYPES.has(m[5]) ? '<span class="tok-type">' + m[5] + '</span>' : m[5];
      else out += V.esc(m[0]);
    }
    return out;
  }
  V.code = function (src, title) {
    const lines = src.replace(/^\n/, '').replace(/\s+$/, '').split('\n');
    const el = h('div', { class: 'code', role: 'region', 'aria-label': 'C++ code' });
    el.appendChild(h('div', { class: 'code-title' }, h('span', null, title || 'C++'), h('span', null, 'highlighted line = running now')));
    const rows = lines.map((ln, i) => {
      const r = h('div', { class: 'ln' }, h('span', { class: 'no' }, String(i + 1)));
      r.insertAdjacentHTML('beforeend', '<span>' + (highlightLine(ln) || ' ') + '</span>');
      el.appendChild(r);
      return r;
    });
    return {
      el,
      set(line) {
        const list = line == null ? [] : Array.isArray(line) ? line : [line];
        rows.forEach((r, i) => { r.classList.toggle('hl', list[0] === i + 1); r.classList.toggle('hl2', list.indexOf(i + 1) > 0); });
        const first = rows[list[0] - 1];
        if (first) {
          const top = first.offsetTop - el.clientHeight / 2 + 20;
          if (first.offsetTop < el.scrollTop + 30 || first.offsetTop > el.scrollTop + el.clientHeight - 40) el.scrollTo({ top, behavior: 'smooth' });
        }
      },
    };
  };

  /* ---------- the player (stepper) ----------
     opts:
       code, codeTitle         C++ source shown beside the visual
       inputs: [{name,label,value,placeholder,small,type:'select',options}]
       hint                    text under the inputs
       parse(values) -> data   throw Error('friendly message') on bad input
       build(data)  -> frames  each frame: {line, msg, vars, ...view fields}
       view(vizEl, data) -> {update(frame, index, frames)}
       vizClass, legend:[[cls,label]], autoplay, loop, speed (ms per step), bare
       actions: [{label, run(values) -> data}]  extra buttons (e.g. push / pop)
  */
  V.player = function (host, opts) {
    const root = h('div', { class: 'player' });
    host.appendChild(root);
    let frames = [], idx = 0, playing = false, timer = null, view = null, data = null;
    let speedMul = 1;
    const base = opts.speed || 1100;

    // inputs
    let inputEls = {}, errEl = null;
    if (opts.inputs && !opts.bare) {
      const row = h('div', { class: 'p-input' });
      opts.inputs.forEach((f) => {
        if (f.label) row.appendChild(h('label', { for: 'in-' + f.name }, f.label));
        let el;
        if (f.type === 'select') {
          el = h('select', { id: 'in-' + f.name }, f.options.map((o) => h('option', { value: o[0] }, o[1])));
          el.value = f.value;
        } else {
          el = h('input', { id: 'in-' + f.name, value: f.value, placeholder: f.placeholder || '', class: f.small ? 'small' : '', inputmode: f.numeric ? 'numeric' : null, autocomplete: 'off', spellcheck: 'false' });
          el.addEventListener('keydown', (e) => { if (e.key === 'Enter') run(); e.stopPropagation(); });
        }
        inputEls[f.name] = el;
        row.appendChild(el);
      });
      row.appendChild(h('button', { class: 'btn sm primary', onclick: () => run() }, opts.runLabel || 'Run'));
      (opts.actions || []).forEach((a) => row.appendChild(h('button', { class: 'btn sm', onclick: () => run(a) }, a.label)));
      if (opts.random) row.appendChild(h('button', { class: 'btn sm', title: 'Random input', onclick: () => { const vals = opts.random(); for (const k in vals) if (inputEls[k]) inputEls[k].value = vals[k]; run(); } }, '🎲 Random'));
      errEl = h('div', { class: 'err', role: 'alert' });
      row.appendChild(errEl);
      if (opts.hint) row.appendChild(h('div', { class: 'hint', html: opts.hint }));
      root.appendChild(row);
    }

    const main = h('div', { class: 'p-main' + (opts.code && !opts.bare ? ' with-code' : '') });
    const left = h('div', { class: 'p-left' });
    const vizEl = h('div', { class: 'viz ' + (opts.vizClass || '') });
    const varsEl = h('div', { class: 'vars' });
    const msgEl = h('div', { class: 'msg', 'aria-live': 'polite' });
    left.append(vizEl);
    if (!opts.bare) left.append(varsEl);
    left.append(msgEl);
    main.appendChild(left);
    let code = null;
    if (opts.code && !opts.bare) { code = V.code(opts.code, opts.codeTitle); main.appendChild(code.el); }
    root.appendChild(main);

    // controls
    let btn = {}, counter, scrub, speedIn;
    if (!opts.bare) {
      const c = h('div', { class: 'controls' });
      btn.first = h('button', { class: 'ctl', title: 'Start over', 'aria-label': 'Start over', html: ICON.first, onclick: () => go(0) });
      btn.prev = h('button', { class: 'ctl', title: 'Step back', 'aria-label': 'Step back', html: ICON.prev, onclick: () => { pause(); go(idx - 1); } });
      btn.play = h('button', { class: 'ctl play', onclick: () => (playing ? pause() : play()) });
      btn.next = h('button', { class: 'ctl', title: 'Step forward', 'aria-label': 'Step forward', html: ICON.next, onclick: () => { pause(); go(idx + 1); } });
      counter = h('span', { class: 'counter' });
      speedIn = h('input', { type: 'range', min: '0', max: '4', step: '1', value: '2', 'aria-label': 'Speed' });
      const speedLbl = h('span', null, '1×');
      const SPEEDS = [0.4, 0.7, 1, 1.6, 2.6];
      speedIn.addEventListener('input', () => { speedMul = SPEEDS[+speedIn.value]; speedLbl.textContent = SPEEDS[+speedIn.value] + '×'; if (playing) { clearTimeout(timer); schedule(); } });
      c.append(btn.first, btn.prev, btn.play, btn.next, counter, h('label', { class: 'speed' }, 'Speed', speedIn, speedLbl));
      scrub = h('input', { type: 'range', class: 'scrub', min: '0', max: '0', value: '0', 'aria-label': 'Jump to step' });
      scrub.addEventListener('input', () => { pause(); go(+scrub.value); });
      root.append(c, scrub);
    }
    if (opts.legend && !opts.bare) {
      const lg = h('div', { class: 'legend' });
      opts.legend.forEach(([cls, label]) => lg.appendChild(h('span', null, h('i', { style: { borderColor: `var(--c-${cls})`, background: `var(--c-${cls}-soft)` } }), label)));
      root.appendChild(lg);
    }

    function values() { const o = {}; for (const k in inputEls) o[k] = inputEls[k].value; return o; }
    function setPlayIcon() {
      if (!btn.play) return;
      const atEnd = idx >= frames.length - 1;
      btn.play.innerHTML = playing ? ICON.pause + ' Pause' : atEnd ? ICON.redo + ' Replay' : ICON.play + ' Play';
    }
    let prevVars = {};
    function render() {
      const f = frames[idx];
      if (!f) return;
      if (view) view.update(f, idx, frames);
      msgEl.innerHTML = f.msg || '';
      if (code) code.set(f.line);
      if (!opts.bare) {
        varsEl.innerHTML = '';
        const vv = f.vars || {};
        const pv = idx > 0 && frames[idx - 1].vars ? frames[idx - 1].vars : {};
        for (const k in vv) {
          const changed = idx > 0 && String(pv[k]) !== String(vv[k]);
          varsEl.appendChild(h('span', { class: 'var' + (changed ? ' changed' : ''), html: `${V.esc(k)} = <b>${V.esc(vv[k])}</b>` }));
        }
        varsEl.style.display = Object.keys(vv).length ? '' : 'none';
        counter.textContent = `step ${idx + 1} / ${frames.length}`;
        btn.prev.disabled = idx === 0; btn.first.disabled = idx === 0;
        btn.next.disabled = idx >= frames.length - 1;
        scrub.max = String(Math.max(0, frames.length - 1)); scrub.value = String(idx);
      }
      setPlayIcon();
    }
    function go(i) { idx = Math.max(0, Math.min(frames.length - 1, i)); render(); }
    function schedule() {
      const f = frames[idx];
      const wait = (base * (f && f.wait ? f.wait : 1)) / speedMul;
      timer = setTimeout(tick, wait);
      timers.push(timer);
    }
    function tick() {
      if (!playing) return;
      if (idx >= frames.length - 1) {
        if (opts.loop) { timer = setTimeout(() => { if (playing) { go(0); schedule(); } }, 1800); timers.push(timer); return; }
        pause(); return;
      }
      go(idx + 1); schedule();
    }
    function play() { if (idx >= frames.length - 1) go(0); playing = true; setPlayIcon(); schedule(); }
    function pause() { playing = false; clearTimeout(timer); setPlayIcon(); }

    function run(action) {
      try {
        if (errEl) errEl.textContent = '';
        const vals = values();
        data = action && action.run ? action.run(vals, data) : opts.parse ? opts.parse(vals) : vals;
        if (data == null) return;
        frames = opts.build(data, vals, action);
        if (!frames.length) frames = [{ msg: 'Nothing to show.' }];
        vizEl.innerHTML = '';
        view = opts.view ? opts.view(vizEl, data) : null;
        pause();
        idx = action && action.startAtEnd ? 0 : 0;
        render();
        if (opts.autoplay || action) play();
      } catch (e) {
        if (errEl) errEl.textContent = e.message || String(e);
        else console.error(e);
      }
    }
    run();
    if (opts.bare) play();
    V.onCleanup(() => pause());
    const api = { run, go, play, pause, get index() { return idx; }, get frames() { return frames; }, setInput(name, v) { if (inputEls[name]) inputEls[name].value = v; } };
    V._players.push(api);
    return api;
  };

  /* ---------- helpers for parsing user input ---------- */
  V.parseNums = function (str, { min = 1, max = 14, lo = -99, hi = 999, sorted = false, unique = false } = {}) {
    const parts = String(str).split(/[\s,]+/).filter(Boolean);
    if (parts.length < min) throw new Error(`Please type at least ${min} number${min > 1 ? 's' : ''}, separated by commas.`);
    if (parts.length > max) throw new Error(`Please use at most ${max} numbers so everything fits on screen.`);
    const nums = parts.map((p) => {
      if (!/^-?\d+$/.test(p)) throw new Error(`"${p}" is not a whole number.`);
      const n = parseInt(p, 10);
      if (n < lo || n > hi) throw new Error(`Please keep numbers between ${lo} and ${hi}.`);
      return n;
    });
    if (sorted) for (let i = 1; i < nums.length; i++) if (nums[i] < nums[i - 1]) throw new Error('Binary search needs a sorted list (small to big). Try: ' + nums.slice().sort((a, b) => a - b).join(', '));
    if (unique && new Set(nums).size !== nums.length) throw new Error('Please do not repeat numbers here.');
    return nums;
  };
  V.parseInt1 = function (str, name, lo = -999, hi = 9999) {
    if (!/^\s*-?\d+\s*$/.test(String(str))) throw new Error(`Please type a whole number for ${name}.`);
    const n = parseInt(str, 10);
    if (n < lo || n > hi) throw new Error(`Please keep ${name} between ${lo} and ${hi}.`);
    return n;
  };
  V.randInts = (n, lo, hi) => Array.from({ length: n }, () => lo + Math.floor(Math.random() * (hi - lo + 1)));
  V.clone = (o) => JSON.parse(JSON.stringify(o));

  function fitScale(wrap, needW, box) {
    const avail = Math.max(120, box.clientWidth - 24);
    const sc = Math.min(1, avail / needW);
    wrap.style.zoom = sc < 1 ? String(sc) : '';
    return sc;
  }
  const PTR_ORDER = ['lo', 'left', 'l', 'i', 'slow', 'prev', 'mid', 'm', 'cur', 'curr', 'k', 'pivot', 'hi', 'right', 'r', 'j', 'fast', 'next', 'min', 'key', 'ans'];

  /* ---------- array view ----------
     frame: arr (values), ids (optional keys -> boxes slide when swapped),
            marks {i: 'active'|'cmp'|'done'|'found'|'swap'|'no'|'yes'|'dim'|'empty'|'purple'},
            ptrs {name: index}, ptrsUp {name: index}, labels {i: [text, cls]}, range [a,b]
     opts:  bars, cellW, maxV
  */
  V.arrayView = function (box, opts = {}) {
    const wrap = h('div', { class: 'arr' + (opts.bars ? ' bars' : '') });
    box.appendChild(wrap);
    const cells = new Map(), ptrEls = new Map();
    let bracket = null;
    return {
      update(f, _i, frames) {
        const arr = f.arr || [];
        const n = Math.max(arr.length, 1);
        if (frames && frames !== this._fr) { this._fr = frames; this._maxN = Math.max(...frames.map((x) => (x.arr || []).length), 1); }
        const fitN = frames ? this._maxN : n;
        let gap = opts.gap || 8;
        let cw = opts.cellW || (n > 10 ? 40 : 50);
        const avail = box.clientWidth - 30;
        if (avail > 100 && fitN * cw + (fitN - 1) * gap > avail) { gap = Math.min(gap, 4); cw = Math.max(28, Math.floor((avail - (fitN - 1) * gap) / fitN)); }
        const H = opts.bars ? 170 : cw;
        const needW = fitN * cw + (fitN - 1) * gap;
        wrap.style.width = needW + 'px';
        wrap.style.height = H + 'px';
        wrap.classList.toggle('has-labels', !!f.labels);
        const maxV = opts.maxV || Math.max(1, ...arr.map((v) => Math.abs(+v) || 0));
        const ids = f.ids || arr.map((_, i) => 'c' + i);
        const live = new Set();
        arr.forEach((v, i) => {
          const id = ids[i];
          live.add(id);
          let c = cells.get(id);
          if (!c) {
            c = h('div', { class: 'cell' }, h('span', { class: 'val' }), h('span', { class: 'idx' }), h('span', { class: 'lab' }));
            c.style.opacity = '0';
            wrap.appendChild(c);
            cells.set(id, c);
            requestAnimationFrame(() => (c.style.opacity = ''));
          }
          const m = (f.marks && f.marks[i]) || '';
          c.className = 'cell' + (m ? ' ' + m.split(' ').map((x) => 'm-' + x).join(' ') : '');
          c.style.width = cw + 'px';
          const hh = opts.bars ? Math.round(26 + (Math.abs(+v || 0) / maxV) * (H - 26)) : cw;
          c.style.height = hh + 'px';
          c.style.transform = `translate(${i * (cw + gap)}px, ${H - hh}px)`;
          c.style.fontSize = (cw < 34 ? 12 : cw < 44 ? 14 : 17) + 'px';
          c.querySelector('.val').textContent = v === null || v === undefined ? '' : v;
          c.querySelector('.idx').textContent = opts.noIdx ? '' : i;
          const lab = c.querySelector('.lab');
          const L = f.labels && f.labels[i];
          lab.textContent = L ? (Array.isArray(L) ? L[0] : L) : '';
          lab.className = 'lab ' + (L && Array.isArray(L) ? L[1] || '' : '');
        });
        for (const [id, c] of cells) if (!live.has(id)) { c.remove(); cells.delete(id); }

        // pointers
        const all = [];
        const addP = (obj, up) => { for (const k in obj || {}) if (obj[k] !== null && obj[k] !== undefined) all.push({ name: k, i: obj[k], up }); };
        addP(f.ptrs, false); addP(f.ptrsUp, true);
        const stackCount = {};
        let maxRows = 0;
        const liveP = new Set();
        all.forEach((p) => {
          const key = (p.up ? 'u:' : 'd:') + p.name;
          liveP.add(key);
          let el = ptrEls.get(key);
          if (!el) {
            const order = PTR_ORDER.indexOf(p.name);
            const col = order < 0 ? ptrEls.size % 5 : order < 6 ? 0 : order < 12 ? 1 : order < 17 ? 2 : 3;
            el = h('div', { class: 'ptr p' + (p.color != null ? p.color : col) + (p.up ? ' up' : '') }, h('span', null, p.name));
            el.style.opacity = '0';
            wrap.appendChild(el);
            ptrEls.set(key, el);
            requestAnimationFrame(() => (el.style.opacity = ''));
          }
          const sk = (p.up ? 'u' : 'd') + p.i;
          const row = stackCount[sk] || 0;
          stackCount[sk] = row + 1;
          if (!p.up) maxRows = Math.max(maxRows, row + 1);
          const x = p.i * (cw + gap) + cw / 2;
          el.style.left = '0px';
          el.style.transform = `translate(calc(${x}px - 50%), ${(p.up ? -1 : 1) * (row * 30 + (p.up ? 0 : opts.bars || f.labels ? 18 : 0))}px)`;
        });
        for (const [k, el] of ptrEls) if (!liveP.has(k)) { el.remove(); ptrEls.delete(k); }
        wrap.style.marginBottom = 20 + maxRows * 30 + (opts.bars || f.labels ? 18 : 0) + 'px';
        const upRows = Math.max(0, ...Object.keys(stackCount).filter((k) => k[0] === 'u').map((k) => stackCount[k]));
        wrap.style.marginTop = (f.range ? 50 : f.labels ? 34 : 30) + upRows * 30 + 'px';

        // range bracket
        if (f.range && f.range[0] <= f.range[1]) {
          if (!bracket) { bracket = h('div', { class: 'bracket' }); wrap.appendChild(bracket); }
          const a = f.range[0], b = f.range[1];
          bracket.style.opacity = '1';
          bracket.style.left = '0px';
          bracket.style.width = (b - a + 1) * (cw + gap) - gap + 'px';
          bracket.style.transform = `translateX(${a * (cw + gap)}px)`;
          bracket.style.top = '-36px';
        } else if (bracket) bracket.style.opacity = '0';
        fitScale(wrap, fitN * cw + (fitN - 1) * gap + 40, box);
      },
    };
  };

  /* ---------- linked list view ----------
     frame: nodes [{id, v}], marks {index: cls}, ptrs {name: index} (drawn below),
            ptrsUp {name: index}, float {id, v, at, next:bool, prev:bool, cls}  (new node hovering above slot `at`)
            skip index (node lifted out, link jumps over it), cut [i] (no arrow from i to i+1), linkMarks {i: cls}
            noNull, headLabel
  */
  V.listView = function (box, opts = {}) {
    const wrap = h('div', { class: 'll' });
    const svg = s('svg', { class: 'links', width: '10', height: '10' });
    const defs = s('defs', null, s('marker', { id: 'arrowhead', viewBox: '0 0 10 10', refX: '9', refY: '5', markerWidth: '7', markerHeight: '7', orient: 'auto-start-reverse' }, s('path', { d: 'M0,0 L10,5 L0,10 z', style: { fill: 'var(--muted)', stroke: 'none' } })));
    svg.appendChild(defs);
    wrap.appendChild(svg);
    const nul = h('div', { class: 'nul' }, 'NULL');
    wrap.appendChild(nul);
    const pad = opts.leftNull ? 80 : 0;
    const nulL = h('div', { class: 'nul', style: { display: opts.leftNull ? '' : 'none' } }, 'NULL');
    wrap.appendChild(nulL);
    box.appendChild(wrap);
    const nodeEls = new Map(), ptrEls = new Map();
    const NW = 70, NH = 48, GAP = opts.gap || 40;
    return {
      update(f, _i, frames) {
        const nodes = f.nodes || [];
        const n = nodes.length;
        const slotsOf = (x) => Math.max((x.nodes || []).length + (x.float && (x.float.shift || x.float.at >= (x.nodes || []).length) ? 1 : 0), 1);
        if (frames && frames !== this._fr) { this._fr = frames; this._maxS = Math.max(...frames.map(slotsOf)); }
        const fitS = frames ? this._maxS : slotsOf(f);
        const slots = Math.max(n + (f.float && (f.float.shift || f.float.at >= n) ? 1 : 0), 1);
        const needW = pad + Math.max(slots, fitS) * NW + (Math.max(slots, fitS) - 1) * GAP + 70;
        const top = f.float || f.skip != null ? 70 : 0;
        wrap.style.width = needW + 'px';
        wrap.style.height = top + NH + 'px';
        const pos = (i) => ({ x: pad + i * (NW + GAP), y: top });
        nulL.style.transform = `translate(0px, ${top + NH / 2 - 10}px)`;
        const live = new Set();
        const place = (nd, p, cls) => {
          live.add(nd.id);
          let el = nodeEls.get(nd.id);
          if (!el) {
            el = h('div', { class: 'node' }, h('span', { class: 'v' }), h('span', { class: 'nx' }, '•'));
            el.style.opacity = '0';
            el.style.transform = `translate(${p.x}px, ${p.y - 40}px)`;
            wrap.appendChild(el);
            nodeEls.set(nd.id, el);
            requestAnimationFrame(() => requestAnimationFrame(() => { el.style.opacity = ''; el.style.transform = `translate(${p.x}px, ${p.y}px)`; }));
          } else el.style.transform = `translate(${p.x}px, ${p.y}px)`;
          el.className = 'node' + (cls ? ' ' + cls.split(' ').map((x) => 'm-' + x).join(' ') : '');
          el.querySelector('.v').textContent = nd.v;
        };
        const P = [];
        nodes.forEach((nd, i) => {
          let slot = i;
          if (f.float && i >= f.float.at && f.float.shift) slot = i + 1;
          const p = pos(slot);
          if (f.skip === i) p.y = 0;
          P[i] = p;
          place(nd, p, (f.marks && f.marks[i]) || (f.skip === i ? 'no' : ''));
        });
        let FP = null;
        if (f.float) {
          const at = f.float.at;
          const x = f.float.shift ? at * (NW + GAP) : (at - 0.5) * (NW + GAP);
          FP = { x: pad + Math.max(0, x), y: 0 };
          place(f.float, FP, f.float.cls || 'active');
        }
        for (const [id, el] of nodeEls) if (!live.has(id)) { el.style.opacity = '0'; el.style.transform += ' translateY(40px)'; nodeEls.delete(id); setTimeout(() => el.remove(), 450); }

        // links
        svg.querySelectorAll('path.lk').forEach((p) => p.remove());
        const link = (a, b, cls, curve) => {
          const x1 = a.x + NW - 11, y1 = a.y + NH / 2;
          const x2 = b.x, y2 = b.y + NH / 2;
          let d;
          if (curve) { const my = Math.max(y1, y2) + 46; d = `M${x1},${y1 + 10} C${x1 + 30},${my} ${x2 - 30},${my} ${x2 + 6},${y2 + 14}`; }
          else d = `M${x1},${y1} L${x2 - 2},${y2}`;
          svg.appendChild(s('path', { d, class: 'lk ' + (cls ? 'm-' + cls : ''), 'marker-end': 'url(#arrowhead)' }));
        };
        const cut = new Set(f.cut || []);
        if (f.next) {
          // explicit next pointers: f.next[i] = j (index) or -1 (NULL) or null (no arrow drawn)
          for (let i = 0; i < n; i++) {
            const j = f.next[i];
            const cls = f.linkMarks && f.linkMarks[i];
            if (j == null) { cut.add(i); continue; }
            if (j === -1) {
              cut.add(i);
              if (i === 0 && opts.leftNull) svg.appendChild(s('path', { d: `M${P[0].x + 2},${P[0].y + NH / 2 + 6} L${48},${P[0].y + NH / 2 + 6}`, class: 'lk ' + (cls ? 'm-' + cls : ''), 'marker-end': 'url(#arrowhead)' }));
              else if (i === n - 1) cut.delete(i);
              continue;
            }
            if (i === n - 1) cut.add(i);
            if (j === i + 1) link(P[i], P[j], cls);
            else if (j < i) svg.appendChild(s('path', { d: `M${P[i].x + 2},${P[i].y + NH / 2 + 6} L${P[j].x + NW + 2},${P[j].y + NH / 2 + 6}`, class: 'lk ' + (cls ? 'm-' + cls : ''), 'marker-end': 'url(#arrowhead)' }));
            else link(P[i], P[j], cls, true);
          }
        }
        for (let i = 0; i < n - 1 && !f.next; i++) {
          if (cut.has(i)) continue;
          if (f.skip === i) continue;
          if (f.skip === i + 1) { if (i + 2 < n) link(P[i], P[i + 2], 'swap', true); continue; }
          if (f.float && f.float.prev && i === f.float.at - 1) continue;
          link(P[i], P[i + 1], f.linkMarks && f.linkMarks[i]);
        }
        if (f.skip != null && f.skip === n - 1 && n > 1) { /* removing tail: previous points to NULL */ }
        if (f.float) {
          if (f.float.next && f.float.at < n) link(FP, P[f.float.at], 'swap');
          if (f.float.prev && f.float.at > 0) link(P[f.float.at - 1], FP, 'swap');
        }
        // NULL marker after last node in the row
        let lastIdx = n - 1;
        if (f.skip === n - 1) lastIdx = n - 2;
        if (!f.noNull) {
          const lp = lastIdx >= 0 ? P[lastIdx] : { x: pad - NW - GAP + 10, y: top };
          const nx = lp.x + NW + GAP;
          nul.style.display = '';
          nul.style.transform = `translate(${nx - 6}px, ${top + NH / 2 - 10}px)`;
          if (lastIdx >= 0 && !cut.has(lastIdx)) {
            svg.appendChild(s('path', { d: `M${lp.x + NW - 11},${top + NH / 2} L${nx - 10},${top + NH / 2}`, class: 'lk', 'marker-end': 'url(#arrowhead)' }));
          }
        } else nul.style.display = 'none';

        // pointer labels
        const liveP = new Set();
        const cnt = {};
        let rows = 0;
        const addPtr = (name, i, up) => {
          if (i == null) return;
          const key = (up ? 'u' : 'd') + name;
          liveP.add(key);
          let el = ptrEls.get(key);
          if (!el) {
            const order = PTR_ORDER.indexOf(name);
            const col = name === 'head' ? 4 : name === 'tail' ? 3 : order < 0 ? 1 : order < 6 ? 0 : order < 12 ? 1 : 2;
            el = h('div', { class: 'ptr p' + col + (up ? ' up' : '') }, h('span', null, name));
            wrap.appendChild(el);
            ptrEls.set(key, el);
          }
          const p = i === 'float' ? FP : i === -1 ? (opts.leftNull ? { x: -9, y: top } : null) : i >= n ? { x: pad + (lastIdx + 1) * (NW + GAP) - 6, y: top } : P[i];
          if (!p) { el.style.opacity = '0'; return; }
          el.style.opacity = '';
          const k = (up ? 'u' : 'd') + i;
          const r = cnt[k] || 0; cnt[k] = r + 1; if (!up) rows = Math.max(rows, r + 1);
          el.style.left = '0px';
          el.style.top = up ? 'auto' : p.y + NH + 'px';
          el.style.bottom = up ? wrap.offsetHeight - p.y + 'px' : 'auto';
          el.style.transform = `translate(calc(${p.x + (NW - 11) / 2}px - 50%), ${(up ? -1 : 1) * r * 28}px)`;
        };
        for (const k in f.ptrs || {}) addPtr(k, f.ptrs[k], false);
        for (const k in f.ptrsUp || {}) addPtr(k, f.ptrsUp[k], true);
        for (const [k, el] of ptrEls) if (!liveP.has(k)) { el.remove(); ptrEls.delete(k); }
        wrap.style.marginBottom = 30 + rows * 28 + 'px';
        wrap.style.marginTop = (Object.keys(f.ptrsUp || {}).length ? 36 : 14) + 'px';
        svg.setAttribute('width', needW); svg.setAttribute('height', top + NH + 60);
        fitScale(wrap, pad + fitS * NW + (fitS - 1) * GAP + 70, box);
      },
    };
  };

  /* ---------- stack / queue view ----------
     opts: mode 'stack' | 'queue', itemW, itemH, cap
     frame: items [{id, v}] bottom->top (stack) or front->back (queue), marks {index: cls}, tags {name: index}
  */
  V.stackView = function (box, opts = {}) {
    const mode = opts.mode || 'stack';
    const W = opts.itemW || (mode === 'stack' ? 120 : 56), H = opts.itemH || (mode === 'stack' ? 40 : 56), G = 6;
    const cap = opts.cap || 7;
    const wrap = h('div', { class: 'sq' });
    box.appendChild(wrap);
    const els = new Map(), tagEls = new Map();
    let frameEl = null;
    if (mode === 'stack') {
      wrap.style.width = W + 140 + 'px';
      wrap.style.height = cap * (H + G) + 20 + 'px';
      frameEl = h('div', { class: 'frame', style: { left: '70px', width: W + 16 + 'px', bottom: '0', height: cap * (H + G) + 14 + 'px', borderTop: '0', borderRadius: '0 0 14px 14px' } });
    } else {
      wrap.style.width = cap * (W + G) + 140 + 'px';
      wrap.style.height = H + 80 + 'px';
      frameEl = h('div', { class: 'frame', style: { left: '70px', top: '24px', height: H + 16 + 'px', width: cap * (W + G) + 10 + 'px', borderLeft: '0', borderRight: '0' } });
    }
    wrap.appendChild(frameEl);
    if (mode === 'queue') {
      wrap.appendChild(h('div', { class: 'tagl', style: { left: '0', top: 24 + H / 2 + 'px', color: 'var(--muted)' } }, '← out'));
      wrap.appendChild(h('div', { class: 'tagl', style: { right: '0', top: 24 + H / 2 + 'px', color: 'var(--muted)' } }, 'in ←'));
    }
    const posOf = (i) => mode === 'stack'
      ? { x: 78, y: cap * (H + G) + 20 - 6 - (i + 1) * (H + G) }
      : { x: 78 + i * (W + G), y: 32 };
    const enterPos = (i) => mode === 'stack' ? { x: 78, y: -H - 10 } : { x: 78 + (cap + 1) * (W + G), y: 32 };
    const leavePos = (i, p) => mode === 'stack' ? { x: 78, y: -H - 10 } : { x: -W, y: 32 };
    return {
      update(f) {
        const items = f.items || [];
        const live = new Set();
        items.forEach((it, i) => {
          live.add(it.id);
          const p = posOf(i);
          let el = els.get(it.id);
          if (!el) {
            el = h('div', { class: 'item' });
            const e = enterPos(i);
            el.style.transform = `translate(${e.x}px, ${e.y}px)`;
            el.style.opacity = '0';
            wrap.appendChild(el);
            els.set(it.id, el);
            requestAnimationFrame(() => requestAnimationFrame(() => { el.style.opacity = ''; el.style.transform = `translate(${p.x}px, ${p.y}px)`; }));
          } else el.style.transform = `translate(${p.x}px, ${p.y}px)`;
          el.style.width = W + 'px'; el.style.height = H + 'px';
          el.style.fontSize = (String(it.v).length > 8 ? 13 : 16) + 'px';
          const m = f.marks && f.marks[i];
          el.className = 'item' + (m ? ' m-' + m : '');
          el.textContent = it.v;
        });
        for (const [id, el] of els) if (!live.has(id)) {
          const l = leavePos();
          el.style.transform = `translate(${l.x}px, ${l.y}px)`;
          el.classList.add('leaving');
          els.delete(id);
          setTimeout(() => el.remove(), 460);
        }
        const liveT = new Set();
        const tags = f.tags || {};
        for (const name in tags) {
          const i = tags[name];
          liveT.add(name);
          let el = tagEls.get(name);
          if (!el) { el = h('div', { class: 'tagl' }); wrap.appendChild(el); tagEls.set(name, el); }
          el.style.color = name === 'top' || name === 'front' ? 'var(--c-active)' : 'var(--c-cmp)';
          if (i == null || i < 0 || i >= items.length) { el.style.opacity = '0'; continue; }
          el.style.opacity = '';
          const p = posOf(i);
          if (mode === 'stack') { el.textContent = name + ' →'; el.style.transform = `translate(0px, ${p.y + H / 2 - 9}px)`; }
          else { el.textContent = '▲ ' + name; el.style.transform = `translate(${p.x + W / 2 - 22}px, ${p.y + H + 22}px)`; }
        }
        for (const [k, el] of tagEls) if (!liveT.has(k)) { el.remove(); tagEls.delete(k); }
        fitScale(wrap, parseFloat(wrap.style.width), box);
      },
    };
  };

  /* ---------- tree view (SVG) ----------
     frame: tree {id, v, l, r} (nested; l/r may be null), marks {id: cls}, emarks {childId: cls},
            labels {id: text} (small label above a node), badges {id: text} (below)
     opts: minDepth, width
  */
  V.treeView = function (box, opts = {}) {
    const W = opts.width || 640;
    const svg = s('svg', { class: 'sv', viewBox: `0 0 ${W} 300` });
    svg.style.maxWidth = (opts.maxWidth || 680) + 'px';
    const gE = s('g'), gN = s('g');
    svg.append(gE, gN);
    box.appendChild(svg);
    const nodeEls = new Map();
    return {
      update(f) {
        const list = [];
        let order = 0, maxD = 0;
        (function walk(nd, d, parent) {
          if (!nd) return;
          walk(nd.l, d + 1, nd);
          list.push({ nd, d, parent, o: order++ });
          maxD = Math.max(maxD, d);
          walk(nd.r, d + 1, nd);
        })(f.tree, 0, null);
        const depth = Math.max(maxD, opts.minDepth || 2);
        const LH = 72, R = opts.r || 21;
        const Hh = 40 + depth * LH + 40;
        svg.setAttribute('viewBox', `0 0 ${W} ${Hh}`);
        const cnt = Math.max(list.length, 1);
        const xs = new Map();
        list.forEach((it) => xs.set(it.nd.id, { x: ((it.o + 0.5) / cnt) * W, y: 36 + it.d * LH }));
        gE.innerHTML = '';
        list.forEach((it) => {
          if (!it.parent) return;
          const a = xs.get(it.parent.id), b = xs.get(it.nd.id);
          const m = f.emarks && f.emarks[it.nd.id];
          gE.appendChild(s('line', { x1: a.x, y1: a.y, x2: b.x, y2: b.y, class: 'edge' + (m ? ' m-' + m : '') }));
        });
        const live = new Set();
        list.forEach((it) => {
          const id = it.nd.id;
          live.add(id);
          const p = xs.get(id);
          let g = nodeEls.get(id);
          if (!g) {
            g = s('g', { class: 'nd' }, s('circle', { r: R }), s('text', { class: 'v' }), s('text', { class: 'nlabel', y: -R - 10 }), s('text', { class: 'bdg', y: R + 14, style: { fontSize: '11px', fill: 'var(--muted)' } }));
            g.style.opacity = '0';
            g.style.transform = `translate(${p.x}px, ${p.y - 30}px)`;
            gN.appendChild(g);
            nodeEls.set(id, g);
            requestAnimationFrame(() => requestAnimationFrame(() => { g.style.opacity = ''; g.style.transform = `translate(${p.x}px, ${p.y}px)`; }));
          } else g.style.transform = `translate(${p.x}px, ${p.y}px)`;
          const m = f.marks && f.marks[id];
          g.setAttribute('class', 'nd' + (m ? ' m-' + m : ''));
          g.querySelector('text.v').textContent = it.nd.v;
          g.querySelector('text.nlabel').textContent = (f.labels && f.labels[id]) || '';
          g.querySelector('text.bdg').textContent = (f.badges && f.badges[id]) || '';
        });
        for (const [id, g] of nodeEls) if (!live.has(id)) { g.style.opacity = '0'; nodeEls.delete(id); setTimeout(() => g.remove(), 400); }
      },
    };
  };
  // turn a heap array [{id,v}] into a nested tree for treeView
  V.heapTree = function (items, i = 0) {
    if (i >= items.length) return null;
    return { id: items[i].id, v: items[i].v, l: V.heapTree(items, 2 * i + 1), r: V.heapTree(items, 2 * i + 2) };
  };
  // build a BST (nested) from values; ids = 'n'+value
  V.bstInsert = function (root, v) {
    if (!root) return { id: 'n' + v, v, l: null, r: null };
    if (v < root.v) root.l = V.bstInsert(root.l, v);
    else if (v > root.v) root.r = V.bstInsert(root.r, v);
    return root;
  };

  /* ---------- graph view (SVG) ----------
     graph: {nodes:[{id,x,y,label?}], edges:[{a,b,w?}], directed, weighted, width, height}
     frame: marks {id: cls}, emarks {'a-b': cls}, badges {id: text}, labels {id: text}
  */
  V.graphView = function (box, g) {
    const W = g.width || 600, H = g.height || 340;
    const svg = s('svg', { class: 'sv', viewBox: `0 0 ${W} ${H}` });
    svg.style.maxWidth = (g.maxWidth || 640) + 'px';
    const defs = s('defs', null, s('marker', { id: 'gArrow', viewBox: '0 0 10 10', refX: '10', refY: '5', markerWidth: '6', markerHeight: '6', orient: 'auto' }, s('path', { d: 'M0,0 L10,5 L0,10 z', style: { fill: 'var(--muted)' } })));
    svg.appendChild(defs);
    const R = g.r || 22;
    const pos = {};
    g.nodes.forEach((n) => (pos[n.id] = n));
    const edgeEls = {};
    g.edges.forEach((e) => {
      const a = pos[e.a], b = pos[e.b];
      const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1;
      const x1 = a.x + (dx / L) * R, y1 = a.y + (dy / L) * R, x2 = b.x - (dx / L) * (R + (g.directed ? 4 : 0)), y2 = b.y - (dy / L) * (R + (g.directed ? 4 : 0));
      const line = s('line', { x1, y1, x2, y2, class: 'edge', 'marker-end': g.directed ? 'url(#gArrow)' : null });
      svg.appendChild(line);
      edgeEls[e.a + '-' + e.b] = line;
      if (!g.directed) edgeEls[e.b + '-' + e.a] = line;
      if (g.weighted || e.w != null) {
        const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
        svg.appendChild(s('rect', { x: mx - 11, y: my - 10, width: 22, height: 20, rx: 6, class: 'ewbg' }));
        svg.appendChild(s('text', { x: mx, y: my, class: 'ew', text: e.w }));
      }
    });
    const nodeEls = {};
    g.nodes.forEach((n) => {
      const grp = s('g', { class: 'nd', transform: `translate(${n.x},${n.y})` },
        s('circle', { r: R }), s('text', { text: n.label || n.id }),
        s('g', { class: 'badge', style: { display: 'none' } }, s('rect', { x: -20, y: -R - 26, width: 40, height: 18, rx: 6 }), s('text', { y: -R - 17 })),
        s('text', { class: 'nlabel', y: R + 14 }));
      svg.appendChild(grp);
      nodeEls[n.id] = grp;
    });
    box.appendChild(svg);
    return {
      update(f) {
        for (const id in nodeEls) {
          const m = f.marks && f.marks[id];
          nodeEls[id].setAttribute('class', 'nd' + (m ? ' m-' + m : ''));
          const b = f.badges && f.badges[id];
          const bg = nodeEls[id].querySelector('.badge');
          bg.style.display = b == null ? 'none' : '';
          bg.querySelector('text').textContent = b == null ? '' : b;
          nodeEls[id].querySelector('.nlabel').textContent = (f.labels && f.labels[id]) || '';
        }
        const seen = new Set();
        for (const k in edgeEls) {
          const el = edgeEls[k];
          if (seen.has(el)) continue;
          seen.add(el);
          const [a, b] = k.split('-');
          const m = (f.emarks && (f.emarks[k] || (!g.directed && f.emarks[b + '-' + a]))) || '';
          el.setAttribute('class', 'edge' + (m ? ' m-' + m : ''));
        }
      },
    };
  };

  /* ---------- grid / table view ----------
     frame: grid [[...]] (null = empty), marks {'r,c': cls}, rowLabels, colLabels, title
  */
  V.gridView = function (box, opts = {}) {
    const wrapper = h('div', { style: { overflowX: 'auto', maxWidth: '100%' } });
    box.appendChild(wrapper);
    return {
      update(f) {
        const g = f.grid || [];
        const rl = f.rowLabels || opts.rowLabels, cl = f.colLabels || opts.colLabels;
        const t = h('table', { class: 'gridv' });
        if (cl) t.appendChild(h('tr', null, rl ? h('th') : null, cl.map((c) => h('th', null, String(c)))));
        g.forEach((row, r) => {
          t.appendChild(h('tr', null, rl ? h('th', null, String(rl[r])) : null, row.map((v, c) => {
            const m = (f.marks && f.marks[r + ',' + c]) || (v === null || v === undefined || v === '' ? 'empty' : '');
            return h('td', { class: m ? m.split(' ').map((x) => 'm-' + x).join(' ') : '' }, v === null || v === undefined ? '·' : String(v));
          })));
        });
        wrapper.innerHTML = '';
        if (f.title) wrapper.appendChild(h('div', { class: 'center small muted' }, f.title));
        wrapper.appendChild(t);
      },
    };
  };

  /* ---------- hash table buckets ----------
     frame: buckets [[text...]...], marks {'b': cls (bucket), 'b,i': cls (entry)}
  */
  V.bucketView = function (box) {
    const wrap = h('div', { class: 'buckets' });
    box.appendChild(wrap);
    let prev = [];
    return {
      update(f) {
        wrap.innerHTML = '';
        (f.buckets || []).forEach((b, bi) => {
          const bm = f.marks && f.marks[String(bi)];
          const row = h('div', { class: 'bucket' + (bm ? ' m-' + bm : '') }, h('div', { class: 'bi' }, '[' + bi + ']'));
          const chain = h('div', { class: 'chain' });
          if (!b.length) chain.appendChild(h('span', { class: 'empty' }, 'empty'));
          b.forEach((e, i) => {
            if (i > 0) chain.appendChild(h('span', { class: 'arrow' }, '→'));
            const m = f.marks && f.marks[bi + ',' + i];
            const isNew = !(prev[bi] && prev[bi][i] === e);
            const el = h('span', { class: 'entry' + (m ? ' m-' + m : '') }, String(e));
            if (!isNew) el.style.animation = 'none';
            chain.appendChild(el);
          });
          row.appendChild(chain);
          wrap.appendChild(row);
        });
        prev = (f.buckets || []).map((b) => b.slice());
      },
    };
  };

  /* ---------- quiz ----------
     questions: [{q, options:[...], answer: index, why: 'explanation'}]
  */
  V.quiz = function (host, questions, onDone) {
    const box = h('div', { class: 'quiz' });
    let answered = 0, right = 0;
    const score = h('div', { class: 'quiz-score' }, `Answer all ${questions.length} to finish the chapter.`);
    questions.forEach((qq, qi) => {
      const why = h('div', { class: 'why' });
      const opts = qq.options.map((o, oi) => h('button', { class: 'opt', html: `<span class="l">${'ABCD'[oi]}</span><span>${o}</span>` }));
      opts.forEach((b, oi) => b.addEventListener('click', () => {
        const ok = oi === qq.answer;
        opts.forEach((x) => (x.disabled = true));
        b.classList.add(ok ? 'right' : 'wrong');
        opts[qq.answer].classList.add('right');
        why.innerHTML = (ok ? '<b class="ok">Correct!</b> ' : '<b class="bad">Not quite.</b> ') + qq.why;
        why.classList.add('show');
        answered++; if (ok) right++;
        if (answered === questions.length) {
          score.innerHTML = `You got <b>${right} / ${questions.length}</b>. ${right === questions.length ? 'Perfect — you have got this! 🎉' : 'Read the explanations, then try the steps again if you like.'}`;
          if (onDone) onDone(right, questions.length);
        }
      }));
      box.appendChild(h('div', { class: 'q' }, h('h4', { html: `<small>Q${qi + 1}</small>${qq.q}` }), h('div', { class: 'opts' }, opts), why));
    });
    box.appendChild(score);
    host.appendChild(box);
  };
})();
