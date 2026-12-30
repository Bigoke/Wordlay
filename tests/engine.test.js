const fs=require('fs');require('../app/src/main/assets/web/js/data.js');require('../app/src/main/assets/web/js/cats.js');require('../app/src/main/assets/web/js/engine.js');const E=globalThis.Engine,L=f=>fs.readFileSync(require('path').join(__dirname,'../app/src/main/assets/web/')+f+'.csv','utf8').trim().split('\n').slice(1);
let t=Date.now();const T=m=>{console.log(m,Date.now()-t,'ms');t=Date.now()};
const D=E.makeDict({en:L('words-en'),af:L('words-af'),cen:L('common-en'),caf:L('common-af'),crude:L('crude')});T('sets');
for(const l of['en','af','mix'])D.trie({lang:l},'hard');T('3 full tries');
// agreement: every generated move must be legal and score the same as the rule checker
let n=0,worst=0,stat={};
for(const lang of['en','af','mix'])for(const shape of['classic','fresh','heart','ring','sa'])for(const kids of[false,true]){
 const o={lang,shape,kids,mode:shape==='ring'?'coop':shape==='heart'?'teams':'solo',check:shape==='fresh'?'challenge':'live',powers:true};
 const G=E.newGame(o,[{name:'a',bot:'hard'},{name:'b',bot:'medium'},{name:'c',bot:'easy'},{name:'d',bot:'hard'}],lang+shape);
 const tiles0=G.bag.length+G.players.reduce((a,p)=>a+p.rack.length,0);let g=0;
 while(G.phase!=='over'&&g++<400){
  if(G.phase==='play'){const s=Date.now(),ms=E.moves(G,G.players[G.turn].rack,D.trie(G.opt,'hard'),D);worst=Math.max(worst,Date.now()-s);
   for(const m of ms.slice(0,25)){const c=E.check(G,m.put,D);if(c.issue||c.bad.length||(!G.dbl&&lang!=='mix'&&c.pts!==m.pts)){console.log('MISMATCH',lang,shape,m,c);process.exit(1)}n++}}
  const a=E.bot(G,D),e=E.act(G,G.turn,a,D);if(e){console.log('ERR',e,a);process.exit(1)}
  const now=G.bag.length+G.players.reduce((x,p)=>x+p.rack.length,0)+G.board.filter(Boolean).length;if(now!==tiles0){console.log('TILES',now,tiles0);process.exit(1)}
 }
 if(g>=400)console.log('LONG',lang,shape);
 (stat[lang+(kids?' kids':'')]??=[]).push(G.players.map(p=>p.score).join('/')+(G.target?' of '+G.target+(G.won.length?' won':' lost'):'')+' left '+G.bag.length+' turns '+G.hist.length);
 if(shape==='classic'&&!kids){const s=Date.now(),r=E.replay(G,D);console.log('replay',Date.now()-s,'ms',r.filter((b,i)=>b&&b.pts<G.hist[i].pts).length,'worse than played')}
}
console.log(n,'moves agree; slowest search',worst,'ms');console.log(stat);T('games');
for(const l of['en','af','mix']){const a=E.daily('2026-12-29',l,D),b=E.daily('2026-12-29',l,D);console.log(l,JSON.stringify(a.board)===JSON.stringify(b.board)&&''+a.players[0].rack==''+b.players[0].rack,a.players[0].rack.join(''),a.top.pts,a.top.words);
 for(let y=0;y<11;y++)console.log(a.board.slice(y*11,y*11+11).map((c,x)=>c?c.l:a.bon[y*11+x]).join(' '))}T('daily');
// blank worst case
const G=E.newGame({lang:'mix',shape:'classic',mode:'solo'},[{name:'x'}],1);const s=Date.now();E.moves(G,[...'__EARST'],D.trie(G.opt,'hard'),D);console.log('two blanks',Date.now()-s,'ms');
const V=E.view(E.newGame({lang:'en',shape:'classic'},[{name:'x'},{name:'y'}]),0);console.log('hidden',V.players[1].rack.join(''),V.bag.length,V.bagN);
for(const s of['fresh','heart','ring','sa']){const l=E.layout(s,'q');console.log(s);for(let y=0;y<l.n;y++)console.log(l.bon.slice(y*l.n,y*l.n+l.n).map((c,x)=>y*l.n+x===l.start?'*':c==='#'?' ':c).join(' '))}

// BOSS TEST: content exists in the dictionaries, bosses and goal games run to the end
{const W=globalThis.Wordlore,no=ws=>ws.filter(w=>!D.lg(w));
console.log('living',Object.keys(W.live).length,'unknown',no(Object.keys(W.live)).join(' '));for(const k in W.themes)console.log('theme',k,W.themes[k].size,'unknown',no([...W.themes[k]]).join(' '));
console.log('stories',Object.keys(W.STORIES).length,'unknown',no(Object.keys(W.STORIES)).join(' '));
for(const t of W.TOWNS)t.w.split('|').forEach((x,i)=>{const bad=W.L(x).filter(w=>!(D.lg(w)&(i+1)));if(bad.length)console.log('TOWN',t.id,bad)});
for(const lang of['en','af'])for(const b in W.BOSSES)for(const pl of['easy','medium']){let win=0,tr=0;for(let i=0;i<10;i++){const G=E.newGame({lang,shape:'classic',mode:'solo',check:'live',theme:true},[{name:'me',bot:pl},{name:b,bot:W.BOSSES[b].lv,boss:b}]);let g=0;while(G.phase!=='over'&&g++<600){const e=E.act(G,G.turn,E.bot(G,D),D);if(e){console.log('ERR',b,e);process.exit(1)}}tr+=G.log.filter(l=>['steal','freeze'].includes(l.k)).length;win+=G.won.includes(0)}console.log(lang,b,pl,'player wins',win,'of 10, tricks',tr)}
for(const lv of['easy','medium']){const pts=[];for(let i=0;i<12;i++){const G=E.newGame({lang:'en',shape:'fresh',mode:'coop',check:'live',turns:8,target:9999,full:true},[{name:'x',bot:lv}]);let g=0;while(G.phase!=='over'&&g++<99)E.act(G,0,E.bot(G,D),D);if(G.turnNo!==8)console.log('TURNS',G.turnNo);pts.push(G.players[0].score/8)}console.log(lv,'points per solo turn',(pts.reduce((a,b)=>a+b)/12).toFixed(1))}}

// WORLD TEST: categories are real words, world games finish, category scoring agrees
{const W=globalThis.Wordlore;let bad=0;for(const c in W.CATS){const C=W.CATS[c];const a=W.L(C.en).filter(w=>!(D.lg(w)&1)),b=W.L(C.af).filter(w=>!(D.lg(w)&2));if(a.length||b.length){bad++;console.log('CAT',c,'en:',a.join(' '),'| af:',b.join(' '))}console.log(c,new Set(W.L(C.en)).size,new Set(W.L(C.af)).size,new Set(W.L(C.x)).size)}
let n=0;for(const cat of['movies','food'])for(const lang of['en','af','mix']){const G=E.newGame({lang,shape:'classic',mode:'solo',check:'live',cat},[{name:'a',bot:'medium'},{name:'b',bot:'hard'}]);let g=0,cw=0;while(G.phase!=='over'&&g++<400){if(G.phase==='play')for(const m of E.moves(G,G.players[G.turn].rack,D.trie(G.opt,'hard'),D).slice(0,20)){const c=E.check(G,m.put,D);n++;if(c.issue||c.bad.length||c.pts!==m.pts){console.log('CATMISMATCH',m,c);process.exit(1)}}const e=E.act(G,G.turn,E.bot(G,D),D);if(e){console.log('ERR',e);process.exit(1)}}console.log(cat,lang,'category plays',G.log.filter(l=>/category/.test(l.t)).length,'of',G.log.length)}
for(const [lang,bag,pl] of[['en',5,2],['en',2,2],['af',5,4],['en',5,3]]){const G=E.newGame({lang,shape:'world',mode:'solo',check:'live',bag},[...Array(pl)].map((_,i)=>({name:'p'+i,bot:'medium'})));const all=G.bag.length+7*pl;let g=0,slow=0;const t0=Date.now();while(G.phase!=='over'&&g++<3000){const s=Date.now();const e=E.act(G,G.turn,E.bot(G,D),D);slow=Math.max(slow,Date.now()-s);if(e){console.log('ERR',e);process.exit(1)}}
const used=G.board.filter(Boolean).length;console.log('world',lang,'bag x'+bag,pl+'p tiles',all,'on board',used,'left',G.bag.length,'turns',G.hist.length,'slowest',slow,'ms',G.players.map(p=>p.score).join('/'),G.log.filter(l=>l.k==='land').map(l=>l.n+' '+l.t.slice(4)).join('; '),'size',JSON.stringify(G).length);if(bag===5&&pl===2){const r=Date.now();E.replay(G,D);console.log('replay',Date.now()-r,'ms')}}}
