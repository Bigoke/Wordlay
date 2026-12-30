/* Wordlay extras: rules guide, statistics, word collection, badges, replay, share picture, settings. */
'use strict';
/* ---------- settings ---------- */
function settings() {
  const sw = (k, t) => `<button class="sw" data-t="${k}" aria-pressed="${!!me[k]}"><span>${t}</span><i></i></button>`;
  const col = { '': ['#d8cff0', '#cdeedd', '#f9bccb'], jacaranda: ['#cdbdf0', '#d6edcb', '#f3b3da'], karoo: ['#f6d2bd', '#fbdf9f', '#f2ada2'], cape: ['#b9e0e6', '#ffe6b3', '#fbc0b4'], sunflower: ['#f7e3a1', '#d5ebc4', '#fcd2a4'], season: ['#cdbdf0', '#b9e0e6', '#f7e3a1'] };
  pop(`<h2>Settings</h2><h3>App language</h3><div class="seg" data-nt><button data-ui="en" aria-pressed="${I18n.lang === 'en'}">English</button><button data-ui="af" aria-pressed="${I18n.lang === 'af'}">Afrikaans</button></div><h3>Colours</h3><div class="looks">${Object.keys(LOOKS).map(l => `<button data-l="${l}" aria-pressed="${me.look === l}"><span>${col[l].map(c => `<i style="background:${c}"></i>`).join('')}</span>${LOOKS[l]}</button>`).join('')}</div>${sw('sound', 'Sound')}${sw('buzz', 'Vibration')}
  <p class="note">English meanings: WordNet 3.0, copyright 2006 Princeton University. Afrikaans spelling list: Hunspell af_ZA, copyright Kris van der Merwe and the Translate.org.za team, LGPL 2.1. Afrikaans meanings: FreeDict, GPL 2. Common words: wordfreq and OpenSubtitles, CC BY-SA 4.0.</p>
  <div class="studio" style="margin:0;padding:0"><svg viewBox="0 0 108 108" aria-hidden="true"><use href="#i-studio"/></svg><span>Houtenhuiz Development Studio<br>info@houtenhuiz.co.za</span></div><button class="main" data-shut>Done</button>`,
    d => { if (d.ui) setUi(d.ui); if (d.l != null) { me.look = d.l; applyLook(); } if (d.t) { me[d.t] = !me[d.t]; if (d.t === 'buzz') buzz(40); else feel.tap(); } saveMe(); settings(); });
}
$('setB').onclick = settings;

/* ---------- keeping score over time ---------- */
const blank = () => ({ games: [], words: {}, days: {}, badges: {}, tot: { plays: 0, pts: 0, bridges: 0, sevens: 0, caught: 0, near: 0 } });
const stats = () => Object.assign(blank(), load('stats', {}));
const rare = w => { const r = Math.min(...['en', 'af'].map(l => ranks[l] && ranks[l].has(w) ? ranks[l].get(w) * (l === 'af' ? 2.5 : 1) : 1e6)); return r < 5000 ? 0 : r < 1e6 ? 1 : 2; };
const RARE = ['Common', 'Uncommon', 'Rare'];
const dayRun = T => { let n = 0, d = new Date; const has = x => ['en', 'af', 'mix'].some(l => T.days[today(x) + '|' + l]); if (!has(d)) d.setDate(d.getDate() - 1); while (has(d)) { n++; d.setDate(d.getDate() - 1); } return n; };
const winRun = T => { let best = 0, n = 0; for (const g of T.games) { if (g.mode === 'coop' && g.seats === 1) continue; n = g.win === 1 ? n + 1 : 0; best = Math.max(best, n); } return { now: n, best }; };
const BADGES = [
  ['first', 'First game', 'Finish a game', T => T.games.length > 0], ['w50', 'Word collector', 'Collect 50 words', T => Object.keys(T.words).length >= 50], ['w250', 'Walking dictionary', 'Collect 250 words', T => Object.keys(T.words).length >= 250],
  ['rare', 'Rare finds', 'Play 10 rare words', T => Object.keys(T.words).filter(w => rare(w) === 2).length >= 10], ['long', 'Long shot', 'Play a word of 8 letters or more', T => Object.keys(T.words).some(w => w.length > 7)], ['seven', 'Clean sweep', 'Use all seven tiles in one turn', T => T.tot.sevens > 0],
  ['big', 'Forty up', 'Score 40 or more in one turn', T => T.games.some(g => g.best.p >= 40)], ['bridge', 'Bridge builder', 'Link English and Afrikaans 5 times', T => T.tot.bridges >= 5], ['noU', 'No U needed', 'Play a Q without a U', T => Object.keys(T.words).some(w => /q(?!u)/.test(w))],
  ['caught', 'Bluff caught', 'Win a challenge', T => T.tot.caught > 0], ['leopard', 'Leopard tamer', 'Beat the hard computer', T => T.games.some(g => g.win === 1 && g.bots.includes('hard') && g.mode === 'solo')], ['near', 'Side by side', 'Finish a phone-to-phone game', T => T.tot.near > 0],
  ['day7', 'Seven sunrises', 'Daily puzzle 7 days in a row', T => dayRun(T) >= 7], ['perfect', 'Perfect play', 'Match the best daily score', T => Object.values(T.days).some(d => d.s >= d.b)], ['world', 'Around the world', 'Finish a world map game', T => T.tot.world > 0], ['cat', 'On topic', 'Play 25 category words', T => T.tot.cats >= 25],
  ['live', 'Word wizard', 'Find 10 living words', () => Object.keys(load('living', {})).length >= 10], ['north', 'All the way north', 'Reach the end of the journey', () => Wordlore.TOWNS.every(t => load('journey', {})[t.id])],
  ['az', 'A to Z', 'Collect words starting with 20 different letters', T => new Set(Object.keys(T.words).map(w => w[0])).size >= 20]
];
function finished() {
  const G = S.G, T = stats(), had = new Set(Object.keys(T.badges)), add = (w, p, g) => { w = w.toLowerCase(); const o = T.words[w]; T.words[w] = o ? [o[0] + 1, Math.max(o[1], p), o[2], o[3]] : [1, p, today(), g]; };
  let s = S.role === 'local' ? G.players.findIndex(p => p.id === me.id) : S.seat; if (s < 0) s = S.seat == null ? 0 : S.seat;
  const plays = G.log.filter((l, i) => l.s === s && l.w.length && !(G.hist.length && G.hist.filter(h => h.w.length)[G.log.filter((x, j) => j < i && x.w.length).length] || {}).lost);
  plays.forEach(l => l.w.forEach(x => add(x.w, x.p, x.g)));
  if (G.opt.daily) { const k = G.opt.daily + '|' + G.opt.lang; if (!T.days[k]) T.days[k] = { s: G.players[0].score, b: G.top.pts, w: plays[0] ? plays[0].w[0].w : '' }; }
  else if (!G.opt.turns) {
    const best = plays.reduce((a, l) => l.p > a.p ? { w: l.w.length ? l.w.reduce((x, y) => y.p > x.p ? y : x).w : '', p: l.p } : a, { w: '', p: 0 });
    T.games.push({ d: today(), lang: G.opt.lang, mode: G.opt.mode, seats: G.players.length, score: G.players[s].score, win: G.won.includes(s) ? G.draw ? .5 : 1 : 0, n: plays.length, pts: plays.reduce((a, l) => a + l.p, 0), best, vs: G.players.map((p, i) => i === s || G.opt.mode !== 'solo' ? '' : p.name).filter(Boolean), bots: G.players.map(p => p.bot).filter(Boolean), near: S.role !== 'local' ? 1 : 0 });
    T.games = T.games.slice(-400); T.tot.plays += plays.length; T.tot.pts += plays.reduce((a, l) => a + l.p, 0); T.tot.near += S.role !== 'local' ? 1 : 0; T.tot.caught += G.log.filter(l => l.s === s && l.k === 'caught').length;
    if (G.lands) T.tot.world = (T.tot.world || 0) + 1;
    if (G.won.includes(s) && !G.draw) feel.win();
  }
  T.tot.cats = (T.tot.cats || 0) + plays.filter(l => /category word/.test(l.t)).length; T.tot.bridges += plays.filter(l => l.k === 'bridge').length; T.tot.sevens += G.hist.filter(h => h.s === s && h.all && !h.lost).length;
  BADGES.forEach(b => { if (!T.badges[b[0]] && b[3](T)) T.badges[b[0]] = today(); }); S.badges = BADGES.filter(b => T.badges[b[0]] && !had.has(b[0])).map(b => ({ n: b[1] })); store('stats', T);
  window.onOver && !G.opt.daily && onOver(G, s);
  if (!G.opt.daily && !G.opt.turns && G.hist.length) setTimeout(async () => { // how much of the best possible score did you find?
    await bestOf(G); const mineH = G.hist.map((h, i) => [h, G.bestMoves[i]]).filter(([h, b]) => h.s === s && b), t = stats(), g = t.games[t.games.length - 1]; if (g && mineH.length) { g.eff = Math.round(100 * mineH.reduce((a, [h]) => a + (h.lost ? 0 : h.pts), 0) / mineH.reduce((a, [, b]) => a + b.pts, 0)); store('stats', t); }
  }, 60);
}
window.finished = finished;

/* ---------- statistics page ---------- */
const head = t => `<div class="bar"><button class="icon" data-go="home" aria-label="Back">${ic('back')}</button><h2>${t}</h2></div>`;
let wsort = 'new';
enter.stats = () => {
  const T = stats(), G = T.games, W = Object.entries(T.words), D7 = Object.keys(T.days), P = $('statsP');
  if (!G.length && !D7.length) { P.innerHTML = head('My stats') + `<div class="board mini" style="--n:5;background:var(--board);border-radius:20px;margin:0 auto">${mini(['.....', '..F..', '.WIN.', '..R..', '..S..'].join('/'))}</div><p style="text-align:center;font-size:18px">Finish a game or a daily puzzle and your numbers, best words and badges appear here.</p><button class="main" data-go="setup">Play a game</button>`; return; }
  const vs = G.filter(g => g.mode !== 'coop'), wins = vs.filter(g => g.win === 1).length, run = winRun(T), top = G.reduce((a, g) => g.score > a ? g.score : a, 0), bw = G.reduce((a, g) => g.best.p > a.p ? g.best : a, { w: '', p: 0 }), long = W.reduce((a, [w]) => w.length > a.length ? w : a, ''), effs = G.filter(g => g.eff != null).slice(-20), eff = effs.length ? Math.round(effs.reduce((a, g) => a + g.eff, 0) / effs.length) : null;
  const nums = [[G.length, 'games finished'], [vs.length ? Math.round(wins / vs.length * 100) + '%' : '0%', `won, ${wins} of ${vs.length}`], [run.now, `wins in a row, best ${run.best}`], [G.length ? Math.round(G.reduce((a, g) => a + g.score, 0) / G.length) : 0, `average score, best ${top}`], [T.tot.plays ? (T.tot.pts / T.tot.plays).toFixed(1).replace('.', ',') : 0, 'points per turn'], [T.tot.sevens, 'times all seven tiles used']];
  const lens = {}; W.forEach(([w, v]) => { const k = Math.min(8, w.length); lens[k] = (lens[k] || 0) + v[0]; }); const lm = Math.max(1, ...Object.values(lens));
  const riv = {}; G.forEach(g => g.vs.forEach(n => { const r = riv[n] = riv[n] || [0, 0]; r[0]++; if (g.win === 1) r[1]++; })); const rv = Object.entries(riv).sort((a, b) => b[1][0] - a[1][0]).slice(0, 6);
  const rc = [0, 0, 0]; W.forEach(([w]) => rc[rare(w)]++);
  const cal = [...Array(28)].map((_, i) => { const d = new Date; d.setDate(d.getDate() - 27 + i); const k = today(d), r = ['en', 'af', 'mix'].map(l => T.days[k + '|' + l]).filter(Boolean).sort((a, b) => b.s / b.b - a.s / a.b)[0], q = r ? r.s / r.b : 0; return `<i style="${r ? `background:color-mix(in srgb,var(--T) ${Math.round(q * 100)}%,var(--on));color:var(--ink);font-weight:700` : ''}" title="${nice(k)}" aria-label="${nice(k)}${r ? ', ' + r.s + ' of ' + r.b : ', not played'}">${r ? Math.round(q * 100) + '%' : d.getDate()}</i>`; }).join('');
  P.innerHTML = head('My stats') + (G.length ? `<div class="nums">${nums.map(([a, b]) => `<div><b>${a}</b><span class="note">${b}</span></div>`).join('')}</div>
  <div class="group"><h3>Records</h3><div class="nums">${bw.w ? `<div><b class="w">${esc(bw.w)}</b><span class="note">best turn, ${plural(bw.p, 'point')}</span></div>` : ''}${long ? `<div><b class="w">${esc(long.toUpperCase())}</b><span class="note">longest word, ${long.length} letters</span></div>` : ''}</div></div>
  ${eff != null ? `<div class="group"><h3>You find ${eff}% of the points on offer</h3><div style="height:22px;border-radius:8px;background:var(--soft)"><div style="height:22px;border-radius:8px;background:var(--main);width:${Math.min(100, eff)}%"></div></div><p class="note">Your plays compared with the best possible play each turn, over ${effs.length > 1 ? 'your last ' + effs.length + ' games' : 'your last game'}.</p></div>` : ''}
  ${G.length > 1 ? `<div class="group"><h3>Score, last ${Math.min(20, G.length)} games</h3><svg id="line" role="img" aria-label="Score per game"></svg></div>` : ''}` : '')
    + `<div class="group"><h3>Daily puzzle, last 28 days</h3><div class="cal">${cal}</div><p class="note">${plural(dayRun(T), 'day')} in a row. Each square shows how close you came to the best play.</p></div>`
    + (W.length ? `<div class="group"><h3>Word lengths you play</h3>${[2, 3, 4, 5, 6, 7, 8].filter(k => lens[k]).map(k => `<div class="hbar"><span>${k}${k === 8 ? ' or more' : ' letters'}</span><i style="width:${lens[k] / lm * 100}%"></i><span>${lens[k]}</span></div>`).join('')}</div>` : '')
    + (rv.length ? `<div class="group"><h3>Against others</h3>${rv.map(([n, r]) => `<div class="hbar"><span style="overflow:hidden;text-overflow:ellipsis">${esc(n)}</span><i style="width:${Math.max(3, r[1] / r[0] * 100)}%"></i><span>${r[1]} / ${r[0]}</span></div>`).join('')}<p class="note">Games you won out of games played.</p></div>` : '')
    + `<div class="group"><h3>Badges, ${Object.keys(T.badges).length} of ${BADGES.length}</h3><ul class="badges">${BADGES.map(b => `<li class="${T.badges[b[0]] ? 'got' : ''}"><b>${b[1]}</b>${T.badges[b[0]] ? nice(T.badges[b[0]]) : b[2]}</li>`).join('')}</ul></div>`
    + (() => { const o = load('living', {}), f = Object.keys(o), all = Object.keys(Wordlore.live).length, left = Object.keys(Wordlore.LIVING).filter(k => !Wordlore.L(Wordlore.LIVING[k]).some(w => o[w])), clue = { rain: 'bad weather', storm: 'loud weather', snow: 'winter', fire: 'something hot', smoke: 'a weekend meal outside', wind: 'moving air', stars: 'the dark', sun: 'good weather', love: 'feelings', party: 'celebrating', water: 'the coast', bloom: 'a garden', leaf: 'a forest', roar: 'big cats', gold: 'treasure', music: 'sound you enjoy', jump: 'animals that hop', shake: 'very big things', ghost: 'things that scare you', bee: 'small things that fly', rainbow: 'after the rain', rocket: 'speed' }[left[(new Date).getDate() % Math.max(1, left.length)]]; return `<div class="group"><h3>Living words, ${f.length} of ${all}</h3><p class="note">Some words do something special when you play them.${clue ? ` Clue for today: ${clue}.` : ''}</p>${f.length ? `<div class="found">${f.map(w => `<button data-w="${w}">${w}</button>`).join('')}</div>` : ''}</div>`; })()
    + `<div class="group"><h3>Word collection, ${plural(W.length, 'word')}</h3><p class="note">${rc.map((n, i) => n + ' ' + RARE[i].toLowerCase()).join(', ')}. Tap a word for its meaning.</p><div class="seg">${Object.entries({ new: 'Newest', pts: 'Points', rare: 'Rarest', az: 'A to Z' }).map(([k, v]) => `<button data-s="${k}" aria-pressed="${wsort === k}">${v}</button>`).join('')}</div><div class="chips" id="coll"></div></div>`;
  coll(W); drawLine(G);
};
function coll(W) { const f = { new: (a, b) => b[1][2] < a[1][2] ? -1 : 1, pts: (a, b) => b[1][1] - a[1][1], rare: (a, b) => rare(b[0]) - rare(a[0]) || b[0].length - a[0].length, az: (a, b) => a[0] < b[0] ? -1 : 1 }[wsort], c = ['', 'var(--t)', 'var(--T)']; $('coll').innerHTML = [...W].sort(f).slice(0, 120).map(([w, v]) => `<button data-w="${w}" style="background:${c[rare(w)]}">${w} ${v[1]}</button>`).join('') + (W.length > 120 ? `<p class="note" style="width:100%">Showing 120 of ${W.length}. Change the order to see others.</p>` : ''); }
$('statsP').addEventListener('click', e => { const d = e.target.dataset; if (d.w) openDict(d.w); if (d.s) { wsort = d.s; e.target.parentNode.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b === e.target)); coll(Object.entries(stats().words)); } });
function drawLine(G) {
  const s = $('line'); if (!s) return; const g = G.slice(-20), w = s.clientWidth, h = 150, m = Math.max(50, ...g.map(x => x.score)), X = i => 34 + i * (w - 52) / Math.max(1, g.length - 1), Y = v => 128 - Math.max(0, v) / m * 104, last = g.length - 1; s.setAttribute('viewBox', `0 0 ${w} ${h}`);
  s.innerHTML = [0, Math.round(m / 2), m].map(v => `<line x1="34" x2="${w - 8}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--soft)" stroke-width="2"/><text x="28" y="${Y(v) + 4}" text-anchor="end" font-size="13" fill="var(--mute)">${v}</text>`).join('') + `<polyline fill="none" stroke="var(--line)" stroke-width="2.5" stroke-linejoin="round" points="${g.map((x, i) => X(i) + ',' + Y(x.score)).join(' ')}"/>` + g.map((x, i) => `<circle cx="${X(i)}" cy="${Y(x.score)}" r="${i === last ? 5.5 : 4}" fill="${x.win === 1 ? 'var(--line)' : 'var(--bg)'}" stroke="var(--line)" stroke-width="2.5"/>`).join('') + `<text x="34" y="147" font-size="13" fill="var(--mute)">Filled dots are wins</text>`;
}

/* ---------- best-move replay ---------- */
let R = null;
window.openReplay = async G => { if (window.Live) Live.stop(); if (!G.hist.length) return tell('No moves to replay'); if (!await thinking(G)) return; const keep = S; R = { G, i: 0, best: false }; go('replay'); S = keep; };
enter.replay = () => {
  const { G, i } = R, V = { ...G, board: Array(G.n * G.n).fill(null), last: [] }, h = G.hist[i], b = G.bestMoves[i]; G.hist.slice(0, i).forEach(x => x.lost || x.put.forEach(t => V.board[t.i] = { l: t.l, v: t.b ? 0 : G.val[t.l] }));
  const show = R.best && b ? b.put : h.put; show.forEach(t => V.board[t.i] = { l: t.l, v: t.b ? 0 : G.val[t.l] }); const gap = b ? b.pts - h.pts : 0;
  $('replayP').innerHTML = `<div class="bar"><button class="icon" data-q="out" aria-label="Back">${ic('back')}</button><h2>Best-move replay</h2></div><div ${G.lands ? 'class="pan"' : ''} style="background:var(--board);margin:0 -16px;${G.lands ? '' : 'display:grid;place-items:center'}"><div class="board${G.lands ? ' wideb' : ''}" style="--n:${G.n};--rows:${G.bon.length / G.n};${G.lands ? '' : 'width:min(100%,460px)'}">${boardHtml(V, { last: show.map(t => t.i), ice: h.fz, fx: 'pop' })}</div></div>
  <div class="step"><button data-q="-1" ${i ? '' : 'disabled'} aria-label="Previous turn">${ic('back')}</button><b>Turn ${i + 1} of ${G.hist.length}: ${esc(G.players[h.s].name)}</b><button data-q="1" ${i < G.hist.length - 1 ? '' : 'disabled'} aria-label="Next turn"><svg width="24" height="24" style="transform:scaleX(-1)"><use href="#i-back"/></svg></button></div>
  <p style="text-align:center;letter-spacing:.14em;font-weight:800">${h.rack.map(l => l === '_' ? '▢' : l).join('')}</p>
  <div class="two"><button data-q="mine" aria-pressed="${!R.best}" style="min-height:64px">Played<br>${h.w.length ? esc(h.w[0]) + ' ' + h.pts : 'no word'}</button><button data-q="best" aria-pressed="${R.best}" ${b ? '' : 'disabled'} style="min-height:64px">Best possible<br>${b ? esc(b.words[0]) + ' ' + b.pts : 'nothing'}</button></div>
  <p style="text-align:center">${!b ? 'No word was possible here.' : h.lost ? 'This play was lost to a challenge.' : gap <= 0 ? 'That was the best play on the board.' : `${plural(gap, 'point')} more were possible.`}</p>${b ? `<button data-q="dict">Meaning of ${esc((R.best || !h.w.length ? b.words[0] : h.w[0]).toLowerCase())}</button>` : ''}`;
  const pn = $('replayP').querySelector('.pan'), el = pn && pn.querySelector('.last'); if (el) { pn.scrollLeft = el.offsetLeft - pn.clientWidth / 2; pn.scrollTop = el.offsetTop - pn.clientHeight / 2; }
};
$('replayP').onclick = e => { const b = e.target.closest('[data-q]'); if (!b) return; const q = b.dataset.q; if (q === 'out') { page = 'replay'; if (S) { page = 'game'; go('game'); render(); } else go('home'); return; } if (q === 'dict') { const h = R.G.hist[R.i], m = R.G.bestMoves[R.i]; return openDict(R.best || !h.w.length ? m.words[0] : h.w[0]); } if (q === 'mine') R.best = false; else if (q === 'best') R.best = true; else { R.i += +q; R.best = false; } enter.replay(); };

/* ---------- share picture ---------- */
window.shareCard = async G => {
  try { await document.fonts.load('800 40px Figtree'); } catch (e) { }
  const c = document.createElement('canvas'), x = c.getContext('2d'), st = getComputedStyle(document.documentElement), v = k => st.getPropertyValue('--' + k).trim(); c.width = 1080; c.height = 1350;
  const F = (s, w = 800) => `${w} ${s}px Figtree, system-ui, sans-serif`, rr = (a, b, w, h, r, f) => { x.fillStyle = f; x.beginPath(); x.roundRect ? x.roundRect(a, b, w, h, r) : x.rect(a, b, w, h); x.fill(); }, fitT = (t, s, w) => { do x.font = F(s); while (x.measureText(t).width > w && (s -= 2) > 20); };
  x.fillStyle = v('bg'); x.fillRect(0, 0, 1080, 1350); x.fillStyle = v('board'); x.fillRect(0, 150, 1080, 860); const u = 820 / G.n, dy = (820 - G.bon.length / G.n * u) / 2, hid = !!G.opt.daily; x.textBaseline = 'middle';
  G.bon.forEach((b, i) => { if (b === '#') return; const X = 130 + (i % G.n) * u + 2, Y = 170 + dy + (i / G.n | 0) * u + (G.lands ? .5 : 2), w = u - (G.lands ? 1 : 4), t = G.board[i], sec = hid && t && G.last.includes(i); rr(X, Y, w, w, w * .15, t ? sec ? v('main') : v('tile') : G.lands && /[.~]/.test(b) ? LANDC[Wordlore.WORLD[i / G.n | 0][i % G.n]] : v(b === '.' ? 'cell' : b)); if (t && !sec) { x.fillStyle = v('ink'); x.textAlign = 'center'; x.font = F(w * .6); x.fillText(t.l, X + w / 2, Y + w * .53); if (t.v) { x.font = F(w * .22, 700); x.fillText(t.v, X + w * .84, Y + w * .82); } } });
  x.fillStyle = v('ink'); x.textAlign = 'left'; x.font = F(64); x.fillText('Wordlay', 60, 80); x.textAlign = 'right'; x.font = F(34, 700); x.fillText(nice(G.opt.daily || today()), 1020, 82); x.textAlign = 'center';
  const P = G.players, plays = G.log.filter(l => l.w.length), b = plays.reduce((a, l) => !a || l.p > a.p ? l : a, null);
  const big = tr(hid ? `Daily puzzle: ${P[0].score} of ${G.top.pts}` : G.opt.mode === 'coop' ? `${E.sum(G)} of ${G.target} together` : [...P].sort((a, q) => q.score - a.score).map(p => `${p.name} ${p.score}`).join('   ')); fitT(big, 60, 960); x.fillText(big, 540, 1080);
  const sub = tr(hid ? 'Can you beat me?' : b ? `Best word: ${b.w.reduce((a, q) => q.p > a.p ? q : a).w}, ${plural(b.p, 'point')} by ${b.n}` : ''); fitT(sub, 40, 960); x.fillText(sub, 540, 1160);
  x.save(); x.translate(60, 1235); x.scale(.72, .72); rr(0, 0, 108, 108, 22, '#000'); x.strokeStyle = '#fff'; x.lineWidth = 3; x.lineJoin = 'round'; x.stroke(new Path2D('M28 26H40V82H28ZM68 26H80V82H68ZM40 26L54 48 68 26M40 82L54 60 68 82M40 48H47.5M60.5 48H68M40 60H47.5M60.5 60H68')); x.restore();
  x.fillStyle = v('mute'); x.textAlign = 'left'; x.font = F(30, 700); x.fillText('Houtenhuiz Development Studio', 156, 1275);
  const url = c.toDataURL('image/png'), app = window.WordlayPhone; pop(`<h2>Your picture</h2><img id="pic" src="${url}" alt="The final board with scores">${app ? '<button class="main" data-y="1">Share</button>' : '<p class="note">Press and hold the picture to save or share it.</p>'}<button data-shut>Close</button>`, d => { if (d.y) app.share(url.split(',')[1], tr(hid ? `Wordlay daily puzzle ${nice(G.opt.daily)}: ${P[0].score} of ${G.top.pts}` : 'Our Wordlay game')); });
};

/* ---------- rules guide ---------- */
// little boards: rows split by /, letters are tiles, lower-case d t and * are squares, + marks the next letter as new
function mini(t, bad) {
  const V = { A: 1, B: 4, C: 3, D: 2, E: 1, F: 4, G: 3, H: 3, I: 1, M: 3, N: 1, O: 1, P: 3, R: 1, S: 1, T: 1, U: 2, W: 4 }; let o = '', nw = 0, k = 0;
  for (const c of t) { if (c === '/') continue; if (c === '+') { nw = 1; continue; } if (/[A-Z]/.test(c)) { o += `<span class="tile${nw ? ` new${bad ? ' wrong' : ' last'}` : ''}"${nw ? ` style="animation-delay:${.25 + k++ * .18}s"` : ''}>${face(c, V[c] || 1)}</span>`; } else o += `<span class="${{ d: 'd', t: 't', 2: 'D', 3: 'T' }[c] || ''}">${c === '*' ? STAR : BN[{ 2: 'D', 3: 'T' }[c] || c] || ''}</span>`; nw = 0; } return o;
}
const mb = (rows, n = 5, bad) => `<div class="board mini" style="--n:${n}">${mini(rows, bad)}</div>`;
let step = 0, got = 0;
const RULES = [
  ['Make words that cross', 'You get seven letter tiles. Take turns to place words on the board, like a crossword you build together. The highest score wins.', () => mb('...../..+C../.H+AND/..+T../.....')],
  ['Your first word', 'Try it: tap C, then A, then T. The first word must cover the star in the middle.', () => mb('...../...../' + ['..*..', '.+C*..', '.C+A..', '.CA+T.'][got] + '/...../.....') + `<div class="tray">${[...'CAT'].map((l, i) => `<button class="tile" data-l="${i}" ${i < got ? 'style="visibility:hidden"' : ''}>${face(l, { C: 3, A: 1, T: 1 }[l])}</button>`).join('')}</div>${got === 3 ? '<p style="font-weight:800">CAT! You just played a word.</p>' : ''}`],
  ['Join the words on the board', 'After that, every play must touch a word that is already there. All your tiles go in one line, across or down, without gaps. Here an S makes CATS and starts SUN.', () => mb('...../.CAT+S/....+U/....+N/.....')],
  ['Every new word must be real', 'If your tiles touch other letters, those must make words too. Wordlay checks while you place tiles: ✓ is good, ✕ is not a word. Tap a word to see what it means.', () => mb('...../.CAT./.+D+O+G./...../.....', 5, 1) + '<div class="chips"><button class="good" disabled>✓ DOG</button><button class="poor" disabled>✕ CD</button><button class="poor" disabled>✕ AO</button><button class="poor" disabled>✕ TG</button></div>'],
  ['Counting points', 'Add up the numbers on the tiles. A 2L or 3L square multiplies the letter on it. A 2W or 3W square multiplies the whole word. Each square works only once.', () => mb('...../.+C+A+T./...../.d.t./..2..') + '<div class="sum"><span>C 3</span>+<span>A 1</span>+<span>T 1</span>=<span>5</span></div><div class="sum">On a 2W square: <span>5 × 2 = 10</span></div>'],
  ['Bigger scores', 'These extras make the difference.', () => `<div class="cards"><div><b>All seven tiles in one turn</b>${E.FULL_RACK} extra points</div><div><b>Two words at once</b>You score both of them</div><div><b>Language bridge</b>In a game with both languages, link an English word to an Afrikaans one for ${E.BRIDGE} extra points</div><div><b>The blank tile</b>It can be any letter, but scores nothing itself</div></div>`],
  ['Stuck? No problem', 'Your turn can also be one of these.', () => '<div class="cards"><div><b>Hint</b>See the length and first letter of a good word, then where it goes. You usually get two per game.</div><div><b>Shuffle</b>Mix your tiles to spot a word. It costs nothing.</div><div><b>Swap</b>Trade tiles for new ones, but lose the turn</div><div><b>Pass</b>Skip your turn</div><div><b>Power tile</b>If switched on: double a turn, freeze a square or swap a letter, once per game</div></div>'],
  ['Little surprises', 'Wordlay hides a few things for you to find.', () => '<div class="cards"><div><b>Living words</b>Some words change the whole board when you play them. Which ones? That is the secret.</div><div><b>Hidden theme</b>If switched on, words on a secret topic earn extra points</div><div><b>World map</b>A huge board shaped like the continents, with a starting star on each one</div><div><b>Word category</b>Pick a topic such as movies, and words that fit score double</div><div><b>Journey north</b>Travel from Cape Point to Musina and beat the bosses on the way</div><div><b>Word stories</b>Look up a word like “trek” to see where it comes from</div></div>'],
  ['How it ends', 'The game stops when the bag is empty and someone plays their last tile, or when everyone keeps skipping. Points on tiles left in your hand come off your score.', () => `<div class="cards"><div><b>Zoom</b>Pinch the board or tap it twice</div><div><b>Take back a tile</b>Tap it before you press Play</div><div><b>See what you missed</b>Best-move replay shows the best word for every turn</div></div>`]
];
enter.rules = () => { step = 0; got = 0; rule(); };
function rule() { const r = RULES[step]; $('rT').textContent = r[0]; $('rP').textContent = r[1]; $('stage').innerHTML = r[2](); $('rD').innerHTML = RULES.map((_, i) => `<i class="${i === step ? 'on' : ''}"></i>`).join(''); $('rB').style.visibility = step ? '' : 'hidden'; $('rN').textContent = step < RULES.length - 1 ? 'Next' : 'Play a practice game'; $('rN').disabled = step === RULES.length - 1 && !D; }
$('rB').onclick = () => { step--; got = 0; rule(); };
$('rN').onclick = () => { if (step < RULES.length - 1) { step++; got = 0; return rule(); } if (isFull()) return; begin(E.newGame({ lang: me.opts.lang === 'mix' ? 'en' : me.opts.lang, shape: 'classic', mode: 'solo', check: 'live', kids: true }, [{ name: me.name || tr('You'), id: me.id }, { name: tr(BOTS.easy), bot: 'easy' }]), 'local'); };
$('stage').onclick = e => { const b = e.target.closest('[data-l]'); if (!b) return; if (+b.dataset.l !== got) { feel.no(); return; } got++; got === 3 ? feel.play(10) : feel.tap(); rule(); };

/* ---------- go ---------- */
{
  const hotp = window.claude && window.claude.hot; if (hotp) hotp.snapshot(() => ({ page: page === 'game' && S && S.G.phase !== 'over' && !S.G.opt.daily ? 'game' : 'home' }));
  const start = async d => { await boot(); if (d && d.page === 'game' && D && saved()) $('resume').click(); };
  hotp && hotp.ready ? hotp.ready(start) : start(hotp && hotp.data);
}
