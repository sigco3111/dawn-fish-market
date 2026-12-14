import {Round,FISH,SIZE,spots,TUG_HITS,TUG_TIME,ORDER_BONUS} from './rules.mjs';
import {MarketView} from './view.mjs';
const $=id=>document.getElementById(id);
const storage={get(k,f){try{return JSON.parse(localStorage.getItem('dawn-fish-market:'+k))??f;}catch{return f;}},set(k,v){try{localStorage.setItem('dawn-fish-market:'+k,JSON.stringify(v));}catch{}}};
const filterBook=obj=>Object.fromEntries(FISH.map(f=>[f.id,Math.max(0,Number(obj?.[f.id])||0)]));
let book=filterBook(storage.get('book',{})),stamps=storage.get('stamps',{})||{},record=Number(storage.get('record',0))||0,recordFree=Number(storage.get('recordFree',0))||0,sound=storage.get('sound',false),mutedByModal=false,view,round,toastAge=0,pause=false;
let playingPointer=null,keyIndex=null,spaceDown=false,stamp=0,anim=0,lastRender=0;
const stage=$('stage'), start=$('start'), paw=$('paw'), swat=$('swat'), bait=$('bait'), modal=$('modal');
const asset=f=>window.__FM_ASSETS__?.[f]||f;
const sfx={meow:new Audio(asset('meow.ogg')),paw:new Audio(asset('paw.ogg'))};sfx.meow.volume=.55;sfx.paw.volume=.40;
let ac;
function audioUnlock(){if(!sound)return;try{ac??=new (window.AudioContext||window.webkitAudioContext)();if(ac.state==='suspended')ac.resume().catch(()=>{});}catch{}}
function audio(k){if(!sound||mutedByModal)return;const a=sfx[k];if(a){try{a.currentTime=0;a.play().catch(()=>{});}catch{}return;}if(!ac||ac.state!=='running')return;try{const now=ac.currentTime,q=ac.createOscillator(),g=ac.createGain();q.type=k==='hurt'?'triangle':'sine';const f={hurt:[230,88,.23],catch:[520,875,.14],swat:[570,220,.1],bait:[430,180,.2],end:[320,490,.3]}[k];if(!f)return;q.frequency.setValueAtTime(f[0],now);q.frequency.exponentialRampToValueAtTime(f[1],now+f[2]);g.gain.setValueAtTime(.065,now);g.gain.exponentialRampToValueAtTime(.0005,now+f[2]);q.connect(g).connect(ac.destination);q.start(now);q.stop(now+f[2]+.02);}catch{}}
function setSound(){const b=$('sound');b.textContent=sound?'소리 켬':'소리 끔';b.setAttribute('aria-pressed',String(sound));}
$('sound').addEventListener('click',()=>{sound=!sound;storage.set('sound',sound);setSound();audioUnlock();if(!sound)Object.values(sfx).forEach(a=>a.pause());});setSound();
function updateBook(){ $('bookcount').textContent=`${FISH.filter(f=>book[f.id]).length}/${FISH.length}`; }
updateBook();
function toast(text,bad=false){const f=$('feedback');if(f.textContent!==text)f.textContent=text;f.className=bad?'show danger':'show';toastAge=1.75;}
const effects=$('effects'), impactTag=$('impact-label'), tugMeter=$('tug-meter');
const motion=matchMedia('(prefers-reduced-motion: reduce)');
let markUntil=0,tugUntil=0,tugLinger=0,resultAt=0,edgeFlash;
function label(n,text,kind){
 const [x,y,z]=spots[n],[px,py]=view.project([x,y+.28,z]);
 impactTag.style.setProperty('--x',`${Math.min(stage.clientWidth-66,Math.max(66,px))}px`);
 impactTag.style.setProperty('--y',`${py-58}px`);
 impactTag.dataset.kind=kind;impactTag.textContent=text;impactTag.hidden=false;markUntil=anim+.85;
}
function feel(n,kind){
 const reduce=motion.matches;
 const [x,y,z]=spots[n],[px,py]=view.project([x,y+.30,z]);
 const ring=document.createElement('div');ring.className=`impact-ring ${kind}`;ring.style.left=`${px}px`;ring.style.top=`${py}px`;
 ring.addEventListener('animationend',()=>ring.remove(),{once:true});effects.append(ring);
 if(!reduce){for(let i=0;i<9;i++){
  const a=(i*2.39996)+(kind==='tugHit'?.48:0),d=27+(i*13)%39;
  const spark=document.createElement('i');spark.className=`impact-spark ${kind}`;
  spark.style.cssText=`left:${px}px;top:${py}px;--sx:${Math.cos(a)*d}px;--sy:${Math.sin(a)*d*.75}px;--r:${a}rad`;
  spark.addEventListener('animationend',()=>spark.remove(),{once:true});effects.append(spark);
 }}
}
function setTug(hit,kind=''){
 tugMeter.dataset.kind=kind;tugMeter.hidden=false;
 $('tug-title').textContent=kind==='win'?'쟁탈 승리':kind==='lost'?'쟁탈 실패':'앞발 쟁탈';
 $('tug-count').textContent=`${hit} / ${TUG_HITS}`;
 for(let i=0;i<TUG_HITS;i++)tugMeter.querySelectorAll('.tug-pips i')[i].classList.toggle('lit',i<hit);
 if(kind)tugUntil=anim+.8;
}
const tagNodes=[];
spots.forEach((p,i)=>{const b=document.createElement('button');b.type='button';b.className='target';b.dataset.slot=i;b.innerHTML=`<div class="meter"><i></i></div><span class="tag"><i>${i+1}</i><b></b><small></small></span>`;$('targets').append(b);tagNodes.push({button:b,meter:b.querySelector('.meter i'),name:b.querySelector('b'),size:b.querySelector('small'),f:null});
 b.addEventListener('contextmenu',e=>e.preventDefault());b.addEventListener('pointerdown',e=>{if(e.button!==0||playingPointer!==null||pause)return;e.preventDefault();if(round.grab(i)){update();playingPointer=e.pointerId;try{b.setPointerCapture(e.pointerId);}catch{}audioUnlock();}});
 b.addEventListener('pointerup',e=>{if(playingPointer!==e.pointerId)return;e.preventDefault();playingPointer=null;round.release();update();});
 b.addEventListener('pointercancel',e=>{if(playingPointer!==e.pointerId)return;playingPointer=null;round.release(true);});
 b.addEventListener('lostpointercapture',e=>{if(playingPointer===e.pointerId){playingPointer=null;round.release(true);}});
 b.addEventListener('keydown',e=>{if(e.key==='Enter'&&round.mode==='run'&&!e.repeat){e.preventDefault();e.stopPropagation();if(round.grab(i))keyIndex=e.code;}});b.addEventListener('keyup',e=>{if(e.code===keyIndex){e.preventDefault();e.stopPropagation();keyIndex=null;round.release();}});
});
function bindAction(el,act){el.addEventListener('pointerdown',e=>{if(e.button!==0||pause)return;e.preventDefault();audioUnlock();act();});el.addEventListener('click',e=>{if(e.detail===0&&!pause){audioUnlock();act();}});}
for(const b of [swat,paw])bindAction(b,()=>{round.swat();update();});bindAction(bait,()=>{round.toss();update();});
window.addEventListener('keydown',e=>{if(round.mode!=='run'||pause||e.defaultPrevented)return;const i=/^Digit[1-6]$/.test(e.code)?Number(e.code.slice(-1))-1:-1;if(i>=0){e.preventDefault();if(!e.repeat&&round.grab(i)){keyIndex=e.code;audioUnlock();}}else if(e.code==='Space'){e.preventDefault();if(e.repeat||spaceDown)return;spaceDown=true;audioUnlock();round.swat();update();}else if(e.code==='KeyE'){e.preventDefault();if(!e.repeat){audioUnlock();round.toss();update();}}});
window.addEventListener('keyup',e=>{if(e.code==='Space')spaceDown=false;if(keyIndex===e.code){e.preventDefault();keyIndex=null;round.release();}});
function retreat(){spaceDown=false;keyIndex=null;playingPointer=null;round.release(true);}
window.addEventListener('blur',retreat);document.addEventListener('visibilitychange',()=>{if(document.hidden)retreat();stamp=0;});
function evt(kind,value){switch(kind){
 case 'grab':audio('paw');break;
 case 'catch':{const f=value.fish,isNew=!book[f.id];book[f.id]=(book[f.id]||0)+1;storage.set('book',book);updateBook();toast(`${f.name} +${value.points}${isNew?' · 도감 등록':''}`);view?.pulse(value.n,0xa5ddc4);audio('catch');break;}
 case 'rival':audio('meow');break;
 case 'tug':tugUntil=0;tugLinger=0;setTug(0);toast('포획 일시 정지 · Space 또는 앞발 연타');break;
 case 'tugHit':tugLinger=value.hit;setTug(value.hit);feel(value.n,'tugHit');view?.pulse(value.n,0xdcc0ff);audio('swat');break;
 case 'tugWin':setTug(TUG_HITS,'win');feel(value,'tugWin');toast('쟁탈 승리! +25 · 포획 재개');view?.pulse(value,0xdcc0ff);view?.spark(value);audio('swat');break;
 case 'order':{for(const it of value.items)stamps[it.id]=true;storage.set('stamps',stamps);toast(`주문 완료! +${value.bonus} · 도감에 도장`);audio('catch');break;}
 case 'orderNew':toast('새 주문서가 들어왔어요');audio('bait');break;
 case 'golden':toast('금빛 대어 등장! 오래 눌러야 하고 소음도 커요');view?.pulse(value,0xffd571);audio('bait');break;
 case 'swat':toast('앞발 쳐내기 +25');view?.pulse(value,0xdcc0ff);audio('swat');break;
 case 'whiff':audio('paw');break;
 case 'bait':toast('미끼에 한눈파는 중');audio('bait');break;
 case 'stolen':if(value.tug){setTug(tugLinger,'lost');feel(value.n,'tugLost');}toast('라이벌이 먼저 가져갔어요',true);break;
 case 'caught':{const isDog=value.by==='dog';toast(isDog?'컹! 소리를 들켰어요 −45':'앗! 상인에게 들켰어요 −45',true);if(value.contest)tugMeter.hidden=true;view?.impact(value.n,value.by,anim);label(value.n,isDog?'소리 발각!':'시선 발각!',isDog?'dog':'eye');feel(value.n,isDog?'dog':'eye');audio('hurt');edgeFlash?.cancel();edgeFlash=effects.animate([{boxShadow:'inset 0 0 0 3px #ff956f,inset 0 0 85px #fc48276e'},{boxShadow:'inset 0 0 0 1px transparent,inset 0 0 20px transparent'}],{duration:motion.matches?180:620,easing:'ease-out'});break;}
 case 'stage':toast(value===1?'2막 · 상인이 더 빨리 둘러봐요':'3막 · 시선과 소음을 함께 주의!' );break;
 case 'end':if(round.clear){result();audio('end');}else resultAt=anim+(motion.matches?.40:.72);break;
 }}
const phases=[['01 · 새벽 좌판','제3부두 · 위판장'],['02 · 눈치 싸움','제3부두 · 경매 직전'],['03 · 경비견 순찰','제3부두 · 순찰 구역']];
function renderOrder(){const el=$('order');const run=round.mode==='run';el.hidden=!run;if(!run)return;el.classList.toggle('done',round.orderDone);$('orderlist').textContent=round.order.map(i=>{const f=FISH.find(x=>x.id===i.id);return `${i.have>=i.need?'✓ ':''}${f.name} ${Math.min(i.have,i.need)}/${i.need}`;}).join(' · ');}
function update(){renderOrder();const run=round.mode==='run';const stageN=round.stage;const seconds=Math.ceil(Math.max(0,60-round.t));$('score').textContent=String(round.score).padStart(4,'0');
 const clk=$('clock');
 if(round.free){const e=Math.floor(round.t);clk.firstChild.nodeValue=`${String(Math.floor(e/60)).padStart(2,'0')}:${String(e%60).padStart(2,'0')}`;clk.querySelector('span').textContent='';$('timefill').parentElement.hidden=true;clk.style.color='';}
 else{$('timefill').parentElement.hidden=false;clk.firstChild.nodeValue=String(seconds).padStart(2,'0');clk.querySelector('span').textContent='초';$('timefill').style.transform=`scaleX(${seconds/60})`;clk.style.color=seconds<=10&&run?'#ff9d7f':'';}
 $('combo').textContent=`연속 포획 ${round.combo}`;$('phase').textContent=(round.free?'자유 · ':'')+phases[stageN][0];$('location').textContent=phases[stageN][1];$('marketTime').textContent=['04:58','04:59','05:00'][stageN];[...$('strikes').children].forEach((e,i)=>e.classList.toggle('lost',i>=3-round.strikes));$('strikes').setAttribute('aria-label',`기회 ${3-round.strikes}번`);
 $('radar').textContent=round.decoy>0?'미끼로 시선 분산':stageN===2?'시선 · 소음 주의':'상인의 시선을 피하세요';$('hearing').hidden=stageN<2||!run;$('noise').style.transform=`scaleX(${round.noise/100})`;$('noise').style.background=round.noise>72?'#ff8e78':'';
 const r=round.rival,tug=run&&r.state==='tug';$('tug-time').style.transform=`scaleX(${tug?Math.max(0,r.time/TUG_TIME):0})`;swat.dataset.tug=String(tug);swat.querySelector('b').textContent=tug?'앞발 연타!':'앞발 쳐내기';swat.querySelector('small').textContent=tug?'SPACE / 빠르게 탭':'SPACE · 한 번씩 누르기';if(markUntil<=anim)impactTag.hidden=true;if(r.state!=='tug'&&tugUntil<=anim)tugMeter.hidden=true;const swatOn=run&&['paw','tug'].includes(r.state);swat.setAttribute('aria-disabled',String(!run||round.block>0));swat.dataset.opportunity=String(swatOn);bait.setAttribute('aria-disabled',String(!run||!round.baits||round.decoy>.25||round.block>0));$('baitcount').textContent=round.baits;
 for(let i=0;i<6;i++){
  const f=round.target(i),n=tagNodes[i],b=n.button;if(n.f!==f){n.f=f;b.dataset.empty=String(!f);n.name.textContent=f?.name||'';n.size.textContent=f?`${SIZE[f.rank]} · ${f.points}`:'';b.setAttribute('aria-label',f?`${i+1}번 ${f.name} ${f.points}점, 누르고 기다리기`:'빈 좌판');}
  const h=round.held===i;b.classList.toggle('golden',!!f?.golden);b.classList.toggle('hold',h);b.classList.toggle('meter-paused',h&&(round.jolt>0||(r.state==='tug'&&r.slot===i)));b.classList.toggle('ready',h&&f&&round.progress>=f.hold);b.classList.toggle('rival',run&&r.slot===i);const [x,,z]=spots[i];const watch=run&&round.watched[i];b.classList.toggle('threat',watch);if(h&&f)n.meter.style.transform=`scaleX(${Math.min(1,round.progress/f.hold)})`;
  if(view){const [l,t]=view.project([x,1.18,z]);b.style.left=`${l}px`;b.style.top=`${t+(stage.clientWidth<=690?(i<3?16:0):8)}px`;}
 }
 paw.hidden=!swatOn;if(swatOn&&view){const [x,y,z]=spots[r.slot];const width=stage.clientWidth;let [l,t]=view.project([x+.4,y+.33,z-.12]);paw.style.left=`${Math.max(53,Math.min(width-53,l))}px`;paw.style.top=`${t-25}px`;paw.dataset.tug=String(r.state==='tug');paw.textContent=tug?`앞발 연타 ${round.tugHits}/${TUG_HITS}`:'앞발 쳐내기';}
 let hint,sub;const f=round.target(round.held);
 if(!run){hint='생선을 꾹 누르고, 준비되면 떼세요.';sub='붉은 시선이 닿기 전에 손을 떼면 숨을 수 있어요.';}
 else if(round.block>0){hint='잠깐 몸을 숨기는 중';sub='큰 생선일수록 더 오래 걸려요. 작은 생선부터 노려보세요.';}
 else if(tug){hint='쟁탈전! Space 또는 앞발 연타';sub='생선은 누른 채로. 포획 게이지는 잠시 멈춰요.';}
 else if(swatOn){hint='라이벌 앞발 도착! 지금 쳐내세요.';sub='보라색 앞발 표시나 아래 버튼을 탭하세요.';}
 else if(round.jolt>0&&(!f||round.progress<f.hold)){hint='앞발 동작 · 포획 게이지 일시 정지';sub='채운 게이지는 유지되고 잠시 뒤 다시 차요.';}
 else if(f){const done=round.progress>=f.hold;hint=done?'지금 놓으면 획득!':`${f.name} 끌어오는 중`;sub=done?'손을 떼서 바구니에 담으세요.':stageN===2?'시선이 닿거나 소음이 차기 전에 놓으세요.':'위험하면 손을 떼고 다음 기회를 노리세요.';}
 else {hint=stageN===2?'상인의 시선과 경비견의 소음을 살피세요.':'생선을 꾹 누르고, 준비되면 떼세요.';sub=stageN===2?'큰 생선과 앞발 치기는 소음이 더 커요.':'앞발은 타이밍에 맞춰 한 번씩 누르세요.';}
 $('hint').textContent=hint;$('subhint').textContent=sub;
}
function launch(free=false){retreat();edgeFlash?.cancel();resultAt=0;view?.resetEffects();effects.querySelectorAll('.impact-ring,.impact-spark').forEach(e=>e.remove());impactTag.hidden=tugMeter.hidden=true;markUntil=tugUntil=tugLinger=0;round=new Round(Math.random,evt,free);$('result').hidden=true;$('splash').hidden=true;$('sharestatus').textContent='';$('feedback').className='';audioUnlock();try{document.activeElement?.blur();}catch{}round.start();toast(free?'자유 어시장 개장! 세 번 들키면 끝나요':'새벽 장사 시작!');update();}
start.addEventListener('click',()=>launch(false));$('startFree').addEventListener('click',()=>launch(true));$('again').addEventListener('click',()=>launch(round.free));$('menu').addEventListener('click',()=>{retreat();view.resetEffects();round=new Round(Math.random,evt);$('result').hidden=true;$('splash').hidden=false;$('feedback').className='';update();start.focus();});
function result(){const best=round.free?recordFree:record;const isRecord=round.score>best;if(isRecord){if(round.free){recordFree=round.score;storage.set('recordFree',recordFree);}else{record=round.score;storage.set('record',record);}}$('headline').textContent=round.clear?(isRecord?'신기록! 제3부두를 접수하다':'해 뜨기 전에 어시장 탈출'):(round.free&&isRecord?'신기록! 세 번째에 들키다':'들켰다! 골목으로 후퇴');$('resultscore').textContent=`${round.score.toLocaleString('ko-KR')}점`;
 const count=Object.values(round.caught).reduce((a,b)=>a+b,0);const el=Math.floor(round.t);const timeLine=round.free?`자유 어시장 · ${Math.floor(el/60)}분 ${String(el%60).padStart(2,'0')}초 버팀`:'';const orderLine=round.orderDone?`주문서 완료 +${ORDER_BONUS} · 도감 도장 획득`:`주문서 ${round.order.filter(i=>i.have>=i.need).length}/${round.order.length} 완료`;const goldenLine=round.caught.golden?`금빛 대어 ${round.caught.golden}마리 낚았다!`:'';$('resultdetails').textContent=`${timeLine?timeLine+'\n':''}생선 ${count}마리 · 앞발 ${round.swats}회 · 쟁탈 승리 ${round.tugs}회\n${orderLine}${goldenLine?'\n'+goldenLine:''}\n최고 연속 ${round.bestCombo} · 개인 최고 ${(round.free?recordFree:record).toLocaleString('ko-KR')}점${round.free?' (자유)':''}`; $('resultdetails').style.whiteSpace='pre-line';$('result').hidden=false;}
async function makeNews(){await document.fonts.ready;const c=document.createElement('canvas');c.width=870;const lines=$('resultdetails').textContent.split('\n');const extra=Math.max(0,lines.length-3)*38;c.height=650+extra;const x=c.getContext('2d');x.fillStyle='#efe5ca';x.fillRect(0,0,870,c.height);x.strokeStyle='#584b3f';x.lineWidth=2;x.strokeRect(24,24,822,602+extra);x.strokeRect(32,32,806,586+extra);x.fillStyle='#243a39';x.font='700 22px Market';x.fillText('제3부두 소식지  /  아침 호외',60,76);x.fillStyle='#593c34';x.font='700 64px Market';x.fillText('새벽시장 신문',57,163);x.fillRect(55,193,760,4);x.fillRect(55,202,760,2);x.font='700 28px Market';x.fillText($('headline').textContent,57,261);x.font='700 124px Market';x.fillText($('resultscore').textContent,57,400);x.fillStyle='#263e3c';x.font='700 24px Market';lines.forEach((s,i)=>x.fillText(s,58,470+i*38));x.fillStyle='#86705a';x.fillRect(55,572+extra,760,1);x.font='700 16px Market';x.fillText(`새벽 생선시장  /  ${round.last.length?'마지막 어획: '+round.last.join(', '):'다음 새벽에 다시 만나요'}`,58,599+extra);return new Promise(ok=>c.toBlob(ok,'image/png'));}
$('share').addEventListener('click',async()=>{if(round.mode!=='end')return;try{const blob=await makeNews();if(!blob)throw Error();const file=new File([blob],'dawn-fish-market.png',{type:blob.type});if(navigator.canShare?.({files:[file]})){try{await navigator.share({title:'새벽 생선시장 기록',files:[file]});$('sharestatus').textContent='신문을 공유했어요.';return;}catch(e){if(e.name==='AbortError')return;}}const a=document.createElement('a');const url=URL.createObjectURL(blob);a.href=url;a.download=file.name;a.click();setTimeout(()=>URL.revokeObjectURL(url),10000);$('sharestatus').textContent='신문 이미지를 저장했어요.';}catch{$('sharestatus').textContent='신문을 만들지 못했어요. 다시 시도해 주세요.';}});
function showModal(title,kind){retreat();pause=true;mutedByModal=true;$('modaltitle').textContent=title;const body=$('modalbody');body.replaceChildren();if(kind==='book'){
 const p=document.createElement('p');p.textContent='누적 획득 기록입니다. 한 번 잡으면 이름과 점수가 열리고, 오늘의 주문을 완료하면 도장이 찍힙니다.';body.append(p);for(const f of FISH){const l=document.createElement('div');l.className='entry'+(book[f.id]?'':' locked');const b=document.createElement('b'),d=document.createElement('small');b.textContent=book[f.id]?f.name:(f.golden?'미발견 대어':'미발견 어종');d.textContent=book[f.id]?`${SIZE[f.rank]} · ${f.points}점 · ${book[f.id]}마리`:`크기 ${SIZE[f.rank]}`;l.append(b,d);if(stamps[f.id]){const seal=document.createElement('span');seal.className='seal';seal.textContent='주문';l.append(seal);}body.append(l);}
 }else{
 const p=document.createElement('p');p.textContent='철판 위의 무법자: 셰프 몰래 한입의 시선 회피와 라이벌 견제를 모티브로, 어시장에서 두 고양이가 겨루는 새 게임을 만들었습니다.';body.append(p);
 const sources=[['원작: 철판 위의 무법자','https://grill-food-thief.vercel.app/'],['Quaternius · Animal Pack Vol.2 (CC0)','https://opengameart.org/content/animated-animales-low-poly'],['Kenney · Mini Market (CC0)','https://kenney.nl/assets/mini-market'],['なちゃっと · Fish Model Gallery (CC0)','https://cda-social.github.io/fish/gallery.html'],['IgnasD · Meow (CC0)','https://opengameart.org/content/meow'],['GboxMikeFozzy · Footsteps (CC0, 고양이 발소리용 편집)','https://opengameart.org/content/footsteps-0'],['Galmuri (OFL 1.1)','https://github.com/quiple/galmuri'],['three.js (MIT)','https://threejs.org/']];for(const [name,url] of sources){const a=document.createElement('a'),l=document.createElement('p');a.textContent=name;a.href=url;a.target='_blank';a.rel='noopener noreferrer';l.append(a);body.append(l);}
 }modal.showModal();}
$('book').addEventListener('click',()=>showModal('생선 도감','book'));$('credits').addEventListener('click',()=>showModal('제작 정보','credits'));$('modalclose').addEventListener('click',()=>modal.close());modal.addEventListener('close',()=>{pause=false;mutedByModal=false;stamp=0;});
round=new Round(Math.random,evt);
async function boot(){try{view=new MarketView($('world'));await view.load((a,b)=>{start.textContent=`시장을 여는 중… ${a}/${b}`;$('startFree').textContent=`시장을 여는 중… ${a}/${b}`;});start.textContent='60초 승부';start.disabled=false;const sf=$('startFree');sf.textContent='자유 어시장';sf.disabled=false;update();requestAnimationFrame(tick);}catch(e){console.error('Market load failed',e);start.textContent='시장을 열지 못했어요';$('startFree').hidden=true;stage.classList.add('error');}}
function tick(now){requestAnimationFrame(tick);if(document.hidden){stamp=0;return;}if(!stamp)stamp=now;const dt=Math.min(.35,(now-stamp)/1000);stamp=now;if(!pause){if(round.mode==='run'){let rest=dt;while(rest>0){const q=Math.min(rest,.025);round.step(q);rest-=q;}}anim+=dt;if(resultAt>0&&anim>=resultAt){resultAt=0;result();audio('end');}if(toastAge>0&&(toastAge-=dt)<=0)$('feedback').className='';}if(now-lastRender>=29){const renderDt=Math.min(.11,(now-lastRender)/1000);lastRender=now;update();view.render(round,anim,renderDt);}}
boot();
