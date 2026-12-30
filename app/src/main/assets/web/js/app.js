/* Wordlay app: screens, playing, dragging, zoom, computer turns, phone-to-phone games, dictionary. */
'use strict';
const $ = i => document.getElementById(i), E = Engine;
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const load = (k, d) => { try { const v = JSON.parse(localStorage.getItem('wordlay-' + k)); return v == null ? d : v; } catch (e) { return d; } };
const store = (k, v) => { try { v == null ? localStorage.removeItem('wordlay-' + k) : localStorage.setItem('wordlay-' + k, JSON.stringify(v)); } catch (e) { } };
const ic = (n, s = 24) => `<svg width="${s}" height="${s}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
const today = (d = new Date) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const nice = d => d.split('-').reverse().join('/');
const me = Object.assign({ id: Math.random().toString(36).slice(2, 10), name: '', look: '', sound: true, buzz: true, names: ['', '', '', ''], bots: ['', 'medium', 'easy', 'hard'], count: 2, opts: {} }, load('me', {}));
me.opts = Object.assign({ lang: 'en', shape: 'classic', mode: 'solo', check: 'live', powers: false, blitz: false, kids: false, theme: false, hints: 2, cat: '', bag: 2 }, me.opts);
const saveMe = () => store('me', me);
function setUi(l) { me.ui = l; saveMe(); I18n.set(l); if (S && page === 'game') { shownCells = null; render(); } }
const BOTS = { easy: 'Meerkat', medium: 'Kudu', hard: 'Leopard' };
const LANGS = { en: 'English', af: 'Afrikaans', mix: 'Both' }, LANGNAME = { en: 'English', af: 'Afrikaans', mix: 'Both languages' };
let D = null, S = null, page = 'home', lobby = null, near = false;

/* ---------- look, sound, touch ---------- */
const LOOKS = { '': 'Lavender', jacaranda: 'Jacaranda', karoo: 'Karoo sunset', cape: 'Cape sea', sunflower: 'Free State', season: 'By season' };
function applyLook() { const m = new Date().getMonth(), l = me.look === 'season' ? m > 7 && m < 11 ? 'jacaranda' : m === 11 || m === 0 ? 'cape' : m < 4 ? 'sunflower' : 'karoo' : me.look; l ? document.documentElement.dataset.look = l : delete document.documentElement.dataset.look; try { window.WordlayPhone && WordlayPhone.tint && WordlayPhone.tint(getComputedStyle(document.documentElement).getPropertyValue('--bg').trim()); } catch (e) { } }
applyLook();
let ac = null;
function tone(f, at = 0, len = .08, vol = .12, type = 'triangle') {
  if (!me.sound) return;
  try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, t); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len); } catch (e) { }
}
function buzz(ms) { if (!me.buzz) return; try { window.WordlayPhone ? WordlayPhone.buzz(ms) : navigator.vibrate && navigator.vibrate(ms); } catch (e) { } }
const feel = {
  tap() { tone(520, 0, .045, .1); tone(210, 0, .05, .14, 'sine'); buzz(12); }, lift() { buzz(8); },
  play(p) { [523, 659, 784].concat(p >= 25 ? [1047, 1319] : []).forEach((f, i) => tone(f, i * .07, .16)); buzz(p >= 25 ? 60 : 25); },
  other() { tone(392, 0, .1, .08); tone(494, .08, .12, .08); }, no() { tone(180, 0, .16, .1, 'sine'); buzz(40); }, win() { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, i * .11, .25)); buzz(120); }
};

/* ---------- pages and pop-ups ---------- */
const PAGES = ['home', 'setup', 'near', 'game', 'rules', 'stats', 'replay', 'journey', 'league', 'games'], enter = {};
function go(p) {
  if (p !== 'game' && page === 'game') { clearTimeout(S && S.timer); window.Live && Live.stop(); }
  if (p === 'home') { if (lobby || S && S.role !== 'local') Net.stop(); lobby = null; near = false; S = null; }
  page = p; PAGES.forEach(x => $(x).hidden = x !== p); scrollTo(0, 0); enter[p] && enter[p]();
  try { window.WordlayPhone && WordlayPhone.awake(p === 'game'); } catch (e) { }
}
let popDo = null;
function pop(html, fn) { popDo = fn; $('pop').innerHTML = html; if (!$('pop').open) $('pop').showModal(); }
const unpop = () => $('pop').open && $('pop').close();
$('pop').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.shut != null) return unpop(); popDo && popDo(b.dataset, b); };
document.addEventListener('click', e => { const b = e.target.closest('[data-go],[data-shut]'); if (!b) return; if (b.dataset.go) go(b.dataset.go); else b.closest('dialog') && b.closest('dialog').open && b.closest('dialog').close(); });
const tell = (t, x = '') => pop(`<h2>${esc(t)}</h2>${x ? `<p>${esc(x)}</p>` : ''}<button class="main" data-shut>OK</button>`);
window.phoneBack = () => { const d = document.querySelector('dialog[open]'); if (d) { if (!(d.id === 'blank')) d.close(); else { S && (S.ask = null); d.close(); } return true; } if (page === 'home') return false; page === 'game' && S && S.G.phase !== 'over' ? leave() : go('home'); return true; };

/* ---------- home ---------- */
$('hero').firstChild.innerHTML = ['..T.d.t', 'WORDLAY', 't.D.T..'].join('').split('').map(c => c === '.' ? '<span></span>' : 'tdTD'.includes(c) && 0 ? '' : `<span class="${c}"></span>`).map((x, i) => i > 6 && i < 14 ? `<span class="tile">${'WORDLAY'[i - 7]}</span>` : x.replace(' class="."', '')).join('');
enter.home = () => {
  const s = saved(), b = $('resume'); b.hidden = !s; $('playB').classList.toggle('main', !s);
  if (s) b.innerHTML = `${ic('play', 30)}<span>Continue game<small data-nt>${esc(s.G.players.map(p => p.name + ' ' + p.score).join(', '))}</small></span>`;
  $('gamesB').hidden = !s; $('gamesB').textContent = `My games, ${games().length} saved`;
  const l = me.opts.lang, r = load('stats', { days: {} }).days[today() + '|' + l]; $('daynote').textContent = r ? `Done today: ${r.s} of ${r.b} points` : 'One board, one chance';
  ['resume', 'gamesB', 'playB', 'dayB', 'dictH'].forEach(i => $(i).disabled = !D);
};
/* saved games: every game is stored under its own key, with a short list on top */
const MAXG = 10, games = () => load('games', []);
function keepGame() {
  const G = S.G, l = games(), k = l.findIndex(g => g.id === G.gid); if (G.phase === 'over') return dropGame(G.gid);
  const m = k < 0 ? { id: G.gid, name: '' } : l.splice(k, 1)[0]; m.at = Date.now(); store('game-' + G.gid, { G, role: S.role, seat: S.seat, bk: S.bk }); store('games', [m, ...l]);
}
function dropGame(id) { store('game-' + id, null); store('games', games().filter(g => g.id !== id)); }
function saved() { // the game played last; older versions kept a single one
  let o = load('save', null); if (!o || !o.G || o.G.v !== 2) o = fromV1(); if (o) { store('game-' + o.G.gid, o); store('games', [{ id: o.G.gid, name: '', at: Date.now() }, ...games().filter(g => g.id !== o.G.gid)]); store('save', null); store('v1', null); }
  for (const g of games()) { const s = load('game-' + g.id, null); if (s && s.G && s.G.v === 2) return s; dropGame(g.id); } return null;
}
function fromV1() {
  const o = load('v1', null); if (!o || o.v !== 1) return null; // a game started in the first prototype
  const G = E.newGame({ lang: 'en', shape: 'classic', mode: 'solo', check: o.mode }, o.players.map(p => ({ name: p.name })));
  o.players.forEach((p, i) => { G.players[i].score = p.score; G.players[i].rack = p.rack.map(t => t.l); });
  return { G: Object.assign(G, { bag: o.bag, board: o.board, turn: o.turn, turnNo: o.log.length, last: o.last, idle: o.idle, log: o.log.map(l => ({ s: Math.max(0, o.players.findIndex(p => p.name === l.n)), n: l.n, t: l.t, p: l.p, k: '', w: [] })) }), role: 'local' };
}
const isFull = () => games().length >= MAXG && (pop(`<h2>You have ${MAXG} saved games</h2><p>Finish or delete one before you start another.</p><button class="main" data-y="1">Open my games</button><button data-shut>Back</button>`, d => { if (d.y) { unpop(); go('games'); } }), true);
const resume = s => begin(s.G, s.role, s.seat, s.bk);
$('resume').onclick = () => { const s = saved(); s ? resume(s) : enter.home(); };
function miniMap(G) { const R = G.bon.length / G.n, p = f => G.bon.map((b, i) => f(b, i) ? `M${i % G.n} ${i / G.n | 0}h.9v.9h-.9z` : '').join(''); return `<svg class="mm" viewBox="0 0 ${G.n} ${R}" aria-hidden="true"><path d="${p(b => b !== '#')}" fill="var(--board)"/><path d="${p((b, i) => G.board[i])}" fill="var(--ink)"/></svg>`; }
const kindOf = o => o.town ? 'Journey: ' + Wordlore.TOWNS.find(t => t.id === o.town).n : o.kind === 'boss' ? 'Boss battle' : o.kind === 'ghost' ? 'Ghost match' : o.shape === 'world' && !o.kids ? 'World map' : o.cat ? Wordlore.CATS[o.cat].n : o.kids ? 'Kids mode' : LANGNAME[o.lang];
const when = t => { const d = new Date(t); return nice(today(d)) + ' ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
enter.games = () => {
  saved(); const l = games(); $('gamesP').innerHTML = `<div class="bar"><button class="icon" data-go="home" aria-label="Back">${ic('back')}</button><h2>My games</h2><b data-nt>${l.length} / ${MAXG}</b></div>${l.length ? l.map(g => { const s = load('game-' + g.id, null); if (!s) return ''; const G = s.G, far = s.role !== 'local'; return `<div class="sg"><button data-g="${esc(g.id)}">${miniMap(G)}<span>${g.name ? `<b data-nt>${esc(g.name)}</b>` : `<b>${kindOf(G.opt)}</b>`}<span data-nt>${esc(G.players.map(p => p.name + ' ' + p.score).join(', '))}</span><small data-nt>${when(g.at)}</small>${far ? '<small>Phone to phone</small>' : ''}</span></button><button class="icon" data-e="${esc(g.id)}" aria-label="Rename or delete">${ic('dots')}</button></div>`; }).join('') : '<p>Games you leave are kept here, so you can continue them later.</p><button class="main" data-go="setup">Start a game</button>'}`;
};
$('gamesP').onclick = e => {
  const b = e.target.closest('[data-g],[data-e]'); if (!b) return; if (b.dataset.g) { const s = load('game-' + b.dataset.g, null); return s ? resume(s) : enter.games(); }
  const id = b.dataset.e, l = games(), g = l.find(x => x.id === id); pop(`<h2>Saved game</h2><label for="gname">Name</label><input type="text" id="gname" maxlength="24" autocomplete="off" value="${esc(g.name)}"><button class="main" data-n="1">Save name</button><button data-d="1">Delete game</button><button data-shut>Back</button>`,
    d => { if (d.n) { g.name = $('gname').value.trim(); store('games', l); unpop(); enter.games(); } if (d.d) pop('<h2>Delete this game?</h2><p>It cannot be brought back.</p><button class="main" data-shut>Keep it</button><button data-y="1">Delete game</button>', x => { if (x.y) { unpop(); dropGame(id); enter.games(); } }); });
};
$('dayB').onclick = () => {
  const l = me.opts.lang, k = today() + '|' + l, done = load('stats', { days: {} }).days[k];
  const pick = `<div class="seg">${Object.keys(LANGS).map(x => `<button data-l="${x}" aria-pressed="${x === l}">${LANGS[x]}</button>`).join('')}</div>`;
  pop(`<h2>Daily puzzle, ${nice(today())}</h2><p>${done ? `You scored ${done.s} of a possible ${done.b}${done.w ? ' with ' + esc(done.w) : ''}. A new board arrives tomorrow.` : 'Make the best play you can with these seven tiles. You can try things out, but you only get to play once.'}</p>${pick}${done ? '<button class="main" data-shut>OK</button>' : '<button class="main" data-play="1">Open puzzle</button>'}`,
    d => { if (d.l) { me.opts.lang = d.l; saveMe(); enter.home(); $('dayB').click(); } if (d.play) { unpop(); begin(E.daily(today(), me.opts.lang, D), 'local'); } });
};
$('dictB').onclick = $('dictH').onclick = () => openDict();

/* ---------- setting up ---------- */
const SHAPES = { classic: 'Classic', fresh: 'New each time', heart: 'Heart', ring: 'Ring', sa: 'South Africa', world: 'World map' };
const thumb = s => { const L = E.layout(s, 'thumb'), k = 44 / L.n; if (s === 'world') return miniMap({ bon: L.bon, n: L.n, board: L.bon.map(b => /[1-6.dtDT]/.test(b)) }); return `<svg viewBox="0 0 44 44">${L.bon.map((b, i) => b === '#' ? '' : `<rect x="${(i % L.n) * k + .3}" y="${(i / L.n | 0) * k + .3}" width="${k - .6}" height="${k - .6}" rx=".8" fill="${b === '.' ? 'var(--edge)' : `var(--${b})`}"/>`).join('')}</svg>`; };
function optsHtml(o) {
  const seg = (k, m) => `<div class="seg">${Object.keys(m).map(x => `<button data-k="${k}" data-v="${x}" aria-pressed="${o[k] === x}">${m[x]}</button>`).join('')}</div>`;
  const sw = (k, t, x) => `<button class="sw" data-k="${k}" aria-pressed="${!!o[k]}"><span>${t}<small>${x}</small></span><i></i></button>`;
  return `<div class="group"><h3>Words in</h3>${seg('lang', LANGS)}${o.lang === 'mix' ? `<p class="note">Link an English word to an Afrikaans one for ${E.BRIDGE} extra points.</p>` : ''}</div>
  <div class="group"><h3>Play as</h3>${seg('mode', { solo: 'Each for themselves', teams: 'Two teams', coop: 'Together' })}<p class="note">${{ solo: 'Highest score wins.', teams: 'Players 1 and 3 against players 2 and 4.', coop: 'Everyone works towards one target score before the tiles run out.' }[o.mode]}</p></div>
  ${o.kids ? '' : `<div class="group"><h3>Board</h3><div class="shapes">${Object.keys(SHAPES).map(s => `<button data-k="shape" data-v="${s}" aria-pressed="${o.shape === s}">${thumb(s)}${SHAPES[s]}</button>`).join('')}</div>${o.shape === 'world' ? `<div class="seg">${[[2, 'Short, 45 minutes'], [5, 'Full, 2 hours or more']].map(([v, t]) => `<button data-bag="${v}" aria-pressed="${o.bag === v}">${t}</button>`).join('')}</div><p class="note">The full game has five times the normal letters. Every continent has its own starting star. Lead a continent at the end for ${E.LANDBONUS} extra points.</p>` : ''}</div>`}
  <div class="group"><h3>Word category</h3><div class="cats">${[['', 'None']].concat(Object.entries(Wordlore.CATS).map(([k, c]) => [k, c.n])).map(([k, n]) => `<button data-cat="${k}" aria-pressed="${(o.cat || '') === k}">${n}</button>`).join('')}</div>${o.cat ? '<p class="note">All words are allowed. Words that fit the category score double, and well-known names count too.</p>' : ''}</div>
  <div class="group"><h3>Hints for each player</h3>${o.kids ? '<p class="note">Hints are unlimited in kids mode.</p>' : `<div class="seg">${[[0, 'None'], [2, '2'], [5, '5']].map(([v, t]) => `<button data-h="${v}" aria-pressed="${o.hints === v}">${t}</button>`).join('')}</div>`}</div>
  <div class="group"><h3>Word check</h3>${seg('check', { live: 'Live check', challenge: 'Challenge' })}<p class="note">${o.check === 'live' ? 'Every word is checked before you can play it.' : 'Words are not checked, so you can bluff. The next player may challenge.'}</p></div>
  <div class="group">${sw('powers', 'Power tiles', 'Once a game: double, freeze or swap a letter')}${o.cat ? '' : sw('theme', 'Hidden theme', `Words on a secret topic earn ${E.THEME} extra. Guess the topic for ${E.GUESS}`)}${sw('blitz', '60-second turns', 'The edge of the board drains away')}${sw('kids', 'Kids mode', 'Smaller board, hints and family-friendly words')}</div>`;
}
$('opts').onclick = e => { const q = e.target.closest('[data-bag],[data-cat],[data-h]'), o = me.opts; if (q) { if (q.dataset.bag) o.bag = +q.dataset.bag; if (q.dataset.cat != null) o.cat = q.dataset.cat; if (q.dataset.h) o.hints = +q.dataset.h; saveMe(); return drawSetup(); }
  const b = e.target.closest('[data-k]'); if (!b) return; const k = b.dataset.k; o[k] = b.dataset.v || !o[k]; if (o.mode === 'teams') me.count = 4; saveMe(); drawSetup(); };
function drawSetup() {
  const o = me.opts; $('opts').innerHTML = optsHtml(o);
  if (near) {
    $('setT').textContent = 'Your game';
    $('seats').innerHTML = `<h3>Players</h3>${lobby.players.map((p, i) => `<div class="phone"><b>${esc(p.name)}</b><span class="note">${i ? p.bot ? 'computer' : 'connected' : 'this phone'}</span>${p.bot ? `<button data-rm="${i}" aria-label="Remove ${esc(p.name)}">Remove</button>` : ''}</div>`).join('')}
    ${lobby.players.length < 4 ? `<div class="phone"><i class="pulse"></i><span class="note" style="flex:1">${esc(lobby.note || 'Waiting for phones. The others tap Join a game.')}</span><button data-add="1">Add computer</button></div>` : ''}`;
    $('start').disabled = lobby.players.length < 2 || o.mode === 'teams' && lobby.players.length !== 4; $('start').textContent = o.mode === 'teams' && lobby.players.length !== 4 ? 'Teams need 4 players' : 'Start game';
    sendLobby(); return;
  }
  $('setT').textContent = 'New game'; if (o.mode !== 'coop' && me.count < 2) me.count = 2;
  $('seats').innerHTML = `<h3>Players</h3><div class="seg">${(o.mode === 'teams' ? [4] : o.mode === 'coop' ? [1, 2, 3, 4] : [2, 3, 4]).map(n => `<button data-n="${n}" aria-pressed="${n === me.count}">${n}</button>`).join('')}</div>` + [...Array(me.count)].map((_, i) => {
    const b = me.bots[i]; return `<div class="seat"><input type="text" id="name${i}" maxlength="14" autocomplete="off" aria-label="Name of player ${i + 1}" placeholder="${b ? BOTS[b] : 'Player ' + (i + 1)}" value="${esc(b ? '' : me.names[i])}" ${b ? 'disabled' : ''}><button data-b="${i}" aria-label="Player ${i + 1} is ${b ? b + ' computer' : 'a person'}, change">${b ? { easy: 'Easy', medium: 'Medium', hard: 'Hard' }[b] + ' computer' : 'Person'}</button></div>`; }).join('');
  $('start').disabled = !D; $('start').textContent = 'Start game';
}
enter.setup = drawSetup;
$('seats').onclick = e => {
  const d = (e.target.closest('button') || {}).dataset; if (!d) return;
  if (d.n) me.count = +d.n; if (d.b) { const l = ['', 'easy', 'medium', 'hard']; me.bots[d.b] = l[(l.indexOf(me.bots[d.b]) + 1) % 4]; }
  if (d.add && lobby.players.length < 4) { const l = ['easy', 'medium', 'hard'], used = lobby.players.map(p => p.bot), b = ['medium', 'easy', 'hard'].find(x => !used.includes(x)) || 'medium'; lobby.players.push({ id: '', name: tr(BOTS[b]), bot: b }); }
  if (d.rm) lobby.players.splice(+d.rm, 1); saveMe(); drawSetup();
};
$('seats').oninput = e => { if (e.target.id.startsWith('name')) { const i = +e.target.id.slice(4); me.names[i] = e.target.value; if (!i) me.name = e.target.value; saveMe(); } };
$('start').onclick = () => {
  const opt = { ...me.opts }; opt.bag = opt.shape === 'world' && !opt.kids ? opt.bag : 1; if (opt.cat) opt.theme = false; if (!near && isFull()) return;
  if (near) { opt.gid = lobby.gid; const G = E.newGame(opt, lobby.players), eps = {}; lobby.players.forEach((p, i) => { if (p.ep) eps[i] = p.ep; }); lobby = null; begin(G, 'host', 0, null, eps); return; }
  const ps = [...Array(me.count)].map((_, i) => me.bots[i] ? { name: tr(BOTS[me.bots[i]]), bot: me.bots[i] } : { name: me.names[i].trim() || tr('Player ' + (i + 1)), id: i ? '' : me.id });
  if (ps.every(p => p.bot)) return tell('Add a person', 'Change at least one player from computer to person.');
  begin(E.newGame(opt, ps), 'local');
};

/* ---------- playing ---------- */
// S.role: local (this phone runs everything), host (runs it for the other phones), client (shows what the host sends)
function begin(G, role, seat, bk, eps) {
  if (G.lands && !G.starts) G.starts = Wordlore.STARTS.slice(); // world games saved before every continent had a star
  const humans = G.players.map((p, i) => p.bot ? -1 : i).filter(i => i >= 0);
  S = { G, role, seat: role === 'local' ? humans.length === 1 ? humans[0] : null : seat, eps: eps || {}, away: new Set, bk, draft: [], order: [], sel: -1, swap: null, mode: '', sure: false, seen: G.log.length, fx: null, hint: null, msg: '', key: '' };
  if (role === 'host' && !eps) { humans.forEach(i => i !== seat && S.away.add(i)); if (Net.ready) Net.host(me.name || 'Player', G.gid, me.id); }
  if (role === 'client' && bk) { S.lost = true; if (Net.ready) Net.find(me.name || 'Player', G.gid, me.id); }
  fit(); go('game'); changed(true);
}
const boss = () => S.role !== 'client';
const hot = () => S.role === 'local' && S.seat == null;
const shown = () => hot() ? S.G.phase === 'play' && !S.G.players[S.G.turn].bot ? S.G.turn : -1 : S.seat; // whose rack is on screen
const mine = () => S.G.phase === 'play' && shown() === S.G.turn;
const letters = () => S.G.players[shown()].rack;
const put = () => S.draft.map(t => { const l = letters()[t.r]; return { i: t.i, l: l === '_' ? t.as : l, b: l === '_' }; });
const pack = G => btoa(unescape(encodeURIComponent(JSON.stringify(G)))).split('').reverse().join('');
const unpack = s => JSON.parse(decodeURIComponent(escape(atob(s.split('').reverse().join('')))));
function reset() { S.draft = []; S.sel = -1; S.swap = null; S.mode = ''; S.sure = false; S.hint = null; S.msg = ''; S.peek = null; }
function act(a, s = S.G.turn) {
  if (!boss()) { if (S.lost) return; Net.send(S.up, { t: 'act', a }); return; }
  const err = E.act(S.G, s, a, D);
  if (err) { if (S.eps[s] && s !== S.seat) Net.send(S.eps[s], { t: 'err', m: err }); else { S.msg = err; feel.no(); render(); } return; }
  changed();
}
function changed(first) {
  const G = S.G, key = G.gid + G.turnNo + G.phase + (shown() >= 0 ? G.players[shown()].rack.join('') : '');
  if (key !== S.key) { const same = S.key && S.key.startsWith(G.gid + G.turnNo + G.phase); reset(); if (!same) fit(); S.key = key; S.order = shown() >= 0 ? letters().map((_, i) => i) : []; }
  S.mode = ''; const l = G.log[G.log.length - 1];
  if (!first && G.log.length > S.seen && l && l.p) { S.fx = l.p >= 25 ? 'wave' : 'pop'; hot() || l.s === S.seat ? feel.play(l.p) : feel.other(); }
  if (!first && G.log.length > S.seen && window.onPlay) onPlay(l);
  S.seen = G.log.length;
  if (S.role === 'host') broadcast();
  if (!G.opt.daily) keepGame();
  if (G.phase === 'over' && !S.done) { S.done = true; window.finished && finished(first); }
  render(); S.fx = null; if (boss()) steer();
}
function steer() { // move the game along when nobody has to touch anything
  clearTimeout(S.timer); const G = S.G, p = G.players[G.turn], s = S; if (G.phase === 'over' || page !== 'game') return;
  const later = (ms, f) => S.timer = setTimeout(() => S === s && page === 'game' && f(), ms);
  if (p.bot) return void later(G.phase === 'hand' ? 500 : 900, () => act(E.bot(G, D)));
  if (G.phase === 'hand' && !hot() && !G.undo && !G.note) act({ k: 'ready' });
}

/* ---------- drawing ---------- */
const face = (l, v) => esc(l || '') + (v ? `<sub>${v}</sub>` : '');
const BN = { d: '2L', t: '3L', D: '2W', T: '3W' }, BL = { d: 'double letter', t: 'triple letter', D: 'double word', T: 'triple word' };
const STAR = '<svg viewBox="0 0 24 24" width="62%" fill="currentColor"><path d="M12 2l3 7 7 .6-5.400 4.700 1.700 7.200L12 17.600 5.700 21.500l1.700-7.200L2 9.600 9 9z"/></svg>';
const boardHtml = (G, o) => cells(G, o).join('');
function cells(G, o = {}) {
  const ice = o.ice == null ? E.frozenAt(G) : o.ice, dr = new Map((o.draft || []).map(t => [t.i, t])), last = o.last || [], mid = last.length ? last[last.length >> 1] : 0;
  const wide = G.bon.length !== G.n * G.n, W = wide && Wordlore.WORLD;
  return G.board.map((t, i) => {
    if (G.bon[i] === '#') return wide ? '' : '<span class="hole"></span>';
    const y = i / G.n | 0, x = i % G.n, w = `row ${y + 1} column ${x + 1}`, bad = o.wrong && o.wrong.includes(i) ? ' wrong' : '', m = dr.get(i), ga = wide ? `grid-area:${y + 1}/${x + 1}` : '', sg = ga ? ` style="${ga}"` : '';
    if (t) { const f = o.fx === 'wave' && !wide ? ' wave' : o.fx && last.includes(i) ? ' pop' : '', d = f ? ` style="${ga ? ga + ';' : ''}animation-delay:${Math.round(Math.hypot(y - (mid / G.n | 0), x - mid % G.n) * 55)}ms"` : sg; return `<button data-i="${i}" class="tile${last.includes(i) ? ' last' : ''}${bad}${f}"${d} aria-label="${tr(`${t.l}, ${w}`)}">${face(t.l, t.v)}</button>`; }
    if (m) return `<button data-i="${i}" data-d="1" class="tile draft${bad}${o.fresh === i ? ' pop' : ''}"${sg} aria-label="${tr(`Your ${m.l}, ${w}, tap to take back`)}">${face(m.l, m.b ? 0 : G.val[m.l])}</button>`;
    const b = G.bon[i], c = (b === '~' ? 'sea' : b !== '.' ? b : wide ? 'l' + W[y][x] : '') + (i === ice ? ' ice' : '') + (o.hint && o.hint.includes(i) ? ' hint' : '') + (o.fx === 'wave' && !wide ? ' wave' : '');
    return `<button data-i="${i}" class="${c}"${o.fx === 'wave' && !wide ? ` style="animation-delay:${Math.round(Math.hypot(y - (mid / G.n | 0), x - mid % G.n) * 55)}ms"` : sg} aria-label="${tr(`${i === ice ? 'Frozen' : 'Empty'}, ${w}${BL[b] ? ', ' + BL[b] : ''}`)}">${i === ice ? '❄' : (G.starts ? G.starts.includes(i) : i === G.start && G.board.every(q => !q)) ? STAR : BN[b] || ''}</button>`;
  });
}
function scores() {
  const G = S.G, on = s => s === G.turn && G.phase !== 'over', P = G.players;
  if (G.opt.daily) return `<div class="on"><span>Daily puzzle ${nice(G.opt.daily)}</span><b>${P[0].score || 'Best is ' + G.top.pts}</b></div>`;
  if (G.opt.kind === 'ghost') { const k = Math.min(G.turnNo, G.opt.ghost.length), g = G.opt.ghost.slice(0, k).reduce((a, l) => a + l.p, 0), l = G.opt.ghost[k - 1]; return `<div class="on"><span>You, turn ${Math.min(k + 1, G.opt.turns)} of ${G.opt.turns}</span><b>${P[0].score}</b></div><div><span>Ghost${l ? ': ' + esc(l.w || 'no word') + ' ' + l.p : ''}</span><b>${g}</b></div>`; }
  if (G.opt.kind === 'town' && G.target) return `<div class="on"><span>Turn ${Math.min(G.turnNo + 1, G.opt.turns)} of ${G.opt.turns}, goal ${G.target}</span><b>${P[0].score}</b><span class="goal"><i style="width:${Math.min(100, P[0].score / G.target * 100)}%"></i></span></div>`;
  if (G.opt.mode === 'coop') { const t = E.sum(G); return `<div class="on"><span>${esc(P[G.turn].name)} plays, target ${G.target}</span><b>${t}</b><span class="goal"><i style="width:${Math.min(100, t / G.target * 100)}%"></i></span></div>`; }
  if (G.opt.mode === 'teams') return [0, 1].map(t => `<div class="${G.turn % 2 === t && G.phase !== 'over' ? 'on' : ''}"><span>${P.map((p, s) => s % 2 === t ? on(s) ? `<strong>${esc(p.name)}</strong>` : esc(p.name) : '').filter(Boolean).join(' + ')}</span><b>${E.total(G, t)}</b></div>`).join('');
  return P.map((p, s) => `<div class="${on(s) ? 'on' : ''}"><span>${esc(p.name)}</span><b>${p.score}</b></div>`).join('');
}
let shownCells = null, els = [];
function paint(a) { // only touch squares that changed, so the world map stays quick
  const B = $('board'), k = S.G.gid; if (!shownCells || shownCells.k !== k || shownCells.a.length !== a.length || !B.firstChild) { B.innerHTML = a.join(''); let e = B.firstElementChild; els = a.map(h => { if (!h) return null; const x = e; e = e.nextElementSibling; return x; }); }
  else { const t = document.createElement('template'); a.forEach((h, i) => { if (h === shownCells.a[i]) return; t.innerHTML = h; const n = t.content.firstElementChild; els[i].replaceWith(n); els[i] = n; }); }
  shownCells = { k, a };
}
function render(fresh) {
  const G = S.G, f = document.activeElement, kp = f && f.dataset ? f.dataset.i != null ? `#board [data-i="${f.dataset.i}"]` : f.dataset.r != null ? `#rack [data-r="${f.dataset.r}"]` : null : null;
  const c = mine() ? E.check(G, put(), D) : null; S.c = c;
  $('scores').innerHTML = scores();
  paint(cells(G, { draft: mine() ? put() : S.table && S.peer || [], last: G.last, wrong: c && G.opt.check === 'live' ? c.bad.flatMap(x => x.cells) : [], fx: S.fx, hint: S.hint && S.hint.n > 1 ? S.hint.cells : null, fresh }));
  $('hand').innerHTML = G.phase === 'over' ? over() : hot() && !mine() || G.phase === 'hand' && shown() === G.turn && (G.undo || G.note) ? card() : rack(c);
  if (S.table) { look(); if (mine()) { const d = put(), k = JSON.stringify(d); if (k !== S.sent) { S.sent = k; Net.send(S.role === 'host' ? Object.values(S.eps)[0] : S.up, { t: 'draft', p: d }); } } else S.sent = ''; }
  const wd = $('words'); if (wd) { wd.style.minHeight = (S.wh = Math.max(S.wh || 0, wd.offsetHeight)) + 'px'; } // the board keeps its size when a row of buttons goes
  if (wide()) whereAmI();
  net(); clock(); if (kp && document.querySelector(kp)) document.querySelector(kp).focus();
}
const lastLine = () => { const l = S.G.log[S.G.log.length - 1]; return l ? `${l.n}: ${l.t}${l.p ? ', ' + plural(l.p, 'point') : ''}` : S.G.starts ? 'Start on any star.' : 'The first word covers the star.'; };
function card() {
  const G = S.G, p = G.players[G.turn], u = G.undo;
  if (p.bot) return `<div class="pass" style="margin:auto 0"><span class="note">${esc(lastLine())}</span><b>${esc(p.name)} is thinking</b></div>`;
  return `<div class="pass"><span class="note">${esc(G.note || lastLine())}</span><b>${hot() ? G.log.length ? 'Pass the phone to ' + esc(p.name) : esc(p.name) + ' starts' : u ? 'Do you believe it?' : 'Your turn'}</b></div>
  <div class="two">${u ? '<button data-a="challenge">Challenge</button>' : ''}<button class="main" data-a="ready">${G.ending ? 'Accept and finish' : u ? 'Accept' + (hot() ? ', show my tiles' : '') : hot() ? 'Show my tiles' : 'Continue'}</button></div>`;
}
function rack(c) {
  const G = S.G, L = letters(), my = mine(), any = S.draft.length, live = G.opt.check === 'live', p = G.players[shown()], daily = G.opt.daily;
  let m = S.msg || (!my ? `${lastLine()}` : S.swap ? 'Tap the tiles you want to swap' : S.mode === 'freeze' ? 'Tap an empty square to freeze it' : S.mode === 'steal' ? 'Flick a tile off the top of the screen, or tap it' : S.sure ? 'Tap Pass again to skip your turn'
    : c ? c.issue || (live && c.bad.length ? c.bad.map(x => x.w).join(', ') + (c.bad.length > 1 ? ' are' : ' is') + ' not in the dictionary' : plural(c.pts, 'point') + (c.all ? `, all seven +${E.FULL_RACK}` : '') + (c.bridge ? `, bridge +${E.BRIDGE}` : '') + (c.local.length ? `, local word +${E.LOCAL * c.local.length}` : '') + (c.words.some(x => x.cat) ? ', category word ×2' : '') + (c.dbl ? ', doubled' : ''))
      : S.hint ? S.hint.text : S.sel >= 0 ? 'Now tap a square' : G.log.length && !daily ? lastLine() : daily ? 'Find the best play you can' : 'Your turn. ' + lastLine());
  const okk = c && !c.issue && (!live || !c.bad.length);
  let chips = c ? c.words.map(x => `<button data-w="${x.w}" class="${live ? x.good ? 'good' : 'poor' : ''}" aria-label="${x.w}${live ? x.good ? ', valid' : ', not in the dictionary' : ''}, look it up">${live ? x.good ? '✓ ' : '✕ ' : ''}${x.cat ? '★ ' : ''}${x.w} ${x.pts}</button>`).join('') : '';
  if (my && !any && !S.swap) chips = (G.opt.kids ? '<button data-a="hint">Hint</button>' : p.hints > 0 || S.hint ? `<button data-a="hint">Hint ${p.hints}</button>` : '') + (p.power ? `<button data-a="power" class="main">Power tile</button>` : '') + (G.dbl ? '<button class="good" disabled>Turn doubled</button>' : '') + (G.theme && !p.guessed ? '<button data-a="guess">Guess the theme</button>' : '') + (G.opt.local ? '<button data-a="local">Local words</button>' : '') + (daily ? '' : `<button data-a="log" aria-label="${G.bag.length || G.bagN || 0} tiles in the bag">Bag ${G.bag.length || G.bagN || 0}</button>`);
  if (!my) chips = `<button disabled>${esc(G.players[G.turn].name)}${G.players[G.turn].bot ? ' is thinking' : ' to play'}</button>`;
  const slots = S.order.map(r => S.draft.some(t => t.r === r) ? '<i></i>' : `<button class="tile${S.sel === r || S.swap && S.swap.has(r) ? ' sel' : ''}" data-r="${r}" aria-pressed="${S.sel === r || !!(S.swap && S.swap.has(r))}" aria-label="${L[r] === '_' ? 'Blank' : L[r]}, ${G.val[L[r]]} points">${L[r] === '_' ? '' : face(L[r], G.val[L[r]])}</button>`).join('');
  const off = my ? '' : 'disabled';
  return `<p id="msg" role="status" class="${c ? okk ? 'ok' : 'no' : S.msg ? 'no' : ''}">${esc(m)}</p><div id="words">${chips}</div><div id="rack">${slots}</div>
  <div id="acts">${S.swap ? `<button data-a="cancel" style="grid-column:span 2">Cancel</button><button class="main" style="grid-column:span 2" data-a="doswap" ${S.swap.size ? '' : 'disabled'}>Swap ${S.swap.size || ''}</button>` : S.mode ? '<button data-a="cancel" style="grid-column:span 4">Cancel</button>'
    : `<button data-a="${any ? 'recall' : 'shuffle'}">${any ? 'Recall' : 'Shuffle'}</button>${daily ? '<button data-a="recall" style="grid-column:span 2" ' + (any ? '' : 'disabled') + '>Clear board</button>' : `<button data-a="swap" ${off || !(G.bag.length || G.bagN) ? 'disabled' : ''}>Swap</button><button data-a="pass" ${off}>Pass</button>`}<button class="main" data-a="play" ${okk ? '' : 'disabled'}>Play${okk ? ' ' + c.pts : ''}</button>`}</div>`;
}
function over() {
  const G = S.G, P = G.players; let t, x;
  if (G.opt.daily) { const s = P[0].score, b = G.top.pts, r = s / b; t = r >= 1 ? 'Perfect play!' : r >= .8 ? 'Brilliant' : r >= .55 ? 'Well played' : 'Good try'; x = `${s} of ${b} points. ${r >= 1 ? 'You matched the best play.' : 'The best word was ' + G.top.words[0] + '.'}`; }
  else if (G.opt.town) { const n = S.stars || 0; t = n ? '★'.repeat(n) + '☆'.repeat(3 - n) : 'Not this time'; x = G.target ? `${P[0].score} points, the goal was ${G.target}` : `${P[0].name} ${P[0].score}, ${P[1].name} ${P[1].score}`; }
  else if (G.opt.kind === 'ghost') { t = G.won.length ? 'You beat your ghost' : 'The ghost wins'; x = `${P[0].score} against ${G.target - 1}${S.newGhost ? '. This game is your new ghost.' : ''}`; }
  else if (G.opt.mode === 'coop') { t = G.won.length ? 'You did it together' : 'So close'; x = `${E.sum(G)} of ${G.target} points`; }
  else { const n = [...new Set(G.won.map(s => G.opt.mode === 'teams' ? P.filter((_, i) => i % 2 === s % 2).map(p => p.name).join(' and ') : P[s].name))]; t = G.draw ? 'It is a draw' : n[0] + (G.opt.mode === 'teams' || n[0] === 'You' ? ' win' : ' wins'); x = [...P].sort((a, b) => b.score - a.score).map(p => p.name + ' ' + p.score).join(', '); }
  if (G.theme && G.theme !== 'secret') x += `. The hidden theme was ${Wordlore.THEMES[G.theme][0].toLowerCase()}`;
  const nb = (S.badges || []).map(b => b.n).join(', ');
  return `<div class="pass"><b>${esc(t)}</b><span class="note">${esc(x)}${nb ? `<br><strong style="color:var(--ok)">New badge: ${esc(nb)}</strong>` : ''}</span></div>
  <div id="over4">${G.opt.daily ? '<button data-a="showbest">See the best play</button>' : '<button data-a="replay">Best-move replay</button><button data-a="coach">Coach</button><button data-a="film">Game film</button>'}<button data-a="share">Share picture</button></div><button class="main" data-a="again">${G.opt.daily ? 'Done' : G.opt.town ? 'Back to the journey' : 'Play again'}</button>`;
}

/* ---------- actions ---------- */
const doing = {
  ready: () => act({ k: 'ready' }), challenge: () => act({ k: 'challenge' }),
  recall() { S.draft = []; S.sel = -1; render(); }, shuffle() { E.shuffle(S.order); S.sel = -1; feel.lift(); render(); },
  swap() { S.draft = []; S.sel = -1; S.swap = new Set; render(); }, cancel() { S.swap = null; S.mode = ''; render(); }, doswap: () => act({ k: 'swap', r: [...S.swap] }),
  pass() { if (!S.sure) { S.sure = true; return render(); } act({ k: 'pass' }); },
  play() { if (S.c && !S.c.issue) act({ k: 'play', t: S.draft.map(t => ({ r: t.r, i: t.i, as: t.as })) }); },
  again() { const o = S.G.opt, r = S.role; go('home'); if (o.town) return go('journey'); if (o.kind === 'boss') return startBoss(o.bossId); if (o.kind === 'ghost') return $('ghostB').click(); if (!o.daily) go(r === 'local' ? 'setup' : 'near'); },
  lands() { const G = S.G; pop(`<h2>Continents</h2><p class="note">Whoever has the most points on a continent at the end earns ${E.LANDBONUS} extra. Tap a continent to go there.</p>${Object.entries(Wordlore.LANDS).map(([k, n]) => { const s = E.landLead(G, k), o = G.lands[k] || {}; return `<button class="phone" data-j="${k}"><i class="swatch l${k}"></i><b>${n}</b><span>${s >= 0 ? `<span data-nt>${esc(G.players[s].name)} ${o[s]}</span>` : Object.keys(o).length ? 'Level' : 'Star open'}</span></button>`; }).join('')}<button class="main" data-shut>Back to game</button>`, d => { if (d.j) { unpop(); z = 1; S.peek = null; seeCell(landSpot(+d.j)); look(); } }); },
  coach: () => openCoach(S.G), film: () => openFilm(S.G),
  local() { pop(`<h2>Local words</h2><p>Each one you play earns ${E.LOCAL} extra points.</p><div class="found">${S.G.opt.local.map(w => `<span style="color:var(--ink)">${esc(w.toLowerCase())}</span>`).join('')}</div><button class="main" data-shut>Back to game</button>`); },
  guess() { pop(`<h2>What is the hidden theme?</h2><p class="note">You get one guess. If you are right, you earn ${E.GUESS} points.</p><div class="grid2">${Object.entries(Wordlore.THEMES).map(([k, v]) => `<button data-t="${k}">${v[0]}</button>`).join('')}</div><button data-shut>Not yet</button>`, d => { if (d.t) { unpop(); act({ k: 'guess', t: d.t }); } }); },
  replay: () => window.openReplay(S.G), share: () => window.shareCard(S.G),
  showbest() { const G = S.G; G.board = G.board.map((t, i) => t && S.G.last.includes(i) ? null : t); G.top.put.forEach(t => G.board[t.i] = { l: t.l, v: G.val[t.l], g: 3 }); G.last = G.top.put.map(t => t.i); S.fx = 'pop'; render(); S.fx = null; },
  log() { const G = S.G; pop(`<h2>Moves</h2><ul class="log">${[...G.log].reverse().map(l => `<li><span>${esc(l.n)}: ${esc(l.t)}</span><b>${l.p || ''}</b></li>`).join('') || '<li class="note">No moves yet</li>'}</ul><p class="note">${plural(G.bag.length || G.bagN || 0, 'tile')} left in the bag</p><button class="main" data-shut>Back to game</button>`); },
  hint() { // first the length and first letter, then the squares; the word itself only in kids mode
    const G = S.G, L = letters(), kids = G.opt.kids;
    if (S.hint) { if (S.hint.cells.length) { S.hint.n++; S.hint.text = S.hint.n > 2 && kids ? `The word is ${S.hint.w}` : 'It goes in the outlined squares'; if (wide()) { z = 1; seeCell(S.hint.cells[0]); look(); } } return render(); }
    const m = kids ? E.moves(G, L, D.trie(G.opt, 'easy'), D).filter(x => x.put.length < 6) : [], a = m.length ? m : E.moves(G, L, D.trie(G.opt, 'medium'), D), b = a[Math.min(kids ? 0 : 3, a.length - 1)];
    if (!b) { S.hint = { n: 9, text: 'No good word here. Try swapping some tiles.', cells: [] }; return render(); }
    const w = E.check(G, b.put, D).words[0]; S.hint = { n: 1, text: `Look for a ${w.w.length}-letter word starting with ${w.w[0]}. Tap again to see where.`, cells: b.put.map(t => t.i), w: w.w }; kids ? render() : act({ k: 'hint' });
  },
  power() {
    const G = S.G, s = shown(), others = G.players.map((p, i) => i).filter(i => E.team(G, i) !== E.team(G, s) && G.opt.mode !== 'coop');
    pop(`<h2>Use your power tile</h2><p class="note">You get one for the whole game.</p><button class="sw" data-p="double"><span>Double turn<small>This turn scores twice as much</small></span></button><button class="sw" data-p="freeze"><span>Freeze a square<small>Nobody can use it for one round</small></span></button>${others.map(i => `<button class="sw" data-to="${i}"><span>Swap a letter with ${esc(G.players[i].name)}<small>Give one of yours, get a surprise back</small></span></button>`).join('')}<button data-shut>Not now</button>`,
      d => { unpop(); if (d.p === 'double') act({ k: 'power', p: 'double' }); if (d.p === 'freeze') { S.mode = 'freeze'; render(); } if (d.to) { S.mode = 'steal'; S.to = +d.to; render(); } });
  }
};
$('hand').onclick = e => {
  const b = e.target.closest('button'); if (!b || moved || b.disabled) return; const d = b.dataset;
  if (d.w) return openDict(d.w); if (d.a) { if (d.a !== 'pass') S.sure = false; S.msg = ''; return doing[d.a](); } if (d.r == null || !mine()) return;
  const r = +d.r; S.sure = false; S.msg = '';
  if (S.mode === 'steal') { const q = b.getBoundingClientRect(); b.style.visibility = 'hidden'; return throwTile(r, q.left + q.width / 2, q.top); }
  if (S.swap) S.swap.has(r) ? S.swap.delete(r) : S.swap.size < (S.G.bag.length || S.G.bagN) && S.swap.add(r); else { S.sel = S.sel === r ? -1 : r; feel.lift(); } render();
};
$('board').onclick = e => {
  const b = e.target.closest('button'); if (!b || moved) return; const i = +b.dataset.i;
  if (S.table && !mine()) { Net.send(S.role === 'host' ? Object.values(S.eps)[0] : S.up, { t: 'cell', i }); return; }
  if (mine() && S.mode === 'freeze') return act({ k: 'power', p: 'freeze', i });
  if ((S.sel < 0 || !mine()) && !b.dataset.d && !S.table) { const n = e.timeStamp; if (n - tapped < 320) { tapped = 0; return zoomAt(wide() ? z > zmin() * 1.050 ? zmin() : 1 : z > 1 ? 1 : 2, e.clientX, e.clientY); } tapped = n; }
  if (wide() && z < .6 && mine() && S.sel >= 0) return zoomAt(1, e.clientX, e.clientY);
  if (wide() && !(mine() && S.sel >= 0) && !b.dataset.d) { S.peek = i; whereAmI(); }
  boardTap(i);
};
function boardTap(i) {
  if (!mine() || S.swap || S.mode) return;
  if (S.draft.some(t => t.i === i)) { S.draft = S.draft.filter(t => t.i !== i); feel.lift(); return render(); }
  if (S.sel >= 0) place(S.sel, i);
}
function place(r, i) {
  const G = S.G, old = S.draft.find(t => t.r === r); S.msg = ''; S.sure = false;
  if (G.board[i] || G.bon[i] === '#' || S.draft.some(t => t.i === i && t.r !== r)) return render();
  S.sel = -1; if (letters()[r] === '_' && !(old && old.as)) { S.draft = S.draft.filter(t => t.r !== r); S.ask = [r, i]; $('blank').showModal(); return render(); }
  S.draft = S.draft.filter(t => t.r !== r).concat({ r, i, as: old ? old.as : '' }); feel.tap(); render(i);
}
$('letters').innerHTML = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map(l => `<button>${l}</button>`).join('');
$('letters').onclick = e => { if (e.target.tagName !== 'BUTTON' || !S.ask) return; const [r, i] = S.ask; S.ask = null; S.draft.push({ r, i, as: e.target.textContent }); feel.tap(); $('blank').close(); render(i); };

/* ---------- dragging ---------- */
let drag = null, moved = false;
document.addEventListener('pointerdown', e => {
  if (!e.isPrimary) return; moved = false; const b = e.target.closest && e.target.closest('#rack button,#board .draft');
  if (!b || page !== 'game' || !mine() || S.swap || S.mode && S.mode !== 'steal' || e.button) return;
  const r = b.dataset.r != null ? +b.dataset.r : S.draft.find(t => t.i === +b.dataset.i).r; drag = { r, b, x: e.clientX, y: e.clientY, id: e.pointerId, up: e.pointerType === 'mouse' ? 0 : 46 };
});
document.addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id) return;
  if (!drag.g) { if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 7) return; moved = true; feel.lift(); const g = drag.g = document.createElement('div'); g.id = 'ghost'; g.className = 'tile'; g.innerHTML = drag.b.innerHTML; g.style.width = g.style.height = Math.max(44, $('board').clientWidth / S.G.n * z * 1.1) + 'px'; document.body.append(g); drag.b.classList.add('lift'); }
  if (wide()) { const q = $('field').getBoundingClientRect(), Y = e.clientY - drag.up; if (Y > q.top && Y < q.bottom) { if (e.clientX < q.left + 34) tx += 9; if (e.clientX > q.right - 34) tx -= 9; if (Y < q.top + 34) ty += 9; if (Y > q.bottom - 34) ty -= 9; look(); } }
  const x = e.clientX, y = e.clientY - drag.up; drag.g.style.left = x + 'px'; drag.g.style.top = y + 'px'; if (drag.to) drag.to.classList.remove('over');
  const el = document.elementFromPoint(x, y), q = el && el.closest('#board button'); drag.to = q && !S.G.board[q.dataset.i] ? q : null; if (drag.to) drag.to.classList.add('over');
});
function drop(e) {
  if (!drag || e.pointerId !== drag.id) return; const d = drag; drag = null; if (!d.g) return; d.g.remove(); d.b.classList.remove('lift'); if (d.to) d.to.classList.remove('over'); setTimeout(() => moved = false, 60);
  if (S && S.mode === 'steal') { if (e.type !== 'pointercancel' && d.y - e.clientY > 90) return throwTile(d.r, e.clientX, e.clientY - d.up); return render(); }
  if (!S || !mine()) return S && render(); if (e.type === 'pointercancel') return render(); if (d.to) return place(d.r, +d.to.dataset.i);
  const q = document.elementFromPoint(e.clientX, e.clientY), o = q && q.closest('#rack button'); S.draft = S.draft.filter(t => t.r !== d.r); S.sel = -1;
  if (o) { const to = +o.dataset.r, a = S.order.indexOf(d.r), b = S.order.indexOf(to); S.order.splice(a, 1); S.order.splice(b, 0, d.r); } render();
}
document.addEventListener('pointerup', drop); document.addEventListener('pointercancel', drop);

/* ---------- board zoom: only the board moves ---------- */
let z = 1, tx = 0, ty = 0, tapped = 0; const fingers = new Map;
function look() {
  if (window.tableView && tableView()) return;
  const f = $('field'), b = $('board'), mx = Math.max(0, (b.offsetWidth * z - f.clientWidth) / 2), my = Math.max(0, (b.offsetHeight * z - f.clientHeight) / 2);
  const out = z > zmin() * 1.050, ox = wide() && out ? f.clientWidth * .4 : 0, oy = wide() && out ? f.clientHeight * .4 : 0; tx = Math.max(-mx - ox, Math.min(mx + ox, tx)); ty = Math.max(-my - oy, Math.min(my + oy, ty)); if (!ox) tx = Math.max(-mx, Math.min(mx, tx)), ty = Math.max(-my, Math.min(my, ty)); b.style.transform = z === 1 && !tx && !ty ? '' : `translate(${tx}px,${ty}px) scale(${z})`; drawMini(); $('zoomB').setAttribute('aria-label', out ? 'Show whole board' : 'Zoom board');
  $('zoomB').innerHTML = `<svg width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21M7.8 10.5h5.4${out ? '' : 'M10.5 7.8v5.4'}"/></svg>`;
}
const wide = () => !!S && S.G.bon.length !== S.G.n * S.G.n;
const zmin = () => wide() && $('board').offsetWidth ? Math.min($('field').clientWidth / $('board').offsetWidth, $('field').clientHeight / $('board').offsetHeight) : 1;
function fit() {
  z = 1; tx = ty = 0; const b = $('board'); if (S) { const G = S.G, R = G.bon.length / G.n; b.classList.toggle('wideb', wide()); b.style.setProperty('--n', G.n); b.style.setProperty('--rows', R); $('mini').hidden = !wide(); if (wide()) seeCell(G.last.length ? G.last[G.last.length >> 1] : G.start); } look();
}
function seeCell(i) { const b = $('board'), n = S.G.n, R = S.G.bon.length / n; tx = -((i % n + .5) / n - .5) * b.offsetWidth * z; ty = -(((i / n | 0) + .5) / R - .5) * b.offsetHeight * z; }
/* the little map in the corner of the world board */
const LANDC = { 1: '#f3b7a6', 2: '#b9d99b', 3: '#b7b3ea', 4: '#f2cf7a', 5: '#f0b3cf', 6: '#93d1cb', '~': '#c3dcf0' };
// the busiest spot of a continent: its newest word, or else its star
function landSpot(k) { const G = S.G, on = i => Wordlore.WORLD[i / G.n | 0][i % G.n] === String(k); if (!G.board[Wordlore.STARTS[k - 1]]) { const i = G.board.findIndex((t, i) => t && on(i)); if (i < 0) return Wordlore.STARTS[k - 1]; } const all = G.board.map((t, i) => t && on(i) ? i : -1).filter(i => i >= 0); return all[all.length >> 1]; }
// names the continent and country of the tile you placed, the square you tapped, or the middle of the screen
function whereAmI() {
  const p = $('place'); p.hidden = !wide(); if (p.hidden) return; const G = S.G, n = G.n, R = G.bon.length / n, b = $('board'), d = S.draft.length ? S.draft[S.draft.length - 1].i : S.peek; let i = d;
  if (i == null) { const x = Math.floor((.5 - tx / (b.offsetWidth * z)) * n), y = Math.floor((.5 - ty / (b.offsetHeight * z)) * R); let best = 1e9; G.bon.forEach((q, j) => { if (q === '#') return; const k = Math.hypot(j % n - x, (j / n | 0) - y) + (q === '~' ? .4 : 0); if (k < best) { best = k; i = j; } }); }
  const k = Wordlore.WORLD[i / n | 0][i % n], name = Wordlore.placeAt(i % n, i / n | 0), s = k > 0 ? E.landLead(G, k) : -1, whole = z <= zmin() * 1.050 && d == null, h = whole ? '<b>World map</b><span>Tap for the continents</span>' : `<b>${name}</b><span>${k > 0 ? Wordlore.LANDS[k] : 'Sea route'}</span>${k > 0 ? `<span>${s >= 0 ? `${esc(G.players[s].name)} leads with ${G.lands[k][s]}` : 'Nobody leads yet'}</span>` : ''}`;
  if (p.dataset.h !== h) { p.dataset.h = h; p.innerHTML = h; }
}
function drawMini() {
  whereAmI(); if (!wide() || $('mini').hidden) return; const c = $('mini'), x = c.getContext('2d'), G = S.G, n = G.n, k = 4, b = $('board'), f = $('field'); if (c.width !== n * k) { c.width = n * k; c.height = G.bon.length / n * k; } x.clearRect(0, 0, c.width, c.height);
  G.bon.forEach((q, i) => { if (q === '#') return; const Y = i / n | 0, X = i % n; x.fillStyle = G.board[i] ? '#3b3756' : LANDC[Wordlore.WORLD[Y][X]]; x.fillRect(X * k, Y * k, k, k); });
  E.openStars(G).forEach(i => { x.fillStyle = '#3b3756'; x.beginPath(); x.arc((i % n + .5) * k, ((i / n | 0) + .5) * k, 6, 0, 7); x.fill(); x.fillStyle = '#fff0b5'; x.beginPath(); x.arc((i % n + .5) * k, ((i / n | 0) + .5) * k, 3.500, 0, 7); x.fill(); });
  const w = b.offsetWidth * z, h = b.offsetHeight * z; x.strokeStyle = '#a8324c'; x.lineWidth = 3; x.strokeRect(Math.max(1, (.5 - (f.clientWidth / 2 + tx) / w) * c.width), Math.max(1, (.5 - (f.clientHeight / 2 + ty) / h) * c.height), Math.min(c.width - 2, f.clientWidth / w * c.width), Math.min(c.height - 2, f.clientHeight / h * c.height));
}
{ const go1 = e => { e.stopPropagation(); if (e.type === 'pointermove' && !e.buttons) return; const r = $('mini').getBoundingClientRect(), b = $('board'); if (z < .6) z = 1; tx = -((e.clientX - r.left) / r.width - .5) * b.offsetWidth * z; ty = -((e.clientY - r.top) / r.height - .5) * b.offsetHeight * z; look(); }; $('mini').addEventListener('pointerdown', go1); $('mini').addEventListener('pointermove', go1); }
function zoomAt(n, x, y) { if (S && S.table) return; const r = $('field').getBoundingClientRect(), fx = x - r.left - r.width / 2, fy = y - r.top - r.height / 2; n = Math.max(zmin(), Math.min(wide() ? 2 : 3, n)); tx = fx - (fx - tx) * n / z; ty = fy - (fy - ty) * n / z; z = n; look(); }
$('zoomB').onclick = () => { const r = $('field').getBoundingClientRect(); zoomAt(...(wide() ? [z > zmin() * 1.050 ? zmin() : 1] : [z > 1 ? 1 : 2]), r.left + r.width / 2, r.top + r.height / 2); };
$('field').addEventListener('wheel', e => { e.preventDefault(); zoomAt(z * Math.exp(-e.deltaY / 400), e.clientX, e.clientY); }, { passive: false });
$('field').addEventListener('pointerdown', e => { if (drag && drag.g) return; if (e.isPrimary) fingers.clear(); fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (fingers.size > 1) { drag = null; moved = true; } });
document.addEventListener('pointermove', e => {
  const p = fingers.get(e.pointerId); if (!p || drag) return; const dx = e.clientX - p.x, dy = e.clientY - p.y;
  if (fingers.size === 1) { if (z <= zmin() || S && S.table || !moved && Math.hypot(dx, dy) < 7) return; moved = true; S && (S.peek = null); tx += dx; ty += dy; look(); }
  else { const o = [...fingers].find(([k]) => k !== e.pointerId)[1], a = Math.hypot(p.x - o.x, p.y - o.y), b = Math.hypot(e.clientX - o.x, e.clientY - o.y); tx += dx / 2; ty += dy / 2; zoomAt(z * b / (a || 1), (e.clientX + o.x) / 2, (e.clientY + o.y) / 2); }
  p.x = e.clientX; p.y = e.clientY;
});
const up = e => { if (fingers.delete(e.pointerId) && !fingers.size && !drag) setTimeout(() => { if (!fingers.size) moved = false; }, 60); };
document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up); document.addEventListener('gesturestart', e => e.preventDefault());
addEventListener('resize', () => { if (page === 'game') { look(); clock(); } });

/* ---------- 60-second turns ---------- */
let tick = 0;
function clock() {
  const G = S && S.G, on = G && G.opt.blitz && G.phase === 'play' && !G.players[G.turn].bot && !S.away.has(G.turn) && !S.lost && page === 'game', d = $('drain'); d.toggleAttribute('hidden', !on); clearInterval(tick); if (!on) return;
  const k = G.gid + G.turnNo; if (S.ck !== k) { S.ck = k; S.till = Date.now() + (G.opt.secs || 60) * 1000; }
  const f = $('field'), r = d.firstElementChild; r.setAttribute('width', f.clientWidth - 6); r.setAttribute('height', f.clientHeight - 6); const s = S;
  const go1 = () => { if (S !== s || page !== 'game') return clearInterval(tick); const left = S.till - Date.now(); r.setAttribute('stroke-dashoffset', 100 - Math.max(0, left) / (G.opt.secs || 60) / 10); r.setAttribute('stroke', left < 10000 ? '#d9637c' : 'var(--line)');
    if (left <= 0 && boss() && (S.eps[G.turn] && G.turn !== S.seat ? left < -2500 : true)) { clearInterval(tick); unpop(); if ($('blank').open) $('blank').close(); act({ k: 'timeout' }); } }; go1(); tick = setInterval(go1, 200);
}

/* ---------- menu ---------- */
function leave() {
  const r = S.role; pop(`<h2>Leave this game?</h2><p>${r === 'host' ? 'The other phones wait for you. Your game is saved here, or one of them can carry on without you.' : r === 'client' ? 'You can come back through My games.' : 'It is saved under My games, so you can continue later.'}</p><button class="main" data-stay="1">Keep playing</button><button data-out="1">${S.G.opt.daily ? 'Leave' : 'Save and leave'}</button>`, d => { unpop(); if (d.out) go('home'); });
}
$('place').onclick = () => doing.lands();
$('menuB').onclick = () => {
  const G = S.G; pop(`<h2>Game menu</h2><p class="note">${LANGS[G.opt.lang]}${G.opt.lang === 'mix' ? ' languages' : ''}, ${{ solo: 'each for themselves', teams: 'two teams', coop: 'together' }[G.opt.mode]}, ${G.opt.check === 'live' ? 'live check' : 'challenge'}</p><button data-m="log">Moves and tiles left</button>${canTable() || S.table ? `<button data-m="table">${S.table ? 'Stop sharing one table' : 'Make one big table'}</button>` : ''}<button data-m="set">Colours and sound</button><button data-m="rules">Short rules</button><button data-m="out">${G.opt.daily ? 'Leave' : 'Save and leave'}</button><button class="main" data-shut>Back to game</button>`,
    d => { if (d.m === 'log') doing.log(); if (d.m === 'set') settings(); if (d.m === 'table') { unpop(); tableMenu(); } if (d.m === 'out') leave(); if (d.m === 'rules') pop(`<h2>Short rules</h2><ul style="display:grid;gap:8px"><li>Place tiles in one line, joined to a word on the board.</li><li>Every new word must be in the dictionary.</li><li>2L and 3L multiply a letter. 2W and 3W multiply the whole word. Each counts once.</li><li>All seven tiles in one turn: ${E.FULL_RACK} extra points.</li><li>A blank can be any letter but scores nothing.</li><li>The game ends when a player runs out of tiles and the bag is empty, or when everyone keeps skipping.</li></ul><button class="main" data-shut>Back to game</button>`); });
};

/* ---------- phone to phone ---------- */
let seen = {}, joining = null;
enter.near = () => {
  $('myname').value = me.name; joining = null; seen = {}; $('nearB').hidden = false;
  $('nearL').innerHTML = Net.ready ? '<p class="note">Keep Bluetooth and Wi-Fi switched on. You do not need internet or the same network. The other players also need Wordlay on their Android phones.</p>' : '<p class="v" style="background:var(--on)">Phone-to-phone play works in the Wordlay Android app. A web page is not allowed to connect to phones nearby.</p>';
  $('hostB').disabled = $('joinB').disabled = !Net.ready || !D;
};
$('myname').oninput = e => { me.name = me.names[0] = e.target.value; saveMe(); };
const named = () => { if (me.name.trim()) return true; $('myname').focus(); $('nearL').innerHTML = '<p class="v poor">Type your name first, so the others know who you are.</p>'; return false; };
$('hostB').onclick = () => { if (!named() || isFull()) return; near = true; lobby = { gid: Math.random().toString(36).slice(2, 8), players: [{ id: me.id, name: me.name.trim() }] }; Net.host(me.name.trim(), lobby.gid, me.id); page = 'setup'; go('setup'); };
$('joinB').onclick = () => { if (!named()) return; joining = {}; Net.find(me.name.trim(), '', me.id); $('nearB').hidden = true; drawFound(); };
function drawFound() {
  if (page !== 'near' || !joining) return; const l = Object.entries(seen);
  $('nearL').innerHTML = joining.room ? `<h3>${esc(joining.host)}'s game</h3>${joining.room.players.map(p => `<div class="phone"><b>${esc(p.name)}</b></div>`).join('')}<p class="note">${esc(joining.room.about)}</p><div class="phone"><i class="pulse"></i><span class="note">Waiting for ${esc(joining.host)} to start</span></div>`
    : (l.length ? l.map(([ep, x]) => `<div class="phone"><b>${esc(x.name)}'s game</b><button class="main" data-ep="${esc(ep)}">Join</button></div>`).join('') : '') + `<div class="phone"><i class="pulse"></i><span class="note">${esc(joining.note || 'Looking for games. Hold the phones close together.')}</span></div>`;
}
$('nearL').onclick = e => { const ep = e.target.dataset.ep; if (ep) { joining.note = 'Connecting to ' + seen[ep].name; Net.ask(ep); drawFound(); } };
function sendLobby() { if (!lobby) return; const o = me.opts, about = `${LANGS[o.lang]}${o.lang === 'mix' ? ' languages' : ''}, ${o.kids ? 'kids board' : SHAPES[o.shape].toLowerCase() + ' board'}, ${{ solo: 'each for themselves', teams: 'two teams', coop: 'together' }[o.mode]}${o.cat ? ', ' + Wordlore.CATS[o.cat].n : ''}${o.powers ? ', power tiles' : ''}${o.blitz ? ', 60-second turns' : ''}`; lobby.players.forEach(p => p.ep && Net.send(p.ep, { t: 'lobby', host: lobby.players[0].name, players: lobby.players.map(q => ({ name: q.name })), about })); }
// only accept a game from another phone when every part has the expected shape
const sound = g => !!g && g.v === 2 && g.n > 4 && g.n < 60 && Number.isInteger(g.n) && Array.isArray(g.board) && g.board.length % g.n === 0 && g.board.length === g.bon.length && (g.board.length === g.n * g.n && g.n < 16 || g.n === Wordlore.WORLD[0].length && g.board.length === g.n * Wordlore.WORLD.length) && (!g.opt.cat || !!Wordlore.CATS[g.opt.cat]) && (!g.lands || Object.values(g.lands).every(o => Object.values(o).every(Number.isFinite))) && g.board.every(t => !t || /^[A-Z]$/.test(t.l) && Number.isFinite(t.v)) && Array.isArray(g.bon) && g.bon.every(b => /^[.#~dtDT]$/.test(b)) && Object.values(g.val).every(Number.isFinite) && Array.isArray(g.players) && g.players.length < 5 && g.players.every(p => Number.isFinite(p.score) && Number.isFinite(p.hints || 0) && p.rack.every(l => /^[A-Z_?]$/.test(l))) && ['solo', 'teams', 'coop'].includes(g.opt.mode) && ['en', 'af', 'mix'].includes(g.opt.lang) && Number.isFinite(g.target) && (!g.starts || Array.isArray(g.starts) && g.starts.every(Number.isInteger)) && !g.opt.daily;
const stateFor = (s, bk) => ({ t: 'state', g: E.view(S.G, s), seat: s, bk });
function broadcast() { const bk = pack(S.G); for (const s in S.eps) if (Net.links.has(S.eps[s])) Net.send(S.eps[s], stateFor(+s, bk)); }
Object.assign(Net.on, {
  found(ep, label) { const x = Net.label(label); if (S && S.lost && x.gid === S.G.gid) { if (!S.asked) { S.asked = true; Net.ask(ep); setTimeout(() => S && (S.asked = false), 9000); } return; } seen[ep] = x; drawFound(); },
  gone(ep) { delete seen[ep]; drawFound(); },
  want(ep, label, code) {
    const x = Net.label(label);
    if (S && S.lost && x.gid === S.G.gid || S && S.role === 'host' && x.gid === S.G.gid && S.G.players.some(p => p.id && p.id === x.id)) return Net.accept(ep);
    if (!joining && (!lobby || lobby.players.length > 3) || S) return Net.reject(ep);
    pop(`<h2>${joining ? 'Join ' + esc(x.name) + '?' : esc(x.name) + ' wants to join'}</h2><p>Check that both phones show this number:</p><p class="code">${esc(code)}</p><div class="two"><button data-n="1">No</button><button class="main" data-y="1">${joining ? 'Yes, join' : 'Yes, let in'}</button></div>`, d => { unpop(); if (d.y) Net.accept(ep); else { Net.reject(ep); if (joining) { joining.note = ''; drawFound(); } } });
  },
  on(ep) {
    if (joining || S && S.lost) { if (joining) { joining.up = ep; joining.host = (seen[ep] || {}).name || 'Host'; } else { S.up = ep; } Net.quiet(); Net.send(ep, { t: 'hello', ver: 4, id: me.id, name: (me.name || 'Player').trim().slice(0, 14) }); }
  },
  no(ep) { unpop(); if (joining) { joining.note = 'That did not connect. Try again.'; drawFound(); } if (S) S.asked = false; },
  off(ep) {
    unpop(); if (lobby) { lobby.players = lobby.players.filter(p => p.ep !== ep); return drawSetup(); }
    if (joining && !S) { joining = {}; joining.note = 'The connection dropped. Looking again.'; Net.find(me.name.trim(), '', me.id); return drawFound(); }
    if (!S) return; if (S.role === 'client') { if (ep !== S.up || S.G.phase === 'over') return; S.lost = true; S.table = ''; fit(); S.asked = false; Net.find(me.name || 'Player', S.G.gid, me.id); return render(); }
    for (const s in S.eps) if (S.eps[s] === ep) { delete S.eps[s]; S.away.add(+s); S.table = ''; fit(); } if (S.G.phase !== 'over') render();
  },
  error(ep, text) { if (page === 'near' || !lobby && !S) { $('nearB').hidden = false; joining = null; $('nearL').innerHTML = `<p class="v poor">${esc(text)}</p>`; } else if (lobby) { lobby.note = text; drawSetup(); } else if (S) { S.netmsg = text; render(); } },
  msg(ep, m) {
    if (!m || typeof m !== 'object') return;
    if (m.t === 'hello') {
      if (m.ver !== 4) { tell('Different versions', 'Install the same version of Wordlay on both phones, then try again.'); return Net.drop(ep); }
      const id = String(m.id || ''), name = String(m.name || 'Player').slice(0, 14);
      if (S && S.role === 'host') { const s = S.G.players.findIndex(p => p.id && p.id === id); if (s < 0 || s === S.seat) return Net.drop(ep); S.eps[s] = ep; S.away.delete(s); if (S.sub && S.sub.has(s)) { S.sub.delete(s); S.G.players[s].bot = ''; } changed(true); return; }
      if (lobby) { if (lobby.players.length > 3 || lobby.players.some(p => p.id === id)) return Net.drop(ep); lobby.players.push({ id, name, ep }); feel.tap(); drawSetup(); } return;
    }
    if (m.t === 'act' && S && S.role === 'host') { const s = +Object.keys(S.eps).find(k => S.eps[k] === ep); if (s >= 0 && m.a && m.a.k !== 'bot' && m.a.k !== 'timeout') act(m.a, s); return; }
    if (['league', 'table', 'cell', 'draft'].includes(m.t)) return netMore(ep, m);
    if (m.t === 'lobby' && joining) { joining.room = m; joining.host = m.host; return drawFound(); }
    if (m.t === 'err' && S) { S.msg = String(m.m); feel.no(); return render(); }
    if (m.t === 'state' && sound(m.g) && m.g.players[m.seat]) { if (S && S.role === 'client') { S.G = m.g; S.seat = m.seat; S.bk = m.bk; S.lost = false; S.asked = false; changed(); } else if (joining) { const up = joining.up; joining = null; begin(m.g, 'client', m.seat, null); S.up = up; S.bk = m.bk; } }
  }
});
function net() {
  const n = $('net'), G = S.G, aw = [...S.away].filter(s => !G.players[s].bot); let h = '';
  if (S.role === 'client' && S.lost) h = `<span>Looking for the host phone</span>${S.bk ? '<button data-x="carry">Carry on from this phone</button>' : ''}`;
  else if (S.role === 'host' && aw.length && G.phase !== 'over') h = `<span>${esc(aw.map(s => G.players[s].name).join(' and '))} not connected, waiting</span>${aw.map(s => `<button data-x="bot" data-s="${s}">Computer plays for ${esc(G.players[s].name)}</button>`).join('')}`;
  if (S.netmsg && h) h += `<span class="note">${esc(S.netmsg)}</span>`; n.hidden = !h; n.innerHTML = h;
}
$('net').onclick = e => {
  const d = e.target.dataset;
  if (d.x === 'bot') { const s = +d.s; (S.sub = S.sub || new Set).add(s); S.G.players[s].bot = 'medium'; changed(true); }
  if (d.x === 'carry') pop('<h2>Carry on without the host?</h2><p>This phone takes over from the last move it received. The other players reconnect to you by themselves. Only do this if the host phone is really gone.</p><button class="main" data-y="1">Carry on from this phone</button><button data-shut>Keep waiting</button>', x => { if (x.y) { unpop(); const G = unpack(S.bk), s = S.seat; Net.stop(); begin(G, 'host', s); } });
};

/* ---------- dictionary ---------- */
const notes = {}; let words = [];
async function meanings(l) { if (notes[l]) return; notes[l] = 'wait'; try { const r = await fetch(`meanings-${l}.csv`); if (!r.ok) throw 0; notes[l] = '\n' + await r.text(); if ($('words2').open) search(); } catch (e) { notes[l] = ''; } }
function meaning(l, w, deep) {
  const T = notes[l]; if (!T || T === 'wait') return []; let o = [], i = T.indexOf('\n' + w + ',');
  while (i >= 0 && T.startsWith(w + ',', i + 1)) { const e = T.indexOf('\n', i + 1), x = T.slice(i + w.length + 2, e < 0 ? undefined : e), k = x.indexOf(','); o.push({ w, k: x.slice(0, k), m: x.slice(k + 2, -1) }); i = e; }
  if (o[0] && o[0].k === 'form') return meaning(l, o[0].m, 1);
  const rules = l === 'en' ? [[/ies$/, 'y'], [/ied$/, 'y'], [/ier$/, 'y'], [/iest$/, 'y'], [/s$/, ''], [/es$/, ''], [/(.)\1(ed|ing|er|est)$/, '$1'], [/(ed|ing|er|est)$/, ''], [/(ed|ing|er|est)$/, 'e'], [/ly$/, '']]
    : [[/^ge/, ''], [/(.)\1e$/, '$1'], [/e$/, ''], [/s$/, ''], [/(t|e)?jies?$/, ''], [/te$/, ''], [/([aeou])([^aeiou])e$/, '$1$1$2']];
  if (!o.length && !deep) for (const [a, b] of rules) if (a.test(w)) { const x = w.replace(a, b); if (x.length > 1 && D.lg(x) & (l === 'en' ? 1 : 2) && (o = meaning(l, x, 1)).length) break; } return o;
}
const starts = (list, w, n) => { let a = 0, b = list.length; while (a < b) { const m = a + b >> 1; list[m] < w ? a = m + 1 : b = m; } const o = []; while (o.length < n && list[a] && list[a].startsWith(w)) { if (list[a] !== w) o.push(list[a]); a++; } return o; };
const near1 = w => { const o = new Set; for (let i = 0; i <= w.length; i++) { const a = w.slice(0, i), b = w.slice(i); if (b) { o.add(a + b.slice(1)); if (b[1]) o.add(a + b[1] + b[0] + b.slice(2)); } for (const c of 'abcdefghijklmnopqrstuvwxyz') { o.add(a + c + b); if (b) o.add(a + c + b.slice(1)); } } return o; };
let ranks = {};
function spell(w, B) {
  let o = [...near1(w)].filter(x => x.length > 1 && D.lg(x) & B); if (!o.length && w.length > 3 && w.length < 10) { const f = new Set; for (const x of near1(w)) for (const y of near1(x)) if (D.lg(y) & B) f.add(y); o = [...f]; }
  const sc = x => (x[0] === w[0] ? 0 : 6) + Math.abs(x.length - w.length) * 2 + Math.log2(2 + Math.min(...['en', 'af'].map(l => ranks[l].has(x) ? ranks[l].get(x) : 60000))); return o.sort((a, b) => sc(a) - sc(b)).slice(0, 8);
}
const chipsOf = (t, a) => a.length ? `<div><h3 style="margin-bottom:6px">${t}</h3><div class="chips">${a.map(x => `<button data-w="${x}">${x}</button>`).join('')}</div></div>` : '';
function search() {
  const w = $('look').value.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''), f = $('found'), G = S && page === 'game' ? S.G : null, B = G ? { en: 1, af: 2, mix: 3 }[G.opt.lang] : 3;
  if (!w) return void (f.innerHTML = '<p class="note">Each letter you type is checked straight away. Type ê, ë and ô as e and o.</p>');
  if (!/^[a-z]+$/.test(w)) return void (f.innerHTML = '<p class="v poor">Use letters only</p>');
  const cat = G && G.opt.cat, nameHit = cat && Wordlore.catNames[cat].has(w), inCat = cat && Wordlore.catSet(cat, G.opt.lang).has(w);
  const g = D.lg(w), ok = (g & B || nameHit) && !(G && G.opt.kids && D.crude.has(w)), st = [...new Set([1, 2].filter(b => b & B).flatMap(b => starts(D.lists[b === 1 ? 'en' : 'af'], w, B === 3 ? 6 : 12)))], soon = w.length < 2 || st.length;
  let h = `<p class="v ${ok ? 'good' : soon ? '' : 'poor'}">${ok && !(g & B) ? `✓ ${w} is allowed in this category` : ok ? `✓ ${w} is valid in ${g === 3 && B === 3 ? 'English and Afrikaans' : g & B & 1 ? 'English' : 'Afrikaans'}` : soon ? w + ' is not a word yet, keep typing' : `✕ ${w} is not in the dictionary`}</p>`;
  if (ok && inCat) h += '<p class="note">★ This word fits the category and scores double.</p>';
  if (ok) for (const [b, l] of [[1, 'en'], [2, 'af']]) if (g & B & b) { const m = meaning(l, w); h += m.length ? `<div>${B === 3 && g === 3 || m[0].w !== w ? `<h3>${B === 3 && g === 3 ? LANGS[l] : ''}${m[0].w !== w ? ' from ' + m[0].w : ''}</h3>` : ''}<ul>${m.map(x => `<li><span class="note">${x.k}</span> <span class="m">${esc(x.m)}</span></li>`).join('')}</ul></div>` : notes[l] === 'wait' ? '<p class="note">Loading meanings</p>' : `<p><span class="note">No ${LANGS[l]} meaning stored.</span> <a href="https://en.wiktionary.org/wiki/${w}" target="_blank" rel="noopener">Look online</a></p>`; }
  if (ok && Wordlore.STORIES[w]) h += `<div class="v" style="background:var(--on);font-weight:500"><strong>Word story</strong><br>${esc(Wordlore.STORIES[w])}</div>`;
  if (!ok && w.length > 1) h += chipsOf('Did you mean', spell(w, B)); f.innerHTML = h + chipsOf('Words starting with ' + w, st); f.scrollTop = 0;
}
function openDict(w = '') { $('look').value = w.toLowerCase(); search(); $('words2').showModal(); w ? $('words2').querySelector('.main').focus() : $('look').focus(); meanings('en'); meanings('af'); }
$('look').oninput = search; $('found').onclick = e => { const w = e.target.dataset.w; if (w) { $('look').value = w; search(); } };

/* ---------- start ---------- */
async function boot() {
  const el = $('dict'), files = { en: 'words-en', af: 'words-af', cen: 'common-en', caf: 'common-af', crude: 'crude' }; let n = 0; enter.home();
  try {
    const src = Object.fromEntries(await Promise.all(Object.entries(files).map(async ([k, f]) => {
      const r = await fetch(f + '.csv'); if (!r.ok) throw 0; const rd = r.body.getReader(), dec = new TextDecoder; let s = '';
      for (;;) { const { done, value } = await rd.read(); if (done) break; n += value.length; s += dec.decode(value, { stream: true }); el.textContent = `Loading dictionaries, ${(n / 1e6).toFixed(1)} MB`; }
      return [k, s.replace(/\r/g, '').trim().split('\n').slice(1)];
    })));
    D = E.makeDict(src); ranks = { en: new Map(src.cen.map((w, i) => [w, i])), af: new Map(src.caf.map((w, i) => [w, i])) };
    el.textContent = `${src.en.length.toLocaleString('en-ZA')} English and ${src.af.length.toLocaleString('en-ZA')} Afrikaans words ready`;
  } catch (e) { el.innerHTML = 'The dictionaries did not load. <button id="retry">Try again</button>'; $('retry').onclick = boot; }
  if (page === 'home') enter.home();
  if (D && !me.seen) { me.seen = 1; saveMe(); pop('<h2>Welcome to Wordlay</h2><p>New to word games? A short guide shows you how to play in about two minutes.</p><button class="main" data-r="1">Show me how</button><button data-shut>I know how to play</button>' + (I18n.lang === 'en' ? '<button data-af="1" data-nt>Wys die app in Afrikaans</button>' : ''), d => { if (d.r) { unpop(); go('rules'); } if (d.af) setUi('af'); }); }
}
