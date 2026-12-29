/* Phone-to-phone play. The Android app supplies window.WordlayPhone (Nearby Connections);
   this file turns that into: host a game, join a game, send messages, recover from a drop. */
(function () {
'use strict';
const P = () => window.WordlayPhone, SIZE = 12000, parts = {}, h = {};
const ascii = s => s.replace(/[\u0080-\uffff]/g, c => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));
let no = 0;
const Net = window.Net = {
  on: h, links: new Set(), get ready() { return !!P(); },
  // the name other phones see: player | game | device
  host(name, gid, id) { P().host([name, gid, id].join('|')); }, find(name, gid, id) { P().find([name, gid, id].join('|')); },
  ask: ep => P().ask(ep), accept: ep => P().accept(ep), reject: ep => P().reject(ep), quiet: () => P() && P().quiet(), drop: ep => P().drop(ep),
  stop() { this.links.clear(); P() && P().stop(); },
  send(ep, msg) {
    const s = ascii(JSON.stringify(msg)), n = Math.ceil(s.length / SIZE), k = ++no;
    for (let i = 0; i < n; i++) P().send(ep, `${k}/${i}/${n}/` + s.slice(i * SIZE, (i + 1) * SIZE));
  },
  label: s => { const [name, gid, id] = String(s).split('|'); return { name: (name || 'Player').slice(0, 14), gid: gid || '', id: id || '' }; }
};
// events from the phone: found, gone, want, on, no, off, data, error
window.onPhone = (e, ep, text, code) => {
  if (e === 'on') Net.links.add(ep);
  if (e === 'off') { Net.links.delete(ep); for (const k in parts) if (k.startsWith(ep + '/')) delete parts[k]; }
  if (e !== 'data') return h[e] && h[e](ep, text, code);
  const m = /^(\d+)\/(\d+)\/(\d+)\//.exec(text); if (!m) return;
  const key = ep + '/' + m[1], n = +m[3]; if (n > 200) return;
  const o = parts[key] = parts[key] || []; o[+m[2]] = text.slice(m[0].length);
  if (o.filter(x => x !== undefined).length < n) return; delete parts[key];
  let msg; try { msg = JSON.parse(o.join('')); } catch (x) { return; } h.msg && h.msg(ep, msg);
};
})();
