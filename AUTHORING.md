# How to write a chapter

The site is plain HTML/CSS/JS, no build step. `index.html` loads `js/viz.js` (visual toolkit),
`js/app.js` (router, layout) and then every file in `chapters/` in order.

**Read these first:** `js/viz.js` (all views + the player) and `chapters/08-searching.js`
(the reference chapter: copy its structure, tone and level of detail).

## Audience and tone
- Complete beginners. Plain, short sentences. One new idea per step.
- Use everyday analogies (stack of plates, queue at a store, dictionary, coat check, etc.).
- Code is **C++** (`vector<int>`, `struct Node`, etc.). Short, readable, commented.
- Bold the key word in each step. Use `<div class="tip">`, `<div class="tip good">`, `<div class="tip blue">` for callouts.
- Every step has an animated visual. Concept steps use `DSA.scene(stage, {...})` (autoplays);
  "Try it" steps use `V.player(stage, {...})` with inputs, a C++ code panel and a legend.
- Each chapter ends with a quiz step (3–5 questions, each with a `why`).
- Original wording only. Don't name famous problem sites; invent small stories instead.

## Chapter file shape
```js
(function () {
  const h = V.h;
  DSA.chapter({
    id: 'stacks-queues', num: 4, icon: '🥞',
    title: 'Stacks and queues',
    blurb: 'One sentence shown under the title and on the home card.',
    learn: ['goal 1', 'goal 2', ...],          // 4–6 goals ("You'll learn" checklist)
    steps: [
      { title, tag: 'Idea' | 'Analogy' | 'Try it' | 'Code' | 'Quiz', learn: <index into learn>,
        text: `<p>html shown in the side card</p>`,
        visual(stage) { ... } },               // draw into `stage` (a DOM element)
      { title: 'Check yourself', tag: 'Quiz', learn: N, text: '...', quiz: [{ q, options: [4 strings], answer: idx, why }] },
    ],
  });
})();
```
Aim for 9–14 steps per chapter (sorting can be ~16).

## The player (`V.player(stage, opts)`)
A frame is one moment in the animation: `{ line, msg, vars, ...view fields, wait? }`.
- `line`: 1-based line of `code` to highlight (or an array: first is main highlight).
- `msg`: short HTML explaining **this** moment, in plain words (use `<b>` for key values).
- `vars`: `{name: value}` chips (changed ones flash).
- `wait`: multiplier for how long this frame lasts during Play.

opts: `code`, `codeTitle`, `inputs: [{name,label,value,small,numeric}]` or `{type:'select', options:[[value,label]]}`,
`hint`, `parse(values) -> data` (throw `new Error('friendly message')` on bad input — use `V.parseNums`,
`V.parseInt1`), `build(data) -> frames`, `view(vizEl, data) -> {update(frame)}`, `legend: [['active','label'],...]`
(colours: active, cmp, done, swap, no, purple), `random() -> {inputName: string}`, `vizClass: 'tall'`,
`actions: [{label, run(values, prevData) -> newData}]` (extra buttons; the frames are rebuilt from `build(newData, values, action)` and autoplay).

Build frames by **simulating the algorithm in JS** and pushing a snapshot at each interesting moment.
Copy arrays/objects into each frame (frames must not share mutable state).

## Views (all in `viz.js`)
- `V.arrayView(box, {bars, cellW, gap, noIdx, maxV})` — frame: `arr`, `ids` (stable keys → boxes slide on swap),
  `marks {i: 'active'|'cmp'|'done'|'found'|'swap'|'no'|'yes'|'dim'|'empty'|'purple'}`, `ptrs {name: i}` (below),
  `ptrsUp {name: i}` (above), `labels {i: [text, 'yes'|'no']}`, `range [a,b]` (bracket).
  For sorting use `bars: true` and `ids` so bars visibly move.
- `V.listView(box)` — frame: `nodes [{id,v}]`, `marks {i: cls}`, `ptrs {name: i}` (i may be `'float'`),
  `ptrsUp`, `float {id,v,at,next,prev,shift,cls}` (new node hovering above slot `at`; `next` draws its arrow to node `at`,
  `prev` draws node at-1 → float), `skip i` (node i lifted out, link jumps over it), `cut [i]`, `noNull`.
- `V.stackView(box, {mode:'stack'|'queue', itemW, itemH, cap})` — frame: `items [{id,v}]` (bottom→top or front→back),
  `marks {i: cls}`, `tags {top: i}` / `{front: i, back: i}`. Items keyed by id slide in/out.
  Also good for a recursion call stack (`itemW: 170`).
- `V.treeView(box, {minDepth, r})` — frame: `tree` nested `{id, v, l, r}`, `marks {id: cls}`, `emarks {childId: cls}`
  (edge into that child), `labels {id: text}` (above node), `badges {id: text}` (below). Helpers `V.heapTree(items)`,
  `V.bstInsert(root, v)` (ids are `'n'+v`). Keep ids stable so nodes slide.
- `V.graphView(box, {nodes:[{id,x,y}], edges:[{a,b,w}], directed, weighted, width, height})` — frame: `marks {id: cls}`,
  `emarks {'a-b': cls}`, `badges {id: text}` (above node, e.g. distance), `labels {id: text}` (below).
- `V.gridView(box, {rowLabels, colLabels})` — frame: `grid [[...]]` (null = empty), `marks {'r,c': cls}`, `title`.
- `V.bucketView(box)` — frame: `buckets [[text]]`, `marks {'b': cls, 'b,i': cls}`.
- You can also write a small custom view: `view(box) { ...build DOM...; return { update(f) {...} } }`.
  Use CSS variables (`var(--accent)`, `var(--c-active)`, `var(--surface)`, `var(--line)`, `var(--muted)`) so it works in dark mode.
- `V.quiz` is used automatically for steps with `quiz`.
- Static content (tables etc.): append DOM with `V.h(tag, attrs, ...children)`; `V.code(src, title).el` for a code block.
  Table class: `big-o-table`.

## Checking your work
- `node --check chapters/your-file.js`
- Quick headless test: load viz.js-free logic by calling your frame builders in node if they are pure.
- The site runs at http://localhost:8765 (python http.server on dsa-visualized/). Open `#/<id>/<step>`.
