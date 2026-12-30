/* Wordlay engine: rules, dictionaries, move finder, computer players, daily puzzle.
   No screen code here. It runs on the page and inside a worker. */
(function (root) {
'use strict';
const A = 97, ALL = (1 << 26) - 1, FULL_RACK = 35, BRIDGE = 10, LOCAL = 15, THEME = 5, GUESS = 20, LANDBONUS = 25;
const LANG = { en: 1, af: 2, mix: 3 };
const TILES = {
  en: 'A5:1 B1:4 C1:3 D3:2 E8:1 F1:4 G2:3 H2:3 I5:1 J1:8 K1:5 L3:2 M2:3 N4:1 O5:1 P1:3 Q1:9 R4:1 S3:1 T4:1 U3:2 V1:5 W1:4 X1:8 Y1:3 Z1:9 _2:0',
  af: 'A5:1 B2:3 C1:8 D4:1 E10:1 F1:4 G3:2 H1:3 I5:1 J1:5 K3:2 L3:2 M2:3 N4:1 O5:1 P2:3 R4:1 S4:1 T3:1 U2:2 V1:3 W1:3 Y1:4 Z1:9 _2:0',
  mix: 'A5:1 B1:3 C1:4 D3:2 E9:1 F1:4 G3:2 H2:3 I5:1 J1:6 K2:3 L3:2 M2:3 N4:1 O5:1 P1:3 Q1:9 R4:1 S4:1 T4:1 U2:2 V1:4 W1:3 X1:8 Y1:3 Z1:9 _2:0'
};
function tiles(lang, kids) {
  const set = [], val = {};
  for (const t of TILES[lang].split(' ')) {
    const [a, v] = t.slice(1).split(':'), l = t[0];
    val[l] = +v;
    if (kids && 'QXZCJ'.includes(l) && +v > 5) continue;
    for (let i = 0; i < Math.ceil(a * (kids ? .7 : 1)); i++) set.push(l);
  }
  return { set, val };
}
function rng(seed) { // small repeatable random numbers, so everyone gets the same daily puzzle
  let a = 2166136261;
  for (const c of String(seed)) a = Math.imul(a ^ c.charCodeAt(0), 16777619);
  return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
const shuffle = (a, r = Math.random) => { for (let i = a.length; i > 1;) { const j = r() * i-- | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };

/* ---------- boards ---------- */
const QUARTER = ['t..T..', '.D..d.', '..d..t', 'T..D..', '.d..t.', '..t..D'];
const MASK = {
  heart: ['.###...###.', '#####.#####', '###########', '###########', '###########', '.#########.', '.#########.', '..#######..', '...#####...', '....###....', '.....#.....'],
  sa: ['.........##..', '........####.', '.......#####.', '..#..#######.', '..##########.', '..###########', '############.', '.#######.###.', '.##########..', '.#########...', '..#######....', '..######.....', '...##........']
};
function layout(shape, seed) {
  const r = rng(seed);
  if (shape === 'classic') return { n: 11, start: 60, bon: [...Array(121)].map((_, i) => { const y = i / 11 | 0, x = i % 11; return QUARTER[y > 5 ? 10 - y : y][x > 5 ? 10 - x : x]; }) };
  if (shape === 'world') { // the only board that is not square
    const M = root.Wordlore.WORLD, n = M[0].length, bon = M.join('').split('').map(c => c === '#' || c === '~' ? c : '.'), starts = root.Wordlore.STARTS, start = starts[3], land = bon.map((c, i) => c === '.' ? i : -1).filter(i => i >= 0);
    const near = (i, k) => [1, -1, n, -n, n + 1, n - 1, 1 - n, -n - 1].some(d => k.includes(bon[i + d] || '#'));
    for (const [b, k] of [['T', 16], ['D', 40], ['t', 44], ['d', 60]]) for (let left = k, tries = 0; left && tries < 4000; tries++) { const i = land[r() * land.length | 0]; if (bon[i] !== '.' || starts.includes(i) || near(i, 'TDtd') && tries < 2500) continue; bon[i] = b; left--; }
    starts.forEach(i => bon[i] = 'D'); return { n, start, starts, bon };
  }
  const n = shape === 'sa' ? 13 : shape === 'kids' ? 9 : 11, mid = n >> 1;
  const open = (y, x) => shape === 'ring' ? (d => d < 5.9 && d > 1.5)(Math.hypot(y - 5, x - 5)) : MASK[shape] ? MASK[shape][y][x] === '#' : true;
  const start = shape === 'ring' ? 2 * n + 5 : mid * n + mid, bon = Array(n * n).fill('.');
  for (let i = 0; i < n * n; i++) if (!open(i / n | 0, i % n)) bon[i] = '#';
  const want = [['T', 4], ['D', 8], ['t', 10], ['d', 12]];
  for (const [b, k] of want) for (let left = Math.round(k * n * n / 121), tries = 0; left > 0 && tries < 400; tries++) {
    const y = r() * n | 0, x = r() * n | 0, spots = shape === 'sa' ? [[y, x]] : shape === 'heart' ? [[y, x], [y, n - 1 - x]] : [[y, x], [y, n - 1 - x], [n - 1 - y, x], [n - 1 - y, n - 1 - x]];
    const far = Math.hypot(y - mid, x - mid);
    if (b === 'T' && far < n * .36) continue;
    const ids = [...new Set(spots.map(([a, c]) => a * n + c))];
    if (ids.some(i => bon[i] !== '.' || i === start || [i - 1, i + 1, i - n, i + n].some(j => 'TD'.includes(bon[j] || '#') && 'TD'.includes(b)))) continue;
    ids.forEach(i => bon[i] = b); left -= ids.length;
  }
  bon[start] = 'D';
  return { n, start, bon };
}

/* ---------- dictionaries ---------- */
function makeDict(src) {
  const en = new Set(src.en), af = new Set(src.af), crude = new Set(src.crude), tries = {};
  const lg = w => (en.has(w) ? 1 : 0) | (af.has(w) ? 2 : 0);
  const D = {
    lists: { en: src.en, af: src.af }, rank: { en: src.cen, af: src.caf }, lg, crude,
    ok: (opt, w) => opt.kids && crude.has(w) ? 0 : lg(w) & LANG[opt.lang] || (opt.cat && root.Wordlore.catNames[opt.cat].has(w) ? LANG[opt.lang] : 0),
    trie(opt, level) {
      const key = opt.lang + level + !!opt.kids + (opt.cat || ''), cat = opt.cat && root.Wordlore.catSet(opt.cat, opt.lang); if (tries[key]) return tries[key];
      let ws = [];
      for (const l of ['en', 'af']) if (LANG[l] & LANG[opt.lang]) ws = ws.concat(level === 'easy' ? D.rank[l].slice(0, 3500) : level === 'medium' ? D.rank[l].slice(0, 14000) : D.lists[l]);
      if (opt.kids) ws = ws.filter(w => !crude.has(w));
      if (cat) ws = ws.concat([...cat].filter(w => D.ok(opt, w)));
      return tries[key] = trie([...new Set(ws)].sort(), cat);
    }
  };
  return D;
}
function trie(ws, cat) { // first-child / next-sibling arrays keep 340 000 words small on a phone
  let cap = 1 << 16, ch = new Uint8Array(cap), end = new Uint8Array(cap), kid = new Int32Array(cap), sib = new Int32Array(cap), n = 1;
  const grow = () => { const f = (T, o) => { const x = new T(cap * 2); x.set(o); return x; }; ch = f(Uint8Array, ch); end = f(Uint8Array, end); kid = f(Int32Array, kid); sib = f(Int32Array, sib); cap *= 2; };
  const path = [0], last = [0]; let prev = '';
  for (const w of ws) {
    let p = 0; while (p < w.length && w[p] === prev[p]) p++;
    path.length = p + 1; last.length = p + 1;
    for (let i = p; i < w.length; i++) {
      if (n === cap) grow();
      const par = path[i]; ch[n] = w.charCodeAt(i) - A;
      if (last[i]) sib[last[i]] = n; else kid[par] = n;
      last[i] = n; path.push(n); last.push(0); n++;
    }
    end[path[w.length]] = cat && cat.has(w) ? 2 : 1; prev = w;
  }
  return { ch, end, kid, sib };
}

/* ---------- scoring one move ---------- */
// squares where a new play area may begin: one star, or one on every continent of the world map
const openStars = G => (G.starts || [G.start]).filter(i => !G.board[i]);
const frozenAt = G => G.frozen && G.turnNo < G.frozen.until ? G.frozen.i : -1;
// put: [{i, l, b}] with l an upper-case letter and b true for a blank
function check(G, put, D) {
  if (!put.length) return null;
  const { n, bon, board, val } = G, N = board.length, cat = G.opt.cat && root.Wordlore.catSet(G.opt.cat, G.opt.lang), at = new Map(put.map(t => [t.i, { l: t.l, v: t.b ? 0 : val[t.l], fresh: 1 }]));
  const get = i => board[i] || at.get(i), pos = put.map(t => t.i).sort((a, b) => a - b);
  const row = pos.every(i => (i / n | 0) === (pos[0] / n | 0)), col = pos.every(i => i % n === pos[0] % n);
  let issue = ''; const step = row && pos.length > 1 ? 1 : col && pos.length > 1 ? n : 1;
  if (pos.some(i => bon[i] === '#' || board[i])) issue = 'That square is not free';
  else if (pos.includes(frozenAt(G))) issue = 'That square is frozen';
  else if (!row && !col) issue = 'Keep your tiles in one line';
  else for (let i = pos[0]; i <= pos[pos.length - 1]; i += step) if (!get(i)) issue = 'There is a gap in your word';
  const run = (i, s) => {
    const ok = (a, b) => b >= 0 && b < N && (s === n || (a / n | 0) === (b / n | 0)) && get(b);
    while (ok(i, i - s)) i -= s; const o = [i]; while (ok(i, i + s)) o.push(i += s); return o;
  };
  const runs = [...new Map(pos.flatMap(i => [run(i, step), run(i, step === 1 ? n : 1)]).filter(r => r.length > 1).map(r => [r.join(), r])).values()];
  if (!issue) {
    const free = openStars(G), onStar = free.some(i => at.has(i));
    if (board.every(x => !x)) issue = !onStar ? G.starts ? 'The first word must cover a star' : 'The first word must cover the star' : pos.length < 2 ? 'The first word needs at least two letters' : '';
    else if (!runs.some(r => r.some(i => board[i])) && !(G.starts && onStar && pos.length > 1)) issue = G.starts && free.length ? 'Connect to a word, or start on an open star' : 'Connect to a word on the board';
  }
  let bridge = false; const local = [];
  const words = runs.map(r => {
    let sum = 0, mul = 1;
    for (const i of r) { const t = get(i), b = t.fresh ? bon[i] : ''; sum += t.v * (b === 'd' ? 2 : b === 't' ? 3 : 1); mul *= b === 'D' ? 2 : b === 'T' ? 3 : 1; }
    const w = r.map(i => get(i).l).join(''), g = D.ok(G.opt, w.toLowerCase());
    if (G.opt.lang === 'mix' && (g === 1 || g === 2) && r.some(i => board[i] && board[i].g && !(board[i].g & g))) bridge = true;
    if (g && G.opt.local && G.opt.local.includes(w)) local.push(w);
    const c2 = !!g && !!cat && cat.has(w.toLowerCase());
    return { w, pts: sum * mul * (c2 ? 2 : 1), cells: r, good: !!g, g, cat: c2 };
  });
  const all = put.length === 7; let pts = words.reduce((a, x) => a + x.pts, 0) + (all ? FULL_RACK : 0) + (bridge ? BRIDGE : 0);
  if (G.dbl) pts *= 2;
  pts += local.length * LOCAL;
  return { issue, words, pts, all, bridge, local, dbl: !!G.dbl, bad: words.filter(x => !x.good) };
}

/* ---------- finding moves ---------- */
function moves(G, rack, T, D, keep = 200) {
  const { n, bon, board, val, opt } = G, fz = frozenAt(G), cnt = new Int8Array(27), N = board.length, rows = N / n;
  rack.forEach(l => cnt[l === '_' ? 26 : l.charCodeAt(0) - 65]++);
  const V = [...Array(26)].map((_, i) => val[String.fromCharCode(65 + i)] || 0), blankBoard = board.every(x => !x), stars = new Set(blankBoard || G.starts ? openStars(G) : []);
  const open = i => bon[i] !== '#';
  let out = [], floor = -1; const put = [];
  for (const dir of [1, n]) {
    const at = (line, p) => dir === 1 ? line * n + p : p * n + line, o = dir === 1 ? n : 1;
    const near = (i, s) => { const j = i + s; return j < 0 || j >= N || (Math.abs(s) === 1 && (i / n | 0) !== (j / n | 0)) ? -1 : j; };
    const mask = new Int32Array(N).fill(ALL), xs = new Int16Array(N).fill(-1), anchor = new Uint8Array(N);
    for (let i = 0; i < N; i++) {
      if (board[i] || !open(i)) continue;
      if (stars.has(i) || !blankBoard && [1, -1, n, -n].some(s => { const j = near(i, s); return j >= 0 && board[j]; })) anchor[i] = 1;
      let a = '', b = '', sum = 0;
      for (let j = near(i, -o); j >= 0 && board[j]; j = near(j, -o)) { a = board[j].l + a; sum += board[j].v; }
      for (let j = near(i, o); j >= 0 && board[j]; j = near(j, o)) { b += board[j].l; sum += board[j].v; }
      if (a || b) { let m = 0; a = a.toLowerCase(); b = b.toLowerCase(); for (let c = 0; c < 26; c++) if (D.ok(opt, a + String.fromCharCode(A + c) + b)) m |= 1 << c; mask[i] = m; xs[i] = sum; }
    }
    const len = dir === 1 ? n : rows, lines = dir === 1 ? rows : n;
    for (let line = 0; line < lines; line++) for (let s = 0; s < len; s++) {
      if (!open(at(line, s)) || s && board[at(line, s - 1)]) continue;
      let k = -1; for (let p = s; p < len && open(at(line, p)); p++) if (board[at(line, p)] || anchor[at(line, p)]) { k = p; break; }
      if (k < 0 || k - s > rack.length) continue;
      const dfs = (p, node, sum, mul, cross) => {
        const c = p < len ? at(line, p) : -1, live = c >= 0 && open(c);
        if (p > k && put.length && T.end[node] && p - s > 1 && !(live && board[c])) {
          let pts = sum * mul * T.end[node] + cross + (put.length === 7 ? FULL_RACK : 0);
          if (pts > floor) { out.push({ pts, put: put.map(t => ({ i: t.i, l: String.fromCharCode(65 + t.c), b: t.b })) }); if (out.length > keep * 3) { out.sort((x, y) => y.pts - x.pts); out.length = keep; floor = out[keep - 1].pts; } }
        }
        if (!live) return;
        if (board[c]) { const L = board[c].l.charCodeAt(0) - 65; for (let q = T.kid[node]; q; q = T.sib[q]) if (T.ch[q] === L) return dfs(p + 1, q, sum + board[c].v, mul, cross); return; }
        if (c === fz) return;
        const b = bon[c], lm = b === 'd' ? 2 : b === 't' ? 3 : 1, wm = b === 'D' ? 2 : b === 'T' ? 3 : 1;
        for (let q = T.kid[node]; q; q = T.sib[q]) {
          const L = T.ch[q]; if (!(mask[c] >> L & 1)) continue;
          for (const blank of cnt[L] ? [0] : cnt[26] ? [1] : []) {
            const sl = blank ? 26 : L, v = blank ? 0 : V[L] * lm; cnt[sl]--; put.push({ i: c, c: L, b: !!blank });
            dfs(p + 1, q, sum + v, mul * wm, cross + (xs[c] < 0 ? 0 : (xs[c] + v) * wm)); put.pop(); cnt[sl]++;
          }
        }
      };
      dfs(s, 0, 0, 1, 0);
    }
  }
  out.sort((x, y) => y.pts - x.pts); out = out.slice(0, keep);
  if (opt.lang === 'mix' || G.dbl || opt.local || opt.cat) { out.slice(0, 40).forEach(m => m.pts = check(G, m.put, D).pts); out.sort((x, y) => y.pts - x.pts); }
  return out;
}
const wordsOf = (G, put, D) => check(G, put, D).words;
function best(G, rack, D, level = 'hard') { const m = moves(G, rack, D.trie(G.opt, level), D)[0]; return m ? { ...m, words: wordsOf(G, m.put, D).map(x => x.w) } : null; }

/* ---------- a game ---------- */
function newGame(opt, players, seed = Math.random()) {
  const L = layout(opt.kids ? 'kids' : opt.shape, seed), t = tiles(opt.lang, opt.kids), r = rng('bag' + seed);
  const G = { v: 2, gid: opt.gid || Math.random().toString(36).slice(2, 8), opt, ...L, val: t.val, bag: shuffle(opt.bag > 1 ? [].concat(...Array(opt.bag).fill(t.set)) : t.set, r), board: Array(L.bon.length).fill(null), lands: opt.shape === 'world' && !opt.kids ? {} : null,
    players: players.map(p => ({ id: p.id || '', name: p.name, bot: p.bot || '', boss: p.boss || '', hints: opt.hints || 0, score: 0, rack: [], power: !!opt.powers })),
    turn: 0, turnNo: 0, phase: 'hand', log: [], last: [], idle: 0, undo: null, ending: false, dbl: false, frozen: null, hist: [], note: '', seed, tricked: -1, theme: opt.theme ? Object.keys(root.Wordlore.themes)[rng('theme' + seed)() * Object.keys(root.Wordlore.themes).length | 0] : '',
    target: opt.target ? opt.target : opt.mode === 'coop' ? Math.round((opt.kids ? 130 : L.n > 11 ? 330 : 280) * (opt.bag > 1 ? opt.bag * .85 : 1) + 25 * (players.length - 1)) : 0 };
  G.players.forEach(p => draw(G, p)); return G;
}
const draw = (G, p) => { while (p.rack.length < 7 && G.bag.length) p.rack.push(G.bag.pop()); };
const team = (G, s) => G.opt.mode === 'teams' ? s % 2 : s;
const total = (G, t) => G.players.reduce((a, p, s) => a + (team(G, s) === t ? p.score : 0), 0);
const sum = G => G.players.reduce((a, p) => a + p.score, 0);
function next(G) { G.turn = (G.turn + 1) % G.players.length; G.turnNo++; G.phase = 'hand'; G.dbl = false; if (G.opt.turns && G.turnNo >= G.opt.turns * G.players.length) finish(G); }
const log = (G, s, t, p = 0, k = '', w = []) => G.log.push({ s, n: G.players[s].name, t, p, k, w });
function skip(G, t) { log(G, G.turn, t); G.idle++; G.undo = null; G.last = []; G.idle >= Math.max(4, G.players.length * 2) ? finish(G) : next(G); }
const landLead = (G, k) => { const p = G.players.map((_, s) => (G.lands[k] || {})[s] || 0), m = Math.max(...p); return m && p.filter(x => x === m).length === 1 ? p.indexOf(m) : -1; };
function finish(G) {
  if (G.lands) for (const k in root.Wordlore.LANDS) { const s = landLead(G, k); if (s >= 0) { G.players[s].score += LANDBONUS; log(G, s, 'won ' + root.Wordlore.LANDS[k] + ', +' + LANDBONUS, 0, 'land'); } }
  G.phase = 'over'; G.undo = null; G.dbl = false; const coop = G.opt.mode === 'coop', out = G.players.findIndex(p => !p.rack.length); let left = 0;
  if (!coop) { for (const p of G.players) { const v = p.rack.reduce((a, l) => a + G.val[l], 0); p.score -= v; left += v; } if (out >= 0) G.players[out].score += left; }
  if (coop) G.won = sum(G) >= G.target ? G.players.map((_, i) => i) : [];
  else { const t = G.players.map((_, s) => total(G, team(G, s))), m = Math.max(...t); G.won = t.flatMap((x, s) => x === m ? [s] : []); G.draw = new Set(G.won.map(s => team(G, s))).size > 1; }
}
// Every change to a game goes through here. Returns an error text, or '' when it worked.
function act(G, s, a, D) {
  const p = G.players[s];
  if (a.k === 'bot') { G.players[a.s].bot = a.on ? 'medium' : ''; return ''; }
  if (G.phase === 'over') return 'The game is over';
  if (s !== G.turn) return 'It is not your turn';
  if (G.phase === 'hand') {
    if (a.k === 'ready') { G.note = ''; G.undo = null; if (G.ending) finish(G); else G.phase = 'play'; return ''; }
    if (a.k === 'challenge' && G.undo) {
      const u = G.undo; G.undo = null;
      if (u.bad.length) {
        const b = JSON.parse(u.before); b.players.forEach((q, i) => { G.players[i].score = q.score; G.players[i].rack = q.rack; }); G.bag = shuffle(b.bag); G.board = b.board; G.last = b.last; G.lands = b.lands; G.idle = b.idle + 1; G.ending = false;
        G.hist[G.hist.length - 1].lost = true; log(G, u.by, 'lost ' + u.bad.join(', ') + ' to a challenge', 0, 'lost'); log(G, s, 'won a challenge', 0, 'caught');
        G.note = u.bad.join(', ') + (u.bad.length > 1 ? ' are' : ' is') + ' not in the dictionary. The play was taken back.'; if (G.idle >= Math.max(4, G.players.length * 2)) finish(G);
      } else { log(G, s, 'challenge failed'); if (G.ending) finish(G); else { next(G); G.note = 'All the words were good, so the challenge cost a turn.'; } }
      return '';
    }
    return 'Not now';
  }
  if (a.k === 'timeout') { keep(G, s, [], null); skip(G, 'ran out of time'); return ''; }
  if (a.k === 'pass') { keep(G, s, [], null); skip(G, 'passed'); return ''; }
  if (a.k === 'swap') {
    const r = [...new Set(a.r)].filter(i => i >= 0 && i < p.rack.length); if (!r.length || r.length > G.bag.length) return 'Not enough tiles in the bag';
    keep(G, s, [], null); const back = r.map(i => p.rack[i]); p.rack = p.rack.filter((_, i) => !r.includes(i)); draw(G, p); G.bag.push(...back); shuffle(G.bag);
    skip(G, 'swapped ' + r.length + (r.length > 1 ? ' tiles' : ' tile')); return '';
  }
  if (a.k === 'hint') { if (G.opt.kids) return ''; if (!(p.hints > 0)) return 'You have no hints left'; p.hints--; return ''; }
  if (a.k === 'guess') {
    if (!G.theme || p.guessed) return 'You have already guessed'; p.guessed = true; const hit = a.t === G.theme;
    if (hit) p.score += GUESS; log(G, s, hit ? 'guessed the hidden theme, ' + root.Wordlore.THEMES[G.theme][0].toLowerCase() + ', +' + GUESS : 'guessed the wrong theme', 0, hit ? 'guessed' : 'missed'); return '';
  }
  if (a.k === 'trick') {
    if (!p.boss || G.tricked === G.turnNo) return 'Not now'; G.tricked = G.turnNo; const q = G.players[(s + 1) % G.players.length];
    if (a.p === 'steal' && q.rack.length && p.rack.length) { const v = l => l === '_' ? 7 : G.val[l], hi = q.rack.reduce((b, l, i) => v(l) > v(q.rack[b]) ? i : b, 0), lo = p.rack.reduce((b, l, i) => v(l) < v(p.rack[b]) ? i : b, 0); const got = q.rack[hi]; q.rack[hi] = p.rack[lo]; p.rack[lo] = got; log(G, s, 'snatched your ' + (got === '_' ? 'blank' : got), 0, 'steal'); }
    else if (a.p === 'freeze' && a.i >= 0 && !G.board[a.i]) { G.frozen = { i: a.i, until: G.turnNo + G.players.length }; log(G, s, 'froze a square', 0, 'freeze'); }
    else if (a.p === 'double') { G.dbl = true; log(G, s, 'doubled the turn', 0, 'power'); } return '';
  }
  if (a.k === 'power') {
    let thrown = null;
    if (!p.power) return 'You have used your power tile';
    if (a.p === 'double') G.dbl = true;
    else if (a.p === 'freeze') { if (G.board[a.i] || G.bon[a.i] === '#' || (G.starts || G.board.every(x => !x)) && openStars(G).includes(a.i)) return 'Choose an empty square, but not the opening star'; G.frozen = { i: a.i, until: G.turnNo + G.players.length }; }
    else if (a.p === 'steal') {
      const q = G.players[a.to]; if (!q || team(G, a.to) === team(G, s) || !q.rack.length || !p.rack[a.r]) return 'Choose another player';
      const j = Math.random() * q.rack.length | 0; thrown = { to: a.to, l: p.rack[a.r] }; [p.rack[a.r], q.rack[j]] = [q.rack[j], p.rack[a.r]];
    } else return 'Unknown power';
    p.power = false; log(G, s, a.p === 'double' ? 'doubled this turn' : a.p === 'freeze' ? 'froze a square' : 'threw a letter to ' + G.players[a.to].name, 0, 'power'); if (thrown) G.log[G.log.length - 1].th = thrown; return '';
  }
  if (a.k === 'play') {
    const seen = new Set, put = [];
    for (const t of a.t) { const l = p.rack[t.r]; if (!l || seen.has(t.r) || l === '_' && !/^[A-Z]$/.test(t.as || '')) return 'Those tiles are not on your rack'; seen.add(t.r); put.push({ i: t.i, l: l === '_' ? t.as : l, b: l === '_' }); }
    const c = check(G, put, D); if (!c) return 'Place some tiles first'; if (c.issue) return c.issue;
    if (c.bad.length && G.opt.check !== 'challenge') return c.bad.map(x => x.w).join(', ') + ' not in the dictionary';
    const before = G.opt.check === 'challenge' ? JSON.stringify({ players: G.players.map(q => ({ score: q.score, rack: q.rack })), bag: G.bag, board: G.board, last: G.last, idle: G.idle, lands: G.lands }) : '';
    keep(G, s, put, c);
    for (const t of put) { const w = c.words.find(x => x.cells.includes(t.i)); G.board[t.i] = { l: t.l, v: t.b ? 0 : G.val[t.l], g: w ? w.g : 0, s }; }
    p.rack = p.rack.filter((_, i) => !seen.has(i)); p.score += c.pts; draw(G, p); G.last = put.map(t => t.i); G.idle = 0; G.note = '';
    const fits = G.theme ? c.words.filter(x => x.good && root.Wordlore.themes[G.theme].has(x.w.toLowerCase())).length : 0; p.score += fits * THEME;
    log(G, s, c.words.map(x => x.w).join(', ') + (c.bridge ? ', language bridge' : '') + (c.dbl ? ', doubled' : '') + (c.words.some(x => x.cat) ? ', category word' : '') + (c.local.length ? ', local word' : '') + (fits ? ', fits the hidden theme' : ''), c.pts + fits * THEME, c.bridge ? 'bridge' : 'play', c.words.map(x => ({ w: x.w, p: x.pts, g: x.g })));
    if (G.lands) { const cn = {}; c.words[0].cells.forEach(i => { const k = root.Wordlore.WORLD[i / G.n | 0][i % G.n]; if (k > 0) cn[k] = (cn[k] || 0) + 1; }); const k = Object.keys(cn).sort((a, b) => cn[b] - cn[a])[0]; const pc = {}; put.forEach(t => { const w = root.Wordlore.placeAt(t.i % G.n, t.i / G.n | 0); pc[w] = (pc[w] || 0) + 1; }); G.log[G.log.length - 1].t += ', in ' + Object.keys(pc).sort((a, b) => pc[b] - pc[a])[0];
      if (k) { const o = G.lands[k] = G.lands[k] || {}; o[s] = (o[s] || 0) + c.pts; } }
    G.undo = before ? { before, by: s, bad: c.bad.map(x => x.w) } : null;
    if (G.opt.daily) { G.phase = 'over'; G.won = []; return ''; }
    if (G.target && !G.opt.full && sum(G) >= G.target && !G.undo) { finish(G); return ''; }
    if (!p.rack.length) { if (!G.undo) { finish(G); return ''; } G.ending = true; }
    next(G); return '';
  }
  return 'Unknown move';
}
const keep = (G, s, put, c) => { const f = frozenAt(G); G.hist.push({ s, rack: [...G.players[s].rack], put: put.map(t => ({ i: t.i, l: t.l, b: t.b })), pts: c ? c.pts : 0, w: c ? c.words.map(x => x.w) : [], g: c ? c.words[0].g : 0, dbl: G.dbl, fz: f, all: !!(c && c.all), bridge: !!(c && c.bridge) }); };
// What one phone may see: other racks, the bag and the words under challenge stay secret
function view(G, seat) {
  const o = G.phase === 'over', V = JSON.parse(JSON.stringify(G)); V.bagN = G.bag.length; V.bag = [];
  if (!o) { V.players.forEach((p, i) => { p.n = p.rack.length; if (i !== seat) p.rack = p.rack.map(() => '?'); }); V.hist = []; }
  if (!o && V.theme) V.theme = 'secret'; V.log.forEach(l => { if (l.th && l.th.to !== seat && l.s !== seat) delete l.th.l; });
  if (V.undo) V.undo = { by: V.undo.by }; return V;
}
/* ---------- computer players ---------- */
function bot(G, D) {
  const s = G.turn, p = G.players[s], lv = p.bot;
  if (G.phase === 'hand') return G.undo && G.undo.bad.length && Math.random() < { easy: .35, medium: .75, hard: 1 }[lv] ? { k: 'challenge' } : { k: 'ready' };
  if (p.boss && G.tricked !== G.turnNo) {
    const own = G.turnNo / G.players.length | 0, q = G.players[(s + 1) % G.players.length], k = { hyena: own % 3 === 1 ? 'steal' : '', tortoise: own % 2 === 1 ? 'freeze' : '', leopard: [own % 5 === 4 ? 'double' : '', 'steal', 'freeze'][own % 3] }[p.boss];
    if (k === 'steal') return { k: 'trick', p: k }; if (k === 'double') return { k: 'trick', p: k };
    if (k === 'freeze') { const b = best(G, q.rack, D, 'medium'); if (b) { const t = b.put.find(x => 'DT'.includes(G.bon[x.i])) || b.put[0]; if (!(t.i === G.start && G.board.every(x => !x))) return { k: 'trick', p: k, i: t.i }; } }
  }
  let m = moves(G, p.rack, D.trie(G.opt, lv), D);
  if (!m.length && lv !== 'hard') m = moves(G, p.rack, D.trie(G.opt, 'hard'), D).slice(-5);
  if (!m.length) return G.bag.length >= 3 ? { k: 'swap', r: p.rack.map((_, i) => i).slice(0, Math.min(5, G.bag.length)) } : { k: 'pass' };
  if (p.power && !G.dbl && lv !== 'easy' && m[0].pts >= 24) return { k: 'power', p: 'double' };
  const pick = lv === 'hard' ? m[0] : lv === 'medium' ? m[Math.random() * Math.min(4, m.length) | 0] : m[(.08 + Math.random() * .4) * m.length | 0];
  const free = p.rack.map((l, r) => ({ l, r }));
  return { k: 'play', t: pick.put.map(t => { const j = free.findIndex(x => x.l === (t.b ? '_' : t.l)); return { r: free.splice(j, 1)[0].r, i: t.i, as: t.l }; }) };
}
/* ---------- daily puzzle and replay ---------- */
function daily(date, lang, D) {
  for (let k = 0; ; k++) {
    const seed = 'wordlay ' + date + lang + k, r = rng(seed), G = newGame({ lang, shape: 'fresh', mode: 'solo', check: 'live', daily: date }, [{ name: 'You' }], seed);
    G.gid = 'daily'; let bag = shuffle(tiles(lang).set.filter(l => l !== '_'), r), ok = true;
    for (let t = 0; t < 5 && ok; t++) {
      const rk = bag.splice(0, 7), m = moves(G, rk, D.trie(G.opt, 'easy'), D, 60).filter(x => x.put.length > 2); if (!m.length) { ok = false; break; }
      const pick = m[r() * Math.min(12, m.length) | 0], c = check(G, pick.put, D); pick.put.forEach(x => { G.board[x.i] = { l: x.l, v: G.val[x.l], g: c.words.find(w => w.cells.includes(x.i)).g }; rk.splice(rk.indexOf(x.l), 1); }); bag.push(...rk);
    }
    if (!ok) continue;
    for (let t = 0; t < 12; t++) { shuffle(bag, r); const rk = bag.slice(0, 7), v = rk.filter(l => 'AEIOUY'.includes(l)).length; if (v < 2 || v > 4) continue; const b = best(G, rk, D); if (b && b.pts >= 26 && b.put.length < 7) { G.players[0].rack = rk; G.bag = []; G.phase = 'play'; G.top = b; return G; } }
  }
}
function* replaySteps(G, D) { // the best play that was possible at each turn
  const R = { ...G, board: Array(G.board.length).fill(null), turnNo: 0 };
  for (const h of G.hist) {
    R.dbl = h.dbl; R.frozen = h.fz >= 0 ? { i: h.fz, until: 1 } : null; yield best(R, h.rack, D);
    if (!h.lost) h.put.forEach(t => R.board[t.i] = { l: t.l, v: t.b ? 0 : G.val[t.l], g: h.g });
  }
}
const replay = (G, D) => [...replaySteps(G, D)];
root.Engine = { rng, shuffle, layout, tiles, makeDict, check, moves, best, newGame, act, view, bot, daily, replay, replaySteps, landLead, team, total, sum, frozenAt, openStars, FULL_RACK, BRIDGE, LOCAL, THEME, GUESS, LANDBONUS };
if (typeof WorkerGlobalScope !== 'undefined' && root instanceof WorkerGlobalScope) {
  let D; root.onmessage = e => { const { id, fn, a } = e.data; let r = null, err = '';
    try { if (fn === 'dict') D = makeDict(a[0]); else r = root.Engine[fn](...a, D); } catch (x) { err = String(x); } root.postMessage({ id, r, err }); };
}
})(typeof self !== 'undefined' ? self : globalThis);
