'use strict';
const $=id=>document.getElementById(id), cv=$('arena'), ctx=cv.getContext('2d',{alpha:false}), map=$('map'), mc=map.getContext('2d');
const TAU=Math.PI*2, STEP=6, START=32; let world=6500,center=world/2;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)), rand=(a,b)=>a+Math.random()*(b-a), dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y), angleDiff=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
let W=innerWidth,H=innerHeight,dpr=1, species=[], prey=[], selected=0, catalog=[], state='menu', player=null, bots=[], food=[], ashes=[], particles=[], camera={x:center,y:center,zoom:1}, keys={}, aim=0, boost=false, joystickId=null, mouseAim=false, startTime=0, last=performance.now(), lastHud=0, frame=0, sound=true, audioCtx=null, toastTimer=0, best=0, totalKills=0, terrain=null, terrainPattern=null;
try{best=Number(localStorage.getItem('kopra.best')||0);sound=localStorage.getItem('kopra.sound')!=='off'}catch(e){}
const nf=n=>Math.round(n).toLocaleString('tr-TR'), lengthText=s=>(s.length*STEP/100).toLocaleString('tr-TR',{minimumFractionDigits:1,maximumFractionDigits:1})+' m';
function saveBest(){if(player&&state!=='demo'&&player.score>best){best=player.score;try{localStorage.setItem('kopra.best',best)}catch(e){}} $('menuBest').textContent=nf(best)}
function resize(){W=innerWidth;H=innerHeight;dpr=Math.min(
 devicePixelRatio||1,1.5,
 Math.sqrt(1500000/Math.max(1,W*H))
);cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);terrainPattern=null}
addEventListener('resize',resize);resize();
function canvas(w,h){const a=document.createElement('canvas');a.width=w;a.height=h;return a}

function makeTerrain(){
 const size=1280;
 const a=canvas(size,size);
 const c=a.getContext('2d');

 c.fillStyle='#39462b';
 c.fillRect(0,0,size,size);

 // Toprak ve dogal renk gecisleri
 for(let i=0;i<1800;i++){
  const x=rand(0,size);
  const y=rand(0,size);
  const r=rand(8,45);

  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,i%2?'#79674470':'#182e1670');
  g.addColorStop(1,'#00000000');

  c.fillStyle=g;
  c.fillRect(x-r,y-r,r*2,r*2);
 }

 // Toprak tanecikleri
 for(let i=0;i<42000;i++){
  const x=rand(0,size),y=rand(0,size);
  c.fillStyle=[
   '#a48b5b','#584c32','#25371c',
   '#687c3d','#3c512a','#948057'
  ][i%6];

  c.globalAlpha=rand(.12,.55);
  c.fillRect(x,y,rand(.5,3),rand(.5,2));
 }

 c.globalAlpha=1;

 // Ince ve farkli boylarda cimenler
 for(let i=0;i<26000;i++){
  const x=rand(0,size),y=rand(0,size);
  const h=rand(2,11);
  const w=rand(.5,1.7);
  const bend=rand(-5,5);

  c.strokeStyle='#18270e66';
  c.lineWidth=w+1;
  c.beginPath();
  c.moveTo(x+1,y+2);
  c.quadraticCurveTo(x+bend,y-h*.5,x+bend+2,y-h+2);
  c.stroke();

  c.strokeStyle=[
   '#819b48','#526d30','#a0ae62',
   '#345224','#687f38','#45642b'
  ][i%6];

  c.lineWidth=w;
  c.beginPath();
  c.moveTo(x,y);
  c.quadraticCurveTo(x,y-h*.6,x+bend,y-h);
  c.stroke();
 }

 // Golgeli dogal taslar
 for(let i=0;i<140;i++){
  const x=rand(0,size),y=rand(0,size);
  const r=rand(2,11);

  c.fillStyle='#11180d80';
  c.beginPath();
  c.ellipse(x+3,y+4,r,r*.65,.4,0,TAU);
  c.fill();

  const g=c.createRadialGradient(
   x-r*.4,y-r*.4,0,x,y,r
  );

  g.addColorStop(0,'#b0a78b');
  g.addColorStop(.5,'#797b68');
  g.addColorStop(1,'#383d30');

  c.fillStyle=g;
  c.beginPath();
  c.ellipse(x,y,r,r*.65,.4,0,TAU);
  c.fill();
 }

 // Kuru yapraklar
 for(let i=0;i<160;i++){
  const x=rand(0,size),y=rand(0,size);
  const r=rand(3,10);

  c.save();
  c.translate(x,y);
  c.rotate(rand(0,TAU));
  c.fillStyle=i%2?'#92713b':'#6b5732';

  c.beginPath();
  c.moveTo(-r,0);
  c.quadraticCurveTo(0,-r*.65,r,0);
  c.quadraticCurveTo(0,r*.65,-r,0);
  c.fill();

  c.strokeStyle='#b09a6255';
  c.lineWidth=.7;
  c.beginPath();
  c.moveTo(-r,0);
  c.lineTo(r,0);
  c.stroke();
  c.restore();
 }


 // Dogal yosun ve bitki kumeleri
 for(let i=0;i<650;i++){
  const x=rand(0,size);
  const y=rand(0,size);
  const r=rand(5,25);

  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,'#78934c65');
  g.addColorStop(.5,'#536a3650');
  g.addColorStop(1,'#30452000');
  c.fillStyle=g;
  c.fillRect(x-r,y-r,r*2,r*2);

  for(let j=0;j<9;j++){
   const xx=x+rand(-r,r);
   const yy=y+rand(-r,r);
   const h=rand(4,15);

   c.strokeStyle=[
    '#334b24','#627b36','#8a9c52',
    '#a2ad68','#526a32'
   ][j%5];

   c.lineWidth=rand(.5,1.3);
   c.beginPath();
   c.moveTo(xx,yy);
   c.quadraticCurveTo(
    xx+rand(-4,4),yy-h*.6,
    xx+rand(-7,7),yy-h
   );
   c.stroke();
  }
 }

 // Kuru ince dallar
 for(let i=0;i<130;i++){
  const x=rand(0,size);
  const y=rand(0,size);
  const l=rand(5,24);

  c.save();
  c.translate(x,y);
  c.rotate(rand(0,TAU));
  c.lineCap='round';

  c.strokeStyle='#12190e88';
  c.lineWidth=2.8;
  c.beginPath();
  c.moveTo(1,2);
  c.lineTo(l+1,5);
  c.stroke();

  c.strokeStyle='#82704b';
  c.lineWidth=1.6;
  c.beginPath();
  c.moveTo(0,0);
  c.lineTo(l*.5,3);
  c.lineTo(l,2);
  c.stroke();

  c.strokeStyle='#b09a6b';
  c.lineWidth=.6;
  c.beginPath();
  c.moveTo(0,-.5);
  c.lineTo(l,1.5);
  c.stroke();
  c.restore();
 }


 // Dogal yosun ve bitki kumeleri
 for(let i=0;i<650;i++){
  const x=rand(0,size);
  const y=rand(0,size);
  const r=rand(5,25);

  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,'#78934c65');
  g.addColorStop(.5,'#536a3650');
  g.addColorStop(1,'#30452000');
  c.fillStyle=g;
  c.fillRect(x-r,y-r,r*2,r*2);

  for(let j=0;j<9;j++){
   const xx=x+rand(-r,r);
   const yy=y+rand(-r,r);
   const h=rand(4,15);

   c.strokeStyle=[
    '#334b24','#627b36','#8a9c52',
    '#a2ad68','#526a32'
   ][j%5];

   c.lineWidth=rand(.5,1.3);
   c.beginPath();
   c.moveTo(xx,yy);
   c.quadraticCurveTo(
    xx+rand(-4,4),yy-h*.6,
    xx+rand(-7,7),yy-h
   );
   c.stroke();
  }
 }

 // Kuru ince dallar
 for(let i=0;i<130;i++){
  const x=rand(0,size);
  const y=rand(0,size);
  const l=rand(5,24);

  c.save();
  c.translate(x,y);
  c.rotate(rand(0,TAU));
  c.lineCap='round';

  c.strokeStyle='#12190e88';
  c.lineWidth=2.8;
  c.beginPath();
  c.moveTo(1,2);
  c.lineTo(l+1,5);
  c.stroke();

  c.strokeStyle='#82704b';
  c.lineWidth=1.6;
  c.beginPath();
  c.moveTo(0,0);
  c.lineTo(l*.5,3);
  c.lineTo(l,2);
  c.stroke();

  c.strokeStyle='#b09a6b';
  c.lineWidth=.6;
  c.beginPath();
  c.moveTo(0,-.5);
  c.lineTo(l,1.5);
  c.stroke();
  c.restore();
 }


 for(let i=0;i<45;i++){
  const x=rand(0,size);
  const y=rand(0,size);
  const r=rand(22,70);

  const g=c.createRadialGradient(
   x-r*.22,y-r*.28,0,x,y,r
  );

  if(i%3===0){
   g.addColorStop(0,'#493722a8');
   g.addColorStop(.55,'#80634488');
  }else if(i%3===1){
   g.addColorStop(0,'#a0aa6455');
   g.addColorStop(.6,'#53683a55');
  }else{
   g.addColorStop(0,'#111b1277');
   g.addColorStop(.65,'#35452a55');
  }

  g.addColorStop(1,'#00000000');
  c.fillStyle=g;
  c.fillRect(x-r,y-r,r*2,r*2);
 }
 return a;
}
terrain=makeTerrain();
function image(src){return new Promise((resolve)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>resolve(null);im.src=src})}
const cover=(c,im,x,y,w,h,sx=0.5,sy=0.5,zoom=1)=>{if(!im)return;const scale=Math.max(w/im.width,h/im.height)*zoom,sw=w/scale,sh=h/scale;const xx=clamp(im.width*sx-sw/2,0,Math.max(0,im.width-sw)),yy=clamp(im.height*sy-sh/2,0,Math.max(0,im.height-sh));c.drawImage(im,xx,yy,sw,sh,x,y,w,h)};
function scalePattern(c,w,h,base){c.fillStyle=base;c.fillRect(0,0,w,h);for(let y=-7;y<h+10;y+=8){for(let x=-9;x<w+10;x+=11){let xx=x+((Math.floor(y/8)%2===0)?5:0);c.beginPath();c.moveTo(xx,y);c.quadraticCurveTo(xx+5,y-5,xx+11,y);c.quadraticCurveTo(xx+6,y+8,xx,y);c.fillStyle='rgba(0,0,0,'+rand(.06,.21)+')';c.fill();c.strokeStyle='rgba(236,224,168,.12)';c.lineWidth=.8;c.stroke()}}}
const CROP={
Indian_cobra:[.56,.35,2.4,.42,.77,2.8],King_cobra:[.53,.31,2.1,.40,.73,3],Egyptian_cobra:[.55,.27,2.9,.36,.70,3],'Black-necked_spitting_cobra':[.32,.35,2.4,.70,.61,2.4],Monocled_cobra:[.58,.27,2.3,.55,.84,2.8],Mozambique_spitting_cobra:[.51,.46,2.6,.51,.53,3],Cape_cobra:[.63,.31,2.2,.27,.60,2.8],Forest_cobra:[.53,.36,1.9,.47,.72,2.4],Chinese_cobra:[.51,.38,2.0,.24,.75,2.4],Philippine_cobra:[.50,.27,2.0,.57,.77,2.8],Red_spitting_cobra:[.35,.58,2.2,.65,.51,2.5],Snouted_cobra:[.52,.39,1.8,.42,.69,2.4],Central_Asian_cobra:[.29,.42,2.6,.48,.71,2.8],Equatorial_spitting_cobra:[.51,.4,1.9,.49,.69,2.4],Indochinese_spitting_cobra:[.49,.41,1.8,.44,.65,2.6]};
function makeSprites(s){
 const more={
Naja_annulata:[.54,.39,1.6,.49,.65,2.4],Naja_anchietae:[.45,.39,2.5,.39,.65,2.4],Naja_arabica:[.56,.51,2.5,.48,.5,2.8],Naja_ashei:[.36,.47,2.4,.72,.5,2.4],Naja_nigricincta:[.71,.30,2.4,.58,.73,2.7],Naja_guineensis:[.64,.45,2.4,.35,.53,2.6],Naja_savannula:[.47,.32,1.8,.47,.62,2.2],Naja_subfulva:[.3,.43,2.8,.6,.62,3],Naja_mandalayensis:[.52,.38,1.9,.32,.48,2.2],Naja_sputatrix:[.69,.31,2.1,.44,.65,2.3],Naja_katiensis:[.22,.32,1.8,.65,.6,2.5],Naja_samarensis:[.48,.3,1.8,.54,.6,2.5],Naja_nana:[.34,.36,2.2,.64,.66,2.2],Ophiophagus_kaalinga:[.50,.34,2.5,.48,.68,2.7],Ophiophagus_bungarus:[.33,.45,1.8,.64,.62,2.3],Ophiophagus_salvatana:[.65,.44,2,.5,.56,2.5]};
 const coords=CROP[s.id]||more[s.id]||[.5,.42,2,.5,.64,2.5];
 const b=canvas(256,208),bc=b.getContext('2d');
bc.scale(4,4);
bc.imageSmoothingEnabled=true;
bc.imageSmoothingQuality='high';
 bc.save();bc.beginPath();bc.ellipse(32,26,32,25,0,0,TAU);bc.clip();scalePattern(bc,64,52,s.color);
 if(s.im){bc.globalAlpha=.88;cover(bc,s.im,0,0,64,52,coords[3],coords[4],coords[5]);bc.globalAlpha=1;bc.globalCompositeOperation='multiply';bc.fillStyle=s.color+'28';bc.fillRect(0,0,64,52);bc.globalCompositeOperation='source-over'}
 
 const id=species.indexOf(s);
 const mode=id%6;

 bc.save();
 bc.globalAlpha=.34;

 const ink=[
 '#17190e','#d5bd83','#3a2115',
 '#ded5ad','#111b18','#9a5a32'
 ][mode];

 bc.fillStyle=ink;
 bc.strokeStyle=ink;

 if(mode===0){
  for(let x=3;x<64;x+=9+id%5){
   bc.fillRect(x,0,3+id%4,52);
  }
 }else if(mode===1){
  for(let x=4;x<64;x+=12){
   for(let y=5;y<52;y+=13){
    bc.beginPath();
    bc.ellipse(x,y,3+id%3,4,.5,0,TAU);
    bc.fill();
   }
  }
 }else if(mode===2){
  for(let x=0;x<64;x+=14){
   bc.beginPath();
   bc.moveTo(x,0);
   bc.lineTo(x+8,26);
   bc.lineTo(x,52);
   bc.lineWidth=3+id%3;
   bc.stroke();
  }
 }else if(mode===3){
  for(let y=5;y<52;y+=9){
   bc.fillRect(0,y,64,2+id%3);
  }
 }else if(mode===4){
  for(let x=4;x<64;x+=12){
   bc.beginPath();
   bc.moveTo(x,15);
   bc.lineTo(x+6,26);
   bc.lineTo(x,37);
   bc.lineTo(x-6,26);
   bc.closePath();
   bc.fill();
  }
 }else{
  for(let x=0;x<64;x+=8+id%4){
   bc.beginPath();
   bc.moveTo(x,0);
   bc.quadraticCurveTo(x+12,26,x,52);
   bc.lineWidth=2+id%3;
   bc.stroke();
  }
 }

 bc.restore();

 
const bg=bc.createLinearGradient

(0,0,0,52);bg.addColorStop(0,'#1a1a1170');bg.addColorStop(.22,'#fff4ce65');bg.addColorStop(.48,'#fff9c500');bg.addColorStop(.82,'#05080088');bg.addColorStop(1,'#030703dd');bc.fillStyle=bg;bc.fillRect(0,0,64,52);bc.restore();s.body=b;
 const h=canvas(456,416),hc=h.getContext('2d');
hc.scale(4,4);
hc.imageSmoothingEnabled=true;
hc.imageSmoothingQuality='high';hc.translate(57,52);
 // Hood is a continuous, steerable 2D silhouette. The actual image is mapped onto it.
 
 const shape=species.indexOf(s);
 const width=10+(shape%7)*1.25;
 const nose=28+(shape%5)*1.7;
 const neck=22+(shape%6)*1.4;
 const hood=width*.83;

 hc.save();
 hc.beginPath();
 hc.moveTo(-neck,-width*.65);
 hc.bezierCurveTo(
 -neck*.8,-hood,
 -5,-hood,
 8,-width
 );
 hc.bezierCurveTo(
 18,-width*1.05,
 nose,-width*.7,
 nose,0
 );
 hc.bezierCurveTo(
 nose,width*.7,
 18,width*1.05,
 8,width
 );
 hc.bezierCurveTo(
 -5,hood,
 -neck*.8,hood,
 -neck,width*.65
 );
hc.closePath();hc.clip();hc.translate(-57,-52);scalePattern(hc,114,104,s.color);if(s.im){hc.globalAlpha=.82;cover(hc,s.im,0,0,114,104,coords[0],coords[1],coords[2]);hc.globalAlpha=1}
 const g=hc.createLinearGradient(0,39,0,65);g.addColorStop(0,'#1a160f95');g.addColorStop(.45,'#fae9b338');g.addColorStop(1,'#19160da0');hc.fillStyle=g;hc.fillRect(0,0,114,104);hc.restore();
 for(const side of [-1,1]){hc.fillStyle='#1e1608';hc.beginPath();hc.ellipse(21,side*10,5,3.7,side*.25,0,TAU);hc.fill();hc.fillStyle='#d79e40';hc.beginPath();hc.ellipse(21.5,side*9.7,3.4,2.5,0,0,TAU);hc.fill();hc.fillStyle='#14120b';hc.beginPath();hc.ellipse(22,side*9.7,1.9,1.9,0,0,TAU);hc.fill();hc.fillStyle='#fff5d0';hc.beginPath();hc.arc(20.9,side*9.9,.8,0,TAU);hc.fill();hc.fillStyle='#221a10';hc.beginPath();hc.arc(32,side*3.1,1.15,0,TAU);hc.fill()}
 s.head=h;
}
function foodSprite(p){const a=canvas(64,64),c=a.getContext('2d');c.save();c.beginPath();c.ellipse(32,32,30,29,0,0,TAU);c.clip();c.fillStyle='#b7b28e';c.fillRect(0,0,64,64);cover(c,p.im,0,0,64,64);c.restore();c.strokeStyle='#f1f0ca65';c.lineWidth=1.2;c.beginPath();c.ellipse(32,32,30,29,0,0,TAU);c.stroke();return a}
function safeSpawn(){return {x:rand(230,world-230),y:rand(230,world-230)}}

function radius(s){
 return 11*Math.pow(
 Math.max(1,(s.visibleLength??s.length)/START),.40);
}
function newSnake(spec,x,y,p=false,l=START){const angle=rand(-Math.PI,Math.PI),points=[];for(let i=l-1;i>=0;i--)points.push({x:x-Math.cos(angle)*i*STEP,y:y-Math.sin(angle)*i*STEP});return {spec,x,y,angle,desired:angle,points,from:0,rest:0,score:0,length:l,player:p,alive:true,turnTimer:0,speed:p?138:rand(105,132),target:null,invincible:performance.now()+6000,kills:0,boostTime:0}}
function spawnFood(x,y,type=null,meat=false,sp=null,value=0){if(!meat){type=type===null?Math.floor(rand(0,prey.length)):type;if(!prey[type])return}food.push({x:clamp(x,28,world-28),y:clamp(y,28,world-28),type,meat,sp,value:value||(type===0?8:type===1?13:type===2?11:10),r:meat?rand(10,18):rand(13,18),rot:rand(-Math.PI,Math.PI),phase:rand(0,TAU),born:performance.now()})}
function resetArena(demo=false){food=[];bots=[];ashes=[];particles=[];totalKills=0;const spec=species[selected]||species[0];player=newSnake(spec,center,center,true);player.angle=aim=0;player.points=Array.from({length:START},(_,i)=>({x:center-(START-1-i)*STEP,y:center}));player.invincible=performance.now()+4500;for(let i=0;i<420;i++){const p=safeSpawn();spawnFood(p.x,p.y)}
 // Nearby food invites immediate exploration.
 for(let i=0;i<36;i++){const a=i*.77, r=rand(90,480);spawnFood(center+Math.cos(a)*r,center+Math.sin(a)*r)}
 for(let i=0;i<species.length-1;i++){const a=i*TAU/(species.length-1),r=rand(510,1850);let x=clamp(center+Math.cos(a)*r,260,world-260),y=clamp(center+Math.sin(a)*r,260,world-260);const s=newSnake(species[(i+selected+1)%species.length],x,y,false,Math.floor(rand(27,89)));s.score=Math.round((s.length-START)*2);bots.push(s)}
 camera.x=player.x;camera.y=player.y;camera.zoom=1;startTime=performance.now();boost=false;keys={};mouseAim=false;lastHud=0;saveBest();updateHud();
}
function soundEffect(type){if(!sound)return;try{audioCtx=audioCtx||new (window.AudioContext||window.webkitAudioContext)();if(audioCtx.state==='suspended')audioCtx.resume().catch(()=>{});const t=audioCtx.currentTime,o=audioCtx.createOscillator(),g=audioCtx.createGain();o.type=type==='eat'?'sine':'triangle';o.frequency.setValueAtTime(type==='eat'?300:type==='burn'?110:175,t);o.frequency.exponentialRampToValueAtTime(type==='eat'?500:48,t+.13);g.gain.setValueAtTime(.065,t);g.gain.exponentialRampToValueAtTime(.001,t+.17);o.connect(g);g.connect(audioCtx.destination);o.start(t);o.stop(t+.19)}catch(e){}}
function toast(msg){$('notice').textContent=msg;$('notice').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('notice').classList.remove('show'),1500)}
function eat(s,f){s.score+=f.value;s.length+=f.meat?Math.max(4,Math.round(f.value/2)):Math.max(2,Math.round(f.value/4));if(s.player&&state!=='demo'){soundEffect('eat',f);if(frame%15===0)saveBest();if(f.meat)toast('Rakip avı +'+f.value);for(let i=0;i<3;i++)particles.push({x:f.x,y:f.y,vx:rand(-55,55),vy:rand(-55,55),life:.45,max:.45,c:'#d9f898'});}}
function die(s,by){if(!s.alive)return;s.alive=false;const pts=s.points;let count=0;
 for(let i=s.from;i<pts.length;i+=4){const p=pts[i];spawnFood(p.x+rand(-4,4),p.y+rand(-4,4),null,true,s.spec,Math.max(12,Math.ceil(s.length/Math.max(1,(pts.length-s.from)/4)))*2);count++}
 spawnFood(s.x,s.y,null,true,s.spec,35);
 for(let i=0;i<Math.min(40,Math.max(16,count));i++){const p=pts[clamp(pts.length-1-i*2,s.from,pts.length-1)]||s;particles.push({x:p.x,y:p.y,vx:rand(-70,70),vy:rand(-70,70),life:rand(.4,1.25),max:1.25,c:i%2?'#ffc14e':'#f36b28'})}
 ashes.push({x:s.x,y:s.y,life:1.3});if(by&&by.player&&state!=='demo'){by.kills++;totalKills++;soundEffect('burn');toast('Rakip yandı! Avı topla.')}
 if(s.player){soundEffect('death');saveBest();state='dead';boost=false;$('boost').classList.remove('active');setTimeout(()=>{if(state==='dead')showEnd()},350)}else s.respawn=performance.now()+rand(2500,4600);
}

function ai(s,dt,all){
 const r=radius(s);
 let ax=0,ay=0,danger=false;
 s.hunting=false;

 const lookX=s.x+Math.cos(s.angle)*(180+r);
 const lookY=s.y+Math.sin(s.angle)*(180+r);

 for(const o of all){
  if(o===s||!o.alive)continue;

  const safe=r+radius(o)+210;

  for(let i=o.points.length-1;i>=0;i-=Math.max(6,Math.floor(o.points.length/100))){
   const p=o.points[i];
   const dx=lookX-p.x,dy=lookY-p.y;
   const d2=dx*dx+dy*dy;

   if(d2<safe*safe&&d2>1){
    const d=Math.sqrt(d2);
    const force=(safe-d)/safe;
    ax+=dx/d*force;
    ay+=dy/d*force;
    danger=true;
   }
  }
 }

 const margin=r+240;

 if(s.x<margin||s.y<margin||
    s.x>world-margin||s.y>world-margin){
  s.desired=Math.atan2(center-s.y,center-s.x);
  return;
 }

 if(danger&&Math.hypot(ax,ay)>.01){
  s.desired=Math.atan2(ay,ax);
  return;
 }

 let target=null,best=Infinity;

 for(const f of food){
  const dx=f.x-s.x,dy=f.y-s.y;
  const d2=(dx*dx+dy*dy)/(f.meat?2:1);
  if(d2<best){
   best=d2;
   target=f;
  }
 }

 if(target){
  s.desired=Math.atan2(target.y-s.y,target.x-s.x);
  s.hunting=true;
 }
}

function move(s,dt){
 const pts=s.points;

 if(!s.trail){
  s.trail=pts.map((p,i)=>({
   x:p.x,y:p.y,d:i*STEP
  }));
  s.travel=(pts.length-1)*STEP;
  s.trailStart=0;
  s.visibleLength=s.length;
 }

 const trail=s.trail;
 const turn=(s.player?3.6:3.0)/
Math.pow(Math.max(1,radius(s)/11),.85);

 s.angle+=clamp(
  angleDiff(s.desired,s.angle),
  -turn*dt,turn*dt
 );

 const speed=s.speed*
 (s.player?(boost?2.15:1):1);

 s.prevX=s.x;
 s.prevY=s.y;

 const advance=speed*dt;

 s.x+=Math.cos(s.angle)*advance;
 s.y+=Math.sin(s.angle)*advance;
 s.travel+=advance;

 const last=trail[trail.length-1];

 if(s.travel-last.d>=4){
  trail.push({
   x:s.x,y:s.y,d:s.travel
  });
 }

 s.visibleLength=Math.min(
  s.length,
  s.visibleLength+advance/STEP*.65
 );

 const bodyLength=STEP*
 Math.max(1,s.visibleLength-1);

 const count=Math.min(
  2200,
  Math.max(2,Math.ceil(bodyLength/STEP)+1)
 );

 const spacing=bodyLength/(count-1);

 while(pts.length<count)
  pts.unshift({x:pts[0].x,y:pts[0].y});

 while(pts.length>count)pts.shift();

 let j=trail.length-1;
 let newer={x:s.x,y:s.y,d:s.travel};

 for(let i=count-1;i>=0;i--){
  const target=s.travel-
   (count-1-i)*spacing;

  while(j>s.trailStart&&trail[j].d>target){
   newer=trail[j];
   j--;
  }

  const older=trail[j];
  const span=newer.d-older.d;

  const f=span>0?
   clamp((target-older.d)/span,0,1):0;

  pts[i].x=older.x+(newer.x-older.x)*f;
  pts[i].y=older.y+(newer.y-older.y)*f;
 }

 const keep=s.travel-bodyLength-120;

 while(s.trailStart<trail.length-2&&
 trail[s.trailStart+1].d<keep){
  s.trailStart++;
 }

 if(s.trailStart>1024){
  s.trail=trail.slice(s.trailStart);
  s.trailStart=0;
 }
}

function physics(dt){
 if(particles.length>100)
 particles.splice(0,particles.length-100);

 if(!player||state!=='play'&&state!=='demo'&&state!=='dead')return;
 if(player.alive){
 const size=Math.max(6500,radius(player)*35);
 if(size>world*1.15){
  world=size;
  center=world/2;
  for(let i=0;i<120;i++){
   const p=safeSpawn();
   spawnFood(p.x,p.y);
  }
 }
}
const now=performance.now(),demo=state==='demo';const all=[player,...bots];
 if(player.alive){if(demo)ai(player,dt,all);else{let vx=(keys.ArrowRight||keys.d?1:0)-(keys.ArrowLeft||keys.a?1:0),vy=(keys.ArrowDown||keys.s?1:0)-(keys.ArrowUp||keys.w?1:0);if(vx||vy)aim=Math.atan2(vy,vx);player.desired=aim;}move(player,dt)}
 for(let i=0;i<bots.length;i++){let s=bots[i];if(!s.alive){if(now>s.respawn){const p=safeSpawn();if(dist(p,player)<350)continue;bots[i]=newSnake(s.spec,p.x,p.y,false,Math.floor(rand(29,65)))}continue}if(frame%18===i%18)ai(s,dt*18,all);move(s,dt)}
 // Spatial index: collision checks query only nearby body points, irrespective of total length.
 
 const headHits=new Map();

 for(let i=0;i<all.length;i++){
  const a=all[i];
  if(!a.alive)continue;

  for(let j=i+1;j<all.length;j++){
   const b=all[j];
   if(!b.alive)continue;
   if(demo&&(a.player||b.player))continue;

   const ax=a.x+Math.cos(a.angle)*radius(a)*.65;
   const ay=a.y+Math.sin(a.angle)*radius(a)*.65;
   const bx=b.x+Math.cos(b.angle)*radius(b)*.65;
   const by=b.y+Math.sin(b.angle)*radius(b)*.65;

   const rr=(radius(a)+radius(b))*.85;

   if((ax-bx)**2+(ay-by)**2<rr*rr){
    headHits.set(a,b);
    headHits.set(b,a);
   }
  }
 }

 for(const [a,b] of headHits){
  die(a,b);
 }

 
 const foodCell=Math.max(128,Math.ceil(radius(player)*2));
 const foodGrid=new Map();
 const eaten=new Set();

 for(const f of food){
  const k=Math.floor(f.x/foodCell)+','+
          Math.floor(f.y/foodCell);

  if(!foodGrid.has(k))foodGrid.set(k,[]);
  foodGrid.get(k).push(f);
 }

 const cell=Math.max(62,

...all.map(s=>radius(s)*2+20)),grid=new Map();
 for(const s of all)if(s.alive){const r=radius(s);for(let i=s.points.length-1;i>=s.from;i-=3){const p=s.points[i];const key=Math.floor(p.x/cell)+','+Math.floor(p.y/cell);if(!grid.has(key))grid.set(key,[]);grid.get(key).push({
p,s,i,
r:r*clamp(i/Math.max(1,s.points.length-1)*7,.22,1)
})}}
 for(const s of all){if(!s.alive)continue;const r=radius(s);if(s.x<r||s.y<r||s.x>world-r||s.y>world-r){if(demo&&s.player){s.desired=Math.atan2(center-s.y,center-s.x);s.x=clamp(s.x,r,world-r);s.y=clamp(s.y,r,world-r)}else die(s,null);continue}
 if(now>s.invincible&&!(demo&&s.player)){const ix=Math.floor(s.x/cell),iy=Math.floor(s.y/cell);let hit=null;
  for(let dx=-1;dx<=1&&!hit;dx++)for(let dy=-1;dy<=1&&!hit;dy++){for(const b of grid.get((ix+dx)+','+(iy+dy))||[]){if(b.s===s||!b.s.alive||now<b.s.invincible)continue;const bx=b.p.x-s.x;
const by=b.p.y-s.y;
const forward=bx*Math.cos(s.angle)+by*Math.sin(s.angle);
if(forward<-r*.35)continue;

const previous={x:s.prevX??s.x,y:s.prevY??s.y};
const hitRadius=r*.62+b.r*.85;

if(dist(s,b.p)<hitRadius){
 hit=b;
 break;
}}}

 if(hit){
  die(s,hit.s);
  continue;
 }
 }

 
const growth=Math.max(1,s.length/START);
const magnet=s.player
 ? r*Math.log2(growth)*1.6
 : 0;
const reach=r+20+magnet;


 const minX=Math.floor((s.x-reach)/foodCell);
 const maxX=Math.floor((s.x+reach)/foodCell);
 const minY=Math.floor((s.y-reach)/foodCell);
 const maxY=Math.floor((s.y+reach)/foodCell);

 for(let x=minX;x<=maxX;x++){
  for(let y=minY;y<=maxY;y++){
   const nearby=foodGrid.get(x+','+y)||[];

   for(const f of nearby){
    if(eaten.has(f))continue;

    const rr=r+f.r*.75;
    let dx=s.x-f.x;
    let dy=s.y-f.y;
    if(s.player&&magnet>0){
     const distance=Math.hypot(dx,dy);
     if(distance<reach&&distance>rr){
      const force=Math.min(
       distance,
       (140+magnet*2.4)*dt
      );
      f.x+=dx/distance*force;
      f.y+=dy/distance*force;
      dx=s.x-f.x;
      dy=s.y-f.y;
     }
    }

    if(dx*dx+dy*dy<rr*rr){
     eat(s,f);
     eaten.add(f);

     if(!f.meat){
      const p=safeSpawn();
      spawnFood(p.x,p.y);
     }
    }
   }
  }
 }
 }

 if(eaten.size){
  food=food.filter(f=>!eaten.has(f));
 }

 // Remove abandoned prey from defeated opponents after two minutes, to maintain performance.
 
 for(let i=particles.length-1;i>=0;i--){let p=particles[i];p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt;if(p.life<=0)particles.splice(i,1)}
 for(let i=ashes.length-1;i>=0;i--){ashes[i].life-=dt;if(ashes[i].life<=0)ashes.splice(i,1)}
}
function onScreen(x,y,pad=80){return Math.abs(x-camera.x)<W/2/camera.zoom+pad&&Math.abs(y-camera.y)<H/2/camera.zoom+pad}


// All 216 head views share the same snout at (337,128) on a 384x256 image.
const mouthX=(337/384-.5)*4.8;
const litHead=document.createElement('canvas');
litHead.width=192;
litHead.height=128;
const hc=litHead.getContext('2d');
function paintHead(head,r,angle,t){
 const a=angle+2.18;
 const x=107+27*Math.cos(a)+4*Math.sin(t*.003);
 const y=64-32*Math.sin(a);
 hc.clearRect(0,0,192,128);
 hc.drawImage(head,0,0,192,128);
 hc.save();
 hc.globalCompositeOperation='source-atop';
 hc.translate(x,y);
 hc.rotate(-angle-.55);
 hc.scale(1,.38);
 const shine=hc.createRadialGradient(0,0,0,0,0,51);
 shine.addColorStop(0,'rgba(255,249,219,.31)');
 shine.addColorStop(.34,'rgba(235,246,255,.14)');
 shine.addColorStop(1,'rgba(198,223,255,0)');
 hc.fillStyle=shine;
 hc.fillRect(-51,-51,102,102);
 hc.restore();
 ctx.drawImage(litHead,-r*2.4,-r*1.6,r*4.8,r*3.2);
}

function drawSnake(s,t){
 if(!s.alive)return;

 const r=radius(s);
 const pts=s.points;
 const total=pts.length;
 const step=Math.max(3,r*.42);

 ctx.imageSmoothingEnabled=true;
 ctx.imageSmoothingQuality='medium';

 let budget=1800;

 function paint(x,y,angle,rr){
  if(budget<=0)return;
  if(!onScreen(x,y,rr*3))return;
  budget--;

  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(angle);

  ctx.drawImage(
   s.spec.body,
   -rr*.95,-rr,
   rr*1.9,rr*2
  );

  ctx.restore();
 }

 ctx.lineCap='round';
 ctx.lineJoin='round';

 for(let i=s.from;i<total-1;i++){
  const p=pts[i];
  const n=pts[i+1];

  const midX=(p.x+n.x)*.5;
  const midY=(p.y+n.y)*.5;
  const dx=n.x-p.x;
  const dy=n.y-p.y;
  const distance=Math.hypot(dx,dy);

  if(!onScreen(midX,midY,r*3+distance*.5))
   continue;

  const frac=(i-s.from)/Math.max(1,total-s.from-1);
  const rr=r*clamp(frac*7,.22,1);

  ctx.strokeStyle='#071108a0';
  ctx.lineWidth=rr*2+5;
  ctx.beginPath();
  ctx.moveTo(p.x+2,p.y+5);
  ctx.lineTo(n.x+2,n.y+5);
  ctx.stroke();

  if(drawBody3D && total-s.from<=4097)continue;
  ctx.strokeStyle=s.spec.color;
  ctx.lineWidth=rr*2;
  ctx.beginPath();
  ctx.moveTo(p.x,p.y);
  ctx.lineTo(n.x,n.y);
  ctx.stroke();
 }

 let rendered=false;
 try{if(drawBody3D)rendered=drawBody3D(s,r,t)}catch(error){console.warn(error);drawBody3D=null}
 if(!rendered){
 let carry=0;

 for(let i=s.from;i<total-1;i++){
  if(budget<=0)break;

  const p=pts[i];
  const n=pts[i+1];
  const dx=n.x-p.x;
  const dy=n.y-p.y;
  const distance=Math.hypot(dx,dy);

  if(distance<.001)continue;

  const frac=(i-s.from)/Math.max(1,total-s.from-1);
  const rr=r*clamp(frac*7,.22,1);
  const angle=Math.atan2(dy,dx);

  const spacing=Math.max(3,rr*.55);

  if(!onScreen(
   (p.x+n.x)*.5,
   (p.y+n.y)*.5,
   r*3+distance*.5
  )){
   carry=0;
   continue;
  }

  for(let d=carry;d<distance;d+=spacing){
   if(budget<=0)break;
   const f=d/distance;
   paint(
    p.x+dx*f,
    p.y+dy*f,
    angle,
    rr
   );
  }

  carry=(carry-distance)%spacing;
  if(carry<0)carry+=spacing;
 }
 }

 if(!onScreen(s.x,s.y,r*5))return;
 ctx.save();ctx.translate(s.x,s.y);ctx.rotate(s.angle);
 const view=clamp(Math.round(4+4*Math.sin(s.angle)),0,8);
 const head=s.spec.headViews?.[view]||s.spec.head;
 // Paint the root beneath the snout so it stays hidden while retracting.
 const phase=(t+s.x*.7)%2200;
 if(phase<520){
  const extension=Math.sin(phase/520*Math.PI);
  const base=r*(mouthX-.035);
  const length=r*1.45*extension;
  const fork=length*.28;
  const wave=Math.sin(t/42)*r*.07*extension;

  ctx.lineCap='round';
  ctx.strokeStyle='#39121e';
  ctx.lineWidth=Math.max(.8,r*.085);

  ctx.beginPath();
  ctx.moveTo(base,0);
  ctx.quadraticCurveTo(
   base+length*.4,wave,
   base+length,0
  );
  ctx.lineTo(base+length+fork,-fork*.55);
  ctx.moveTo(base+length,0);
  ctx.lineTo(base+length+fork,fork*.55);
  ctx.stroke();

  ctx.strokeStyle='#a94b63';
  ctx.lineWidth=Math.max(.4,r*.035);
  ctx.beginPath();
  ctx.moveTo(base,0);
  ctx.quadraticCurveTo(
   base+length*.4,wave,
   base+length,0
  );
  ctx.stroke();
 }
 ctx.shadowColor='#081108';
 ctx.shadowOffsetY=4;
 paintHead(head,r,s.angle,t);
 ctx.restore();
 ctx.font=(s.player?'800 ':'600 ')+Math.max(11,12/camera.zoom)+'px system-ui';ctx.textAlign='center';ctx.fillStyle=s.player?'#dbff9d':'#eef1d5';ctx.strokeStyle='#122010';ctx.lineWidth=3;const name=s.player?'SEN':s.spec.name;ctx.strokeText(name,s.x,s.y-r*2.8);ctx.fillText(name,s.x,s.y-r*2.8);
}

function grassHash(x,y){
 const n=Math.sin(x*127.1+y*311.7)*43758.5453;
 return n-Math.floor(n);
}

function livingGrass(t,front){
 const cell=65;
 const left=Math.max(0,Math.floor(
 (camera.x-W/2/camera.zoom)/cell
 ));
 const right=Math.min(Math.ceil(world/cell),
 Math.ceil((camera.x+W/2/camera.zoom)/cell));

 const top=Math.max(0,Math.floor(
 (camera.y-H/2/camera.zoom)/cell
 ));
 const bottom=Math.min(Math.ceil(world/cell),
 Math.ceil((camera.y+H/2/camera.zoom)/cell));

 const nearby=[];
 for(const snake of [player,...bots]){
  if(!snake||!snake.alive)continue;
  const r=radius(snake);
  const stride=Math.max(1,Math.floor(r/6));

  for(let i=snake.points.length-1;i>=0;i-=stride){
   const p=snake.points[i];
   if(onScreen(p.x,p.y,r+30)){
    nearby.push({x:p.x,y:p.y,r});
   }
   if(nearby.length>=240)break;
  }
  if(nearby.length>=240)break;
 }

 let budget=220;

 for(let gx=left;gx<=right;gx++){
  for(let gy=top;gy<=bottom;gy++){
   if(budget<=0)return;

   const seed=grassHash(gx,gy);
   if(seed<.40)continue;
   if((seed>.72)!==front)continue;

   const x=gx*cell+seed*35;
   const y=gy*cell+grassHash(gy,gx)*35;
   const h=12+seed*27;

   let bend=Math.sin(t*.002+gx*.7+gy)*4;

   for(const p of nearby){
    const dx=x-p.x;
    const dy=y-p.y;
    const range=p.r+22;
    if(dx*dx+dy*dy<range*range){
     bend+=(dx>=0?1:-1)*h*.85;
     break;
    }
   }

   ctx.fillStyle='#111a0d38';
   ctx.beginPath();
   ctx.ellipse(x+4,y+3,h*.55,4,.2,0,TAU);
   ctx.fill();

   for(let j=0;j<5;j++){
    const angle=(j-2)*4;
    const height=h*(.65+j*.07);

    ctx.strokeStyle=[
     '#344b21','#526e30','#789449',
     '#94a85b','#607a39'
    ][j];

    ctx.lineWidth=1.6;
    ctx.lineCap='round';
    ctx.beginPath();
    ctx.moveTo(x+j-2,y);
    ctx.quadraticCurveTo(
     x+bend*.3,y-height*.6,
     x+angle+bend,y-height
    );
    ctx.stroke();
   }

   budget--;
  }
 }
}

function render(t,dt){
 if(!player||!terrain){ctx.fillStyle='#263b24';ctx.fillRect(0,0,W,H);return}
 const targetZoom=Math.max(.62,
0.96/Math.pow(Math.max(1,player.length/START),.38));camera.zoom+=(targetZoom-camera.zoom)*Math.min(1,dt*3);camera.x+=(player.x-camera.x)*Math.min(1,dt*12);camera.y+=(player.y-camera.y)*Math.min(1,dt*12);
 ctx.setTransform(dpr,0,0,dpr,0,0);ctx.fillStyle='#132319';ctx.fillRect(0,0,W,H);ctx.save();ctx.translate(W/2,H/2);ctx.scale(camera.zoom,camera.zoom);ctx.translate(-camera.x,-camera.y);
 if(!terrainPattern)terrainPattern=ctx.createPattern(terrain,'repeat');ctx.fillStyle=terrainPattern;ctx.fillRect(
Math.max(0,camera.x-W/2/camera.zoom),
Math.max(0,camera.y-H/2/camera.zoom),
Math.min(world,W/camera.zoom),
Math.min(world,H/camera.zoom)
);
 ctx.strokeStyle='#f28132';ctx.lineWidth=9;ctx.shadowColor='#f57524';ctx.shadowBlur=0;ctx.strokeRect(0,0,world,world);ctx.shadowBlur=0;
 for(const f of food){if(!onScreen(f.x,f.y,30))continue;const r=f.r;ctx.save();ctx.translate(f.x,f.y);ctx.rotate(f.rot);ctx.fillStyle=f.meat?'#10140d90':'#10170c90';ctx.beginPath();ctx.ellipse(1,3,r*1.1,r*.83,0,0,TAU);ctx.fill();if(f.meat){ctx.shadowBlur=0;ctx.shadowColor='#ffb13f';ctx.strokeStyle='#a3956935';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,r+2+Math.sin(t/200+f.phase),0,TAU);ctx.stroke();ctx.shadowBlur=0;ctx.drawImage(f.sp.body,-r*1.4,-r*.7,r*2.8,r*1.4)}else{ctx.drawImage(prey[f.type].sprite,-r,-r,r*2,r*2)}ctx.restore();}
 
 livingGrass(t,false);
 livingGrass(t,true);
 for(const b of bots)drawSnake(b,t);
 drawSnake(player,t);


 for(const p of particles){if(!onScreen(p.x,p.y))continue;ctx.globalAlpha=clamp(p.life/p.max,0,1);ctx.fillStyle=p.c;ctx.beginPath();ctx.arc(p.x,p.y,2.4+p.life,0,TAU);ctx.fill()}ctx.globalAlpha=1;
 for(const a of ashes){ctx.globalAlpha=clamp(a.life,0,1);ctx.strokeStyle='#ffad47';ctx.lineWidth=3;ctx.beginPath();ctx.arc(a.x,a.y,(1.3-a.life)*45+8,0,TAU);ctx.stroke()}ctx.globalAlpha=1;
 ctx.restore();
}
function updateHud(){if(!player)return;
 let growth=document.getElementById('growthMeter');

 if(!growth){
  growth=document.createElement('div');
  growth.id='growthMeter';
  document.body.appendChild(growth);
 }

 growth.style.display=
 state==='play'?'block':'none';

 const percent=Math.round(
  (player.visibleLength??player.length)
  /START*100
 );

 growth.innerHTML=
 '<small>BUYUME</small><strong>'+
 percent.toLocaleString('tr-TR')+
 '%</strong>';
$('score').textContent=nf(player.score);$('length').textContent=lengthText(player);$('best').textContent=nf(best);$('menuBest').textContent=nf(best);$('hudPhoto').src=player.spec.photo;$('hudSpecies').textContent=player.spec.name;$('mute').textContent=sound?'♫':'♪̸';let entries=[player,...bots].filter(s=>s.alive).sort((a,b)=>(b.visibleLength??b.length)-(a.visibleLength??a.length));$('alive').textContent=entries.length;$('ranks').replaceChildren();for(const s of entries.slice(0,5)){const li=document.createElement('li');if(s.player)li.className='me';li.textContent=
 (s===entries[0]?'👑 ':'')+
 (s.player?'Sen':s.spec.name);const sp=document.createElement('span');sp.textContent=
 Math.round((s.visibleLength??s.length)/START*100)
 .toLocaleString('tr-TR')+'%';li.append(sp);$('ranks').append(li)}
 return;
mc.clearRect(0,0,124,124);mc.fillStyle='#1a2d20';mc.beginPath();mc.arc(62,62,61,0,TAU);mc.fill();mc.strokeStyle='#a9ce8d44';mc.lineWidth=1;mc.stroke();mc.save();mc.beginPath();mc.arc(62,62,60,0,TAU);mc.clip();for(const s of entries){mc.fillStyle=s.player?'#d5ff81':'#d1b984';mc.beginPath();mc.arc(s.x/world*115+4,s.y/world*115+4,s.player?4:2,0,TAU);mc.fill()}mc.restore();
}
function loop(t){const dt=Math.min(.05,Math.max(0,(t-last)/1000));last=t;frame++;
 if(state==='play'||state==='demo'||state==='dead')physics(dt);render(t,dt);if(t-lastHud>280){updateHud();lastHud=t}requestAnimationFrame(loop)}
function visiblePlay(v){['hud','controls','leader','mini'].forEach(id=>$(id).classList.toggle('hidden',!v));$('menu').classList.toggle('hidden',v)}
function start(){if(!species.length)return;resetArena();state='play';visiblePlay(true);$('dialog').classList.add('hidden');if(sound){try{audioCtx=audioCtx||new (window.AudioContext||window.webkitAudioContext)();audioCtx.resume().catch(()=>{})}catch(e){}}toast('Yiyecekleri topla ve büyü!')}
function showMenu(){state='demo';visiblePlay(false);$('dialog').classList.add('hidden');resetArena(true);saveBest()}
function dialog(tag,title,body,actions){$('dialogTag').textContent=tag;$('dialogTitle').textContent=title;$('dialogBody').replaceChildren();if(typeof body==='string'){const p=document.createElement('p');p.textContent=body;$('dialogBody').append(p)}else $('dialogBody').append(body);$('dialogActions').replaceChildren();for(const a of actions){const b=document.createElement('button');b.textContent=a[0];if(a[2])b.className='primary';b.onclick=a[1];$('dialogActions').append(b)}$('dialog').classList.remove('hidden')}
function pause(){if(state!=='play')return;state='paused';boost=false;$('boost').classList.remove('active');dialog('OYUN DURAKLATILDI','Biraz dinlen','Kobran hazır, istediğin zaman devam et.',[['Devam et',()=>{state='play';$('dialog').classList.add('hidden')},true],['Yeniden başla',start],['Ana menü',showMenu]])}
function showEnd(){const summary=document.createElement('div');summary.className='summary';for(const [label,value] of [['SKOR',nf(player.score)],['UZUNLUK',lengthText(player)],['RAKİP',nf(totalKills)],['REKOR',nf(best)]]){const p=document.createElement('div'),l=document.createElement('small'),v=document.createElement('strong');l.textContent=label;v.textContent=value;p.append(l,v);summary.append(p)}dialog('AV SONU','Kobran yandı!',summary,[['Tekrar oyna',start,true],['Kobra seç',showMenu]])}
function select(i){selected=i;const s=species[i];if(!s)return;document.querySelectorAll('.species-card').forEach((b,n)=>{b.classList.toggle('selected',n===i);b.setAttribute('aria-pressed',String(n===i))});$('heroBg').style.backgroundImage='linear-gradient(90deg,#07120deb 3%,#0a170eb5 41%,#121b0c13 100%),linear-gradient(0deg,#0a150be6,transparent 40%),url("'+s.photo+'")';$('heroSpecies').querySelector('span').textContent=s.name;$('heroSpecies').querySelector('i').textContent=s.scientific;if(state==='demo'&&player)player.spec=s;}
function showHelp(){const ul=document.createElement('ul');for(const text of ['Ekranda sürükleyerek veya sol joystick ile yönünü belirle. Bilgisayarda fare ya da ok tuşlarını kullan.','Yumurta, fare, kurbağa ve balık fotoğraflarına ulaşarak puan kazan ve uzamaya devam et.','Başka kobranın gövdesine çarparsan yanarsın. Rakipler yandığında ortaya çıkan av parçalarını topla.','Hızlan butonuna basılı tut ya da boşluk tuşunu kullan. Uzunluğun için sabit bir üst sınır yok.']){const li=document.createElement('li');li.textContent=text;ul.append(li)}dialog('KONTROLLER','Nasıl oynanır?',ul,[['Kapat',()=>$('dialog').classList.add('hidden'),true]])}
function showCredits(){const list=document.createElement('div');list.className='credits';for(const o of catalog){const row=document.createElement('div'),a=document.createElement('a');a.href=o.source;a.target='_blank';a.rel='noopener noreferrer';a.textContent=o.name+' — '+o.title.replaceAll('_',' ');row.append(a);const p=document.createElement('p');p.textContent=[o.author,o.license].filter(Boolean).join(' · ')||'Fotoğraf ve lisans: Wikimedia Commons';if(o.licenseUrl){const l=document.createElement('a');l.href=o.licenseUrl;l.target='_blank';l.rel='noopener noreferrer';l.textContent=' Lisans';p.append(l)}row.append(p);list.append(row)}const info=document.createElement('p');info.textContent='Oyun için fotoğraflar yeniden boyutlandırılmış, dokulara ve kobra silüetlerine kırpılmıştır. Türlerin hareketleri oyun amaçlı modellenmiştir. Düzenlenen görseller, kaynak sayfasındaki kendi lisans koşullarıyla kullanılabilir.';list.prepend(info);dialog('GÖRSEL LİSANSLARI','Fotoğraf kaynakları',list,[['Kapat',()=>$('dialog').classList.add('hidden'),true]])}
$('start').onclick=start;$('pause').onclick=pause;$('helpBtn').onclick=showHelp;$('creditsBtn').onclick=showCredits;$('mute').onclick=()=>{sound=!sound;try{localStorage.setItem('kopra.sound',sound?'on':'off')}catch(e){}updateHud()};
addEventListener('keydown',e=>{let k=e.key.length===1?e.key.toLowerCase():e.key;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' ','w','a','s','d'].includes(k)){e.preventDefault();keys[k]=true}if(k===' '&&state==='play'){boost=true;$('boost').classList.add('active')}if(k==='Escape'||k==='p'){if(state==='play')pause();else if(state==='paused'){state='play';$('dialog').classList.add('hidden')}}});addEventListener('keyup',e=>{let k=e.key.length===1?e.key.toLowerCase():e.key;keys[k]=false;if(k===' '){boost=false;$('boost').classList.remove('active')}});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&state==='play')pause()});


let swipeId=null,swipeX=0,swipeY=0;
let smoothDX=0,smoothDY=0;

cv.addEventListener('pointerdown',e=>{
 if(state!=='play'||swipeId!==null)return;
 swipeId=e.pointerId;
 swipeX=e.clientX;
 swipeY=e.clientY;
 smoothDX=0;
 smoothDY=0;
 cv.setPointerCapture(e.pointerId);
});

cv.addEventListener('pointermove',e=>{
 if(state!=='play'||e.pointerId!==swipeId)return;

 const dx=e.clientX-swipeX;
 const dy=e.clientY-swipeY;
 const distance=Math.hypot(dx,dy);

 if(distance<15)return;

 smoothDX=smoothDX*.40+dx*.60;
 smoothDY=smoothDY*.40+dy*.60;

 aim=Math.atan2(smoothDY,smoothDX);

 swipeX=e.clientX;
 swipeY=e.clientY;
});

for(const ev of ['pointerup','pointercancel','lostpointercapture']){
 cv.addEventListener(ev,e=>{
  if(e.pointerId===swipeId){
   swipeId=null;
   smoothDX=0;
   smoothDY=0;
  }
 });
}
function joyMove(e){if(e.pointerId!==joystickId)return;const b=$('joystick').getBoundingClientRect(),dx=e.clientX-b.left-b.width/2,dy=e.clientY-b.top-b.height/2,m=Math.hypot(dx,dy);if(m>5){aim=Math.atan2(dy,dx);const rr=Math.min(m,b.width*.32);$('knob').style.transform='translate(-50%,-50%) translate('+Math.cos(aim)*rr+'px,'+Math.sin(aim)*rr+'px)'}}
$('joystick').addEventListener('pointerdown',e=>{joystickId=e.pointerId;$('joystick').setPointerCapture(e.pointerId);joyMove(e)});$('joystick').addEventListener('pointermove',joyMove);for(const ev of ['pointerup','pointercancel','lostpointercapture'])$('joystick').addEventListener(ev,e=>{if(e.pointerId===joystickId){joystickId=null;$('knob').style.transform='translate(-50%,-50%)'}});
$('boost').addEventListener('pointerdown',e=>{e.preventDefault();$('boost').setPointerCapture(e.pointerId);boost=true;$('boost').classList.add('active')});for(const ev of ['pointerup','pointercancel','lostpointercapture'])$('boost').addEventListener(ev,()=>{boost=false;$('boost').classList.remove('active')});
async function initialize(){try{catalog=[{"id": "Indian_cobra", "name": "Hint Kobrası", "scientific": "Naja naja", "color": "#b79152", "title": "Indian_Cobra,_crop.jpg", "photo": "assets/indian_cobra.jpg", "author": "Pavan Kumar N", "license": "CC BY-SA 3.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0", "source": "https://commons.wikimedia.org/wiki/File:Indian_Cobra%2C_crop.jpg"}, {"id": "King_cobra", "name": "Kral Kobra", "scientific": "Ophiophagus hannah", "color": "#8f9464", "title": "12_-_The_Mystical_King_Cobra_and_Coffee_Forests.jpg", "photo": "assets/king_cobra.jpg", "author": "Michael Allen Smith from Seattle, USA", "license": "CC BY-SA 2.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/2.0", "source": "https://commons.wikimedia.org/wiki/File:12_-_The_Mystical_King_Cobra_and_Coffee_Forests.jpg"}, {"id": "Egyptian_cobra", "name": "Mısır Kobrası", "scientific": "Naja haje", "color": "#a87747", "title": "Egyptian_Cobra_Snake.jpg", "photo": "assets/egyptian_cobra.jpg", "author": "safaritravelplus", "license": "CC0", "licenseUrl": "http://creativecommons.org/publicdomain/zero/1.0/deed.en", "source": "https://commons.wikimedia.org/wiki/File:Egyptian_Cobra_Snake.jpg"}, {"id": "Black-necked_spitting_cobra", "name": "Kara Boyunlu Kobra", "scientific": "Naja nigricollis", "color": "#5a6362", "title": "Naja_nigricollis_in_Tanzania_608620294.jpg", "photo": "assets/black-necked_spitting_cobra.jpg", "author": "John Lyakurwa", "license": "CC BY 4.0", "licenseUrl": "https://creativecommons.org/licenses/by/4.0", "source": "https://commons.wikimedia.org/wiki/File:Naja_nigricollis_in_Tanzania_608620294.jpg"}, {"id": "Monocled_cobra", "name": "Tek Halkalı Kobra", "scientific": "Naja kaouthia", "color": "#c0a06b", "title": "Monocled_cobra_(cropped).jpg", "photo": "assets/monocled_cobra.jpg", "author": "Akash M. Deshmukh", "license": "CC BY-SA 4.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0", "source": "https://commons.wikimedia.org/wiki/File:Monocled_cobra_%28cropped%29.jpg"}, {"id": "Mozambique_spitting_cobra", "name": "Mozambik Kobrası", "scientific": "Naja mossambica", "color": "#ab8265", "title": "Mozambique_spitting_cobra_(Naja_mossambica).jpg", "photo": "assets/mozambique_spitting_cobra.jpg", "author": "Ryanvanhuyssteen", "license": "CC BY-SA 4.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0", "source": "https://commons.wikimedia.org/wiki/File:Mozambique_spitting_cobra_%28Naja_mossambica%29.jpg"}, {"id": "Cape_cobra", "name": "Kap Kobrası", "scientific": "Naja nivea", "color": "#d4ad54", "title": "Naja_nivea_325326142.jpg", "photo": "assets/cape_cobra.jpg", "author": "Ryan van Huyssteen", "license": "CC BY-SA 4.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0", "source": "https://commons.wikimedia.org/wiki/File:Naja_nivea_325326142.jpg"}, {"id": "Forest_cobra", "name": "Orman Kobrası", "scientific": "Naja melanoleuca", "color": "#66645c", "title": "Cobra_des_forêts.jpg", "photo": "assets/forest_cobra.jpg", "author": "Warren Klein", "license": "CC BY-SA 3.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0", "source": "https://commons.wikimedia.org/wiki/File:Cobra_des_for%C3%AAts.jpg"}, {"id": "Chinese_cobra", "name": "Çin Kobrası", "scientific": "Naja atra", "color": "#746a65", "title": "Naja_atra_(03).jpg", "photo": "assets/chinese_cobra.jpg", "author": "Thomas Brown", "license": "CC BY 2.0", "licenseUrl": "https://creativecommons.org/licenses/by/2.0", "source": "https://commons.wikimedia.org/wiki/File:Naja_atra_%2803%29.jpg"}, {"id": "Philippine_cobra", "name": "Filipin Kobrası", "scientific": "Naja philippinensis", "color": "#9e865e", "title": "Naja_philippinensis.png", "photo": "assets/philippine_cobra.jpg", "author": "Mario Lutz", "license": "CC BY-SA 3.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0", "source": "https://commons.wikimedia.org/wiki/File:Naja_philippinensis.png"}, {"id": "Red_spitting_cobra", "name": "Kızıl Tüküren Kobra", "scientific": "Naja pallida", "color": "#b6744c", "title": "Naja_pallida,_Boston.jpg", "photo": "assets/red_spitting_cobra.jpg", "author": "Steven G. Johnson", "license": "CC BY-SA 4.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0", "source": "https://commons.wikimedia.org/wiki/File:Naja_pallida%2C_Boston.jpg"}, {"id": "Snouted_cobra", "name": "Burunlu Kobra", "scientific": "Naja annulifera", "color": "#ac8869", "title": "Snouted_Cobra_-_in_Egypt.jpg", "photo": "assets/snouted_cobra.jpg", "author": "Sonnqor", "license": "CC BY-SA 4.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0", "source": "https://commons.wikimedia.org/wiki/File:Snouted_Cobra_-_in_Egypt.jpg"}, {"id": "Central_Asian_cobra", "name": "Orta Asya Kobrası", "scientific": "Naja oxiana", "color": "#96856c", "title": "Naja_oxiana_Caspian_cobra_in_a_defensive_posture.jpg", "photo": "assets/central_asian_cobra.jpg", "author": "Omid Mozaffari", "license": "CC BY-SA 3.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0", "source": "https://commons.wikimedia.org/wiki/File:Naja_oxiana_Caspian_cobra_in_a_defensive_posture.jpg"}, {"id": "Equatorial_spitting_cobra", "name": "Ekvator Kobrası", "scientific": "Naja sumatrana", "color": "#4d5550", "title": "Equatrorial-spitting-cobra_001.jpg", "photo": "assets/equatorial_spitting_cobra.jpg", "author": "Nick Baker", "license": "CC BY 3.0", "licenseUrl": "https://creativecommons.org/licenses/by/3.0", "source": "https://commons.wikimedia.org/wiki/File:Equatrorial-spitting-cobra_001.jpg"}, {"id": "Indochinese_spitting_cobra", "name": "Hindiçin Kobrası", "scientific": "Naja siamensis", "color": "#9d9280", "title": "Naja_siamensis_by_Danny_S..jpg", "photo": "assets/indochinese_spitting_cobra.jpg", "author": "Danny S.", "license": "CC BY-SA 4.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0", "source": "https://commons.wikimedia.org/wiki/File:Naja_siamensis_by_Danny_S..jpg"}, {"id": "Chicken_egg", "name": "Yumurta", "scientific": "", "color": "", "title": "Huevo_frito.jpg", "photo": "assets/chicken_egg.jpg", "author": "Horacio Cambeiro", "license": "CC BY-SA 4.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0", "source": "https://commons.wikimedia.org/wiki/File:Huevo_frito.jpg"}, {"id": "House_mouse", "name": "Fare", "scientific": "", "color": "", "title": "Mouse_white_background.jpg", "photo": "assets/house_mouse.jpg", "author": "Unknown authorUnknown author (original) / Ilmari Karonen (editing)", "license": "Public domain", "licenseUrl": "", "source": "https://commons.wikimedia.org/wiki/File:Mouse_white_background.jpg"}, {"id": "European_tree_frog", "name": "Kurbağa", "scientific": "", "color": "", "title": "European_tree_frog_(Hyla_arborea)_on_hemp-agrimony_(Eupatorium_cannabinum).jpg", "photo": "assets/european_tree_frog.jpg", "author": "Stijn99", "license": "CC BY-SA 4.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0", "source": "https://commons.wikimedia.org/wiki/File:European_tree_frog_%28Hyla_arborea%29_on_hemp-agrimony_%28Eupatorium_cannabinum%29.jpg"}, {"id": "Sardine", "name": "Balık", "scientific": "", "color": "", "title": "26 Sardine at a fish market in Italy - free photo with attribution (CC-BY).jpg", "photo": "assets/sardine.jpg", "author": "Marek Ślusarczyk (Tupungato) Photo portfolio", "license": "CC BY 3.0", "licenseUrl": "https://creativecommons.org/licenses/by/3.0", "source": "https://commons.wikimedia.org/wiki/File:26_Sardine_at_a_fish_market_in_Italy_-_free_photo_with_attribution_%28CC-BY%29.jpg"}, {"id": "Hero", "name": "Kobra", "scientific": "", "color": "", "title": "Majestic Cobra.jpg", "photo": "assets/hero.jpg", "author": "CHANDRANUJ", "license": "CC BY-SA 4.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0", "source": "https://commons.wikimedia.org/wiki/File:Majestic_Cobra.jpg"}, {"id": "Naja_annulata", "name": "Halkalı Su Kobrası", "scientific": "Naja annulata", "color": "#81785e", "title": "Boulengerina_annulata_2.jpg", "photo": "assets/naja_annulata.jpg", "source": "https://commons.wikimedia.org/wiki/File:Boulengerina_annulata_2.jpg", "author": "Al Cortiz", "license": "CC BY-SA 3.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0"}, {"id": "Naja_anchietae", "name": "Anchieta Kobrası", "scientific": "Naja anchietae", "color": "#a27d4e", "title": "Anchieta's_cobra_(Naja_anchietae)_by_Dirk_Froebel_(cropped).jpg", "photo": "assets/naja_anchietae.jpg", "source": "https://commons.wikimedia.org/wiki/File:Anchieta%27s_cobra_%28Naja_anchietae%29_by_Dirk_Froebel_%28cropped%29.jpg", "author": "Dirk Froebel", "license": "CC BY 4.0", "licenseUrl": "https://creativecommons.org/licenses/by/4.0"}, {"id": "Naja_arabica", "name": "Arap Kobrası", "scientific": "Naja arabica", "color": "#d1ad76", "title": "افعى_كوبرا_قرية_الشعبتين_اليمن.jpg", "photo": "assets/naja_arabica.jpg", "source": "https://commons.wikimedia.org/wiki/File:%D8%A7%D9%81%D8%B9%D9%89_%D9%83%D9%88%D8%A8%D8%B1%D8%A7_%D9%82%D8%B1%D9%8A%D8%A9_%D8%A7%D9%84%D8%B4%D8%B9%D8%A8%D8%AA%D9%8A%D9%86_%D8%A7%D9%84%D9%8A%D9%85%D9%86.jpg", "author": "بليغ الفقيه", "license": "CC BY 4.0", "licenseUrl": "https://creativecommons.org/licenses/by/4.0"}, {"id": "Naja_ashei", "name": "Ashe Kobrası", "scientific": "Naja ashei", "color": "#857663", "title": "Naja_ashei.jpg", "photo": "assets/naja_ashei.jpg", "source": "https://commons.wikimedia.org/wiki/File:Naja_ashei.jpg", "author": "rasenior", "license": "CC0", "licenseUrl": "http://creativecommons.org/publicdomain/zero/1.0/deed.en"}, {"id": "Naja_nigricincta", "name": "Zebra Kobrası", "scientific": "Naja nigricincta", "color": "#75746c", "title": "Naja_nigricincta_nigricincta.jpg", "photo": "assets/naja_nigricincta.jpg", "source": "https://commons.wikimedia.org/wiki/File:Naja_nigricincta_nigricincta.jpg", "author": "Yathin S Krishnappa", "license": "CC BY-SA 3.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0"}, {"id": "Naja_peroescobari", "name": "São Tomé Kobrası", "scientific": "Naja peroescobari", "color": "#514c43", "title": "Naja_peroescobari_2008.jpg", "photo": "assets/naja_peroescobari.jpg", "source": "https://commons.wikimedia.org/wiki/File:Naja_peroescobari_2008.jpg", "author": "Fábio Olmos", "license": "CC BY 4.0", "licenseUrl": "https://creativecommons.org/licenses/by/4.0"}, {"id": "Naja_guineensis", "name": "Gine Orman Kobrası", "scientific": "Naja guineensis", "color": "#544f43", "title": "Naja_guineensis_(Jaedae,_Liberia).jpg", "photo": "assets/naja_guineensis.jpg", "source": "https://commons.wikimedia.org/wiki/File:Naja_guineensis_%28Jaedae%2C_Liberia%29.jpg", "author": "Ryan van Huyssteen", "license": "CC BY 4.0", "licenseUrl": "https://creativecommons.org/licenses/by/4.0"}, {"id": "Naja_savannula", "name": "Savan Orman Kobrası", "scientific": "Naja savannula", "color": "#75664f", "title": "Naja_savannula.jpg", "photo": "assets/naja_savannula.jpg", "source": "https://commons.wikimedia.org/wiki/File:Naja_savannula.jpg", "author": "Jzoobob", "license": "CC BY-SA 4.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0"}, {"id": "Naja_subfulva", "name": "Kahverengi Orman Kobrası", "scientific": "Naja subfulva", "color": "#9b7753", "title": "Naja_subfulva_21837565.jpg", "photo": "assets/naja_subfulva.jpg", "source": "https://commons.wikimedia.org/wiki/File:Naja_subfulva_21837565.jpg", "author": "Simon Tonge", "license": "CC0", "licenseUrl": "http://creativecommons.org/publicdomain/zero/1.0/deed.en"}, {"id": "Naja_mandalayensis", "name": "Mandalay Kobrası", "scientific": "Naja mandalayensis", "color": "#8b7656", "title": "Naja_mandalayensis_(Chao_Li).jpg", "photo": "assets/naja_mandalayensis.jpg", "source": "https://commons.wikimedia.org/wiki/File:Naja_mandalayensis_%28Chao_Li%29.jpg", "author": "Oxus4", "license": "CC BY-SA 4.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0"}, {"id": "Naja_sputatrix", "name": "Java Kobrası", "scientific": "Naja sputatrix", "color": "#8a7753", "title": "Naja_sputatrix.jpg", "photo": "assets/naja_sputatrix.jpg", "source": "https://commons.wikimedia.org/wiki/File:Naja_sputatrix.jpg", "author": "Department of Sustainability & Environment", "license": "CC BY 2.0", "licenseUrl": "https://creativecommons.org/licenses/by/2.0"}, {"id": "Naja_katiensis", "name": "Mali Kobrası", "scientific": "Naja katiensis", "color": "#aa8660", "title": "Naja_Katiensis.jpg", "photo": "assets/naja_katiensis.jpg", "source": "https://commons.wikimedia.org/wiki/File:Naja_Katiensis.jpg", "author": "Peter Engelen", "license": "CC BY-SA 3.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0"}, {"id": "Naja_fuxi", "name": "Fuxi Kobrası", "scientific": "Naja fuxi", "color": "#7f745e", "title": "Naja_fuxi.jpg", "photo": "assets/naja_fuxi.jpg", "source": "https://commons.wikimedia.org/wiki/File:Naja_fuxi.jpg", "author": "Ian Dugdale", "license": "CC BY 4.0", "licenseUrl": "https://creativecommons.org/licenses/by/4.0"}, {"id": "Naja_sagittifera", "name": "Andaman Kobrası", "scientific": "Naja sagittifera", "color": "#5b5c4b", "title": "N_sagittifera2.jpg", "photo": "assets/naja_sagittifera.jpg", "source": "https://commons.wikimedia.org/wiki/File:N_sagittifera2.jpg", "author": "Moinudheen", "license": "CC BY 4.0", "licenseUrl": "https://creativecommons.org/licenses/by/4.0"}, {"id": "Naja_samarensis", "name": "Samar Kobrası", "scientific": "Naja samarensis", "color": "#c2a65d", "title": "Naja_samarensis.jpg", "photo": "assets/naja_samarensis.jpg", "source": "https://commons.wikimedia.org/wiki/File:Naja_samarensis.jpg", "author": "Harold van der Ploeg", "license": "CC BY-SA 3.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0"}, {"id": "Naja_nana", "name": "Cüce Su Kobrası", "scientific": "Naja nana", "color": "#8d7657", "title": "Congo_dwarf_water_cobra,_Naja_nana.jpg", "photo": "assets/naja_nana.jpg", "source": "https://commons.wikimedia.org/wiki/File:Congo_dwarf_water_cobra%2C_Naja_nana.jpg", "author": "Anthony Laing", "license": "CC BY-SA 4.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0"}, {"id": "Ophiophagus_bungarus", "name": "Sunda Kral Kobrası", "scientific": "Ophiophagus bungarus", "color": "#777a50", "title": "A_royal_meal_-_Flickr_-_Lip_Kee.jpg", "photo": "assets/ophiophagus_bungarus.jpg", "source": "https://commons.wikimedia.org/wiki/File:A_royal_meal_-_Flickr_-_Lip_Kee.jpg", "author": "Lip Kee from Singapore, Republic of Singapore", "license": "CC BY-SA 2.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/2.0"}, {"id": "Ophiophagus_kaalinga", "name": "Batı Gatlar Kral Kobrası", "scientific": "Ophiophagus kaalinga", "color": "#876c4c", "title": "Ophiophagus_kaalinga_-1.jpg", "photo": "assets/ophiophagus_kaalinga.jpg", "source": "https://commons.wikimedia.org/wiki/File:Ophiophagus_kaalinga_-1.jpg", "author": "Davidvraju", "license": "CC BY 4.0", "licenseUrl": "https://creativecommons.org/licenses/by/4.0"}, {"id": "Ophiophagus_salvatana", "name": "Luzon Kral Kobrası", "scientific": "Ophiophagus salvatana", "color": "#8f8861", "title": "Ophiophagus_salvatana_adult.png", "photo": "assets/ophiophagus_salvatana.jpg", "source": "https://commons.wikimedia.org/wiki/File:Ophiophagus_salvatana_adult.png", "author": "Emerson Sy", "license": "CC BY 4.0", "licenseUrl": "https://creativecommons.org/licenses/by/4.0"}];species=catalog.filter(s=>s.scientific);prey=catalog.filter(s=>!s.scientific&&s.id!=='Hero');species=[{"id": "Photo_0", "name": "Siyah Sarı", "scientific": "Tür doğrulanmadı", "color": "#18150e", "photo": "original-snakes/00ee82c9bbc6d87e343bede7cf76a84d.jpg", "photoHead": "photo-sprites/0-head.png", "photoBody": "photo-sprites/0-body.png", "author": "Kullanıcı yüklemesi", "license": "Doğrulanmadı", "source": "", "licenseUrl": ""}, {"id": "Photo_1", "name": "Çöl Benekli", "scientific": "Tür doğrulanmadı", "color": "#775b46", "photo": "original-snakes/069ed69ad0584a698bd8a22182eac134.jpg", "photoHead": "photo-sprites/1-head.png", "photoBody": "photo-sprites/1-body.png", "author": "Kullanıcı yüklemesi", "license": "Doğrulanmadı", "source": "", "licenseUrl": ""}, {"id": "Photo_2", "name": "Kızıl Desenli", "scientific": "Tür doğrulanmadı", "color": "#a94b2d", "photo": "original-snakes/087bf0ec04bc26120df9415b432d0c57.jpg", "photoHead": "photo-sprites/2-head.png", "photoBody": "photo-sprites/2-body.png", "author": "Kullanıcı yüklemesi", "license": "Doğrulanmadı", "source": "", "licenseUrl": ""}, {"id": "Photo_3", "name": "Orman Halkalı", "scientific": "Tür doğrulanmadı", "color": "#b4936f", "photo": "original-snakes/0f7781d342ca871645f08608fb384e9e.jpg", "photoHead": "photo-sprites/3-head.png", "photoBody": "photo-sprites/3-body.png", "author": "Kullanıcı yüklemesi", "license": "Doğrulanmadı", "source": "", "licenseUrl": ""}, {"id": "Photo_4", "name": "Çöl Halkalı", "scientific": "Tür doğrulanmadı", "color": "#95674b", "photo": "original-snakes/11851486ce41f1ac00b0e505a5631bb9.jpg", "photoHead": "photo-sprites/4-head.png", "photoBody": "photo-sprites/4-body.png", "author": "Kullanıcı yüklemesi", "license": "Doğrulanmadı", "source": "", "licenseUrl": ""}, {"id": "Photo_5", "name": "Altın Benekli", "scientific": "Tür doğrulanmadı", "color": "#77623a", "photo": "original-snakes/2d92812bf1bc894636cfead16d4ca0cc.jpg", "photoHead": "photo-sprites/5-head.png", "photoBody": "photo-sprites/5-body.png", "author": "Kullanıcı yüklemesi", "license": "Doğrulanmadı", "source": "", "licenseUrl": ""}, {"id": "Photo_6", "name": "Üç Renkli", "scientific": "Tür doğrulanmadı", "color": "#514e4d", "photo": "original-snakes/31f23f1f1c1c0546a2a013afaae0b5b2.jpg", "photoHead": "photo-sprites/6-head.png", "photoBody": "photo-sprites/6-body.png", "author": "Kullanıcı yüklemesi", "license": "Doğrulanmadı", "source": "", "licenseUrl": ""}, {"id": "Photo_7", "name": "Orman Benekli", "scientific": "Tür doğrulanmadı", "color": "#463b31", "photo": "original-snakes/35176d0e5bdb00f26813a54896c226d7.jpg", "photoHead": "photo-sprites/7-head.png", "photoBody": "photo-sprites/7-body.png", "author": "Kullanıcı yüklemesi", "license": "Doğrulanmadı", "source": "", "licenseUrl": ""}, {"id": "Photo_8", "name": "Koyu Bozkır", "scientific": "Tür doğrulanmadı", "color": "#826c59", "photo": "original-snakes/440a082eca3d84195a922475ce92dcfd.jpg", "photoHead": "photo-sprites/8-head.png", "photoBody": "photo-sprites/8-body.png", "author": "Kullanıcı yüklemesi", "license": "Doğrulanmadı", "source": "", "licenseUrl": ""}, {"id": "Photo_9", "name": "Çizgili", "scientific": "Tür doğrulanmadı", "color": "#968272", "photo": "original-snakes/5671b0feed169c101a17a4b31ccf229c.jpg", "photoHead": "photo-sprites/9-head.png", "photoBody": "photo-sprites/9-body.png", "author": "Kullanıcı yüklemesi", "license": "Doğrulanmadı", "source": "", "licenseUrl": ""}, {"id": "Photo_10", "name": "Kahverengi Çöl", "scientific": "Tür doğrulanmadı", "color": "#653318", "photo": "original-snakes/58eb2c742b627cf4e007986d7c4443a1.jpg", "photoHead": "photo-sprites/10-head.png", "photoBody": "photo-sprites/10-body.png", "author": "Kullanıcı yüklemesi", "license": "Doğrulanmadı", "source": "", "licenseUrl": ""}, {"id": "Photo_11", "name": "Kum Renkli", "scientific": "Tür doğrulanmadı", "color": "#866842", "photo": "original-snakes/5da2fb2f3b8fd634bf0f02b05de9272c.jpg", "photoHead": "photo-sprites/11-head.png", "photoBody": "photo-sprites/11-body.png", "author": "Kullanıcı yüklemesi", "license": "Doğrulanmadı", "source": "", "licenseUrl": ""}, {"id": "Photo_12", "name": "Altın Halkalı", "scientific": "Tür doğrulanmadı", "color": "#8d592d", "photo": "original-snakes/61a9c1fded0be792701c038f596f7c0b.jpg", "photoHead": "photo-sprites/12-head.png", "photoBody": "photo-sprites/12-body.png", "author": "Kullanıcı yüklemesi", "license": "Doğrulanmadı", "source": "", "licenseUrl": ""}, {"id": "Photo_13", "name": "Çöl Desenli", "scientific": "Tür doğrulanmadı", "color": "#6e4b30", "photo": "original-snakes/66418c7aec4a10ef070e16b523d49b35.jpg", "photoHead": "photo-sprites/13-head.png", "photoBody": "photo-sprites/13-body.png", "author": "Kullanıcı yüklemesi", "license": "Doğrulanmadı", "source": "", "licenseUrl": ""}, {"id": "Photo_14", "name": "Kırmızı", "scientific": "Tür doğrulanmadı", "color": "#bf2b27", "photo": "original-snakes/695601cfc4984ab5ca7901521eb0e910.jpg", "photoHead": "photo-sprites/14-head.png", "photoBody": "photo-sprites/14-body.png", "author": "Kullanıcı yüklemesi", "license": "Doğrulanmadı", "source": "", "licenseUrl": ""}, {"id": "Photo_15", "name": "Parlak Yeşil", "scientific": "Tür doğrulanmadı", "color": "#779325", "photo": "original-snakes/78fae936b2008b9c7e593e8b8290a9b2.jpg", "photoHead": "photo-sprites/15-head.png", "photoBody": "photo-sprites/15-body.png", "author": "Kullanıcı yüklemesi", "license": "Doğrulanmadı", "source": "", "licenseUrl": ""}, {"id": "Photo_16", "name": "Turuncu Çizgili", "scientific": "Tür doğrulanmadı", "color": "#94674b", "photo": "original-snakes/9490929d1527a4ea5d657f662c2b4a11.jpg", "photoHead": "photo-sprites/16-head.png", "photoBody": "photo-sprites/16-body.png", "author": "Kullanıcı yüklemesi", "license": "Doğrulanmadı", "source": "", "licenseUrl": ""}, {"id": "Photo_17", "name": "Dal Yılanı", "scientific": "Tür doğrulanmadı", "color": "#6d5331", "photo": "original-snakes/b18be8587daa7561ff56b3b4eb6e36f7.jpg", "photoHead": "photo-sprites/17-head.png", "photoBody": "photo-sprites/17-body.png", "author": "Kullanıcı yüklemesi", "license": "Doğrulanmadı", "source": "", "licenseUrl": ""}, {"id": "Photo_18", "name": "Sarı Halkalı", "scientific": "Tür doğrulanmadı", "color": "#b47937", "photo": "original-snakes/b6e881ca12a2a60a78e5c9089d6bfbda.jpg", "photoHead": "photo-sprites/18-head.png", "photoBody": "photo-sprites/18-body.png", "author": "Kullanıcı yüklemesi", "license": "Doğrulanmadı", "source": "", "licenseUrl": ""}, {"id": "Photo_19", "name": "Zümrüt Yeşili", "scientific": "Tür doğrulanmadı", "color": "#527440", "photo": "original-snakes/b889c695911bee4231d77227bdb170c3.jpg", "photoHead": "photo-sprites/19-head.png", "photoBody": "photo-sprites/19-body.png", "author": "Kullanıcı yüklemesi", "license": "Doğrulanmadı", "source": "", "licenseUrl": ""}, {"id": "Photo_20", "name": "Sarı Benekli", "scientific": "Tür doğrulanmadı", "color": "#57410f", "photo": "original-snakes/c116f1220d940a7e1fd07b92fe15ac16.jpg", "photoHead": "photo-sprites/20-head.png", "photoBody": "photo-sprites/20-body.png", "author": "Kullanıcı yüklemesi", "license": "Doğrulanmadı", "source": "", "licenseUrl": ""}, {"id": "Photo_21", "name": "Turuncu", "scientific": "Tür doğrulanmadı", "color": "#783c18", "photo": "original-snakes/ced59b893f9866d0a24593def8bd19ec.jpg", "photoHead": "photo-sprites/21-head.png", "photoBody": "photo-sprites/21-body.png", "author": "Kullanıcı yüklemesi", "license": "Doğrulanmadı", "source": "", "licenseUrl": ""}, {"id": "Photo_22", "name": "Bal Renkli", "scientific": "Tür doğrulanmadı", "color": "#a05e30", "photo": "original-snakes/f912fd63c0ae7677ddfb85ecb418d3c4.jpg", "photoHead": "photo-sprites/22-head.png", "photoBody": "photo-sprites/22-body.png", "author": "Kullanıcı yüklemesi", "license": "Doğrulanmadı", "source": "", "licenseUrl": ""}, {"id": "Photo_23", "name": "Altın Yeşil", "scientific": "Tür doğrulanmadı", "color": "#b7904a", "photo": "original-snakes/fd0dcde0ad44fcec22c0d2c6dc41ce28.jpg", "photoHead": "photo-sprites/23-head.png", "photoBody": "photo-sprites/23-body.png", "author": "Kullanıcı yüklemesi", "license": "Doğrulanmadı", "source": "", "licenseUrl": ""}];catalog=[...species,...prey];await Promise.all([...species,...prey].map(async s=>{s.im=await image(s.photo);if(s.photoHead){s.head=await image(s.photoHead);s.body=await image(s.photoBody);s.headViews=await Promise.all(Array.from({length:9},(_,j)=>image(`head3d/${s.id.split("_")[1]}-${j}.png`)));}else if(s.scientific)makeSprites(s);else s.sprite=foodSprite(s)}));if(!species.length||!prey.length)throw Error('Görseller eksik');selected=Math.max(0,species.findIndex(s=>s.id==='King_cobra'));$('speciesCount').textContent=species.length+' orijinal yılan görseli';for(const [i,s] of species.entries()){const b=document.createElement('button'),img=document.createElement('img'),name=document.createElement('span');b.className='species-card';b.type='button';img.src=s.photo;img.alt=s.name;name.textContent=s.name;b.append(img,name);b.onclick=()=>select(i);$('speciesList').append(b)}select(selected);state='demo';resetArena(true);requestAnimationFrame(loop);$('start').disabled=false;}catch(e){console.error(e);$('start').disabled=true;$('start').textContent='Oyun yüklenemedi — yenileyin';}}
$('start').disabled=true;$('menuBest').textContent=nf(best);initialize();


const mainTitle=document.createElement('div');
mainTitle.id='altunkaynakTitle';
mainTitle.textContent='ALTUNKAYNAK KOPRA YILAN OYUNU';
document.body.appendChild(mainTitle);

function titleVisibility(){
 mainTitle.style.display=
 'block';
 mainTitle.textContent=state==='play'
 ?'ALTUNKAYNAK KOPRA YILAN'
 :'ALTUNKAYNAK KOPRA YILAN OYUNU';
}
setInterval(titleVisibility,200);
titleVisibility();


document.addEventListener('contextmenu',
 e=>e.preventDefault(),true);

document.addEventListener('selectstart',
 e=>e.preventDefault(),true);

document.addEventListener('dragstart',
 e=>e.preventDefault(),true);


for(const event of ['contextmenu','selectstart','dragstart']){
 document.addEventListener(event,e=>e.preventDefault(),true);
}


function exploreCobras(){
 const box=document.createElement('div');
 box.className='exploreGrid';
 species.forEach((sp,i)=>{
  const card=document.createElement('button');
  const img=document.createElement('img');
  img.src=sp.photo;
  img.loading='lazy';
  const name=document.createElement('strong');
  name.textContent=sp.name;
  const latin=document.createElement('small');
  latin.textContent=sp.scientific;
  card.append(img,name,latin);
  card.onclick=()=>{
   const detail=document.createElement('div');
   const photo=document.createElement('img');
   photo.src=sp.photo;
   photo.className='explorePhoto';
   const info=document.createElement('p');
   info.textContent='Bilimsel adı: '+sp.scientific;
   detail.append(photo,info);
   dialog('KOBRA KEŞFET',sp.name,detail,[
    ['Bu kobrayı seç',()=>{
     select(i);
     $('dialog').classList.add('hidden');
    },true],
    ['Geri',exploreCobras]
   ]);
  };
  box.append(card);
 });
 dialog('VAHŞİ DOĞA','Kobra türlerini keşfet',box,[
  ['Kapat',()=>$('dialog').classList.add('hidden'),true]
 ]);
}

$('exploreBtn').onclick=()=>{
 window.location.href='https://cepplatformu.com/kesfet.html';
};

let musicEnabled=true;
let audioStep=0;
let audioNext=0;
let noiseBuffer=null;

try{
 musicEnabled=localStorage.getItem('kopra.music')!=='off';
}catch(e){}

function gameAudio(){
 audioCtx=audioCtx||new (window.AudioContext||window.webkitAudioContext)();
 return audioCtx;
}

function cinematicNote(freq,duration,volume,type){
 const ac=gameAudio();
 const t=ac.currentTime;
 const o=ac.createOscillator();
 const g=ac.createGain();
 const filter=ac.createBiquadFilter();
 filter.type='lowpass';
 filter.frequency.value=850;
 o.type=type;
 o.frequency.value=freq;
 g.gain.setValueAtTime(.001,t);
 g.gain.exponentialRampToValueAtTime(volume,t+.025);
 g.gain.exponentialRampToValueAtTime(.001,t+duration);
 o.connect(filter);
 filter.connect(g);
 g.connect(ac.destination);
 o.start(t);
 o.stop(t+duration+.02);
}

setInterval(()=>{
 if(state!=='play'||!musicEnabled||document.hidden)return;
 if(!audioCtx||audioCtx.state!=='running')return;
 if(audioCtx.currentTime<audioNext)return;
 audioNext=audioCtx.currentTime+.23;
 const notes=[55,55,82.41,55,65.41,55,73.42,49,
              55,82.41,55,98,65.41,55,73.42,49];
 const n=notes[audioStep%notes.length];
 cinematicNote(n,.21,.045,'triangle');
 if(audioStep%4===0){
  cinematicNote(n/2,.42,.08,'sine');
  cinematicNote(n*3,.65,.018,'triangle');
 }
 if(audioStep%8===6){
  cinematicNote(n*4,.32,.016,'sine');
 }
 audioStep++;
},60);

const oldEffect=soundEffect;

soundEffect=function(type,f){
 if(type!=='eat')return oldEffect(type);
 if(!sound)return;
 try{
  const ac=gameAudio();
  if(ac.state!=='running')return;
  if(!noiseBuffer){
   noiseBuffer=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);
   const data=noiseBuffer.getChannelData(0);
   for(let i=0;i<data.length;i++){
    data[i]=Math.random()*2-1;
   }
  }

  const kind=f&&f.meat?'meat':
   (prey[f?.type]?.name||'').toLowerCase();

  const egg=kind.includes('yumurta');
  const fish=kind.includes('balık');
  const t=ac.currentTime;
  const src=ac.createBufferSource();
  const filter=ac.createBiquadFilter();
  const gain=ac.createGain();

  src.buffer=noiseBuffer;
  filter.type='bandpass';
  filter.frequency.value=egg?3200:fish?550:kind==='meat'?280:1050;
  filter.Q.value=egg?1.1:.65;

  gain.gain.setValueAtTime(.001,t);
  gain.gain.linearRampToValueAtTime(.23,t+.012);
  gain.gain.exponentialRampToValueAtTime(.035,t+.075);
  gain.gain.linearRampToValueAtTime(.12,t+.11);
  gain.gain.exponentialRampToValueAtTime(.001,t+.28);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(ac.destination);
  src.start(t,Math.random()*.5,.3);

  cinematicNote(egg?180:75,.17,.045,'sine');
 }catch(e){}
};

const musicBtn=document.createElement('button');
musicBtn.className='round glass';
musicBtn.textContent=musicEnabled?'🎵':'🔇';
musicBtn.title='Müzik aç/kapat';
musicBtn.onclick=()=>{
 musicEnabled=!musicEnabled;
 musicBtn.textContent=musicEnabled?'🎵':'🔇';
 try{
  localStorage.setItem('kopra.music',musicEnabled?'on':'off');
 }catch(e){}
 if(musicEnabled)gameAudio().resume().catch(()=>{});
};
document.querySelector('.hudControls').prepend(musicBtn);

$('start').addEventListener('click',()=>{
 gameAudio().resume().catch(()=>{});
});
