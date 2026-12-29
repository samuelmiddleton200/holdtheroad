import {makeView} from './view.js';

let view;
const $=id=>document.getElementById(id), W=390,H=590,TAU=Math.PI*2,M=260;
const R=(a,b)=>a+Math.random()*(b-a);

/* ---------- data ---------- */
const T={
 rifle:{n:'Rifles',cost:60,dmg:9,rate:1.5,range:88,air:1,desc:'Cheap all-rounder. Hits air.',
  br:[{n:'Commandos',d:'Fires 2.5× as fast',f:s=>{s.rate*=2.5}},{n:'Anti-tank',d:'Huge armor-piercing rockets',f:s=>{s.dmg*=5;s.rate*=.6;s.pierce=1}}]},
 mg:{n:'MG',cost:110,dmg:5,rate:7,range:74,air:1,desc:'Shreds soldiers. Bad vs armor. Hits air.',
  br:[{n:'Minigun',d:'Fires twice as fast',f:s=>{s.rate*=2}},{n:'Suppress',d:'Hits slow enemies 40%',f:s=>{s.slow=.6;s.dmg*=1.2}}]},
 mortar:{n:'Mortar',cost:160,dmg:32,rate:.55,range:150,min:42,splash:36,desc:'Blasts groups. Can’t hit close or air.',
  br:[{n:'Howitzer',d:'2.2× damage, bigger blast',f:s=>{s.dmg*=2.2;s.splash=52}},{n:'Napalm',d:'Leaves the road burning',f:s=>{s.burn=1}}]},
 sniper:{n:'Sniper',cost:180,dmg:85,rate:.5,range:195,air:1,pierce:1,desc:'Ignores armor. Picks the toughest target.',
  br:[{n:'Tank hunter',d:'3× vs tanks and bosses',f:s=>{s.hunt=3}},{n:'Bounty',d:'1.5× damage, kills pay triple',f:s=>{s.dmg*=1.5;s.bounty=3}}]},
 depot:{n:'Depot',cost:120,inc:25,desc:'Earns cash each wave. Doesn’t shoot.',
  br:[{n:'Black market',d:'+$110 more per wave',f:s=>{s.inc+=110}},{n:'Field HQ',d:'Nearby troops +30% damage',f:s=>{s.hq=1;s.range=105}}]}
};
const INC=[0,25,60,115];
const E={
 grunt:{n:'infantry',hp:26,sp:34,ar:0,pay:4,life:1,r:7},
 runner:{n:'runners',hp:20,sp:62,ar:0,pay:4,life:1,r:6},
 truck:{n:'trucks',hp:100,sp:42,ar:3,pay:11,life:2,r:12},
 heli:{n:'choppers',hp:95,sp:38,ar:2,pay:15,life:2,r:13,air:1},
 tank:{n:'tanks',hp:330,sp:23,ar:9,pay:26,life:4,r:14},
 boss:{n:'WAR MACHINE',hp:1300,sp:16,ar:11,pay:160,life:12,r:21}
};
const PERK={
 cash:{n:'War chest',d:'+$40 starting cash'},
 dmg:{n:'Better ammo',d:'+8% damage for everyone'},
 pay:{n:'Hazard pay',d:'+6% cash from kills'},
 life:{n:'Thicker walls',d:'+5 base health'}
};
const PCOST=[6,12,20,32,48], WIN=30;
function waveOf(w){
 const g=[],a=(t,n,gap,at)=>n>0&&g.push({t,n:Math.floor(n),gap,at});
 a('grunt',6+w*1.15,Math.max(.32,.95-w*.022),0);
 if(w>=3&&w%3===0)a('runner',4+w*.8,.38,2);
 if(w>=4&&w%2===0)a('truck',(w-1)/2.2,1.5,3);
 if(w>=7&&w%4===3)a('heli',1+w/3.5,1.3,1);
 if(w>=9&&w%2===1)a('tank',(w-5)/2.6,2.3,2);
 if(w>=16&&w%2===0)a('tank',(w-10)/3.5,2.3,5);
 if(w%10===0)a('boss',w/10,6,4);
 return g;
}
const hpMul=w=>(1+(w-1)*.09)*Math.pow(1.072,w-1)*(w>WIN?Math.pow(1.08,w-WIN):1);

/* ---------- map ---------- */
const WP=[[70,-150],[70,82],[320,82],[320,192],[70,192],[70,320],[320,320],[320,430],[130,430],[130,540]];
function buildPath(pts,rad){
 const raw=[];
 for(let i=0;i<pts.length;i++){
  const p=pts[i],a=pts[i-1],b=pts[i+1];
  if(!a||!b){raw.push(p);continue}
  const la=Math.hypot(a[0]-p[0],a[1]-p[1]),lb=Math.hypot(b[0]-p[0],b[1]-p[1]);
  const s=[p[0]+(a[0]-p[0])/la*rad,p[1]+(a[1]-p[1])/la*rad],e=[p[0]+(b[0]-p[0])/lb*rad,p[1]+(b[1]-p[1])/lb*rad];
  for(let k=0;k<=10;k++){const t=k/10,u=1-t;raw.push([u*u*s[0]+2*u*t*p[0]+t*t*e[0],u*u*s[1]+2*u*t*p[1]+t*t*e[1]])}
 }
 const o=[];let c=0;
 for(let i=0;i<raw.length-1;i++){const [x,y]=raw[i],[X,Y]=raw[i+1],l=Math.hypot(X-x,Y-y);
  while(c<l){o.push([x+(X-x)*c/l,y+(Y-y)*c/l,Math.atan2(Y-y,X-x)]);c+=2}c-=l}
 return o;
}
const ROAD=buildPath(WP,34),AIR=buildPath([[350,-150],[250,150],[190,340],[130,540]],60);
const at=(p,d)=>p[Math.max(0,Math.min(p.length-1,Math.floor(d/2)))];
const PADS=[[128,34],[200,34],[272,34],[128,137],[196,137],[264,137],[362,137],[26,256],[126,256],[196,256],[266,256],[126,375],[196,375],[264,375],[362,375],[196,486],[264,486],[66,470]];

/* ---------- state ---------- */
const KEY='holdtheroad1';
let meta={medals:0,best:0,perk:{cash:0,dmg:0,pay:0,life:0},mute:0,won:0},G=null,sel=null,speed=1,paused=true,time=0;
let parts=[],tracers=[],pops=[],shells=[],fires=[],falls=[],flash={x:0,y:0,i:0},shake=0;
function store(){try{localStorage.setItem(KEY,JSON.stringify({meta,run:snap}))}catch(e){}}
let snap=null;
try{const s=JSON.parse(localStorage.getItem(KEY));if(s&&s.meta){meta=Object.assign(meta,s.meta);snap=s.run}}catch(e){}
function takeSnap(){snap={wave:G.wave,cash:G.cash,life:G.life,kills:G.kills,won:G.won,tw:G.tw.map(t=>[t.pad,t.type,t.lv,t.br,t.spent])};store()}
function newRun(from){
 G={wave:0,cash:240+meta.perk.cash*40,life:20+meta.perk.life*5,kills:0,won:0,tw:[],en:[],q:[],live:{},over:0};
 if(from){Object.assign(G,{wave:from.wave,cash:from.cash,life:from.life,kills:from.kills,won:from.won});
  G.tw=from.tw.map(a=>mk(a[0],a[1],a[2],a[3],a[4]))}
 parts=[];tracers=[];pops=[];shells=[];fires=[];falls=[];sel=null;view.clear();restat();takeSnap();ui();
}
function mk(pad,type,lv,br,spent){return{pad,type,lv,br,spent,x:PADS[pad][0],y:PADS[pad][1],cd:0,ang:-Math.PI/2,rec:0,s:null}}
function stat(type,lv,br){
 const b=T[type],s={dmg:b.dmg||0,rate:b.rate||0,range:b.range||0,min:b.min||0,splash:b.splash||0,air:b.air,pierce:b.pierce,inc:0};
 const L=Math.min(lv,3);s.dmg*=[0,1,1.75,3][L];s.range*=[0,1,1.08,1.16][L];s.rate*=[0,1,1.08,1.16][L];
 if(b.inc)s.inc=INC[L];
 if(lv===4)b.br[br].f(s);
 return s;
}
function restat(){
 for(const t of G.tw)t.s=stat(t.type,t.lv,t.br);
 for(const h of G.tw)if(h.s.hq)for(const t of G.tw)if(!t.s.hq&&Math.hypot(t.x-h.x,t.y-h.y)<h.s.range)t.s.buff=1.3;
 for(const t of G.tw)t.s.dmg*=(t.s.buff||1)*(1+meta.perk.dmg*.08);
}
const upCost=t=>Math.round(T[t.type].cost*[0,1,1.9,3.6][t.lv]/5)*5;
const sellFor=t=>Math.floor(t.spent*.7);
const earlyBonus=()=>G.en.length||G.q.length?12+G.wave*3:0;

function buy(pad,type){const c=T[type].cost;if(G.cash<c||G.tw.some(t=>t.pad===pad))return snd('no');
 G.cash-=c;const t=mk(pad,type,1,0,c);G.tw.push(t);restat();sel={t};snd('build');dust(t.x,t.y);calmSave();ui()}
function upgrade(t,br){const c=upCost(t);if(t.lv>3||G.cash<c)return snd('no');
 G.cash-=c;t.spent+=c;t.lv++;if(t.lv===4)t.br=br;restat();snd('up');dust(t.x,t.y);calmSave();ui()}
function sell(t){G.cash+=sellFor(t);pop(t.x,t.y,'+$'+sellFor(t));G.tw=G.tw.filter(x=>x!==t);sel=null;restat();snd('cash');calmSave();ui()}
function calmSave(){if(!G.en.length&&!G.q.length)takeSnap()}
function nextWave(){
 if(G.over)return;const b=earlyBonus();if(b){G.cash+=b;pop(W/2,H/2,'Early +$'+b,1)}
 G.wave++;const w=G.wave;let n=0;
 for(const g of waveOf(w))for(let i=0;i<g.n;i++){G.q.push({t:g.t,at:G_t+g.at+i*g.gap,w});n++}
 G.live[w]=n;sel=null;snd('horn');ui();
}
let G_t=0;
function spawn(q){const e=E[q.t],hp=e.hp*hpMul(q.w);
 G.en.push({k:q.t,e,w:q.w,hp,max:hp,d:0,off:e.r<8?R(-8,8):0,ph:R(0,6),slow:0,x:-50,y:-50,a:0,path:e.air?AIR:ROAD,fl:0,burnT:0})}
function gone(e){G.live[e.w]--;if(G.live[e.w]<=0){delete G.live[e.w];cleared(e.w)}}
function cleared(w){
 if(G.over)return;
 let inc=0;for(const t of G.tw)if(t.s.inc){inc+=t.s.inc;pop(t.x,t.y-14,'+$'+t.s.inc)}
 const c=20+w*2;G.cash+=inc+c;pop(W/2,H/2-24,'Wave '+w+' cleared  +$'+(c+inc),1);snd('cash');
 if(w===WIN&&!G.won){G.won=1;return end(true)}
 calmSave();ui();
}
function kill(e,t){
 if(e.dead)return;e.dead=1;G.kills++;e.ft=e.ft0=e.e.r<9?1.5:e.k==='heli'?.8:3;e.fl=0;falls.push(e);
 let p=Math.round(e.e.pay*(1+meta.perk.pay*.06)*(t&&t.s.bounty||1));G.cash+=p;pop(e.x,e.y-8,'+$'+p);
 if(e.e.r>9){const h=e.e.air?view.HA:6;boom(e.x,e.y,e.k==='boss'?70:32,h);if(!e.e.air)view.scorch(e.x,e.y,e.e.r*1.3);snd('boom');shake=Math.max(shake,e.k==='boss'?12:3)}
 else for(let i=0;i<3;i++)puff(e.x+R(-4,4),e.y+R(-4,4),2,{r:4,r2:13,l:.7,c:'#a08a68',a:.45,vh:7});
 gone(e);
}
function hurt(e,d,t){if(e.dead)return;const s=t.s,ar=s.pierce?0:e.e.ar;
 d=Math.max(d*.2,d-ar);if(s.hunt&&(e.k==='tank'||e.k==='boss'))d*=s.hunt;
 e.hp-=d;e.fl=.08;t.dealt=(t.dealt||0)+d;if(s.slow)e.slow=1;if(e.hp<=0)kill(e,t)}

function update(dt){
 G_t+=dt;
 for(let i=G.q.length;i--;)if(G.q[i].at<=G_t){spawn(G.q[i]);G.q.splice(i,1)}
 for(const e of G.en){
  if(e.slow>0)e.slow-=dt;e.fl-=dt;
  e.d+=e.e.sp*dt*(e.slow>0?.6:1);const p=at(e.path,e.d);
  e.a=p[2];e.x=p[0]-Math.sin(p[2])*e.off;e.y=p[1]+Math.cos(p[2])*e.off;e.pr=e.d/(e.path.length*2);
  if(e.pr>=1&&!e.dead){e.dead=1;G.life-=e.e.life;shake=6;snd('hit');boom(130,540,16);gone(e);
   if(G.life<=0&&!G.over){G.life=0;end(false)}}
 }
 G.en=G.en.filter(e=>!e.dead);
 for(const t of G.tw){
  t.rec=Math.max(0,t.rec-dt*6);const s=t.s;if(!s.rate)continue;t.cd-=dt;
  let best=null,bv=-1;
  for(const e of G.en){if(e.dead||(e.e.air&&!s.air)||e.y<-6)continue;const d=Math.hypot(e.x-t.x,e.y-t.y);
   if(d>s.range+e.e.r*.5||d<s.min)continue;const v=t.type==='sniper'?e.hp*1000+e.pr:e.pr;if(v>bv){bv=v;best=e}}
  if(!best)continue;
  t.ang=Math.atan2(best.y-t.y,best.x-t.x);
  if(t.cd<=0){t.cd=Math.max(t.cd,-dt)+1/s.rate;t.rec=1;
   if(t.type==='mortar'){const f=.75,q=at(best.path,best.d+best.e.sp*f*(best.slow>0?.6:1));puff(t.x,t.y,16,{r:16,r2:24,l:.1,c:'#ffb04a',a:1,add:1});puff(t.x,t.y,16,{r:7,r2:26,l:.9,c:'#a59d8c',a:.45,vh:14});shells.push({x0:t.x,y0:t.y,x1:q[0],y1:q[1],t:0,f,tw:t,s});snd('thump')}
   else{const m=t.type==='sniper'?17:t.type==='mg'?20:15,h=t.type==='sniper'?24:t.type==='mg'?9:12,big=t.type==='sniper'||(t.type==='rifle'&&s.pierce),mx=t.x+Math.cos(t.ang)*m,my=t.y+Math.sin(t.ang)*m;tracers.push({x:mx,y:my,h,X:best.x+R(-3,3),Y:best.y+R(-3,3),H:best.e.air?view.HA:view.gy(best.x,best.y)+(best.e.r>9?9:11),l:big?.13:.06,w:big?2.6:1.3});
    puff(mx,my,h,{r:big?17:11,r2:big?22:13,l:.07,c:'#ffc45a',a:1,add:1});if(big||Math.random()<.2)puff(mx,my,h,{r:4,r2:big?18:9,l:.6,c:'#b5ac98',a:.35,vh:6});if(best.e.r>9&&Math.random()<.5)puff(best.x+R(-6,6),best.y+R(-5,5),best.e.air?view.HA:11,{r:6,r2:2,l:.14,c:'#ffd27a',a:1,add:1});
    snd(t.type);if(t.type==='rifle'&&s.pierce)boom(best.x,best.y,10);hurt(best,s.dmg,t)}
  }
 }
 for(const s of shells){s.t+=dt;if(s.t>=s.f){s.done=1;boom(s.x1,s.y1,s.s.splash*.72,2);if(Math.random()<.5)view.scorch(s.x1,s.y1,s.s.splash*.3);snd('boom');
   for(const e of G.en)if(!e.e.air){const d=Math.hypot(e.x-s.x1,e.y-s.y1)-e.e.r*.5;if(d<s.s.splash)hurt(e,s.s.dmg*(d<s.s.splash*.5?1:.65),s.tw)}
   if(s.s.burn)fires.push({x:s.x1,y:s.y1,r:32,l:3.2,tw:s.tw,s:s.s})}}
 shells=shells.filter(s=>!s.done);
 for(const f of fires){f.l-=dt;if(Math.random()<dt*34)puff(f.x+R(-22,22),f.y+R(-18,18),R(1,5),{r:R(10,17),r2:5,l:R(.4,.8),c:Math.random()<.5?'#ff6a18':'#ffa63a',a:.9,vh:26,add:1});if(Math.random()<dt*9)puff(f.x+R(-16,16),f.y+R(-14,14),14,{r:9,r2:30,l:1.5,c:'#2f2a26',a:.4,vh:24});
  for(const e of G.en)if(!e.e.air&&!e.dead&&Math.hypot(e.x-f.x,e.y-f.y)<f.r){e.hp-=f.s.dmg*.55*dt;f.tw.dealt=(f.tw.dealt||0)+f.s.dmg*.55*dt;if(e.hp<=0)kill(e,f.tw)}}
 fires=fires.filter(f=>f.l>0);G.en=G.en.filter(e=>!e.dead);
}
function fx(dt){
 for(const p of parts){p.l-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.h+=p.vh*dt;const k=Math.pow(.05,dt);p.vx*=k;p.vy*=k;if(p.g)p.vh-=p.g*dt;if(p.h<.5)p.h=.5}
 parts=parts.filter(p=>p.l>0);if(parts.length>700)parts.splice(0,parts.length-700);flash.i=Math.max(0,flash.i-dt*7);
 for(const e of falls){e.ft-=dt;if(e.e.r>9&&Math.random()<dt*14)puff(e.x+R(-5,5),e.y+R(-4,4),12,{r:9,r2:34,l:1.6,c:'#25211e',a:.55,vh:26});if(e.k==='heli'&&e.ft<=0)boom(e.x,e.y,24,3)}falls=falls.filter(e=>e.ft>0);
 for(const t of tracers)t.l-=dt;tracers=tracers.filter(t=>t.l>0);
 for(const p of pops){p.l-=dt;p.y-=dt*(p.big?10:20)}pops=pops.filter(p=>p.l>0);if(pops.length>40)pops.splice(0,pops.length-40);
 shake=Math.max(0,shake-dt*22);
}
const pop=(x,y,s,big)=>pops.push({x,y,s,big,l:big?1.8:.8});
function puff(x,y,h,o){parts.push(Object.assign({x,y,h,vx:R(-3,3),vy:R(-3,3),vh:0,m:o.l,rot:R(0,6)},o))}
function boom(x,y,r,h=3){if(r*.03>flash.i)flash={x,y,i:Math.min(1.6,r*.03)};
 puff(x,y,h+4,{r:r*1.6,r2:r*2.6,l:.13,c:'#fff0b8',a:1,add:1});
 for(let i=0;i<7+r/7;i++){const a=R(0,TAU),v=R(.3,1.5)*r;puff(x,y,h+R(0,6),{vx:Math.cos(a)*v,vy:Math.sin(a)*v,vh:R(.2,1.3)*r,r:r*.5,r2:r*R(.8,1.2),l:R(.2,.45),c:i%2?'#ff7a1e':'#ffb347',a:.85,add:1})}
 for(let i=0;i<5+r/9;i++){const a=R(0,TAU),v=R(.2,1.3)*r;puff(x,y,h+R(0,8),{vx:Math.cos(a)*v,vy:Math.sin(a)*v,vh:R(.3,1.1)*r,r:r*.4,r2:r*R(1,1.7),l:R(.7,1.4),c:i%3?'#4a433b':'#7d6c55',a:.6})}
 for(let i=0;i<8;i++){const a=R(0,TAU),v=R(2,5)*r;puff(x,y,h+2,{vx:Math.cos(a)*v,vy:Math.sin(a)*v,vh:R(40,110),g:260,r:3,r2:1.5,l:R(.35,.7),c:i%2?'#ffc25a':'#ff9130',a:1,add:1})}}
function dust(x,y){for(let i=0;i<14;i++){const a=i/14*TAU;puff(x,y,3,{vx:Math.cos(a)*70,vy:Math.sin(a)*70,vh:8,r:8,r2:20,l:.8,c:'#b09a72',a:.5})}}

/* ---------- sound ---------- */
let AC=null;const last={};
function snd(k){
 if(meta.mute||!AC||AC.state!=='running')return;const n=AC.currentTime,gap={mg:.07,rifle:.06,boom:.09,cash:.1}[k]||.04;if(n-(last[k]||0)<gap)return;last[k]=n;
 const noise=(d,f,v)=>{const b=AC.createBufferSource();b.buffer=NB;const q=AC.createBiquadFilter();q.type='lowpass';q.frequency.value=f;const g=AC.createGain();g.gain.setValueAtTime(v,n);g.gain.exponentialRampToValueAtTime(.001,n+d);b.connect(q).connect(g).connect(AC.destination);b.start(n,Math.random()*.5,d)};
 const tone=(a,b,d,v,ty,o=0)=>{const s=AC.createOscillator(),g=AC.createGain();s.type=ty;s.frequency.setValueAtTime(a,n+o);s.frequency.exponentialRampToValueAtTime(b,n+o+d);g.gain.setValueAtTime(v,n+o);g.gain.exponentialRampToValueAtTime(.001,n+o+d);s.connect(g).connect(AC.destination);s.start(n+o);s.stop(n+o+d)};
 ({rifle(){noise(.07,2600,.09)},mg(){noise(.045,1900,.07)},sniper(){noise(.22,3600,.17)},thump(){tone(150,55,.14,.16,'sine')},boom(){noise(.4,520,.32);tone(90,35,.3,.18,'sine')},
  build(){noise(.1,900,.2);tone(200,300,.1,.08,'square')},up(){tone(330,330,.08,.07,'square');tone(495,495,.12,.07,'square',.08)},cash(){tone(880,880,.05,.05,'square');tone(1320,1320,.09,.05,'square',.05)},
  no(){tone(130,100,.12,.08,'square')},horn(){tone(220,220,.16,.07,'sawtooth');tone(294,294,.28,.07,'sawtooth',.16)},hit(){noise(.3,300,.4)}}[k]||(()=>{}))();
}
let NB;function audioOn(){if(!AC){try{AC=new (window.AudioContext||window.webkitAudioContext)();NB=AC.createBuffer(1,AC.sampleRate,AC.sampleRate);const d=NB.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}catch(e){return}}if(AC.state!=='running')AC.resume()}
addEventListener('pointerup',audioOn);


/* ---------- drawing ---------- */
const cv=$('cv'),X=cv.getContext('2d');let dpr=1,ICON={};
const at2=(x,y,h)=>view.project(x,y,h);
const ringPath=(x,y,r)=>{X.beginPath();for(let i=0;i<=60;i++){const a=i/60*TAU,p=at2(x+Math.cos(a)*r,y+Math.sin(a)*r,3);i?X.lineTo(p[0],p[1]):X.moveTo(p[0],p[1])}};
function draw(ms){
 if(!G)return;view.render({time,tw:G.tw,en:G.en,falls,parts,tracers,shells,flash,shake},ms);
 X.setTransform(dpr,0,0,dpr,0,0);X.clearRect(0,0,cv.width,cv.height);if(paused)return;
 PADS.forEach((p,i)=>{if(G.tw.some(t=>t.pad===i))return;const on=sel&&sel.pad===i,q=at2(p[0],p[1],1),k=on?8:6;X.lineCap='round';for(const[c,w]of[['rgba(30,24,10,.45)',on?6:5],[on?'#ffe28a':'rgba(255,248,220,.9)',on?3.4:2.4]]){X.strokeStyle=c;X.lineWidth=w;X.beginPath();X.moveTo(q[0]-k,q[1]);X.lineTo(q[0]+k,q[1]);X.moveTo(q[0],q[1]-k);X.lineTo(q[0],q[1]+k);X.stroke()}if(on){X.strokeStyle='#ffe28a';X.lineWidth=2;ringPath(p[0],p[1],25);X.stroke()}});
 if(sel&&sel.t&&sel.t.s.range){const t=sel.t;ringPath(t.x,t.y,t.s.range);X.fillStyle='rgba(255,236,170,.1)';X.fill();X.strokeStyle='rgba(255,236,170,.85)';X.lineWidth=1.6;X.stroke();if(t.s.min){ringPath(t.x,t.y,t.s.min);X.strokeStyle='rgba(240,100,70,.85)';X.stroke()}}
 for(const t of G.tw){const q=at2(t.x,t.y+27,0);X.strokeStyle='rgba(25,20,8,.7)';X.lineWidth=2;X.fillStyle='#f6c84f';
  if(t.lv<4)for(let i=0;i<t.lv;i++){X.beginPath();X.arc(q[0]+(i-(t.lv-1)/2)*7,q[1],2.3,0,TAU);X.stroke();X.fill()}
  else{X.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,r=i%2?2.6:6;X.lineTo(q[0]+Math.cos(a)*r,q[1]+Math.sin(a)*r)}X.closePath();X.stroke();X.fill()}
  if(t.s.buff){ringPath(t.x,t.y,25);X.strokeStyle='rgba(246,200,79,.5)';X.lineWidth=1.4;X.stroke()}}
 for(const e of G.en)if(e.hp<e.max){const q=at2(e.x,e.y,e.e.air?view.HA+18:e.k==='boss'?42:e.e.r>9?28:31),w=e.k==='boss'?52:e.e.r>9?26:13,h=e.e.r>9?3.4:2.4;X.fillStyle='rgba(18,15,8,.7)';X.fillRect(q[0]-w/2-1,q[1]-1,w+2,h+2);X.fillStyle=e.hp/e.max>.4?'#b9d64e':'#f0693a';X.fillRect(q[0]-w/2,q[1],w*Math.max(0,e.hp/e.max),h)}
 X.textAlign='center';X.lineJoin='round';for(const p of pops){const q=p.big?[cv.width/dpr/2,cv.height/dpr*.42+(p.y-H/2)]:at2(p.x,p.y,22);X.globalAlpha=Math.min(1,p.l*2.5);X.font=(p.big?'800 21px':'700 13px')+' "Avenir Next Condensed","Roboto Condensed",sans-serif';X.lineWidth=p.big?4:3;X.strokeStyle='rgba(28,22,8,.8)';X.strokeText(p.s,q[0],q[1]);X.fillStyle='#ffe08a';X.fillText(p.s,q[0],q[1])}X.globalAlpha=1;
}
function fit(){const r=$('stage').getBoundingClientRect();if(!r.width||!r.height)return;dpr=Math.min(3,devicePixelRatio||1);cv.width=r.width*dpr;cv.height=r.height*dpr;view.fit(r.width,r.height)}


let sig='';
function hud(){$('cash').textContent='$'+Math.floor(G.cash).toLocaleString();$('life').textContent=G.life;$('wave').textContent=G.wave<=WIN&&!G.won?G.wave+'/'+WIN:G.wave;
 const b=earlyBonus(),h='Send wave '+(G.wave+1)+'<small>'+(b?'Early bonus +$'+b:G.wave?'Take your time, or go':'Place some troops first')+'</small>';if($('go')._h!==h)$('go').innerHTML=$('go')._h=h;
 const s=(sel?sel.t?'t'+sel.t.pad+sel.t.lv:'p'+sel.pad:'n'+G.wave)+Object.values(T).map(t=>+(G.cash>=t.cost)).join('')+(sel&&sel.t?G.cash>=upCost(sel.t):'');if(s!==sig){sig=s;panel()}}
function ui(){sig='';hud()}
function btn(cls,html,fn){const b=document.createElement('button');b.className=cls;b.innerHTML=html;b.onclick=fn;return b}
function panel(){
 const P=$('panel');P.innerHTML='';const row=document.createElement('div');row.className='row';
 if(sel&&sel.pad!=null){const pad=sel.pad;for(const k in T){const b=btn('unit'+(G.cash<T[k].cost?' no':''),'<img alt="" src="'+ICON[k]+'"><span>'+T[k].n+'</span><b>$'+T[k].cost+'</b>',()=>buy(pad,k));row.append(b)}P.append(row);return}
 if(sel&&sel.t){const t=sel.t,b=T[t.type],s=t.s,i=document.createElement('div');i.className='info';
  const st=s.inc&&!s.hq?'Earns $'+s.inc+' per wave':s.hq?'Earns $'+s.inc+', boosts nearby':Math.round(s.dmg)+' damage, '+s.rate.toFixed(1)+'/sec';
  i.innerHTML='<h3>'+(t.lv===4?b.br[t.br].n:b.n+' '+'I'.repeat(t.lv))+'</h3>'+st+'<br>'+(t.lv===4?b.br[t.br].d:b.desc);row.append(i);
  const c=upCost(t),no=G.cash<c?' no':'';
  if(t.lv<3){const n=stat(t.type,t.lv+1,0),m=(s.buff||1)*(1+meta.perk.dmg*.08);row.append(btn('opt'+no,'<strong>Upgrade</strong>'+(n.inc?'$'+n.inc+' per wave':Math.round(n.dmg*m)+' damage<br>more range')+'<br><b>$'+c+'</b>',()=>upgrade(t)))}
  else if(t.lv===3)b.br.forEach((q,k)=>row.append(btn('opt'+no,'<strong>'+q.n+'</strong>'+q.d+'<br><b>$'+c+'</b>',()=>upgrade(t,k))));
  row.append(btn('sell','Sell<br>$'+sellFor(t),()=>sell(t)));P.append(row);return}
 const g=waveOf(G.wave+1).map(q=>q.n+' '+(q.n===1&&q.t!=='grunt'&&q.t!=='boss'?E[q.t].n.slice(0,-1):E[q.t].n)).join(', '),air=waveOf(G.wave+1).some(q=>q.t==='heli'),arm=waveOf(G.wave+1).some(q=>E[q.t].ar>5);
 const d=document.createElement('div');d.className='nx';d.innerHTML='<p>Next: '+g+'</p><p>'+(air?'Mortars can’t hit choppers. ':'')+(arm?'Bring snipers or anti-tank for the armor.':air?'':'Tap a + to place troops. Tap troops to upgrade.')+'</p>';P.append(d);
}
cv.addEventListener('pointerdown',ev=>{if(paused||!G)return;const r=cv.getBoundingClientRect(),[x,y]=view.pick(ev.clientX-r.left,ev.clientY-r.top);
 let b=-1,bd=34;PADS.forEach((p,i)=>{const d=Math.hypot(p[0]-x,p[1]-y);if(d<bd){bd=d;b=i}});
 if(b<0)sel=null;else{const t=G.tw.find(t=>t.pad===b);sel=t?{t}:{pad:b}}ui()});
$('go').onclick=()=>{if(!paused)nextWave()};
$('speed').onclick=()=>{speed=speed%3+1;$('speed').textContent=speed+'×'};
const mutei=()=>$('snd').textContent=meta.mute?'🔇':'🔊';$('snd').onclick=()=>{meta.mute=+!meta.mute;mutei();store()};mutei();
$('menu').onclick=()=>home();
const medalsNow=()=>{const n=Math.max(0,G.wave-Object.keys(G.live).length);return n+Math.floor(n/10)*6};
function perks(box){
 const h=document.createElement('div');h.className='mh';h.innerHTML='<span>Permanent upgrades</span><span>'+meta.medals+' medals</span>';box.append(h);
 for(const k in PERK){const l=meta.perk[k],c=PCOST[l];box.append(btn('perk'+(c==null||meta.medals<c?' no':''),'<div><strong>'+PERK[k].n+' '+l+'/5</strong>'+PERK[k].d+'</div><b>'+(c==null?'Max':c+' medals')+'</b>',()=>{if(c==null||meta.medals<c)return snd('no');meta.medals-=c;meta.perk[k]++;snd('up');store();lastScreen()}))}
}
let lastScreen=()=>{};
function show(title,text,btns){paused=true;const o=$('ov'),y=o.scrollTop;o.innerHTML='';const b=document.createElement('div');b.className='box';b.innerHTML='<h1>'+title+'</h1><p>'+text+'</p>';for(const[t,f,a]of btns)b.append(btn('big'+(a?' alt':''),t,f));perks(b);o.append(b);o.classList.add('on');o.scrollTop=y}
function play(){$('ov').classList.remove('on');paused=false;restat();ui()}
function start(){newRun();play()}
function home(){lastScreen=home;const active=G&&!G.over&&(G.wave>0||G.tw.length);
 const b=active?[['Keep playing',play],['Retreat and collect '+medalsNow()+' medals',()=>end(false,true),1]]:[['Start',start]];
 show('Hold the Road','Stop the army before it reaches your base. Beat '+WIN+' waves to win. Every run earns medals, even the ones you lose.'+(meta.best?' Best so far: wave '+meta.best+'.':''),b)}
function end(win,quit){
 const w=win?WIN:medalsNow()&&Math.max(0,G.wave-Object.keys(G.live).length),got=win?0:medalsNow()-(G.paid||0)+0;
 meta.best=Math.max(meta.best,w||0);
 if(win){meta.won++;meta.medals+=30;takeSnap();snd('up');lastScreen=()=>end2(true,30,WIN);return lastScreen()}
 G.over=1;meta.medals+=got;snap=null;store();lastScreen=()=>end2(false,got,w||0,quit);lastScreen()}
function end2(win,got,w,quit){win?show('Road held','All '+WIN+' waves beaten, plus 30 medals. Keep going to see how long you last. It gets rough fast.',[['Keep going',play],['Retreat and collect '+medalsNow()+' more',()=>end(false,true),1]])
 :show(quit?'Fell back':'Base overrun','You cleared '+w+' waves and earned '+got+' medals.',[['Go again',start]])}

/* ---------- loop ---------- */
let lt=0;
function frame(t){const ms=t-lt,dt=Math.min(.05,(t-lt)/1000||0);lt=t;
 if(!paused&&G){for(let i=0;i<speed&&!paused;i++){time+=dt;update(dt);fx(dt)}hud()}
 draw(ms);requestAnimationFrame(frame)}
function boot(){
 try{view=makeView({ROAD,PADS,canvas:$('gl'),W,H})}catch(e){$('load').textContent='This needs 3D graphics, and they are not available in this viewer. Open the file in Safari.';console.error(e);return}
 ICON=view.icons(Object.keys(T));snap?newRun(snap):newRun();fit();new ResizeObserver(fit).observe($('stage'));draw(16);$('load').remove();home();requestAnimationFrame(frame)}
$('gl').addEventListener('webglcontextlost',e=>{e.preventDefault();store();location.reload()});
setTimeout(boot,60);

if(location.hash==='#t')window.HTR={ev:s=>eval(s)};
