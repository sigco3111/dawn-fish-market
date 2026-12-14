import assert from 'node:assert/strict';
import {Round} from './rules.mjs';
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
 r.rival={slot:2,state:'paw',time:1,next:0};step(r,.2);assert(r.grab(2));step(r,.01);assert.equal(r.rival.state,'tug');assert(r.swat());step(r,.18);assert(r.swat());step(r,.18);assert(r.swat());assert.equal(r.tugs,1);step(r,.4);assert(r.release());assert(e.some(x=>x[0]==='tug'));
}
{
 const [r]=newRound();r.rival={slot:4,state:'paw',time:1,next:0};assert(r.toss());assert.equal(r.baits,1);assert.equal(r.rival.state,'idle');assert(!r.toss());step(r,2.7);assert(r.toss());assert.equal(r.baits,0);
}
{
 const [r,e]=newRound();step(r,40.1);assert.equal(r.stage,2);r.rivalReset(80);assert(r.grab(r.slots.findIndex(s=>s.fish)));step(r,4.1);assert(e.some(x=>x[0]==='caught'&&x[1].by==='dog'));step(r,20);assert.equal(r.mode,'end');assert(r.clear);
}
{
 const [r]=newRound();for(let i=0;i<3;i++){r.held=0;r.caughtBy('eye');}assert.equal(r.mode,'end');assert(!r.clear);
}
console.log('PASS: early release, catch, gaze, swat, tug, bait, guard hearing, timer, 3 strikes');
