/* Chapter 7 — Sorting: bubble, selection, insertion, merge and quick sort */
(function () {
  const h = V.h;

  /* ---------- shared helpers ---------- */
  const pl = (n, w) => `<b>${n}</b> ${w}${n === 1 ? '' : (w.endsWith('h') ? 'es' : 's')}`;
  const mk = (base, extra) => Object.assign({}, base || {}, extra || {});
  function doneFrom(n, k) { const m = {}; for (let x = k; x < n; x++) m[x] = 'done'; return m; }
  function doneTo(k) { const m = {}; for (let x = 0; x < k; x++) m[x] = 'done'; return m; }
  function allDone(n) { return doneTo(n); }
  function dimOut(n, lo, hi, extra) {
    const m = {};
    for (let x = 0; x < n; x++) if (x < lo || x > hi) m[x] = 'dim';
    return Object.assign(m, extra || {});
  }
  const parseList = (v) => V.parseNums(v.arr, { min: 2, max: 10, lo: 1, hi: 99 });
  const listHint = 'Type 2 to 10 whole numbers from 1 to 99, separated by commas.';
  const randList = () => ({ arr: V.randInts(6 + Math.floor(Math.random() * 4), 1, 60).join(', ') });
  const barView = (b, d) => V.arrayView(b, { bars: true, maxV: Math.max(...d) });

  /* ---------- small custom views ---------- */
  // several array views stacked (an inner array in `layout` = side by side). frame.rows[k] = arrayView frame + title
  function rowsView(box, layout) {
    const wrap = h('div', { style: { width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'stretch' } });
    box.appendChild(wrap);
    const slots = [];
    layout.forEach((item) => {
      const group = Array.isArray(item) ? item : [item];
      const line = h('div', { style: { display: 'flex', gap: '14px', width: '100%', justifyContent: 'center' } });
      group.forEach((o) => {
        const cap = h('div', { class: 'small muted center', style: { fontWeight: '600', minHeight: '18px' } });
        const holder = h('div', { style: { width: '100%' } });
        line.appendChild(h('div', { style: { flex: '1 1 0', minWidth: '0', display: 'flex', flexDirection: 'column' } }, cap, holder));
        slots.push({ cap, view: V.arrayView(holder, o) });
      });
      wrap.appendChild(line);
    });
    return {
      update(f) {
        slots.forEach((sl, k) => {
          const rf = (f.rows && f.rows[k]) || { arr: [] };
          sl.cap.textContent = rf.title || '';
          sl.view.update(rf);
        });
      },
    };
  }

  // bars + a "hand" card above them (insertion sort)
  function handView(b, d) {
    const col = h('div', { style: { width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center' } });
    const hand = h('div', { style: { padding: '6px 14px', borderRadius: '10px', border: '2px dashed var(--c-active)', background: 'var(--c-active-soft)', fontFamily: 'var(--mono)', fontWeight: '700', transition: 'opacity .3s, transform .3s' } });
    const holder = h('div', { style: { width: '100%' } });
    col.append(hand, holder);
    b.appendChild(col);
    const av = V.arrayView(holder, { bars: true, maxV: Math.max(...d) });
    return {
      update(f) {
        av.update(f);
        const has = f.hand != null;
        hand.textContent = has ? '✋ in your hand: ' + f.hand : '✋ hand is empty';
        hand.style.opacity = has ? '1' : '.4';
        hand.style.transform = has ? 'translateY(0)' : 'translateY(8px)';
      },
    };
  }

  // merge sort "split down, merge up" levels. frame.levels = [{tag, cls, groups: [[vals]]}]
  const CLS_COL = { cmp: 'cmp', active: 'active', done: 'done', purple: 'purple' };
  function levelsView(box) {
    const wrap = h('div', { style: { width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' } });
    box.appendChild(wrap);
    let prevCount = 0;
    return {
      update(f) {
        const lv = f.levels || [];
        wrap.innerHTML = '';
        lv.forEach((row, r) => {
          const c = CLS_COL[row.cls] || 'cmp';
          const line = h('div', { style: { display: 'flex', alignItems: 'center', gap: '12px', justifyContent: 'center' } },
            h('span', { class: 'small muted', style: { width: '54px', textAlign: 'right', fontWeight: '600' } }, row.tag || ''));
          row.groups.forEach((g) => {
            const gEl = h('div', { style: { display: 'flex', gap: '3px', padding: '4px', borderRadius: '9px', border: `2px solid var(--c-${c})`, background: `var(--c-${c}-soft)` } });
            g.forEach((v) => gEl.appendChild(h('div', { style: { width: '30px', height: '30px', display: 'grid', placeItems: 'center', borderRadius: '6px', border: '1.5px solid var(--line)', background: 'var(--surface)', fontFamily: 'var(--mono)', fontWeight: '700', fontSize: '14px' } }, String(v))));
            line.appendChild(gEl);
          });
          if (r >= prevCount && line.animate) line.animate([{ opacity: 0, transform: 'translateY(-10px)' }, { opacity: 1, transform: 'none' }], { duration: 450, easing: 'ease-out' });
          wrap.appendChild(line);
        });
        prevCount = lv.length;
      },
    };
  }

  /* ---------- 1. bubble sort ---------- */
  const BUBBLE_CODE = `
void bubbleSort(vector<int>& a) {
    int n = a.size();
    for (int pass = 0; pass < n - 1; pass++) {
        bool swapped = false;
        for (int j = 0; j < n - 1 - pass; j++) {
            if (a[j] > a[j + 1]) {      // wrong order?
                swap(a[j], a[j + 1]);   // big one moves right
                swapped = true;
            }
        }
        if (!swapped) break;    // no swaps: already sorted!
    }
}`;
  function bubbleFrames(input, opt) {
    opt = opt || {};
    const a = input.slice(), n = a.length, ids = a.map((_, i) => 'b' + i), F = [];
    let cmp = 0, sw = 0;
    const S = (o) => F.push(Object.assign({ arr: a.slice(), ids: ids.slice() }, o, { vars: Object.assign({ comparisons: cmp, swaps: sw }, o.v) }));
    S({ line: 2, msg: `${n} numbers. We walk left to right and compare <b>neighbours</b>.`, v: { pass: '—' } });
    const maxPass = opt.passes || n - 1;
    let early = false, p = 0;
    for (; p < n - 1 && p < maxPass; p++) {
      let swapped = false;
      const base = doneFrom(n, n - p);
      S({ line: [3, 4], marks: base, msg: p === 0 ? 'Pass 1. The biggest number will bubble to the right end.' : `Pass ${p + 1}. The green bars are already in place, so we stop before them.`, v: { pass: p + 1, swapped: 'false' } });
      for (let j = 0; j < n - 1 - p; j++) {
        cmp++;
        S({ line: [5, 6], ptrs: { j }, marks: mk(base, { [j]: 'cmp', [j + 1]: 'cmp' }), msg: `Compare <b>${a[j]}</b> and <b>${a[j + 1]}</b>. Is the left one bigger?`, v: { pass: p + 1, swapped: String(swapped), j } });
        if (a[j] > a[j + 1]) {
          [a[j], a[j + 1]] = [a[j + 1], a[j]];
          [ids[j], ids[j + 1]] = [ids[j + 1], ids[j]];
          sw++; swapped = true;
          S({ line: [7, 8], ptrs: { j }, marks: mk(base, { [j]: 'swap', [j + 1]: 'swap' }), msg: `Yes. <b>Swap</b>: ${a[j + 1]} moves right.`, v: { pass: p + 1, swapped: 'true', j } });
        } else {
          S({ line: 6, ptrs: { j }, marks: mk(base, { [j]: 'yes', [j + 1]: 'yes' }), msg: `No. ${a[j]} ≤ ${a[j + 1]}, already in order. Leave them.`, v: { pass: p + 1, swapped: String(swapped), j } });
        }
      }
      S({ line: 11, marks: doneFrom(n, swapped ? n - p - 1 : 0), msg: swapped ? `End of pass ${p + 1}. <b>${a[n - 1 - p]}</b> reached its final spot.` : `Pass ${p + 1} made <b>no swaps</b>. So everything is in order: <b>stop early!</b>`, v: { pass: p + 1, swapped: String(swapped) } });
      if (!swapped) { early = true; p++; break; }
    }
    if (p < n - 1 && !early) return F; // stopped by opt.passes (used by the intro scene)
    S({ line: 13, marks: allDone(n), msg: `Sorted! ${pl(cmp, 'comparison')}, ${pl(sw, 'swap')}.` + (early && p < n - 1 ? ` The early exit skipped ${n - 1 - p} pass${n - 1 - p > 1 ? 'es' : ''}.` : ''), v: { passes: p } });
    return F;
  }

  /* ---------- 2. selection sort ---------- */
  const SEL_CODE = `
void selectionSort(vector<int>& a) {
    int n = a.size();
    for (int i = 0; i < n - 1; i++) {
        int minIdx = i;              // smallest so far
        for (int j = i + 1; j < n; j++) {
            if (a[j] < a[minIdx]) {
                minIdx = j;          // found a smaller one
            }
        }
        swap(a[i], a[minIdx]);       // put it at the front
    }
}`;
  function selectionFrames(input) {
    const a = input.slice(), n = a.length, ids = a.map((_, i) => 's' + i), F = [];
    let cmp = 0, sw = 0;
    const S = (o) => F.push(Object.assign({ arr: a.slice(), ids: ids.slice() }, o, { vars: Object.assign({ comparisons: cmp, swaps: sw }, o.v) }));
    S({ line: 2, msg: 'Each round: find the <b>smallest</b> number left and put it at the front.' });
    for (let i = 0; i < n - 1; i++) {
      let mi = i;
      S({ line: [3, 4], ptrs: { i }, ptrsUp: { min: mi }, marks: mk(doneTo(i), { [i]: 'active' }), msg: `Round ${i + 1}: fill spot <b>${i}</b>. For now the smallest is <b>${a[i]}</b>.`, v: { i, minIdx: mi } });
      for (let j = i + 1; j < n; j++) {
        cmp++;
        const smaller = a[j] < a[mi];
        S({ line: [5, 6], ptrs: { i, j }, ptrsUp: { min: mi }, marks: mk(doneTo(i), { [mi]: 'active', [j]: 'cmp' }), msg: `Is <b>${a[j]}</b> smaller than ${a[mi]}? ${smaller ? '<b>Yes!</b>' : 'No, keep looking.'}`, v: { i, j, minIdx: mi } });
        if (smaller) {
          mi = j;
          S({ line: 7, ptrs: { i, j }, ptrsUp: { min: mi }, marks: mk(doneTo(i), { [mi]: 'active' }), msg: `New smallest: <b>${a[mi]}</b> at index ${mi}.`, v: { i, j, minIdx: mi } });
        }
      }
      if (mi !== i) {
        [a[i], a[mi]] = [a[mi], a[i]];
        [ids[i], ids[mi]] = [ids[mi], ids[i]];
        sw++;
        S({ line: 10, ptrs: { i }, marks: mk(doneTo(i), { [i]: 'swap', [mi]: 'swap' }), msg: `Swap <b>${a[i]}</b> into spot ${i}. It is now in its final place.`, v: { i, minIdx: mi } });
      } else {
        S({ line: 10, ptrs: { i }, marks: mk(doneTo(i), { [i]: 'done' }), msg: `${a[i]} is already in spot ${i}. No swap needed.`, v: { i, minIdx: mi } });
      }
    }
    S({ line: 12, marks: allDone(n), msg: `Sorted! ${pl(cmp, 'comparison')} but only ${pl(sw, 'swap')}.` });
    return F;
  }

  /* ---------- 3. insertion sort ---------- */
  const INS_CODE = `
void insertionSort(vector<int>& a) {
    int n = a.size();
    for (int i = 1; i < n; i++) {
        int key = a[i];              // lift the card out
        int j = i - 1;
        while (j >= 0 && a[j] > key) {
            a[j + 1] = a[j];         // shift bigger card right
            j--;
        }
        a[j + 1] = key;              // drop the card in the gap
    }
}`;
  function insertionFrames(input) {
    const a = input.slice(), n = a.length, ids = a.map((_, i) => 'n' + i), F = [];
    let cmp = 0, sh = 0;
    const S = (o) => F.push(Object.assign({ arr: a.slice(), ids: ids.slice() }, o, { vars: Object.assign({ comparisons: cmp, shifts: sh }, o.v) }));
    const sortedPart = (to, extra) => { const m = {}; for (let x = 0; x <= to; x++) m[x] = 'purple'; return Object.assign(m, extra || {}); };
    S({ line: 2, marks: { 0: 'purple' }, msg: 'One card alone is already a sorted hand (purple). Now take the others one by one.' });
    for (let i = 1; i < n; i++) {
      const key = a[i];
      S({ line: 3, ptrs: { i }, marks: sortedPart(i - 1, { [i]: 'active' }), msg: `Next card: <b>${key}</b>. Where does it fit in the purple part?`, v: { i } });
      a[i] = null;
      let j = i - 1, hole = i;
      S({ line: [4, 5], ptrs: { j }, marks: sortedPart(i - 1, { [i]: 'empty' }), hand: key, msg: `<b>Lift ${key} out.</b> Its spot is now an empty gap.`, v: { i, key, j } });
      while (j >= 0) {
        cmp++;
        S({ line: 6, ptrs: { j }, marks: sortedPart(i, { [hole]: 'empty', [j]: 'cmp' }), hand: key, msg: `Is <b>${a[j]}</b> bigger than ${key}?`, v: { i, key, j } });
        if (a[j] > key) {
          a[j + 1] = a[j]; a[j] = null;
          [ids[j], ids[j + 1]] = [ids[j + 1], ids[j]];
          sh++; hole = j;
          S({ line: [7, 8], ptrs: { j: j - 1 >= 0 ? j - 1 : null }, marks: sortedPart(i, { [hole]: 'empty', [j + 1]: 'swap' }), hand: key, msg: `Yes. <b>Shift ${a[j + 1]} right.</b> The gap moves left.`, v: { i, key, j: j - 1 } });
          j--;
        } else {
          S({ line: 6, ptrs: { j }, marks: sortedPart(i, { [hole]: 'empty', [j]: 'yes' }), hand: key, msg: `No, ${a[j]} ≤ ${key}. Stop: ${key} goes right after it.`, v: { i, key, j } });
          break;
        }
      }
      if (j < 0) S({ line: 6, marks: sortedPart(i, { [hole]: 'empty' }), hand: key, msg: `j = -1: no cards left. ${key} is the smallest so far.`, v: { i, key, j } });
      a[hole] = key;
      S({ line: 10, marks: sortedPart(i, { [hole]: 'active' }), msg: `<b>Drop ${key}</b> into the gap at index ${hole}.`, v: { i, key, j } });
    }
    S({ line: 12, marks: allDone(n), msg: `Sorted! ${pl(cmp, 'comparison')}, ${pl(sh, 'shift')}.` });
    return F;
  }

  /* ---------- 4. merge sort ---------- */
  const MERGE_CODE = `
void merge(vector<int>& a, int lo, int mid, int hi) {
    vector<int> L(a.begin() + lo, a.begin() + mid + 1);
    vector<int> R(a.begin() + mid + 1, a.begin() + hi + 1);
    int i = 0, j = 0, k = lo;
    while (i < L.size() && j < R.size()) {
        if (L[i] <= R[j]) a[k++] = L[i++];  // smaller top
        else              a[k++] = R[j++];
    }
    while (i < L.size()) a[k++] = L[i++];   // leftovers
    while (j < R.size()) a[k++] = R[j++];
}

void mergeSort(vector<int>& a, int lo, int hi) {
    if (lo >= hi) return;          // 1 item: already sorted
    int mid = lo + (hi - lo) / 2;
    mergeSort(a, lo, mid);         // sort left half
    mergeSort(a, mid + 1, hi);     // sort right half
    merge(a, lo, mid, hi);         // join the two halves
}`;
  function mergeFrames(input) {
    const a = input.slice(), n = a.length, F = [];
    const ids = a.map((_, i) => 'm' + i);
    let cmp = 0, mv = 0;
    let L = [], R = [], Lid = [], Rid = [], pi = 0, pj = 0, inMerge = false;
    const pileMarks = (len, p, extra) => { const m = {}; for (let x = 0; x < p; x++) m[x] = 'dim'; if (p < len) m[p] = 'cmp'; return Object.assign(m, extra || {}); };
    const S = (o) => F.push({
      line: o.line, msg: o.msg,
      vars: Object.assign({ comparisons: cmp, moves: mv }, o.v),
      rows: [
        { title: 'the array', arr: a.slice(), ids: ids.slice(), marks: o.marks, range: o.range, ptrs: o.ptrs },
        { title: inMerge ? 'left pile L' : '', arr: inMerge ? L.slice() : [], ids: Lid.slice(), marks: pileMarks(L.length, pi, o.lm), ptrs: inMerge && pi < L.length ? { i: pi } : {} },
        { title: inMerge ? 'right pile R' : '', arr: inMerge ? R.slice() : [], ids: Rid.slice(), marks: pileMarks(R.length, pj, o.rm), ptrs: inMerge && pj < R.length ? { j: pj } : {} },
      ],
    });
    S({ line: 13, marks: {}, msg: `${n} numbers. Plan: <b>split</b> in half until each part has one number, then <b>merge</b> back up.` });
    function sort(lo, hi) {
      if (lo >= hi) {
        S({ line: 14, range: [lo, hi], marks: dimOut(n, lo, hi, { [lo]: 'active' }), msg: `Part [${lo}..${hi}] is just <b>${a[lo]}</b>. One item is already sorted.`, v: { lo, hi } });
        return;
      }
      const mid = lo + Math.floor((hi - lo) / 2);
      S({ line: [15, 16], range: [lo, hi], ptrs: { lo, mid, hi }, marks: dimOut(n, lo, hi), msg: `Split [${lo}..${hi}] at mid = ${mid}. First sort the left half [${lo}..${mid}].`, v: { lo, mid, hi } });
      sort(lo, mid);
      S({ line: 17, range: [mid + 1, hi], marks: dimOut(n, lo, hi, (() => { const m = {}; for (let x = lo; x <= mid; x++) m[x] = 'yes'; return m; })()), msg: `Left half sorted. Now sort the right half [${mid + 1}..${hi}].`, v: { lo, mid, hi } });
      sort(mid + 1, hi);
      // merge
      L = a.slice(lo, mid + 1); R = a.slice(mid + 1, hi + 1);
      Lid = L.map((_, x) => 'L' + lo + '_' + x); Rid = R.map((_, x) => 'R' + lo + '_' + x);
      const srcL = ids.slice(lo, mid + 1), srcR = ids.slice(mid + 1, hi + 1);
      for (let x = lo; x <= hi; x++) { a[x] = null; ids[x] = 'e' + x; }
      pi = 0; pj = 0; inMerge = true;
      let k = lo;
      const written = () => { const m = {}; for (let x = 0; x < n; x++) { if (x < lo || x > hi) m[x] = 'dim'; else if (x < k) m[x] = 'yes'; else m[x] = 'empty'; } return m; };
      S({ line: [18, 2, 3, 4], range: [lo, hi], ptrs: { k }, marks: written(), msg: `Both halves are sorted. Copy them into piles <b>L</b> and <b>R</b>, then merge.`, v: { lo, mid, hi, k } });
      while (pi < L.length && pj < R.length) {
        cmp++;
        const takeL = L[pi] <= R[pj];
        S({ line: [5, takeL ? 6 : 7], range: [lo, hi], ptrs: { k }, marks: written(), lm: { [pi]: 'active' }, rm: { [pj]: 'active' }, msg: `Compare tops: <b>${L[pi]}</b> vs <b>${R[pj]}</b>.`, v: { i: pi, j: pj, k } });
        if (takeL) { a[k] = L[pi]; ids[k] = srcL[pi]; pi++; } else { a[k] = R[pj]; ids[k] = srcR[pj]; pj++; }
        mv++; k++;
        S({ line: takeL ? 6 : 7, range: [lo, hi], ptrs: { k: k <= hi ? k : null }, marks: mk(written(), { [k - 1]: 'swap' }), msg: `Take the smaller one, <b>${a[k - 1]}</b>, from ${takeL ? 'L' : 'R'}.${takeL && L.length && R[pj] === a[k - 1] ? ' (A tie goes to L: that keeps it stable.)' : ''}`, v: { i: pi, j: pj, k } });
      }
      while (pi < L.length) {
        a[k] = L[pi]; ids[k] = srcL[pi]; pi++; mv++; k++;
        S({ line: 9, range: [lo, hi], ptrs: { k: k <= hi ? k : null }, marks: mk(written(), { [k - 1]: 'swap' }), msg: `R is empty. Copy leftover <b>${a[k - 1]}</b> from L.`, v: { i: pi, j: pj, k } });
      }
      while (pj < R.length) {
        a[k] = R[pj]; ids[k] = srcR[pj]; pj++; mv++; k++;
        S({ line: 10, range: [lo, hi], ptrs: { k: k <= hi ? k : null }, marks: mk(written(), { [k - 1]: 'swap' }), msg: `L is empty. Copy leftover <b>${a[k - 1]}</b> from R.`, v: { i: pi, j: pj, k } });
      }
      inMerge = false; L = []; R = []; Lid = []; Rid = [];
      S({ line: 11, range: [lo, hi], marks: dimOut(n, lo, hi, (() => { const m = {}; for (let x = lo; x <= hi; x++) m[x] = 'yes'; return m; })()), msg: `Part [${lo}..${hi}] is now sorted.`, v: { lo, hi } });
    }
    sort(0, n - 1);
    S({ line: 19, marks: allDone(n), msg: `Sorted! ${pl(cmp, 'comparison')}, ${pl(mv, 'move')}.` });
    return F;
  }

  /* ---------- 5. quick sort (Lomuto) ---------- */
  const QUICK_CODE = `
int partition(vector<int>& a, int lo, int hi) {
    int pivot = a[hi];          // last item is the pivot
    int i = lo;                 // next spot for a small one
    for (int j = lo; j < hi; j++) {
        if (a[j] < pivot) {     // smaller than pivot?
            swap(a[i], a[j]);   // move it to the small side
            i++;
        }
    }
    swap(a[i], a[hi]);          // pivot goes in between
    return i;                   // pivot's final spot
}

void quickSort(vector<int>& a, int lo, int hi) {
    if (lo >= hi) return;       // 0 or 1 item: done
    int p = partition(a, lo, hi);
    quickSort(a, lo, p - 1);    // sort the small side
    quickSort(a, p + 1, hi);    // sort the big side
}`;
  function quickFrames(input) {
    const a = input.slice(), n = a.length, ids = a.map((_, i) => 'q' + i), F = [];
    let cmp = 0, sw = 0;
    const placed = new Set();
    const S = (o) => F.push(Object.assign({ arr: a.slice(), ids: ids.slice() }, o, { vars: Object.assign({ comparisons: cmp, swaps: sw }, o.v) }));
    const base = (lo, hi) => { const m = {}; for (let x = 0; x < n; x++) { if (placed.has(x)) m[x] = 'done'; else if (x < lo || x > hi) m[x] = 'dim'; } return m; };
    const colors = (lo, hi, i, jEnd, extra) => { const m = base(lo, hi); for (let x = lo; x < jEnd; x++) m[x] = x < i ? 'cmp' : 'no'; m[hi] = 'purple'; return Object.assign(m, extra || {}); };
    S({ line: 14, msg: `${n} numbers. Pick a <b>pivot</b>, put smaller numbers left and bigger ones right, then repeat on each side.` });
    function qs(lo, hi) {
      if (lo > hi) return;
      if (lo === hi) {
        placed.add(lo);
        S({ line: 15, range: [lo, hi], marks: base(lo, hi), msg: `Part [${lo}..${hi}] is just <b>${a[lo]}</b>. It is already in its final spot.`, v: { lo, hi } });
        return;
      }
      S({ line: 16, range: [lo, hi], marks: base(lo, hi), msg: `Partition the part [${lo}..${hi}].`, v: { lo, hi } });
      const pivot = a[hi];
      S({ line: 2, range: [lo, hi], ptrsUp: { pivot: hi }, marks: colors(lo, hi, lo, lo), msg: `Pivot = the last number, <b>${pivot}</b>.`, v: { lo, hi, pivot } });
      let i = lo;
      S({ line: 3, range: [lo, hi], ptrs: { i }, ptrsUp: { pivot: hi }, marks: colors(lo, hi, i, lo), msg: `i = ${lo}: where the next small number will go.`, v: { lo, hi, pivot, i } });
      for (let j = lo; j < hi; j++) {
        cmp++;
        const small = a[j] < pivot;
        S({ line: [4, 5], range: [lo, hi], ptrs: { i, j }, ptrsUp: { pivot: hi }, marks: colors(lo, hi, i, j, { [j]: 'active' }), msg: `Is <b>${a[j]}</b> smaller than ${pivot}?`, v: { lo, hi, pivot, i, j } });
        if (small) {
          if (i !== j) {
            [a[i], a[j]] = [a[j], a[i]];
            [ids[i], ids[j]] = [ids[j], ids[i]];
            sw++;
            S({ line: 6, range: [lo, hi], ptrs: { i, j }, ptrsUp: { pivot: hi }, marks: colors(lo, hi, i, j, { [i]: 'swap', [j]: 'swap' }), msg: `Yes. <b>Swap</b> ${a[i]} to the small side (spot ${i}).`, v: { lo, hi, pivot, i, j } });
          } else {
            S({ line: 6, range: [lo, hi], ptrs: { i, j }, ptrsUp: { pivot: hi }, marks: colors(lo, hi, i, j, { [i]: 'cmp' }), msg: `Yes, and it is already at spot i. It stays put.`, v: { lo, hi, pivot, i, j } });
          }
          i++;
          S({ line: 7, range: [lo, hi], ptrs: { i, j }, ptrsUp: { pivot: hi }, marks: colors(lo, hi, i, j + 1), msg: `i moves to ${i}. The small side (blue) grew.`, v: { lo, hi, pivot, i, j } });
        } else {
          S({ line: 5, range: [lo, hi], ptrs: { i, j }, ptrsUp: { pivot: hi }, marks: colors(lo, hi, i, j + 1), msg: `No, ${a[j]} ≥ ${pivot}. It stays on the big side (red).`, v: { lo, hi, pivot, i, j } });
        }
      }
      if (i !== hi) {
        [a[i], a[hi]] = [a[hi], a[i]];
        [ids[i], ids[hi]] = [ids[hi], ids[i]];
        sw++;
      }
      placed.add(i);
      S({ line: [10, 11], range: [lo, hi], ptrs: { i }, marks: (() => { const m = base(lo, hi); for (let x = lo; x <= hi; x++) if (x !== i) m[x] = x < i ? 'cmp' : 'no'; m[i] = 'done'; return m; })(), msg: `Swap the pivot into spot ${i}. Smaller left, bigger right: <b>${pivot}</b> is in its final spot!`, v: { lo, hi, pivot, p: i } });
      qs(lo, i - 1);
      qs(i + 1, hi);
    }
    qs(0, n - 1);
    S({ line: 19, marks: allDone(n), msg: `Sorted! ${pl(cmp, 'comparison')}, ${pl(sw, 'swap')}.` });
    return F;
  }

  DSA.lib.sortFrames = { bubble: bubbleFrames, selection: selectionFrames, insertion: insertionFrames, merge: mergeFrames, quick: quickFrames };

  /* ---------- race ---------- */
  const RACERS = [['Bubble', bubbleFrames], ['Selection', selectionFrames], ['Insertion', insertionFrames], ['Merge', mergeFrames], ['Quick', quickFrames]];
  function raceFrames(arr) {
    const n = arr.length;
    const totals = RACERS.map(([name, fn]) => { const fr = fn(arr); return { name, total: fr[fr.length - 1].vars.comparisons }; });
    const max = Math.max(1, ...totals.map((t) => t.total));
    const ticks = 10, F = [];
    const nlogn = Math.round(n * Math.log2(n));
    const baseVars = { n, 'n²': n * n, 'n·log₂n': nlogn };
    let finished = new Set();
    for (let t = 0; t <= ticks; t++) {
      const budget = (max * t) / ticks;
      const now = [];
      const race = totals.map((r) => {
        const shown = t === ticks ? r.total : Math.min(r.total, Math.round(budget));
        const done = shown >= r.total && t > 0;
        if (done && !finished.has(r.name)) { finished.add(r.name); now.push(r); }
        return { name: r.name, shown, total: r.total, done };
      });
      let msg;
      if (t === 0) msg = `All five sorts start on the same ${n} numbers. Each tick = more comparisons.`;
      else if (now.length) msg = now.map((r) => `<b>${r.name}</b> finished with ${r.total} comparisons.`).join(' ');
      else msg = 'Still counting comparisons…';
      F.push({ race, max, msg, vars: baseVars, wait: t === 0 ? 1.4 : 0.8 });
    }
    const rank = totals.slice().sort((x, y) => x.total - y.total);
    F.push({ race: totals.map((r) => ({ name: r.name, shown: r.total, total: r.total, done: true, best: r.total === rank[0].total })), max, vars: baseVars, wait: 2, msg: `Fewest comparisons: <b>${rank.filter((r) => r.total === rank[0].total).map((r) => r.name).join(' & ')}</b> (${rank[0].total}). Most: ${rank[rank.length - 1].name} (${rank[rank.length - 1].total}).` });
    return F;
  }
  function raceView(box) {
    const wrap = h('div', { style: { width: '100%', maxWidth: '560px', display: 'flex', flexDirection: 'column', gap: '9px' } });
    box.appendChild(wrap);
    const rows = RACERS.map(([name]) => {
      const bar = h('div', { style: { height: '24px', width: '0%', minWidth: '3px', borderRadius: '6px', background: 'var(--accent)', transition: 'width .5s, background .3s' } });
      const num = h('span', { style: { fontFamily: 'var(--mono)', fontWeight: '700', width: '44px', textAlign: 'right' } }, '0');
      const track = h('div', { style: { flex: '1', background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: '8px', padding: '3px' } }, bar);
      const lab = h('span', { style: { width: '76px', fontWeight: '600', fontSize: '14px' } }, name);
      wrap.appendChild(h('div', { style: { display: 'flex', alignItems: 'center', gap: '10px' } }, lab, track, num));
      return { bar, num, lab };
    });
    return {
      update(f) {
        f.race.forEach((r, k) => {
          rows[k].bar.style.width = (r.shown / f.max) * 100 + '%';
          rows[k].bar.style.background = r.best ? 'var(--c-done)' : r.done ? 'var(--c-cmp)' : 'var(--accent)';
          rows[k].num.textContent = String(r.shown);
          rows[k].lab.textContent = (r.best ? '🏆 ' : '') + r.name;
        });
      },
    };
  }

  /* ---------- comparison table ---------- */
  const TABLE = [
    ['Bubble', 'O(n)', 'O(n²)', 'O(n²)', 'O(1)', 'yes'],
    ['Selection', 'O(n²)', 'O(n²)', 'O(n²)', 'O(1)', 'no'],
    ['Insertion', 'O(n)', 'O(n²)', 'O(n²)', 'O(1)', 'yes'],
    ['Merge', 'O(n log n)', 'O(n log n)', 'O(n log n)', 'O(n)', 'yes'],
    ['Quick', 'O(n log n)', 'O(n log n)', 'O(n²)', 'O(log n)', 'no'],
  ];
  function tableView(box) {
    const trs = TABLE.map((r) => h('tr', { style: { transition: 'background .3s' } }, r.map((c) => h('td', null, c))));
    box.appendChild(h('div', { style: { width: '100%', overflowX: 'auto' } }, h('table', { class: 'big-o-table' },
      h('tr', null, ['Sort', 'Best', 'Average', 'Worst', 'Extra space', 'Stable?'].map((t) => h('th', null, t))), trs)));
    return { update(f) { trs.forEach((tr, k) => { tr.style.background = k === f.hl ? 'var(--c-active-soft)' : ''; tr.style.opacity = f.hl == null || k === f.hl ? '1' : '.55'; }); } };
  }

  const legendSwap = [['cmp', 'comparing'], ['yes', 'already in order'], ['swap', 'swapped'], ['done', 'in its final spot']];

  DSA.chapter({
    id: 'sorting',
    num: 7,
    icon: '📊',
    title: 'Sorting',
    blurb: 'Put things in order. Watch five classic sorts move bars around step by step, learn how fast each one is, and when to just call sort().',
    learn: [
      'Why sorting matters, "in place" and "stable"',
      'Bubble sort and selection sort',
      'Insertion sort',
      'Merge sort: split, then merge',
      'Quick sort: pivot and partition',
      'Choosing a sort, and C++ sort()',
    ],
    steps: [
      {
        title: 'Why sort at all?',
        tag: 'Idea', learn: 0,
        text: `<p><b>Sorting</b> means putting items in order, usually small to big.</p>
<p>Think of your phone contacts. Because they are in A–Z order, you can jump straight to "S" instead of scrolling past everyone.</p>
<p>Sorted data makes <b>searching fast</b>. In chapter 8 you will meet <b>binary search</b>, which only works on a sorted list.</p>
<div class="tip">Sort once, then search many times quickly. That trade is worth it all the time.</div>`,
        visual(stage) {
          const arr = [42, 7, 19, 33, 4, 27, 12, 38];
          const ids = arr.map((_, i) => 'w' + i);
          const order = arr.map((v, i) => [v, i]).sort((x, y) => x[0] - y[0]);
          const s = order.map((x) => x[0]), sid = order.map((x) => ids[x[1]]);
          const dimS = (lo, hi, extra) => dimOut(8, lo, hi, extra);
          DSA.scene(stage, {
            speed: 1700,
            build: () => [
              { arr, ids, msg: 'A messy list. Where is <b>27</b>? We would have to check box after box.' },
              { arr, ids, marks: { 0: 'no', 1: 'no', 2: 'no', 3: 'no', 4: 'no', 5: 'found' }, msg: 'Unsorted: 6 checks to find 27, and up to 8 if we are unlucky.' },
              { arr: s, ids: sid, msg: 'Now <b>sort</b> it. Watch the bars slide into order.' },
              { arr: s, ids: sid, ptrs: { lo: 0, mid: 3, hi: 7 }, range: [0, 7], marks: { 3: 'active' }, msg: 'Sorted, we can guess the middle: 19. Too small, so 27 is on the right.' },
              { arr: s, ids: sid, ptrs: { lo: 4, mid: 5, hi: 7 }, range: [4, 7], marks: dimS(4, 7, { 5: 'active' }), msg: 'Middle of the rest: 33. Too big, go left.' },
              { arr: s, ids: sid, ptrs: { mid: 4 }, marks: dimS(4, 4, { 4: 'found' }), msg: 'Found <b>27</b> in just 3 guesses. That is binary search (chapter 8)!', wait: 1.6 },
            ],
            view: (b) => V.arrayView(b, { bars: true }),
          });
        },
      },
      {
        title: '"In place" and "stable"',
        tag: 'Idea', learn: 0,
        text: `<p>Two words you will hear about every sort:</p>
<ul><li><b>In place</b>: it rearranges items inside the same array, using only a tiny bit of extra memory. Like tidying books on one shelf without a second shelf.</li>
<li><b>Stable</b>: items that tie keep their original order. If Ana and Cat both scored 3 and Ana came first, Ana stays first.</li></ul>
<div class="tip blue">Stable matters when you sort by one thing, then by another (for example by name, then by score).</div>`,
        visual(stage) {
          const st = (title, names, scores, marks, idp) => ({ title, arr: scores, ids: names.map((x) => idp + x), labels: names.reduce((o, x, i) => (o[i] = [x, marks && marks[i] === 'no' ? 'no' : 'yes'], o), {}), marks });
          const names = ['Ana', 'Ben', 'Cat', 'Dev'], scores = [3, 1, 3, 2];
          DSA.scene(stage, {
            speed: 2000,
            build: () => [
              { rows: [{ title: 'one array', arr: [5, 2, 8, 1], ids: ['a', 'b', 'c', 'd'] }], msg: '<b>In place</b>: we only move items around inside this one array.' },
              { rows: [{ title: 'one array', arr: [1, 2, 8, 5], ids: ['d', 'b', 'c', 'a'], marks: { 0: 'swap', 3: 'swap' } }], msg: 'Swap two items. No second array needed: <b>O(1)</b> extra memory.' },
              { rows: [{ title: 'one array', arr: [1, 2, 8, 5], ids: ['d', 'b', 'c', 'a'] }, { title: 'extra array (not in place)', arr: [1, 2, 5, 8], ids: ['x1', 'x2', 'x3', 'x4'], marks: { 0: 'purple', 1: 'purple', 2: 'purple', 3: 'purple' } }], msg: 'A sort that needs a second array is <b>not in place</b>: O(n) extra memory. Merge sort is like this.' },
              { rows: [st('students by score', names, scores, { 0: 'active', 2: 'active' }, 's')], msg: 'Now <b>stable</b>. Ana and Cat both scored <b>3</b>. Ana comes first.' },
              { rows: [st('students by score', names, scores, { 0: 'active', 2: 'active' }, 's'), st('stable sort', ['Ben', 'Dev', 'Ana', 'Cat'], [1, 2, 3, 3], { 2: 'yes', 3: 'yes' }, 't')], msg: 'A <b>stable</b> sort keeps Ana before Cat.' },
              { rows: [st('students by score', names, scores, { 0: 'active', 2: 'active' }, 's'), st('stable sort', ['Ben', 'Dev', 'Ana', 'Cat'], [1, 2, 3, 3], { 2: 'yes', 3: 'yes' }, 't'), st('unstable sort (could happen)', ['Ben', 'Dev', 'Cat', 'Ana'], [1, 2, 3, 3], { 2: 'no', 3: 'no' }, 'u')], msg: 'An <b>unstable</b> sort is still correct by score, but may flip the tie.', wait: 1.6 },
            ],
            view: (b) => rowsView(b, [{ cellW: 50 }, { cellW: 50 }, { cellW: 50 }]),
          });
        },
      },
      {
        title: 'Bubble sort: big ones rise',
        tag: 'Analogy', learn: 1,
        text: `<p>Picture bubbles in a glass of soda: the <b>big ones rise to the top</b>.</p>
<p>Bubble sort walks along the list and compares each pair of <b>neighbours</b>. If the left one is bigger, they <b>swap</b>.</p>
<p>After one full walk (a <b>pass</b>), the biggest number has floated all the way to the right end. Repeat, and the next biggest floats up, and so on.</p>`,
        visual(stage) {
          const arr = [6, 2, 9, 3, 5];
          DSA.scene(stage, {
            speed: 1200,
            build: () => {
              const F = bubbleFrames(arr, { passes: 1 });
              const end = bubbleFrames(arr);
              const last = Object.assign({}, end[end.length - 1], { msg: 'Repeat the passes, and everything ends up in order.', wait: 1.6 });
              return F.concat([last]);
            },
            view: (b) => V.arrayView(b, { bars: true, maxV: 9 }),
          });
        },
      },
      {
        title: 'Bubble sort, step by step',
        tag: 'Try it', learn: 1,
        text: `<p>Each pass:</p>
<ol><li>Compare <code>a[j]</code> and <code>a[j+1]</code>.</li><li>If the left one is bigger, <b>swap</b>.</li><li>Move one step right.</li></ol>
<p>The bars that reached the end turn green and are never checked again.</p>
<p><b>Early exit:</b> if a whole pass makes <b>no swaps</b>, the list is already sorted, so we stop. Try <code>1, 2, 3, 5, 4</code> to see it.</p>
<div class="tip">Time: O(n²) in general, but O(n) on a list that is already sorted (thanks to the early exit). Space O(1), stable.</div>`,
        visual(stage) {
          V.player(stage, {
            code: BUBBLE_CODE, codeTitle: 'bubble_sort.cpp',
            inputs: [{ name: 'arr', label: 'List', value: '5, 1, 4, 2, 8, 3' }],
            hint: listHint,
            parse: parseList,
            build: (d) => bubbleFrames(d),
            view: barView,
            legend: legendSwap,
            random: randList,
          });
        },
      },
      {
        title: 'Selection sort: pick the smallest',
        tag: 'Try it', learn: 1,
        text: `<p>Imagine a messy hand of cards. You <b>pick out the smallest card</b> and lay it down first. Then pick the smallest of what is left, and lay it next. Repeat.</p>
<p>In the array:</p>
<ol><li>Scan the unsorted part to find the <b>smallest</b> (<code>minIdx</code>).</li><li><b>Swap</b> it into the first unsorted spot.</li></ol>
<div class="tip">Always O(n²) comparisons, even if the list is already sorted. But it makes at most <b>n - 1 swaps</b>. Not stable.</div>`,
        visual(stage) {
          V.player(stage, {
            code: SEL_CODE, codeTitle: 'selection_sort.cpp',
            inputs: [{ name: 'arr', label: 'List', value: '29, 10, 14, 37, 13, 5' }],
            hint: listHint,
            parse: parseList,
            build: (d) => selectionFrames(d),
            view: barView,
            legend: [['active', 'smallest so far'], ['cmp', 'checking'], ['swap', 'swapped'], ['done', 'in its final spot']],
            random: randList,
          });
        },
      },
      {
        title: 'Insertion sort: cards in your hand',
        tag: 'Analogy', learn: 2,
        text: `<p>How do you sort playing cards as they are dealt to you?</p>
<p>You keep the cards in your hand <b>already sorted</b>. Each new card is <b>slid into the right spot</b> among them.</p>
<p>That is insertion sort. The left part of the array is "your hand" and it is always sorted.</p>`,
        visual(stage) {
          const deck = [7, 3, 9, 5, 2];
          DSA.scene(stage, {
            speed: 1600,
            build() {
              const F = [];
              const table = deck.map((v, i) => ({ v, id: 'k' + i }));
              const hand = [];
              const fr = (msg, newId) => F.push({ msg, rows: [
                { title: 'cards on the table', arr: table.map((c) => c.v), ids: table.map((c) => c.id), noIdx: true },
                { title: 'your hand (always sorted)', arr: hand.map((c) => c.v), ids: hand.map((c) => c.id), marks: hand.reduce((o, c, i) => (o[i] = c.id === newId ? 'active' : 'purple', o), {}) },
              ] });
              fr('Cards are dealt one at a time. Your hand starts empty.');
              while (table.length) {
                const c = table.shift();
                let pos = hand.findIndex((x) => x.v > c.v);
                if (pos < 0) pos = hand.length;
                hand.splice(pos, 0, c);
                fr(hand.length === 1 ? `First card: <b>${c.v}</b>. One card is sorted.` : `New card <b>${c.v}</b>. Slide it in ${pos === 0 ? 'at the front' : pos === hand.length - 1 ? 'at the end' : `after ${hand[pos - 1].v}`}. Bigger cards move right.`, c.id);
              }
              fr('All cards are in your hand, and the hand is sorted. 🃏');
              return F;
            },
            view: (b) => rowsView(b, [{ cellW: 46 }, { cellW: 46 }]),
          });
        },
      },
      {
        title: 'Insertion sort, step by step',
        tag: 'Try it', learn: 2,
        text: `<p>For each new card <code>a[i]</code>:</p>
<ol><li><b>Lift it out</b> into <code>key</code>. Its spot becomes a gap.</li><li>While the card left of the gap is <b>bigger</b> than key, <b>shift it right</b> into the gap.</li><li><b>Drop</b> key into the gap.</li></ol>
<p>Watch the dashed gap travel left while bigger bars shift right.</p>
<div class="tip good">On a nearly sorted list, each card barely moves, so insertion sort is very fast: O(n). Worst case O(n²). Space O(1), stable.</div>`,
        visual(stage) {
          V.player(stage, {
            code: INS_CODE, codeTitle: 'insertion_sort.cpp',
            inputs: [{ name: 'arr', label: 'List', value: '12, 31, 25, 8, 32, 17' }],
            hint: listHint,
            parse: parseList,
            build: (d) => insertionFrames(d),
            view: handView,
            legend: [['purple', 'sorted part (your hand)'], ['empty', 'the gap'], ['cmp', 'comparing with key'], ['swap', 'shifted right'], ['active', 'key dropped']],
            random: randList,
          });
        },
      },
      {
        title: 'Merge sort: split, then merge',
        tag: 'Idea', learn: 3,
        text: `<p>Merge sort uses <b>divide and conquer</b>:</p>
<ol><li><b>Split</b> the list in half, then split the halves, until every piece has <b>one</b> number. One number is always sorted.</li>
<li><b>Merge</b> pairs of sorted pieces into bigger sorted pieces, all the way back up.</li></ol>
<p>There are about <b>log n</b> levels, and each level does about <b>n</b> work, so the total is <b>O(n log n)</b>, every time.</p>`,
        visual(stage) {
          const arr = [38, 27, 43, 3, 9, 82, 10, 15];
          DSA.scene(stage, {
            speed: 1700,
            build() {
              const split = [[arr]];
              while (split[split.length - 1].some((g) => g.length > 1)) {
                const next = [];
                split[split.length - 1].forEach((g) => { if (g.length > 1) { const m = Math.ceil(g.length / 2); next.push(g.slice(0, m), g.slice(m)); } else next.push(g); });
                split.push(next);
              }
              const merged = split.slice(0, -1).reverse().map((row) => row.map((g) => g.slice().sort((x, y) => x - y)));
              const rows = [];
              const F = [];
              split.forEach((g, r) => {
                rows.push({ tag: r === 0 ? 'start' : r === split.length - 1 ? 'singles' : 'split', cls: r === split.length - 1 ? 'active' : 'cmp', groups: g });
                F.push({ levels: rows.slice(), msg: r === 0 ? 'Start with the whole list.' : r === split.length - 1 ? 'Every piece has <b>one</b> number. Each piece is sorted!' : `<b>Split</b> every piece in half (level ${r}).` });
              });
              merged.forEach((g, r) => {
                rows.push({ tag: 'merge', cls: r === merged.length - 1 ? 'done' : 'purple', groups: g });
                F.push({ levels: rows.slice(), msg: r === merged.length - 1 ? 'Last merge: the whole list is sorted! 🎉' : `<b>Merge</b> neighbouring pieces into sorted pieces of ${g[0].length}.`, wait: r === merged.length - 1 ? 2 : 1 });
              });
              return F;
            },
            view: (b) => levelsView(b),
            vizClass: 'tall',
          });
        },
      },
      {
        title: 'Merging two sorted piles',
        tag: 'Analogy', learn: 3,
        text: `<p>The heart of merge sort is <b>merging</b>. Picture two piles of exam papers, each already sorted by score.</p>
<p>To make one sorted pile, look only at the <b>top paper</b> of each pile. Take the <b>smaller</b> one. Repeat. When one pile runs out, move the rest of the other pile over.</p>
<p>In code, <code>i</code> points at the top of pile L and <code>j</code> at the top of pile R.</p>
<div class="tip good">On a tie, take from L first. That keeps merge sort <b>stable</b>.</div>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 1500,
            build() {
              const L = [3, 8, 12, 20], R = [5, 6, 15], out = [], oid = [];
              let i = 0, j = 0;
              const F = [];
              const pm = (len, p, extra) => { const m = {}; for (let x = 0; x < p; x++) m[x] = 'dim'; if (p < len) m[p] = 'cmp'; return Object.assign(m, extra || {}); };
              const fr = (msg, hi) => F.push({ msg, rows: [
                { title: 'pile L (sorted)', arr: L, ids: L.map((_, x) => 'l' + x), marks: pm(L.length, i, hi && hi.L), ptrs: i < L.length ? { i } : {} },
                { title: 'pile R (sorted)', arr: R, ids: R.map((_, x) => 'r' + x), marks: pm(R.length, j, hi && hi.R), ptrs: j < R.length ? { j } : {} },
                { title: 'merged result', arr: out.slice(), ids: oid.slice(), marks: (hi && hi.out) || {} },
              ] });
              fr('Two sorted piles. We want one sorted pile.');
              while (i < L.length && j < R.length) {
                fr(`Compare the tops: <b>${L[i]}</b> vs <b>${R[j]}</b>.`, { L: { [i]: 'active' }, R: { [j]: 'active' } });
                if (L[i] <= R[j]) { out.push(L[i]); oid.push('ol' + i); i++; fr(`<b>${out[out.length - 1]}</b> is smaller. Move it down, i moves on.`, { out: { [out.length - 1]: 'swap' } }); }
                else { out.push(R[j]); oid.push('or' + j); j++; fr(`<b>${out[out.length - 1]}</b> is smaller. Move it down, j moves on.`, { out: { [out.length - 1]: 'swap' } }); }
              }
              while (i < L.length) { out.push(L[i]); oid.push('ol' + i); i++; fr(`R is empty. Copy the leftover <b>${out[out.length - 1]}</b> from L.`, { out: { [out.length - 1]: 'swap' } }); }
              while (j < R.length) { out.push(R[j]); oid.push('or' + j); j++; fr(`L is empty. Copy the leftover <b>${out[out.length - 1]}</b> from R.`, { out: { [out.length - 1]: 'swap' } }); }
              fr('Done! Each item was looked at about once, so merging is <b>O(n)</b>.', { out: allDone(out.length) });
              return F;
            },
            view: (b) => rowsView(b, [[{ cellW: 44 }, { cellW: 44 }], { cellW: 44 }]),
          });
        },
      },
      {
        title: 'Merge sort, step by step',
        tag: 'Try it', learn: 3,
        text: `<p>Now the full thing. <code>mergeSort</code> calls itself on the left half and the right half, then <code>merge</code> joins them.</p>
<p>During a merge, the part of the array being merged empties out (dashed), the halves sit in piles <b>L</b> and <b>R</b>, and the smaller top keeps dropping back in.</p>
<div class="tip">Always O(n log n), stable. The catch: piles L and R need <b>O(n) extra memory</b>, so it is not in place.</div>`,
        visual(stage) {
          V.player(stage, {
            code: MERGE_CODE, codeTitle: 'merge_sort.cpp',
            inputs: [{ name: 'arr', label: 'List', value: '38, 27, 43, 3, 9, 82, 10' }],
            hint: listHint,
            parse: parseList,
            build: (d) => mergeFrames(d),
            view: (b, d) => rowsView(b, [{ bars: true, maxV: Math.max(...d) }, [{ cellW: 40, gap: 6 }, { cellW: 40, gap: 6 }]]),
            legend: [['active', 'top of pile / one item'], ['cmp', 'next in pile'], ['swap', 'just dropped in'], ['yes', 'sorted part'], ['empty', 'waiting to be filled']],
            random: randList,
            speed: 900,
          });
        },
      },
      {
        title: 'Quick sort: pick a pivot',
        tag: 'Idea', learn: 4,
        text: `<p>Quick sort is like a teacher lining up a class by height: pick one student as the <b>pivot</b>, then tell everyone shorter to stand on the left and everyone taller on the right.</p>
<p>Now the pivot is in its <b>final spot</b>. Do the same thing to the left group and to the right group, and keep going until each group is tiny.</p>
<p>This step of splitting around the pivot is called <b>partitioning</b>.</p>`,
        visual(stage) {
          const arr = [33, 12, 45, 7, 28, 51, 19, 24];
          const ids = arr.map((_, i) => 'p' + i);
          const piv = 24;
          const small = [], big = [];
          arr.slice(0, -1).forEach((v, i) => (v < piv ? small : big).push([v, ids[i]]));
          const part = small.concat([[piv, ids[7]]], big);
          const pa = part.map((x) => x[0]), pid = part.map((x) => x[1]);
          const color = {}; arr.forEach((v, i) => (color[i] = i === 7 ? 'purple' : v < piv ? 'cmp' : 'no'));
          const pcolor = {}; pa.forEach((v, i) => (pcolor[i] = v === piv ? 'done' : v < piv ? 'cmp' : 'no'));
          const s = pa.slice().sort((x, y) => x - y);
          const sid = s.map((v) => pid[pa.indexOf(v)]);
          const ps = small.length;
          DSA.scene(stage, {
            speed: 1900,
            build: () => [
              { arr, ids, msg: 'An unsorted list.' },
              { arr, ids, ptrsUp: { pivot: 7 }, marks: { 7: 'purple' }, msg: `Pick a <b>pivot</b>. Here we take the last one: <b>${piv}</b>.` },
              { arr, ids, ptrsUp: { pivot: 7 }, marks: color, msg: 'Blue = smaller than the pivot. Red = bigger.' },
              { arr: pa, ids: pid, ptrsUp: { pivot: ps }, marks: pcolor, msg: `<b>Partition</b>: smaller ones left, bigger ones right. ${piv} is now in its <b>final spot</b>.` },
              { arr: pa, ids: pid, range: [0, ps - 1], marks: Object.assign(dimOut(8, 0, ps - 1), { [ps]: 'done' }), msg: 'Now do the same thing to the left group…' },
              { arr: pa, ids: pid, range: [ps + 1, 7], marks: Object.assign(dimOut(8, ps + 1, 7), { [ps]: 'done' }), msg: '…and to the right group. Each group gets its own pivot.' },
              { arr: s, ids: sid, marks: allDone(8), msg: 'Keep going until every group is tiny. Sorted! 🎉', wait: 1.6 },
            ],
            view: (b) => V.arrayView(b, { bars: true }),
          });
        },
      },
      {
        title: 'Quick sort, step by step',
        tag: 'Try it', learn: 4,
        text: `<p>This version uses the <b>Lomuto partition</b>:</p>
<ol><li>The <b>pivot</b> is the last item of the part.</li><li><code>i</code> marks where the next <b>small</b> item should go.</li><li><code>j</code> walks across. When <code>a[j] &lt; pivot</code>, swap it to spot <code>i</code> and move <code>i</code> right.</li><li>At the end, swap the pivot into spot <code>i</code>.</li></ol>
<p>Then quick sort calls itself on the small side and the big side.</p>
<div class="tip">Average O(n log n) and very fast in practice. Worst case O(n²) when the pivot is always the smallest or biggest (for example an already sorted list with this pivot rule). Not stable.</div>`,
        visual(stage) {
          V.player(stage, {
            code: QUICK_CODE, codeTitle: 'quick_sort.cpp',
            inputs: [{ name: 'arr', label: 'List', value: '10, 80, 30, 90, 40, 50, 70' }],
            hint: listHint + ' Try a sorted list to see the slow worst case.',
            parse: parseList,
            build: (d) => quickFrames(d),
            view: barView,
            legend: [['purple', 'pivot'], ['active', 'j is checking'], ['cmp', 'smaller than pivot'], ['no', 'bigger or equal'], ['swap', 'swapped'], ['done', 'in its final spot']],
            random: randList,
            speed: 1000,
          });
        },
      },
      {
        title: 'Side by side: which sort when?',
        tag: 'Idea', learn: 5,
        text: `<p>Here are all five together. The highlighted row matches the advice below the picture.</p>
<ul><li><b>Small or nearly sorted list?</b> Insertion sort.</li>
<li><b>Need guaranteed speed and stability?</b> Merge sort.</li>
<li><b>General fast sorting in memory?</b> Quick sort.</li>
<li><b>Bubble and selection</b> are mainly for learning.</li></ul>
<div class="tip blue">In interviews, say the time, the space and whether it is stable. That shows you really know the sort.</div>`,
        visual(stage) {
          DSA.scene(stage, {
            speed: 2600,
            build: () => [
              { hl: null, msg: 'Five sorts: best, average and worst time, extra memory, and stability.' },
              { hl: 0, msg: '<b>Bubble</b>: simple to explain. Only good for tiny or almost sorted lists.' },
              { hl: 1, msg: '<b>Selection</b>: few swaps (at most n - 1). Handy when moving items is costly.' },
              { hl: 2, msg: '<b>Insertion</b>: great for small or nearly sorted lists. Real libraries use it on small pieces.' },
              { hl: 3, msg: '<b>Merge</b>: always O(n log n) and stable, but needs O(n) extra memory. Good for linked lists and huge files.' },
              { hl: 4, msg: '<b>Quick</b>: usually the fastest in memory, but O(n²) with bad pivots. Not stable.' },
              { hl: null, msg: 'No single winner. Pick based on size, order, memory and stability.', wait: 1.4 },
            ],
            view: (b) => tableView(b),
          });
        },
      },
      {
        title: 'In real code: C++ sort()',
        tag: 'Code', learn: 5,
        text: `<p>In real programs (and most interview answers) you do not write your own sort. C++ gives you <code>sort</code> in <code>&lt;algorithm&gt;</code>.</p>
<ul><li><code>sort(v.begin(), v.end())</code>: small to big, <b>O(n log n)</b>.</li>
<li>Add <code>greater&lt;int&gt;()</code> for big to small.</li>
<li>Pass your own rule (a <b>lambda</b>) that returns true when <code>a</code> should come before <code>b</code>.</li>
<li><code>sort</code> is <b>not stable</b>. Use <code>stable_sort</code> when ties must keep their order.</li></ul>
<div class="tip">Under the hood, <code>sort</code> mixes quick sort, heap sort and insertion sort, so it never hits the O(n²) worst case.</div>`,
        visual(stage) {
          const code = `
#include <algorithm>      // sort lives here
vector<int> v = {42, 7, 19, 33, 4, 27};
sort(v.begin(), v.end());                  // small to big
sort(v.begin(), v.end(), greater<int>());  // big to small

// your own rule: compare the last digit
auto byLastDigit = [](int a, int b) { return a % 10 < b % 10; };
sort(v.begin(), v.end(), byLastDigit);         // ties: any order
stable_sort(v.begin(), v.end(), byLastDigit);  // ties: keep order`;
          const start = [42, 7, 19, 33, 4, 27];
          const id = (v) => 'v' + v;
          const asc = start.slice().sort((a, b) => a - b);
          const desc = asc.slice().reverse();
          const byLast = desc.slice().sort((a, b) => (a % 10) - (b % 10)); // JS sort is stable: 27 before 7
          const lastLab = (arr) => arr.reduce((o, v, i) => (o[i] = ['…' + (v % 10)], o), {});
          DSA.scene(stage, {
            code, codeTitle: 'use_sort.cpp',
            speed: 2000,
            build: () => [
              { line: 2, arr: start, ids: start.map(id), msg: 'A vector of 6 numbers.' },
              { line: 3, arr: asc, ids: asc.map(id), marks: allDone(6), msg: '<b>sort(v.begin(), v.end())</b>: small to big.' },
              { line: 4, arr: desc, ids: desc.map(id), marks: allDone(6), msg: 'With <b>greater&lt;int&gt;()</b>: big to small.' },
              { line: [8, 7], arr: byLast, ids: byLast.map(id), labels: lastLab(byLast), marks: { 3: 'purple', 4: 'purple' }, msg: 'Your own rule: order by the <b>last digit</b> (shown on top).' },
              { line: [8, 7], arr: byLast, ids: byLast.map(id), labels: lastLab(byLast), marks: { 3: 'purple', 4: 'purple' }, msg: '27 and 7 tie (both end in 7). Plain <b>sort</b> may put them either way.' },
              { line: 9, arr: byLast, ids: byLast.map(id), labels: lastLab(byLast), marks: { 3: 'yes', 4: 'yes' }, msg: '<b>stable_sort</b> keeps 27 before 7, the order they were in.', wait: 1.5 },
            ],
            view: (b) => V.arrayView(b, { bars: true }),
          });
        },
      },
      {
        title: 'The race: counting comparisons',
        tag: 'Try it', learn: 5,
        text: `<p>Let all five sorts loose on the <b>same list</b> and count how many times each one compares two numbers.</p>
<p>Things to try:</p>
<ul><li>A random list: merge and quick usually need fewer comparisons.</li>
<li>An <b>already sorted</b> list like <code>1, 2, 3, 4, 5, 6, 7, 8, 9, 10</code>: bubble (early exit) and insertion win easily, while quick sort hits its worst case.</li>
<li>A <b>reversed</b> list: the worst case for bubble and insertion.</li></ul>
<div class="tip blue">With only 10 numbers the gaps are small. With a million numbers, n² is about 50,000 times bigger than n log n.</div>`,
        visual(stage) {
          V.player(stage, {
            inputs: [{ name: 'arr', label: 'List', value: '9, 4, 7, 1, 10, 2, 6, 3, 8, 5' }],
            hint: listHint,
            parse: parseList,
            build: (d) => raceFrames(d),
            view: (b) => raceView(b),
            random: randList,
            speed: 700,
            autoplay: true,
          });
        },
      },
      {
        title: 'Check yourself',
        tag: 'Quiz', learn: 5,
        text: `<p>Five quick questions. Pick an answer to see if you are right and why.</p><p>You can always go back to any step and replay it.</p>`,
        quiz: [
          { q: 'After the first full pass of bubble sort, what is guaranteed?', options: ['The smallest number is at the front', 'The biggest number is at the end', 'The list is half sorted', 'Nothing yet'], answer: 1, why: 'Each comparison carries the bigger number right, so the biggest one bubbles all the way to the last spot in pass 1.' },
          { q: 'Which pair of sorts is stable?', options: ['Selection and quick', 'Quick and merge', 'Insertion and merge', 'Selection and insertion'], answer: 2, why: 'Insertion sort only shifts strictly bigger items, and merge takes from L on ties, so equal items keep their order. Selection and quick can jump items past their equals.' },
          { q: 'What is insertion sort\'s time on a list that is already sorted?', options: ['O(1)', 'O(n)', 'O(n log n)', 'O(n²)'], answer: 1, why: 'Each new card is compared once with its left neighbour, sees it is smaller, and stays put. That is one check per item: O(n).' },
          { q: 'When does quick sort (last item as pivot) slow down to O(n²)?', options: ['When the list has 10 items', 'When the list is already sorted', 'When all numbers are different', 'Never'], answer: 1, why: 'On a sorted list the last item is always the biggest, so one side is empty and the other has n - 1 items. That gives n + (n-1) + … ≈ n²/2 steps.' },
          { q: 'Merge sort is always O(n log n). What is its main downside?', options: ['It is not stable', 'It needs O(n) extra memory', 'It only works on small lists', 'It is O(n²) on sorted input'], answer: 1, why: 'Merging copies the halves into piles L and R, which needs extra space as big as the list. That is why it is not in place.' },
        ],
      },
    ],
  });
})();
