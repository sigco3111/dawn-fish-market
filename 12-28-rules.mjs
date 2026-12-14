export const FISH=[
 {id:'katakuchi',name:'멸치',rank:0,points:40,hold:.43,tint:0xacc6c8},
 {id:'aji',name:'전갱이',rank:0,points:55,hold:.57,tint:0xb6c3a7},
 {id:'saba',name:'고등어',rank:1,points:110,hold:.88,tint:0x8eb3bc},
 {id:'kasago',name:'쏨뱅이',rank:1,points:125,hold:.98,tint:0xd4886e},
 {id:'madai',name:'참돔',rank:2,points:180,hold:1.23,tint:0xd9928e},
 {id:'kihada',name:'황다랑어',rank:2,points:230,hold:1.42,tint:0x8fa5ab},
 {id:'buri',name:'방어',rank:2,points:200,hold:1.3,tint:0x8aab9c},
 {id:'tachiuo',name:'갈치',rank:1,points:140,hold:1.02,tint:0xb6c6cd},
 {id:'golden',name:'금빛 대어',rank:3,points:400,hold:2.2,tint:0xf2c14e,golden:true,noise:68,model:'kihada'},
];
export const TUG_HITS=5, TUG_TIME=2.2, ORDER_BONUS=150;
export const SIZE=['소','중','대','특대'];
export const GOLDEN=FISH.find(f=>f.golden);
export const spots=[[-2.7,1.07,.66],[0,1.07,.66],[2.7,1.07,.66],[-2.7,1.07,-.54],[0,1.07,-.54],[2.7,1.07,-.54]];
// One shared definition for the cone, target warnings and exposure checks.
export const GAZE=[{speed:1.2,half:.245,grace:.16},{speed:1.65,half:.30,grace:.16},{speed:1.28,half:.225,grace:.23}];
export const angleTo=n=>Math.atan2(spots[n][0],spots[n][2]+2.8);
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export class Round{
 constructor(random=Math.random,emit=()=>{},free=false){this.free=free;this.rng=random;this.emit=emit;this.t=0;this.mode='ready';this.stage=0;this.score=0;this.combo=0;this.bestCombo=0;this.strikes=0;this.baits=2;this.swats=0;this.tugs=0;this.caught={};this.slots=[0,2,1,4,5,3].map(i=>({fish:FISH[i],refill:0}));this.held=-1;this.progress=0;this.tugHits=0;this.rival={slot:-1,state:'idle',time:0,next:2.6};this.noise=0;this.alert=0;this.block=0;this.decoy=0;this.jolt=0;this.gaze=-.7;this.gazePhase=-1.15;this.watched=spots.map(()=>false);this.swing=0;this.last=[];this.order=this.makeOrder();this.orderDone=false;this.goldenAt=10+this.rng()*34;this.goldenSpawned=false;}
 makeOrder(){const big=FISH.filter(f=>f.rank===2&&!f.golden).map(f=>f.id),small=FISH.filter(f=>f.rank<=1).map(f=>f.id);const pick=a=>a[Math.floor(this.rng()*a.length)];return [{id:pick(big),need:1+Math.floor(this.rng()*2),have:0},{id:pick(small),need:1+Math.floor(this.rng()*2),have:0}];}
 start(){this.mode='run';this.emit('start');}
 target(n){return this.slots[n]?.fish;}
 grab(n){if(this.mode!=='run'||this.held>=0||this.block>0||!this.target(n))return false;this.held=n;this.progress=0;this.exposure=0;this.emit('grab',n);this.beginTug();return true;}
 beginTug(){const r=this.rival;if(r.state!=='paw'||r.slot!==this.held)return false;r.state='tug';r.time=TUG_TIME;this.tugHits=0;this.emit('tug',r.slot);return true;}
 release(cancel=false){const n=this.held;if(n<0)return false;const f=this.target(n),p=this.progress,contest=this.rival.slot===n&&['paw','tug'].includes(this.rival.state);this.held=-1;this.progress=0;
 if(this.rival.slot===n&&this.rival.state==='tug'){this.rival.state='paw';this.rival.time=Math.min(this.rival.time,.85);}
 if(cancel||!f||p<f.hold||contest){this.emit('retreat',n);return false;}
 this.combo++;this.bestCombo=Math.max(this.bestCombo,this.combo);const points=f.points+Math.min(80,(this.combo-1)*15);this.score+=points;this.caught[f.id]=(this.caught[f.id]||0)+1;this.last.unshift(f.name);this.last.length=Math.min(4,this.last.length);this.take(n);if(this.rival.slot===n)this.rivalReset(.8);this.emit('catch',{n,points,fish:f});
 for(const item of this.order)if(item.id===f.id&&item.have<item.need)item.have++;
 if(!this.orderDone&&this.order.every(i=>i.have>=i.need)){this.orderDone=true;this.score+=ORDER_BONUS;this.emit('order',{bonus:ORDER_BONUS,items:this.order});if(this.free)this.orderWait=1.4;}
 return true;}
 take(n){this.slots[n]={fish:null,refill:this.t+.67};}
 rivalReset(wait){const r=this.rival;r.state='idle';r.slot=-1;r.time=0;r.next=this.t+wait;}
 swat(){const r=this.rival;if(this.mode!=='run'||this.block>0)return false;
 // A press that starts the contest is never a hit. Only fresh presses after entry count.
 if(this.beginTug())return true;
 const n=r.slot;
 if(r.state==='tug'){
  this.swing=.13;this.swingSlot=n;
  if(this.stage===2)this.noise=clamp(this.noise+5,0,100);
  this.tugHits++;
  if(this.tugHits<TUG_HITS){this.emit('tugHit',{n,hit:this.tugHits});return true;}
  this.tugs++;this.swats++;this.score+=25;this.rivalReset(1.25);this.emit('tugWin',n);return true;
 }
 if(this.swing>0)return false;
 this.swing=.16;this.swingSlot=null;this.jolt=.45;
 if(r.state!=='paw'){this.emit('whiff');return true;}
 if(this.stage===2)this.noise=clamp(this.noise+21,0,100);
 this.swingSlot=n;this.swats++;this.score+=25;this.rivalReset(1.25);this.emit('swat',n);return true;
 }
 toss(){if(this.mode!=='run'||!this.baits||this.decoy>.25||this.block>0)return false;this.baits--;this.decoy=2.9;this.noise=Math.max(0,this.noise-27);if(this.rival.state!=='idle')this.rivalReset(2.4);else this.rival.next=Math.max(this.rival.next,this.t+2.4);this.emit('bait');return true;}
 caughtBy(by){if(this.held<0)return;const n=this.held,contest=this.rival.slot===n&&this.rival.state==='tug';this.release(true);this.strikes++;this.combo=0;this.score=Math.max(0,this.score-45);this.block=1.03;this.alert=1;this.noise=35;this.emit('caught',{n,by,contest});if(this.strikes>=3)this.finish(false);}
 finish(clear){if(this.mode!=='run')return;this.release(true);this.mode='end';this.clear=clear;this.emit('end');}
 step(dt){if(this.mode!=='run')return;this.t+=dt;if(!this.free&&this.t>=60){this.t=60;this.finish(true);return;}const stage=this.t>=40?2:this.t>=20?1:0;if(stage!==this.stage){this.stage=stage;this.emit('stage',stage);}
 if(this.free&&this.orderDone&&this.orderWait!=null){this.orderWait-=dt;if(this.orderWait<=0){this.orderWait=null;this.order=this.makeOrder();this.orderDone=false;this.emit('orderNew');}}
 if(this.free&&this.goldenSpawned&&!this.slots.some(x=>x.fish&&x.fish.golden)){this.goldenSpawned=false;this.goldenAt=this.t+24+this.rng()*28;}
 this.block=Math.max(0,this.block-dt);this.alert=Math.max(0,this.alert-dt);this.decoy=Math.max(0,this.decoy-dt);this.swing=Math.max(0,this.swing-dt);this.jolt=Math.max(0,this.jolt-dt);
 const gaze=GAZE[stage];this.gazePhase+=dt*gaze.speed;
 this.gaze=this.decoy>0?-1.92:Math.sin(this.gazePhase)*1.05;
 for(let i=0;i<spots.length;i++)this.watched[i]=this.decoy<=0&&Math.abs(angleTo(i)-this.gaze)<gaze.half;
 if(!this.goldenSpawned&&this.t>=this.goldenAt){const n=this.slots.findIndex(s=>!s.fish);if(n>=0){this.goldenSpawned=true;this.slots[n]={fish:GOLDEN,refill:0};this.emit('golden',n);}}
 this.slots.forEach((s,n)=>{if(!s.fish&&this.t>=s.refill){
  const want=this.order.filter(i=>i.have<i.need).map(i=>i.id);
  let sample=null;
  if(!this.orderDone&&want.length&&!this.slots.some(x=>x.fish&&want.includes(x.fish.id))&&this.rng()<.45){
   const op=FISH.filter(f=>want.includes(f.id)&&(this.stage>0||FISH.indexOf(f)<6));if(op.length)sample=op[Math.floor(this.rng()*op.length)];
  }
  if(!sample){const pool=this.stage===0?FISH.slice(0,6):FISH.filter(f=>!f.golden);sample=pool[Math.floor(this.rng()*pool.length)];}
  this.slots[n]={fish:sample,refill:0};}});
 const r=this.rival;
 if(r.state==='idle'&&this.t>=r.next&&this.decoy<=0){const picks=this.slots.map((s,i)=>({i,w:s.fish?(s.fish.rank+1)*(this.held===i?4:1)*(.6+this.rng()):0})).sort((a,b)=>b.w-a.w);if(picks[0].w){r.slot=picks[0].i;r.state='warn';r.time=.46;this.emit('rival',r.slot);}}
 else if(r.state!=='idle'){
  r.time-=dt;
  if(!this.target(r.slot)){this.rivalReset(.85);}
  else if(r.state==='warn'&&r.time<=0){r.state='paw';r.time=[1.20,.95,.87][stage];this.beginTug();}
  else if(r.state==='paw'&&this.held===r.slot){this.beginTug();}
  else if((r.state==='paw'||r.state==='tug')&&r.time<=0){const n=r.slot,tug=r.state==='tug';if(this.held===n){this.release(true);this.combo=0;}this.take(n);this.rivalReset(stage===0?1.47:.97);this.emit('stolen',{n,tug});}
 }
 if(this.held>=0){const n=this.held,f=this.target(n);if(!f){this.release(true);return;}const tug=r.state==='tug'&&r.slot===n;if(!tug&&this.jolt<=0)this.progress+=dt;
  if(stage===2){this.noise=clamp(this.noise+dt*(tug?9:(f.noise??26+f.rank*13))*(this.decoy>0?.3:1),0,100);if(this.noise>=100){this.caughtBy('dog');return;}}
  this.exposure=this.watched[n]?this.exposure+dt:0;if(this.exposure>gaze.grace)this.caughtBy('eye');
 } else this.noise=clamp(this.noise-dt*39,0,100);
 }
}
