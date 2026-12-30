import {makeView,WH} from './view.js';
let view;
const $=id=>document.getElementById(id),W=760,H=300,TAU=Math.PI*2,R=(a,b)=>a+Math.random()*(b-a);
const WALLX=[100,162,224],YD=(W-100)/100,CELLS=12,R5=v=>{const q=v<=50?5:v<=150?10:25;return Math.floor(v/q+.5)*q},CW=H/CELLS,cellY=c=>(c+.5)*CW,HOV=WH+60;
const WNAME=['Back wall','Middle wall','Front wall'],WCOST=[0,200,350],WHP=[0,520,1150,2300],WLN=['','Barrier','Concrete','Steel'],WUP=[0,250,525];
/* ---------- your elites ---------- */
const T={
 rifle:{n:'Rifle Squad',size:1,cost:70,dmg:3,rate:4,mag:30,rel:4,yd:30,air:1,desc:'Four soldiers for any small gap.',ev:['SEAL Team','6 elite soldiers instead of 4',s=>{s.rate=6;s.mag=45}]},
 mg:{n:'.50 Cal',size:2,cost:150,dmg:5,rate:8,mag:100,rel:6,yd:40,air:1,desc:'Mows down soldiers.',ev:['Minigun','Fires 50% faster, bigger magazine',s=>{s.rate=12;s.mag=150}]},
 mortar:{n:'Mortar',size:2,cost:175,dmg:60,rate:.5,mag:6,rel:4,yd:70,arc:1,splash:34,desc:'Drops shells on groups. No air.',ev:['Auto-Mortar','9 shells in the time of 6',s=>{s.rate=.75;s.mag=9}]},
 sniper:{n:'Sniper',size:2,cost:275,dmg:60,rate:.5,mag:5,rel:4,yd:90,air:1,pierce:1,desc:'Picks the toughest target.',ev:['Railgun','Goes through and hits a second enemy',s=>{s.rail=1}]},
 gren:{n:'Grenadier',size:2,cost:250,dmg:22,rate:3,mag:32,rel:6,yd:50,splash:20,desc:'Automatic grenades. No air.',ev:['Grenade Turret','Belt-fed, faster reload',s=>{s.rate=4.5;s.rel=4}]},
 jav:{n:'Javelin',size:2,cost:300,dmg:300,rate:1,mag:1,rel:8,yd:70,air:1,pierce:1,splash:14,big:1,desc:'One huge missile for armor and choppers.',ev:['Missile Turret','Loads itself, reload drops to 5 sec',s=>{s.rel=5}]},
 how:{n:'Howitzer',size:3,cost:300,dmg:300,rate:1,mag:1,rel:6,yd:100,arc:1,splash:42,big:1,desc:'Giant shell, reaches everything. No air.',ev:['Cluster Cannon','Each shell splits into 3 blasts',s=>{s.dmg*=.5;s.split=3}]},
 gat:{n:'Gatling',size:3,cost:400,dmg:8,rate:25,mag:200,rel:6,yd:60,air:1,aonly:1,pierce:1,airf:1,desc:'Shreds choppers. Can’t hit the ground.',ev:['Laser Cannon','Nonstop beam, never reloads',s=>{s.dmg*=171/200;s.rel=0;s.laser=1}]},
 tank:{n:'Abrams',size:4,cost:600,dmg:600,rate:1,mag:1,rel:2.5,yd:80,pierce:1,splash:22,big:1,desc:'Parked on the wall. No air.',ev:['Fortress Tank','Roof gunner handles foot soldiers',s=>{s.x2={dmg:10.6*1.38,every:.125,foot:1}}]},
 drone:{n:'Drones',size:2,cost:750,dmg:200,rate:1,mag:4,rel:6,yd:90,air:1,pierce:1,splash:17,big:1,desc:'Four attack drones.',ev:['Drone Swarm','6 drones, launching faster',s=>{s.rate=1.5;s.mag=6}]},
 himars:{n:'HIMARS',size:4,cost:825,dmg:500,rate:1.5,mag:6,rel:10,yd:100,arc:1,splash:48,big:1,desc:'6 rockets anywhere on the field. No air.',ev:['Cruise Missiles','One 4,500-damage missile at a time',s=>{s.dmg*=9;s.rate=1;s.mag=1;s.rel=13;s.splash=98}]},
 heli:{n:'Apache',size:4,cost:1175,dmg:40,rate:10,mag:120,rel:3,yd:90,air:1,pierce:1,desc:'Hovers over its own helipad.',ev:['AC-130','Circles the field with a huge cannon',s=>{s.x2={dmg:800*1.38,every:5}}]}
};
const MZ={rifle:[8,11],mg:[22,10],mortar:[6,17],sniper:[21,11],gren:[17,11],jav:[17,11],how:[32,27],gat:[21,24],tank:[40,25],drone:[6,32],himars:[15,32],heli:[46,HOV-WH-10]};
/* ---------- their army ---------- */
// yd/sec, health, damage per second at the wall. Score = health x speed x sqrt(damage), with one red troop = 1
const EN={grunt:['red troops',3.6,1.5,1],runner:['yellow bombers',6.8,4,2],truck:['troop trucks',7,4,8],heli:['choppers',12,7,15],tank:['tanks',2.8,9,25],heavy:['heavy tanks',2,14,35],boss:['war machines',1.8,20,50]};
const EX={grunt:{r:7,stop:[34,78],cd:1.1},runner:{r:6,stop:[3,3],boom:28},truck:{r:12,stop:[95,120],cd:.7},heli:{r:13,air:1,stop:[60,110],cd:.4},tank:{r:14,stop:[110,165],cd:2.4},heavy:{r:17,stop:[120,160],cd:2.2},boss:{r:21,stop:[130,130],cd:2}};
const E={},UNIT=10*3.6*Math.sqrt(1.5);for(const k in EN){const[n,v,d,sc]=EN[k],x=EX[k];E[k]={n,hp:Math.round((sc-(k==='truck'?2:0))*UNIT/(v*Math.sqrt(d))),sp:v*YD,ar:0,dmg:x.boom||d*x.cd,score:sc,...x}}
const PERK={cash:{n:'War chest',d:'+$40 starting cash'},dmg:{n:'Better ammo',d:'+8% damage for everyone'},pay:{n:'Hazard pay',d:'+6% cash from kills'},life:{n:'Thicker walls',d:'+12% wall health'}};
const PCOST=[6,12,20,32,48],WIN=100,SUP=[0,10,22,36,52,70],SUPC=[110,175,275,425,600];
const BUD=[8,10,13,16,20,25,30,37,46,56,65,74,86,97,110,124,141,157,172,184,196,207,220,237,259,286,318,351,385,417,447,477,509,546,591,642,699,760,823,886,948,1011,1073,1134,1198,1267,1344,1430,1525,1630,1745,1864,1991,2123,2259,2400,2545,2695,2848,3006,3169,3338,3514,3696,3893,4096,4315,4544,4786,5043,5308,5581,5860,6141,6428,6723,7031,7353,7685,8031,8387,8755,9134,9525,9932,10351,10775,11197,11600,11987,12346,12691,13029,13361,13695,14043,14394,14759,15132,15509,15901,16302,16713,17134,17571,18013,18465,18934,19409,19901,20399,20915,21444,21986,22541,23110,23692,24288,24899,25524,26173,26829,27510,28198,28912,29643,30392,31159,31944,32749,33573,34416,35291,36176,37094,38022,38985,39971,40980,42014,43073,44158,45268,46406,47585,48778,50014,51266,52562,53890,55251,56643,58070,59531,61044,62577,64146,65771,67436,69141,70868,72656,74487,76382,78303,80270,82306,84369,86505,88692,90932,93226,95575,97981,100445,102969,105579,108226,110964,113768,116640,119581,122594,125679,128869,132105,135451,138845,142354,145948,149629,153398,157259,161249,165299,169484,173732,178121,182617,187221],budget=w=>w<=200?BUD[w-1]:Math.round(BUD[199]*Math.pow(1.03,w-200));
const income=w=>Math.round(60+2.2*w);
const FROM={grunt:1,runner:3,truck:6,heli:10,tank:15,heavy:28,boss:40},CAP={grunt:130,runner:110,truck:45,heli:30,tank:45,heavy:30,boss:19};
// opening rounds, plus the first look at each new troop (that troop and a few reds, nothing else)
const SET={1:{grunt:8},2:{grunt:11},3:{runner:4,grunt:4},4:{grunt:16},5:{runner:9},6:{truck:2,grunt:6},7:{grunt:22,runner:4},8:{truck:4},9:{runner:16,grunt:8},10:{heli:2,grunt:12},11:{grunt:42},12:{truck:7,runner:6},13:{heli:4},14:{runner:34},15:{tank:2,grunt:15},16:{truck:12,grunt:20},17:{tank:5},28:{heavy:4,grunt:30},29:{runner:60,heli:8},30:{heavy:9},40:{boss:4,grunt:40},41:{truck:32,runner:30},42:{boss:9}};
const REC=[{grunt:1},{grunt:6,truck:1},{grunt:2,runner:4,heli:1},{runner:1},{truck:1},{heli:1},{tank:1,grunt:5},{tank:1},{heavy:1,runner:6},{heavy:1,tank:2},{boss:1,grunt:9},{boss:1,heavy:2},{heli:1,truck:2},{heli:1,tank:1},{boss:1,heli:2,runner:6},{truck:2,runner:5},{heavy:1,heli:2},{boss:1},{grunt:8,heavy:1},{tank:2,truck:3,grunt:7},{heavy:1},{runner:3,grunt:4},{boss:1,truck:5},{tank:1,runner:5}];
const memo={};let RSEED=1;
const units=n=>Object.values(n).reduce((a,b)=>a+b,0),pts=n=>Object.keys(n).reduce((a,k)=>a+n[k]*E[k].score,0),main=n=>Object.keys(n).sort((a,b)=>n[b]*E[b].score-n[a]*E[a].score)[0];
function pickRound(w){const S=budget(w),base=S<300?S:Math.min(900,300*Math.pow(S/300,.33));
 if(SET[w])return SET[w];
 let q=(w*7919+(w>100?RSEED:77)*104729)%2147483647;const rn=()=>(q=q*48271%2147483647)/2147483647;rn();rn();
 const past=[1,2,3,4,5,6].map(d=>w-d>0?waveOf(w-d):null).filter(Boolean),p=past[0].n;let best=null,bv=-1e9;
 REC.forEach((rc,id)=>{if(Object.keys(rc).some(k=>w<FROM[k]))return;const n={},k=base*(.45+rn()*.8)/pts(rc);let u=Math.min(k,120/units(rc));for(const t in rc)u=Math.min(u,CAP[t]/rc[t]);for(const t in rc)n[t]=Math.max(1,Math.round(rc[t]*u));
  const U=units(n),pu=units(p),gap=Math.abs(Math.log(U/pu)),mult=S/pts(n);let v=rn()*1.4+Math.min(1.1,gap)*2;
  if(main(n)===main(p))v-=3;for(const t in n)if(p[t])v-=.5;past.forEach((o,i)=>{if(o.id===id)v-=6-i*.6});
  const bm=Math.max(1,S/base);if(mult>bm*3.2)v-=4*Math.log(mult/bm/3.2)+1;if(mult<.9)v-=3;if(v>bv){bv=v;best=n;best_id=id}});
 pickRound.id=best_id;return best}
let best_id=-1;
function waveOf(w){const key=w>100?w+'/'+RSEED:w;if(memo[key])return memo[key];pickRound.id=-1;const n=pickRound(w),id=pickRound.id,S=budget(w)*(w===FROM[Object.keys(n)[0]]&&w>1?.75:1),K=Object.keys(E),tot=pts(n),U=units(n);
 const len=Math.min(19,6+U*.13+Math.min(5,w*.1)),at={grunt:0,runner:2,truck:1.5,heli:3,tank:.5,heavy:1,boss:1.5},one=Object.keys(n).length===1;
 const o=K.filter(k=>n[k]).map(k=>({t:k,n:n[k],gap:Math.min(k==='grunt'||k==='runner'?.8:2.6,len/n[k]),at:one?0:at[k]}));o.n=n;o.id=id;o.hp=Math.max(1,S/tot);o.tot=tot;return memo[key]=o}
/* ---------- state ---------- */
const KEY='holdtheroad5';
let meta={medals:0,best:0,perk:{cash:0,dmg:0,pay:0,life:0},mute:0,won:0},G=null,sel=null,speed=1,paused=true,time=0,G_t=0;
let parts=[],tracers=[],pops=[],shells=[],fires=[],falls=[],flash={x:0,y:0,i:0},shake=0,snap=null;
try{const s=JSON.parse(localStorage.getItem(KEY)),o=JSON.parse(localStorage.getItem('holdtheroad4')||localStorage.getItem('holdtheroad3')||localStorage.getItem('holdtheroad2')||localStorage.getItem('holdtheroad1'));if(s&&s.meta){meta=Object.assign(meta,s.meta);snap=s.run}else if(o&&o.meta){meta=Object.assign(meta,o.meta,{best:0,won:0})}}catch(e){}
function store(){try{localStorage.setItem(KEY,JSON.stringify({meta,run:snap}))}catch(e){}}
const wmax=l=>Math.round(WHP[l]*(1+meta.perk.life*.12));
function takeSnap(){snap={seed:RSEED,wave:G.wave,cash:G.cash,kills:G.kills,won:G.won,sup:G.sup,w:G.w.map(w=>w&&[w.lv,w.hp]),tw:G.tw.map(t=>[t.wall,t.cell,t.type,t.lv,t.br,t.spent])};store()}
function mk(wall,cell,type,lv,br,spent){return{wall,cell,type,size:T[type].size,lv,br,spent,x:WALLX[wall]-2,y:(cell+T[type].size/2)*CW,cd:R(0,.4),ang:0,rec:0,s:null,ph:R(0,6)}}
const takenBy=(w,c)=>G.tw.find(t=>t.wall===w&&c>=t.cell&&c<t.cell+t.size);
function fitAt(w,c,n){let b=-1,bd=99;for(let a=0;a+n<=CELLS;a++){let ok=1;for(let k=a;k<a+n;k++)if(takenBy(w,k))ok=0;const d=Math.abs(a+(n-1)/2-c);if(ok&&d<bd){bd=d;b=a}}return b}
function newRun(f){RSEED=f&&f.seed||1+Math.floor(Math.random()*99999);G={next:-1,wave:0,cash:300+meta.perk.cash*40,kills:0,won:0,sup:0,w:[{lv:1,hp:wmax(1),fl:0},null,null],tw:[],en:[],q:[],live:{},over:0};
 if(f){Object.assign(G,{wave:f.wave,cash:f.cash,kills:f.kills,won:f.won,sup:f.sup,hold:f.wave>0?1:0});G.w=f.w.map(w=>w&&{lv:w[0],hp:w[1],fl:0});G.tw=f.tw.map(a=>mk(...a))}
 parts=[];tracers=[];pops=[];shells=[];fires=[];falls=[];sel=null;view.clear();view.resetRuins();restat();takeSnap();ui()}
function stat(type,lv){const b=T[type],s={dmg:b.dmg,rate:b.rate,mag:b.mag,rel:b.rel,range:b.yd*YD,splash:b.splash||0,air:b.air,pierce:b.pierce};if(lv>1)s.dmg*=1.15;if(lv>2)s.dmg*=1.2;if(lv===4)b.ev[2](s);s.n=Math.max(1,Math.ceil(s.rate/9));return s}
function restat(){for(const t of G.tw){t.s=stat(t.type,t.lv,t.br);t.s.dmg*=1+meta.perk.dmg*.08}}
const upCost=t=>R5(T[t.type].cost*[0,.12,.15,.25,9][t.lv]),sellFor=t=>R5(t.spent*.7);
const busy=()=>G.en.length||G.q.length;
const repCost=i=>{const w=G.w[i];const m=w?(wmax(w.lv)-w.hp)*[0,.18,.12,.08][w.lv]:0;return m>1?Math.max(5,R5(m)):0},repAll=()=>repCost(0)+repCost(1)+repCost(2);
const save=()=>{if(!G.wave&&!busy())takeSnap()};
function pay(c){if(G.cash<c){snd('no');return false}G.cash-=c;return true}
function buy(w,c,type){const n=T[type].size,a=fitAt(w,c,n);if(!G.w[w]||a<0){snd('no');return}if(!pay(T[type].cost))return;const t=mk(w,a,type,1,0,T[type].cost);G.tw.push(t);restat();sel={t};snd('build');dust(t.x,t.y,WH);save();ui()}
function upgrade(t){const c=upCost(t);if(t.lv>3||!pay(c))return;t.spent+=c;t.lv++;t.mag=null;restat();snd('up');dust(t.x,t.y,WH);save();ui()}
function sell(t){G.cash+=sellFor(t);pop(t.x,t.y,'+$'+sellFor(t),WH+20);G.tw=G.tw.filter(x=>x!==t);sel=null;snd('cash');save();ui()}
function buildWall(i){if(G.w[i]||!pay(WCOST[i]))return;G.w[i]={lv:G.w[0].lv,hp:wmax(G.w[0].lv),fl:0};for(let k=0;k<6;k++)dust(WALLX[i],25+k*50,4);snd('build');snd('boom');sel={wall:i};save();ui()}
function upWall(){const l=G.w[0].lv;if(l>2||!pay(WUP[l]))return;G.w.forEach((w,i)=>{if(!w)return;const f=w.hp/wmax(l);w.lv=l+1;w.hp=wmax(l+1)*Math.max(f,.5);for(let k=0;k<6;k++)dust(WALLX[i],25+k*50,6)});snd('up');save();ui()}
function repair(l){let any=0;for(const i of l){let c=repCost(i);if(!c)continue;const w=G.w[i];if(c>G.cash){const f=G.cash/c;w.hp+=(wmax(w.lv)-w.hp)*f;G.cash=0}else{G.cash-=c;w.hp=wmax(w.lv)}any=1}snd(any?'build':'no');save();ui()}
function supply(){if(G.sup>4||!pay(SUPC[G.sup]))return;G.sup++;snd('up');pop(30,H*.8,'Supply line '+G.sup,24);save();ui()}
function nextWave(){if(G.over)return;takeSnap();G.wave++;G.next=-1;const w=G.wave;let n=0;
 for(const g of waveOf(w))for(let i=0;i<g.n;i++){G.q.push({t:g.t,at:G_t+g.at+i*g.gap,w,pv:income(w)*.5*E[g.t].score/waveOf(w).tot});n++}G.live[w]=n;pop(0,0,(w>=40&&w%10===0?'War machines! ':'')+'Wave '+w,0,1);snd('horn');sig=''}
function spawn(q,x,y){const e=E[q.t],hp=e.hp*waveOf(q.w).hp,veh=e.r>9&&!e.air,ln=Math.floor(R(0,3));
 const o={k:q.t,e,w:q.w,pv:q.pv||0,hp,max:hp,x:x||W+R(45,75),y:y!=null?y:veh?[.22,.5,.78][ln]*H:R(20,H-20),ln:veh?ln:-1,a:Math.PI,d:R(0,20),ph:R(0,6),slow:0,fl:0,stop:R(...e.stop),acd:R(.2,1),mov:1};G.en.push(o);return o}
function gone(e){G.live[e.w]--;if(G.live[e.w]<=0){delete G.live[e.w];cleared(e.w)}}
function cleared(w){if(G.over)return;let c=Math.round(income(w)*.5)+SUP[G.sup];for(const t of G.tw)c+=t.s.inc||0;G.cash+=c;pop(0,0,'+$'+c+' wave pay',0,1);snd('cash');for(const q of G.w)if(q)q.hp=Math.min(wmax(q.lv),q.hp+wmax(q.lv)*.08);
 if(w===WIN&&!G.won){G.won=1;return end(true)}save();ui()}
function kill(e,t,free){if(e.dead)return;e.dead=1;e.ft=e.ft0=e.e.r<9?1.5:e.k==='heli'?.8:3;e.fl=0;const air=e.e.air;
 if(!free){G.kills++;const p=e.pv*(1+meta.perk.pay*.06);G.cash+=p;if(p>=1)pop(e.x,e.y,'+$'+Math.round(p),air?view.HA+10:22)}
 if(!free||e.e.r>9)falls.push(e);
 if(e.e.r>9){boom(e.x,e.y,e.k==='boss'?70:32,air?view.HA:6);if(!air)view.scorch(e.x,e.y,e.e.r*1.3);snd('boom');shake=Math.max(shake,e.k==='boss'?12:3)}
 else for(let i=0;i<3;i++)puff(e.x+R(-4,4),e.y+R(-4,4),2,{r:4,r2:13,l:.7,c:'#a08a68',a:.45,vh:7});gone(e)}
function hurt(e,d,t){if(e.dead)return;const s=t.s,ar=s.pierce?0:e.e.ar*(s.cone?.35:1);d*=ar?.5:1;e.hp-=d;e.fl=.08;if(s.slow)e.slow=1;if(e.hp<=0)kill(e,t)}
function blast(x,y,r,d,t,h){for(const e of G.en){if(!!e.e.air!==(h>30))continue;const q=Math.hypot(e.x-x,e.y-y)-e.e.r*.5;if(q<r)hurt(e,d*(q<r*.5?1:.65),t)}}
function hitWall(i,d,x,y,big){const w=G.w[i];if(!w||G.over)return;w.hp-=d;w.fl=.12;
 if(w.hp<=0){w.hp=0;for(let k=0;k<8;k++)boom(WALLX[i]+R(-12,12),18+k*38,R(24,38),R(4,24));shake=14;snd('boom');snd('hit');
  if(i===0)return end(false);
  let back=0;for(const t of G.tw)if(t.wall===i)back+=Math.floor(t.spent*.9);G.tw=G.tw.filter(t=>t.wall!==i);G.cash+=back;G.w[i]=null;view.ruin(i);sel=null;pop(0,0,WNAME[i]+' is down!'+(back?'  +$'+back+' back from your troops':''),0,1);ui()}}
const wallFor=e=>{if(e.e.air)return 0;for(let i=2;i>0;i--)if(G.w[i]&&e.x>WALLX[i]+8)return i;return 0};

function update(dt){G_t+=dt;
 for(let i=G.q.length;i--;)if(G.q[i].at<=G_t){spawn(G.q[i]);G.q.splice(i,1)}
 for(const e of G.en){if(e.dead)continue;if(e.slow>0)e.slow-=dt;e.fl-=dt;const i=wallFor(e),wx=WALLX[i]+31,dist=e.x-wx;let go=dist>e.stop;
  if(e.ln>=0&&go)for(const o of G.en)if(o!==e&&!o.dead&&o.ln===e.ln&&e.x>o.x&&e.x-o.x<(e.k==='boss'||o.k==='boss'?96:62)){go=!!o.mov&&e.e.sp<=o.e.sp;break}
  e.mov=go?1:0;
  if(go){const v=e.e.sp*(e.slow>0?.6:1)*dt;e.x-=v;e.d+=v;if(e.e.r<9){const s=Math.sin(e.d*.05+e.ph)*.22;e.y=Math.min(H-14,Math.max(14,e.y+s*v));e.a=Math.PI-s*.8}}
  if(dist>e.stop+(e.ln>=0?75:4))continue;
  if(e.k==='runner'){if(dist<=e.stop+1){boom(e.x-3,e.y,26,8);snd('boom');shake=Math.max(shake,3);hitWall(i,e.e.dmg);kill(e,null,1)}continue}
  if(e.k==='truck'&&!e.un&&!go){e.un=1;const n=2;G.live[e.w]+=n;for(let k=0;k<n;k++)spawn({t:'grunt',w:e.w},e.x+R(8,24),Math.max(14,Math.min(H-14,e.y+(k%2?1:-1)*R(12,24))));dust(e.x+10,e.y,3)}
  e.acd-=dt;if(e.acd<=0&&e.x<W-8){e.acd+=e.e.cd*R(.85,1.15);const big=e.k==='tank'||e.k==='heavy'||e.k==='boss',h0=e.e.air?view.HA-4:big?(e.k==='boss'?35:23):11,ml=big?(e.k==='boss'?61:38):e.e.air?27:10,ty=e.y+R(-16,16),hh=R(8,WH);
   tracers.push({x:e.x-ml,y:e.y,h:h0,X:wx,Y:ty,H:hh,l:big?.12:.07,w:big?3:1.1});puff(e.x-ml,e.y,h0,{r:big?30:9,r2:big?42:12,l:.08,c:'#ffb95a',a:1,add:1});
   if(big){boom(wx,ty,e.k==='boss'?34:20,hh);snd('thump')}else if(Math.random()<.5)puff(wx,ty,hh,{r:3,r2:11,l:.5,c:'#b8a888',a:.5,vh:5});snd(big?'boom':'rifle');hitWall(i,e.e.dmg)}
 }
 G.en=G.en.filter(e=>!e.dead);if(G.over)return;
 for(const w of G.w)if(w)w.fl-=dt;
 G.w.forEach((w,i)=>{if(!w)return;const f=w.hp/wmax(w.lv);if(f<.55&&Math.random()<dt*(f<.28?16:6))puff(WALLX[i]+R(-6,20),R(15,H-15),R(6,WH),{r:7,r2:R(24,40),l:1.7,c:'#3a342e',a:.4,vh:24});if(f<.28&&Math.random()<dt*22)puff(WALLX[i]+R(6,20),[60,140,230][i]+R(-14,14),R(10,24),{r:R(9,15),r2:4,l:.6,c:'#ff7a22',a:.85,vh:26,add:1})});
 if(G.wave>0&&!G.hold&&!(G.wave===WIN&&!G.won)&&G.en.length+G.q.length<=1){if(G.next<0)G.next=1.2;else if((G.next-=dt)<=0)nextWave()}else G.next=-1;
 for(const t of G.tw){t.rec=Math.max(0,t.rec-dt*6);const s=t.s;t.cd-=dt;if(t.mag==null)t.mag=s.mag;
  const plane=t.type==='heli'&&t.lv===4;
  if(plane){const a=time*.4+t.ph;t.hx=W*.54+Math.cos(a)*150;t.hy=H*.42+Math.sin(a)*100;t.hd=Math.atan2(Math.cos(a)*100,-Math.sin(a)*150)}else if(t.type==='heli'){t.hx=t.x+8+Math.sin(time*.9+t.ph)*6;t.hy=t.y+Math.cos(time*.7+t.ph)*8}
  let best=null,bv=-1e9,foot=null,fv=-1e9,sec=null,sv=-1;
  for(const e of G.en){if(e.dead||(e.e.air&&!s.air)||(!e.e.air&&T[t.type].aonly)||e.x>W+6)continue;const d=Math.hypot(e.x-t.x,e.y-t.y);if(d>s.range+e.e.r)continue;
   const near=-e.x-Math.abs(e.y-t.y)*.3,v=t.type==='sniper'?e.hp:T[t.type].big?near+(e.e.r>9?1e4:0):T[t.type].airf?near+(e.e.air?1e4:0):t.type==='mg'||t.type==='rifle'?near-(e.e.ar?1e4:0):near;
   if(v>bv){bv=v;best=e}if(s.x2){if(e.e.r<9&&near>fv){fv=near;foot=e}if(e.hp>sv){sv=e.hp;sec=e}}}
  const mz=MZ[t.type],bx=t.hx||t.x,by=t.hy||t.y,h=plane?HOV+70:WH+mz[1];
  if(s.x2){t.cd2=(t.cd2||0)-dt;const e=s.x2.foot?foot:sec;if(e&&t.cd2<=0){t.cd2=s.x2.every;const eh=e.e.air?view.HA:5;tracers.push({x:bx,y:by,h:h+3,X:e.x,Y:e.y,H:eh,l:s.x2.foot?.05:.16,w:s.x2.foot?1:4});snd(s.x2.foot?'mg':'boom');if(s.x2.foot)hurt(e,s.x2.dmg,t);else{boom(e.x,e.y,34,eh);blast(e.x,e.y,26,s.x2.dmg,t,e.e.air?view.HA:0)}}}
  if(t.cd<=0&&!best&&t.mag<s.mag){t.mag=s.mag;t.cd=s.rel}
  if(!best){t.ang*=1-dt;continue}t.ang=Math.atan2(best.y-by,best.x-bx);
  for(let g=0;g<4&&t.cd<=0&&best&&!best.dead;g++){
   t.cd=Math.max(t.cd,-dt)+s.n/s.rate;t.mag-=s.n;if(t.mag<=0){t.mag=s.mag;t.cd+=s.rel}t.rec=1;
   const c=Math.cos(t.ang),n=Math.sin(t.ang),mx=bx+c*mz[0],my=by+n*mz[0],eh=best.e.air?view.HA:best.e.r>9?15:8,D=s.dmg*s.n;
   if(T[t.type].arc){const f=t.type==='mortar'?1.1:1,lead=best.mov?best.e.sp*f*(best.slow>0?.6:1):0;for(let k=0;k<(s.split||1);k++)shells.push({x0:mx,y0:my,x1:best.x-lead+(s.split?(k-1)*26:0),y1:best.y+(s.split?[0,18,-18][k]:0),t:0,f,tw:t,s});snd(t.type==='himars'?'rocket':'thump');puff(mx,my,h,{r:T[t.type].big?18:8,r2:24,l:.1,c:'#ffb04a',a:1,add:1});puff(mx,my,h,{r:6,r2:T[t.type].big?34:16,l:1,c:'#b5ac9a',a:.45,vh:10});continue}
   const heavy=s.splash>0||t.type==='sniper';
   tracers.push({x:mx,y:my,h,X:best.x+R(-2,2),Y:best.y+R(-2,2),H:eh,l:s.laser?.06:heavy?.13:.05,w:s.laser?4:s.rail?4:heavy?2.2:1});if(!s.laser){puff(mx,my,h,{r:T[t.type].big?16:6,r2:T[t.type].big?24:8,l:.06,c:'#ffc45a',a:1,add:1});if(T[t.type].big)puff(mx,my,h,{r:5,r2:22,l:.8,c:'#b5ac98',a:.4,vh:6})}else puff(best.x,best.y,eh,{r:10,r2:3,l:.12,c:'#ff6a4a',a:1,add:1});
   snd({rifle:'rifle',mg:'mg',sniper:'sniper',gren:'thump',jav:'rocket',gat:s.laser?'fire':'mg',tank:'boom',drone:'rocket',heli:'mg'}[t.type]);
   if(s.splash){boom(best.x,best.y,s.splash*.9,eh-2);snd('boom');blast(best.x,best.y,s.splash,D,t,best.e.air?view.HA:0)}
   else{const hit=best;hurt(hit,D,t);if(s.rail){let q=null,qd=1e9;for(const e of G.en){if(e===hit||e.dead||e.x<hit.x-5)continue;const w=Math.hypot(e.x-hit.x,(e.y-hit.y)*2);if(w<qd){qd=w;q=e}}if(q&&qd<180){tracers.push({x:hit.x,y:hit.y,h:eh,X:q.x,Y:q.y,H:q.e.air?view.HA:5,l:.13,w:4});hurt(q,D*.5,t)}}}
  }}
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
const quad=(i,h)=>{X.beginPath();[[-27,6],[27,6],[27,H-6],[-27,H-6]].forEach(([a,b],k)=>{const q=P2(WALLX[i]+a,b,h);k?X.lineTo(...q):X.moveTo(...q)});X.closePath()};
const barAt=i=>P2(WALLX[i],-6,WH+36);
function draw(ms){if(!G)return;view.render({time,tw:G.tw,walls:G.w,en:G.en,falls,parts,tracers,shells,flash,shake},ms);
 X.setTransform(dpr,0,0,dpr,0,0);X.clearRect(0,0,cw,ch);if(paused)return;X.lineCap=X.lineJoin='round';X.textAlign='center';
 for(let i=0;i<3;i++){const w=G.w[i];if(!w){if(i===2&&!G.w[1]&&!(sel&&sel.wall===2))continue;const on=sel&&sel.wall===i,ok=G.cash>=WCOST[i];quad(i,1);X.fillStyle=on?'rgba(255,226,138,.2)':'rgba(255,248,220,.07)';X.fill();X.setLineDash([7,7]);X.strokeStyle=on?'#ffe28a':ok?'rgba(255,248,220,.85)':'rgba(255,248,220,.4)';X.lineWidth=2;X.stroke();X.setLineDash([]);const q=P2(WALLX[i],H/2,2);plus([q[0],q[1]-22],on);txt('Wall',q[0],q[1]+4,14,'#fff8dc');txt('$'+WCOST[i],q[0],q[1]+21,15,ok?'#ffe08a':'#cfc8ac');continue}
  if(sel&&sel.wall===i){quad(i,WH);X.strokeStyle='#ffe28a';X.lineWidth=2.5;X.stroke()}
  for(let c=0;c<CELLS;c++){if(takenBy(i,c))continue;const on=sel&&sel.slot&&sel.slot[0]===i&&sel.slot[1]===c,y=c*CW;X.beginPath();[[-19,1.5],[21,1.5],[21,CW-1.5],[-19,CW-1.5]].forEach(([a,b],k)=>{const q=P2(WALLX[i]-3+a,y+b,WH+1);k?X.lineTo(...q):X.moveTo(...q)});X.closePath();X.fillStyle=on?'rgba(255,226,138,.55)':'rgba(255,248,220,.1)';X.fill();X.strokeStyle=on?'#ffe28a':'rgba(255,248,220,.5)';X.lineWidth=on?2.4:1.2;X.stroke()}
  const q=barAt(i),f=w.hp/wmax(w.lv);X.fillStyle='rgba(18,15,8,.75)';X.fillRect(q[0]-27,q[1]-4,54,9);X.fillStyle=w.fl>0?'#fff':f>.5?'#b9d64e':f>.25?'#f2c14b':'#f0693a';X.fillRect(q[0]-25.5,q[1]-2.5,51*f,6)}
 if(sel&&sel.t){const t=sel.t;for(const[r,c]of[[t.s.range,'rgba(255,236,170,.85)'],[t.s.min,'rgba(240,100,70,.85)']])if(r){X.beginPath();for(let i=0;i<=40;i++){const a=-Math.PI/2+i/40*Math.PI,q=P2(t.x+Math.cos(a)*r,t.y+Math.sin(a)*r,3);i?X.lineTo(...q):X.moveTo(...q)}if(r===t.s.range){X.fillStyle='rgba(255,236,170,.08)';X.fill()}X.strokeStyle=c;X.lineWidth=1.6;X.stroke()}}
 for(const t of G.tw){const q=P2(t.x-20,t.y+Math.min(15,t.size*CW/2-2),WH-1),on=sel&&sel.t===t;X.strokeStyle='rgba(25,20,8,.7)';X.lineWidth=2;X.fillStyle=on?'#fff':'#f6c84f';if(t.lv<4)for(let i=0;i<t.lv;i++){X.beginPath();X.arc(q[0]+(i-(t.lv-1)/2)*6.5,q[1],2.1,0,TAU);X.stroke();X.fill()}else{X.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,r=i%2?2.4:5.4;X.lineTo(q[0]+Math.cos(a)*r,q[1]+Math.sin(a)*r)}X.closePath();X.stroke();X.fill()}}
 for(const e of G.en)if(e.hp<e.max){const q=P2(e.x,e.y,e.e.air?view.HA+30:e.k==='boss'?68:e.e.r>9?40:23),w=e.k==='boss'?52:e.e.r>9?32:12,h=e.e.r>9?3.4:2.2;X.fillStyle='rgba(18,15,8,.7)';X.fillRect(q[0]-w/2-1,q[1]-1,w+2,h+2);X.fillStyle=e.hp/e.max>.4?'#ffb05a':'#f0693a';X.fillRect(q[0]-w/2,q[1],w*Math.max(0,e.hp/e.max),h)}
 for(const p of pops){X.globalAlpha=Math.min(1,p.l*2.5);const q=p.big?[cw*.6,ch*.36-p.r]:P2(p.x,p.y,p.h+p.r);txt(p.s,q[0],q[1],p.big?22:13,'#ffe08a',p.big?800:700)}X.globalAlpha=1}
let rot=0,VW=1,VH=1;function fit(){VW=innerWidth;VH=innerHeight;
 // the home screen app on iPhone can report a height that is too short, so trust the real screen there
 if(navigator.standalone||matchMedia('(display-mode: standalone)').matches){const a=Math.min(screen.width,screen.height),b=Math.max(screen.width,screen.height),land=VW>VH;VW=land?b:a;VH=land?a:b}
 rot=VH>VW;const a=$('app');a.classList.toggle('rot',!!rot);a.style.width=(rot?VH:VW)+'px';a.style.height=(rot?VW:VH)+'px';a.style.transform=rot?'translateX('+VW+'px) rotate(90deg)':'';
 const s=$('stage');cw=s.clientWidth;ch=s.clientHeight;if(!cw||!ch)return;dpr=Math.min(3,devicePixelRatio||1);cv.width=cw*dpr;cv.height=ch*dpr;view.fit(cw,ch)}
/* ---------- interface ---------- */
let sig='';
function hud(){$('cash').textContent='$'+Math.floor(G.cash).toLocaleString();$('wave').textContent='Wave '+(G.wave<=WIN&&!G.won?G.wave+'/'+WIN:G.wave);
 const c=v=>+(G.cash>=v);$('go').style.display=G.wave&&!G.hold?'none':'';const gh='Start wave '+(G.wave+1)+'<small>Waves keep coming</small>';if($('go')._h!==gh)$('go').innerHTML=$('go')._h=gh;let s;if(!sel)s='n'+G.wave+G.sup+c(SUPC[G.sup])+Math.ceil(repAll()/5)+G.w[0].lv+c(WUP[G.w[0].lv]);else if(sel.t)s='t'+sel.t.pad+sel.t.lv+c(upCost(sel.t));else if(sel.wall!=null){const w=G.w[sel.wall];s='w'+sel.wall+(w?w.lv+'|'+Math.ceil(w.hp)+c(WUP[w.lv]):c(WCOST[sel.wall]))}else s='s'+sel.slot+Math.floor(G.cash)+Object.values(T).map(t=>c(t.cost)).join('');if(s!==sig){sig=s;panel()}}
function ui(){sig='';hud()}
function btn(cls,html,fn){const b=document.createElement('button');b.className=cls;b.innerHTML=html;b.onclick=fn;return b}
function info(h,t){const d=document.createElement('div');d.className='info';d.innerHTML='<h3>'+h+'</h3>'+t;return d}
const no=c=>G.cash<c?' no':'';
function stats(k,name,s){const b=T[k],cl=x=>Math.max(1,Math.min(10,Math.round(x)));side(name,[['Damage',cl(1+1.18*Math.log2(s.dmg/3))],['Range',cl(s.range/YD/10)],['Fire rate',cl(2+2.4*Math.log2(s.rate))],['Cooldown',cl(s.rel),1],['Space',[0,1,4,7,10][b.size],1]],b.aonly?'Air only':b.air?'Ground + air':'Ground only')}
function side(name,rows,hits){$('side').innerHTML='<h3>'+name+'</h3><p>Hits <b>'+hits+'</b></p>'+rows.map(([l,n,bad])=>{const h=Math.round((bad?10-n:n-1)/9*120);return '<div class="sr"><span>'+l+'</span><div class="sl" style="--c:hsl('+h+' 78% 48%)">'+Array.from({length:10},(_,i)=>'<i'+(i<n?' class="f"':'')+'></i>').join('')+'</div><b>'+n+'</b></div>'}).join('');$('side').style.display='block'}
let lastPick='rifle';
function panel(){$('side').style.display='none';$('buy').style.display='none';const P=$('panel'),sl=P.scrollLeft,was=P._k,k0=sel&&sel.slot?'s':'';P._k=k0;P.innerHTML='';if(k0&&was)requestAnimationFrame(()=>{P.scrollLeft=sl});
 if(sel&&sel.slot){if(!sel.pick)sel.pick=lastPick;const[w,c]=sel.slot;for(const k in T){const b=T[k],room=fitAt(w,c,b.size)>=0;P.append(btn('unit'+(room?no(b.cost):' no')+(sel.pick===k?' on':''),'<img alt="" src="'+ICON[k]+'"><span>'+b.n+'<b>$'+b.cost+'</b><i>'+(room?b.size+(b.size>1?' spaces':' space'):'No room')+'</i></span>',()=>{lastPick=sel.pick=k;ui()}))}{const k=sel.pick,b=T[k],room=fitAt(w,c,b.size)>=0,B=$('buy');stats(k,b.n,stat(k,1));B.style.display='block';B.className=room&&G.cash>=b.cost?'':'no';B.innerHTML=room?(G.cash>=b.cost?'Buy<small>$'+b.cost+'</small>':'Buy<small>Need $'+(b.cost-Math.floor(G.cash))+' more</small>'):'No room<small>Pick a smaller one</small>';B.onclick=()=>buy(w,c,k)}return}
 if(sel&&sel.t){const t=sel.t,b=T[t.type],s=t.s,cl=x=>Math.max(1,Math.min(10,Math.round(x))),c=upCost(t);
  P.append(info(t.lv===4?b.ev[0]:b.n+(t.lv>1?' +'+(t.lv-1):''),(t.lv===4?b.ev[1]:b.desc)));
  stats(t.type,t.lv===4?b.ev[0]:b.n,s);
  if(t.lv<3)P.append(btn('opt'+no(c),'<strong>Upgrade <b>$'+c+'</b></strong>+'+(t.lv===1?15:20)+'% damage',()=>upgrade(t)));
  else if(t.lv===3)P.append(btn('opt'+no(c),'<strong>'+b.ev[0]+' <b>$'+c+'</b></strong>'+b.ev[1],()=>upgrade(t)));
  P.append(btn('sell','Sell<small>+$'+sellFor(t)+'</small>',()=>sell(t)));return}
 if(sel&&sel.wall!=null){const i=sel.wall,w=G.w[i];if(!w){P.append(info(WNAME[i],'12 more spaces for troops, closer to the fight. The enemy has to break it first.'),btn('opt'+no(WCOST[i]),'<strong>Build wall <b>$'+WCOST[i]+'</b></strong>'+wmax(G.w[0].lv)+' health',()=>buildWall(i)));return}
  P.append(info(WNAME[i],WLN[w.lv]+'<br>'+Math.ceil(w.hp)+' / '+wmax(w.lv)+' health'));if(w.lv<3)P.append(btn('opt'+no(WUP[w.lv]),'<strong>'+WLN[w.lv+1]+' <b>$'+WUP[w.lv]+'</b></strong>'+'All walls: '+wmax(w.lv+1)+' health',()=>upWall()));const c=repCost(i);P.append(btn('opt'+(c?'':' no'),'<strong>Repair <b>'+(c?'$'+c:'')+'</b></strong>'+(c?'Back to full health':'No damage'),()=>repair([i])));return}
 const wv=waveOf(G.wave+1),has=k=>wv.some(q=>q.t===k);P.append(info('Next'+(wv.hp>=1.05?' (health ×'+wv.hp.toFixed(1)+')':'')+': '+wv.map(q=>q.n+' '+(q.n===1?E[q.t].n.replace(/s$/,''):E[q.t].n)).join(', '),has('boss')?'The big one. Everything you have, on it.':has('heli')?'Choppers! You need something that hits air.':has('tank')?'Slow, but it takes a lot of hits.':has('truck')?'Stop trucks before they unload.':has('runner')?'Bombers blow up on your wall.':'Tap a spot on the wall to place troops.'));
 const c=repAll();if(c)P.append(btn('opt sm','<strong>Repair <b>$'+c+'</b></strong>All walls',()=>repair([0,1,2])));
 if(G.w[0].lv<3){const l=G.w[0].lv;P.append(btn('opt sm'+no(WUP[l]),'<strong>Walls <b>$'+WUP[l]+'</b></strong>'+WLN[l+1]+', '+wmax(l+1),()=>upWall()))}
 if(G.sup<5)P.append(btn('opt sm'+no(SUPC[G.sup]),'<strong>Supply <b>$'+SUPC[G.sup]+'</b></strong>+$'+SUP[G.sup+1]+' a wave'+(G.sup?', now $'+SUP[G.sup]:''),supply))}
cv.addEventListener('pointerdown',ev=>{if(paused||!G)return;const x=rot?ev.clientY:ev.clientX,y=rot?VW-ev.clientX:ev.clientY;let b=null,bd=27;
 for(const t of G.tw){for(const h of t.type==='heli'&&t.lv<4?[WH+4,HOV]:[WH+9]){const q=P2(t.x,t.y,h),d=Math.max(0,Math.hypot(q[0]-x,q[1]-y)-(t.size-1)*11);if(d<bd){bd=d;b={t}}}}
 for(let i=0;i<3;i++)if(G.w[i])for(let c=0;c<CELLS;c++){if(takenBy(i,c))continue;const q=P2(WALLX[i]-3,cellY(c),WH+1),d=Math.hypot(q[0]-x,q[1]-y);if(d<bd){bd=d;b={slot:[i,c]}}}
 for(let i=0;i<3;i++){if(!G.w[i]&&i===2&&!G.w[1])continue;if(G.w[i]){const q=barAt(i);if(Math.abs(q[0]-x)<23&&Math.abs(q[1]-y)<16)b={wall:i}}else for(let k=0;k<=12;k++){const q=P2(WALLX[i],k/12*H,2),d=Math.hypot(q[0]-x,q[1]-y);if(d<bd){bd=d;b={wall:i}}}}
 sel=b;
 if(b==null)sel=null;ui()});
$('go').onclick=()=>{if(!paused&&(!G.wave||G.hold)){G.hold=0;nextWave()}};$('speed').onclick=()=>{speed=speed%3+1;$('speed').textContent=speed+'×'};
const mutei=()=>$('snd').textContent=meta.mute?'🔇':'🔊';$('snd').onclick=()=>{meta.mute=+!meta.mute;mutei();store()};mutei();$('menu').onclick=()=>home();
const done=()=>Math.max(0,G.wave-Object.keys(G.live).length),medalsNow=()=>done()+Math.floor(done()/10)*6;let lastScreen=()=>{};
function show(title,text,btns){paused=true;const o=$('ov'),y=o.scrollTop;o.innerHTML='';const b=document.createElement('div');b.className='box';const l=document.createElement('div'),r=document.createElement('div');l.innerHTML='<h1>'+title+'</h1><p>'+text+'</p>';for(const[t,f,a]of btns)l.append(btn('big'+(a?' alt':''),t,f));
 const h=document.createElement('div');h.className='mh';h.innerHTML='<span>Permanent upgrades</span><span>'+meta.medals+' medals</span>';r.append(h);
 for(const k in PERK){const v=meta.perk[k],c=PCOST[v];r.append(btn('perk'+(c==null||meta.medals<c?' no':''),'<div><strong>'+PERK[k].n+' '+v+'/5</strong>'+PERK[k].d+'</div><b>'+(c==null?'Max':c+' medals')+'</b>',()=>{if(c==null||meta.medals<c)return snd('no');meta.medals-=c;meta.perk[k]++;snd('up');store();lastScreen()}))}
 b.append(l,r);o.append(b);$('app').classList.add('menu');o.scrollTop=y}
function play(){$('app').classList.remove('menu');paused=false;restat();ui()}
function start(){newRun();play()}
function home(){lastScreen=home;const a=G&&!G.over&&(G.wave>0||G.tw.length);show('Hold the Road','Their army comes from the right. Put your elites on the wall, build up to 3 walls, and don’t let the back one fall. Waves come nonstop. Beat 100 waves to win, then keep going forever.'+(meta.best?' Best so far: wave '+meta.best+'.':''),a?[['Keep playing',play],['Retreat for '+medalsNow()+' medals',()=>end(false,true),1]]:[['Start',start]])}
let end=(win,quit)=>{const w=win?WIN:done();meta.best=Math.max(meta.best,w);
 if(win){meta.won++;meta.medals+=30;takeSnap();snd('up');lastScreen=()=>show('You beat the game','All 100 waves held, plus 30 medals. From here the waves are random and never end. How far can you get?',[['Keep going',play],['Retreat for '+medalsNow()+' more',()=>end(false,true),1]]);return lastScreen()}
 const got=medalsNow();G.over=1;meta.medals+=got;snap=null;store();lastScreen=()=>show(quit?'Fell back':'Back wall fell','You cleared '+w+' waves and earned '+got+' medals.',[['Go again',start]]);lastScreen()};
let lt=0;function frame(t){const ms=t-lt,dt=Math.min(.05,ms/1000||0);lt=t;if(!paused&&G){for(let i=0;i<speed&&!paused;i++){time+=dt;update(dt);fx(dt)}hud()}draw(ms);requestAnimationFrame(frame)}
function boot(){try{view=makeView({HOV,WALLX,canvas:$('gl'),W,H})}catch(e){$('load').textContent='This needs 3D graphics, and they are not available in this viewer. Open it in Safari.';console.error(e);return}
 ICON=view.icons(Object.keys(T));newRun(snap||undefined);fit();addEventListener('resize',fit);addEventListener('orientationchange',()=>{for(const t of[60,300,800])setTimeout(fit,t)});new ResizeObserver(fit).observe($('stage'));draw(16);$('load').remove();home();requestAnimationFrame(frame)}
$('gl').addEventListener('webglcontextlost',e=>{e.preventDefault();store();location.reload()});setTimeout(boot,60);
if(location.hash==='#t')window.HTR={ev:s=>eval(s)};
