import {makeView,WH} from './view.js';
let view;
const $=id=>document.getElementById(id),W=760,H=300,TAU=Math.PI*2,R=(a,b)=>a+Math.random()*(b-a);
const WALLX=[100,162,224],YD=(W-100)/100,CELLS=12,R5=v=>{const q=v<=50?5:v<=150?10:25;return Math.floor(v/q+.5)*q},CW=H/CELLS,cellY=c=>(c+.5)*CW,HOV=WH+60;
const WNAME=['Back wall','Middle wall','Front wall'],WCOST=[0,200,350],WHP=[0,520,1150,2300],WLN=['','Barrier','Concrete','Steel'],WUP=[0,250,525];
/* ---------- your elites ---------- */
const T={
 rifle:{n:'Rifle Squad',size:1,cost:150,dmg:5,rate:4,mag:30,rel:3,yd:40,air:1,desc:'Four soldiers with rifles. Cheap, easy to fit anywhere, and good against red troops early on.'},
 mg:{n:'.50 Cal',size:1,cost:350,dmg:7,rate:8,mag:100,rel:6,yd:40,air:1,desc:'A heavy machine gun that never lets up for long. Mows down soldiers one after another.'},
 mortar:{n:'Mortar',size:2,cost:200,dmg:120,rate:.5,mag:6,rel:4,yd:70,air:1,arc:1,splash:34,desc:'Lobs shells that blow up whole groups. Slow to fire, so it is best when enemies bunch up.'},
 sniper:{n:'Sniper',size:1,cost:650,up:.5,dmg:90,rate:.5,mag:5,rel:4,yd:90,air:1,pierce:1,desc:'Slow, careful shots from very far away. Hits hard for something so small.'},
 gren:{n:'Grenadier',size:2,cost:250,dmg:44,rate:1,mag:32,rel:6,yd:40,air:1,splash:20,desc:'Fires grenades quickly and hurts everyone near the blast. Great against crowds, weak against tanks.'},
 jav:{n:'Javelin',size:2,cost:400,dmg:450,rate:2,mag:2,rel:8,yd:70,air:1,pierce:1,splash:14,big:1,desc:'Fires two huge missiles back to back, then takes a while to reload. Made for blowing up tanks.'},
 how:{n:'Howitzer',size:3,cost:325,dmg:300,rate:1,mag:1,rel:6,yd:100,air:1,arc:1,splash:42,big:1,desc:'A big cannon that can reach the whole field. Huge blasts, but only one shot before it reloads.'},
 gat:{n:'Gatling',size:3,cost:750,dmg:12,rate:15,mag:200,rel:6,yd:60,air:1,pierce:1,desc:'Spinning barrels that pour out a wall of bullets. Shreds anything that gets close.'},
 tank:{n:'Abrams',size:4,cost:1100,dmg:700,rate:1,mag:1,rel:2.5,yd:80,air:1,pierce:1,splash:22,big:1,desc:'A battle tank parked on your wall. One massive shell at a time, best against heavy tanks and war machines.'},
 drone:{n:'Drones',size:2,cost:1175,dmg:225,rate:1,mag:8,rel:4,yd:90,air:1,pierce:1,splash:17,big:1,desc:'Attack drones that fire missiles from far away. A lot of power packed into a small spot.'},
 himars:{n:'HIMARS',size:4,cost:1250,dmg:250,rate:1.5,mag:6,rel:10,yd:100,air:1,arc:1,splash:48,big:1,desc:'Launches a burst of rockets anywhere on the field, then needs a long reload. Wipes out big groups.'},
 heli:{n:'Apache',size:4,cost:2000,dmg:45,rate:10,mag:120,rel:3,yd:90,air:1,pierce:1,desc:'A helicopter that hovers over your wall and rarely stops firing. Strong against everything.'}
};
/* ---------- upgrades: 4 stars, then a Purple Heart that gives each troop its own special ---------- */
const MAXLV=6,UPC=[0,.3,.4,.6,.8,1.5];
const SPEC={
 rifle:['Engineers','Repairs its wall by 2% every second while a round is going.'],
 mortar:['Mega Bomb','Every shell blows up an area twice as wide.'],
 gren:['Grenade Storm','Throws 4 grenades at once at enemies within its range. Great for protecting the wall.'],
 how:['Triple Shot','Every third time it fires, it fires 3 shots in a row.'],
 mg:['Last Bullet','The last bullet of every magazine destroys the strongest enemy on the field in one hit.'],
 jav:['Twin Missiles','Fires 2 missiles at once, at 2 different targets.'],
 sniper:['Piercing Shot','One bullet with double damage that goes through everything in its path.'],
 gat:['Endless Belt','Never stops to reload.'],
 tank:['Annihilator','Every shell hits an area 3 times as wide.'],
 drone:['Tank Jammer','Every 9 seconds, all tanks and heavy tanks roll to a stop. For 3 seconds they can’t move or shoot.'],
 himars:['Barrage','Once a round, tap it during the fight and rockets rain down across the whole field.'],
 heli:['Strafing Run','Once a round, tap it during the fight and it flies down the field shooting everything.']
};
const upInfo=t=>{const far=T[t.type].yd>=90;return[0,['Better Ammo','+30% damage'],['Quick Reload','30% shorter cooldown'],['Heavy Rounds','+40% damage'],far?['Extra Punch','+30% damage']:['Long Range','+20% range'],[SPEC[t.type][0],'Special ability']][t.lv]};
const MZ={rifle:[8,11],mg:[22,10],mortar:[6,17],sniper:[21,11],gren:[17,11],jav:[17,11],how:[32,27],gat:[21,24],tank:[40,25],drone:[6,32],himars:[15,32],heli:[46,HOV-WH-10]};
/* ---------- their army ---------- */
// yd/sec, health, damage per second at the wall. Score = health x speed x sqrt(damage), with one red troop = .25 (health was halved twice, so score was too)
const EN={grunt:['red troops',5.4,3,.25],runner:['yellow bombers',10.2,8,.5],truck:['troop trucks',10.5,8,2],heli:['choppers',18,14,3.75],tank:['tanks',4.2,18,6.25],heavy:['heavy tanks',3,28,8.75],boss:['war machines',2.7,40,12.5],ali:['Alligators',14.4,22,10],panzer:['Panzers',1.89,60,27]};
const EX={grunt:{r:7,stop:[34,78],cd:1.1},runner:{r:6,stop:[3,3],boom:50},truck:{r:12,stop:[95,120],cd:.7},heli:{r:13,air:1,stop:[60,110],cd:.4},tank:{r:14,stop:[110,165],cd:2.4},heavy:{r:17,stop:[120,160],cd:2.2},boss:{r:21,stop:[130,130],cd:2},ali:{r:15,air:1,stop:[190,206],cd:1.6},panzer:{r:23,stop:[190,215],cd:2.6}};
const E={},UNIT=10*3.6*Math.sqrt(3);for(const k in EN){const[n,v,d,sc]=EN[k],x=EX[k];E[k]={n,hp:{grunt:22,runner:16,truck:100,heli:165,tank:700,heavy:2250,boss:4750,ali:450,panzer:11500}[k],sp:v*YD,ar:0,dmg:x.boom||d*x.cd,score:sc,...x}}
const PERK={cash:{n:'War chest',d:'+$50 starting cash'},dmg:{n:'Better ammo',d:'+5% damage for all troops'},pay:{n:'Hazard pay',d:'+5% chance a kill pays double'},life:{n:'Thicker walls',d:'+15% wall health'}};
const PCOST=[10,20,40,75],WIN=100,SUP=[0,25,40,55,70,85],SUPC=[150,250,400,600,850];
const BUD=[8,10,13,16,20,25,31,39,50,63,75,89,107,126,148,173,204,236,267,295,324,351,383,421,470,527,594,662,730,792,849,906,967,1037,1123,1220,1328,1444,1564,1683,1801,1921,2039,2155,2276,2407,2554,2717,2898,3097,3316,3542,3783,4034,4292,4560,4836,5120,5411,5711,6021,6342,6677,7022,7397,7782,8198,8634,9093,9582,10084,10600,11126,11653,12188,12736,13306,13899,14507,15137,15782,16445,17124,17821,18541,19278,20018,20748,21436,22088,22681,23242,23784,24308,24828,25367,25904,26459,27020,27580,28159,28744,29339,29942,30563,31184,31811,32458,33104,33768,34432,35114,35806,36508,37218,37939,38669,39408,40157,40915,41697,42476,43279,44077,44901,45735,46581,47437,48304,49183,50074,50975,51905,52831,53786,54737,55719,56714,57721,58743,59780,60832,61897,62979,64096,65209,66359,67507,68691,69895,71119,72361,73624,74909,76236,77565,78916,80314,81739,83189,84645,86151,87687,89277,90877,92510,94202,95907,97675,99483,101333,103226,105165,107152,109189,111278,113450,115650,117940,120293,122712,125200,127761,130397,133145,135945,138864,141843,144951,148160,151476,154902,158446,162148,165942,169908,173978,178234,182646,187221],budget=w=>.25*(w<=200?BUD[w-1]:Math.round(BUD[199]*Math.pow(1.03,w-200)));
const income=w=>100+w;
// set prices: what each enemy pays when killed, up to round 40. The first 10 rounds pay $20 extra for clearing them
const PAY={grunt:1,runner:2,truck:3,heli:5,tank:10,heavy:20,boss:35,ali:15,panzer:60};
// after round 40 each kill pays a little less, so money stops running away: 80% at 45, half at 60, a third at 80
const payAt=w=>w<=40?1:1/(1+(w-40)*.05);
const FROM={grunt:1,runner:3,truck:6,heli:10,tank:15,heavy:28,boss:40,ali:60,panzer:55},CAP={grunt:130,runner:110,truck:45,heli:30,tank:45,heavy:30,boss:19,ali:14,panzer:8};
// opening rounds, plus the first look at each new troop (that troop and a few reds, nothing else)
const SET={1:{grunt:8},2:{grunt:11},3:{runner:4,grunt:4},4:{grunt:16},5:{runner:9},6:{truck:2,grunt:6},7:{grunt:22,runner:4},8:{truck:4},9:{runner:16,grunt:8},10:{heli:2,grunt:12},11:{grunt:42},12:{truck:7,runner:6},13:{heli:4},14:{runner:34},15:{tank:2,grunt:15},16:{truck:12,grunt:20},17:{tank:5},28:{heavy:4,grunt:30},29:{runner:60,heli:8},30:{heavy:9},40:{boss:4,grunt:40},41:{truck:32,runner:30},42:{boss:9},55:{panzer:2,grunt:40},58:{panzer:2},60:{panzer:1,ali:5}};
const REC=[{grunt:1},{grunt:6,truck:1},{grunt:2,runner:4,heli:1},{runner:1},{truck:1},{heli:1},{tank:1,grunt:5},{tank:1},{heavy:1,runner:6},{heavy:1,tank:2},{boss:1,grunt:9},{boss:1,heavy:2},{heli:1,truck:2},{heli:1,tank:1},{boss:1,heli:2,runner:6},{truck:2,runner:5},{heavy:1,heli:2},{boss:1},{grunt:8,heavy:1},{tank:2,truck:3,grunt:7},{heavy:1},{runner:3,grunt:4},{boss:1,truck:5},{tank:1,runner:5},{panzer:1},{panzer:1,grunt:12},{panzer:1,heavy:3},{panzer:1,tank:4},{ali:1},{ali:1,tank:2},{ali:1,grunt:8},{panzer:1,ali:2}];
// from round 62, every other round is an assault: a minute of fast attacks in bursts while Panzers roll in behind them
const RUSH=[{runner:11,heli:4,panzer:1},{ali:3,runner:9,panzer:1},{heli:5,ali:2,panzer:1},{truck:5,runner:7,ali:2,panzer:1},{heli:4,boss:2,runner:7,panzer:1}],isRush=w=>w>=62&&w%2===0,BURST=12,
 rushAt={runner:0,truck:1,heli:4,ali:7,boss:2,panzer:0};
function rush(w){const rc=RUSH[(w-62)/2%5],m=RM(w),n={};for(const t in rc)n[t]=t==='panzer'?PZ(w):Math.round(rc[t]*m);
 const o=Object.keys(E).filter(k=>n[k]).map(k=>k==='panzer'||k==='boss'?{t:k,n:n[k],gap:50/n[k],at:rushAt[k]}:{t:k,n:n[k],gap:k==='truck'?.5:.15,at:rushAt[k],p:5});o.n=n;o.id=-2-(w-62)/2%5;o.hp=1;o.x=1;o.tot=pts(n);o.rush=1;return o}
const RM=w=>15+(w-62)*.7,PZ=w=>Math.round(12+(w-62)*.8);
// seconds into the round that unit i of a group drives in
const inAt=(g,i)=>{if(!g.p)return g.at+i*g.gap;const k=Math.floor(i*g.p/g.n);return g.at+k*BURST+(i-Math.ceil(k*g.n/g.p))*g.gap};;
const memo={};let RSEED=1;
// most of each kind on the field at once; the rest wait off screen until there is room
const LANE=[.11,.305,.5,.695,.89],ROOM={grunt:200,runner:200,truck:45,heli:36,tank:45,heavy:30,boss:15,ali:24,panzer:10};
// how much road each big vehicle takes up
const LEN=k=>k==='panzer'?112:k==='boss'?98:64;
const units=n=>Object.values(n).reduce((a,b)=>a+b,0),pts=n=>Object.keys(n).reduce((a,k)=>a+n[k]*E[k].score,0),main=n=>Object.keys(n).sort((a,b)=>n[b]*E[b].score-n[a]*E[a].score)[0];
function pickRound(w){const S=budget(w),base=S<75?S:Math.min(225,75*Math.pow(S/75,.33));
 if(SET[w])return SET[w];
 let q=(w*7919+(w>100?RSEED:77)*104729)%2147483647;const rn=()=>(q=q*48271%2147483647)/2147483647;rn();rn();
 const past=[1,2,3,4,5,6].map(d=>w-d>0?waveOf(w-d):null).filter(Boolean),p=past[0].n;let best=null,bv=-1e9;
 REC.forEach((rc,id)=>{if(Object.keys(rc).some(k=>w<FROM[k]))return;const n={},k=base*(.45+rn()*.8)/pts(rc);let u=Math.min(k,120/units(rc));for(const t in rc)u=Math.min(u,CAP[t]/rc[t]);for(const t in rc)n[t]=Math.max(1,Math.round(rc[t]*u));
  const U=units(n),pu=units(p),gap=Math.abs(Math.log(U/pu)),mult=S/pts(n);let v=rn()*1.4+Math.min(1.1,gap)*2;
  if(main(n)===main(p))v-=3;for(const t in n)if(p[t])v-=.5;past.forEach((o,i)=>{if(o.id===id)v-=6-i*.6});
  const bm=Math.max(1,S/base);if(mult>bm*3.2)v-=4*Math.log(mult/bm/3.2)+1;if(mult<.9)v-=3;if(v>bv){bv=v;best=n;best_id=id}});
 pickRound.id=best_id;return best}
let best_id=-1;
function waveOf(w){const key=w>100?w+'/'+RSEED:w;if(memo[key])return memo[key];if(isRush(w))return memo[key]=rush(w);pickRound.id=-1;const n=pickRound(w),id=pickRound.id,S=budget(w)*(w===FROM[Object.keys(n)[0]]&&w>1?.75:1),K=Object.keys(E),tot=pts(n),U=units(n);
 // enemy health is the same in every round, forever (user's rule): o.hp stays 1
 // later rounds get harder by sending more of the same mix: up to 5x as many by round 100
 const more=w>100?5+(w-100)*.03:1+4*Math.max(0,w-15)/85,x=w===55||w===60?1:Math.max(1,Math.min(more,S/tot,900/U)),len=Math.min(19,6+U*.13+Math.min(5,w*.1))*Math.sqrt(x),at={grunt:0,runner:2,truck:1.5,heli:3,tank:.5,heavy:1,boss:1.5,ali:4,panzer:0},one=Object.keys(n).length===1;
 const o=K.filter(k=>n[k]).map(k=>({t:k,n:Math.round(n[k]*x),gap:Math.min(k==='grunt'||k==='runner'?.8:2.6,len/Math.round(n[k]*x)),at:one?0:at[k]}));
 // no free rounds after 42: a round with too little armor brings heavy tanks or war machines along
 if(w>42&&w!==55&&w!==58&&w!==60){const want=ARMOR(w),hp=o.reduce((a,g)=>a+g.n*E[g.t].hp,0),k=(w>>1)%2?'boss':'heavy',add=Math.round((want-hp)/E[k].hp);
  if(add>0){const g=o.find(g=>g.t===k);if(g){g.n+=add;g.gap=Math.min(2.6,len/g.n)}else o.push({t:k,n:add,gap:Math.min(2.6,len/add),at:1})}}
 o.n=n;o.id=id;o.hp=1;o.x=x;o.tot=tot;return memo[key]=o}
const ARMOR=w=>w<=60?55e3+(w-43)*4000:123e3+(w-60)*6000;
/* ---------- state ---------- */
const KEY='holdtheroad5';
let meta={medals:0,best:0,perk:{cash:0,dmg:0,pay:0,life:0},mute:0,won:0},G=null,sel=null,speed=1,paused=true,time=0,G_t=0;
let parts=[],tracers=[],pops=[],shells=[],fires=[],falls=[],flash={x:0,y:0,i:0},shake=0,snap=null;
try{const s=JSON.parse(localStorage.getItem(KEY)),o=JSON.parse(localStorage.getItem('holdtheroad4')||localStorage.getItem('holdtheroad3')||localStorage.getItem('holdtheroad2')||localStorage.getItem('holdtheroad1'));if(s&&s.meta){meta=Object.assign(meta,s.meta);snap=s.run}else if(o&&o.meta){meta=Object.assign(meta,o.meta,{best:0,won:0})}}catch(e){}
// new permanent upgrades: hand back what was spent on the old ones, once
if(!meta.pv){for(const k in meta.perk){for(let i=0;i<meta.perk[k];i++)meta.medals+=[6,12,20,32,48][i]||0;meta.perk[k]=0}meta.pv=2;store()}
function store(){try{localStorage.setItem(KEY,JSON.stringify({meta,run:snap}))}catch(e){}}
const wmax=l=>Math.round(WHP[l]*(1+meta.perk.life*.15));
function takeSnap(){snap={seed:RSEED,wave:G.wave,cash:G.cash,kills:G.kills,won:G.won,sup:G.sup,w:G.w.map(w=>w&&[w.lv,w.hp]),tw:G.tw.map(t=>[t.wall,t.cell,t.type,t.lv,t.br,t.spent,t.tm])};store()}
function mk(wall,cell,type,lv,br,spent,tm=+(type==='sniper'||!!T[type].big)){return{tm,wall,cell,type,size:T[type].size,lv,br,spent,x:WALLX[wall]-2,y:(cell+T[type].size/2)*CW,cd:R(0,.4),ang:0,rec:0,s:null,ph:R(0,6)}}
const takenBy=(w,c)=>G.tw.find(t=>t.wall===w&&c>=t.cell&&c<t.cell+t.size);
function fitAt(w,c,n){let b=-1,bd=99;for(let a=0;a+n<=CELLS;a++){let ok=1;for(let k=a;k<a+n;k++)if(takenBy(w,k))ok=0;const d=Math.abs(a+(n-1)/2-c);if(ok&&d<bd){bd=d;b=a}}return b}
function newRun(f){RSEED=f&&f.seed||1+Math.floor(Math.random()*99999);G={next:-1,wave:0,cash:300+meta.perk.cash*50,kills:0,won:0,sup:0,w:[{lv:1,hp:wmax(1),fl:0},null,null],tw:[],en:[],q:[],live:{},over:0};
 if(f){Object.assign(G,{wave:f.wave,cash:f.cash,kills:f.kills,won:f.won,sup:f.sup,hold:f.wave>0?1:0});G.w=f.w.map(w=>w&&{lv:w[0],hp:Math.min(w[1],wmax(w[0])),fl:0});G.tw=f.tw.map(a=>mk(...a))}
 parts=[];tracers=[];pops=[];shells=[];fires=[];falls=[];sel=null;view.clear();view.resetRuins();restat();takeSnap();ui()}
function stat(type,lv){const b=T[type],s={dmg:b.dmg,rate:b.rate,mag:b.mag,rel:b.rel,range:b.yd*YD,splash:b.splash||0,air:b.air,pierce:b.pierce};if(lv>1)s.dmg*=1.3;if(lv>2)s.rel*=.7;if(lv>3)s.dmg*=1.4;if(lv>4){if(b.yd>=90)s.dmg*=1.3;else s.range*=1.2}if(lv>5){s.sp=type;if(type==='mortar')s.splash*=2;if(type==='tank'){s.splash*=3}if(type==='sniper')s.dmg*=2;if(type==='gat')s.mag=Infinity}s.n=Math.max(1,Math.ceil(s.rate/9));return s}
function restat(){for(const t of G.tw){t.s=stat(t.type,t.lv,t.br);t.s.dmg*=1+meta.perk.dmg*.05}}
const upCost=t=>R5(T[t.type].cost*(T[t.type].up||1)*(UPC[t.lv]||99)),sellFor=t=>R5(t.spent*.7);
const busy=()=>G.en.length||G.q.length;
const repCost=i=>{const w=G.w[i];const m=w?(wmax(w.lv)-w.hp)*[0,.18,.12,.08][w.lv]:0;return m>1?Math.max(5,R5(m)):0},repAll=()=>repCost(0)+repCost(1)+repCost(2);
const save=()=>{if((!G.wave||G.hold)&&!busy())takeSnap()};
function pay(c){if(G.cash<c){snd('no');return false}G.cash-=c;return true}
function buy(w,c,type){const n=T[type].size,a=fitAt(w,c,n);if(!G.w[w]||a<0){snd('no');return}if(!pay(T[type].cost))return;const t=mk(w,a,type,1,0,T[type].cost);G.tw.push(t);restat();sel={t};snd('build');dust(t.x,t.y,WH);save();ui()}
function upgrade(t){const c=upCost(t);if(t.lv>=MAXLV||!pay(c))return;t.spent+=c;t.lv++;t.mag=null;restat();snd('up');dust(t.x,t.y,WH);save();ui()}
function sell(t){G.cash+=sellFor(t);pop(t.x,t.y,'+$'+sellFor(t),WH+20);G.tw=G.tw.filter(x=>x!==t);sel=null;snd('cash');save();ui()}
function buildWall(i){if(G.w[i]||!pay(WCOST[i]))return;G.w[i]={lv:G.w[0].lv,hp:wmax(G.w[0].lv),fl:0};for(let k=0;k<6;k++)dust(WALLX[i],25+k*50,4);snd('build');snd('boom');sel={wall:i};save();ui()}
function upWall(){const l=G.w[0].lv;if(l>2||!pay(WUP[l]))return;G.w.forEach((w,i)=>{if(!w)return;const f=w.hp/wmax(l);w.lv=l+1;w.hp=wmax(l+1)*Math.max(f,.5);for(let k=0;k<6;k++)dust(WALLX[i],25+k*50,6)});snd('up');save();ui()}
function repair(l){let any=0;for(const i of l){let c=repCost(i);if(!c)continue;const w=G.w[i];if(c>G.cash){const f=G.cash/c;w.hp+=(wmax(w.lv)-w.hp)*f;G.cash=0}else{G.cash-=c;w.hp=wmax(w.lv)}any=1}snd(any?'build':'no');save();ui()}
function supply(){if(G.sup>4||!pay(SUPC[G.sup]))return;G.sup++;snd('up');pop(30,H*.8,'Supply line '+G.sup,24);save();ui()}
function nextWave(){if(G.over)return;takeSnap();for(const t of G.tw){t.mag=magOf(t);t.cd=0;t.cd2=0;t.idle=0;t.used=0}G.wave++;G.next=-1;const w=G.wave;let n=0;
 for(const g of waveOf(w))for(let i=0;i<g.n;i++){G.q.push({t:g.t,at:G_t+inAt(g,i),w,pv:PAY[g.t]*payAt(w)});n++}G.q.sort((a,b)=>a.at-b.at);G.live[w]=n;pop(0,0,(waveOf(w).rush?'Assault! ':w===60?'Alligators! ':waveOf(w).some(q=>q.t==='panzer')?'Panzers! ':w>=40&&w%10===0?'War machines! ':'')+'Wave '+w,0,1);snd('horn');sig=''}
function spawn(q,x,y,lane){const e=E[q.t],hp=e.hp*waveOf(q.w).hp,veh=e.r>9&&!e.air,ln=lane!=null?lane:Math.floor(R(0,LANE.length));
 const o={k:q.t,e,w:q.w,pv:q.pv||0,hp,max:hp,x:x||W+R(45,75),y:y!=null?y:veh?LANE[ln]*H:R(20,H-20),ln:veh?ln:-1,a:Math.PI,d:R(0,20),ph:R(0,6),slow:0,fl:0,stop:R(...e.stop),acd:R(.2,1),mov:1};G.en.push(o);return o}
function gone(e){G.live[e.w]--;if(G.live[e.w]<=0){delete G.live[e.w];cleared(e.w)}}
function cleared(w){if(G.over)return;let c=income(w)+SUP[G.sup];for(const t of G.tw)c+=t.s.inc||0;G.cash+=c;pop(0,0,'+$'+c+' wave pay',0,1);snd('cash');for(const q of G.w)if(q)q.hp=Math.min(wmax(q.lv),q.hp+wmax(q.lv)*.08);
 if(w===WIN&&!G.won){G.won=1;return end(true)}save();ui()}
function kill(e,t,free){if(e.dead)return;e.dead=1;e.ft=e.ft0=e.e.r<9?1.5:e.e.air?.8:3;e.fl=0;const air=e.e.air;
 if(!free){G.kills++;const x2=Math.random()<meta.perk.pay*.05,p=e.pv*(x2?2:1);G.cash+=p;if(p>=1)pop(e.x,e.y,(x2?'2× ':'')+'+$'+Math.round(p),air?view.HA+10:22)}
 if(!free||e.e.r>9)falls.push(e);
 if(e.e.r>9){{const z={truck:38,tank:46,heavy:58,boss:85,panzer:100,heli:42,ali:56}[e.k];fireBoom(e.x,e.y,z,air?view.HA:8,1);if(!air)dirtBoom(e.x,e.y,z*.45);}if(!air)view.scorch(e.x,e.y,e.e.r*1.3);snd('boom');shake=Math.max(shake,e.k==='panzer'?15:e.k==='boss'?12:3)}
 else for(let i=0;i<3;i++)puff(e.x+R(-4,4),e.y+R(-4,4),2,{r:4,r2:13,l:.7,c:'#a08a68',a:.45,vh:7});gone(e)}
function hurt(e,d,t){if(e.dead)return;const s=t.s,ar=s.pierce?0:e.e.ar*(s.cone?.35:1);d*=ar?.5:1;e.hp-=d;e.fl=.08;if(s.slow)e.slow=1;if(e.hp<=0)kill(e,t)}
function blast(x,y,r,d,t,h){for(const e of G.en){if(!!e.e.air!==(h>30))continue;const q=Math.hypot(e.x-x,e.y-y)-e.e.r*.5;if(q<r)hurt(e,d*(q<r*.5?1:.65),t)}}
function hitWall(i,d,x,y,big){const w=G.w[i];if(!w||G.over)return;w.hp-=d;w.fl=.12;
 if(w.hp<=0){w.hp=0;for(let k=0;k<8;k++)boom(WALLX[i]+R(-12,12),18+k*38,R(24,38),R(4,24));shake=14;snd('boom');snd('hit');
  if(i===0)return end(false);
  let back=0;for(const t of G.tw)if(t.wall===i)back+=Math.floor(t.spent*.9);G.tw=G.tw.filter(t=>t.wall!==i);G.cash+=back;G.w[i]=null;view.ruin(i);sel=null;pop(0,0,WNAME[i]+' is down!'+(back?'  +$'+back+' back from your troops':''),0,1);ui()}}
const wallFor=e=>{for(let i=2;i>0;i--)if(G.w[i]&&e.x>WALLX[i]+8)return i;return 0};

// howitzer special: one shot, one shot, then three in a row
const magOf=t=>t.s.sp==='how'&&(t.cyc||0)%3===2?3:t.s.mag;
// drone special: tanks run 9 sec, take 1 sec to stop, sit still 3 sec, take 1 sec to get going, repeat. More drones don't add up
const isTank=e=>e.k==='tank'||e.k==='heavy',jam=()=>{const q=G.emp||0;return q<9?1:q<10?10-q:q<13?0:Math.min(1,q-13)},jammed=e=>isTank(e)&&G.emp>=10&&G.emp<13;
const spd=e=>e.e.sp*(e.slow>0?.6:1)*(isTank(e)?jam():1);
// HIMARS and Apache specials: once a round, by tapping
const canTap=t=>(t.s.sp==='himars'||t.s.sp==='heli')&&!t.used&&!G.over&&G.wave>0&&!!busy();
function special(t){if(!canTap(t))return false;t.used=1;pop(0,0,SPEC[t.type][0]+'!',0,1);snd('horn');
 if(t.type==='heli'){t.run=0;return true}
 const s=t.s,x0=WALLX[G.w[2]?2:G.w[1]?1:0]+60,X1=W-15,P=[];for(let a=0;a<6;a++)for(let b=0;b<4;b++)P.push([x0+(a+.5)/6*(X1-x0)+R(-9,9),(b+.5)/4*H+R(-8,8),3]);P.sort(()=>Math.random()-.5);
 for(const e of G.en)if(e.e.air&&!e.dead&&e.x<W+6)P.unshift([e.x,e.y,view.HA,e]);
 P.forEach((q,i)=>shells.push({kind:'rocket',x0:t.x,y0:t.y,h0:WH+MZ.himars[1],x1:q[0],y1:q[1],h1:q[2],arc:110,t:-i*.09,f:1.1,tw:t,s,D:s.dmg,tg:q[3]||null,noinc:1,fx:46,size:1.25}));
 muzzle(t.x+15,t.y,WH+32,0,18,1);blastBack(t.x-10,t.y,WH+30,0,12);snd('rocket');return true}
function strafe(t,dt){const s=t.s,A=2.8,B=5.2,r=t.run+=dt,X0=t.x+8,X1=W-40,ez=u=>u*u*(3-2*u);
 if(r>=B){t.run=null;t.mag=s.mag;return}
 const out=r<A,u=out?ez(r/A):1-ez((r-A)/(B-A));t.hx=X0+(X1-X0)*u;t.hy=t.y+(H/2-t.y+Math.sin(r*2.6)*70)*Math.min(1,u*3);t.ang=out?0:Math.PI;t.rec=0;
 t.cd-=dt;if(t.cd>0)return;t.cd=.1;const c=out?1:-1,mx=t.hx+c*46,h=HOV-10;let n=0;muzzle(mx,t.hy,h,t.ang,22,.1);snd('mg');
 for(const e of G.en){if(e.dead||e.x>W+6||Math.abs(e.x-t.hx)>110)continue;if(n++<5){const eh=e.e.air?view.HA:e.e.r>9?15:8;bullet(mx,t.hy,h,e.x+R(-6,6),e.y+R(-6,6),eh,{see:.8,w:.6,len:14});hitFx(e,e.x,e.y,eh)}hurt(e,s.dmg*s.rate*.1,t)}
 if(!n)bullet(mx,t.hy,h,t.hx+c*R(60,110),t.hy+R(-50,50),2,{see:.8,w:.5,len:14})}
function update(dt){G_t+=dt;
 if(G.emp>=9||G.tw.some(t=>t.s.sp==='drone')&&G.en.some(e=>isTank(e)&&!e.dead&&e.x<W+6)){const q=G.emp||0;G.emp=q+dt;if(q<10&&G.emp>=10&&G.en.some(isTank)){pop(0,0,'Tanks jammed',0,1);snd('fire')}if(G.emp>=14)G.emp=0}else G.emp=0;
 if(busy()&&(G.fixT=(G.fixT||0)+dt)>=1){G.fixT-=1;G.w.forEach((w,i)=>{const m=w&&wmax(w.lv);if(!w||G.over||w.hp>=m)return;const e=G.tw.find(t=>t.wall===i&&t.s.sp==='rifle');if(!e)return;w.hp=Math.min(m,w.hp+m*.02);for(let k=0;k<4;k++)puff(WALLX[i]+26,e.y+R(-30,30),R(6,WH),{r:2.5,r2:7,l:.6,c:'#b9e06a',a:.7,vh:14,add:1})})}
 if(G.q.length&&G.q.some(q=>q.at<=G_t)){const on={},end=LANE.map(()=>0);for(const e of G.en){on[e.k]=(on[e.k]||0)+1;if(e.ln>=0)end[e.ln]=Math.max(end[e.ln],e.x+LEN(e.k))}
  // vehicles drive in one behind the other: each waits for a lane with room
  G.q=G.q.filter(q=>{if(q.at>G_t||(on[q.t]||0)>=ROOM[q.t])return true;const e=E[q.t];if(e.r>9&&!e.air){const free=LANE.map((_,l)=>l).filter(l=>end[l]+LEN(q.t)-64<=W+(q.t==='panzer'?100:75));if(!free.length)return true;const l=free[Math.floor(Math.random()*free.length)];const X0=W+(q.t==='panzer'?100:75);spawn(q,X0,LANE[l]*H,l);end[l]=X0+LEN(q.t)}else spawn(q);on[q.t]=(on[q.t]||0)+1;return false})}
 for(const e of G.en){if(e.dead)continue;if(e.slow>0)e.slow-=dt;e.fl-=dt;const i=wallFor(e),wx=WALLX[i]+31,dist=e.x-wx,stop=Math.min(e.stop,W-35-wx);let go=dist>stop;
  if(e.ln>=0&&go)for(const o of G.en)if(o!==e&&!o.dead&&o.ln===e.ln&&e.x>o.x&&e.x-o.x<(e.k==='panzer'||o.k==='panzer'?108:e.k==='boss'||o.k==='boss'?96:62)){go=!!o.mov&&e.e.sp<=o.e.sp;break}
  e.mov=go?1:0;
  if(go){const v=spd(e)*dt;e.x-=v;e.d+=v;if(e.e.r<9){const s=Math.sin(e.d*.05+e.ph)*.22;e.y=Math.min(H-14,Math.max(14,e.y+s*v));e.a=Math.PI-s*.8}}
  if(dist>stop+(e.ln>=0?75:4))continue;
  if(e.k==='runner'){if(dist<=stop+1){boom(e.x-3,e.y,26,8);snd('boom');shake=Math.max(shake,3);hitWall(i,e.e.dmg);kill(e,null,1)}continue}
  if(e.k==='truck'&&!e.un&&!go){e.un=1;const n=2;G.live[e.w]+=n;for(let k=0;k<n;k++)spawn({t:'grunt',w:e.w},e.x+R(8,24),Math.max(14,Math.min(H-14,e.y+(k%2?1:-1)*R(12,24))));dust(e.x+10,e.y,3)}
  if(jammed(e))continue;
  e.acd-=dt;if(e.acd<=0&&e.x<W-8){e.acd+=e.e.cd*R(.85,1.15);const big=e.k==='tank'||e.k==='heavy'||e.k==='boss'||e.k==='panzer',h0=e.e.air?view.HA-4:big?(e.k==='panzer'?36:e.k==='boss'?35:23):11,ml=big?(e.k==='panzer'?80:e.k==='boss'?61:38):e.e.air?27:10,ty=e.y+R(-16,16),hh=R(8,WH);
   muzzle(e.x-ml,e.y,h0,Math.PI,big?(e.k==='panzer'?52:e.k==='boss'?44:30):e.e.air?18:11,big?1:.12);bullet(e.x-ml,e.y,h0,wx,ty,hh,big?{see:1,w:1.5,len:24,c:'#ffb45a'}:e.k==='ali'?{see:1,w:1.3,len:20,c:'#ffb45a'}:{see:.3});if(big)for(let i=0;i<6;i++){const q=Math.PI+R(-.5,.5),d=R(20,80);puff(e.x-ml,e.y,h0,{vx:Math.cos(q)*d,vy:Math.sin(q)*d,vh:R(2,10),r:9,r2:R(20,34),l:R(.6,1.1),c:'#c9c1b0',a:.4})}if(big){boom(wx,ty,e.k==='panzer'?42:e.k==='boss'?34:20,hh);snd('thump')}else if(e.k==='ali')boom(wx,ty,17,hh);else if(Math.random()<.5)puff(wx,ty,hh,{r:3,r2:11,l:.5,c:'#b8a888',a:.5,vh:5});snd(big?'boom':e.k==='ali'?'rocket':'rifle');hitWall(i,e.e.dmg)}
 }
 G.en=G.en.filter(e=>!e.dead);if(G.over)return;
 for(const w of G.w)if(w)w.fl-=dt;
 G.w.forEach((w,i)=>{if(!w)return;const f=w.hp/wmax(w.lv);if(f<.55&&Math.random()<dt*(f<.28?16:6))puff(WALLX[i]+R(-6,20),R(15,H-15),R(6,WH),{r:7,r2:R(24,40),l:1.7,c:'#3a342e',a:.4,vh:24});if(f<.28&&Math.random()<dt*22)puff(WALLX[i]+R(6,20),[60,140,230][i]+R(-14,14),R(10,24),{r:R(9,15),r2:4,l:.6,c:'#ff7a22',a:.85,vh:26,add:1})});
 // skip is off: once the field is clear, wait for the Start button
 if(G.wave>0&&!G.hold&&meta.stop&&!busy()&&!Object.keys(G.live).length){G.hold=1;G.next=-1;save();ui()}
 if(G.wave>0&&!G.hold&&!meta.stop&&!(G.wave===WIN&&!G.won)&&G.en.length+G.q.length<=1){if(G.next<0)G.next=1.2;else if((G.next-=dt)<=0)nextWave()}else G.next=-1;
 for(const e of G.en){e.sx=P2(e.x,e.y,2)[0];if(jammed(e)&&Math.random()<dt*14)puff(e.x+R(-12,12),e.y+R(-8,8),R(10,24),{k:2,r:R(5,10),r2:2,l:.16,c:'#7fd0ff',a:1,vh:12})}
 for(const t of G.tw){t.rec=Math.max(0,t.rec-dt*6);const s=t.s;t.cd-=dt;if(t.mag==null)t.mag=magOf(t);if(t.run!=null){strafe(t,dt);continue}
  const plane=false;
  if(plane){const a=time*.4+t.ph;t.hx=W*.54+Math.cos(a)*150;t.hy=H*.42+Math.sin(a)*100;t.hd=Math.atan2(Math.cos(a)*100,-Math.sin(a)*150)}else if(t.type==='heli'){t.hx=t.x+8+Math.sin(time*.9+t.ph)*6;t.hy=t.y+Math.cos(time*.7+t.ph)*8}
  const lx=P2(t.x+s.range+7,H/2,2)[0];let best=null,bv=-1e15,foot=null,fv=-1e9,sec=null,sv=-1;
  for(const e of G.en){if(e.dead||(e.e.air&&!s.air)||(!e.e.air&&T[t.type].aonly)||e.x>W+6)continue;if(e.sx>lx)continue;
   const near=-Math.hypot(e.x-t.x,e.y-t.y),v=t.tm?e.max*1e4+near:near;
   const vv=(e.inc||0)>=e.hp?v-1e12:v;if(vv>bv){bv=vv;best=e}if(s.x2){if(e.e.r<9&&near>fv){fv=near;foot=e}if(e.hp>sv){sv=e.hp;sec=e}}}
  const mz=MZ[t.type],bx=t.hx||t.x,by=t.hy||t.y,h=plane?HOV+70:WH+mz[1];
  if(s.x2){t.cd2=(t.cd2||0)-dt;const e=s.x2.foot?foot:sec;if(e&&t.cd2<=0){t.cd2=s.x2.every;const eh=e.e.air?view.HA:5;const qa=Math.atan2(e.y-by,e.x-bx);if(s.x2.foot){muzzle(bx+Math.cos(qa)*14,by+Math.sin(qa)*14,h+8,qa,8,.1);bullet(bx+Math.cos(qa)*14,by+Math.sin(qa)*14,h+8,e.x+R(-5,5),e.y+R(-5,5),eh);hitFx(e,e.x,e.y,eh)}else{muzzle(bx,by,h-4,qa,30,1);bullet(bx,by,h-4,e.x,e.y,eh,{see:1,w:1.6,len:26,c:'#ffb45a'})}snd(s.x2.foot?'mg':'boom');if(s.x2.foot)hurt(e,s.x2.dmg,t);else{if(e.e.air)fireBoom(e.x,e.y,30,eh,0);else{dirtBoom(e.x,e.y,34);fireBoom(e.x,e.y,28,6,1)}blast(e.x,e.y,26,s.x2.dmg,t,e.e.air?view.HA:0)}}}
  if(best)t.idle=0;else if((t.idle=(t.idle||0)+dt)>=s.rel)t.mag=magOf(t);
  if(!best){t.ang*=1-dt;continue}t.ang=Math.atan2(best.y-by,best.x-bx);
  for(let g=0;g<4&&t.cd<=0&&best&&!best.dead;g++){
   t.cd=Math.max(t.cd,-dt)+(s.sp==='how'&&t.mag>1?.35:s.n/s.rate);t.mag-=s.n;let last=0;if(t.mag<=0){last=1;t.cyc=(t.cyc||0)+1;t.mag=magOf(t);t.cd+=s.rel}t.rec=1;
   const c=Math.cos(t.ang),n=Math.sin(t.ang),mx=bx+c*mz[0],my=by+n*mz[0],eh=best.e.air?view.HA:best.e.r>9?15:8,D=s.dmg*s.n;
   const PR={mortar:['shell',1.25,130,30,1],how:['shell',1.05,55,46,1.7],himars:['rocket',1.05,95,46,1.25],jav:['missile',.85,58,30,.8],drone:['missile',.95,16,28,.65],gren:['gren',.42,20,15,.7],tank:['round',.13,0,30,1.1]}[t.type];
   if(PR){const huge=false,[kd,f0,arc,fx,size]=PR,f=f0*(huge?1.25:1),lead=!s.split&&best.mov&&(kd==='shell'||kd==='rocket'||kd==='gren')?spd(best)*f:0,home=kd==='missile'||kd==='round';
    for(let k=0;k<(s.split||1);k++){shells.push({kind:kd,x0:mx,y0:my,h0:h,x1:best.x-lead+(s.split?(k-1)*26:0),y1:best.y+(s.split?[0,18,-18][k]:0),h1:best.e.air?view.HA:3,arc,t:0,f,tw:t,s,D,tg:home?best:null,fx:s.sp==='mortar'?56:s.sp==='tank'?60:fx,size:huge?1.8:size})}if(home)best.inc=(best.inc||0)+D;
    if(s.sp==='gren'){const pool=G.en.filter(e=>!e.dead&&e!==best&&e.x<W+6&&e.sx<=lx);for(let i=0;i<3;i++){const e=pool.length?pool.splice(Math.floor(Math.random()*pool.length),1)[0]:null,F=R(.5,.8);shells.push({kind:'gren',x0:mx,y0:my,h0:h,x1:e?e.x-(e.mov?spd(e)*F:0):R(Math.min(WALLX[2]+60,t.x+s.range-40),Math.min(W-15,t.x+s.range)),y1:e?e.y:R(12,H-12),h1:e&&e.e.air?view.HA:3,arc:45,t:0,f:F,tw:t,s,D,tg:null,fx:11,size:.7})}}
    if(s.sp==='jav'){let q=best,qv=-1e15;for(const e of G.en){if(e===best||e.dead||e.x>W+6||e.sx>lx||(e.inc||0)>=e.hp)continue;const near=-Math.hypot(e.x-t.x,e.y-t.y),v=t.tm?e.max*1e4+near:near;if(v>qv){qv=v;q=e}}q.inc=(q.inc||0)+D;shells.push({kind:kd,x0:mx,y0:my+7,h0:h,x1:q.x,y1:q.y,h1:q.e.air?view.HA:3,arc:arc*1.3,t:-.12,f,tw:t,s,D,tg:q,fx,size})}
    const up=t.type==='mortar';if(kd==='rocket'||kd==='missile'){muzzle(mx,my,h,t.ang,12*size,1);blastBack(bx-c*10,by-n*10,h-2,t.ang,t.type==='drone'?3:9*size);snd('rocket')}
    else if(kd==='gren'){muzzle(mx,my,h,t.ang,8,.6);snd('thump')}
    else{const z=t.type==='tank'?34:t.type==='how'?36:15;muzzle(mx,my,h+(up?6:0),t.ang,z,1);for(let i=0;i<(up?4:9);i++){const q=t.ang+R(-.5,.5),d=R(.6,2.6)*z;puff(mx,my,h+(up?6:0),{vx:Math.cos(q)*d,vy:Math.sin(q)*d,vh:up?R(14,34):R(2,12),r:z*.3,r2:z*R(.7,1.2),l:R(.6,1.2),c:'#cbc4b4',a:.45})}if(!up){lit(mx,my,.8);shake=Math.max(shake,1.5)}snd(up?'thump':'boom')}
    continue}
   if(s.laser){tracers.push({x:mx,y:my,h,X:best.x,Y:best.y,H:eh,l:.07,m:.07,w:2,beam:'#ff4a30'});puff(best.x,best.y,eh,{k:2,r:14,r2:8,l:.07,c:'#ff9a6a',a:1});if(Math.random()<.4)puff(best.x,best.y,eh,{vh:18,r:4,r2:13,l:.6,c:'#4a423c',a:.45})}
   else if(s.rail){tracers.push({x:mx,y:my,h,X:best.x,Y:best.y,H:eh,l:.12,m:.12,w:1.8,beam:'#7fd0ff'});puff(mx,my,h,{k:2,r:26,r2:34,l:.08,c:'#9fdcff',a:1});hitFx(best,best.x,best.y,eh)}
   else{const z={rifle:10,mg:19,sniper:24,gat:20,heli:20}[t.type]||8,cnt=t.type==='rifle'?2:t.type==='gat'?3:1;
    for(let k=0;k<cnt;k++){const oy=t.type==='rifle'?R(-7,7):0,x0=mx-n*oy,y0=my+c*oy;if(k===0||t.type==='rifle')muzzle(x0,y0,h,t.ang,z,t.type==='sniper'?1:.14);s.sp!=='sniper'&&bullet(x0,y0,h,best.x+R(-6,6),best.y+R(-6,6),eh+(best.e.air?R(-5,5):0),{see:t.type==='sniper'?.9:.33,w:t.type==='sniper'?.6:.42,len:t.type==='gat'?16:11})}
    hitFx(best,best.x+R(-4,4),best.y+R(-3,3),eh);if(t.type!=='sniper'&&Math.random()<.6)casing(bx+c*4,by+n*4,h,t.ang);if(t.type==='mg'||t.type==='gat')lit(mx,my,.14)}
   snd({rifle:'rifle',mg:'mg',sniper:'sniper',gren:'thump',jav:'rocket',gat:s.laser?'fire':'mg',tank:'boom',drone:'rocket',heli:'mg'}[t.type]);
   {const hit=best;
   if(s.sp==='sniper'){const L=Math.min((W+20-mx)/Math.max(.05,c),n>.001?(H+10-my)/n:n<-.001?(-10-my)/n:1e9),X=mx+c*L,Y=my+n*L;bullet(mx,my,h,X,Y,eh,{see:1,w:.7,len:22});tracers.push({x:mx,y:my,h,X,Y,H:eh,l:.1,m:.1,w:.6,beam:'#ffe2a0'});for(const e of G.en.slice())if(!e.dead&&e.x<W+6&&(e===hit||(e.x-bx)*c+(e.y-by)*n>0&&Math.abs((e.x-bx)*n-(e.y-by)*c)<e.e.r+2)){hitFx(e,e.x,e.y,e.e.air?view.HA:e.e.r>9?15:8);hurt(e,D,t)}}else hurt(hit,D,t);
   if(last&&s.sp==='mg'){let q=null;for(const e of G.en)if(!e.dead&&e.x<W+6&&(!q||e.max>q.max||e.max===q.max&&e.hp>q.hp))q=e;if(q){const H2=q.e.air?view.HA:q.e.r>9?15:8;tracers.push({x:mx,y:my,h,X:q.x,Y:q.y,H:H2,l:.25,m:.25,w:2.2,beam:'#ff9a4a'});hitFx(q,q.x,q.y,H2);pop(q.x,q.y,'Last bullet!',H2+26);hurt(q,1e9,t)}}
   if(s.rail){let q=null,qd=1e9;for(const e of G.en){if(e===hit||e.dead||e.x<hit.x-5)continue;const w=Math.hypot(e.x-hit.x,(e.y-hit.y)*2);if(w<qd){qd=w;q=e}}if(q&&qd<180){tracers.push({x:hit.x,y:hit.y,h:eh,X:q.x,Y:q.y,H:q.e.air?view.HA:5,l:.12,m:.12,w:1.6,beam:'#7fd0ff'});hurt(q,D*.5,t)}}}
  }}
 for(const s of shells){s.t+=dt;if(s.t<0)continue;const k=Math.min(1,s.t/s.f),e=s.tg;if(e&&!e.dead){s.x1=e.x;s.y1=e.y;s.h1=e.e.air?view.HA:e.e.r>9?9:4}
  const u=s.kind==='rocket'||s.kind==='missile'?k*(.45+.55*k):k,ox=s.x==null?s.x0:s.x,oy=s.y==null?s.y0:s.y,oh=s.h==null?s.h0:s.h;s.x=s.x0+(s.x1-s.x0)*u;s.y=s.y0+(s.y1-s.y0)*u;s.h=s.h0+(s.h1-s.h0)*u+Math.sin(Math.PI*u)*s.arc;s.dx=s.x-ox;s.dy=s.y-oy;s.dh=s.h-oh;
  if(s.kind==='rocket'||s.kind==='missile'){const L=Math.hypot(s.dx,s.dy,s.dh),c=Math.min(7,Math.ceil(L/6)),z=s.size;for(let i=0;i<c;i++){const f=i/c;puff(ox+s.dx*f,oy+s.dy*f,oh+s.dh*f,{vx:R(-4,4),vy:R(-4,4),vh:R(0,5),r:3.2*z,r2:R(9,14)*z,l:R(.55,1.1),c:'#f2e6d2',c2:'#a9a398',cm:.3,a:.5})}const q=5/(L||1);puff(s.x-s.dx*q*z,s.y-s.dy*q*z,s.h-s.dh*q*z,{k:2,r:R(11,17)*z,r2:7*z,l:.05,c:'#ffb54d',a:1});puff(s.x-s.dx*q*z*1.8,s.y-s.dy*q*z*1.8,s.h-s.dh*q*z*1.8,{r:8*z,r2:3*z,l:.09,c:'#ff7a20',a:1,add:1})}
  if(k>=1){s.done=1;const air=s.h1>30,sp=s.s.splash,x=s.x1,y=s.y1;if(e&&!s.noinc)e.inc=(e.inc||0)-s.D;let veh=air;for(const o of G.en)if(!o.dead&&o.e.r>9&&!!o.e.air===air&&Math.hypot(o.x-x,o.y-y)<sp*.5+o.e.r)veh=1;
   const z=s.fx;if(air)fireBoom(x,y,z*.8,view.HA,0);else if(s.kind==='shell'){dirtBoom(x,y,z);if(veh)fireBoom(x,y,z*.55,8,0)}else if(s.kind==='gren'){dirtBoom(x,y,z)}else{fireBoom(x,y,z,6,1);if(!veh)dirtBoom(x,y,z*.7)}
   if(!air&&z>18&&Math.random()<.6)view.scorch(x,y,z*.42);if(z>40)shake=Math.max(shake,z>70?9:3);snd('boom');blast(x,y,sp,s.D,s.tw,air?view.HA:0)}}
shells=shells.filter(s=>!s.done);
 for(const f of fires){f.l-=dt;if(Math.random()<dt*36)puff(f.x+R(-26,26),f.y+R(-20,20),R(1,5),{r:R(10,17),r2:5,l:R(.4,.8),c:Math.random()<.5?'#ff6a18':'#ffa63a',a:.9,vh:26,add:1});if(Math.random()<dt*9)puff(f.x+R(-16,16),f.y+R(-14,14),14,{r:9,r2:30,l:1.5,c:'#2f2a26',a:.4,vh:24});
  for(const e of G.en)if(!e.e.air&&!e.dead&&Math.hypot(e.x-f.x,e.y-f.y)<f.r){e.hp-=f.s.dmg*.5*dt;if(e.hp<=0)kill(e,f.tw)}}fires=fires.filter(f=>f.l>0);G.en=G.en.filter(e=>!e.dead)}

function fx(dt){for(const p of parts){p.l-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.h+=p.vh*dt;const k=Math.pow(.05,dt);p.vx*=k;p.vy*=k;if(p.g)p.vh-=p.g*dt;if(p.h<.5)p.h=.5}
 parts=parts.filter(p=>p.l>0);if(parts.length>1900)parts.splice(0,parts.length-1900);flash.i=Math.max(0,flash.i-dt*9);
 for(const e of falls){e.ft-=dt;if(e.e.r>9){const hh=e.e.air?Math.max(6,view.HA-(e.ft0-e.ft)**2*110):13;if(Math.random()<dt*20)puff(e.x+R(-7,7),e.y+R(-5,5),hh,{r:10,r2:38,l:1.8,c:'#3a2a20',c2:'#161412',cm:.3,a:.62,vh:34});if(Math.random()<dt*30)puff(e.x+R(-9,9),e.y+R(-6,6),hh-3,{r:R(10,17),r2:4,l:R(.25,.5),c:'#ffb648',c2:'#f0480f',cm:.7,a:.95,vh:34,add:1})}if(e.k==='heli'&&e.ft<=0){fireBoom(e.x,e.y,40,4,1);dirtBoom(e.x,e.y,22)}}falls=falls.filter(e=>e.ft>0);
 for(const t of tracers)t.l-=dt;tracers=tracers.filter(t=>t.l>0);for(const p of pops){p.l-=dt;p.r+=dt*(p.big?8:22)}pops=pops.filter(p=>p.l>0);if(pops.length>40)pops.splice(0,pops.length-40);shake=Math.max(0,shake-dt*22)}
const pop=(x,y,s,h,big)=>{if(big)for(const p of pops)if(p.big)p.l=Math.min(p.l,.15);pops.push({x,y,s,h,big,r:0,l:big?2:.8})};
function puff(x,y,h,o){parts.push(Object.assign({x,y,h,vx:R(-3,3),vy:R(-3,3),vh:0,m:o.l,rot:R(0,6)},o))}
const lit=(x,y,i)=>{if(i>flash.i)flash={x,y,i:Math.min(1.8,i)}};
// dirt thrown up by a shell in the ground: a column of earth, clods raining down, low dust rolling out
function dirtBoom(x,y,r){const q=Math.min(1,r/40);lit(x,y,r*.022);puff(x,y,4,{k:2,r:r*1.3,r2:r*1.7,l:.07,c:'#ffdf9c',a:1});
 for(let i=0;i<3;i++)puff(x+R(-.2,.2)*r,y+R(-.2,.2)*r,R(2,8),{vh:R(20,50),r:r*.35,r2:r*.7,l:R(.12,.24),c:'#ff9a3c',a:.8,add:1});
 for(let i=0;i<12+r/4;i++){const u=Math.random(),a=R(0,TAU),d=(1-u*.6)*r*1.1;puff(x,y,2+u*6,{vx:Math.cos(a)*d,vy:Math.sin(a)*d,vh:(1+u*4.6)*r,g:r*5.4,r:r*R(.42,.62),r2:r*R(.95,1.5),l:R(.8,1.4),c:i%3?'#54381c':'#6e4c28',c2:'#9a7a50',cm:.95,a:.95})}
 for(let i=0;i<16+r/2;i++){const a=R(0,TAU),d=R(.5,2.6)*r;puff(x,y,3,{k:3,vx:Math.cos(a)*d,vy:Math.sin(a)*d,vh:R(1.8,5.6)*r+20,g:230,r:R(2,5)*(.7+q*.6),r2:2,l:R(.6,1.25),c:i%3?'#452e16':'#6b4a26',a:1})}
 for(let i=0;i<8;i++){const a=i/8*TAU+R(0,.5);puff(x,y,2,{vx:Math.cos(a)*r*2.3,vy:Math.sin(a)*r*2.3,vh:4,r:r*.5,r2:r*1.15,l:R(.9,1.6),c:'#b0905f',a:.5})}}
// burning fuel: fireball that rolls up and turns to black smoke, sparks, bits of metal
function fireBoom(x,y,r,h=6,dark=1){r*=1.25;lit(x,y,r*.036);puff(x,y,h+r*.2,{k:2,r:r*2.1,r2:r*2.8,l:.07,c:'#ffd58a',a:1});
 for(let i=0;i<5+r/10;i++){const a=R(0,TAU),d=R(.4,2.2)*r;puff(x,y,h+R(0,.3)*r,{vx:Math.cos(a)*d,vy:Math.sin(a)*d,vh:R(.5,1.5)*r,r:r*.45,r2:r*R(.8,1.15),l:R(.28,.55),c:'#ff9a34',c2:'#d83a0c',cm:.5,a:.62,add:1})}
 for(let i=0;i<6+r/8;i++){const a=R(0,TAU),d=R(.4,2.4)*r;puff(x,y,h+R(0,.4)*r,{vx:Math.cos(a)*d,vy:Math.sin(a)*d,vh:R(.6,1.7)*r,r:r*.4,r2:r*R(.9,1.45),l:R(.9,1.7)*(dark?1:.6),c:'#ff8a2a',c2:dark?'#1f1b19':'#6b645b',cm:.28,a:.82})}
 for(let i=0;i<8+r/4;i++){const a=R(0,TAU),d=R(1.2,4.4)*r;puff(x,y,h+3,{k:2,vx:Math.cos(a)*d,vy:Math.sin(a)*d,vh:R(1,4)*r,g:240,r:R(2.5,5),r2:1,l:R(.35,.8),c:i%2?'#ffb64a':'#ff7a22',a:1})}
 for(let i=0;i<r/5;i++){const a=R(0,TAU),d=R(.8,2.6)*r;puff(x,y,h+3,{k:3,vx:Math.cos(a)*d,vy:Math.sin(a)*d,vh:R(1.5,4)*r,g:230,r:R(1.4,3.4),r2:1.5,l:R(.7,1.3),c:'#2a2522',a:1})}}
const boom=(x,y,r,h=3)=>fireBoom(x,y,r*.85,h,r>26);
// flash at the barrel: star plus a tongue of fire pointing where the gun points, then a wisp of smoke
function muzzle(x,y,h,a,z,sm=.3){const c=Math.cos(a),n=Math.sin(a);puff(x+c*z*.25,y+n*z*.25,h,{k:2,r:z*R(1.1,1.7),r2:z*.9,l:.062,c:'#ffd98a',a:1});for(let i=1;i<4;i++)puff(x+c*z*i*.36,y+n*z*i*.36,h,{r:z*(.75-i*.15),r2:z*.35,l:.065,c:i>1?'#ff8f2e':'#ffe6a6',a:.95,add:1});if(Math.random()<sm)puff(x+c*z*.5,y+n*z*.5,h,{vx:c*z*2.2,vy:n*z*2.2,vh:7,r:z*.35,r2:z*1.25,l:.55,c:'#cfc8b9',a:.3})}
function blastBack(x,y,h,a,z){for(let i=0;i<7;i++){const q=a+Math.PI+R(-.35,.35),d=R(1.5,5)*z;puff(x,y,h,{vx:Math.cos(q)*d,vy:Math.sin(q)*d,vh:R(2,10),r:z*.5,r2:z*R(1.3,2),l:R(.5,1.1),c:'#d9d3c6',a:.5})}}
function bullet(x,y,h,X,Y,H,o={}){const L=Math.hypot(X-x,Y-y,H-h),m=Math.max(.03,L/1500);tracers.push({x,y,h,X,Y,H,l:m,m,w:.42,len:11,hid:Math.random()>(o.see==null?.3:o.see),...o})}
function hitFx(e,x,y,h){if(e&&e.e.r>9){if(Math.random()<.6)puff(x,y,h,{k:2,r:R(5,9),r2:3,l:.06,c:'#ffe2a0',a:1});for(let i=0;i<2;i++)puff(x,y,h,{k:2,vx:R(-60,60),vy:R(-60,60),vh:R(20,80),g:240,r:2.4,r2:1,l:R(.15,.35),c:'#ffc15a',a:1})}
 else if(Math.random()<.55){puff(x+R(-7,7),y+R(-6,6),1,{vh:R(16,34),g:60,r:2.2,r2:R(6,10),l:R(.3,.5),c:'#8d7650',a:.55});puff(x+R(-7,7),y+R(-6,6),1,{k:3,vx:R(-20,20),vy:R(-20,20),vh:R(30,70),g:230,r:1.2,r2:.8,l:.4,c:'#5a4730',a:1})}}
const casing=(x,y,h,a)=>puff(x,y,h,{k:3,vx:Math.cos(a+1.7)*R(20,45),vy:Math.sin(a+1.7)*R(20,45),vh:R(30,60),g:230,r:1.3,r2:1.1,l:.5,c:'#d9a93f',a:1});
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
function star(x,y,r){X.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,d=i%2?r*.45:r;X.lineTo(x+Math.cos(a)*d,y+Math.sin(a)*d)}X.closePath();X.stroke();X.fill()}
// Purple Heart: ribbon on top, purple heart with a gold rim
const HEART='M20 62C8 52 3 45 3 38.500 3 33 7 30 11.500 30 15.500 30 18.500 32 20 35 21.500 32 24.500 30 28.500 30 33 30 37 33 37 38.500 37 45 32 52 20 62Z',
 MEDSVG='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="120" height="192" viewBox="0 0 40 64"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f7e6b0"/><stop offset=".45" stop-color="#c99a45"/><stop offset=".6" stop-color="#e9cd84"/><stop offset="1" stop-color="#8a5f22"/></linearGradient><linearGradient id="p" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7a4a9c"/><stop offset="1" stop-color="#38194f"/></linearGradient><linearGradient id="r" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#42265c"/><stop offset=".5" stop-color="#6a4488"/><stop offset="1" stop-color="#3b2153"/></linearGradient></defs><path d="M9 1H31V19L20 27 9 19Z" fill="url(#r)" stroke="#1d1226" stroke-width="1.500"/><path d="M9.800 1.800H12.300V20.200L9.800 18.500ZM30.200 1.800H27.700V20.200L30.200 18.500Z" fill="#e6dfd0"/><circle cx="20" cy="29" r="3.200" fill="none" stroke="url(#g)" stroke-width="2"/><path d="'+HEART+'" fill="url(#g)" stroke="#2a1c0c" stroke-width="1.500"/><path d="'+HEART+'" transform="translate(20 45) scale(.74) translate(-20 -45)" fill="url(#p)"/><path d="M17 51.500C17.500 49.500 18 48.500 17.600 47 16 45.500 16 41 18.500 39.500 21 38.300 23.500 39.500 23.600 41.800L24.600 44 23.600 44.600 23.500 46.500 21.800 47C21.800 48.500 22.800 50 23.500 51.500Z" fill="url(#g)"/></svg>'),MEDIMG=new Image();MEDIMG.src=MEDSVG;
function medal(x,y,k){if(MEDIMG.complete&&MEDIMG.naturalWidth)X.drawImage(MEDIMG,x-4.5*k,y-7.2*k,9*k,14.4*k)}
const MEDAL='<img class="md" alt="" src="'+MEDSVG+'">',starsOf=t=>t.lv===MAXLV?MEDAL:'<em>'+'★'.repeat(t.lv-1)+'</em>';
const quad=(i,h)=>{X.beginPath();[[-27,6],[27,6],[27,H-6],[-27,H-6]].forEach(([a,b],k)=>{const q=P2(WALLX[i]+a,b,h);k?X.lineTo(...q):X.moveTo(...q)});X.closePath()};
const tapAt=t=>P2(t.hx||t.x,t.hy||t.y,t.type==='heli'?HOV+26:WH+44);
const barAt=i=>P2(WALLX[i],-6,WH+36);
function draw(ms){if(!G)return;view.render({time,tw:G.tw,walls:G.w,en:G.en,falls,parts,tracers,shells,flash,shake},ms);
 X.setTransform(dpr,0,0,dpr,0,0);X.clearRect(0,0,cw,ch);if(paused)return;X.lineCap=X.lineJoin='round';X.textAlign='center';
 for(let i=0;i<3;i++){const w=G.w[i];if(!w){if(i===2&&!G.w[1]&&!(sel&&sel.wall===2))continue;const on=sel&&sel.wall===i,ok=G.cash>=WCOST[i];quad(i,1);X.fillStyle=on?'rgba(255,226,138,.2)':'rgba(255,248,220,.07)';X.fill();X.setLineDash([7,7]);X.strokeStyle=on?'#ffe28a':ok?'rgba(255,248,220,.85)':'rgba(255,248,220,.4)';X.lineWidth=2;X.stroke();X.setLineDash([]);const q=P2(WALLX[i],H/2,2);plus([q[0],q[1]-22],on);txt('Wall',q[0],q[1]+4,14,'#fff8dc');txt('$'+WCOST[i],q[0],q[1]+21,15,ok?'#ffe08a':'#cfc8ac');continue}
  if(sel&&sel.wall===i){quad(i,WH);X.strokeStyle='#ffe28a';X.lineWidth=2.5;X.stroke()}
  const sa=sel&&sel.slot&&sel.slot[0]===i&&sel.pick?fitAt(i,sel.slot[1],T[sel.pick].size):-1;for(let c=0;c<CELLS;c++){if(takenBy(i,c))continue;const on=sel&&sel.slot&&sel.slot[0]===i&&(sa>=0?c>=sa&&c<sa+T[sel.pick].size:sel.slot[1]===c),y=c*CW;X.beginPath();[[-19,1.5],[21,1.5],[21,CW-1.5],[-19,CW-1.5]].forEach(([a,b],k)=>{const q=P2(WALLX[i]-3+a,y+b,WH+1);k?X.lineTo(...q):X.moveTo(...q)});X.closePath();X.fillStyle=on?'rgba(255,226,138,.55)':'rgba(255,248,220,.1)';X.fill();X.strokeStyle=on?'#ffe28a':'rgba(255,248,220,.5)';X.lineWidth=on?2.4:1.2;X.stroke()}
  const q=barAt(i),f=w.hp/wmax(w.lv);X.fillStyle='rgba(18,15,8,.75)';X.fillRect(q[0]-27,q[1]-4,54,9);X.fillStyle=w.fl>0?'#fff':f>.5?'#b9d64e':f>.25?'#f2c14b':'#f0693a';X.fillRect(q[0]-25.5,q[1]-2.5,51*f,6)}
 {let x0=null,rg=0;if(sel&&sel.t){x0=sel.t.x;rg=sel.t.s.range}else if(sel&&sel.slot&&sel.pick){x0=WALLX[sel.slot[0]]-2;rg=stat(sel.pick,1).range}
  if(x0!=null){const xs=WALLX[G.w[2]?2:G.w[1]?1:0]+28,lx=P2(x0+rg,H/2,2)[0],a=P2(xs,-14,2),b=P2(xs,H+14,2);X.beginPath();X.moveTo(...a);X.lineTo(lx,a[1]);X.lineTo(lx,b[1]);X.lineTo(...b);X.closePath();X.fillStyle='rgba(255,236,170,.1)';X.fill();X.beginPath();X.moveTo(lx,a[1]);X.lineTo(lx,b[1]);X.strokeStyle='rgba(255,236,170,.9)';X.lineWidth=2;X.stroke()}}
 for(const t of G.tw){const q=P2(t.x-20,t.y+Math.min(15,t.size*CW/2-2),WH-1),on=sel&&sel.t===t;X.strokeStyle='rgba(25,20,8,.7)';X.lineWidth=2;X.fillStyle=on?'#fff':'#f6c84f';if(t.lv===MAXLV)medal(q[0],q[1],on?1.2:1);else for(let i=0;i<t.lv-1;i++)star(q[0]+(i-(t.lv-2)/2)*9.5,q[1],4.6);
  if(canTap(t)){const w=tapAt(t),k=1+Math.sin(time*6)*.08;X.beginPath();X.roundRect(w[0]-21*k,w[1]-11*k,42*k,22*k,11*k);X.fillStyle='#7a35b8';X.fill();X.strokeStyle='#f6c84f';X.lineWidth=2;X.stroke();txt('TAP',w[0],w[1]+5,14,'#fff')}}
 for(const e of G.en)if(e.hp<e.max){const q=P2(e.x,e.y,e.e.air?view.HA+30:e.k==='panzer'?74:e.k==='boss'?68:e.e.r>9?40:23),w=e.k==='panzer'?60:e.k==='boss'?52:e.e.r>9?32:12,h=e.e.r>9?3.4:2.2;X.fillStyle='rgba(18,15,8,.7)';X.fillRect(q[0]-w/2-1,q[1]-1,w+2,h+2);X.fillStyle=e.hp/e.max>.4?'#ffb05a':'#f0693a';X.fillRect(q[0]-w/2,q[1],w*Math.max(0,e.hp/e.max),h)}
 for(const p of pops){X.globalAlpha=Math.min(1,p.l*2.5);const q=p.big?[cw*.6,ch*.36-p.r]:P2(p.x,p.y,p.h+p.r);txt(p.s,q[0],q[1],p.big?22:13,'#ffe08a',p.big?800:700)}X.globalAlpha=1}
let fitted=0,rot=0,VW=1,VH=1;function fit(){VW=innerWidth;VH=innerHeight;
 // the home screen app on iPhone can report a height that is too short, so trust the real screen there
 if(navigator.standalone||matchMedia('(display-mode: standalone)').matches){const a=Math.min(screen.width,screen.height),b=Math.max(screen.width,screen.height),land=VW>VH;VW=land?b:a;VH=land?a:b}
 rot=VH>VW;const a=$('app');a.classList.toggle('rot',!!rot);a.style.width=(rot?VH:VW)+'px';a.style.height=(rot?VW:VH)+'px';a.style.transform=rot?'translateX('+VW+'px) rotate(90deg)':'';
 document.documentElement.style.minHeight=document.body.style.minHeight=VH+'px';
 const s=$('stage'),w=s.clientWidth,h=s.clientHeight,d=Math.min(3,devicePixelRatio||1);if(!w||!h||w===cw&&h===ch&&d===dpr&&fitted)return;fitted=1;cw=w;ch=h;dpr=d;cv.width=cw*dpr;cv.height=ch*dpr;view.fit(cw,ch)}
/* ---------- interface ---------- */
let sig='';
function hud(){$('cash').textContent='$'+Math.floor(G.cash).toLocaleString();$('wave').textContent='Wave '+(G.wave<=WIN&&!G.won?G.wave+'/'+WIN:G.wave);
 const c=v=>+(G.cash>=v);$('go').style.display=G.wave&&!G.hold?'none':'';const gh='Start wave '+(G.wave+1)+'<small>'+(meta.stop?'Stops after this round':'Waves keep coming')+'</small>';if($('go')._h!==gh)$('go').innerHTML=$('go')._h=gh;let s;if(!sel)s='n'+G.wave+G.sup+c(SUPC[G.sup])+Math.ceil(repAll()/5)+G.w[0].lv+c(WUP[G.w[0].lv]);else if(sel.t)s='t'+canTap(sel.t)+sel.t.used+sel.t.tm+sel.t.lv+c(upCost(sel.t));else if(sel.wall!=null){const w=G.w[sel.wall];s='w'+sel.wall+(w?w.lv+'|'+Math.ceil(w.hp)+c(WUP[w.lv]):c(WCOST[sel.wall]))}else s='s'+sel.slot+Object.values(T).map(t=>c(t.cost)).join('');if(s!==sig){sig=s;panel()}else if(sel&&sel.slot)buyBtn()}
function ui(){sig='';hud()}
function btn(cls,html,fn){const b=document.createElement('button');b.className=cls;b.innerHTML=html;b.onclick=fn;return b}
function info(h,t){const d=document.createElement('div');d.className='info';d.innerHTML='<h3>'+h+'</h3>'+t;return d}
const no=c=>G.cash<c?' no':'';
// the troop card: what it is and how many spaces it takes. No stats (user's choice)
function spaces(n){return n+(n>1?' spaces':' space')}function side(k,name,own){const b=T[k];$('side').innerHTML='<h3>'+name+'</h3><p>'+b.desc+'</p><div class="sp"><b>Takes '+spaces(b.size)+'</b>'+'<i></i>'.repeat(b.size)+'</div><div class="spc">'+MEDAL+'<div><b>'+SPEC[k][0]+'</b> <u>'+(own?'unlocked':'5th upgrade')+'</u><br>'+SPEC[k][1]+'</div></div>';$('side').style.display='block'}
let lastPick='rifle';
function buyBtn(){const[w,c]=sel.slot,k=sel.pick,b=T[k],room=fitAt(w,c,b.size)>=0,B=$('buy'),ok=G.cash>=b.cost,h=room?(ok?'Buy<small>$'+b.cost+'</small>':'Buy<small>Need $'+Math.ceil(b.cost-G.cash)+' more</small>'):'No room<small>Pick a smaller one</small>';B.style.display='block';B.className=room&&ok?'':'no';if(B._h!==h)B.innerHTML=B._h=h;B.onclick=()=>buy(w,c,k)}
function panel(){$('side').style.display='none';$('buy').style.display='none';const P=$('panel'),sl=P.scrollLeft,was=P._k,k0=sel&&sel.slot?'s':'';P._k=k0;P.innerHTML='';if(k0&&was)requestAnimationFrame(()=>{P.scrollLeft=sl});
 if(sel&&sel.slot){if(!sel.pick)sel.pick=lastPick;const[w,c]=sel.slot;for(const k of Object.keys(T).sort((a,b)=>T[a].cost-T[b].cost)){const b=T[k],room=fitAt(w,c,b.size)>=0;P.append(btn('unit'+(room?no(b.cost):' no')+(sel.pick===k?' on':''),'<img alt="" src="'+ICON[k]+'"><span>'+b.n+'<b>$'+b.cost+'</b><i>'+(room?b.size+(b.size>1?' spaces':' space'):'No room')+'</i></span>',()=>{lastPick=sel.pick=k;ui()}))}side(sel.pick,T[sel.pick].n);buyBtn();return}
 if(sel&&sel.t){const t=sel.t,b=T[t.type],s=t.s,cl=x=>Math.max(1,Math.min(10,Math.round(x))),c=upCost(t);
  P.append(info(b.n+' '+starsOf(t),'Takes '+spaces(b.size)));
  side(t.type,b.n+' '+starsOf(t),t.lv===MAXLV);
  if(t.lv<MAXLV){const u=upInfo(t);P.append(btn('opt'+no(c),'<strong>'+(t.lv===5?MEDAL:'★ ')+u[0]+' <b>$'+c.toLocaleString()+'</b></strong>'+u[1],()=>upgrade(t)))}
  else if(t.type==='himars'||t.type==='heli')P.append(btn('opt'+(canTap(t)?'':' no'),'<strong>'+MEDAL+SPEC[t.type][0]+'</strong>'+(canTap(t)?'Tap to use it now':t.used?'Used this round':'Ready for the next round'),()=>{special(t);ui()}));
  P.append(btn('opt','<strong>Aim: <b>'+(t.tm?'Strongest':'Closest')+'</b></strong>Tap for '+(t.tm?'closest':'strongest'),()=>{t.tm=+!t.tm;save();ui()}));
  P.append(btn('sell','Sell<small>+$'+sellFor(t)+'</small>',()=>sell(t)));return}
 if(sel&&sel.wall!=null){const i=sel.wall,w=G.w[i];if(!w){P.append(info(WNAME[i],'12 more spaces for troops, closer to the fight. The enemy has to break it first.'),btn('opt'+no(WCOST[i]),'<strong>Build wall <b>$'+WCOST[i]+'</b></strong>'+wmax(G.w[0].lv)+' health',()=>buildWall(i)));return}
  P.append(info(WNAME[i],WLN[w.lv]+'<br>'+Math.ceil(w.hp)+' / '+wmax(w.lv)+' health'));if(w.lv<3)P.append(btn('opt'+no(WUP[w.lv]),'<strong>'+WLN[w.lv+1]+' <b>$'+WUP[w.lv]+'</b></strong>'+'All walls: '+wmax(w.lv+1)+' health',()=>upWall()));const c=repCost(i);P.append(btn('opt'+(c?'':' no'),'<strong>Repair <b>'+(c?'$'+c:'')+'</b></strong>'+(c?'Back to full health':'No damage'),()=>repair([i])));return}
 const wv=waveOf(G.wave+1),has=k=>wv.some(q=>q.t===k);P.append(info('Next'+(wv.hp>=1.05?' (health ×'+wv.hp.toFixed(1)+')':'')+': '+wv.map(q=>q.n+' '+(q.n===1?E[q.t].n.replace(/s$/,''):E[q.t].n)).join(', '),wv.rush?'An assault: fast attacks for a full minute, with Panzers rolling in behind them.':has('ali')?'Alligators are armored choppers. They fire missiles at your front wall and take far more hits.':has('panzer')?'Panzers are their best tanks. Slow, but very hard to stop.':has('boss')?'The big one. Everything you have, on it.':has('heli')?'Choppers are fast and go straight for your front wall.':has('tank')?'Slow, but it takes a lot of hits.':has('truck')?'Stop trucks before they unload.':has('runner')?'Bombers blow up on your wall.':'Tap a spot on the wall to place troops.'));
 const c=repAll();if(c)P.append(btn('opt sm','<strong>Repair <b>$'+c+'</b></strong>All walls',()=>repair([0,1,2])));
 if(G.w[0].lv<3){const l=G.w[0].lv;P.append(btn('opt sm'+no(WUP[l]),'<strong>Walls <b>$'+WUP[l]+'</b></strong>'+WLN[l+1]+', '+wmax(l+1),()=>upWall()))}
 if(G.sup<5)P.append(btn('opt sm'+no(SUPC[G.sup]),'<strong>Supply <b>$'+SUPC[G.sup]+'</b></strong>+$'+SUP[G.sup+1]+' a wave'+(G.sup?', now $'+SUP[G.sup]:''),supply))}
cv.addEventListener('pointerdown',ev=>{if(paused||!G)return;const x=rot?ev.clientY:ev.clientX,y=rot?VW-ev.clientX:ev.clientY;let b=null,bd=27;
 for(const t of G.tw){for(const h of t.type==='heli'?[WH+4,HOV]:[WH+9]){const q=P2(t.x,t.y,h),d=Math.max(0,Math.hypot(q[0]-x,q[1]-y)-(t.size-1)*11);if(d<bd){bd=d;b={t}}}}
 // a ready special always wins the tap: its TAP badge or the troop itself
 for(const t of G.tw)if(canTap(t)){const q=tapAt(t);if(Math.abs(q[0]-x)<27&&Math.abs(q[1]-y)<17){b={t};bd=0}}
 const hot=b&&b.t&&canTap(b.t);
 if(!hot)for(let i=0;i<3;i++)if(G.w[i])for(let c=0;c<CELLS;c++){if(takenBy(i,c))continue;const q=P2(WALLX[i]-3,cellY(c),WH+1),d=Math.hypot(q[0]-x,q[1]-y);if(d<bd){bd=d;b={slot:[i,c]}}}
 if(!hot)for(let i=0;i<3;i++){if(!G.w[i]&&i===2&&!G.w[1])continue;if(G.w[i]){const q=barAt(i);if(Math.abs(q[0]-x)<23&&Math.abs(q[1]-y)<16)b={wall:i}}else for(let k=0;k<=12;k++){const q=P2(WALLX[i],k/12*H,2),d=Math.hypot(q[0]-x,q[1]-y);if(d<bd){bd=d;b={wall:i}}}}
 sel=b;
 if(b==null)sel=null;else if(b.t)special(b.t);ui()});
$('go').onclick=()=>{if(!paused&&(!G.wave||G.hold)){G.hold=0;nextWave()}};$('speed').onclick=()=>{speed=3-speed;$('speed').classList.toggle('x2',speed>1)};
const mutei=()=>$('snd').textContent=meta.mute?'🔇':'🔊';$('snd').onclick=()=>{meta.mute=+!meta.mute;mutei();store()};mutei();
const skipi=()=>{const b=$('skip');b.className=meta.stop?'off':'';b.setAttribute('aria-pressed',!meta.stop)};$('skip').onclick=()=>{meta.stop=+!meta.stop;skipi();store();pop(0,0,meta.stop?'Stops after this round':'Rounds keep coming',0,1)};skipi();
$('menu').onclick=()=>home();
const done=()=>Math.max(0,G.wave-Object.keys(G.live).length),medalsNow=()=>{const k=Math.floor(G.wave/10);return k*(k+1)/2},md=n=>n+(n===1?' medal':' medals');let lastScreen=()=>{};
function show(title,text,btns){paused=true;const o=$('ov'),y=o.scrollTop;o.innerHTML='';const b=document.createElement('div');b.className='box';const l=document.createElement('div'),r=document.createElement('div');l.innerHTML='<h1>'+title+'</h1><p>'+text+'</p>';for(const[t,f,a]of btns)l.append(btn('big'+(a?' alt':''),t,f));
 const h=document.createElement('div');h.className='mh';h.innerHTML='<span>Permanent upgrades</span><span>'+meta.medals+' medals</span>';r.append(h);
 for(const k in PERK){const v=meta.perk[k],c=PCOST[v];r.append(btn('perk'+(c==null||meta.medals<c?' no':''),'<div><strong>'+PERK[k].n+' '+v+'/4</strong>'+PERK[k].d+'</div><b>'+(c==null?'Max':c+' medals')+'</b>',()=>{if(c==null||meta.medals<c)return snd('no');meta.medals-=c;meta.perk[k]++;snd('up');store();lastScreen()}))}
 b.append(l,r);o.append(b);$('app').classList.add('menu');o.scrollTop=y}
function play(){$('app').classList.remove('menu');paused=false;restat();ui()}
function start(){newRun();play()}
function home(){lastScreen=home;const a=G&&!G.over&&(G.wave>0||G.tw.length);show('Hold the Road','Their army comes from the right. Put your elites on the wall, build up to 3 walls, and don’t let the back one fall. Waves come nonstop. Beat 100 waves to win, then keep going forever.'+(meta.best?' Best so far: wave '+meta.best+'.':''),a?[['Keep playing',play],['Retreat for '+md(medalsNow()),()=>end(false,true),1]]:[['Start',start]])}
let end=(win,quit)=>{const w=win?WIN:done();meta.best=Math.max(meta.best,w);
 if(win){meta.won++;takeSnap();snd('up');lastScreen=()=>show('You beat the game','All 100 waves held. From here the waves are random and never end. How far can you get?',[['Keep going',play],['Retreat for '+md(medalsNow()),()=>end(false,true),1]]);return lastScreen()}
 const got=medalsNow();G.over=1;meta.medals+=got;snap=null;store();lastScreen=()=>show(quit?'Fell back':'Back wall fell','You cleared '+w+' waves and earned '+md(got)+'. '+'Every 10 waves you reach pays more medals than the last 10.',[['Go again',start]]);lastScreen()};
let lt=0;function frame(t){const ms=t-lt,dt=Math.min(.05,ms/1000||0);lt=t;if(!paused&&G){for(let i=0;i<speed&&!paused;i++){time+=dt;update(dt);fx(dt)}hud()}draw(ms);requestAnimationFrame(frame)}
function boot(){try{view=makeView({HOV,WALLX,canvas:$('gl'),W,H})}catch(e){$('load').textContent='This needs 3D graphics, and they are not available in this viewer. Open it in Safari.';console.error(e);return}
 ICON=view.icons(Object.keys(T));newRun(snap||undefined);fit();addEventListener('resize',fit);addEventListener('orientationchange',()=>{for(const t of[60,300,800])setTimeout(fit,t)});new ResizeObserver(fit).observe($('stage'));for(const t of[60,300,800])setTimeout(fit,t);if(window.visualViewport)visualViewport.addEventListener('resize',fit);document.addEventListener('visibilitychange',()=>{if(!document.hidden)setTimeout(fit,100)});draw(16);$('load').remove();home();requestAnimationFrame(frame)}
$('gl').addEventListener('webglcontextlost',e=>{e.preventDefault();store();location.reload()});// wait a moment for the newest version check, so the game never reloads after it is on screen
Promise.race([window.HTRV||0,new Promise(r=>setTimeout(r,1500))]).then(go=>{window.HTRB=1;if(go!=='reload')setTimeout(boot,60)});
if(location.hash==='#t')window.HTR={ev:s=>eval(s)};
