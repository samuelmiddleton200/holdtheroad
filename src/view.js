import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
const TAU=Math.PI*2,V=(x,y,z)=>new THREE.Vector3(x,y,z),lerp=(a,b,t)=>a+(b-a)*t,sst=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
let seed=11;const rnd=(a=0,b=1)=>{seed=(seed*16807)%2147483647;return a+seed/2147483647*(b-a)};
/* ---- noise ---- */
const NS=256,NT=new Float32Array(NS*NS);for(let i=0;i<NS*NS;i++)NT[i]=rnd();
function vn(x,y){const X=Math.floor(x),Y=Math.floor(y);let u=x-X,v=y-Y;u=u*u*(3-2*u);v=v*v*(3-2*v);const a=X&255,b=(X+1)&255,c=(Y&255)*256,d=((Y+1)&255)*256;
 return (NT[c+a]*(1-u)+NT[c+b]*u)*(1-v)+(NT[d+a]*(1-u)+NT[d+b]*u)*v}
const fbm=(x,y,o=4)=>{let s=0,a=.5;for(let i=0;i<o;i++){s+=a*vn(x,y);x=x*2.03+17;y=y*2.03+9;a*=.5}return s/(1-Math.pow(.5,o))};

/* ---- model builder: every part keeps its own colour, merged into one mesh ---- */
const _m=new THREE.Matrix4(),_q=new THREE.Quaternion(),_e=new THREE.Euler(),_c=new THREE.Color();
class Mod{
 constructor(){this.p=[]}
 add(g,col,p=[0,0,0],r=[0,0,0],m=0,s=[1,1,1]){return this.mx(g,col,new THREE.Matrix4().compose(V(...p),new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)),V(...s)),m)}
 mx(g,col,M,m=0){g=g.index?g.toNonIndexed():g.clone();g.applyMatrix4(M);this.p.push({g,col,m});return this}
 limb(a,b,r,col,m=0,r2){const A=V(...a),B=V(...b),d=B.clone().sub(A),l=d.length();const g=r2!=null?new THREE.CylinderGeometry(r2,r,l,10):new THREE.CapsuleGeometry(r,l,2,8);
  return this.mx(g,col,new THREE.Matrix4().compose(A.add(B).multiplyScalar(.5),new THREE.Quaternion().setFromUnitVectors(V(0,1,0),d.normalize()),V(1,1,1)),m)}
 mod(o,p=[0,0,0],r=[0,0,0],s=1){const M=new THREE.Matrix4().compose(V(...p),new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)),V(s,s,s));for(const q of o.p){const g=q.g.clone();g.applyMatrix4(M);this.p.push({g,col:q.col,m:q.m})}return this}
 geo(ao=14){let n=0;for(const q of this.p)n+=q.g.attributes.position.count;const P=new Float32Array(n*3),N=new Float32Array(n*3),C=new Float32Array(n*3),U=new Float32Array(n*2),G=new THREE.BufferGeometry();let i=0;
  for(let m=0;m<3;m++){const s=i;for(const q of this.p)if(q.m===m){const a=q.g.attributes.position,b=q.g.attributes.normal;_c.set(q.col);for(let k=0;k<a.count;k++,i++){
    const x=a.getX(k),y=a.getY(k),z=a.getZ(k),nx=b.getX(k),ny=b.getY(k),nz=b.getZ(k);P.set([x,y,z],i*3);N.set([nx,ny,nz],i*3);
    const f=ao?lerp(.55,1,sst(-1,ao,y))*(ny<-.4?.6:1):1;C.set([_c.r*f,_c.g*f,_c.b*f],i*3);
    const X=Math.abs(nx),Y=Math.abs(ny),Z=Math.abs(nz);U.set(Y>=X&&Y>=Z?[x/22,z/22]:X>=Z?[z/22,y/22]:[x/22,y/22],i*2)}}
   if(i>s)G.addGroup(s,i-s,m)}
  G.setAttribute('position',new THREE.BufferAttribute(P,3));G.setAttribute('normal',new THREE.BufferAttribute(N,3));G.setAttribute('color',new THREE.BufferAttribute(C,3));G.setAttribute('uv',new THREE.BufferAttribute(U,2));return G}
}
const box=(w,h,d,r=.3)=>new RoundedBoxGeometry(w,h,d,1,Math.min(r,w/2.1,h/2.1,d/2.1)),cyl=(a,b,h,n=14)=>new THREE.CylinderGeometry(a,b,h,n),sph=(r,n=14)=>new THREE.SphereGeometry(r,n,Math.ceil(n*.7)),dome=r=>new THREE.SphereGeometry(r,16,8,0,TAU,0,Math.PI*.54);
function prism(pts,d,b=.5){const s=new THREE.Shape(pts.map(p=>new THREE.Vector2(...p))),g=new THREE.ExtrudeGeometry(s,{depth:d-2*b,bevelEnabled:true,bevelSize:b,bevelThickness:b,bevelSegments:1});g.translate(0,0,-d/2+b);return g}
const HP=Math.PI/2,GUN='#34373c',WOOD='#6b4a2c',SKIN='#cf9a74';

function legs(m,u,boot,z){m.limb([0,0,z],[.5,-3.6,z*1.15],1.45,u).limb([.5,-3.6,z*1.15],[0,-6.6,z*1.15],1.15,u).add(box(3.9,1.8,2.2,.7),boot,[.7,-7.3,z*1.15]).add(box(1.4,1.7,2.1,.4),'#3b3a2c',[1.4,-3.7,z*1.15])}
function torso(m,o){const {u,v,h}=o;
 m.add(new THREE.CapsuleGeometry(2.45,4.2,4,12),u,[0,10.9,0],[0,0,0],0,[1,1,1.22]).add(box(4.9,5,6.1,.9),v,[.1,11.6,0]).add(box(5.2,1.1,6.3,.4),'#2e2a20',[0,8.6,0]);
 for(const z of[-1.9,0,1.9])m.add(box(1.3,2.1,1.6,.35),v,[2.8,10.4,z]);
 if(o.pack!==0)m.add(box(3,5.4,5,1),o.pk||v,[-3.6,12,0]).add(cyl(1,1,5.6,10),'#7d7350',[-3.7,15.2,0],[HP,0,0]);
 m.add(sph(2.05),SKIN,[.35,17,0]).add(cyl(1.1,1.3,1.6,10),SKIN,[0,15.2,0]).add(box(.5,.6,2.6,.2),'#33241b',[2.15,17.2,0]);
 if(o.beret)m.add(sph(2.6),h,[-.3,18.7,.2],[.25,0,.1],0,[1.08,.42,1.08]);else m.add(dome(2.75),h,[.05,17.2,0],[0,0,-.08],0,[1.1,1,1]).add(cyl(2.95,3.05,.4,18),h,[.15,17.1,0],[0,0,-.08],0,[1.12,1,1]).add(new THREE.TorusGeometry(2.72,.22,5,18),'#2c2b20',[.1,18,0],[HP,0,0],0,[1.08,1,1]);}
function arms(m,u,g){m.limb([0,13.6,3.1],[1.4,10.9,4],1.05,u).limb([1.4,10.9,4],[4,11.6,1.8],.9,u).limb([0,13.6,-3.1],[3.2,11.3,-3.1],1.05,u).limb([3.2,11.3,-3.1],[g?6.6:4,12,.2],.9,u).add(sph(.95,8),'#4a4030',[4.2,11.7,1.6]).add(sph(.95,8),'#4a4030',[g?6.9:4.2,12.1,.4]);}
function rifle(m,long){m.add(box(6,1.5,1,.25),GUN,[5,12.4,1],[0,0,0],1).add(cyl(.32,.32,long?12:6.5,8),GUN,[(long?13.5:10.8),12.6,1],[0,0,HP],1).add(box(3.6,1.7,.9,.3),long?'#59603c':WOOD,[.8,12.1,1]).add(box(1.1,2.8,.7,.2),GUN,[5.6,10.9,1],[0,0,.18],1).add(box(3.4,1.1,1.1,.3),WOOD,[8,12.4,1]);
 if(long)m.add(cyl(.55,.55,4.2,10),'#17181b',[4.6,14,1],[0,0,HP],1)}
function elite(m,o){for(const z of[-1,1])m.add(sph(2.1,10),o.v,[-.1,14.2,z*3.5],[0,0,0],1,[1.15,.75,1]);m.add(box(1,1.5,3.6,.35),'#e8a93a',[2.5,17.5,0],[0,0,0],2).add(box(1.2,4.2,5.2,.5),o.v,[2.7,12.6,0],[0,0,0],1)}
function soldier(o={}){const m=new Mod();o={u:'#6f8a4a',v:'#48573a',h:'#5f7d43',...o};
 if(o.kneel){torso(m,o);elite(m,o);arms(m,o.u,o.gun);m.limb([0,8,1.6],[4,7.4,2.6],1.5,o.u).limb([4,7.4,2.6],[3.6,4.4,2.6],1.2,o.u).limb([0,8,-1.6],[.5,4.4,-2.2],1.5,o.u).limb([.5,4.4,-2.2],[-4,4,-2.2],1.2,o.u);const k=new Mod();return k.mod(m,[0,-3.4,0])}
 for(const z of[1.7,-1.7]){const l=new Mod();legs(l,o.u,'#2b2219',z);m.mod(l,[0,8.2,0],[0,0,z>0?-.2:.16])}
 torso(m,o);arms(m,o.u,o.gun);if(o.gun)rifle(m,o.long);elite(m,o);return m}

function wheel(m,x,z,r,w=3.4){m.add(new THREE.TorusGeometry(r*.72,r*.34,8,18),'#1d1b19',[x,r,z],[0,0,0],0,[1,1,w/(r*.6)]).add(cyl(r*.55,r*.55,w*.9,12),'#5b5546',[x,r,z],[HP,0,0],1).add(cyl(r*.2,r*.25,w*1.1,8),'#38342a',[x,r,z],[HP,0,0],1)}
function truck(B='#984a33',C='#a88d62'){const m=new Mod();
 for(const x of[-11.5,-4.5,11])for(const z of[-7,7])wheel(m,x,z,3.3);
 m.add(box(35,1.8,8,.4),'#29241f',[0,4.8,0],[0,0,0],1).add(box(22,2.6,15.5,.5),B,[-6.5,7,0]);
 const s=new THREE.CylinderGeometry(7.6,7.6,20.5,20,1,false,0,Math.PI);m.add(s,C,[-6.5,10.4,0],[0,0,HP],0,[.95,1,1]);m.add(box(20.5,3.4,15.2,.4),C,[-6.5,9.6,0]);
 for(let i=0;i<5;i++)m.add(new THREE.TorusGeometry(7.75,.42,6,18,Math.PI),'#6f5b3d',[-15.6+i*4.6,10.4,0],[0,HP,0],0,[1,.95,1]);
 m.add(prism([[4.6,5.5],[12.3,5.5],[12.3,10.4],[10.6,15.6],[4.6,15.6]],14.2,.7),B).add(box(6.4,5,12,.9),B,[14.6,8,0]).add(box(.6,3.8,9,.2),'#241f1b',[17.9,7.8,0],[0,0,0],1);
 m.add(box(.5,3.7,11.6,.2),'#9fc0c8',[11.75,12.9,0],[0,0,.33],2);for(const z of[-7.25,7.25])m.add(box(4,3.2,.4,.1),'#7d9aa2',[8,12.8,z],[0,0,0],2).add(sph(1.1,10),'#fff0c0',[17.8,8.6,z*.68],[0,0,0],2).add(box(6.5,1,3.6,.4),'#5e2b1e',[11.4,6.9,z]);
 m.add(box(1.4,1.8,15.5,.4),'#2a2521',[18.7,5.2,0],[0,0,0],1).add(box(3,3,3,.4),'#5d4b33',[-16.5,9,4]).add(cyl(1.5,1.5,3.4,10),'#4c5a30',[-17,8.6,-3.5]);return m}
function tankHull(o){const m=new Mod(),B=o.c;
 for(const z of[-9.3,9.3]){m.add(prism([[-17,5],[-14,1],[13,1],[18.3,5.4],[17.4,8.6],[-16.6,8.6]],5.8,.7),'#26231e',[0,0,z]);
  for(let i=0;i<6;i++)m.add(cyl(2.7,2.7,6.3,14),'#4b4235',[-11.6+i*4.9,3.7,z],[HP,0,0]).add(cyl(1,1,6.9,8),B,[-11.6+i*4.9,3.7,z],[HP,0,0],1);
  for(let i=0;i<19;i++)m.add(box(1,.6,6.2,.12),'#3c372e',[-16+i*1.78,8.9,z],[0,0,0],1);
  m.add(box(36,.8,6.8,.25),B,[0,10,z]);for(let i=0;i<5;i++)m.add(box(6.6,o.boss?6:3,.6,.2),i%2?o.d:B,[-13.6+i*6.9,o.boss?7:8.4,z+Math.sign(z)*3.2])}
 m.add(prism([[-17,5.4],[-15,3.4],[13,3.4],[18.8,7.6],[13,11.4],[-17,11.4]],13.4,.6),B).add(box(8,.6,10,.2),'#241c16',[-12,11.7,0],[0,0,0],1);for(let i=0;i<5;i++)m.add(box(.7,.5,9.6,.1),B,[-15+i*1.6,12.1,0]);
 for(const z of[-4.6,4.6])m.add(cyl(.9,.9,4,10),'#33271f',[-17.8,9.6,z],[0,0,HP],1).add(sph(.9,8),'#ffe8b0',[16.2,10,z],[0,0,0],2);
 m.add(box(5.4,2.4,3,.4),'#6d5a3c',[-3,11.8,8.6]).add(cyl(.7,.7,9,8),WOOD,[6,10.9,-9.4],[0,0,HP]);return m}
function tankTurret(o){const m=new Mod(),B=o.c;
 m.add(cyl(6.6,7.2,1,20),'#2a221b',[0,.4,0],[0,0,0],1).add(prism([[-8.6,.6],[6.4,.6],[8.2,3],[5,6],[-7,6]],11.6,1.1),B).add(box(4.4,3.6,8,.7),o.d,[-9.6,3.4,0]).add(box(3,3.8,5.2,.8),o.d,[7.6,3.2,0]);
 for(const z of(o.boss?[-1.9,1.9]:[0]))m.add(cyl(.85,1.15,18,12),B,[16.6,3.3,z],[0,0,HP],1).add(cyl(1.5,1.5,3,12),'#2a2622',[24.6,3.3,z],[0,0,HP],1).add(cyl(1.4,1.4,3.6,12),o.d,[15,3.3,z],[0,0,HP]);
 m.add(cyl(2.3,2.5,1.4,16),o.d,[-2,6.6,2.3]).add(cyl(2,2,.5,16),B,[-2,7.5,2.3]).add(box(6,.8,.8,.2),GUN,[1.6,8.6,2.3],[0,0,0],1).limb([-7,6,-4],[-8.6,18,-4.4],.16,'#1c1a18',1).add(box(3,1.6,4,.4),'#6d5a3c',[-10.6,5.8,-2]);
 if(o.boss)m.add(box(9,2.6,1,.3),o.d,[0,3.4,6.6],[-.3,0,0]).add(box(9,2.6,1,.3),o.d,[0,3.4,-6.6],[.3,0,0]).add(box(5,3,2.6,.4),'#3b3a30',[-4,8,-3],[0,0,.25],1).add(sph(1.1,10),'#ffb640',[3,7,-2.6],[0,0,0],2);return m}
// camouflage: every part coloured '@' is cut into small pieces, and each piece takes a colour from a noise pattern
function camo(m,cols,f=.13,ed=1.5){const o=new Mod();for(const q of m.p){if(q.col!=='@'){o.p.push(q);continue}
  const P=q.g.attributes.position,N=q.g.attributes.normal,out=cols.map(()=>[[],[]]),G=(A,i)=>[A.getX(i),A.getY(i),A.getZ(i)],mid=(a,b)=>a.map((x,i)=>(x+b[i])/2),D=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
  const cut=(a,b,c,A,B,C,n)=>{const x=D(a,b),y=D(b,c),z=D(c,a),l=Math.max(x,y,z);if(l>ed&&n<12){if(l===x){const h=mid(a,b),H=mid(A,B);cut(a,h,c,A,H,C,n+1);cut(h,b,c,H,B,C,n+1)}else if(l===y){const h=mid(b,c),H=mid(B,C);cut(a,b,h,A,B,H,n+1);cut(a,h,c,A,H,C,n+1)}else{const h=mid(c,a),H=mid(C,A);cut(a,b,h,A,B,H,n+1);cut(h,b,c,H,B,C,n+1)}return}
   const X=(a[0]+b[0]+c[0])/3+60,Y=(a[1]+b[1]+c[1])/3,Z=(a[2]+b[2]+c[2])/3+60,u=fbm(X*f+Y*f*.5,Z*f*1.25+Y*f*.8,2),w=fbm(X*f*1.1+41+Y*f*.6,Z*f*1.3+17-Y*f*.7,2),k=w>.62?2:u>.53?1:0;out[k][0].push(...a,...b,...c);out[k][1].push(...A,...B,...C)};
  for(let i=0;i<P.count;i+=3)cut(G(P,i),G(P,i+1),G(P,i+2),G(N,i),G(N,i+1),G(N,i+2),0);
  out.forEach((w,k)=>{if(!w[0].length)return;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(w[0],3));g.setAttribute('normal',new THREE.Float32BufferAttribute(w[1],3));o.p.push({g,col:cols[k],m:q.m})})}return o}
const plan=(pts,h,y)=>{const g=prism(pts,h,.6);g.rotateX(HP);g.translate(0,y+h/2,0);return g};
// Panzer: low hull, full side skirts, arrow-shaped turret and a very long smooth gun
function pzHull(){const m=new Mod(),K='#22221d';
 for(const z of[-9.6,9.6]){const s=Math.sign(z);m.add(prism([[-18.5,5],[-15.5,1],[14.5,1],[19.5,5.2],[18.6,8.2],[-18,8.2]],5.6,.7),'#25231d',[0,0,z]);
  for(let i=0;i<7;i++)m.add(cyl(2.5,2.5,6,14),'#3d3b2c',[-13.4+i*4.6,3.5,z],[HP,0,0]).add(cyl(.9,.9,6.6,8),'#5a5a3c',[-13.4+i*4.6,3.5,z],[HP,0,0],1);
  for(let i=0;i<6;i++)m.add(box(5.75,i<2?4.2:5,.9,.25),'@',[-14.6+i*5.95,i<2?7.2:6.8,z+s*3.3]);m.add(box(37,.9,7,.25),'@',[0,9.7,z]);
  m.add(box(8,1.6,3,.3),'@',[-9,10.8,z+s*.6]).add(cyl(.32,.32,16,6),'#8a8570',[3,10.5,z+s*2.2],[0,0,HP],1)}
 m.add(prism([[-18.5,5],[-16,3],[14,2.6],[20.5,7],[10.5,11],[-18.5,11]],14,.6),'@');
 for(let i=0;i<7;i++)m.add(box(.75,.45,10.5,.1),K,[-16.6+i*1.45,11.3,0]);for(const z of[-4.4,4.4])m.add(cyl(1.7,1.7,.5,16),K,[-12,11.5,z],[0,0,0],1).add(box(1.3,1.1,1.5,.25),'#fff0c8',[17.2,8.8,z*1.15],[0,0,-.4],2).add(new THREE.TorusGeometry(.8,.26,6,12),K,[19.8,5.6,z],[0,HP,0],1);
 m.add(cyl(1.5,1.5,.5,16),K,[10,11.1,2.6],[0,0,-.2],1).add(box(3.4,2.2,9,.4),'#5b5636',[-19.4,8.4,0]);return camo(m,PZC)}
function pzTurret(){const m=new Mod(),K='#22221d';
 m.add(cyl(6.6,7,1.1,24),K,[0,.4,0],[0,0,0],1).add(plan([[-12.5,-6],[1.5,-6.9],[12.8,-2],[12.8,2],[1.5,6.9],[-12.5,6]],4.9,1),'@').add(plan([[-11,-4.9],[.5,-5.5],[7,-2.2],[7,2.2],[.5,5.5],[-11,4.9]],1,5.8),'@');
 for(const z of[-1,1]){m.add(box(9,3.9,.8,.25),'@',[-6.5,3.4,z*7.1]);for(let i=0;i<4;i++)m.add(cyl(.5,.5,2,8),K,[-1+i*1.25,5.2,z*7.2],[z*.9,0,-.3],1)}
 m.add(box(3.4,3,2.6,.4),K,[10.6,3.6,0]).add(cyl(1.15,1.45,12,16),'@',[17.5,3.6,0],[0,0,HP]).add(cyl(1.9,1.9,4,16),'@',[24,3.6,0],[0,0,HP]).add(cyl(.95,1.1,12.5,14),'@',[31.5,3.6,0],[0,0,HP]).add(cyl(1.25,1.25,1,14),K,[37.6,3.6,0],[0,0,HP],1);
 m.add(cyl(2,2.1,.9,18),'@',[-2.5,7.2,-2.6]).add(cyl(1.5,1.5,.4,16),K,[-2.5,7.8,-2.6]).add(cyl(1.7,1.8,.8,18),'@',[-3.5,7.2,2.7]).add(cyl(1.05,1.25,2.6,12),K,[2.4,8,2.2],[0,0,0],1).add(box(.5,.9,1.3,.1),'#8fc4d4',[3.3,8.5,2.2],[0,0,0],2).add(box(2.2,1.5,1.9,.25),K,[4.6,7.1,-2.4]).add(box(.3,.9,1.2,.1),'#8fc4d4',[5.7,7.2,-2.4],[0,0,0],2);
 m.add(box(5.5,.5,.5,.1),GUN,[0,9.3,-2.6],[0,0,0],1);for(let i=0;i<3;i++)m.add(box(.35,.35,11.4,.1),K,[-15,2+i*1.5,0],[0,0,0],1);m.add(box(2.4,2.6,8,.6),'#5d5a3b',[-13.7,3.6,0]).limb([-10,6,-4.6],[-11.4,20,-5],.15,K,1).limb([-10,6,4.6],[-11,17,5],.15,K,1);return camo(m,PZC)}
const PZC=['#5b6a35','#6f4d2c','#a68d5a'],ALC=['#465634','#6b5535','#2c3526'];
// Alligator: wide two-seat nose, stub wings full of weapons and two rotors stacked on one mast, with no tail rotor
function gator(){const m=new Mod(),K='#1d1d1a';
 m.add(prism([[-12,-3.4],[7,-4],[14,-2.6],[16.6,-.4],[13.5,1.4],[9,4.9],[3,5.9],[-12,5]],9.2,1.5),'@').add(prism([[4.2,2.2],[13.2,1.3],[9.2,5],[4.4,5.9]],8.2,1),'#7fa3ad',[.5,.25,0],[0,0,0],2);
 for(const z of[0])m.add(box(9.5,.5,.55,.15),K,[9.2,3.9,z],[0,0,-.66]);m.add(box(.6,4.4,8.6,.2),'@',[4.6,4,0]).add(sph(1.9,12),K,[14.4,-3,0],[0,0,0],1).add(sph(.8,8),'#8fc4d4',[15.9,-3,.5],[0,0,0],2);
 m.limb([-11,1.2,0],[-32,3.2,0],3.3,'@',0,1.2).add(prism([[-34,2],[-28.5,2],[-32,10.5],[-35,10.5]],1.1,.3),'@').add(box(3.4,.6,15,.2),'@',[-27,3.4,0]);for(const z of[-7.4,7.4])m.add(box(4.2,4.6,.7,.25),'@',[-27.6,3.8,z]);
 for(const z of[-1,1]){m.add(new THREE.CapsuleGeometry(2,8.5,4,12),'@',[-3,5.6,z*4.6],[0,0,HP]).add(cyl(1.5,1.5,1.2,14),K,[3.3,5.6,z*4.6],[0,0,HP],1).add(cyl(1.3,1.6,2.4,12),K,[-9.4,6,z*5.2],[z*.5,0,HP],1);
  m.add(box(5.4,.9,12,.3),'@',[-2.5,-.2,z*10]).add(box(4.6,1.4,1,.3),K,[-2.5,-.3,z*16.2]);
  m.add(cyl(1.8,1.8,7.5,14),'#3c4230',[-2,-2.6,z*9.4],[0,0,HP]).add(cyl(1.4,1.4,7.7,10),K,[-2,-2.6,z*9.4],[0,0,HP]);for(const q of[[12.6,-1.7],[14.4,-1.7],[13.5,-3.2]])m.add(cyl(.62,.62,9,8),'#8a8f7c',[-1.6,q[1],z*q[0]],[0,0,HP]).add(new THREE.ConeGeometry(.62,1.4,8),'#b8472c',[3.5,q[1],z*q[0]],[0,0,-HP]);
  m.limb([-3,-3,z*3.4],[-3,-6.4,z*5],.5,K,1).add(cyl(1.5,1.5,1,12),'#171614',[-3,-6.8,z*5.2],[HP,0,0])}
 m.add(cyl(.55,.55,7,8),K,[7.5,-3.4,4.6],[0,0,HP],1).add(box(5,1.6,1.8,.3),K,[2.5,-3.2,4.6]).add(cyl(1,1,1,12),'#171614',[10,-5.6,0],[HP,0,0]).limb([10,-3,0],[10,-5.4,0],.45,K,1);
 m.add(box(8,2.4,4.6,.9),'@',[-3,7.2,0]).add(cyl(.8,1,10,12),K,[-2,12,0],[0,0,0],1);return camo(m,ALC,.12)}
function rotor3(){const m=new Mod();m.add(cyl(1.5,1.5,1.3,12),GUN,[0,0,0],[0,0,0],1);for(let i=0;i<3;i++){const h=new Mod();h.add(box(23,.3,2,.12),'#211f1c',[12.5,0,0]).add(box(2,.34,2.05,.12),'#d9b13c',[23.4,0,0]);m.mod(h,[0,0,0],[0,i*Math.PI*2/3,0])}return m}
function heli(B='#94452f',D='#5f2d20'){const m=new Mod();
 m.add(sph(6,20),B,[0,0,0],[0,0,0],0,[2.1,1,.92]).add(sph(5,18),'#6f949f',[6.6,.9,0],[0,0,0],2,[1.25,.88,.88]).add(box(.6,7,.5,.2),D,[7.4,2.2,0],[0,0,-.9]).add(box(13,.5,.6,.2),D,[6,1.2,4.35],[0,0,-.03]).add(box(13,.5,.6,.2),D,[6,1.2,-4.35],[0,0,-.03]);
 m.limb([-9,1.5,0],[-27,3.6,0],2.4,B,0,1).add(prism([[-28.5,2.6],[-24.6,2.6],[-27,10],[-29.6,10]],1,.25),D).add(box(3,.5,9,.2),D,[-23.5,3.8,0]).add(box(9,3.4,5.4,1.2),D,[-2,6.2,0]).add(cyl(.7,.9,3,10),GUN,[-1,8.6,0],[0,0,0],1).add(cyl(1.3,1.3,2,10),'#1d1a18',[-7,6,1.5],[0,0,HP],1).add(cyl(1.3,1.3,2,10),'#1d1a18',[-7,6,-1.5],[0,0,HP],1);
 for(const z of[-1,1]){m.limb([-7,-7.6,z*5],[8,-7.6,z*5],.45,GUN,1).limb([-4,-4,z*3],[-4,-7.6,z*5],.35,GUN,1).limb([4,-4,z*3],[4,-7.6,z*5],.35,GUN,1).add(box(4,.8,7,.3),D,[-1,-1,z*7]).add(cyl(1.6,1.6,7,12),'#3b3a30',[0,-2.2,z*9.6],[0,0,HP],1).add(cyl(1.2,1.2,7.3,8),'#17140f',[0,-2.2,z*9.6],[0,0,HP])}return m}
function rotor(){const m=new Mod();m.add(cyl(1.4,1.4,1.2,10),GUN,[0,0,0],[0,0,0],1);for(let i=0;i<4;i++){const h=new Mod();h.add(box(22,.3,1.7,.12),'#211f1c',[12,0,0]).add(box(2,.34,1.75,.12),'#d9b13c',[22.6,0,0]);m.mod(h,[0,0,0],[0,i*HP,0])}return m}

/* ---- emplacements ---- */
function crate(m,x,y,z,s,c='#7a5a35',r=0){const k=new Mod();k.add(box(s,s*.8,s,.25),c,[0,s*.4,0]);for(const e of[-1,1]){k.add(box(s*1.04,s*.14,s*1.04,.15),'#59401f',[0,s*(.4+e*.32),0]);k.add(box(s*.14,s*.8,s*1.05,.1),'#59401f',[e*s*.43,s*.4,0])}m.mod(k,[x,y,z],[0,r,0])}
function barrel(m,x,z,c,y=0){m.add(cyl(2.7,2.7,7.4,16),c,[x,y+3.7,z]);for(const h of[.4,2.6,4.9,7.1])m.add(new THREE.TorusGeometry(2.72,.24,5,18),c,[x,y+h,z],[HP,0,0]);m.add(cyl(.5,.5,.4,8),'#33302a',[x+1.2,y+7.6,z],[0,0,0],1)}
function oldParts(type,lv,br){
 const b=new Mod(),t=new Mod(),el=lv===4;const h=0;
 if(type==='rifle'){const o={gun:1,h:el?(br?'#a48c45':'#b5342a'):'#6f8a4a',beret:el&&!br,long:el&&br===1};if(lv>2){t.mod(soldier(o),[3,0,-5]);t.mod(soldier({...o,pack:0}),[-4,0,5])}else t.mod(soldier(o));if(lv===2)crate(b,-8,0,6,5.4,'#66714a',.3)}
 else if(type==='eng'){const p=soldier({gun:0,u:'#c98a2b',v:el?'#a8412c':'#d9742a',h:'#f2c62f',pack:0});p.limb([4.4,11.6,1.6],[8.6,16,1.6],.45,'#8d9298',1).add(box(2.6,1.4,1.3,.3),'#8d9298',[9,16.6,1.6],[0,0,.8],1);t.mod(p);b.add(box(6,3.2,3.4,.4),'#b5342a',[-6,1.8,-6]).add(box(4,.6,.6,.2),GUN,[-6,4,-6],[0,0,0],1);if(lv>1)b.add(cyl(1.6,1.6,7,12),'#3f78a8',[-7,3.8,5.6],[0,0,0],1);if(lv>2)b.add(cyl(1.6,1.6,7,12),'#b5a23f',[-10,3.8,4],[0,0,0],1)}
 else if(type==='heli'){b.add(box(27,1.6,68,.6),'#4a4d4c',[0,.9,0]).add(new THREE.TorusGeometry(10.5,.55,4,36),'#f0ead2',[0,1.8,0],[HP,0,0],0,[1,1,.5]);for(const z of[-3.6,3.6])b.add(box(11,.5,1.7,.15),'#f0ead2',[0,1.9,z]);b.add(box(1.7,.5,6,.15),'#f0ead2',[0,1.9,0]);for(let i=0;i<10;i++)for(const e of[-1,1])b.add(box(1.3,.5,3.4,.1),i%2?'#26261f':'#f2c14b',[e*12.6,1.9,-30+i*6.7]);for(const x of[-11.5,11.5])for(const z of[-32,32])b.add(cyl(.7,.9,1.6,8),'#ff5a3a',[x,2.4,z],[0,0,0],2);barrel(b,-7,25,'#8f3f22',1.6);crate(b,-6,1.6,-25,6.5,'#66714a',.3);if(lv>1)crate(b,4,1.6,-26,5,undefined,.7);if(lv>2)b.mod(soldier({pack:0,h:'#d9742a'}),[-4,1.6,17],[0,-.3,0],.9);
  t.mod(heli(el?(br?'#3f4a4e':'#5d5a35'):'#5f7440',el?'#2b3235':'#3d4c2a'));if(lv>1)for(const z of[-5,5])t.add(cyl(1,1,9,10),GUN,[8,-4.6,z],[0,0,HP],1);if(lv>2)for(const z of[-10,10])t.add(new THREE.CapsuleGeometry(1.8,8,3,10),'#7d3a28',[1,-4.8,z],[0,0,HP],1)}
 else if(type==='rocket'){
  t.mod(soldier({kneel:1}),[-3,0,0]);const n=el&&!br?4:lv>2?2:1,R=el&&br?2.3:1.5;
  for(let i=0;i<n;i++){const y=12.8+(i>1?3.6:0),z=2.8+(i%2)*3.6;t.add(cyl(R,R,22,14),'#59653a',[4,y,z],[0,0,HP]).add(cyl(R*1.5,R,3,14),'#33362a',[-8,y,z],[0,0,HP]).add(cyl(R*1.5,R*1.1,5,12),'#8d7a3d',[16.4,y,z],[0,0,HP]).add(cyl(.2,R*1.3,4,12),'#c04a30',[20.8,y,z],[0,0,-HP])}
  t.add(box(1,2.6,.8,.2),GUN,[3,10.6,2.8],[0,0,0],1);if(lv>1)b.mod(soldier({pack:0}),[-7,0,-9],[0,.5,0],.95);crate(b,-9,0,9,6,'#66714a',.3)
 }else if(type==='mg'){
  t.mod(soldier({kneel:1,pack:lv<3?0:1}),[-7,0,0]);
  for(const p of[[8,5],[8,-5],[-2,0]])t.limb([3,7.6,0],[p[0],0,p[1]],.6,GUN,1);
  const mini=el&&!br,n=mini?1:lv>2?2:1;for(let i=0;i<n;i++){const z=(i-(n-1)/2)*3.2;t.add(box(9,2.8,2.2,.35),'#454a45',[2.5,9,z],[0,0,0],1).add(cyl(1.15,1.15,9,12),'#30332f',[11,9.2,z],[0,0,HP],1).add(cyl(.55,.55,14,8),GUN,[14,9.2,z],[0,0,HP],1)}
  if(mini){for(let i=0;i<6;i++)t.add(cyl(.5,.5,16,8),'#555b64',[14,9.2+Math.cos(i/6*TAU)*1.6,Math.sin(i/6*TAU)*1.6],[0,0,HP],1);t.add(cyl(2.4,2.4,1,14),'#6a6f72',[20,9.2,0],[0,0,HP],1)}
  t.add(box(4,3.4,2.4,.3),lv>1?'#a5883c':'#66714a',[2,8.6,3.4+n*.6]);for(let i=0;i<5;i++)t.add(box(.6,.5,1.8,.1),'#d9ab45',[3+i*.2,10.6-i*.35,2+i*.35],[0,0,0],1);
  if(lv>1)for(const z of[-1,1])t.add(box(.9,9,6,.25),el&&br?'#4a6a80':'#5d6a42',[6.6,9.4,z*4.9],[0,z*.18,0],1)
 }else if(type==='mortar'){
  if(el&&!br){for(const z of[-6.5,6.5])wheel(t,-1,z,4.6,2.8);t.add(box(10,3,7,.5),'#5f6b42',[-1,6,0]).add(cyl(1.6,2.5,24,16),'#56633c',[8.2,12.4,0],[0,0,-HP+.5],1).add(cyl(2.5,2.5,3.4,14),'#33372a',[19,18.2,0],[0,0,-HP+.5],1).add(box(1,9,13,.4),'#66724a',[2.4,8.6,0],[0,0,.2])}
  else{const L=11+lv*1.8,R=1.9+lv*.3,c=el?'#a44a26':'#474d3f';t.add(cyl(6,6.6,1,18),'#4a4c41',[-3,.6,0],[0,0,0],1).add(cyl(R,R*1.12,L,16),c,[1.2,7.2,0],[0,0,-.55],1).add(cyl(R*1.22,R*1.22,1.3,16),'#24261f',[1.2+Math.sin(.55)*L/2,7.2+Math.cos(.55)*L/2,0],[0,0,-.55],1).limb([4,9.5,0],[9,.4,5],.45,GUN,1).limb([4,9.5,0],[9,.4,-5],.45,GUN,1)}
  b.mod(soldier({pack:0}),[-7,0,9.5],[0,.8,0],.96);if(lv>2)b.mod(soldier({pack:0}),[-8,0,-9],[0,-.6,0],.96);
  for(let i=0;i<Math.min(3,lv);i++)b.add(new THREE.CapsuleGeometry(1.1,3.2,3,10),'#6f7d3e',[9-i*2.8,2.8,11.5]).add(cyl(.2,1,1.6,10),'#cfa436',[9-i*2.8,6,11.5])
 }else if(type==='sniper'){
  const G=el?(br?'#a48c45':'#5a6b3e'):'#7d8f4b',p=new Mod();p.mod(soldier({kneel:lv>1?1:0,gun:1,long:1,u:G,h:G,pack:0}));if(lv>1)for(let i=0;i<26;i++)p.add(box(1.7,.5,2.8,.2),i%3?'#7c8b48':'#586732',[rnd(-3.6,.4),rnd(8,16),rnd(-3.6,3.6)],[rnd(-1,1),rnd(0,3),rnd(-1,1)]);
  if(lv>2)p.add(cyl(1,1,4,10),'#2c2e30',[18.5,12.6,1],[0,0,HP],1).add(cyl(.75,.75,18,8),GUN,[14,12.6,1],[0,0,HP],1);t.mod(p,[-3,0,0]);crate(b,-8,0,9,5.4,'#66714a',.4)
 }else{ // flamethrower
  const p=soldier({u:el?'#5a5148':'#7a7048',v:'#4b4438',h:el?'#b5532a':'#8a6a3a',pack:0});
  for(const z of[-1.8,1.8])p.add(new THREE.CapsuleGeometry(1.7+lv*.12,6,3,10),'#c4552b',[-4.2,12,z],[0,0,0],1);p.add(cyl(.9,.9,7,10),'#8f9288',[7,11.8,1],[0,0,HP],1).add(cyl(.5,1.1,4,10),'#33363a',[12,11.8,1],[0,0,HP],1).add(sph(.9,8),'#ffb347',[14.4,11.8,1],[0,0,0],2).limb([-3,9,2.6],[4,10,2.6],.5,'#26241f');
  t.mod(p,[0,0,0]);if(lv>1){barrel(b,-9,8,'#a8481f');}if(lv>2){barrel(b,-9,-8,'#a8481f');t.add(box(1,9,7,.3),'#5d5a50',[6,7,-5],[0,-.15,0],1)}
 }
 return{b,t,h}}

const G1='#5f7440',G2='#46552f',SS=.42;
function plane(){const m=new Mod(),B='#6d7466',D='#4d5349';m.add(new THREE.CapsuleGeometry(4.4,40,6,16),B,[0,0,0],[0,0,HP]).add(sph(4.2,14),'#26343a',[21,1.6,0],[0,0,0],2,[1,.6,.8]).limb([-18,1,0],[-34,5,0],4,B,0,1.2).add(box(10,1,84,.4),B,[3,4.4,0]).add(box(6.5,.7,28,.3),B,[-32,5.6,0]).add(prism([[-36,5],[-28,5],[-33,18],[-37,18]],1.2,.3),D);for(const z of[-28,-15,15,28]){m.limb([-1,3.4,z],[10,3.4,z],1.9,D);m.add(cyl(5.4,5.4,.3,20),'#8c9187',[11.6,3.4,z],[0,0,HP])}for(const x of[-8,0,8])m.add(cyl(.7,.7,8,8),GUN,[x,-2,6],[HP,0,0],1);return m}
function quad(){const m=new Mod();m.add(box(3.6,1,1.8,.3),'#2c2f2e',[0,0,0]);for(const a of[-1,1])for(const b of[-1,1]){m.limb([0,.2,0],[a*2.4,.4,b*2.4],.22,'#1d1f1e',1);m.add(cyl(1.5,1.5,.12,14),'#9aa19c',[a*2.4,.9,b*2.4])}m.add(cyl(.45,.45,2.8,8),'#b5522e',[0,-.9,0],[0,0,HP]).add(sph(.4,6),'#ff5a3a',[1.9,.2,0],[0,0,0],2);return m}
export function towerParts(type,lv){const b=new Mod(),t=new Mod(),E=false,up=lv>1;
 const S=(m,o,x,z,ry=0,y=0)=>m.mod(soldier(o),[x,y,z],[0,ry,0],SS),L=(ty,l,br,k,x=0,z=0)=>{const q=oldParts(ty,l,br);b.mod(q.b,[x,0,z],[0,0,0],k);t.mod(q.t,[x,0,z],[0,0,0],k)};
 const base=(r,h,c='#4a4f46')=>b.add(cyl(r,r*1.12,h,20),c,[0,h/2,0],[0,0,0],1);
 if(type==='rifle'){const o=E?{gun:1,u:'#2c3236',v:'#1b1f22',h:'#23282b'}:{gun:1};for(const[x,z]of(E?[[5,-4.5],[5,0],[5,4.5],[-2,-4.5],[-2,0],[-2,4.5]]:[[4,-3.6],[4,3.6],[-3,-3.6],[-3,3.6]]))S(t,o,x,z)}
 else if(type==='mg'){L('mg',E?4:2,0,E?.62:.5);S(b,{pack:0},-7,7,.3);crate(b,-8,0,-7,4,'#66714a',.2);if(up)crate(b,-3,0,-9,3.4,'#a5883c',.6)}
 else if(type==='mortar'){if(E){base(6,3);t.add(box(9,6,11,.8),G1,[-1,6,0]).add(box(4,3,12,.6),G2,[-5,5,0]);for(const z of[-3,3])t.add(cyl(1.3,1.5,13,14),'#3a3f38',[3.6,11.5,z],[0,0,-.55],1);S(b,{pack:0},-9,9,.5)}else{L('mortar',2,0,.55);S(b,{pack:0},-6,-8,-.4)}for(let i=0;i<3+lv;i++)b.add(new THREE.CapsuleGeometry(.6,1.7,3,8),'#7d8c46',[8-i*1.7,1.4,10])}
 else if(type==='sniper'){if(E){base(4.5,4);t.add(box(9,4,5,.6),'#4f5a60',[-2,6.4,0],[0,0,0],1);for(const z of[-1.1,1.1])t.add(box(19,1.3,.8,.2),'#6b767c',[9,6.6,z],[0,0,0],1);for(let i=0;i<5;i++)t.add(box(1,2.4,3.6,.2),'#39c0ff',[2+i*3.5,6.6,0],[0,0,0],2);b.add(box(6,6,6,.5),'#3e474c',[-9,3,8],[0,0,0],1).add(box(.4,3,3,.1),'#39c0ff',[-5.9,3.4,8],[0,0,0],2)}else{const q=oldParts('sniper',2,0);t.mod(q.t,[1,0,-3],[0,0,0],.45);S(b,{kneel:1,pack:0},-1,6);crate(b,-8,0,3,3.4,'#66714a',.4)}}
 else if(type==='gren'){if(E){base(4.6,3.4);t.add(box(9,6,9,.8),G1,[-1,6.6,0]).add(cyl(1.5,1.5,10,14),'#34383a',[7,7,0],[0,0,HP],1).add(cyl(2.1,2.1,2.4,14),'#22262a',[11,7,0],[0,0,HP],1).add(cyl(3.2,3.2,3,16),'#8d7a3d',[-1,7,6],[HP,0,0]).add(sph(.8,8),'#ff5a3a',[3.6,9,2.6],[0,0,0],2)}else{for(const p of[[4,3],[4,-3],[-3,0]])t.limb([1,4,0],[p[0],0,p[1]],.35,GUN,1);t.add(box(6,2,2,.3),'#454a45',[1,5,0],[0,0,0],1).add(cyl(.95,.95,5,12),'#2b2e2f',[6,5.2,0],[0,0,HP],1).add(cyl(1.5,1.5,1.8,14),'#a5883c',[1,4.8,2],[HP,0,0]);S(t,{kneel:1,pack:0},-4.5,0);S(b,{pack:0},-7,8,.4);crate(b,-6,0,-8,4,'#a5883c',.3)}}
 else if(type==='jav'){if(E){base(5,5);t.add(box(6,5,14,.7),G1,[-2,9,0]);for(const y of[7.4,10.8])for(const z of[-4.6,4.6])t.add(cyl(1.6,1.6,14,14),'#59653a',[3,y,z],[0,0,HP]).add(cyl(.2,1.4,2.6,12),'#e4e0cf',[11,y,z],[0,0,-HP]);t.add(box(1.4,3,4,.3),'#26343a',[2,9.4,0],[0,0,0],2)}else{const q=oldParts('rocket',1,0);t.mod(q.t,[1,0,-4],[0,0,0],.46);const k=oldParts('rocket',1,0);t.mod(k.t,[0,0,5],[0,0,0],.46);crate(b,-9,0,0,4.6,'#66714a',.2)}}
 else if(type==='how'){const q=oldParts('mortar',4,0);t.mod(q.t,[2,0,0],[0,0,0],.82);if(E)for(const z of[-3.6,3.6])t.add(cyl(1.1,1.6,17,14),'#4a5535',[8,10.6,z],[0,0,-HP+.5],1);for(const[x,z]of[[-9,-11],[-11,12],[-4,16]])S(b,{pack:0},x,z,z>0?.6:-.5);crate(b,-10,0,-18,5,'#66714a',.2);for(let i=0;i<4;i++)b.add(new THREE.CapsuleGeometry(1,3.4,3,8),'#7d8c46',[2+i*2.6,2.4,18])}
 else if(type==='gat'){base(6.5,4);b.add(box(10,8,8,.6),'#8d9288',[-6,4,14],[0,0,0],1);t.add(box(8,6,10,.8),'#a9ada2',[-1,7,0],[0,0,0],1).add(cyl(4,4.4,8,20),'#e4e5dc',[-3,13.4,0]).add(dome(4.1),'#eeefe6',[-3,17,0]);if(E){t.add(cyl(3,3.6,9,20),'#59646a',[4,11,0],[0,0,HP],1).add(cyl(2.4,2.4,.8,20),'#ff5236',[8.8,11,0],[0,0,HP],2)}else{for(let i=0;i<6;i++)t.add(cyl(.42,.42,13,8),'#4d5358',[8,10.4+Math.cos(i/6*TAU)*1.2,Math.sin(i/6*TAU)*1.2],[0,0,HP],1);t.add(cyl(1.9,1.9,1,14),'#3a3f43',[12,10.4,0],[0,0,HP],1).add(cyl(2.6,2.6,7,16),'#6b7068',[0,9,5.6],[0,0,HP],1)}}
 else if(type==='tank'){const o={c:E?'#6b7350':'#7a8455',d:E?'#454b33':'#525c38',boss:E};b.mod(tankHull(o),[-1,0,0],[0,0,0],.78);t.mod(tankTurret({...o,boss:0}),[-1.8,8.9,0],[0,0,0],.78);if(E){for(let i=0;i<4;i++)for(const z of[-6,6])t.add(box(3,2.6,1.2,.3),'#525c38',[-5+i*3.4,12,z]);const q=oldParts('mg',1,0);S(t,{pack:0},-6,2,0,12);t.add(cyl(.35,.35,8,8),GUN,[0,18.4,2.6],[0,0,HP],1)}for(const z of[-24,24])crate(b,-6,0,z,5,'#66714a',z)}
 else if(type==='drone'){b.add(box(20,1,24,.4),'#4a4d4c',[0,.5,0]).add(box(8,5,6,.5),G1,[-7,3,-8]);S(b,{pack:0},-6,7,.2,1);const P=E?[[6,0],[-2,-9],[-2,9],[8,-10],[8,10],[-8,0]]:[[5,-6],[5,6],[-4,-5],[-4,5]];P.forEach(([x,z],i)=>t.mod(quad(),[x,15+(i%3)*2.2,z],[0,0,-.1],E?1.35:1.25))}
 else if(type==='himars'){for(const x of[-9,-3.6,8])for(const z of[-4.6,4.6])wheel(b,x,z,2.2,2.2);b.add(box(26,1.6,8,.4),'#2d3028',[0,4.4,0],[0,0,0],1).add(box(7,7,10,.9),G1,[9.6,8.4,0]).add(box(.4,2.8,8,.2),'#8fb0b8',[13.2,9.8,0],[0,0,0],2).add(box(12,1.4,10,.3),G2,[-5,5.8,0]);for(const z of[-20,20])S(b,{pack:0},-6,z,z>0?.4:-.4);
  const k=new Mod();if(E){k.add(cyl(2.6,2.6,22,18),'#d9dbd2',[2,0,0],[0,0,HP]).add(cyl(.3,2.6,5,18),'#c2452e',[15.4,0,0],[0,0,-HP]).add(box(4,.5,12,.2),'#8d9288',[-6,0,0]).add(box(4,8,.5,.2),'#8d9288',[-6,0,0]).add(box(16,2,6,.4),G2,[-1,-3.4,0])}else{k.add(box(17,6.6,9.6,.5),'#6d7c48',[0,0,0]);for(const y of[-1.6,1.6])for(const z of[-3,0,3])k.add(cyl(1.15,1.15,.6,12),'#1b1d18',[8.6,y,z],[0,0,HP])}t.mod(k,[-4,12.4,0],[0,0,.42])}
 else{b.add(box(27,1.4,56,.6),'#4a4d4c',[0,.7,0]).add(new THREE.TorusGeometry(10.5,.5,4,36),'#f0ead2',[0,1.5,0],[HP,0,0],0,[1,1,.4]);for(const z of[-3.6,3.6])b.add(box(11,.5,1.7,.15),'#f0ead2',[0,1.5,z]);b.add(box(1.7,.5,6,.15),'#f0ead2',[0,1.5,0]);for(let i=0;i<8;i++)for(const e of[-1,1])b.add(box(1.3,.5,3.4,.1),i%2?'#26261f':'#f2c14b',[e*12.6,1.5,-23.5+i*6.7]);barrel(b,-8,22,'#8f3f22',1.4);S(b,{pack:0,h:'#d9742a'},-7,-20,.3,1.4);
  if(E)t.mod(plane(),[0,0,0],[0,0,0],.7);else{t.mod(heli('#5a6b3e','#36432a'));for(const z of[-10,10])t.add(box(5,2.6,3,.3),'#3b4236',[0,-2.4,z])}}
 return{b,t,h:0}}
/* walls run up the screen; +x faces the enemy */
export const WH=27;
function wallMod(lv,L,back){const m=new Mod(),n=Math.round(L/19),st=L/n;
 for(let i=0;i<n;i++){const z=-L/2+st*(i+.5),k=.92+((i*37)%10)/60;
  if(lv===1){m.add(box(23,13,st-.6,1.6),'#a08b62',[0,6.5,z]).add(box(20,12.6,st-1.2,1.6),'#b09a6e',[-1,19.2,z]);for(const y of[4,9,16,22])m.add(box(23.4-(y>13?3:0),.4,st-.3,.1),'#5c5b52',[y>13?-1:0,y,z],[0,0,0],1);for(const q of[-.3,.3])m.add(box(.5,25,.4,.1),'#5c5b52',[11.7,12.5,z+q*st],[0,0,.06],1)}
  if(lv===2){m.add(prism([[-12,0],[13.5,0],[10.4,WH-1],[-10.6,WH-1]],st-.5,.6),i%2?'#9b998c':'#8f8d80',[0,0,z]);m.add(box(3.4,24,3.4,.5),'#79776b',[11.6,11.5,z+st/2],[0,0,.11]);if(i%3===1)m.add(box(1,5,6,.3),'#5d6a42',[13,13,z],[0,0,.12])}
  if(lv===3){m.add(prism([[-12,0],[14,0],[10.6,WH-1],[-10.6,WH-1]],st-.3,.5),'#6e716c',[0,0,z]);m.add(box(1.4,23,st-1.6,.4),i%2?'#5a6b6e':'#657679',[13.3,12.4,z],[0,0,.13],1);for(const y of[4,12,20])for(const q of[-.36,.36])m.add(sph(.75,6),'#a3a9a8',[14.6-y*.13,y,z+q*st],[0,0,0],1);m.add(box(1.5,1.6,st-1,.2),i%2?'#d8a62f':'#2b2a26',[12.2,24.6,z],[0,0,.13])}
 }
 m.add(box(21,1.4,L,.3),lv===1?'#80633d':'#7f7d72',[-.5,WH-.7,0]);if(lv===1)for(let i=0;i<L/5;i++)m.add(box(20.6,.5,4.4,.15),i%2?'#8d6f46':'#785a35',[-.5,WH+.05,-L/2+2.5+i*5]);
 // parapet
 for(let i=0;i<Math.floor(L/6.4);i++){const z=-L/2+4+i*6.4;m.add(new THREE.CapsuleGeometry(1.35,3.6,2,7),i%3?'#b69f70':'#a28b5e',[11.6,WH+1,z],[HP,0,0],0,[1.1,1,.9])}
 if(lv===3)for(let i=0;i<4;i++){const z=-L/2+L*(i+.5)/4;m.add(box(1.4,9,13,.4),'#5a6b6e',[13.6,WH+3.6,z+(i%2?9:-9)],[0,0,0],1)}
 for(const e of[-1,1]){const z=e*(L/2+5);m.add(box(28,WH+9,15,1.2),lv===1?'#8f7a53':lv===2?'#8b897d':'#5f6563',[0,(WH+9)/2,z]).add(box(31,2,18,.6),lv===1?'#6d5230':'#6b6a60',[0,WH+9.4,z]);for(const x of[-11,11])m.add(box(5,4,17,.5),lv===1?'#b09a6e':'#7f7d72',[x,WH+12,z]);m.limb([0,WH+10,z],[0,WH+24,z],.5,'#5c5f57',1).add(box(4,3,3,.5),'#3a3c38',[1.5,WH+24,z],[0,0,0],1).add(sph(1.3,10),'#fff0c0',[3.6,WH+24,z],[0,0,0],2)}
 if(back)for(const z of[-L*.28,L*.22]){for(const q of[-2.6,2.6])m.limb([-19,0,z+q],[-11,WH+3,z+q],.55,WOOD);for(let i=1;i<8;i++)m.limb([-19+i,i*3.6,z-2.6],[-19+i,i*3.6,z+2.6],.4,WOOD)}
 return m}
function rubbleMod(L){const m=new Mod();for(let i=0;i<90;i++){const s=rnd(2.5,9);m.add(box(s,s*rnd(.5,.9),s*rnd(.7,1.2),.5),['#85806f','#9a8762','#6d6a5f','#5d4a30'][i%4],[rnd(-15,17),rnd(0,3.4),rnd(-L/2,L/2)],[rnd(-1,1),rnd(0,3),rnd(-1,1)])}for(let i=0;i<9;i++){const z=rnd(-L/2,L/2);m.limb([rnd(-12,12),1,z],[rnd(-14,14),rnd(5,12),z+rnd(-12,12)],.5,'#4a453c',1)}return m}

/* ================= SCENE ================= */
export function makeView({HOV,WALLX,canvas,W,H}){
 const ren=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});ren.shadowMap.enabled=true;ren.shadowMap.type=THREE.PCFSoftShadowMap;ren.toneMapping=THREE.ACESFilmicToneMapping;ren.toneMappingExposure=1.32;
 const S=new THREE.Scene(),cam=new THREE.PerspectiveCamera(26,1,50,4000);S.fog=new THREE.Fog('#b5b495',1300,3200);S.background=new THREE.Color('#7c8250');
 // sky used only for reflections and ambient light
 {const e=new THREE.Scene(),c=document.createElement('canvas');c.width=256;c.height=128;const x=c.getContext('2d'),g=x.createLinearGradient(0,0,0,128);g.addColorStop(0,'#5f8fc9');g.addColorStop(.46,'#d5dcd6');g.addColorStop(.52,'#7a7a58');g.addColorStop(1,'#3d4226');x.fillStyle=g;x.fillRect(0,0,256,128);const r=x.createRadialGradient(40,34,0,40,34,30);r.addColorStop(0,'#fff');r.addColorStop(1,'rgba(255,240,200,0)');x.fillStyle=r;x.fillRect(0,0,256,128);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.mapping=THREE.EquirectangularReflectionMapping;const p=new THREE.PMREMGenerator(ren);S.environment=p.fromEquirectangular(t).texture;S.environmentIntensity=.85}
 const sun=new THREE.DirectionalLight('#ffe2b4',4.1);sun.position.set(W/2-170,340,H/2+150);sun.target.position.set(W/2,0,H/2-20);sun.castShadow=true;sun.shadow.mapSize.set(3072,2048);Object.assign(sun.shadow.camera,{left:-500,right:500,top:330,bottom:-330,near:50,far:900});sun.shadow.bias=-.0006;sun.shadow.normalBias=.7;sun.shadow.radius=3;S.add(sun,sun.target);
 const flash=new THREE.PointLight('#ffa040',0,190,1.4);S.add(flash);
 const tex=(c,srgb,rep)=>{const t=new THREE.CanvasTexture(c);if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;if(rep)t.wrapS=t.wrapT=THREE.RepeatWrapping;return t};
 const mkc=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d'),d=x.createImageData(w,h);f(d.data,w,h);x.putImageData(d,0,0);return c};
 const tn=(x,y,p)=>{const w=(a,b)=>vn(((a%p)+p)%p,((b%p)+p)%p),u=x%1;return w(x,y)*(1)}; // small tiles, seams hidden by scale
 function normalOf(h,w,H2,k){return mkc(w,H2,d=>{for(let y=0;y<H2;y++)for(let x=0;x<w;x++){const i=y*w+x,a=h[y*w+(x+1)%w]-h[y*w+(x+w-1)%w],b=h[((y+1)%H2)*w+x]-h[((y+H2-1)%H2)*w+x];let nx=-a*k,ny=b*k,l=1/Math.hypot(nx,ny,1);d[i*4]=(nx*l*.5+.5)*255;d[i*4+1]=(ny*l*.5+.5)*255;d[i*4+2]=(l*.5+.5)*255;d[i*4+3]=255}})}
 /* worn paint and cloth, shared by all units */
 const gh=new Float32Array(65536);for(let i=0;i<65536;i++){const x=i&255,y=i>>8;gh[i]=fbm(x/16,y/16,4)*.7+vn(x/1.5,y/1.5)*.3}
 const grime=tex(mkc(256,256,d=>{for(let i=0;i<65536;i++){const v=lerp(150,255,sst(.25,.6,gh[i]))*(.93+.07*NT[i]);d[i*4]=v;d[i*4+1]=v*.985;d[i*4+2]=v*.95;d[i*4+3]=255}}),1,1),gn=tex(normalOf(gh,256,256,2.6),0,1);
 const base={vertexColors:true,map:grime,normalMap:gn,normalScale:new THREE.Vector2(.55,.55)};
 const MATS=[new THREE.MeshStandardMaterial({...base,roughness:.82}),new THREE.MeshStandardMaterial({...base,roughness:.42,metalness:.65}),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.08,metalness:.35,envMapIntensity:2})];
 const mesh=(m,ao)=>{const o=new THREE.Mesh(m.geo?m.geo(ao):m,MATS);o.castShadow=o.receiveShadow=true;return o};

 /* ---- battlefield ---- */
 const X0=-170,X1=W+260,Y0=-260,Y1=H+110,GW=X1-X0,GH=Y1-Y0,HQ=[24,H*.42];
 const TRK=[H*.22,H*.5,H*.78],ty=(k,x)=>TRK[k]+Math.sin(x/85+k*2.1)*5;
 const gw=Math.ceil(GW/3)+2,ghh=Math.ceil(GH/3)+2;
 const rd=()=>99;
 const pd=(x,y)=>{let b=1e9;if(y>-22&&y<H+22)for(const w of WALLX)b=Math.min(b,Math.abs(x-w)-32);return Math.min(b,Math.hypot((x-HQ[0])*1.2,y-HQ[1])-44)};
 const CR=[];for(let i=0;i<900&&CR.length<24;i++){const x=rnd(WALLX[1],X1-30),y=rnd(-40,H+40),s=rnd(8,21);if(pd(x,y)>s*1.3&&CR.every(c=>Math.hypot(c[0]-x,c[1]-y)>(c[2]+s)*1.5))CR.push([x,y,s])}
 const crat=(x,y)=>{let h=0;for(const c of CR){const dx=x-c[0],dy=y-c[1];if(Math.abs(dx)>c[2]*1.7||Math.abs(dy)>c[2]*1.7)continue;const d=Math.hypot(dx,dy)/c[2];if(d<1.7)h+=c[2]*(d<1?-.2*(1-d*d)+.07*d*d:.07*(1-sst(1,1.7,d)))}return h};
 const inF=(x,y)=>sst(WALLX[0]-10,WALLX[2]+60,x)*(1-sst(25,130,Math.max(-y,y-H)));
 const dirtAt=(x,y)=>Math.max(sst(.62-.27*inF(x,y),.72-.25*inF(x,y),fbm(x/34+7,y/26+60,3)),1-sst(-3,8,pd(x,y)));
 const gy=(x,y)=>{const f=sst(0,24,pd(x,y)),out=sst(20,170,Math.max(-y,0));return f*((fbm(x/60+5,y/60)-.45)*8+out*34)+crat(x,y)};
 const PX=2,tw=Math.round(GW*PX),th=Math.round(GH*PX);
 const trees=[],rocks=[];const free=(x,y,r)=>pd(x,y)>r+6;
 for(let i=0;i<5000&&trees.length<105;i++){const x=rnd(X0+8,X1-8),s=rnd(.75,1.3),y=rnd()<.74?rnd(Y0+10,-30-24*s*.2):rnd(H+24,Y1);if(!free(x,y,14*s)||(x<150&&y>-44&&y<H+44))continue;if(trees.some(t=>Math.hypot(t[0]-x,t[1]-y)<(t[2]+s)*11))continue;if(y>0&&rnd()<.6)continue;if(Math.abs(x-W+300)<48&&y<0&&y>-100)continue;trees.push([x,y,s,trees.length%3])}
 for(let i=0;i<110;i++){const x=rnd(X0,X1),y=rnd(-120,Y1),s=rnd(1.3,4.6);if(free(x,y,s))rocks.push([x,y,s])}
 const hh=new Float32Array(tw*th),aoG=new Float32Array(gw*ghh).fill(1);
 const shade=(x,y,r,k)=>{for(let j=Math.max(0,Math.floor((y-r-Y0)/3));j<Math.min(ghh,(y+r-Y0)/3+1);j++)for(let i=Math.max(0,Math.floor((x-r-X0)/3));i<Math.min(gw,(x+r-X0)/3+1);i++){const d=Math.hypot(X0+i*3-x,Y0+j*3-y)/r;if(d<1)aoG[j*gw+i]*=1-k*(1-d)*(1-d)}};
 trees.forEach(t=>shade(t[0],t[1],20*t[2],.6));rocks.forEach(t=>shade(t[0],t[1],t[2]*2.4,.6));CR.forEach(t=>shade(t[0],t[1],t[2]*1.25,.62));shade(HQ[0],HQ[1],66,.5);
 const col=mkc(tw,th,d=>{for(let j=0;j<th;j++)for(let i=0;i<tw;i++){
   const x=X0+(i+.5)/PX,y=Y0+(j+.5)/PX,k=j*tw+i,gi=Math.min(ghh-1,((y-Y0)/3)|0)*gw+Math.min(gw-1,((x-X0)/3)|0);
   const n1=fbm(x/70,y/70,4),n2=fbm(x/9+40,y/9,3),n3=vn(x*1.3,y*1.3),n4=vn(x*.55+9,y*.55);
   const a=sst(.36,.62,n1),dry=sst(.5,.72,fbm(x/38+80,y/38+3,3));
   let r=lerp(62,96,a),g=lerp(78,106,a),b=lerp(34,46,a);r=lerp(r,142,dry*.62);g=lerp(g,128,dry*.62);b=lerp(b,72,dry*.62);
   let f=.68+n2*.42+n3*.2;let h=n2*1.2+n3*.55;
   let q=99,lat=99,al=x;if(0){for(let z=0;z<3;z++){const v=y-ty(z,x);if(Math.abs(v)<Math.abs(lat))lat=v}q=Math.abs(lat)}
   const dirt=Math.max((1-sst(12,22,q+(n2-.5)*20+(n4-.5)*6))*.92,dirtAt(x+(n2-.5)*16,y+(n4-.5)*8));
   if(dirt>0){const m=fbm(x/24+3,y/24+70,3);let R=lerp(118,162,m),G=lerp(92,130,m),B=lerp(62,92,m),e=.8+n3*.22+n4*.16;let hd=n4*.8+n3*.5+n2*.8;
    if(q<30&&x>WALLX[2]+30){const t=Math.min(Math.abs(lat-8.5),Math.abs(lat+8.5)),rut=(1-sst(2.2,5.2,t+(n2-.5)*2.2));const tr=(Math.abs(((al/2.7)%1+1)%1-.5)>.26?1:0)*(t<3.2?1:0)*sst(.3,.55,fbm(al/40,lat/20+50,2));e*=1-rut*.27-tr*.11;hd-=rut*2.6+tr*.8;hd+=(1-sst(0,5,Math.abs(lat)))*.8}
    if(n3>.86){e*=1.22;hd+=1.6}if(n3<.1)e*=.8;
    r=lerp(r,R,dirt);g=lerp(g,G,dirt);b=lerp(b,B,dirt);f=lerp(f,e,dirt);h=lerp(h,hd,dirt)}
   f*=aoG[gi];d[k*4]=r*f;d[k*4+1]=g*f;d[k*4+2]=b*f;d[k*4+3]=255;hh[k]=h}});
 const gmat=new THREE.MeshStandardMaterial({map:tex(col,1),normalMap:tex(normalOf(hh,tw,th,.85),0),roughness:.95});gmat.normalScale.set(1.1,1.1);
 const fine=tex(mkc(256,256,d=>{for(let i=0;i<65536;i++){const x=i&255,y=i>>8,v=(vn(x/2,y/3.2)*.5+NT[(i*7)%65536]*.22+vn(x/7,y/7)*.28);d[i*4]=d[i*4+1]=d[i*4+2]=v*255;d[i*4+3]=255}}),0,1);
 gmat.onBeforeCompile=s=>{s.uniforms.fine={value:fine};s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D fine;').replace('#include <map_fragment>','#include <map_fragment>\nfloat fd=texture2D(fine,vMapUv*vec2(9.,13.)).r;diffuseColor.rgb*=.62+fd*.78;')};
 {const nx=286,ny=160,g=new THREE.PlaneGeometry(GW,GH,nx,ny);g.rotateX(-HP);g.translate((X0+X1)/2,0,(Y0+Y1)/2);const p=g.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,gy(p.getX(i),p.getZ(i)));g.computeVertexNormals();const m=new THREE.Mesh(g,gmat);m.receiveShadow=true;S.add(m);
  const f=new THREE.Mesh(new THREE.PlaneGeometry(5000,5000),new THREE.MeshStandardMaterial({color:'#59622f',map:grime,roughness:1}));f.material.map=fine;f.rotation.x=-HP;f.position.y=-6;f.receiveShadow=false;S.add(f)}
 const O=new THREE.Object3D(),put=(im,i,x,y,z,rx,ry,rz,sx,sy=sx,sz=sx)=>{O.position.set(x,y,z);O.rotation.set(rx,ry,rz);O.scale.set(sx,sy,sz);O.updateMatrix();im.setMatrixAt(i,O.matrix)};
 const T={value:0};
 /* grass */
 {const pos=[],nor=[],co=[];for(let b=0;b<7;b++){const a=rnd(0,TAU),r=rnd(0,2.6),x=Math.cos(a)*r,z=Math.sin(a)*r,w=rnd(.35,.6),h=rnd(3,6.4),lx=rnd(-2,2),lz=rnd(-2,2),c=rnd(0,TAU),dx=Math.cos(c)*w,dz=Math.sin(c)*w;
   pos.push(x-dx,0,z-dz,x+dx,0,z+dz,x+lx,h,z+lz);for(let k=0;k<3;k++)nor.push(-.25,1,.15);co.push(.75,.75,.7,.75,.75,.7,1.35,1.35,1.1)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));g.setAttribute('color',new THREE.Float32BufferAttribute(co,3));
  const m=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.9});m.onBeforeCompile=s=>{s.uniforms.T=T;s.vertexShader='uniform float T;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfloat sw=position.y*.09*sin(T*1.7+instanceMatrix[3].x*.05+instanceMatrix[3].z*.03);transformed.x+=sw;transformed.z+=sw*.4;')};
  const N=8200,im=new THREE.InstancedMesh(g,m,N);let n=0;for(let i=0;i<60000&&n<N;i++){const x=rnd(X0,X1),y=rnd(-150,Y1-20),q=rd(x,y),p=pd(x,y);const e=fbm(x/26+7,y/26+60,3);if(q<12+rnd(0,5)||p<2+rnd(0,5)||dirtAt(x,y)>.4)continue;if(fbm(x/20,y/20,2)<rnd(.25,.6))continue;const s=rnd(.6,1.15);put(im,n,x,gy(x,y)-.2,y,0,rnd(0,TAU),0,s,s*rnd(.7,1.3));const dr=sst(.5,.72,fbm(x/38+80,y/38+3,3));im.setColorAt(n,_c.setRGB(lerp(.2,.42,dr)*rnd(.8,1.2),lerp(.28,.36,dr)*rnd(.85,1.15),lerp(.07,.12,dr)));n++}
  im.count=n;im.receiveShadow=true;im.frustumCulled=false;S.add(im)}
 /* trees: branches plus cards of leaves, lit as one round crown */
 {const lc=document.createElement('canvas');lc.width=lc.height=256;const x=lc.getContext('2d');for(let i=0;i<230;i++){const a=rnd(0,TAU),r=Math.sqrt(rnd())*104,s=rnd(9,17);x.save();x.translate(128+Math.cos(a)*r,128+Math.sin(a)*r);x.rotate(rnd(0,TAU));const v=rnd(.6,1.1)*(.6+.4*i/230);x.fillStyle=`rgb(${92*v|0},${122*v|0},${46*v|0})`;x.beginPath();x.moveTo(-s,0);x.quadraticCurveTo(0,-s*.62,s,0);x.quadraticCurveTo(0,s*.62,-s,0);x.fill();x.strokeStyle='rgba(190,205,120,.35)';x.lineWidth=1;x.beginPath();x.moveTo(-s,0);x.lineTo(s,0);x.stroke();x.restore()}
  const lt=tex(lc,1),lm=new THREE.MeshStandardMaterial({map:lt,alphaTest:.45,side:THREE.DoubleSide,vertexColors:true,roughness:.8});lm.onBeforeCompile=s=>{s.uniforms.T=T;s.vertexShader='uniform float T;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.x+=.5*sin(T*1.3+position.y*.2+instanceMatrix[3].x);');
   s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;float faceDirection=1.;')};
  for(let v=0;v<3;v++){const list=trees.filter(t=>t[3]===v),tk=new Mod();tk.limb([0,-2,0],[rnd(-1,1),17,rnd(-1,1)],2.1,'#4b3a28',0,1.3);const bl=[];for(let i=0;i<6;i++){const a=i/6*TAU+rnd(0,.6),r=i<5?rnd(6,9):0,y=i<5?rnd(17,25):31;bl.push([Math.cos(a)*r,y,Math.sin(a)*r,rnd(7,9.4)]);tk.limb([0,rnd(9,15),0],[Math.cos(a)*r*.8,y-1,Math.sin(a)*r*.8],.8,'#4b3a28',0,.35)}
   const P=[],N=[],U=[],C=[];for(const b of bl)for(let i=0;i<17;i++){const n=V(rnd(-1,1),rnd(-.7,1),rnd(-1,1)).normalize(),c=V(b[0],b[1],b[2]).addScaledVector(n,b[3]*rnd(.5,.95)),s=rnd(4.2,6.2);_q.setFromEuler(_e.set(rnd(0,TAU),rnd(0,TAU),rnd(0,TAU)));const X=V(1,0,0).applyQuaternion(_q).multiplyScalar(s),Y=V(0,1,0).applyQuaternion(_q).multiplyScalar(s);
     const cr=c.clone().sub(V(0,21,0)).normalize().lerp(n,.55).normalize(),ao=lerp(.6,1.35,sst(10,36,c.y))*lerp(.7,1.05,sst(3,13,Math.hypot(c.x,c.z)+Math.max(0,c.y-22)));
     for(const[u,w]of[[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]){const p=c.clone().addScaledVector(X,u).addScaledVector(Y,w);P.push(p.x,p.y,p.z);N.push(cr.x,cr.y,cr.z);U.push(u*.5+.5,w*.5+.5);C.push(ao,ao,ao)}}
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));
   const a=new THREE.InstancedMesh(tk.geo(),MATS,list.length),b=new THREE.InstancedMesh(g,lm,list.length);list.forEach((t,i)=>{const r=rnd(0,TAU);for(const im of[a,b])put(im,i,t[0],gy(t[0],t[1]),t[1],0,r,0,t[2],t[2]*.95);b.setColorAt(i,_c.setRGB(rnd(.8,1.25),rnd(.88,1.1),rnd(.7,1)))});for(const im of[a,b]){im.castShadow=im.receiveShadow=true;im.frustumCulled=false;S.add(im)}}}
 /* rocks */
 {const g=new THREE.IcosahedronGeometry(1,3),p=g.attributes.position;for(let i=0;i<p.count;i++){const v=V(p.getX(i),p.getY(i),p.getZ(i)),k=.72+fbm(v.x*1.6+9,v.y*1.6+v.z*1.9+20,3)*.62;p.setXYZ(i,v.x*k,v.y*k*.72,v.z*k)}g.computeVertexNormals();const im=new THREE.InstancedMesh(g,new THREE.MeshStandardMaterial({map:grime,normalMap:gn,roughness:.9,flatShading:true}),rocks.length);rocks.forEach((r,i)=>{put(im,i,r[0],gy(r[0],r[1])+r[2]*.15,r[1],rnd(-.3,.3),rnd(0,TAU),0,r[2],r[2]*rnd(.7,1.1),r[2]*rnd(.8,1.3));im.setColorAt(i,_c.set('#8d8a78').multiplyScalar(rnd(.75,1.1)))});im.castShadow=im.receiveShadow=true;S.add(im)}
 /* tank traps, wire and a wrecked farmhouse */
 {const m=new Mod();const hog=(x,y)=>{const k=new Mod();for(const a of[0,2.1,4.2])k.limb([Math.cos(a)*7,0,Math.sin(a)*7],[-Math.cos(a)*5,11,-Math.sin(a)*5],.95,'#6b5445',1);m.mod(k,[x,gy(x,y),y],[0,rnd(0,3),0])};
  for(const[x,y]of[[455,30],[474,122],[450,186],[470,272],[560,-6],[590,104],[575,196],[610,H+8]])hog(x,y);
  for(const[x,y,n]of[[505,60,9],[520,235,9],[640,150,8]]){for(let i=0;i<n;i++)m.add(new THREE.TorusGeometry(4.2,.2,4,14),'#87837a',[x+(i%2),gy(x,y)+4,y-n*1.5+i*3.2],[0,.3*(i%2?1:-1),0],1);for(const k of[-1,0,1])m.limb([x,-1,y+k*n*1.4],[x,9,y+k*n*1.4],.6,WOOD)}
  const k=new Mod(),B='#a08d74';k.add(box(3,26,44,.4),B,[-26,13,0]).add(box(54,22,3,.4),B,[0,11,-21]).add(box(3,15,20,.4),B,[26,7,-12]).add(box(18,12,3,.4),B,[-18,6,21]).add(box(7,8,3.6,.2),'#2a231b',[6,12,-21]).add(box(7,8,3.6,.2),'#2a231b',[-12,12,-21]);for(let i=0;i<6;i++)k.limb([-26,26-i*.4,-20+i*7],[4-i*3,20-i*2.6,-20+i*7],.9,'#4b3824');for(let i=0;i<34;i++){const s=rnd(2,6);k.add(box(s,s*.6,s*.8,.3),i%2?B:'#7c5140',[rnd(-20,30),rnd(0,3),rnd(-16,24)],[rnd(-1,1),rnd(0,3),rnd(-1,1)])}
  m.mod(k,[W-300,gy(W-300,-50)-1,-50],[0,.14,0]);const o=mesh(m,12);S.add(o)}
 /* headquarters */
 let flag;{const m=new Mod(),c='#8c8a7a';m.add(prism([[-19,0],[19,0],[15.5,19],[-15.5,19]],72,1.4),c,[0,0,0],[0,HP,0]).add(box(64,2.8,31,.8),'#78766a',[0,20,0]).add(box(25,14,4,.5),'#5f5d53',[0,7.4,-17.5]).add(box(19,12.4,4.4,.3),'#17150f',[0,6.2,-18]).add(box(9.2,12,1,.3),'#4e5a35',[-4.8,6,-20.2],[0,.25,0],1);
  for(const s of[-1,1]){m.add(box(13,3.2,2.4,.4),'#15140f',[s*23.6,12,-16.6]).add(box(15,1.4,4,.4),'#6d6b60',[s*23.6,14.6,-17.4]).add(cyl(.45,.45,10,8),GUN,[s*23.6,12,-21],[HP,0,0],1)}
  crate(m,-24,21.4,6,8,'#5b6538',.3);crate(m,-16,21.4,8,6,undefined,-.2);m.add(cyl(6,1,2.6,22),'#b2b4a6',[21,31,4],[-.8,0,-.4],1).limb([21,21,4],[21,30,4],.7,'#4b4d46',1).limb([27,21,9],[27,46,9],.35,'#3b3d38',1);
  for(let i=0;i<5;i++)m.add(new THREE.CapsuleGeometry(1.6,4,3,8),'#a78f62',[-7+i*6.6,23,-12],[0,0,HP]);m.mod(soldier({gun:1}),[8,21.4,-5],[0,HP,0],.95);m.limb([-29,0,-21],[-29,44,-21],.6,'#8b8a80',1);
  const o=mesh(m,18);o.position.set(HQ[0],-.5,HQ[1]);o.rotation.y=-HP;o.scale.setScalar(.84);S.add(o);
  const d=new Mod();crate(d,HQ[0]-8,0,H*.8,11,undefined,.2);crate(d,HQ[0]+6,0,H*.84,9,'#66714a',-.3);crate(d,HQ[0]-7,8.8,H*.8,7,'#66714a',.5);for(let i=0;i<4;i++)barrel(d,HQ[0]+22+(i%2)*6.4,H*.76+i*4,i%3?'#5d6d40':'#a04a2c');
  d.add(prism([[-19,0],[19,0],[0,20]],44,.5),'#7c8450',[HQ[0]-6,0,H*.05]).add(box(9,11,1,.3),'#2b2a1c',[HQ[0]-6,5,H*.05+22]);d.mod(truck('#5f6d40','#8a8a58'),[HQ[0]-2,0,H*1.02],[0,.5,0],1.1);S.add(mesh(d));
  const fc=document.createElement('canvas');// US flag: 13 stripes, 50 stars, real proportions
  fc.width=760;fc.height=400;const x=fc.getContext('2d');for(let i=0;i<13;i++){x.fillStyle=i%2?'#ffffff':'#b31942';x.fillRect(0,i*400/13,760,400/13+1)}x.fillStyle='#0a3161';x.fillRect(0,0,304,400*7/13);x.fillStyle='#ffffff';for(let r=0;r<9;r++)for(let c=0;c<(r%2?5:6);c++){const X=304*(1+2*c+r%2)/12,Y=400*7/13*(r+1)/10;x.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,q=i%2?4.7:12.3;x.lineTo(X+Math.cos(a)*q,Y+Math.sin(a)*q)}x.fill()}
  flag=new THREE.Mesh(new THREE.PlaneGeometry(24.7,13,20,1).translate(1.35,0,0),new THREE.MeshStandardMaterial({map:tex(fc,1),side:THREE.DoubleSide,roughness:.9}));flag.castShadow=true;flag.position.set(HQ[0]+29,31,HQ[1]-24);S.add(flag);
  }

 /* ---- enemies, drawn in batches ---- */
 const inst=(m,n,ao)=>{const im=new THREE.InstancedMesh(m.geo(ao),MATS,n);im.castShadow=im.receiveShadow=true;im.frustumCulled=false;im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);for(let i=0;i<n;i++)im.setColorAt(i,_c.setRGB(1,1,1));im.count=0;S.add(im);return im};
 const foot=o=>{const b=new Mod();torso(b,o);arms(b,o.u,1);rifle(b);const l=new Mod(),r=new Mod();legs(l,o.u,'#241b14',0);legs(r,o.u,'#241b14',0);return[inst(b,300),inst(l,300,-20),inst(r,300,-20)]};
 const hv={c:'#4a4442',d:'#8e2f22'},tk={c:'#94563c',d:'#6b3626'},bs={c:'#5c4640',d:'#92291f',boss:1};
 const K={grunt:foot({u:'#9c4a35',v:'#5e3527',h:'#b23a2a'}),runner:foot({u:'#d8ae22',v:'#6b5316',h:'#ffd21f',pack:0}),truck:[inst(truck(),60)],tank:[inst(tankHull(tk),60),inst(tankTurret(tk),60,0)],heavy:[inst(tankHull(hv),40),inst(tankTurret(hv),40,0)],boss:[inst(tankHull(bs),20),inst(tankTurret(bs),20,0)],panzer:[inst(pzHull(),14),inst(pzTurret(),14,0)],ali:[inst(gator(),30,0),inst(rotor3(),30,0),inst(rotor3(),30,0)],heli:[inst(heli(),50,0),inst(rotor(),50,0)]};
 const A=new THREE.Matrix4(),Bm=new THREE.Matrix4(),Cm=new THREE.Matrix4(),Z=V(1,1,1);const HA=72;
 function enemies(en,falls,time){for(const k in K)for(const m of K[k])m.count=0;
  const one=(e,ft)=>{const P=K[e.k],i=P[0].count;if(i>=P[0].instanceMatrix.count)return;let y=gy(e.x,e.y),sc=.72,rz=0,rx=0,b=1;
   if(e.e.air)y+=HA+Math.sin(time*2+e.ph)*1.5;if(e.k==='boss')sc=2.1;if(e.k==='panzer')sc=2.15;if(e.k==='ali')sc=1.85;if(e.k==='truck')sc=1.08;if(e.k==='tank')sc=1.32;if(e.k==='heavy')sc=1.62;if(e.k==='heli')sc=1.6;
   if(ft!=null){const t=e.ft0-ft;if(e.e.r<9){rz=Math.min(1,t*4)*1.45*(e.ph>3?1:-1);y-=Math.max(0,t-.9)*9}else if(e.e.air){y=Math.max(gy(e.x,e.y)+4,y-t*t*70);rx=t*1.2;b=.3}else{b=.13;y-=Math.max(0,t-2)*16}}else{if(e.e.air)rz=e.mov?-.12:.03;b=e.fl>0?1.9:1;if(e.e.r>9&&!e.e.air){rz=Math.sin(e.d*.17)*.012;y+=Math.sin(e.d*.3)*.2}}
   _q.setFromEuler(_e.set(rx,-e.a,rz,'YXZ'));A.compose(V(e.x,y,e.y),_q,V(sc,sc,sc));_c.setRGB(b,b,b*(e.slow>0?1.5:1));
   const st=(m,M)=>{m.setMatrixAt(i,M);m.setColorAt(i,_c);m.count=i+1};
   if(e.k==='grunt'||e.k==='runner'){const w=ft!=null?.2:!e.mov?.12:Math.sin(e.d*(e.k==='runner'?.2:.27)+e.ph)*(e.k==='runner'?.85:.55);A.multiply(Bm.makeTranslation(0,Math.abs(w)*.8-.6,0));st(P[0],e.k==='runner'?Cm.copy(A).multiply(Bm.makeRotationZ(-.12)):A);for(const s of[1,-1]){Cm.copy(A).multiply(Bm.makeTranslation(0,8.2,s*1.7)).multiply(Bm.makeRotationZ(w*s));st(P[s>0?1:2],Cm)}}
   else{st(P[0],A);if(e.k==='tank'||e.k==='heavy'||e.k==='boss')st(P[1],Cm.copy(A).multiply(Bm.makeTranslation(-1,11.4,0)).multiply(Bm.makeRotationY(Math.sin(time*.6+e.ph)*.25)));if(e.k==='panzer')st(P[1],Cm.copy(A).multiply(Bm.makeTranslation(-1.5,10.9,0)).multiply(Bm.makeRotationY(Math.sin(time*.4+e.ph)*.14)));if(e.k==='ali'){st(P[1],Cm.copy(A).multiply(Bm.makeTranslation(-2,12,0)).multiply(Bm.makeRotationY(time*27)));st(P[2],Cm.copy(A).multiply(Bm.makeTranslation(-2,16.6,0)).multiply(Bm.makeRotationY(1-time*27)))}if(e.k==='heli')st(P[1],Cm.copy(A).multiply(Bm.makeTranslation(-1,10.4,0)).multiply(Bm.makeRotationY(time*31)))}};
  for(const e of en)one(e);for(const e of falls)one(e,e.ft);
  for(const k in K)for(const m of K[k])if(m.count){m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true}}

 /* ---- player troops ---- */
 const TW=new Map();
 function towers(tw){for(const[k,o]of TW)if(!tw.includes(k)){S.remove(o.g);o.g.traverse(x=>x.geometry&&x.geometry.dispose());TW.delete(k)}
  for(const t of tw){const key=t.type+t.lv+t.br;let o=TW.get(t);if(!o||o.key!==key){if(o){S.remove(o.g);o.g.traverse(x=>x.geometry&&x.geometry.dispose())}const p=towerParts(t.type,Math.min(4,t.lv),t.br),g=new THREE.Group();g.position.set(t.x,0,t.y);if(p.b.p.length)g.add(mesh(p.b));o={key,g,top:p.t.p.length?mesh(p.t,p.h?0:14):null,rot:-t.ang};if(o.top)g.add(o.top);g.scale.setScalar(1.65);g.position.y=WH+.4;if(t.type==='heli'){o.rotor=mesh(rotor(),0);o.rotor.position.set(-1,10.4,0);o.top.add(o.rotor)}S.add(g);TW.set(t,o)}
   if(o.top){let d=-t.ang-o.rot;d=Math.atan2(Math.sin(d),Math.cos(d));o.rot+=d*.35;o.top.rotation.y=o.rot;const k=t.rec*(t.type==='mortar'?1.6:t.type==='mg'?.5:1);if(o.rotor){o.top.position.set(((t.hx||t.x)-t.x)/1.65,(HOV-WH)/1.65+Math.sin(T.value*1.8)*.8,((t.hy||t.y)-t.y)/1.65);o.top.rotation.z=-.08;o.rotor.rotation.y=T.value*31}else if(t.type==='heli'){o.top.position.set(((t.hx||t.x)-t.x)/1.65,(HOV+70-WH)/1.65,((t.hy||t.y)-t.y)/1.65);o.top.rotation.set(-.18,-(t.hd||0),0,'YXZ')}else if(t.type==='drone')o.top.position.set(0,Math.sin(T.value*2.3+t.x)*1.1,0);else o.top.position.set(-Math.cos(o.rot)*k,0,Math.sin(o.rot)*k)}}}

 const WM=[null,null,null],rub=[];
 function walls(ws){ws.forEach((w,i)=>{const k=w?w.lv:0,c=WM[i];if((c?c.k:0)===k)return;if(c){S.remove(c.m);c.m.geometry.dispose();WM[i]=null}if(k){const m=mesh(wallMod(k,H-8,i===0),WH);m.scale.x=2.1;m.position.set(WALLX[i],0,H/2);S.add(m);WM[i]={k,m};if(rub[i]){S.remove(rub[i]);rub[i]=null}}})}
 function ruin(i){if(rub[i])return;const m=mesh(rubbleMod(H),6);m.position.set(WALLX[i],0,H/2);m.scale.x=1.8;S.add(m);rub[i]=m}
 /* ---- particles ---- */
 const puff=c=>{const cc=document.createElement('canvas');cc.width=cc.height=128;const x=cc.getContext('2d');for(let i=0;i<34;i++){const a=rnd(0,TAU),r=rnd(0,34),s=rnd(12,28),g=x.createRadialGradient(64+Math.cos(a)*r,64+Math.sin(a)*r,0,64+Math.cos(a)*r,64+Math.sin(a)*r,s);g.addColorStop(0,'rgba(255,255,255,.22)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,128,128)}return new THREE.CanvasTexture(cc)};const PT=puff(),PS={value:1};
 // muzzle flash: hot core with uneven spikes
 const star=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');x.translate(64,64);for(let i=0;i<13;i++){const a=i/13*TAU+rnd(-.2,.2),l=rnd(26,62),w=rnd(4,9),g=x.createLinearGradient(0,0,Math.cos(a)*l,Math.sin(a)*l);g.addColorStop(0,'rgba(255,255,255,.9)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.beginPath();x.moveTo(Math.cos(a+HP)*w,Math.sin(a+HP)*w);x.lineTo(Math.cos(a)*l,Math.sin(a)*l);x.lineTo(-Math.cos(a+HP)*w,-Math.sin(a+HP)*w);x.fill()}const g=x.createRadialGradient(0,0,0,0,0,30);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(-64,-64,128,128);return new THREE.CanvasTexture(c)})();
 // hard little lumps for dirt, brass and sparks
 const lump=(()=>{const c=document.createElement('canvas');c.width=c.height=32;const x=c.getContext('2d');x.fillStyle='#fff';x.beginPath();for(let i=0;i<9;i++){const a=i/9*TAU,q=rnd(9,14);x.lineTo(16+Math.cos(a)*q,16+Math.sin(a)*q)}x.fill();return new THREE.CanvasTexture(c)})();
 const cloud=(n,add,map=PT,hard)=>{const g=new THREE.BufferGeometry(),p=new THREE.BufferAttribute(new Float32Array(n*3),3),c=new THREE.BufferAttribute(new Float32Array(n*4),4),s=new THREE.BufferAttribute(new Float32Array(n*2),2);g.setAttribute('position',p);g.setAttribute('aC',c);g.setAttribute('aS',s);
  const m=new THREE.ShaderMaterial({uniforms:{t:{value:map},k:PS},transparent:true,depthWrite:false,blending:add?THREE.AdditiveBlending:THREE.NormalBlending,vertexShader:'attribute vec4 aC;attribute vec2 aS;uniform float k;varying vec4 c;varying float r;void main(){c=aC;r=aS.y;vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;vec4 q=projectionMatrix*vec4(m.xyz*(1.-aS.x*.75/length(m.xyz)),1.);gl_Position.z=q.z/q.w*gl_Position.w;gl_PointSize=max(1.5,aS.x*k/-m.z);}',fragmentShader:'uniform sampler2D t;varying vec4 c;varying float r;void main(){vec2 p=gl_PointCoord-.5;float a=cos(r),b=sin(r);float v=texture2D(t,mat2(a,-b,b,a)*p+.5).a;'+(add?'gl_FragColor=vec4(c.rgb*c.a*v*1.6,1.);':hard?'if(v*c.a<.3)discard;gl_FragColor=vec4(c.rgb*(1.1-p.y*.7),1.);':'float l=.7+.62*(.5-p.y-p.x*.6)*.95;gl_FragColor=vec4(c.rgb*l,c.a*min(1.,v*1.35));')+'}'});
  const o=new THREE.Points(g,m);o.frustumCulled=false;o.renderOrder=add?7:hard?5:6;S.add(o);return{o,g,p,c,s,n,i:0}};
 const smoke=cloud(1000),fire=cloud(700,1),flashes=cloud(200,1,star),bits=cloud(700,0,lump,1),LAY=[smoke,fire,flashes,bits];
 const hex={};const rgb=h=>hex[h]||(hex[h]=[1,3,5].map(i=>parseInt(h.substr(i,2),16)/255));
 function particles(ps){for(const c of LAY)c.i=0;for(const p of ps){const c=p.k===2?flashes:p.k===3?bits:p.add?fire:smoke,i=c.i;if(i>=c.n||p.wait>0)continue;c.i++;const f=1-p.l/p.m,q=rgb(p.c),z=p.c2?rgb(p.c2):q,m=p.c2?sst(.05,p.cm||.45,f):0;c.p.setXYZ(i,p.x,p.h,p.y);c.s.setXY(i,lerp(p.r,p.r2,Math.sqrt(f)),p.rot+f*(p.k===3?9:.8));const k=p.k===3?1:p.k===2?p.a*(1-f*.6):p.a*(f<.08?f*12.5*.6+.4:1)*(p.add?1-f:Math.min(1,(1-f)*1.7));c.c.setXYZW(i,lerp(q[0],z[0],m),lerp(q[1],z[1],m),lerp(q[2],z[2],m),Math.min(1,k))}
  for(const c of LAY){c.g.setDrawRange(0,c.i);if(c.i)c.p.needsUpdate=c.c.needsUpdate=c.s.needsUpdate=true}}
 /* bullets, beams, shells and rockets */
 const line=(n,o)=>{const m=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshBasicMaterial({color:'#fff',blending:THREE.AdditiveBlending,transparent:true,opacity:o,depthWrite:false,toneMapped:false}),n);m.frustumCulled=false;for(let i=0;i<n;i++)m.setColorAt(i,_c.setRGB(1,1,1));S.add(m);return m};
 const bul=line(160,.5),beam=line(40,.9);
 const solid=(g,c,n,o={})=>{const m=new THREE.InstancedMesh(g,c,n);m.castShadow=true;m.frustumCulled=false;m.count=0;S.add(m);return m};
 const rm=new Mod();rm.add(cyl(1,1,8,12),'#d8d6cb').add(cyl(.1,1,2.6,12),'#b3402c',[0,5.3,0]).add(cyl(1.05,1.05,.8,12),'#3b3d38',[0,2.4,0]);for(let i=0;i<4;i++){const a=i*HP;rm.add(box(2,2.2,.25,.08),'#4c4f49',[Math.cos(a)*1.5,-3.2,Math.sin(a)*1.5],[0,-a,0])}rm.add(cyl(.8,.6,.8,10),'#ffb347',[0,-4.3,0],[0,0,0],2);
 const sh=solid(new THREE.CapsuleGeometry(1,2.6,3,10),new THREE.MeshStandardMaterial({color:'#3f4431',roughness:.45,metalness:.4}),80),rk=solid(rm.geo(0),MATS,60);
 function shots(ts,ss){let n=0,m=0;for(const t of ts){const a=V(t.x,t.h,t.y),b=V(t.X,t.H,t.Y),d=b.clone().sub(a),L=d.length()||1;d.divideScalar(L);_q.setFromUnitVectors(V(1,0,0),d);
   if(t.beam){if(m>=40)continue;const w=t.w*(.7+Math.random()*.5);A.compose(a.add(b).multiplyScalar(.5),_q,V(L,w,w));beam.setColorAt(m,_c.set(t.beam));beam.setMatrixAt(m++,A)}
   else if(!t.hid&&n<160){const k=1-Math.max(0,t.l)/t.m,len=Math.min(t.len||9,L),e=Math.max(len/2,k*L-len/2);A.compose(a.addScaledVector(d,e),_q,V(len,t.w,t.w));bul.setColorAt(n,_c.set(t.c||'#ffdf9a'));bul.setMatrixAt(n++,A)}}
  bul.count=n;beam.count=m;for(const[o,k]of[[bul,n],[beam,m]])if(k){o.instanceMatrix.needsUpdate=true;o.instanceColor.needsUpdate=true}
  n=0;m=0;for(const s of ss){if(s.x==null)continue;const d=V(s.dx,s.dh,s.dy);if(d.lengthSq()<1e-6)d.set(1,0,0);_q.setFromUnitVectors(V(0,1,0),d.normalize());const z=s.size||1;A.compose(V(s.x,s.h,s.y),_q,V(z,z,z));if(s.kind==='rocket'||s.kind==='missile'){if(m<60)rk.setMatrixAt(m++,A)}else if(n<80)sh.setMatrixAt(n++,A)}
  sh.count=n;rk.count=m;if(n)sh.instanceMatrix.needsUpdate=true;if(m)rk.instanceMatrix.needsUpdate=true}
 /* scorch marks */
 const dc=document.createElement('canvas');dc.width=dc.height=128;{const x=dc.getContext('2d');for(let i=0;i<60;i++){const a=rnd(0,TAU),r=rnd(0,1)**1.5*44,s=rnd(8,22),g=x.createRadialGradient(64+Math.cos(a)*r,64+Math.sin(a)*r,0,64+Math.cos(a)*r,64+Math.sin(a)*r,s);g.addColorStop(0,'rgba(20,15,10,.3)');g.addColorStop(1,'rgba(20,15,10,0)');x.fillStyle=g;x.fillRect(0,0,128,128)}}
 const dg=new THREE.PlaneGeometry(1,1);dg.rotateX(-HP);const DN=46,dm=new THREE.InstancedMesh(dg,new THREE.MeshBasicMaterial({map:tex(dc,1),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4}),DN);dm.frustumCulled=false;dm.count=0;S.add(dm);let di=0;
 const scorch=(x,y,r)=>{put(dm,di%DN,x,gy(x,y)+.5,y,0,Math.random()*6,0,r*3.2);di++;dm.count=Math.min(di,DN);dm.instanceMatrix.needsUpdate=true};

 /* ---- camera ---- */
 let q=Math.min(2,devicePixelRatio||1),cw=1,ch=1;const camP=V(0,0,0),tgt=V(W/2,0,H/2);
 function fit(w,h){cw=w;ch=h;ren.setPixelRatio(q);ren.setSize(w,h,false);cam.aspect=w/h;const el=47*Math.PI/180;const cs=[[-8,0,H+6],[W-6,0,H+6],[20,WH+58,-8],[W-20,20,-8]];
  let lo=200,hi=5000;for(let it=0;it<34;it++){const d=(lo+hi)/2;let x0=9,x1=-9,y0=9,y1=-9;tgt.set(W/2,0,H/2);for(let s=0;s<4;s++){cam.position.set(tgt.x,Math.sin(el)*d,tgt.z+Math.cos(el)*d);cam.lookAt(tgt);cam.updateProjectionMatrix();cam.updateMatrixWorld();x0=y0=9;x1=y1=-9;for(const c of cs){const v=V(...c).project(cam);x0=Math.min(x0,v.x);x1=Math.max(x1,v.x);y0=Math.min(y0,v.y);y1=Math.max(y1,v.y)}const k=d*Math.tan(cam.fov*Math.PI/360);tgt.x+=(x0+x1)/2*k*cam.aspect;tgt.z-=(y0+y1)/2*k/Math.sin(el)}
   if(x1-x0>2||y1-y0>2)lo=d;else hi=d}
  camP.copy(cam.position);S.fog.near=camP.y*1.35;S.fog.far=camP.y*3.4;PS.value=h*q/(2*Math.tan(cam.fov*Math.PI/360))}
 const _v=V(0,0,0),project=(x,y,h=0)=>{_v.set(x,h,y).project(cam);return[(_v.x*.5+.5)*cw,(-_v.y*.5+.5)*ch]};
 const ray=new THREE.Raycaster(),pl=new THREE.Plane(V(0,1,0),-3);const pick=(px,py)=>{ray.setFromCamera(new THREE.Vector2(px/cw*2-1,1-py/ch*2),cam);const o=V(0,0,0);return ray.ray.intersectPlane(pl,o)?[o.x,o.z]:[-999,-999]};
 /* unit pictures for the buy buttons */
 function icons(types){const s=new THREE.Scene();s.environment=S.environment;s.environmentIntensity=.95;const l=new THREE.DirectionalLight('#ffe6c0',4);l.position.set(-30,50,40);s.add(l);const c=new THREE.PerspectiveCamera(24,1,1,400),out={};ren.setPixelRatio(1);ren.setSize(156,156,false);const bgc=ren.getClearColor(new THREE.Color());ren.setClearColor('#343c27',1);
  for(const t of types){const p=towerParts(t,1,0),g=new THREE.Group();if(p.b.p.length)g.add(new THREE.Mesh(p.b.geo(),MATS));if(p.t.p.length)g.add(new THREE.Mesh(p.t.geo(0),MATS));g.rotation.y=-.6;if(t==='heli'){g.children[1].position.y=20;const q=new THREE.Mesh(rotor().geo(0),MATS);q.position.set(-1,10.4,0);g.children[1].add(q)}s.add(g);const bb=new THREE.Box3().setFromObject(g),m=bb.getCenter(V(0,0,0)),r=bb.getSize(V(0,0,0)).length()*.42;c.position.copy(m).add(V(.3,.55,1).normalize().multiplyScalar(r/Math.tan(.21)));c.lookAt(m);ren.render(s,c);const o=document.createElement('canvas');o.width=o.height=156;o.getContext('2d').drawImage(canvas,0,0);out[t]=o.toDataURL();s.remove(g)}ren.setClearColor(bgc);return out}
 let slow=0,cnt=0,step=0;
 function quality(ms){if(ms>200||performance.now()<8000)return;cnt++;slow+=ms;if(cnt<100)return;const a=slow/cnt;cnt=slow=0;if(a>45&&step<4){step++;if(step===1)q=Math.min(q,1.5);if(step===2){sun.shadow.mapSize.set(1536,1024);sun.shadow.map&&sun.shadow.map.dispose();sun.shadow.map=null}if(step===3)q=1.15;if(step===4){sun.castShadow=false}fit(cw,ch)}}
 function render(st,ms){T.value=st.time;quality(ms);walls(st.walls);towers(st.tw);enemies(st.en,st.falls,st.time);particles(st.parts);shots(st.tracers,st.shells);
  flash.intensity=st.flash.i*6500;flash.position.set(st.flash.x,16,st.flash.y);
  const p=flag.geometry.attributes.position;for(let i=0;i<p.count;i++){const u=(p.getX(i)+11)/22;p.setZ(i,Math.sin(st.time*5-u*6)*2*u)}p.needsUpdate=true;flag.geometry.computeVertexNormals();
  cam.position.copy(camP);if(st.shake){cam.position.x+=(Math.random()-.5)*st.shake*.7;cam.position.z+=(Math.random()-.5)*st.shake*.7}ren.render(S,cam)}
 return{ruin,resetRuins(){rub.forEach((m,i)=>{if(m){S.remove(m);rub[i]=null}})},render,fit,project,pick,icons,gy,scorch,clear(){di=0;dm.count=0},HA,info:()=>ren.info.render}}
