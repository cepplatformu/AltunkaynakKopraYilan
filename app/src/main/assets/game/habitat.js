'use strict';
// A single cached transparent tile keeps foliage fixed in world coordinates.
let undergrowth,canopy;
function habitatLayers(){
 const n=1024,layer=canvas(n,n),shade=canvas(n,n);
 const c=layer.getContext('2d'),g=shade.getContext('2d');
 let seed=735;
 const next=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 for(let i=0;i<84;i++){
  c.save();c.translate(44+next()*936,44+next()*936);
  if(i%3===0){
   for(let j=0;j<4;j++){
    c.save();c.translate(next()*32-16,next()*24-12);c.rotate(next()*2);
    const r=2+next()*8;
    c.beginPath();c.ellipse(1,2,r*1.14,r*.82,0,0,TAU);
    c.fillStyle='#12110685';c.fill();
    const rock=c.createRadialGradient(-r*.2,-r*.4,0,0,0,r);
    rock.addColorStop(0,'#b8aa89');rock.addColorStop(.52,'#786e52');rock.addColorStop(1,'#423f31');
    c.beginPath();c.ellipse(0,0,r,r*.81,0,0,TAU);c.fillStyle=rock;c.fill();c.restore();
   }
  }else if(i%3===1){
   c.rotate(next()*TAU);
   const size=8+next()*20;
   c.shadowColor='#11190890';c.shadowOffsetY=2;c.shadowBlur=3;
   c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(size*.4,-size*.43,size,0);
   c.quadraticCurveTo(size*.6,size*.46,0,0);
   c.fillStyle=i%2?'#ae792aba':'#9caa46ad';c.fill();
   c.shadowBlur=0;c.shadowOffsetY=0;
   c.strokeStyle='#544416ba';c.beginPath();c.moveTo(-4,1);c.lineTo(size*.9,0);c.stroke();
  }else{
   for(let j=0;j<16;j++){
    const x=next()*46-23,y=-4-next()*24;
    c.fillStyle=['#233212ba','#556e22af','#a4b950a0','#77912db5'][j%4];
    c.beginPath();c.moveTo(-2,0);c.quadraticCurveTo(x*.3,y*.85,x,y);
    c.quadraticCurveTo(x*.55,y*.7,2,0);c.fill();
   }
  }
  c.restore();
 }
 // Wrap shadows at tile boundaries to hide seams as the camera pans.
 for(let i=0;i<45;i++){
  const x=next()*n,y=next()*n,r=40+next()*172;
  for(const u of [x-n,x,x+n])for(const v of [y-n,y,y+n]){
   if(u+r<0||u-r>n||v+r<0||v-r>n)continue;
   const shadow=g.createRadialGradient(u,v,0,u,v,r);
   shadow.addColorStop(0,i%5?'#061c19a0':'#ffdf8588');shadow.addColorStop(1,'transparent');
   g.fillStyle=shadow;g.fillRect(u-r,v-r,r*2,r*2);
  }
 }
 undergrowth=ctx.createPattern(layer,'repeat');canopy=ctx.createPattern(shade,'repeat');
}
function drawHabitat(t){
 if(!undergrowth)habitatLayers();
 const w=W/camera.zoom,h=H/camera.zoom,x=camera.x-w/2,y=camera.y-h/2;
 ctx.save();ctx.beginPath();ctx.rect(0,0,world,world);ctx.clip();
 ctx.globalAlpha=.85;ctx.fillStyle=undergrowth;ctx.fillRect(x,y,w,h);
 if(quality>.61){
  const dx=24*Math.sin(t*.00028),dy=14*Math.sin(t*.00037);
  ctx.save();ctx.translate(dx,dy);ctx.globalAlpha=.46;ctx.fillStyle=canopy;
  ctx.fillRect(x-dx,y-dy,w,h);ctx.restore();
 }
 if(x<100||y<100||x+w>world-100||y+h>world-100){
  ctx.globalAlpha=1;
  for(const [width,color] of [[132,'#30200f49'],[76,'#69452c80'],[42,'#96653399'],[12,'#ffb753']]){
   ctx.lineWidth=width;ctx.strokeStyle=color;ctx.strokeRect(0,0,world,world);
  }
 }
 ctx.restore();
}
