import {makeView,WH} from './view.js';
let view;
const $=id=>document.getElementById(id),W=760,H=300,TAU=Math.PI*2,R=(a,b)=>a+Math.random()*(b-a);
const WALLX=[112,206,300],SL=5,SN=[3,5,5],slotPos=i=>i<SL?[WALLX[0]-2,55+i*92]:[WALLX[Math.floor(i/SL)]-2,30+(i%SL)*60];
const WNAME=['Main wall','Second wall','Front wall'],WCOST=[0,160,300],WBON=[1,1.4,1.8],WHP=[0,520,1150,2300],WLN=['','Barrier','Concrete','Steel'],WUP=[0,220,480];
/* ---------- your elites ---------- */
const T={
 mg:{n:'Gunner',cost:90,dmg:7,rate:8,range:190,air:1,desc:'Mows down soldiers. Weak vs armor.',
  br:[{n:'Minigun',d:'Fires twice as fast',f:s=>{s.rate*=2}},{n:'Cryo rounds',d:'Hits slow them 40%',f:s=>{s.slow=.6;s.dmg*=1.3}}]},
 flame:{n:'Flamer',cost:110,dmg:4.5,rate:8,range:108,cone:1,desc:'Burns everyone at the wall. No air.',
  br:[{n:'Inferno',d:'Double damage',f:s=>{s.dmg*=2}},{n:'Dragon',d:'60% more reach, burns armor',f:s=>{s.range*=1.6;s.pierce=1}}]},
 rocket:{n:'Rockets',cost:150,dmg:75,rate:.6,range:240,air:1,pierce:1,splash:24,desc:'Blows up armor and choppers.',
  br:[{n:'Quad pod',d:'Fires 2.5× as fast',f:s=>{s.rate*=2.5}},{n:'Bunker buster',d:'4× damage, huge blast',f:s=>{s.dmg*=4;s.splash=46;s.rate*=.75}}]},
 sniper:{n:'Sniper',cost:170,dmg:120,rate:.6,range:470,air:1,pierce:1,desc:'Any range. Picks the toughest target.',
  br:[{n:'Railgun',d:'Shoots through the whole line',f:s=>{s.rail=1;s.dmg*=1.4}},{n:'Bounty',d:'1.5× damage, kills pay triple',f:s=>{s.dmg*=1.5;s.bounty=3}}]},
 mortar:{n:'Mortar',cost:180,dmg:44,rate:.5,range:380,min:70,splash:42,desc:'Long range blast. Great from the back.',
  br:[{n:'Howitzer',d:'2.4× damage, bigger blast',f:s=>{s.dmg*=2.4;s.splash=60}},{n:'Napalm',d:'Leaves the ground burning',f:s=>{s.burn=1}}]}
};
/* ---------- their army ---------- */
const E={
 grunt:{n:'infantry',hp:30,sp:27,ar:0,pay:4,r:7,stop:[34,78],dmg:2.4,cd:1.1},
 runner:{n:'bombers',hp:24,sp:56,ar:0,pay:5,r:6,stop:[3,3],dmg:34},
 truck:{n:'troop trucks',hp:130,sp:40,ar:3,pay:12,r:12,stop:[95,120],dmg:3,cd:.7},
 heli:{n:'choppers',hp:110,sp:42,ar:2,pay:16,r:13,air:1,stop:[40,85],dmg:3.4,cd:.4},
 tank:{n:'tanks',hp:380,sp:18,ar:9,pay:28,r:14,stop:[110,165],dmg:36,cd:2.4},
 boss:{n:'WAR MACHINE',hp:1200,sp:13,ar:11,pay:180,r:21,stop:[130,130],dmg:70,cd:2}
};
const PERK={cash:{n:'War chest',d:'+$40 starting cash'},dmg:{n:'Better ammo',d:'+8% damage for everyone'},pay:{n:'Hazard pay',d:'+6% cash from kills'},life:{n:'Thicker walls',d:'+12% wall health'}};
const PCOST=[6,12,20,32,48],WIN=30,SUP=[0,30,70,125,195,280],SUPC=[110,170,280,420,600];
function waveOf(w){const g=[],a=(t,n,gap,at)=>n>=1&&g.push({t,n:Math.floor(n),gap,at});
 a('grunt',7+w*1.25,Math.max(.28,.8-w*.02),0);
 if(w>=3&&w%3===0)a('runner',4+w*.7,.45,2);
 if(w>=4&&w%2===0)a('truck',(w-1)/2.4,1.7,3);
 if(w>=7&&w%4===3)a('heli',1+w/3.5,1.4,1);
 if(w>=8&&w%2===1)a('tank',(w-5)/2.6,2.3,2);
 if(w>=16&&w%2===0)a('tank',(w-10)/3.5,2.3,5);
 if(w%10===0)a('boss',w/10,6,4);return g}
const hpMul=w=>(1+(w-1)*.09)*Math.pow(1.058,w-1)*(w>14?Math.pow(1.035,w-14):1)*(w>WIN?Math.pow(1.08,w-WIN):1),dMul=w=>1+(w-1)*.055;
/* ---------- state ---------- */
const KEY='holdtheroad2';
let meta={medals:0,best:0,perk:{cash:0,dmg:0,pay:0,life:0},mute:0,won:0},G=null,sel=null,speed=1,paused=true,time=0,G_t=0;
let parts=[],tracers=[],pops=[],shells=[],fires=[],falls=[],flash={x:0,y:0,i:0},shake=0,snap=null;
try{const s=JSON.parse(localStorage.getItem(KEY)),o=JSON.parse(localStorage.getItem('holdtheroad1'));if(s&&s.meta){meta=Object.assign(meta,s.meta);snap=s.run}else if(o&&o.meta){meta=Object.assign(meta,o.meta,{best:0,won:0})}}catch(e){}
function store(){try{localStorage.setItem(KEY,JSON.stringify({meta,run:snap}))}catch(e){}}
const wmax=l=>Math.round(WHP[l]*(1+meta.perk.life*.12));
function takeSnap(){snap={wave:G.wave,cash:G.cash,kills:G.kills,won:G.won,sup:G.sup,w:G.w.map(w=>w&&[w.lv,w.hp]),tw:G.tw.map(t=>[t.pad,t.type,t.lv,t.br,t.spent])};store()}
function mk(pad,type,lv,br,spent){const p=slotPos(pad);return{pad,wall:Math.floor(pad/SL),type,lv,br,spent,x:p[0],y:p[1],cd:R(0,.4),ang:0,rec:0,s:null}}
function newRun(f){G={wave:0,cash:260+meta.perk.cash*40,kills:0,won:0,sup:0,w:[{lv:1,hp:wmax(1),fl:0},null,null],tw:[],en:[],q:[],live:{},over:0};
 if(f){Object.assign(G,{wave:f.wave,cash:f.cash,kills:f.kills,won:f.won,sup:f.sup});G.w=f.w.map(w=>w&&{lv:w[0],hp:w[1],fl:0});G.tw=f.tw.map(a=>mk(...a))}
 parts=[];tracers=[];pops=[];shells=[];fires=[];falls=[];sel=null;view.clear();view.resetRuins();restat();takeSnap();ui()}
function stat(type,lv,br){const b=T[type],s={dmg:b.dmg,rate:b.rate,range:b.range,min:b.min||0,splash:b.splash||0,air:b.air,pierce:b.pierce,cone:b.cone},L=Math.min(lv,3);
 s.dmg*=[0,1,1.8,3.1][L];s.range*=[0,1,1.07,1.14][L];s.rate*=[0,1,1.08,1.16][L];if(lv===4)b.br[br].f(s);return s}
function restat(){for(const t of G.tw){t.s=stat(t.type,t.lv,t.br);t.s.dmg*=(1+meta.perk.dmg*.08)*WBON[t.wall]}}
const upCost=t=>Math.round(T[t.type].cost*[0,1.1,2.2,4.4][t.lv]/5)*5,sellFor=t=>Math.floor(t.spent*.7);
const busy=()=>G.en.length||G.q.length,earlyBonus=()=>busy()?12+G.wave*3:0;
const repCost=i=>{const w=G.w[i];return w?Math.ceil((wmax(w.lv)-w.hp)*[0,.18,.12,.08][w.lv]):0},repAll=()=>repCost(0)+repCost(1)+repCost(2);
const save=()=>{if(!busy())takeSnap()};
function pay(c){if(G.cash<c){snd('no');return false}G.cash-=c;return true}
function buy(pad,type){if(G.tw.some(t=>t.pad===pad)||!G.w[Math.floor(pad/SL)]||!pay(T[type].cost))return;const t=mk(pad,type,1,0,T[type].cost);G.tw.push(t);restat();sel={t};snd('build');dust(t.x,t.y,WH);save();ui()}
function upgrade(t,br){const c=upCost(t);if(t.lv>3||!pay(c))return;t.spent+=c;t.lv++;if(t.lv===4)t.br=br;restat();snd('up');dust(t.x,t.y,WH);save();ui()}
function sell(t){G.cash+=sellFor(t);pop(t.x,t.y,'+$'+sellFor(t),WH+20);G.tw=G.tw.filter(x=>x!==t);sel=null;snd('cash');save();ui()}
function buildWall(i){if(G.w[i]||!pay(WCOST[i]))return;G.w[i]={lv:G.w[0].lv,hp:wmax(G.w[0].lv),fl:0};for(let k=0;k<6;k++)dust(WALLX[i],25+k*50,4);snd('build');snd('boom');sel={wall:i};save();ui()}
function upWall(){const l=G.w[0].lv;if(l>2||!pay(WUP[l]))return;G.w.forEach((w,i)=>{if(!w)return;const f=w.hp/wmax(l);w.lv=l+1;w.hp=wmax(l+1)*Math.max(f,.5);for(let k=0;k<6;k++)dust(WALLX[i],25+k*50,6)});snd('up');save();ui()}
function repair(l){let any=0;for(const i of l){let c=repCost(i);if(!c)continue;const w=G.w[i];if(c>G.cash){const f=G.cash/c;w.hp+=(wmax(w.lv)-w.hp)*f;G.cash=0}else{G.cash-=c;w.hp=wmax(w.lv)}any=1}snd(any?'build':'no');save();ui()}
function supply(){if(G.sup>4||!pay(SUPC[G.sup]))return;G.sup++;snd('up');pop(30,H*.8,'Supply line '+G.sup,24);save();ui()}
function nextWave(){if(G.over)return;const b=earlyBonus();if(b){G.cash+=b;pop(0,0,'Early +$'+b,0,1)}G.wave++;const w=G.wave;let n=0;
 for(const g of waveOf(w))for(let i=0;i<g.n;i++){G.q.push({t:g.t,at:G_t+g.at+i*g.gap,w});n++}G.live[w]=n;sel=null;snd('horn');ui()}
function spawn(q,x,y){const e=E[q.t],hp=e.hp*hpMul(q.w),veh=e.r>9&&!e.air,ln=Math.floor(R(0,3));
 const o={k:q.t,e,w:q.w,hp,max:hp,x:x||W+R(45,75),y:y!=null?y:veh?[.22,.5,.78][ln]*H:R(20,H-20),ln:veh?ln:-1,a:Math.PI,d:R(0,20),ph:R(0,6),slow:0,fl:0,stop:R(...e.stop),acd:R(.2,1),mov:1};G.en.push(o);return o}
function gone(e){G.live[e.w]--;if(G.live[e.w]<=0){delete G.live[e.w];cleared(e.w)}}
function cleared(w){if(G.over)return;const c=25+w*2+SUP[G.sup];G.cash+=c;pop(0,0,'Wave '+w+' cleared  +$'+c,0,1);snd('cash');for(const q of G.w)if(q)q.hp=Math.min(wmax(q.lv),q.hp+wmax(q.lv)*.08);
 if(w===WIN&&!G.won){G.won=1;return end(true)}save();ui()}
function kill(e,t,free){if(e.dead)return;e.dead=1;e.ft=e.ft0=e.e.r<9?1.5:e.k==='heli'?.8:3;e.fl=0;const air=e.e.air;
 if(!free){G.kills++;const p=Math.round(e.e.pay*(1+meta.perk.pay*.06)*(t&&t.s.bounty||1));G.cash+=p;pop(e.x,e.y,'+$'+p,air?view.HA+10:22)}
 if(!free||e.e.r>9)falls.push(e);
 if(e.e.r>9){boom(e.x,e.y,e.k==='boss'?70:32,air?view.HA:6);if(!air)view.scorch(e.x,e.y,e.e.r*1.3);snd('boom');shake=Math.max(shake,e.k==='boss'?12:3)}
 else for(let i=0;i<3;i++)puff(e.x+R(-4,4),e.y+R(-4,4),2,{r:4,r2:13,l:.7,c:'#a08a68',a:.45,vh:7});gone(e)}
function hurt(e,d,t){if(e.dead)return;const s=t.s,ar=s.pierce?0:e.e.ar*(s.cone?.35:1);d=Math.max(d*.2,d-ar);e.hp-=d;e.fl=.08;if(s.slow)e.slow=1;if(e.hp<=0)kill(e,t)}
function blast(x,y,r,d,t,h){for(const e of G.en){if(!!e.e.air!==(h>30))continue;const q=Math.hypot(e.x-x,e.y-y)-e.e.r*.5;if(q<r)hurt(e,d*(q<r*.5?1:.65),t)}}
function hitWall(i,d,x,y,big){const w=G.w[i];if(!w||G.over)return;w.hp-=d;w.fl=.12;
 if(w.hp<=0){w.hp=0;for(let k=0;k<8;k++)boom(WALLX[i]+R(-12,12),18+k*38,R(24,38),R(4,24));shake=14;snd('boom');snd('hit');
  if(i===0)return end(false);
  let back=0;for(const t of G.tw)if(t.wall===i)back+=Math.floor(t.spent*.9);G.tw=G.tw.filter(t=>t.wall!==i);G.cash+=back;G.w[i]=null;view.ruin(i);sel=null;pop(0,0,WNAME[i]+' is down!'+(back?'  +$'+back+' back from your troops':''),0,1);ui()}}
const wallFor=e=>{if(e.e.air)return 0;for(let i=2;i>0;i--)if(G.w[i]&&e.x>WALLX[i]+8)return i;return 0};

function update(dt){G_t+=dt;
 for(let i=G.q.length;i--;)if(G.q[i].at<=G_t){spawn(G.q[i]);G.q.splice(i,1)}
 for(const e of G.en){if(e.dead)continue;if(e.slow>0)e.slow-=dt;e.fl-=dt;const i=wallFor(e),wx=WALLX[i]+15,dist=e.x-wx;let go=dist>e.stop;
  if(e.ln>=0&&go)for(const o of G.en)if(o!==e&&!o.dead&&o.ln===e.ln&&e.x>o.x&&e.x-o.x<(e.k==='boss'||o.k==='boss'?58:42)){go=!!o.mov&&e.e.sp<=o.e.sp;break}
  e.mov=go?1:0;
  if(go){const v=e.e.sp*(e.slow>0?.6:1)*dt;e.x-=v;e.d+=v;if(e.e.r<9){const s=Math.sin(e.d*.05+e.ph)*.22;e.y=Math.min(H-14,Math.max(14,e.y+s*v));e.a=Math.PI-s*.8}}
  if(dist>e.stop+(e.ln>=0?75:4))continue;
  if(e.k==='runner'){if(dist<=e.stop+1){boom(e.x-3,e.y,26,8);snd('boom');shake=Math.max(shake,3);hitWall(i,e.e.dmg*dMul(e.w));kill(e,null,1)}continue}
  if(e.k==='truck'&&!e.un&&!go){e.un=1;const n=4+Math.floor(e.w/8);G.live[e.w]+=n;for(let k=0;k<n;k++)spawn({t:'grunt',w:e.w},e.x+R(8,24),Math.max(14,Math.min(H-14,e.y+(k%2?1:-1)*R(12,24))));dust(e.x+10,e.y,3)}
  e.acd-=dt;if(e.acd<=0&&e.x<W-8){e.acd+=e.e.cd*R(.85,1.15);const big=e.k==='tank'||e.k==='boss',h0=e.e.air?view.HA-4:big?(e.k==='boss'?23:16):15,ml=big?(e.k==='boss'?40:27):15,ty=e.y+R(-16,16),hh=R(8,WH);
   tracers.push({x:e.x-ml,y:e.y,h:h0,X:wx,Y:ty,H:hh,l:big?.12:.07,w:big?3:1.1});puff(e.x-ml,e.y,h0,{r:big?26:9,r2:big?36:11,l:.08,c:'#ffb95a',a:1,add:1});
   if(big){boom(wx,ty,e.k==='boss'?34:20,hh);snd('thump')}else if(Math.random()<.5)puff(wx,ty,hh,{r:3,r2:11,l:.5,c:'#b8a888',a:.5,vh:5});snd(big?'boom':'rifle');hitWall(i,e.e.dmg*dMul(e.w))}
 }
 G.en=G.en.filter(e=>!e.dead);if(G.over)return;
 for(const w of G.w)if(w)w.fl-=dt;
 G.w.forEach((w,i)=>{if(!w)return;const f=w.hp/wmax(w.lv);if(f<.55&&Math.random()<dt*(f<.28?16:6))puff(WALLX[i]+R(-6,14),R(15,H-15),R(6,WH),{r:7,r2:R(24,40),l:1.7,c:'#3a342e',a:.4,vh:24});if(f<.28&&Math.random()<dt*22)puff(WALLX[i]+R(4,14),[60,140,230][i]+R(-14,14),R(10,24),{r:R(9,15),r2:4,l:.6,c:'#ff7a22',a:.85,vh:26,add:1})});
 for(const t of G.tw){t.rec=Math.max(0,t.rec-dt*6);const s=t.s;t.cd-=dt;let best=null,bv=-1e9;
  for(const e of G.en){if(e.dead||(e.e.air&&!s.air)||e.x>W+6)continue;const d=Math.hypot(e.x-t.x,e.y-t.y);if(d>s.range+e.e.r*.5||d<s.min)continue;
   const v=t.type==='sniper'?e.hp:t.type==='rocket'?-e.x+(e.e.r>9?1e4:0):t.type==='mg'?-e.x+(e.e.ar>5?-1e4:e.e.air?300:0)-Math.abs(e.y-t.y)*.4:-e.x-Math.abs(e.y-t.y)*.3;if(v>bv){bv=v;best=e}}
  if(!best){t.ang*=1-dt;continue}t.ang=Math.atan2(best.y-t.y,best.x-t.x);if(t.cd>0)continue;t.cd=Math.max(t.cd,-dt)+1/s.rate;t.rec=t.type==='flame'?.2:1;
  const c=Math.cos(t.ang),n=Math.sin(t.ang),m=t.type==='mg'?27:t.type==='flame'?19:t.type==='mortar'?8:26,mx=t.x+c*m,my=t.y+n*m,h=WH+(t.type==='mg'?12:16),eh=best.e.air?view.HA:best.e.r>9?10:11;
  if(t.type==='mortar'){const f=.95,q=best.x-(best.mov?best.e.sp*f*(best.slow>0?.6:1):0);shells.push({x0:mx,y0:my,x1:q,y1:best.y,t:0,f,tw:t,s});snd('thump');puff(mx,my,h+4,{r:20,r2:28,l:.1,c:'#ffb04a',a:1,add:1});puff(mx,my,h,{r:8,r2:30,l:.9,c:'#a59d8c',a:.45,vh:14});continue}
  if(t.type==='flame'){snd('fire');for(let k=0;k<4;k++){const a=t.ang+R(-.2,.2),v=s.range*R(1.7,2.3);puff(mx,my,h-3,{vx:Math.cos(a)*v,vy:Math.sin(a)*v,vh:-R(26,52),r:5,r2:R(20,32),l:R(.4,.65),c:k%2?'#ff7418':'#ffb13e',a:.85,add:1})}if(Math.random()<.3)puff(t.x+c*s.range*.7,t.y+n*s.range*.7,12,{r:8,r2:28,l:1,c:'#2d2824',a:.35,vh:26});
   for(const e of G.en){if(e.e.air)continue;const dx=e.x-t.x,dy=e.y-t.y,d=Math.hypot(dx,dy);if(d<s.range+6&&(dx*c+dy*n)/d>.86)hurt(e,s.dmg,t)}continue}
  const big=t.type!=='mg';tracers.push({x:mx,y:my,h,X:best.x+R(-3,3),Y:best.y+R(-3,3),H:eh,l:big?.14:.06,w:s.rail?5:big?2.8:1.6});puff(mx,my,h,{r:big?22:14,r2:big?30:16,l:.07,c:s.rail?'#8fd0ff':'#ffc45a',a:1,add:1});if(big||Math.random()<.15)puff(mx,my,h,{r:4,r2:big?20:9,l:.7,c:'#b5ac98',a:.35,vh:6});snd(t.type);
  if(best.e.r>9)puff(best.x+R(-6,6),best.y+R(-5,5),eh,{r:7,r2:2,l:.14,c:'#ffd27a',a:1,add:1});
  if(s.splash){boom(best.x,best.y,s.splash*.8,eh-6);snd('boom');blast(best.x,best.y,s.splash,s.dmg,t,best.e.air?view.HA:0)}
  else if(s.rail){const L=s.range;tracers[tracers.length-1].X=t.x+c*L;tracers[tracers.length-1].Y=t.y+n*L;for(const e of G.en){const dx=e.x-t.x,dy=e.y-t.y,u=dx*c+dy*n;if(e===best||(u>0&&u<L&&Math.abs(-dx*n+dy*c)<e.e.r+5))hurt(e,s.dmg,t)}}
  else hurt(best,s.dmg,t)}
 for(const s of shells){s.t+=dt;if(s.t>=s.f){s.done=1;boom(s.x1,s.y1,s.s.splash*.72,2);if(Math.random()<.5)view.scorch(s.x1,s.y1,s.s.splash*.3);snd('boom');blast(s.x1,s.y1,s.s.splash,s.s.dmg,s.tw,0);if(s.s.burn)fires.push({x:s.x1,y:s.y1,r:36,l:3.4,tw:s.tw,s:s.s})}}shells=shells.filter(s=>!s.done);
 for(const f of fires){f.l-=dt;if(Math.random()<dt*36)puff(f.x+R(-26,26),f.y+R(-20,20),R(1,5),{r:R(10,17),r2:5,l:R(.4,.8),c:Math.random()<.5?'#ff6a18':'#ffa63a',a:.9,vh:26,add:1});if(Math.random()<dt*9)puff(f.x+R(-16,16),f.y+R(-14,14),14,{r:9,r2:30,l:1.5,c:'#2f2a26',a:.4,vh:24});
  for(const e of G.en)if(!e.e.air&&!e.dead&&Math.hypot(e.x-f.x,e.y-f.y)<f.r){e.hp-=f.s.dmg*.5*dt;if(e.hp<=0)kill(e,f.tw)}}fires=fires.filter(f=>f.l>0);G.en=G.en.filter(e=>!e.dead)}

function fx(dt){for(const p of parts){p.l-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.h+=p.vh*dt;const k=Math.pow(.05,dt);p.vx*=k;p.vy*=k;if(p.g)p.vh-=p.g*dt;if(p.h<.5)p.h=.5}
 parts=parts.filter(p=>p.l>0);if(parts.length>760)parts.splice(0,parts.length-760);flash.i=Math.max(0,flash.i-dt*7);
 for(const e of falls){e.ft-=dt;if(e.e.r>9&&Math.random()<dt*14)puff(e.x+R(-5,5),e.y+R(-4,4),12,{r:9,r2:34,l:1.6,c:'#25211e',a:.55,vh:26});if(e.k==='heli'&&e.ft<=0)boom(e.x,e.y,24,3)}falls=falls.filter(e=>e.ft>0);
 for(const t of tracers)t.l-=dt;tracers=tracers.filter(t=>t.l>0);for(const p of pops){p.l-=dt;p.r+=dt*(p.big?8:22)}pops=pops.filter(p=>p.l>0);if(pops.length>40)pops.splice(0,pops.length-40);shake=Math.max(0,shake-dt*22)}
const pop=(x,y,s,h,big)=>{if(big)for(const p of pops)if(p.big)p.l=Math.min(p.l,.15);pops.push({x,y,s,h,big,r:0,l:big?2:.8})};
function puff(x,y,h,o){parts.push(Object.assign({x,y,h,vx:R(-3,3),vy:R(-3,3),vh:0,m:o.l,rot:R(0,6)},o))}
function boom(x,y,r,h=3){if(r*.03>flash.i)flash={x,y,i:Math.min(1.6,r*.03)};puff(x,y,h+4,{r:r*1.6,r2:r*2.6,l:.13,c:'#fff0b8',a:1,add:1});
 for(let i=0;i<6+r/8;i++){const a=R(0,TAU),v=R(.3,1.5)*r;puff(x,y,h+R(0,6),{vx:Math.cos(a)*v,vy:Math.sin(a)*v,vh:R(.2,1.3)*r,r:r*.5,r2:r*R(.8,1.2),l:R(.2,.45),c:i%2?'#ff7a1e':'#ffb347',a:.85,add:1})}
 for(let i=0;i<4+r/10;i++){const a=R(0,TAU),v=R(.2,1.3)*r;puff(x,y,h+R(0,8),{vx:Math.cos(a)*v,vy:Math.sin(a)*v,vh:R(.3,1.1)*r,r:r*.4,r2:r*R(1,1.7),l:R(.7,1.4),c:i%3?'#4a433b':'#7d6c55',a:.6})}
 for(let i=0;i<6;i++){const a=R(0,TAU),v=R(2,5)*r;puff(x,y,h+2,{vx:Math.cos(a)*v,vy:Math.sin(a)*v,vh:R(40,110),g:260,r:3,r2:1.5,l:R(.35,.7),c:i%2?'#ffc25a':'#ff9130',a:1,add:1})}}
function dust(x,y,h){for(let i=0;i<14;i++){const a=i/14*TAU;puff(x,y,h,{vx:Math.cos(a)*70,vy:Math.sin(a)*70,vh:8,r:8,r2:20,l:.8,c:'#b09a72',a:.5})}}

let AC=null;const last={};
function snd(k){
 if(meta.mute||!AC||AC.state!=='running')return;const n=AC.currentTime,gap={mg:.07,fire:.16,rifle:.06,boom:.09,cash:.1}[k]||.04;if(n-(last[k]||0)<gap)return;last[k]=n;
 const noise=(d,f,v)=>{const b=AC.createBufferSource();b.buffer=NB;const q=AC.createBiquadFilter();q.type='lowpass';q.frequency.value=f;const g=AC.createGain();g.gain.setValueAtTime(v,n);g.gain.exponentialRampToValueAtTime(.001,n+d);b.connect(q).connect(g).connect(AC.destination);b.start(n,Math.random()*.5,d)};
 const tone=(a,b,d,v,ty,o=0)=>{const s=AC.createOscillator(),g=AC.createGain();s.type=ty;s.frequency.setValueAtTime(a,n+o);s.frequency.exponentialRampToValueAtTime(b,n+o+d);g.gain.setValueAtTime(v,n+o);g.gain.exponentialRampToValueAtTime(.001,n+o+d);s.connect(g).connect(AC.destination);s.start(n+o);s.stop(n+o+d)};
 ({rifle(){noise(.07,2600,.09)},rocket(){noise(.35,900,.2);tone(220,60,.25,.1,'sawtooth')},fire(){noise(.2,700,.06)},mg(){noise(.045,1900,.07)},sniper(){noise(.22,3600,.17)},thump(){tone(150,55,.14,.16,'sine')},boom(){noise(.4,520,.32);tone(90,35,.3,.18,'sine')},
  build(){noise(.1,900,.2);tone(200,300,.1,.08,'square')},up(){tone(330,330,.08,.07,'square');tone(495,495,.12,.07,'square',.08)},cash(){tone(880,880,.05,.05,'square');tone(1320,1320,.09,.05,'square',.05)},
  no(){tone(130,100,.12,.08,'square')},horn(){tone(220,220,.16,.07,'sawtooth');tone(294,294,.28,.07,'sawtooth',.16)},hit(){noise(.3,300,.4)}}[k]||(()=>{}))();
}
let NB;function audioOn(){if(!AC){try{AC=new (window.AudioContext||window.webkitAudioContext)();NB=AC.createBuffer(1,AC.sampleRate,AC.sampleRate);const d=NB.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}catch(e){return}}if(AC.state!=='running')AC.resume()}
addEventListener('pointerup',audioOn);




/* ---------- overlay ---------- */
const cv=$('cv'),X=cv.getContext('2d');let dpr=1,ICON={},cw=1,ch=1;const P2=(x,y,h)=>view.project(x,y,h);
const FONT=' "Avenir Next Condensed","Roboto Condensed",sans-serif';
function txt(s,x,y,size,c='#ffe08a',w=700){X.font=w+' '+size+'px'+FONT;X.lineWidth=size/5+1;X.strokeStyle='rgba(28,22,8,.8)';X.strokeText(s,x,y);X.fillStyle=c;X.fillText(s,x,y)}
function plus(q,on){const k=on?8:6;for(const[c,w]of[['rgba(30,24,10,.5)',on?6:5],[on?'#ffe28a':'#fff8dc',on?3.4:2.4]]){X.strokeStyle=c;X.lineWidth=w;X.beginPath();X.moveTo(q[0]-k,q[1]);X.lineTo(q[0]+k,q[1]);X.moveTo(q[0],q[1]-k);X.lineTo(q[0],q[1]+k);X.stroke()}}
const quad=(i,h)=>{X.beginPath();[[-14,8],[14,8],[14,H-8],[-14,H-8]].forEach(([a,b],k)=>{const q=P2(WALLX[i]+a,b,h);k?X.lineTo(...q):X.moveTo(...q)});X.closePath()};
const barAt=i=>P2(WALLX[i],-6,WH+36);
function draw(ms){if(!G)return;view.render({time,tw:G.tw,walls:G.w,en:G.en,falls,parts,tracers,shells,flash,shake},ms);
 X.setTransform(dpr,0,0,dpr,0,0);X.clearRect(0,0,cw,ch);if(paused)return;X.lineCap=X.lineJoin='round';X.textAlign='center';
 for(let i=0;i<3;i++){const w=G.w[i];if(!w){if(i===2&&!G.w[1]&&!(sel&&sel.wall===2))continue;const on=sel&&sel.wall===i,ok=G.cash>=WCOST[i];quad(i,1);X.fillStyle=on?'rgba(255,226,138,.2)':'rgba(255,248,220,.07)';X.fill();X.setLineDash([7,7]);X.strokeStyle=on?'#ffe28a':ok?'rgba(255,248,220,.85)':'rgba(255,248,220,.4)';X.lineWidth=2;X.stroke();X.setLineDash([]);const q=P2(WALLX[i],H/2,2);plus([q[0],q[1]-12],on);txt('Wall $'+WCOST[i],q[0],q[1]+14,14,ok?'#ffe08a':'#cfc8ac');continue}
  if(sel&&sel.wall===i){quad(i,WH);X.strokeStyle='#ffe28a';X.lineWidth=2.5;X.stroke()}
  for(let k=0;k<SN[i];k++){const id=i*SL+k;if(G.tw.some(t=>t.pad===id))continue;const p=slotPos(id),on=sel&&sel.slot===id;plus(P2(p[0],p[1],WH+1),on)}
  const q=barAt(i),f=w.hp/wmax(w.lv);X.fillStyle='rgba(18,15,8,.75)';X.fillRect(q[0]-29,q[1]-4,58,9);X.fillStyle=w.fl>0?'#fff':f>.5?'#b9d64e':f>.25?'#f2c14b':'#f0693a';X.fillRect(q[0]-27.5,q[1]-2.5,55*f,6)}
 if(sel&&sel.t){const t=sel.t;for(const[r,c]of[[t.s.range,'rgba(255,236,170,.85)'],[t.s.min,'rgba(240,100,70,.85)']])if(r){X.beginPath();for(let i=0;i<=40;i++){const a=-Math.PI/2+i/40*Math.PI,q=P2(t.x+Math.cos(a)*r,t.y+Math.sin(a)*r,3);i?X.lineTo(...q):X.moveTo(...q)}if(r===t.s.range){X.fillStyle='rgba(255,236,170,.08)';X.fill()}X.strokeStyle=c;X.lineWidth=1.6;X.stroke()}}
 for(const t of G.tw){const q=P2(t.x-8,t.y+15,WH-1),on=sel&&sel.t===t;X.strokeStyle='rgba(25,20,8,.7)';X.lineWidth=2;X.fillStyle=on?'#fff':'#f6c84f';if(t.lv<4)for(let i=0;i<t.lv;i++){X.beginPath();X.arc(q[0]+(i-(t.lv-1)/2)*6.5,q[1],2.1,0,TAU);X.stroke();X.fill()}else{X.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,r=i%2?2.4:5.4;X.lineTo(q[0]+Math.cos(a)*r,q[1]+Math.sin(a)*r)}X.closePath();X.stroke();X.fill()}}
 for(const e of G.en)if(e.hp<e.max){const q=P2(e.x,e.y,e.e.air?view.HA+18:e.k==='boss'?44:e.e.r>9?30:31),w=e.k==='boss'?52:e.e.r>9?26:12,h=e.e.r>9?3.4:2.2;X.fillStyle='rgba(18,15,8,.7)';X.fillRect(q[0]-w/2-1,q[1]-1,w+2,h+2);X.fillStyle=e.hp/e.max>.4?'#ffb05a':'#f0693a';X.fillRect(q[0]-w/2,q[1],w*Math.max(0,e.hp/e.max),h)}
 for(const p of pops){X.globalAlpha=Math.min(1,p.l*2.5);const q=p.big?[cw*.6,ch*.36-p.r]:P2(p.x,p.y,p.h+p.r);txt(p.s,q[0],q[1],p.big?22:13,'#ffe08a',p.big?800:700)}X.globalAlpha=1}
let rot=0;function fit(){rot=innerHeight>innerWidth;const a=$('app');a.classList.toggle('rot',!!rot);a.style.width=(rot?innerHeight:innerWidth)+'px';a.style.height=(rot?innerWidth:innerHeight)+'px';
 const s=$('stage');cw=s.clientWidth;ch=s.clientHeight;if(!cw||!ch)return;dpr=Math.min(3,devicePixelRatio||1);cv.width=cw*dpr;cv.height=ch*dpr;view.fit(cw,ch)}
/* ---------- interface ---------- */
let sig='';
function hud(){$('cash').textContent='$'+Math.floor(G.cash).toLocaleString();$('wave').textContent='Wave '+(G.wave<=WIN&&!G.won?G.wave+'/'+WIN:G.wave);
 const b=earlyBonus(),h='Send wave '+(G.wave+1)+'<small>'+(b?'Early bonus +$'+b:G.wave?'When you’re ready':'Place troops first')+'</small>';if($('go')._h!==h)$('go').innerHTML=$('go')._h=h;
 const c=v=>+(G.cash>=v);let s;if(!sel)s='n'+G.wave+G.sup+c(SUPC[G.sup])+repAll();else if(sel.t)s='t'+sel.t.pad+sel.t.lv+c(upCost(sel.t));else if(sel.wall!=null){const w=G.w[sel.wall];s='w'+sel.wall+(w?w.lv+'|'+Math.ceil(w.hp)+c(WUP[w.lv]):c(WCOST[sel.wall]))}else s='s'+Object.values(T).map(t=>c(t.cost)).join('');if(s!==sig){sig=s;panel()}}
function ui(){sig='';hud()}
function btn(cls,html,fn){const b=document.createElement('button');b.className=cls;b.innerHTML=html;b.onclick=fn;return b}
function info(h,t){const d=document.createElement('div');d.className='info';d.innerHTML='<h3>'+h+'</h3>'+t;return d}
const no=c=>G.cash<c?' no':'';
function panel(){const P=$('panel');P.innerHTML='';
 if(sel&&sel.slot!=null){for(const k in T)P.append(btn('unit'+no(T[k].cost),'<img alt="" src="'+ICON[k]+'"><span>'+T[k].n+'<b>$'+T[k].cost+'</b></span>',()=>buy(sel.slot,k)));return}
 if(sel&&sel.t){const t=sel.t,b=T[t.type],s=t.s;P.append(info(t.lv===4?b.br[t.br].n:b.n+' '+'I'.repeat(t.lv),(s.cone?Math.round(s.dmg*s.rate)+' burn/sec':Math.round(s.dmg)+' dmg, '+s.rate.toFixed(1)+'/sec')+'<br>'+(t.lv===4?b.br[t.br].d:b.desc)));const c=upCost(t);
  if(t.lv<3)P.append(btn('opt'+no(c),'<strong>Upgrade <b>$'+c+'</b></strong>'+(t.lv===1?'80':'70')+'% more damage, more range',()=>upgrade(t)));else if(t.lv===3)b.br.forEach((q,k)=>P.append(btn('opt'+no(c),'<strong>'+q.n+' <b>$'+c+'</b></strong>'+q.d,()=>upgrade(t,k))));
  P.append(btn('sell','Sell<br>$'+sellFor(t),()=>sell(t)));return}
 if(sel&&sel.wall!=null){const i=sel.wall,w=G.w[i];if(!w){P.append(info(WNAME[i],'Holds 5 more troops, who hit '+(i===1?40:80)+'% harder up front. The enemy has to break it to get past.'),btn('opt'+no(WCOST[i]),'<strong>Build wall <b>$'+WCOST[i]+'</b></strong>'+wmax(G.w[0].lv)+' health',()=>buildWall(i)));return}
  P.append(info(WNAME[i],WLN[w.lv]+(i?', troops hit '+(i===1?40:80)+'% harder':'')+'<br>'+Math.ceil(w.hp)+' / '+wmax(w.lv)+' health'));if(w.lv<3)P.append(btn('opt'+no(WUP[w.lv]),'<strong>'+WLN[w.lv+1]+' <b>$'+WUP[w.lv]+'</b></strong>'+'All walls: '+wmax(w.lv+1)+' health',()=>upWall()));const c=repCost(i);P.append(btn('opt'+(c?'':' no'),'<strong>Repair <b>'+(c?'$'+c:'')+'</b></strong>'+(c?'Back to full health':'No damage'),()=>repair([i])));return}
 const wv=waveOf(G.wave+1),has=k=>wv.some(q=>q.t===k);P.append(info('Next: '+wv.map(q=>q.n+' '+(q.n===1&&q.t!=='boss'?E[q.t].n.replace(/s$/,''):E[q.t].n)).join(', '),has('boss')?'Bring rockets and snipers.':has('heli')?'Choppers fly over front walls to hit the main one.':has('tank')?'Tanks outrange flamers. Rockets and snipers beat armor.':has('truck')?'Stop trucks before they unload.':has('runner')?'Bombers blow up on your wall.':'Tap a + on the wall to place troops.'));
 const c=repAll();if(c)P.append(btn('opt sm','<strong>Repair <b>$'+c+'</b></strong>All walls',()=>repair([0,1,2])));
 if(G.sup<5)P.append(btn('opt sm'+no(SUPC[G.sup]),'<strong>Supply <b>$'+SUPC[G.sup]+'</b></strong>+$'+SUP[G.sup+1]+' a wave'+(G.sup?', now $'+SUP[G.sup]:''),supply))}
cv.addEventListener('pointerdown',ev=>{if(paused||!G)return;const x=rot?ev.clientY:ev.clientX,y=rot?innerWidth-ev.clientX:ev.clientY;let b=null,bd=30;
 for(let i=0;i<15;i++){if(!G.w[Math.floor(i/SL)]||i%SL>=SN[Math.floor(i/SL)])continue;const p=slotPos(i),q=P2(p[0],p[1],WH+(G.tw.some(t=>t.pad===i)?10:2)),d=Math.hypot(q[0]-x,q[1]-y);if(d<bd){bd=d;b=i}}
 if(b!=null){const t=G.tw.find(t=>t.pad===b);sel=t?{t}:{slot:b}}
 for(let i=0;i<3;i++){if(!G.w[i]&&i===2&&!G.w[1])continue;const q=barAt(i);if(G.w[i]&&Math.hypot((q[0]-x)*.7,q[1]-y)<24){sel={wall:i};b=1}else if(b==null)for(let k=0;k<=12;k++){const p=P2(WALLX[i]+(G.w[i]?8:0),k/12*H,G.w[i]?8:2);if(Math.hypot(p[0]-x,p[1]-y)<24){sel={wall:i};b=1;break}}}
 if(b==null)sel=null;ui()});
$('go').onclick=()=>{if(!paused)nextWave()};$('speed').onclick=()=>{speed=speed%3+1;$('speed').textContent=speed+'×'};
const mutei=()=>$('snd').textContent=meta.mute?'🔇':'🔊';$('snd').onclick=()=>{meta.mute=+!meta.mute;mutei();store()};mutei();$('menu').onclick=()=>home();
const done=()=>Math.max(0,G.wave-Object.keys(G.live).length),medalsNow=()=>done()+Math.floor(done()/10)*6;let lastScreen=()=>{};
function show(title,text,btns){paused=true;const o=$('ov'),y=o.scrollTop;o.innerHTML='';const b=document.createElement('div');b.className='box';const l=document.createElement('div'),r=document.createElement('div');l.innerHTML='<h1>'+title+'</h1><p>'+text+'</p>';for(const[t,f,a]of btns)l.append(btn('big'+(a?' alt':''),t,f));
 const h=document.createElement('div');h.className='mh';h.innerHTML='<span>Permanent upgrades</span><span>'+meta.medals+' medals</span>';r.append(h);
 for(const k in PERK){const v=meta.perk[k],c=PCOST[v];r.append(btn('perk'+(c==null||meta.medals<c?' no':''),'<div><strong>'+PERK[k].n+' '+v+'/5</strong>'+PERK[k].d+'</div><b>'+(c==null?'Max':c+' medals')+'</b>',()=>{if(c==null||meta.medals<c)return snd('no');meta.medals-=c;meta.perk[k]++;snd('up');store();lastScreen()}))}
 b.append(l,r);o.append(b);$('app').classList.add('menu');o.scrollTop=y}
function play(){$('app').classList.remove('menu');paused=false;restat();ui()}
function start(){newRun();play()}
function home(){lastScreen=home;const a=G&&!G.over&&(G.wave>0||G.tw.length);show('Hold the Road','Their army comes from the right. Put your elites on the wall, build up to 3 walls, and don’t let the main one fall. Beat '+WIN+' waves to win.'+(meta.best?' Best so far: wave '+meta.best+'.':''),a?[['Keep playing',play],['Retreat for '+medalsNow()+' medals',()=>end(false,true),1]]:[['Start',start]])}
let end=(win,quit)=>{const w=win?WIN:done();meta.best=Math.max(meta.best,w);
 if(win){meta.won++;meta.medals+=30;takeSnap();snd('up');lastScreen=()=>show('Road held','All '+WIN+' waves beaten, plus 30 medals. Keep going to see how long you last.',[['Keep going',play],['Retreat for '+medalsNow()+' more',()=>end(false,true),1]]);return lastScreen()}
 const got=medalsNow();G.over=1;meta.medals+=got;snap=null;store();lastScreen=()=>show(quit?'Fell back':'Main wall fell','You cleared '+w+' waves and earned '+got+' medals.',[['Go again',start]]);lastScreen()};
let lt=0;function frame(t){const ms=t-lt,dt=Math.min(.05,ms/1000||0);lt=t;if(!paused&&G){for(let i=0;i<speed&&!paused;i++){time+=dt;update(dt);fx(dt)}hud()}draw(ms);requestAnimationFrame(frame)}
function boot(){try{view=makeView({WALLX,canvas:$('gl'),W,H})}catch(e){$('load').textContent='This needs 3D graphics, and they are not available in this viewer. Open it in Safari.';console.error(e);return}
 ICON=view.icons(Object.keys(T));newRun(snap||undefined);fit();addEventListener('resize',fit);new ResizeObserver(fit).observe($('stage'));draw(16);$('load').remove();home();requestAnimationFrame(frame)}
$('gl').addEventListener('webglcontextlost',e=>{e.preventDefault();store();location.reload()});setTimeout(boot,60);
if(location.hash==='#t')window.HTR={ev:s=>eval(s)};
