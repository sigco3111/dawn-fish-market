import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone as cloneSkeleton} from 'three/addons/utils/SkeletonUtils.js';
import {OBJLoader} from 'three/addons/loaders/OBJLoader.js';
import {FISH,GAZE,angleTo,spots} from './rules.mjs';
const V=(...p)=>new T.Vector3(...p);
const M=(c,extra={})=>new T.MeshStandardMaterial({color:c,roughness:.82,flatShading:true,...extra});
const lerp=T.MathUtils.lerp;
const models=new Map();
const gltf=new GLTFLoader(),obj=new OBJLoader();
const aURL=(name)=>window.__FM_ASSETS__?.[name]||name;
const model=(name,root)=>{const box=new T.Box3().setFromObject(root); const b=box.getCenter(V());b.y=box.min.y;root.position.sub(b);const group=new T.Group();group.add(root);models.set(name,{group,extent:box.getSize(V())});};
function instance(name,scale,paint){const {group,extent}=models.get(name);const n=name==='character-employee.glb'?cloneSkeleton(group):group.clone(true);n.scale.setScalar(scale/Math.max(extent.x,extent.y,extent.z));n.traverse(o=>{if(!o.isMesh)return;o.castShadow=true;o.receiveShadow=true;if(paint){o.material=Array.isArray(o.material)?o.material.map(paint):paint(o.material);}else{if (o.material) {o.material.flatShading=true;o.material.roughness=.79;o.material.metalness=0;}}});return n;}
function box(p,s,x,y,z,mat){const q=new T.Mesh(new T.BoxGeometry(...s),mat);q.position.set(x,y,z);q.castShadow=true;q.receiveShadow=true;p.add(q);return q;}
function ball(p,r,x,y,z,mat,detail=0){const o=new T.Mesh(new T.IcosahedronGeometry(r,detail),mat);o.position.set(x,y,z);p.add(o);return o;}
function beam(p,a,b,w,mat){const va=V(...a),vb=V(...b);const q=box(p,[w,va.distanceTo(vb),w],0,0,0,mat);q.position.copy(va.add(vb).multiplyScalar(.5));q.quaternion.setFromUnitVectors(V(0,1,0),V(...b).sub(V(...a)).normalize());return q;}
function seed(n){return ()=>{n=(n*1664525+1013904223)>>>0;return n/4294967296;};}
const rand=seed(1025);
const signFont='700 76px Market';
function sign(text,sub,w,h,color='#244956',ink='#f2d6a0'){
 const c=document.createElement('canvas');c.width=512;c.height=128;const x=c.getContext('2d');x.fillStyle=color;x.fillRect(0,0,512,128);x.strokeStyle=ink;x.lineWidth=3;x.strokeRect(8,8,496,112);x.fillStyle=ink;x.textAlign='center';x.font=sub?'700 59px Market':signFont;x.fillText(text,256,sub?74:92,477);if(sub){x.font='700 16px monospace';x.fillText(sub,256,104);}const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace; return new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex}));
}
function polygon(parent,verts,mat){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts.flat(),3));g.computeVertexNormals();const o=new T.Mesh(g,mat);parent.add(o);return o;}
export class MarketView{
 constructor(host){this.host=host;this.scene=new T.Scene();this.scene.fog=new T.FogExp2(0x537a86,.028);this.cam=new T.OrthographicCamera(-6,6,3,-3,.1,80);this.renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});this.renderer.setPixelRatio(Math.min(1.7,devicePixelRatio));this.renderer.shadowMap.enabled=innerWidth>690;this.renderer.shadowMap.type=T.PCFSoftShadowMap;this.renderer.toneMapping=T.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.19;host.append(this.renderer.domElement);this.fx=[];this.display=[];this.reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;this.recoil=null;this.resize=new ResizeObserver(()=>this.setSize());this.resize.observe(host);this.setSize();}
 setSize(){const {clientWidth:w,clientHeight:h}=this.host;if(!w||!h)return;const a=w/h;const narrow=a<1.25;const r=Math.max(narrow?4.8/a:4.25,3.6);this.cam.left=-r*a;this.cam.right=r*a;this.cam.top=r;this.cam.bottom=-r;this.cam.position.set(narrow?.10:1.15,11.85,13.1);this.cam.lookAt(0,narrow?1.81:1.84,-.95);this.cam.updateProjectionMatrix();this.renderer.setSize(w,h,false);}
 project(pos){const q=V(...pos).project(this.cam);return [(q.x*.5+.5)*this.host.clientWidth,(.5-q.y*.5)*this.host.clientHeight];}
 async load(progress){const ids=[...new Set(FISH.map(f=>(f.model||f.id)+'_lo.glb'))];const roots=['Cat.obj','Dog.obj','character-employee.glb','freezer.glb',...ids];let n=0;await Promise.all(roots.map(async f=>{const url=aURL(f);const root=f.endsWith('.obj')?await obj.loadAsync(url):(await gltf.loadAsync(url)).scene;model(f,root);progress(++n,roots.length);}));await document.fonts.load(signFont);this.build();}
 build(){const s=this.scene;
  const hemi=new T.HemisphereLight(0xb1d4e9,0x6e666d,2.1);s.add(hemi);const key=new T.DirectionalLight(0xffd0a0,3.05);key.position.set(-6,10,-1);key.castShadow=true;Object.assign(key.shadow.camera,{left:-9,right:9,top:9,bottom:-9,near:1,far:27});key.shadow.mapSize.set(1024,1024);key.shadow.bias=-.0002;key.shadow.normalBias=.025;s.add(key);const fill=new T.DirectionalLight(0x8fc7dd,1.2);fill.position.set(5,5,8);s.add(fill);
  this.hemi=hemi;this.key=key;this.fill=fill;this.lamps=[];this.lampCones=[];this.streaks=[];
  this.dawn={hemiSky:new T.Color(0xb1d4e9),hemiWarm:new T.Color(0xffdcb4),hemiG:new T.Color(0x6e666d),hemiGW:new T.Color(0x8f7a6b),keyC:new T.Color(0xffd0a0),keyW:new T.Color(0xffe7ba),fillC:new T.Color(0x8fc7dd),fillW:new T.Color(0xc4a98f),fog:new T.Color(0x537a86),fogW:new T.Color(0x7f9497),_c:new T.Color()};this.skyWarm=-1;
  const sky=document.createElement('canvas');sky.width=2;sky.height=512;const cx=sky.getContext('2d');const grad=cx.createLinearGradient(0,0,0,512);grad.addColorStop(0,'#345c70');grad.addColorStop(.42,'#7d9ba3');grad.addColorStop(.65,'#e6ad87');grad.addColorStop(1,'#5b8391');cx.fillStyle=grad;cx.fillRect(0,0,2,512);const bg=new T.CanvasTexture(sky);bg.colorSpace=T.SRGBColorSpace;s.background=bg;this.skyCanvas=sky;this.skyCtx=cx;this.skyTex=bg;
  const ground=M(0x3b5960,{roughness:.57});box(s,[50,.22,43],0,-.13,-3,ground);const floor=[0x4c6265,0x435d63,0x4d6569,0x53696a,0x405960].map(c=>M(c));for(let i=-7;i<=7;i++)for(let j=-4;j<=4;j++){const p=box(s,[1.18,.015,.77],i*1.2+(j%2)*.23,0,j*.79+.85,floor[(rand()*floor.length)|0]);p.castShadow=false;}
  const puddle=new T.MeshBasicMaterial({color:0x82abb0,transparent:true,opacity:.15,depthWrite:false});for(let i=0;i<18;i++){let x=(rand()-.5)*17,z=1.4+rand()*5;const o=new T.Mesh(new T.CircleGeometry(.46+rand()*.6,8),puddle);o.rotation.x=-Math.PI/2;o.scale.y=.22+rand()*.33;o.position.set(x,.015,z);s.add(o);}
  const zinc=M(0x49626a), dark=M(0x28434d), trim=M(0x74958f), light=M(0xf2d498,{emissive:0xe29f4a,emissiveIntensity:.51}), lampDark=M(0x29474f);
  const awning=[0x99614e,0xd5bc88,0x99614e,0xd5bc88,0x99614e,0xd5bc88,0x99614e].map(c=>M(c,{side:T.DoubleSide}));
  const wallColor=[0x647e7d,0x578386,0x8b8c74,0x8d7c65,0x637983].map(c=>M(c));const roof=M(0x425760), glass=M(0x405d62), warm=M(0xecd592,{emissive:0xffb957,emissiveIntensity:.32});
  for(let i=0;i<8;i++){const x=(i-3.5)*3.3,z=-7-rand()*3,h=2+rand()*3.3,w=2.8+rand();box(s,[w,h,3],x,h/2,z,wallColor[i%5]);box(s,[w+.14,.21,3.1],x,h+.1,z,roof);for(let j=0;j<3;j++)for(let k=0;k<2;k++){const p=box(s,[.46,.55,.035],x+(j-1)*.69,.98+k*.88,z+1.517,(i+j+k)%5===0?warm:glass);p.castShadow=false;}}
  for(const [x,y,z,w,h,txt,sub,c] of [[0,3.35,-2.99,5.2,.92,'제3부두 수산','NIGHT LANDING / 03','#28505b'],[-5.25,2.08,-4.83,2.65,.62,'얼음 창고','05 / COLD ROOM','#3f686b'],[5.25,2.33,-4.35,2.55,.61,'당일 위판','04 / AUCTION','#6d5749']]){const p=sign(txt,sub,w,h,c);p.position.set(x,y,z);s.add(p);}
  box(s,[10.1,2.31,.12],0,1.13,-4.11,zinc);for(let i=0;i<12;i++)box(s,[.64,.025,.035],(i%2===0?-3.72:3.72),.26+Math.floor(i/2)*.26,-4.034,trim);
  for(const x of [-4.05,4.05]){beam(s,[x,0,-3.64],[x,2.94,-3.64],.14,dark);beam(s,[x,0,-2.98],[x,3.00,-2.98],.14,dark);beam(s,[x,2.93,-2.98],[x,3.00,-3.69],.103,trim);}
  for(let i=0;i<7;i++){const a=-4.18+i*1.194,b=a+1.194;polygon(s,[[a,3.02,-4.15],[a,2.96,-3.05],[b,2.96,-3.05],[a,3.02,-4.15],[b,2.96,-3.05],[b,3.02,-4.15]],awning[i]);polygon(s,[[a,2.96,-3.05],[a,2.72,-3.03],[b,2.72,-3.03],[a,2.96,-3.05],[b,2.72,-3.03],[b,2.96,-3.05]],awning[i]);}
  const rafter=sign('새벽 직송','',1.45,.42,'#9b6046','#ffe4a9');rafter.position.set(-3.06,2.6,-3.01);s.add(rafter);
  for(const x of [-3.7,3.7]){beam(s,[x,0,-4.35],[x,3.4,-4.35],.12,dark);beam(s,[x,3.4,-4.35],[x,3.4,-3.7],.09,dark);box(s,[.55,.2,.43],x,3.31,-3.7,lampDark);box(s,[.42,.04,.35],x,3.195,-3.7,light);const point=new T.PointLight(0xffbb76,19,7,2);point.position.set(x,3.11,-3.66);s.add(point);this.lamps.push(point);
  const coneMat=new T.MeshBasicMaterial({color:0xffc182,transparent:true,opacity:.15,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide});const cone=new T.Mesh(new T.CylinderGeometry(.14,1.42,3.06,12,1,true),coneMat);cone.position.set(x,1.58,-3.68);cone.renderOrder=6;s.add(cone);this.lampCones.push(cone);
  const streakMat=new T.MeshBasicMaterial({color:0xffbd7d,transparent:true,opacity:.20,blending:T.AdditiveBlending,depthWrite:false});const streak=new T.Mesh(new T.PlaneGeometry(.92,3.4),streakMat);streak.rotation.x=-Math.PI/2;streak.position.set(x,.017,-2.35);streak.renderOrder=5;s.add(streak);this.streaks.push(streak);}
 for(const [x,z,len] of [[-1.35,.9,2.6],[1.6,1.7,2.2]]){const m=new T.MeshBasicMaterial({color:0x9fd2de,transparent:true,opacity:.10,blending:T.AdditiveBlending,depthWrite:false});const q=new T.Mesh(new T.PlaneGeometry(.62,len),m);q.rotation.x=-Math.PI/2;q.rotation.z=(rand()-.5)*.5;q.position.set(x,.016,z);q.renderOrder=5;s.add(q);this.streaks.push(q);}
  const crateWood=M(0x987e58),crateRail=M(0xb79866),stack=M(0xa3baa8),stackTrim=M(0x8aa895);
  function crate(x,z,w=.82,h=.47,under=0,sty=false){const a=sty?stack:crateWood,b=sty?stackTrim:crateRail;box(s,[w,h,w*.77],x,under+h/2,z,a);box(s,[w+.07,.09,w*.83],x,under+h-.03,z,b);for(let i=0;i<3;i++)box(s,[w,.019,.02],x,under+.09+i*.11,z+w*.39,b);}
  for(const [x,z,w,y,h] of [[-4.55,1.95,1,0,.58],[-4.55,1.94,.72,.57,.43],[-3.9,2.43,.83,0,.45],[4.88,.83,1.03,0,.52],[4.86,.83,.88,.51,.49],[4.31,1.9,.72,0,.38],[4.8,2.15,.55,0,.34],[-5.22,-1.4,1.03,0,.48],[5.08,-1.4,.82,0,.52]])crate(x,z,w,h,y,z<.9);
  const freezer=instance('freezer.glb',1.4);freezer.position.set(-4.9,0,-2.41);freezer.rotation.y=.3;s.add(freezer);
  const tableMetal=M(0x607578,{metalness:.16}),tableDark=M(0x334f59), foam=M(0xc3d4c7), foamDark=M(0x728f91), ice=[M(0xa4cbd5),M(0xc0d7d5),M(0x85b6c3),M(0xe2e9dc)];
  for(const x of [-2.7,0,2.7]){for(const dx of [-1.12,1.12])for(const z of [-1.12,1.2])box(s,[.11,.8,.11],x+dx,.40,z,tableDark);box(s,[2.64,.13,2.46],x,.79,.04,tableMetal);box(s,[2.62,.23,.06],x,.67,1.26,tableDark);const placard=sign('위판 0'+(spots.findIndex(p=>p[0]===x)+1),'',.91,.23,'#335d6a');placard.position.set(x,.66,1.302);s.add(placard);}
  this.tray=[];spots.forEach(([x,,z])=>{box(s,[2.41,.16,1.07],x,.9,z,foamDark);box(s,[2.42,.13,.065],x,1.01,z+.52,foam);box(s,[2.42,.13,.065],x,1.01,z-.52,foam);box(s,[.065,.13,1.07],x-1.18,1.01,z,foam);box(s,[.065,.13,1.07],x+1.18,1.01,z,foam);const mat=M(0x98bcc5,{emissive:0x000000});box(s,[2.3,.021,.95],x,.994,z,mat);this.tray.push(mat);for(let j=0;j<13;j++){const it=ball(s,.065+rand()*.087,x+(rand()-.5)*2.13,.987,z+(rand()-.5)*.85,ice[j%4]);it.scale.y=.63;it.rotation.y=rand()*6;}});
  const worker=instance('character-employee.glb',1.97);const workerPivot=new T.Group();workerPivot.add(worker);workerPivot.position.set(0,.06,-2.8);s.add(workerPivot);this.worker=workerPivot;this.worker.getObjectByName('arm-left').rotation.z=-1.37;this.worker.getObjectByName('arm-right').rotation.z=1.37;
  const pal=(c,w,p)=>m=>M(m?.name==='Pink'?p:m?.name==='White'?w:c);
  this.cat=this.makeCat('Cat.obj',1.62,pal(0x464b5d,0xd3cfc1,0xb47681),-.2,2.18,-.95);
  this.rival=this.makeCat('Cat.obj',1.51,pal(0xa26854,0xe2c4a1,0xb26a76),3.05,2.68,-.85);
  this.dog=this.makeCat('Dog.obj',1.69,()=>M(0x956d58),-3.82,1.95,-.64);this.dog.visible=false;
  const playerMark=sign('나','',.53,.24,'#1b4a53');playerMark.position.set(-.2,.077,2.94);playerMark.rotation.x=-Math.PI/2+.10;s.add(playerMark);
  this.decoyFish=instance('katakuchi_lo.glb',.79);this.decoyFish.visible=false;s.add(this.decoyFish);this.decoyAt=0;this.lastDecoy=0;this.pawMesh=this.arm(0xb287ba);this.playerPaw=this.arm(0xa3abb2);
  this.cones=GAZE.map(({half})=>{const coneMat=new T.MeshBasicMaterial({color:0xff8860,transparent:true,opacity:.30,depthWrite:false,side:T.DoubleSide});const g=new T.CircleGeometry(4.9,32,Math.PI/2-half,half*2);g.rotateX(Math.PI/2);const cone=new T.Mesh(g,coneMat);cone.position.set(0,1.15,-2.8);cone.renderOrder=7;s.add(cone);const edges=new T.LineSegments(new T.EdgesGeometry(g),new T.LineBasicMaterial({color:0xffbc91,transparent:true,opacity:.73,depthWrite:false}));cone.add(edges);edges.renderOrder=8;return cone;});
  const moteG=new T.BufferGeometry(),xyz=[];for(let i=0;i<105;i++)xyz.push((rand()-.5)*22,.55+rand()*5,-6+rand()*13);moteG.setAttribute('position',new T.Float32BufferAttribute(xyz,3));this.motes=new T.Points(moteG,new T.PointsMaterial({color:0xf5cfaa,size:.035,transparent:true,opacity:.48,depthWrite:false}));s.add(this.motes);
 }
 makeCat(file,size,palette,x,z,rotation){const g=new T.Group();const o=instance(file,size,palette);g.add(o);g.position.set(x,0,z);g.rotation.y=rotation;this.scene.add(g);return g;}
 arm(c){const g=new T.Group();const a=new T.Mesh(new T.CylinderGeometry(.095,.11,1,7),M(c));const b=ball(g,.21,0,0,0,M(c),1);b.scale.set(.95,.52,1.15);g.add(a);this.scene.add(g);g.visible=false;return {g,a,b};}
 poseArm(arm,from,to){const a=V(...from),b=V(...to),diff=b.clone().sub(a);arm.g.visible=true;arm.a.position.copy(a.lerp(b,.55));arm.a.scale.y=diff.length();arm.a.quaternion.setFromUnitVectors(V(0,1,0),diff.normalize());arm.b.position.copy(b);}
 syncFish(n,f){if(this.display[n]?.id===f?.id)return;if(this.display[n]){this.scene.remove(this.display[n].g);this.display[n].g.traverse(o=>{if(o.isMesh)o.material.dispose();});}if(!f){this.display[n]=null;return;}const mats=[];const g=instance((f.model||f.id)+'_lo.glb',[.91,1.28,1.64,2.02][f.rank],m=>{const q=m.clone();q.color.setHex(0xffffff).lerp(new T.Color(f.tint),f.golden?.55:.19);q.roughness=f.golden?.38:.86;q.metalness=0;q.flatShading=true;if(f.golden){q.emissive=new T.Color(0xd78f2c);q.emissiveIntensity=.55;mats.push(q);}return q;});
 if(f.golden){const glow=new T.Mesh(new T.RingGeometry(.42,.62,22),new T.MeshBasicMaterial({color:0xffd571,transparent:true,opacity:.4,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide}));glow.rotation.x=-Math.PI/2;glow.position.y=.06;g.add(glow);mats.push(glow.material);}
 g.position.set(...spots[n]);g.rotation.set(.19,[-.13,.19,-.17,.25,-.13,.17][n],0);this.scene.add(g);this.display[n]={id:f.id,g,golden:!!f.golden,mats};}
 spark(n){const [x,y,z]=spots[n];for(let i=0;i<8;i++){const m=new T.MeshBasicMaterial({color:i%2?0xffe9ad:0xffc95e,transparent:true,opacity:.95,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide});const q=new T.Mesh(new T.PlaneGeometry(.16,.05),m);q.position.set(x,y+.22,z);const a=i*.785+rand()*.4;q.rotation.set(rand()*3,rand()*3,rand()*3);this.scene.add(q);this.fx.push({g:q,time:.46,shard:{vx:Math.cos(a)*(1.6+rand()),vy:1.5+rand()*1.4,vz:Math.sin(a)*(1.6+rand()),vr:6+rand()*8}});}
  const m=new T.MeshBasicMaterial({color:0xfff3cf,transparent:true,opacity:.9,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide});const fl=new T.Mesh(new T.CircleGeometry(.55,18),m);fl.rotation.x=-Math.PI/2;fl.position.set(x,y+.1,z);this.scene.add(fl);this.fx.push({g:fl,time:.3,flash:true});}
 pulse(n,c){if(this.fx.length>=15)return;const [x,y,z]=spots[n];const m=new T.MeshBasicMaterial({color:c,transparent:true,opacity:.85,side:T.DoubleSide,depthWrite:false});const g=new T.Mesh(new T.RingGeometry(.37,.41,20),m);g.rotation.x=-Math.PI/2;g.position.set(x,y+.13,z);this.scene.add(g);this.fx.push({g,time:.54});}
 impact(n,by,now){this.recoil={n,by,now};this.pulse(n,by==='eye'?0xff865c:0xffc073);}
 resetEffects(){this.recoil=null;for(const {g} of this.fx){this.scene.remove(g);g.material.dispose();g.geometry.dispose();}this.fx=[];}
 daylight(round,anim){const d=this.dawn;const k=round.mode==='run'?Math.min(1,round.t/60):round.mode==='end'?1:.12;
  this.hemi.color.lerpColors(d.hemiSky,d.hemiWarm,k);this.hemi.groundColor.lerpColors(d.hemiG,d.hemiGW,k);this.hemi.intensity=2.1+k*.34;
  this.key.color.lerpColors(d.keyC,d.keyW,k);this.key.intensity=3.05+k*.38;
  this.fill.color.lerpColors(d.fillC,d.fillW,k);this.fill.intensity=1.2-k*.34;
  this.scene.fog.color.lerpColors(d.fog,d.fogW,k);this.renderer.toneMappingExposure=1.19+k*.11;
  const lampK=1-k*.72;
  this.lamps.forEach((l,i)=>{l.intensity=19*lampK*(.93+.07*Math.sin(anim*21+i*2.4));});
  this.lampCones.forEach((c,i)=>{c.material.opacity=.15*lampK*(.9+.1*Math.sin(anim*21+i*2.4));});
  this.streaks.forEach((st,i)=>{st.material.opacity=(i<2?.20:.10)*lampK*(.86+.14*Math.sin(anim*17+i*1.7));});
  if(Math.abs(k-this.skyWarm)>.03)this.paintSky(k);
 }
 paintSky(k){this.skyWarm=k;const cx=this.skyCtx;const mix=(a,b)=>{const pa=parseInt(a.slice(1),16),pb=parseInt(b.slice(1),16);const r=((pa>>16)+(((pb>>16)-(pa>>16))*k))|0,g=(((pa>>8)&255)+((((pb>>8)&255)-((pa>>8)&255))*k))|0,bl=((pa&255)+(((pb&255)-(pa&255))*k))|0;return '#'+((1<<24)+(r<<16)+(g<<8)+bl).toString(16).slice(1);};
  const grad=cx.createLinearGradient(0,0,0,512);grad.addColorStop(0,mix('#345c70','#5d7d95'));grad.addColorStop(.42,mix('#7d9ba3','#b3a89c'));grad.addColorStop(.65,mix('#e6ad87','#ffc98c'));grad.addColorStop(1,mix('#5b8391','#8aa3a8'));cx.fillStyle=grad;cx.fillRect(0,0,2,512);this.skyTex.needsUpdate=true;}
 render(round,anim,dt){if(!this.worker)return;this.daylight(round,anim);const {held,rival:r}=round;const hit=this.recoil&&anim-this.recoil.now<.85?this.recoil:null, age=hit?anim-hit.now:0, eye=hit?.by==='eye';const recoil=hit&&!this.reduced?Math.max(0,1-age/.55):0;
  this.worker.rotation.y=lerp(this.worker.rotation.y,eye?angleTo(hit.n):round.gaze,eye?.34:.22);this.worker.getObjectByName('arm-right').rotation.z=1.37-recoil*(eye?.92:0);this.worker.position.y=.06+Math.sin(anim*2)*.012;
  this.dog.visible=round.stage===2;this.dog.position.x=-3.82+Math.sin(anim*1.9)*.32;this.dog.rotation.y=-.62+Math.sin(anim*1.9)*.25;
  const active=r.slot>=0, reach=active?(r.state==='warn'?.45:1):0;
  this.rival.position.x=lerp(this.rival.position.x,3.05-.16*reach,.16);
  this.rival.position.z=lerp(this.rival.position.z,2.68-.23*reach,.16);
  this.rival.rotation.y=lerp(this.rival.rotation.y,reach?-1.16+(r.slot%3-1)*.12:-.85,.13);
  this.rival.position.y=.015+(this.reduced?0:Math.sin(anim*4)*.018);this.cat.position.y=.02+Math.sin(anim*3.4)*.024;this.cat.position.z=2.18+recoil*.49;this.cat.scale.y=1-recoil*.21;if(held>=0)this.cat.rotation.y=lerp(this.cat.rotation.y,-.95-spots[held][0]*.14,.13);
  if(round.decoy>this.lastDecoy+.1)this.decoyAt=anim;this.lastDecoy=round.decoy;
  const d=Math.min(1,(anim-this.decoyAt)/.52);this.decoyFish.visible=round.decoy>0;this.decoyFish.position.set(lerp(-.22,-3.95,d),.12+1.33*Math.sin(Math.PI*d),lerp(2.13,2.02,d));this.decoyFish.rotation.set(.12,d*7,(1-d)*1.3);
  this.cones.forEach((cone,i)=>{cone.visible=i===round.stage;if(!cone.visible)return;cone.rotation.y=eye?angleTo(hit.n):round.gaze;cone.material.color.setHex(eye?0xff5944:round.decoy>0?0xffc362:0xff9066);cone.material.opacity=eye?.56-age*.19:(round.decoy>0?.24:.32);});
  for(let n=0;n<spots.length;n++){const f=round.target(n);this.syncFish(n,f);const p=spots[n],g=this.display[n]?.g;const gd=this.display[n];if(gd?.golden){const pul=.5+.28*Math.sin(anim*5.6);gd.mats.forEach(m=>{if(m.emissive)m.emissiveIntensity=p;else m.opacity=.3+.18*Math.sin(anim*5.6);});}const watch=eye?n===hit.n:round.watched[n];this.tray[n].emissive.setHex(watch?0xe56644:r.slot===n?0x9967cd:0x000000);this.tray[n].emissiveIntensity=watch?.42:.24;if(g){const fhold=held===n, tug=fhold&&r.state==='tug'&&r.slot===n;g.position.y=lerp(g.position.y,p[1]+(fhold?.12+Math.min(.12,round.progress*.1):0),.18);g.position.x=p[0]+(tug?(this.reduced?0:Math.sin(anim*31)*.10):0);g.position.z=lerp(g.position.z,p[2]+(fhold?.16:0)+(r.slot===n&&r.state==='paw'?-.09:0),.15);g.rotation.x=.19+(fhold?.10*Math.sin(anim*23):0);}}
  this.pawMesh.g.visible=false;this.playerPaw.g.visible=false;
  if(r.slot>=0&&['paw','tug','warn'].includes(r.state)){const p=spots[r.slot];const k=r.state==='warn'?.5:1;const {x,z}=this.rival.position;this.poseArm(this.pawMesh,[x-.28,.49,z-.28],[lerp(x-.28,p[0]+.38,k),p[1]+.17,lerp(z-.28,p[2]+.13,k)]);}
  if(round.swing>0&&round.swingSlot===null){const {x,z}=this.cat.position;this.poseArm(this.playerPaw,[x,.4,z-.02],[x+.65,.65,z-.56]);}
  else if(held>=0||round.swing>0){const target=spots[round.swing>0&&Number.isInteger(round.swingSlot)?round.swingSlot:held>=0?held:r.slot>=0?r.slot:1];this.poseArm(this.playerPaw,[this.cat.position.x,.4,this.cat.position.z-.02],[target[0]-.2,target[1]+.14,target[2]+.2+(round.swing>0?.26:0)]);}
  this.motes.rotation.y=anim*.021;
  for(let i=this.fx.length-1;i>=0;i--){const f=this.fx[i];f.time-=dt;if(f.time<=0){this.scene.remove(f.g);f.g.material.dispose();f.g.geometry.dispose();this.fx.splice(i,1);}else if(f.shard){const v=f.shard;f.g.position.x+=v.vx*dt;f.g.position.y+=v.vy*dt;f.g.position.z+=v.vz*dt;v.vy-=6.5*dt;f.g.rotation.x+=v.vr*dt;f.g.rotation.z+=v.vr*.7*dt;f.g.material.opacity=Math.max(0,f.time/.46)*.95;}
  else if(f.flash){f.g.scale.setScalar(1+(1-f.time/.3)*1.6);f.g.material.opacity=(f.time/.3)*.9;}
  else{const p=1-f.time/.54;f.g.scale.setScalar(1+p*1.7);f.g.material.opacity=(1-p)*.78;}}
  this.renderer.render(this.scene,this.cam);
 }
}
