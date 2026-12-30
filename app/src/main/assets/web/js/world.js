/* Wordlay world: journey, bosses, ghost match, family league, coach, game film, thrown tiles, shared table. */
'use strict';
const toast = t => { const o = $('toast'); if (o) o.remove(); const d = document.createElement('div'); d.id = 'toast'; d.setAttribute('role', 'status'); d.textContent = t; document.body.append(d); setTimeout(() => d.remove(), 3100); };
const sv = s => `<svg viewBox="0 0 100 100" aria-hidden="true">${s}</svg>`, P = (d, f, x = '') => `<path d="${d}" fill="${f}" ${x}/>`, C = (x, y, r, f) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`, RR = (x, y, w, h, f, r = 2) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}"/>`;
const PIC = {
  cape: P('M0 78Q30 58 50 66T100 60V100H0Z', '#7fa6a0') + P('M44 66L47 24H59L62 63Z', '#fffdf7') + P('M45.500 46H60.500L61 54H45Z', '#d9637c') + RR(46, 14, 14, 11, '#fff0b5') + P('M43 15L53 5 63 15Z', '#d9637c') + P('M0 88Q12 82 25 88T50 88 75 88 100 88V100H0Z', '#5f9db8'),
  stel: P('M0 80H100V100H0Z', '#8fb573') + RR(16, 48, 68, 34, '#fffdf7') + P('M12 50L22 34H78L88 50Z', '#7a6a62') + P('M36 50V36Q38 26 44 28 50 14 56 28 62 26 64 36V50Z', '#fffdf7') + RR(44, 60, 12, 22, '#5f7f57') + RR(24, 58, 11, 12, '#5f7f57') + RR(65, 58, 11, 12, '#5f7f57') + C(90, 60, 13, '#5f8f55') + RR(88, 66, 4, 18, '#7a5c45'),
  knys: [[22, 60, 24], [52, 46, 30], [80, 62, 22]].map(([x, y, r]) => RR(x - 4, y, 8, 40, '#7a5c45') + C(x, y, r, '#5f9470') + C(x - r * .3, y - r * .3, r * .5, '#82b28d')).join('') + P('M0 92H100V100H0Z', '#7fb0a0'),
  oudt: P('M0 88H100V100H0Z', '#d9b36a') + RR(42, 62, 4, 28, '#c98f84') + RR(54, 62, 4, 28, '#c98f84') + `<ellipse cx="50" cy="54" rx="25" ry="17" fill="#3b3756"/>` + P('M24 50Q8 40 12 60 20 62 27 58Z', '#fffdf7') + P('M68 52Q80 36 76 18', 'none', 'stroke="#d9a79c" stroke-width="6" stroke-linecap="round"') + C(76, 16, 7, '#d9a79c') + P('M81 14L93 18 81 20Z', '#e9a24a') + C(77, 14, 2, '#3b3756'),
  graa: P('M0 90V48Q10 40 16 48L22 30H34L38 90Z', '#b8755a') + P('M100 90V40Q90 34 82 42L76 24H64L60 90Z', '#a5644c') + P('M0 82Q50 68 100 82V100H0Z', '#d9a066') + C(50, 34, 10, '#fff0b5'),
  kimb: `<ellipse cx="50" cy="62" rx="46" ry="26" fill="#b79a82"/><ellipse cx="50" cy="64" rx="36" ry="19" fill="#8d715c"/><ellipse cx="50" cy="68" rx="24" ry="11" fill="#6fa8a4"/>` + P('M36 22H64L72 32 50 56 28 32Z', '#cfe9f5') + P('M36 22L50 32 64 22M28 32H72M50 32V56', 'none', 'stroke="#8cbcd2" stroke-width="2"'),
  bloe: RR(48, 48, 4, 44, '#5f8f55') + P('M50 74Q34 70 30 58 46 58 50 74ZM50 66Q66 62 70 50 54 50 50 66Z', '#7fae72') + [0, 72, 144, 216, 288].map(a => `<ellipse cx="50" cy="20" rx="12" ry="15" fill="#e9758f" transform="rotate(${a} 50 32)"/>`).join('') + C(50, 32, 11, '#f7b9c6'),
  clar: P('M0 90L0 50 18 40 40 44 46 90Z', '#e0a56c') + P('M40 90L52 28 86 34 100 60V90Z', '#cf8c56') + P('M52 28L86 34 90 42 50 40Z', '#f0c68f') + P('M0 84Q50 74 100 84V100H0Z', '#8fb573'),
  durb: C(76, 24, 12, '#fff0b5') + P('M0 100V66Q24 20 58 34 78 44 66 58 56 48 48 58 46 80 100 78V100Z', '#4f9fb8') + P('M58 34Q78 44 66 58 60 50 52 52 62 46 50 38Z', '#fffdf7') + P('M30 74L62 66 60 72Z', '#d9637c'),
  jobu: RR(14, 52, 14, 40, '#8f86b5') + RR(72, 44, 14, 48, '#a79fc9') + RR(56, 58, 14, 34, '#b9b2d6') + RR(38, 26, 7, 66, '#6b6391') + `<ellipse cx="41.500" cy="26" rx="13" ry="8" fill="#d9637c"/>` + RR(40, 6, 3, 14, '#6b6391') + P('M0 90H100V100H0Z', '#b98f35'),
  pret: RR(46, 52, 9, 42, '#7a5c45') + P('M50 66L30 46M52 62L74 44', 'none', 'stroke="#7a5c45" stroke-width="5"') + [[28, 42, 18], [50, 28, 22], [74, 42, 19], [50, 48, 16]].map(([x, y, r]) => C(x, y, r, '#a98be0')).join('') + [[24, 38], [46, 22], [70, 36], [56, 44]].map(([x, y]) => C(x, y, 6, '#c9b2f0')).join('') + P('M10 92Q50 84 90 92V100H10Z', '#cbb5ee'),
  mbom: P('M0 88H100V100H0Z', '#a9c77e') + `<ellipse cx="46" cy="54" rx="28" ry="21" fill="#a19cae"/>` + RR(26, 64, 11, 27, '#a19cae') + RR(54, 64, 11, 27, '#928da0') + C(74, 44, 16, '#a19cae') + P('M64 32Q50 30 52 50 60 60 68 54Z', '#b7b2c2') + P('M86 46Q94 60 88 78', 'none', 'stroke="#a19cae" stroke-width="8" stroke-linecap="round"') + P('M80 56Q86 64 94 60L92 65Q84 68 77 60Z', '#fffdf7') + C(78, 41, 2.200, '#3b3756'),
  polo: P('M0 84L30 40 48 62 68 30 100 84Z', '#c08a5e') + P('M30 40L40 53 24 50ZM68 30L82 52 58 46Z', '#ecc79a') + P('M0 80H100V100H0Z', '#d9b36a') + P('M22 92L14 72 24 80 26 62 32 80 42 72 32 92Z', '#6f9f6b'),
  musi: C(74, 30, 15, '#fbdc9a') + P('M36 92Q42 60 36 46H64Q58 60 64 92Z', '#a5755c') + P('M40 48Q26 40 18 26M44 48Q40 34 34 18M52 48Q54 30 52 14M58 48Q66 34 72 20M60 50Q74 42 84 34', 'none', 'stroke="#a5755c" stroke-width="6" stroke-linecap="round"') + [[18, 24], [34, 15], [52, 11], [72, 17], [85, 32]].map(([x, y]) => C(x, y, 8, '#7fa66a')).join('') + P('M0 90H100V100H0Z', '#c9764f'),
  ostrich: P('M44 100Q40 60 50 44', 'none', 'stroke="#d9a79c" stroke-width="15"') + C(54, 34, 20, '#d9a79c') + P('M68 28L94 38 68 44Z', '#e9a24a') + C(56, 28, 8, '#fffdf7') + C(58, 28, 4, '#3b3756') + P('M42 18L36 4M50 15L49 1M58 15L64 3', 'none', 'stroke="#3b3756" stroke-width="3" stroke-linecap="round"'),
  hyena: C(24, 24, 13, '#9c8468') + C(76, 24, 13, '#9c8468') + P('M18 40Q50 8 82 40 84 74 50 92 16 74 18 40Z', '#c4a67e') + P('M34 62Q50 48 66 62 62 88 50 90 38 88 34 62Z', '#6b5848') + C(37, 46, 5, '#3b3756') + C(63, 46, 5, '#3b3756') + P('M38 72Q50 84 62 72L58 78 54 74 50 80 46 74 42 78Z', '#fffdf7') + [[28, 58], [72, 58], [50, 28], [40, 32], [62, 34]].map(([x, y]) => C(x, y, 3, '#8d7355')).join(''),
  tortoise: P('M12 72Q14 26 50 26T88 72Z', '#8fa765') + P('M50 26V72M31 34L28 72M69 34L72 72M16 56H84', 'none', 'stroke="#667a45" stroke-width="4"') + RR(20, 70, 16, 16, '#b9a878', 6) + RR(62, 70, 16, 16, '#b9a878', 6) + C(90, 58, 10, '#b9a878') + C(93, 55, 2.300, '#3b3756') + RR(10, 68, 80, 8, '#758b50', 4),
  leopard: C(22, 22, 12, '#e3ac56') + C(78, 22, 12, '#e3ac56') + P('M14 44Q18 14 50 14T86 44Q86 78 50 92 14 78 14 44Z', '#f2c572') + `<ellipse cx="50" cy="68" rx="20" ry="16" fill="#fff6e0"/>` + P('M28 44Q36 36 44 46 34 50 28 44ZM72 44Q64 36 56 46 66 50 72 44Z', '#5fae8b') + C(37, 44, 3, '#3b3756') + C(63, 44, 3, '#3b3756') + P('M43 58H57L50 66Z', '#3b3756') + P('M50 66V72M50 72Q42 78 36 72M50 72Q58 78 64 72', 'none', 'stroke="#3b3756" stroke-width="3" stroke-linecap="round"') + [[38, 24], [50, 28], [62, 24], [24, 54], [76, 54], [26, 66], [74, 66]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.500" fill="none" stroke="#7a5430" stroke-width="3"/>`).join(''),
  cup: P('M28 14H72V40Q72 62 50 64 28 62 28 40Z', '#f2c14e') + P('M28 22H14Q14 46 32 46M72 22H86Q86 46 68 46', 'none', 'stroke="#f2c14e" stroke-width="6"') + RR(45, 62, 10, 16, '#dba93a') + RR(30, 76, 40, 11, '#b9862a', 4) + P('M36 20H44V44Q38 40 36 32Z', '#fae3a0')
};
const crash = f => { try { f(); } catch (e) { console.error(e); } };

/* ---------- starting special games ---------- */
const plain = () => ({ lang: me.opts.lang, shape: 'classic', mode: 'solo', check: 'live', powers: false, blitz: false, kids: false, hints: 2 });
const localsFor = t => { const [en, af] = t.w.split('|').map(Wordlore.L), l = me.opts.lang; return (l === 'en' ? en : l === 'af' ? af : en.concat(af)).map(w => w.toUpperCase()); };
function startBoss(id, extra = {}) { if (isFull()) return; const b = Wordlore.BOSSES[id], o = { ...plain(), kind: 'boss', bossId: id, ...extra }; if (id === 'ostrich') Object.assign(o, { blitz: true, secs: 35 }); begin(E.newGame(o, [{ name: me.name || tr('You'), id: me.id }, { name: tr(b.n), bot: b.lv, boss: id }]), 'local'); }
function startTown(t) {
  const x = { kind: 'town', town: t.id, shape: t.shape, local: localsFor(t) }; if (t.boss) return startBoss(t.boss, x);
  if (isFull()) return;
  begin(E.newGame({ ...plain(), ...x, mode: 'coop', turns: t.turns, target: t.turns * t.per, full: true }, [{ name: me.name || tr('You'), id: me.id }]), 'local');
}
const starsOf = (G, s) => { const t = Wordlore.TOWNS.find(x => x.id === G.opt.town); if (t && t.boss) { const d = G.players[0].score - G.players[1].score; return d <= 0 ? 0 : d >= 50 ? 3 : d >= 20 ? 2 : 1; } const r = G.players[0].score / G.target; return r >= 1.600 ? 3 : r >= 1.250 ? 2 : r >= 1 ? 1 : 0; };
const star3 = n => '★'.repeat(n) + '☆'.repeat(3 - n);

/* ---------- journey ---------- */
enter.journey = () => {
  const J = load('journey', {}), T = Wordlore.TOWNS, at = T.findIndex(t => !J[t.id]), now = at < 0 ? T.length : at, tot = T.reduce((a, t) => a + (J[t.id] || 0), 0);
  $('journeyP').innerHTML = `<div class="bar"><button class="icon" data-go="home" aria-label="Back">${ic('back')}</button><h2>Journey north</h2><b>★ ${tot} / ${T.length * 3}</b></div><div id="road">${T.map((t, i) => ({ t, i })).reverse().map(({ t, i }) => `<button class="town${i > now ? ' lock' : ''}${i === now ? ' now' : ''}" data-t="${i}" style="background:${t.b}" ${i > now ? 'aria-disabled="true"' : ''}>${sv(PIC[t.id])}<span><b>${i + 1}. ${t.n}</b>${i > now ? 'Not reached yet' : J[t.id] ? `<span class="stars" aria-label="${J[t.id]} of 3 stars">${star3(J[t.id])}</span>` : t.boss ? 'Boss: ' + Wordlore.BOSSES[t.boss].n : 'You are here'}</span></button>`).join('')}</div>`;
  const n = $('journeyP').querySelector('.now'); if (n) setTimeout(() => n.scrollIntoView({ block: 'center' }), 0);
};
$('journeyP').onclick = e => {
  const b = e.target.closest('[data-t]'); if (!b) return; const t = Wordlore.TOWNS[+b.dataset.t]; if (b.classList.contains('lock')) return toast('Finish the town before this one first');
  const B = t.boss && Wordlore.BOSSES[t.boss], g = t.turns * t.per;
  pop(`<div style="background:${t.b};border-radius:16px;display:grid;place-items:center;padding:10px">${sv(PIC[t.id]).replace('<svg', '<svg width="130" height="130"')}</div><h2>${t.n}</h2><p>${t.x}</p><p><strong>${B ? `Beat ${B.n}. ${B.x}` : `Score ${g} points in ${t.turns} turns.`}</strong></p><p class="note">${B ? 'Win by 20 for two stars, or by 50 for three.' : `${Math.ceil(g * 1.250)} points earn two stars, ${Math.ceil(g * 1.600)} earn three.`}</p><div><h3 style="margin-bottom:6px">Local words, +${E.LOCAL} each</h3><div class="found">${localsFor(t).map(w => `<span style="color:var(--ink)">${w.toLowerCase()}</span>`).join('')}</div></div><button class="main" data-y="1">Play</button><button data-shut>Back</button>`, d => { if (d.y) { unpop(); startTown(t); } });
};

/* ---------- bosses ---------- */
$('bossB').onclick = () => { const W = load('bosses', {}); pop(`<h2>Boss battles</h2>${Object.entries(Wordlore.BOSSES).map(([k, b]) => `<button class="boss" data-b="${k}">${sv(PIC[k])}<span><b>${b.n}</b>${W[k] ? ' <span class="stars">✓</span>' : ''}<small>${b.t}. ${b.x}</small></span></button>`).join('')}<button data-shut>Back</button>`, d => { if (d.b) { unpop(); startBoss(d.b); } }); };

/* ---------- ghost match ---------- */
$('ghostB').onclick = () => {
  const g = load('ghost', null); if (!g) return tell('No ghost yet', 'Finish a normal game with at least five turns. Your best one becomes the ghost you play against.');
  const avg = Math.round(g.line.reduce((a, l) => a + l.p, 0) / g.line.length);
  pop(`<h2>Ghost match</h2><p>Play against your own best game from ${nice(g.d)}, turn by turn: ${g.line.length} turns, ${avg} points per turn.</p><p class="note">You get a new board and new tiles. If you win, today's game becomes the ghost.</p><button class="main" data-y="1">Face the ghost</button><button data-shut>Back</button>`, d => { if (d.y) { unpop(); if (isFull()) return; const tot = g.line.reduce((a, l) => a + l.p, 0); begin(E.newGame({ ...plain(), lang: g.lang, shape: 'fresh', mode: 'coop', kind: 'ghost', hints: 0, turns: g.line.length, target: tot + 1, full: true, ghost: g.line }, [{ name: me.name || tr('You'), id: me.id }]), 'local'); } });
};
function keepGhost(G, s) { // best average per turn wins the ghost's place
  const line = G.hist.filter(h => h.s === s).map(h => ({ p: h.lost ? 0 : h.pts, w: h.w[0] || '' })), avg = l => l.reduce((a, x) => a + x.p, 0) / l.length, o = load('ghost', null);
  if (line.length < 5 || G.opt.kids || G.opt.daily || G.opt.kind === 'town') return; if (!o || avg(line) > avg(o.line)) { store('ghost', { d: today(), lang: G.opt.lang, line }); S.newGhost = true; }
}

/* ---------- family league ---------- */
const SEASON = 10; const nm = s => String(s).trim().toLowerCase();
const tidy = L => L && typeof L.id === 'string' && Array.isArray(L.members) && Array.isArray(L.games) ? { id: L.id.slice(0, 12), name: String(L.name).slice(0, 24), members: L.members.slice(0, 8).map(m => String(m).slice(0, 14)), games: L.games.filter(g => g && g.gid && g.d && g.r).slice(-300).map(g => ({ gid: String(g.gid).slice(0, 12), d: String(g.d).slice(0, 10), r: Object.fromEntries(Object.entries(g.r).slice(0, 4).map(([k, v]) => [String(k).slice(0, 14), +v || 0])), w: g.w ? { n: String(g.w.n).slice(0, 14), t: String(g.w.t).slice(0, 13), p: +g.w.p || 0 } : null })) } : null;
function season(L, k) { // the table of one season: win 3, draw 1, best word of the game 1
  const T = {}; L.members.forEach(m => T[nm(m)] = { n: m, g: 0, w: 0, pts: 0, s: 0 }); const gs = L.games.slice(k * SEASON, (k + 1) * SEASON);
  gs.forEach(g => { const m = Math.max(...Object.values(g.r)), top = Object.keys(g.r).filter(n => g.r[n] === m); for (const n in g.r) { const t = T[nm(n)]; if (!t) continue; t.g++; t.s += g.r[n]; if (top.includes(n)) { if (top.length > 1) t.pts++; else { t.w++; t.pts += 3; } } } if (g.w && T[nm(g.w.n)]) T[nm(g.w.n)].pts++; });
  return { gs, rows: Object.values(T).sort((a, b) => b.pts - a.pts || b.s - a.s) };
}
const holder = L => { for (let i = L.games.length - 1; i >= 0; i--) { const r = L.games[i].r, m = Math.max(...Object.values(r)), t = Object.keys(r).filter(n => r[n] === m); if (t.length === 1) return t[0]; } return ''; };
function addLeague(G) {
  const L = load('league', null); if (!L || G.opt.mode !== 'solo' || G.players.some(p => p.bot)) return; const mem = new Set(L.members.map(nm)); if (G.players.length < 2 || !G.players.every(p => mem.has(nm(p.name))) || new Set(G.players.map(p => nm(p.name))).size < G.players.length || L.games.some(g => g.gid === G.gid)) return;
  const was = holder(L), b = G.log.filter(l => l.w.length && l.p).reduce((a, l) => !a || l.p > a.p ? l : a, null); L.games.push({ gid: G.gid, d: today(), r: Object.fromEntries(G.players.map(p => [p.name, p.score])), w: b ? { n: b.n, t: b.w[0].w, p: b.p } : null }); store('league', L);
  const h = holder(L); if (h && nm(h) !== nm(was)) setTimeout(() => toast(`The ${L.name} trophy moves to ${h}`), 1200);
}
function mergeLeague(x) { // both phones end up with every game
  const o = tidy(x), L = load('league', null); if (!o || !o.members.some(m => nm(m) === nm(me.name))) return; if (!L) { store('league', o); return toast('You joined the league ' + o.name); } if (L.id !== o.id) return;
  const g = new Map(L.games.concat(o.games).map(z => [z.gid, z])); L.games = [...g.values()].sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : a.gid < b.gid ? -1 : 1); L.members = [...new Map(L.members.concat(o.members).map(m => [nm(m), m])).values()].slice(0, 8); store('league', L);
}
enter.league = () => {
  const L = load('league', null), hd = `<div class="bar"><button class="icon" data-go="home" aria-label="Back">${ic('back')}</button><h2>${L ? esc(L.name) : 'Family league'}</h2></div>`;
  if (!L) { $('leagueP').innerHTML = hd + `<div id="cup">${sv(PIC.cup)}<strong>One trophy, and it moves to every winner</strong></div><p>Start a league for the people you play with most. Every game between members counts by itself, on one phone or phone to phone.</p><div class="group"><h3><label for="lgn">League name</label></h3><input type="text" id="lgn" maxlength="24" placeholder="Family league"></div><div class="group"><h3>Players</h3>${[0, 1, 2, 3, 4, 5].map(i => `<input type="text" id="lgm${i}" maxlength="14" aria-label="League player ${i + 1}" placeholder="${i < 2 ? 'Name' : 'Name, if you need it'}" value="${i ? '' : esc(me.name)}">`).join('')}</div><p class="note">Use the same names when you play, otherwise a game does not count.</p><button class="main" data-l="make">Start league</button>`; return; }
  const k = Math.max(0, Math.ceil(L.games.length / SEASON) - 1), full = L.games.length && L.games.length % SEASON === 0, { gs, rows } = season(L, k), h = holder(L), champs = [...Array(full ? k + 1 : k)].map((_, i) => season(L, i).rows[0].n);
  $('leagueP').innerHTML = hd + `<div id="cup">${sv(PIC.cup)}<strong style="font-size:20px">${h ? esc(h) + ' has the trophy' : 'Nobody has the trophy yet'}</strong><span class="note">Win a league game to take it</span></div>
  <div class="group"><h3>Season ${k + 1}, game ${gs.length} of ${SEASON}</h3><table class="lg"><thead><tr><th>Player</th><th>Games</th><th>Won</th><th>Scored</th><th>Points</th></tr></thead><tbody>${rows.map(r => `<tr><td><strong>${esc(r.n)}</strong></td><td>${r.g}</td><td>${r.w}</td><td>${r.s}</td><td><strong>${r.pts}</strong></td></tr>`).join('')}</tbody></table><p class="note">A win is 3 points, a draw 1, and the best word of the game 1.</p></div>
  ${champs.length ? `<div class="group"><h3>Champions</h3>${champs.map((c, i) => `<p>Season ${i + 1}: <strong>${esc(c)}</strong></p>`).join('')}</div>` : ''}${L.games.length ? `<div class="group"><h3>Latest games</h3><ul class="log" style="max-height:none">${L.games.slice(-6).reverse().map(g => `<li><span>${esc(nice(g.d))}: ${Object.entries(g.r).sort((a, b) => b[1] - a[1]).map(([n, s]) => esc(n) + ' ' + s).join(', ')}</span></li>`).join('')}</ul></div>` : ''}
  <div class="group"><input type="text" id="lgadd" maxlength="14" aria-label="New league player" placeholder="Add a player"><div class="two"><button data-l="add">Add player</button><button data-l="end">Delete league</button></div></div>`;
};
$('leagueP').onclick = e => {
  const d = e.target.dataset.l, L = load('league', null); if (d === 'make') { const m = [0, 1, 2, 3, 4, 5].map(i => $('lgm' + i).value.trim()).filter(Boolean); if (new Set(m.map(nm)).size < 2) return tell('Add at least two different names'); store('league', { id: Math.random().toString(36).slice(2, 10), name: $('lgn').value.trim() || tr('Family league'), members: [...new Map(m.map(x => [nm(x), x])).values()], games: [] }); enter.league(); }
  if (d === 'add') { const n = $('lgadd').value.trim(); if (!n || L.members.some(m => nm(m) === nm(n))) return; if (L.members.length > 7) return tell('A league has room for 8 players'); L.members.push(n); store('league', L); enter.league(); }
  if (d === 'end') pop(`<h2>Delete this league?</h2><p>The table and ${plural(L.games.length, 'game')} disappear from this phone and cannot be brought back.</p><button class="main" data-shut>Keep it</button><button data-y="1">Delete league</button>`, x => { if (x.y) { unpop(); store('league', null); enter.league(); } });
};

/* ---------- after every play ---------- */
window.onPlay = (l, first) => {
  if (first || !l) return; const G = S.G;
  if (l.th) { const to = shown() === l.th.to && S.seat != null; if (to) { flyIn(l.th.l, l.n); feel.play(0); } else if (l.s !== shown()) feel.other(); }
  if (l.k === 'steal' || l.k === 'freeze') { toast(`${l.n} ${l.t}`); feel.no(); }
  if (l.k === 'guessed') { feel.win(); toast(`${l.n} ${l.t}`); }
  if (!l.p) return; const f = Live.of(l.w); if (/hidden theme/.test(l.t)) toast(`${l.w[0].w} fits the hidden theme: +${E.THEME}`);
  if (f) setTimeout(() => { if (!S || page !== 'game') return; Live.go(f.k, S.G.last); if (S.role === 'local' ? !G.players[l.s].bot : l.s === S.seat) { const o = load('living', {}); if (!o[f.w]) { o[f.w] = today(); store('living', o); toast(`${f.w.toUpperCase()} is a living word! ${Object.keys(o).length} of ${Object.keys(Wordlore.live).length} found`); } } }, 350);
};
window.onOver = (G, s) => crash(() => {
  keepGhost(G, s); addLeague(G); if (G.opt.kind === 'boss' || G.opt.bossId) if (G.won.includes(0) && !G.draw) { const b = load('bosses', {}); b[G.opt.bossId] = today(); store('bosses', b); }
  if (G.opt.town) { const J = load('journey', {}), n = starsOf(G); S.stars = n; if (n > (J[G.opt.town] || 0)) { J[G.opt.town] = n; store('journey', J); } if (n) setTimeout(() => page === 'game' && Live.go('party', S.G.last), 500); }
  if (S.role !== 'local') { const L = load('league', null); if (L) (S.role === 'host' ? Object.values(S.eps) : [S.up]).forEach(ep => ep && Net.links.has(ep) && Net.send(ep, { t: 'league', l: L })); }
});

/* ---------- throwing a tile ---------- */
function fly(l, x0, y0, x1, y1, ms, done) { const d = document.createElement('div'); d.className = 'tile flying'; d.textContent = l === '_' ? '' : l; d.style.left = x0 + 'px'; d.style.top = y0 + 'px'; document.body.append(d); const a = d.animate([{ transform: 'none' }, { transform: `translate(${x1 - x0}px,${y1 - y0}px) rotate(${y1 < y0 ? 540 : -540}deg)` }], { duration: ms, easing: 'cubic-bezier(.3,.6,.4,1)', fill: 'forwards' }); a.onfinish = () => { d.remove(); done && done(); }; }
function throwTile(r, x, y) { const l = letters()[r]; Live.sounds.wind && me.sound && ac && Live.sounds.wind(); buzz(30); fly(l, x, y, x + (x - innerWidth / 2) * .4, -90, 330); setTimeout(() => S && mine() && S.mode === 'steal' && act({ k: 'power', p: 'steal', to: S.to, r }), 260); }
function flyIn(l, n) { fly(l || '', innerWidth / 2, -80, innerWidth / 2, innerHeight - 130, 620, () => { buzz(80); feel.tap(); }); toast(`${n} threw you ${l === '_' ? 'a blank' : 'the letter ' + l} and took one of yours`); }

/* ---------- two phones as one table ---------- */
window.tableView = () => { // each phone shows its half, twice as wide together
  if (!S || !S.table) return false; const f = $('field'), b = $('board'), k = Math.min(2 * f.clientWidth, f.clientHeight) / b.offsetWidth; z = k; ty = 0; tx = (S.table === 'left' ? 1 : -1) * f.clientWidth / 2; b.style.transform = `translate(${tx}px,0) scale(${k})`; return true;
};
const other = () => S.role === 'host' ? Object.values(S.eps)[0] : S.up;
const canTable = () => S && S.role !== 'local' && S.G.phase !== 'over' && S.G.players.length === 2 && !wide() && S.G.players.every(p => !p.bot) && !S.lost && other() && Net.links.has(other());
function setTable(side, tell1) { S.table = side; S.peer = null; if (tell1) Net.send(other(), { t: 'table', side: side ? side === 'left' ? 'right' : 'left' : '' }); fit(); render(); if (side) toast(`One table: this phone is the ${side} half. Push the phones together.`); else toast('Each phone shows the whole board again'); }
window.tableMenu = () => S.table ? setTable('', true) : pop('<h2>One big table</h2><p>Lay the two phones side by side. The board stretches across both. Tap a tile on your phone, then a square on either one.</p><div class="two"><button class="main" data-s="left">This is the left phone</button><button class="main" data-s="right">This is the right phone</button></div><button data-shut>Not now</button>', d => { if (d.s) { unpop(); setTable(d.s, true); } });
window.netMore = (ep, m) => {
  if (m.t === 'league') return mergeLeague(m.l); if (!S || ep !== other() || S.G.players.length !== 2) return;
  if (m.t === 'table' && ['left', 'right', ''].includes(m.side)) return setTable(m.side, false); if (!S.table) return;
  if (m.t === 'cell' && mine() && Number.isInteger(m.i) && m.i >= 0 && m.i < S.G.board.length) return boardTap(m.i);
  if (m.t === 'draft' && Array.isArray(m.p) && !mine()) { S.peer = m.p.filter(t => Number.isInteger(t.i) && /^[A-Z]$/.test(t.l)).slice(0, 7).map(t => ({ i: t.i, l: t.l, b: !!t.b })); render(); }
};

/* ---------- the best play of every turn, worked out in small steps ---------- */
const works = new WeakMap;
window.bestOf = (G, say) => { if (G.bestMoves) return Promise.resolve(); let w = works.get(G); if (w) { w.say = say || w.say; return w.p; } w = { say }; works.set(G, w); w.p = (async () => { const out = []; let t = performance.now(); for (const b of E.replaySteps(G, D)) { out.push(b); if (performance.now() - t > 25) { w.say && w.say(out.length / G.hist.length); await new Promise(r => setTimeout(r)); t = performance.now(); } } G.bestMoves = out; })(); return w.p; };
window.thinking = async G => { if (!G.bestMoves) { pop('<h2>Looking at every turn</h2><p id="tp" role="status">0% done</p>'); await bestOf(G, k => { if ($('tp')) $('tp').textContent = Math.round(k * 100) + '% done'; }); if (!$('pop').open || !$('tp')) return false; unpop(); } return true; };
/* ---------- coach ---------- */
function coach(G, s) {
  const N = {}, add = (k, d, i) => { const o = N[k] = N[k] || { d: 0, n: 0, i, m: 0 }; o.d += d; o.n++; if (d > o.m) { o.m = d; o.i = i; } }; let same = 0, turns = 0;
  G.hist.forEach((h, i) => {
    const b = G.bestMoves[i]; if (h.s !== s || !b) return; turns++; const d = b.pts - (h.lost ? 0 : h.pts); if (d <= 0) { same++; return; } if (d < 4) return; const w = b.words[0], prem = p => p.some(t => 'DT'.includes(G.bon[t.i])), af = G.opt.lang === 'af';
    if (h.lost) return add('lost', d, i); if (!h.put.length) return add('skip', d, i); if (b.put.length === 7) add('seven', d, i); if (!af && /ING$/.test(w)) add('ing', d, i); if (!af && /ED$|ER$/.test(w)) add('ed', d, i); if (af && /^GE/.test(w)) add('ge', d, i); if (af && /JIES?$/.test(w)) add('tjie', d, i); if (/S$/.test(w) && !(h.w[0] || '').endsWith('S')) add('s', d * .8, i);
    if (prem(b.put) && !prem(h.put)) add('prem', d, i); if (b.words.length > 2 && h.w.length < b.words.length) add('side', d, i); if (b.put.some(t => G.val[t.l] > 4 && !t.b) && !h.put.some(t => G.val[t.l] > 4 && !t.b)) add('big', d, i); if (b.put.length - h.put.length > 2) add('longer', d * .7, i);
  });
  const top = Object.entries(N).sort((a, b) => b[1].d - a[1].d)[0], q = n => `“${n}”`; if (!top) return { t: 'Nothing to fix', x: 'You played very close to the best move all game.', i: 0, same, turns };
  const [k, o] = top, T = { lost: ['Bluff less', 'Lost challenges cost you more than anything else.'], skip: ['Look once more before you skip', 'There was still a word to play when you swapped or passed.'], seven: ['Hunt for the seven-tile play', 'You had a chance to use all your tiles. Keep common letters like E, R, S and T together.'], ing: ['Watch for words ending in -ING', 'When you hold I, N and G, push them to the end of your rack and build in front of them.'], ed: ['Try -ED and -ER endings', 'Most action words grow longer, and score more, with these.'], ge: ['Watch for words starting with GE-', 'When you hold G and E, put them in front and look for an action word behind them.'], tjie: ['Make it small', 'Many words can take -JIE or -TJIE at the end.'], s: ['Use your S to make two words', 'Put it at the end of a word on the board and start a new word through it.'], prem: ['Aim for the 2W and 3W squares', 'Check those squares first, then see which word reaches them.'], side: ['Play next to words, not only through them', 'A word right beside another one makes several short words at once, and each one scores.'], big: ['Spend your big letters sooner', 'Q, X, Z, J and other high letters scored well on turns when you kept them.'], longer: ['Stretch your words', 'You often had a longer word than the one you played.'] }[k];
  return { t: T[0], x: T[1], n: o.n, i: o.i, same, turns, h: G.hist[o.i], b: G.bestMoves[o.i], q };
}
window.openCoach = async G => { if (!await thinking(G)) return; let s = S.role === 'local' ? G.players.findIndex(p => p.id === me.id) : S.seat; if (s < 0) s = G.players.findIndex(p => !p.bot); const c = coach(G, s); pop(`<h2>${esc(c.t)}</h2><p>${esc(c.x)}</p>${c.b ? `<p class="v" style="background:var(--on);font-weight:500">With ${c.h.rack.join('').replace(/_/g, '▢')} you ${c.h.w.length ? `played <strong>${esc(c.h.w[0])}</strong> for ${c.h.pts}` : 'played no word'}. <strong>${esc(c.b.words[0])}</strong> was worth ${c.b.pts}.</p>` : ''}<p class="note">${c.same ? `You found the best play on ${c.same} of ${c.turns} turns.` : ''} ${c.n > 1 ? `This came up ${c.n} times.` : ''}</p>${c.b ? '<button class="main" data-r="1">See that turn</button>' : ''}<button data-shut>Close</button>`, async d => { if (d.r) { unpop(); await openReplay(G); R.i = c.i; R.best = true; enter.replay(); } }); };

/* ---------- game film ---------- */
function filmFrames(G) {
  const css = getComputedStyle(document.documentElement), v = k => css.getPropertyValue('--' + k).trim(), col = Object.fromEntries(['bg', 'board', 'cell', 'tile', 'ink', 'mute', 'edge', 'on', 'main', 'd', 't', 'D', 'T'].map(k => [k, v(k)]));
  const W = 720, H = 900, u = 640 / G.n, top = 130 + (640 - G.bon.length / G.n * u) / 2, X = i => 40 + i % G.n * u, Y = i => top + (i / G.n | 0) * u, plays = G.hist.filter(h => h.put.length && !h.lost), n = plays.length, big = plays.reduce((a, h, i) => h.pts > plays[a].pts ? i : a, 0), INTRO = 1.200, OUT = 2.300, SLOW = 2.200, each = Math.min(1.200, (15 - INTRO - OUT - SLOW) / Math.max(1, n - 1)), start = []; let t = INTRO; plays.forEach((h, i) => { start.push(t); t += i === big ? SLOW : each; }); const total = t + OUT;
  const font = (x, s, w = 800) => x.font = `${w} ${s}px Figtree, system-ui, sans-serif`, rr = (x, a, b, w, h, r, f) => { x.fillStyle = f; x.beginPath(); x.roundRect(a, b, w, h, r); x.fill(); };
  const tile = (x, l, b, cx, cy, s, rot = 0, hot) => { x.save(); x.translate(cx, cy); x.rotate(rot); rr(x, -s / 2, -s / 2 + s * .06, s, s, s * .15, col.edge); rr(x, -s / 2, -s / 2, s, s, s * .15, hot ? '#e4f4ea' : col.tile); x.fillStyle = col.ink; x.textAlign = 'center'; x.textBaseline = 'middle'; font(x, s * .62); x.fillText(l, 0, s * .03); if (!b) { font(x, s * .22, 700); x.fillText(G.val[l], s * .34, s * .33); } x.restore(); };
  const back = document.createElement('canvas'); back.width = W; back.height = H; const bx = back.getContext('2d'); bx.fillStyle = col.board; bx.fillRect(0, 0, W, H); const gap = Math.min(1.500, u * .06); G.bon.forEach((b, i) => b !== '#' && rr(bx, X(i) + gap, Y(i) + gap, u - 2 * gap, u - 2 * gap, u * .14, G.lands && /[.~]/.test(b) ? LANDC[Wordlore.WORLD[i / G.n | 0][i % G.n]] : b === '.' ? col.cell : col[b])); rr(bx, 0, 0, W, 104, 0, col.bg);
  const ease = k => 1 - (1 - k) ** 3, fitF = (x, s, z0, w) => { let q = z0; do font(x, q); while (x.measureText(s).width > w && (q -= 2) > 18); };
  return { W, H, total, draw(x, s) {
    x.globalAlpha = 1; x.drawImage(back, 0, 0); const sc = G.players.map(() => 0); let cur = -1; plays.forEach((h, i) => { if (s >= start[i]) cur = i; });
    const far = G.lands && cur >= 0 && s < total - OUT; x.save(); if (far) { x.beginPath(); x.rect(0, 104, W, 676); x.clip(); const c = plays[cur].put, q = cur === big ? Math.sin(Math.min(1, Math.max(0, (s - start[cur]) / SLOW)) * Math.PI) ** .6 : 0, mx = X(c[c.length >> 1].i), my = Y(c[c.length >> 1].i), k = 1 + 2.600 * q; x.setTransform(k, 0, 0, k, q * (W / 2 - mx * k) + (1 - q) * (1 - k) * W / 2, q * (440 - my * k) + (1 - q) * (1 - k) * 440); x.drawImage(back, 0, 0); }
    plays.forEach((h, i) => { if (i > cur) return; const len = i === big ? SLOW : each, k = (s - start[i]) / len; sc[h.s] += k > .5 ? h.pts : 0; h.put.forEach((t, j) => { const d = Math.min(1, Math.max(0, (k * (i === big ? 1.500 : 2.200) - j * .07) / .6)), e = ease(d), cx = X(t.i) + u / 2, cy = Y(t.i) + u / 2, fx = 60 + (h.s + .5) * 600 / G.players.length; if (i < cur || d >= 1) { const p = i === big && i === cur ? 1 + .14 * Math.sin(Math.max(0, k - .55) * 14) * (1 - k) * 2 : 1; tile(x, t.l, t.b, cx, cy, (u - 3) * p, 0, i === cur); } else if (d > 0) tile(x, t.l, t.b, fx + (cx - fx) * e, H + 40 + (cy - H - 40) * e - Math.sin(d * Math.PI) * 60, (u - 3) * (1.800 - .8 * e), (1 - e) * 3, 1); }); });
    x.restore(); if (far) { x.fillStyle = col.bg; x.fillRect(0, 0, W, 104); }
    x.textBaseline = 'middle'; x.textAlign = 'center'; const w = W / G.players.length; G.players.forEach((p, i) => { const on = cur >= 0 && plays[cur].s === i; if (on) rr(x, i * w + 8, 10, w - 16, 84, 18, col.on); x.fillStyle = col.ink; fitF(x, p.name, 24, w - 30); x.fillText(p.name, i * w + w / 2, 34); font(x, 38); x.fillText(sc[i], i * w + w / 2, 70); });
    if (cur >= 0 && s < total - OUT) { const h = plays[cur], T = `${h.w[0]}  +${h.pts}`; x.fillStyle = col.ink; fitF(x, T, cur === big ? 62 : 46, 640); x.fillText(T, W / 2, 822); if (cur === big) { font(x, 24, 700); x.fillText(tr('Play of the game'), W / 2, 872); } }
    if (s < INTRO) { x.globalAlpha = Math.min(1, (INTRO - s) / .35); x.fillStyle = col.board; x.fillRect(0, 0, W, H); [...'WORDLAY'].forEach((l, i) => { const d = Math.min(1, Math.max(0, s / .5 - i * .1)); if (d > 0) tile(x, l, 1, 96 + i * 88, 420 - (1 - ease(d)) * 500, 80); }); }
    if (s >= total - OUT) { const k = Math.min(1, (s - total + OUT) / .4); x.globalAlpha = k; x.fillStyle = col.bg; x.beginPath(); x.roundRect(60, 190 + (1 - k) * 60, 600, 480, 34); x.fill(); x.fillStyle = col.ink; const best = [...G.players].sort((a, b) => b.score - a.score); const ttl = tr(G.opt.mode === 'coop' ? `${E.sum(G)} points` : G.draw ? 'A draw!' : best[0].name === 'You' ? 'You win!' : `${best[0].name} wins!`); fitF(x, ttl, 58, 540); x.fillText(ttl, W / 2, 268); best.forEach((p, i) => { const T = `${p.name}  ${p.score}`; fitF(x, T, 36, 520); x.fillText(T, W / 2, 350 + i * 50); }); x.save(); x.translate(160, 580); x.scale(.55, .55); rr(x, 0, 0, 108, 108, 22, '#000'); x.strokeStyle = '#fff'; x.lineWidth = 3; x.stroke(new Path2D('M28 26H40V82H28ZM68 26H80V82H68ZM40 26L54 48 68 26M40 82L54 60 68 82M40 48H47.5M60.5 48H68M40 60H47.5M60.5 60H68')); x.restore(); x.fillStyle = col.mute; x.textAlign = 'left'; font(x, 22, 700); x.fillText('Houtenhuiz Development Studio', 236, 611); }
    x.globalAlpha = 1;
  } };
}
async function makeFilm(G, say) {
  await document.fonts.load('800 40px Figtree'); const F = filmFrames(G), c = document.createElement('canvas'), x = c.getContext('2d', { alpha: false }), fps = 30, N = Math.round(F.total * fps); c.width = F.W; c.height = F.H;
  const conf = { codec: 'avc1.42001f', width: F.W, height: F.H, bitrate: 2600000, framerate: fps };
  if (window.VideoEncoder && (await VideoEncoder.isConfigSupported(conf).catch(() => ({}))).supported) {
    const mux = new Mp4Muxer.Muxer({ target: new Mp4Muxer.ArrayBufferTarget, video: { codec: 'avc', width: F.W, height: F.H, frameRate: fps }, fastStart: 'in-memory' }); let bad = null; const enc = new VideoEncoder({ output: (k, m) => mux.addVideoChunk(k, m), error: e => bad = e }); enc.configure(conf);
    for (let i = 0; i < N && !bad; i++) { F.draw(x, i / fps); const f = new VideoFrame(c, { timestamp: Math.round(i * 1e6 / fps), duration: Math.round(1e6 / fps) }); enc.encode(f, { keyFrame: i % 60 === 0 }); f.close(); if (enc.encodeQueueSize > 8 || i % 5 === 0) { say(i / N); await new Promise(r => setTimeout(r, enc.encodeQueueSize > 8 ? 20 : 0)); } }
    if (!bad) { await enc.flush(); mux.finalize(); return new Blob([mux.target.buffer], { type: 'video/mp4' }); }
  }
  const type = window.MediaRecorder && ['video/mp4', 'video/webm;codecs=vp8', 'video/webm'].find(t => MediaRecorder.isTypeSupported(t)); if (!type) throw Error('no video');
  const st = c.captureStream(fps), rec = new MediaRecorder(st, { mimeType: type, videoBitsPerSecond: 2600000 }), parts = []; rec.ondataavailable = e => parts.push(e.data); const done = new Promise(r => rec.onstop = r); rec.start(); const t0 = performance.now();
  await new Promise(r => { const go1 = () => { const s = (performance.now() - t0) / 1000; F.draw(x, Math.min(s, F.total)); say(s / F.total); s < F.total ? setTimeout(go1, 33) : r(); }; go1(); }); rec.stop(); await done; return new Blob(parts, { type: type.split(';')[0] });
}
window.openFilm = async G => {
  if (!G.hist.some(h => h.put.length)) return tell('No plays to film'); pop('<h2>Making your film</h2><p id="fp" role="status">0% done</p><div style="height:14px;border-radius:7px;background:var(--soft)"><div id="fb" style="height:14px;border-radius:7px;background:var(--main);width:0"></div></div>');
  let b; try { b = await makeFilm(G, k => { if ($('fb')) { $('fb').style.width = k * 100 + '%'; $('fp').textContent = Math.round(k * 100) + '% done'; } }); } catch (e) { return tell('This phone could not make the film', 'You can still share the picture.'); }
  if (!$('pop').open) return; const url = URL.createObjectURL(b), app = window.WordlayPhone && WordlayPhone.shareFile; pop(`<h2>Your game film</h2><video id="film" src="${url}" controls autoplay loop muted playsinline style="width:100%;border-radius:12px;background:var(--board)"></video>${app ? '<button class="main" data-y="1">Share</button>' : '<p class="note">Press and hold the film, or use its menu, to save it.</p>'}<button data-shut>Close</button>`, d => { if (d.y) { const r = new FileReader; r.onload = () => WordlayPhone.shareFile(r.result.split(',')[1], b.type.includes('mp4') ? 'wordlay.mp4' : 'wordlay.webm', b.type, tr('Our Wordlay game')); r.readAsDataURL(b); } });
};
