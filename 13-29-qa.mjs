import assert from 'node:assert/strict';
import {Round,TUG_HITS,FISH,GOLDEN,ORDER_BONUS} from './rules.mjs';
function newRound(){const events=[];const r=new Round(()=>.5,(e,v)=>events.push([e,v]));r.start();return [r,events];}
function step(r,n){while(n>1e-7){const d=Math.min(.02,n);r.step(d);n-=d;}}
{
 const [r,e]=newRound();assert(r.grab(2));step(r,.25);assert(!r.release());assert.equal(r.score,0);
 assert(r.grab(2));step(r,.62);assert(r.release());assert.equal(r.score,55);assert.equal(r.caught.aji,1);assert(e.some(x=>x[0]==='catch'));
}
{
 const [r,e]=newRound();r.grab(4);step(r,2);assert(r.strikes>=1);assert(e.some(x=>x[0]==='caught'&&x[1].by==='eye'));
}
{
 const [r,e]=newRound();r.rival={slot:2,state:'paw',time:1,next:0};assert(r.swat());assert.equal(r.score,25);assert.equal(r.swats,1);assert.equal(r.rival.state,'idle');assert(!r.swat());
}
{
 const [r,e]=newRound();r.rival={slot:2,state:'warn',time:.17,next:0};assert(r.grab(2));step(r,.14);const before=r.progress;assert(before>0);step(r,.04);
 assert.equal(r.rival.state,'tug');assert.equal(r.tugHits,0);assert.equal(r.score,0);const frozen=r.progress;assert(frozen>=before);assert(frozen<r.target(2).hold);
 for(let i=1;i<=TUG_HITS;i++){assert(r.swat());assert.equal(r.tugHits,i);assert.equal(r.progress,frozen);if(i<TUG_HITS){assert.equal(r.score,0);step(r,.08);assert.equal(r.progress,frozen);}}
 assert.equal(r.score,25);assert.equal(r.tugs,1);assert.equal(r.rival.state,'idle');step(r,.56);assert(r.progress>frozen);assert(r.release());assert.deepEqual(e.filter(x=>x[0]==='tugHit').map(x=>x[1].hit),[1,2,3,4]);assert(e.some(x=>x[0]==='tugWin'));
}
{
 const [r]=newRound();r.rival={slot:2,state:'paw',time:1,next:0};assert(r.grab(2));assert.equal(r.rival.state,'tug');assert.equal(r.tugHits,0);assert.equal(r.score,0);assert(r.swat());assert.equal(r.tugHits,1);assert.equal(r.score,0);
}
{
 const [r]=newRound();r.rival={slot:4,state:'paw',time:1,next:0};assert(r.toss());assert.equal(r.baits,1);assert.equal(r.rival.state,'idle');assert(!r.toss());step(r,2.7);assert(r.toss());assert.equal(r.baits,0);
}
{
 const [r,e]=newRound();step(r,39.96);const before=r.gaze;step(r,.08);assert.equal(r.stage,2);assert(Math.abs(r.gaze-before)<.12,'sweep does not jump at stage transition');r.rivalReset(80);
 while(!r.watched[1])r.step(.02);assert(r.grab(1));step(r,.4);assert(e.some(x=>x[0]==='caught'&&x[1].by==='eye'),'3막에도 시선이 판정됨');
 step(r,1.05);assert(r.toss());assert(r.grab(4));r.noise=99;step(r,.18);assert(e.some(x=>x[0]==='caught'&&x[1].by==='dog'),'미끼로 시선을 피해도 소음 100이면 발각');assert.equal(r.strikes,2);step(r,20);assert.equal(r.mode,'end');assert(r.clear);
}
{
 const [r]=newRound();for(let i=0;i<3;i++){r.held=0;r.caughtBy('eye');}assert.equal(r.mode,'end');assert(!r.clear);
}
{
 const [r,e]=newRound();r.rival={slot:2,state:'paw',time:1,next:0};assert(r.grab(2));step(r,.02);assert.equal(r.rival.state,'tug');assert(r.watched[2]===false);while(r.rival.state==='tug'&&r.t<3){r.gazePhase=-Math.PI/2;r.step(.02);}assert(e.some(x=>x[0]==='stolen'&&x[1].tug));assert.equal(r.held,-1);
}
{
 const [r,e]=newRound();r.rival={slot:4,state:'paw',time:1,next:0};assert(r.grab(4));step(r,.02);r.caughtBy('eye');assert.equal(r.rival.state,'paw');assert(e.some(x=>x[0]==='caught'&&x[1].contest));assert.equal(r.strikes,1);
}
{
 const [r,e]=newRound();r.rivalReset(80);assert(r.grab(2));step(r,.16);const before=r.progress;
 assert(r.swat());assert.equal(r.score,0);assert.equal(r.swats,0);assert(!r.swat());step(r,.30);assert.equal(r.progress,before);
 step(r,.17);assert(r.progress>before);assert(e.some(x=>x[0]==='whiff'));
}
{
 const [r]=newRound();r.rivalReset(80);assert(r.grab(2));
 for(let i=0;i<7;i++){r.gazePhase=-Math.PI/2;assert(r.swat());step(r,.18);}
 assert.equal(r.progress,0);assert.equal(r.score,0);assert.equal(r.held,2);
 step(r,.1);assert.equal(r.progress,0);
}

function stepPin(r,n){while(n>1e-7){r.gazePhase=-Math.PI/2;const d=Math.min(.02,n);r.step(d);n-=d;}} // pins the sweep at -1.05 rad: slots 0,1,2,4 stay outside the cone
{
 // 오늘의 주문서: complete both items, bonus + order event fire once.
 const [r,e]=newRound();r.order=[{id:'madai',need:2,have:0},{id:'saba',need:1,have:0}];
 r.slots[0]={fish:FISH.find(f=>f.id==='madai'),refill:0};r.slots[1]={fish:FISH.find(f=>f.id==='saba'),refill:0};r.slots[2]={fish:FISH.find(f=>f.id==='madai'),refill:0};
 r.rivalReset(80);
 assert(r.grab(0));stepPin(r,1.3);assert(r.release());
 assert(r.grab(1));stepPin(r,.95);assert(r.release());
 assert(!r.orderDone);assert.equal(r.order[1].have,1);
 assert(r.grab(2));stepPin(r,1.3);assert(r.release());
 assert(r.orderDone);assert.equal(r.order[0].have,2);
 const orders=e.filter(x=>x[0]==='order');assert.equal(orders.length,1);assert.equal(orders[0][1].bonus,ORDER_BONUS);
 assert(r.score>=180*2+110+ORDER_BONUS,'order bonus added');
}
{
 // 금빛 대어: scheduled spawn into an empty slot, long hold required.
 const [r,e]=newRound();r.goldenAt=.5;r.slots[4]={fish:null,refill:999};r.rivalReset(80);
 stepPin(r,.6);assert(r.goldenSpawned);assert.equal(r.target(4),GOLDEN);assert(e.some(x=>x[0]==='golden'&&x[1]===4));
 assert(r.grab(4));stepPin(r,1.2);assert(!r.release(),'short hold cannot land the big one');
 assert(r.grab(4));stepPin(r,2.3);assert(r.release());assert.equal(r.caught.golden,1);assert(r.score>=400);
}
{
 // golden makes more noise than a same-size catch in stage 3.
 const mk=()=>{const [r]=newRound();r.rivalReset(80);while(r.stage<2)r.step(.5);return r;};
 const a=mk();a.slots[0]={fish:GOLDEN,refill:0};a.grab(0);stepPin(a,.5);
 const b=mk();b.slots[0]={fish:FISH.find(f=>f.id==='madai'),refill:0};b.grab(0);stepPin(b,.5);
 assert(a.noise>b.noise+6,`golden noisier: ${a.noise} vs ${b.noise}`);
}
console.log('PASS: early release, catch, gaze, swat, whiff/freeze, spam, 5-hit tug, contest entry and held fill, bait, guard hearing, timer, 3 strikes');

// ---- 자유 어시장 (free mode) ----
function newFree(){const events=[];const r=new Round(()=>.5,(e,v)=>events.push([e,v]),true);r.start();return [r,events];}
{
 // free mode runs past 60s and only ends on the third detection
 const [r,e]=newFree();r.rivalReset(9999);stepPin(r,75);
 assert.equal(r.mode,'run','free mode keeps running past 60s');
 assert(r.t>74&&r.t<76);
 for(let i=0;i<2;i++){r.held=0;r.caughtBy('eye');}
 assert.equal(r.mode,'run','two detections do not end the free round');
 r.held=0;r.caughtBy('eye');
 assert.equal(r.mode,'end');assert(!r.clear,'third detection ends the free round');
}
{
 // free mode: completed order is replaced by a fresh one
 const [r,e]=newFree();r.order=[{id:'madai',need:1,have:0},{id:'saba',need:1,have:0}];
 r.slots[0]={fish:FISH.find(f=>f.id==='madai'),refill:0};r.slots[1]={fish:FISH.find(f=>f.id==='saba'),refill:0};
 r.rivalReset(9999);
 assert(r.grab(0));stepPin(r,1.3);assert(r.release());
 assert(r.grab(1));stepPin(r,.95);assert(r.release());
 assert(r.orderDone);
 stepPin(r,1.6);
 assert(!r.orderDone,'new order issued in free mode');
 assert(e.some(x=>x[0]==='orderNew'));
 assert(r.order.every(i=>i.have===0));
}
{
 // free mode: the golden fish returns after being taken
 const [r,e]=newFree();r.goldenAt=.3;r.slots[4]={fish:null,refill:999};r.rivalReset(9999);
 stepPin(r,.4);assert(r.goldenSpawned&&r.target(4)===GOLDEN);
 assert(r.grab(4));stepPin(r,2.3);assert(r.release());assert.equal(r.caught.golden,1);
 stepPin(r,.05);assert(!r.goldenSpawned,'golden rescheduled after catch');
 r.slots[3]={fish:null,refill:9999};stepPin(r,60);
 assert(e.filter(x=>x[0]==='golden').length>=2,'golden spawns again in free mode');
}
console.log('PASS: free mode');
