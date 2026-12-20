# Writing practice problems

The "Practice" section has 150 classic interview problems, grouped by pattern into 18 files under `problems/`.
Each file holds one category and calls `DSA.problem({...})` once per problem.

**Read first:** `AUTHORING.md` (views, player, frame format), `js/viz.js`, and the reference file
`problems/arrays-hashing.js` (Contains Duplicate and Two Sum). Copy its structure exactly.

## Rules
- Audience: a beginner preparing for interviews. Plain, short sentences. Bold the key idea.
- **Write everything in your own words.** Restate each problem briefly and simply with your own small example.
  Do not copy problem statements, explanations, code or examples from LeetCode, NeetCode or any other site.
  Use the standard problem name as the `title` only. Don't mention those sites.
- Code is **C++** (standard library: `vector`, `unordered_map`, `priority_queue`, `struct ListNode`, `struct TreeNode`…), short and commented.
  Write the standard optimal solution in your own code.
- Every step has an animated visual. Keep inputs small so they fit on screen; validate input with friendly errors (`V.parseNums`, `V.parseInt1`).

## One problem = 5 steps (the default "You'll learn" list matches these)
1. **The problem** (tag `Idea`): restate it in 2–3 sentences + one tiny example, shown with a `DSA.scene`.
2. **The slow way** (tag `Idea`): the brute force, why it's slow, its Big-O; animated briefly.
3. **The key idea** (tag `Analogy`): the insight, ideally with an everyday picture; a short scene.
4. **Watch the solution run** (tag `Try it`): `V.player` with the full C++ `code`, user `inputs`, `random()`,
   a `legend`, frames that highlight `line`s and show `vars`. Frames come from simulating the real algorithm in JS.
5. **Check yourself** (tag `Quiz`): 2–3 questions with `why`, including the time/space complexity.

For design problems (Min Stack, LRU Cache, Trie, Twitter, Median stream, Time-based store, Detect Squares…), step 4's player
should use `actions` buttons for each operation (e.g. Push / Pop / getMin), like the vector step in `chapters/02-arrays.js`.

## Problem fields
`slug` (from the list below), `cat` (file name without .js), `n` (order within the category, from the list),
`title`, `diff` ('Easy' | 'Medium' | 'Hard'), `pattern` (short phrase, e.g. 'Sliding window + hash map'),
`chapter` (related chapter id: intro, arrays, linked-lists, stacks-queues, hash-tables, recursion, sorting,
binary-search, trees, heaps, graphs, dynamic-programming), `steps`.

Helpful helpers: `V.arrayView` (strings: pass characters as `arr`), `V.gridView` (matrices, DP tables), `V.listView`,
`V.treeView` (+ `V.bstInsert`, `V.heapTree`), `V.graphView`, `V.stackView`, `V.bucketView`. Write a small custom view
for anything else (intervals on a number line, trie, bits…), using CSS variables so dark mode works.
Wrap each file in `(function () { ... })();` and keep helper names local.

## The list (cat → n. title · slug · difficulty)

**arrays-hashing**: 1 Contains Duplicate · contains-duplicate · Easy (done) — 2 Valid Anagram · valid-anagram · Easy — 3 Two Sum · two-sum · Easy (done) — 4 Group Anagrams · group-anagrams · Medium — 5 Top K Frequent Elements · top-k-frequent-elements · Medium — 6 Encode and Decode Strings · encode-decode-strings · Medium — 7 Product of Array Except Self · product-except-self · Medium — 8 Valid Sudoku · valid-sudoku · Medium — 9 Longest Consecutive Sequence · longest-consecutive-sequence · Medium

**two-pointers**: 1 Valid Palindrome · valid-palindrome · Easy — 2 Two Sum II (sorted input) · two-sum-ii · Medium — 3 3Sum · three-sum · Medium — 4 Container With Most Water · container-most-water · Medium — 5 Trapping Rain Water · trapping-rain-water · Hard

**sliding-window**: 1 Best Time to Buy and Sell Stock · buy-sell-stock · Easy — 2 Longest Substring Without Repeating Characters · longest-substring-no-repeat · Medium — 3 Longest Repeating Character Replacement · char-replacement · Medium — 4 Permutation in String · permutation-in-string · Medium — 5 Minimum Window Substring · min-window-substring · Hard — 6 Sliding Window Maximum · sliding-window-max · Hard

**stack**: 1 Valid Parentheses · valid-parentheses · Easy — 2 Min Stack · min-stack · Medium — 3 Evaluate Reverse Polish Notation · eval-rpn · Medium — 4 Generate Parentheses · generate-parentheses · Medium — 5 Daily Temperatures · daily-temperatures · Medium — 6 Car Fleet · car-fleet · Medium — 7 Largest Rectangle in Histogram · largest-rectangle-histogram · Hard

**binary-search**: 1 Binary Search · binary-search-basic · Easy — 2 Search a 2D Matrix · search-2d-matrix · Medium — 3 Koko Eating Bananas · koko-bananas · Medium — 4 Find Minimum in Rotated Sorted Array · min-rotated-array · Medium — 5 Search in Rotated Sorted Array · search-rotated-array · Medium — 6 Time Based Key-Value Store · time-based-kv · Medium — 7 Median of Two Sorted Arrays · median-two-sorted · Hard

**linked-list**: 1 Reverse Linked List · reverse-linked-list · Easy — 2 Merge Two Sorted Lists · merge-two-lists · Easy — 3 Reorder List · reorder-list · Medium — 4 Remove Nth Node From End of List · remove-nth-from-end · Medium — 5 Copy List with Random Pointer · copy-random-list · Medium — 6 Add Two Numbers · add-two-numbers · Medium — 7 Linked List Cycle · linked-list-cycle · Easy — 8 Find the Duplicate Number · find-duplicate-number · Medium — 9 LRU Cache · lru-cache · Medium — 10 Merge k Sorted Lists · merge-k-lists · Hard — 11 Reverse Nodes in k-Group · reverse-k-group · Hard

**trees**: 1 Invert Binary Tree · invert-tree · Easy — 2 Maximum Depth of Binary Tree · max-depth · Easy — 3 Diameter of Binary Tree · tree-diameter · Easy — 4 Balanced Binary Tree · balanced-tree · Easy — 5 Same Tree · same-tree · Easy — 6 Subtree of Another Tree · subtree-of-another · Easy — 7 Lowest Common Ancestor of a BST · lca-bst · Medium — 8 Binary Tree Level Order Traversal · level-order · Medium — 9 Binary Tree Right Side View · right-side-view · Medium — 10 Count Good Nodes in Binary Tree · count-good-nodes · Medium — 11 Validate Binary Search Tree · validate-bst · Medium — 12 Kth Smallest Element in a BST · kth-smallest-bst · Medium — 13 Construct Binary Tree from Preorder and Inorder · build-tree-pre-in · Medium — 14 Binary Tree Maximum Path Sum · max-path-sum · Hard — 15 Serialize and Deserialize Binary Tree · serialize-tree · Hard

**heap**: 1 Kth Largest Element in a Stream · kth-largest-stream · Easy — 2 Last Stone Weight · last-stone-weight · Easy — 3 K Closest Points to Origin · k-closest-points · Medium — 4 Kth Largest Element in an Array · kth-largest-array · Medium — 5 Task Scheduler · task-scheduler · Medium — 6 Design Twitter · design-twitter · Medium — 7 Find Median from Data Stream · median-stream · Hard

**backtracking**: 1 Subsets · subsets · Medium — 2 Combination Sum · combination-sum · Medium — 3 Combination Sum II · combination-sum-ii · Medium — 4 Permutations · permutations · Medium — 5 Subsets II · subsets-ii · Medium — 6 Word Search · word-search · Medium — 7 Palindrome Partitioning · palindrome-partitioning · Medium — 8 Letter Combinations of a Phone Number · phone-letter-combos · Medium — 9 N-Queens · n-queens · Hard

**tries**: 1 Implement Trie (Prefix Tree) · implement-trie · Medium — 2 Design Add and Search Words · add-search-words · Medium — 3 Word Search II · word-search-ii · Hard

**graphs**: 1 Number of Islands · number-of-islands · Medium — 2 Max Area of Island · max-area-island · Medium — 3 Clone Graph · clone-graph · Medium — 4 Walls and Gates · walls-and-gates · Medium — 5 Rotting Oranges · rotting-oranges · Medium — 6 Pacific Atlantic Water Flow · pacific-atlantic · Medium — 7 Surrounded Regions · surrounded-regions · Medium — 8 Course Schedule · course-schedule · Medium — 9 Course Schedule II · course-schedule-ii · Medium — 10 Graph Valid Tree · graph-valid-tree · Medium — 11 Number of Connected Components · connected-components · Medium — 12 Redundant Connection · redundant-connection · Medium — 13 Word Ladder · word-ladder · Hard

**advanced-graphs**: 1 Network Delay Time · network-delay · Medium — 2 Reconstruct Itinerary · reconstruct-itinerary · Hard — 3 Min Cost to Connect All Points · min-cost-connect-points · Medium — 4 Swim in Rising Water · swim-rising-water · Hard — 5 Alien Dictionary · alien-dictionary · Hard — 6 Cheapest Flights Within K Stops · cheapest-flights-k-stops · Medium

**dp-1d**: 1 Climbing Stairs · climbing-stairs · Easy — 2 Min Cost Climbing Stairs · min-cost-stairs · Easy — 3 House Robber · house-robber · Medium — 4 House Robber II · house-robber-ii · Medium — 5 Longest Palindromic Substring · longest-palindromic-substring · Medium — 6 Palindromic Substrings · palindromic-substrings · Medium — 7 Decode Ways · decode-ways · Medium — 8 Coin Change · coin-change · Medium — 9 Maximum Product Subarray · max-product-subarray · Medium — 10 Word Break · word-break · Medium — 11 Longest Increasing Subsequence · lis · Medium — 12 Partition Equal Subset Sum · partition-equal-subset · Medium

**dp-2d**: 1 Unique Paths · unique-paths · Medium — 2 Longest Common Subsequence · lcs · Medium — 3 Best Time to Buy and Sell Stock with Cooldown · stock-cooldown · Medium — 4 Coin Change II · coin-change-ii · Medium — 5 Target Sum · target-sum · Medium — 6 Interleaving String · interleaving-string · Medium — 7 Longest Increasing Path in a Matrix · longest-increasing-path · Hard — 8 Distinct Subsequences · distinct-subsequences · Hard — 9 Edit Distance · edit-distance · Medium — 10 Burst Balloons · burst-balloons · Hard — 11 Regular Expression Matching · regex-matching · Hard

**greedy**: 1 Maximum Subarray · max-subarray · Medium — 2 Jump Game · jump-game · Medium — 3 Jump Game II · jump-game-ii · Medium — 4 Gas Station · gas-station · Medium — 5 Hand of Straights · hand-of-straights · Medium — 6 Merge Triplets to Form Target · merge-triplets · Medium — 7 Partition Labels · partition-labels · Medium — 8 Valid Parenthesis String · valid-parenthesis-string · Medium

**intervals**: 1 Insert Interval · insert-interval · Medium — 2 Merge Intervals · merge-intervals · Medium — 3 Non-overlapping Intervals · non-overlapping-intervals · Medium — 4 Meeting Rooms · meeting-rooms · Easy — 5 Meeting Rooms II · meeting-rooms-ii · Medium — 6 Minimum Interval to Include Each Query · min-interval-query · Hard

**math-geometry**: 1 Rotate Image · rotate-image · Medium — 2 Spiral Matrix · spiral-matrix · Medium — 3 Set Matrix Zeroes · set-matrix-zeroes · Medium — 4 Happy Number · happy-number · Easy — 5 Plus One · plus-one · Easy — 6 Pow(x, n) · pow-x-n · Medium — 7 Multiply Strings · multiply-strings · Medium — 8 Detect Squares · detect-squares · Medium

**bit-manipulation**: 1 Single Number · single-number · Easy — 2 Number of 1 Bits · number-of-1-bits · Easy — 3 Counting Bits · counting-bits · Easy — 4 Reverse Bits · reverse-bits · Easy — 5 Missing Number · missing-number · Easy — 6 Sum of Two Integers · sum-two-integers · Medium — 7 Reverse Integer · reverse-integer · Medium

## Checking your work
- `node --check problems/<file>.js`
- Sanity-test your frame builders in node (pure functions): the final frame must show the correct answer.
- Don't use the browser (the main session checks everything there afterwards).
