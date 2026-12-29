// Texture windows in a 140 x 140 normalized photograph: centre, length, width, heading, iris.
const markings=[
 ['Bal Köpüğü',68,83,40,13,20,'#b87b21'],
 ['Vanilya',85,64,54,10,9,'#c29143'],
 ['Gece Sarısı',71,77,57,20,27,'#ffd153'],
 ['Tarçın',80,66,48,13,3,'#b27739'],
 ['Kum Halkası',53,78,40,12,14,'#db9847'],
 ['Bakır Boa',65,86,43,13,-9,'#c99751'],
 ['Çöl Boası',65,72,43,15,22,'#b18442'],
 ['Zeytin',67,50,43,10,-7,'#c09730'],
 ['Altın Mermer',65,68,42,13,17,'#ffb321'],
 ['Kor Bant',103,76,21,8,83,'#d74825'],
 ['Kızıl Mercan',73,79,45,7,-5,'#dd4343'],
 ['Limon',59,69,33,5,-9,'#ffb629'],
 ['Obsidyen',41,69,13,8,90,'#917352'],
 ['Kehribar',65,67,34,10,-10,'#ee9d1e'],
 ['Kızıl Halka',73,63,29,3,0,'#bf5533'],
 ['Tayf',62,54,26,5,-6,'#21acc1'],
 ['Yakut',76,54,24,6,-8,'#d84047'],
 ['Gece Gümüşü',68,61,33,5,-5,'#b7bdc4'],
 ['Güneş',85,80,47,13,4,'#efad26'],
 ['Ay Işığı',77,75,47,15,10,'#a5b8be'],
 ['Buz Mavisi',79,86,28,7,-9,'#42dcff'],
 ['Tunç',78,69,34,19,80,'#b89a68'],
 ['Orman',81,54,20,10,104,'#dbb366'],
 ['Alev',88,57,32,14,-39,'#ff9d29'],
 ['Neon',65,94,43,16,21,'#cbff39'],
 ['Ametist',76,102,52,20,14,'#b695eb'],
 ['Yosun',72,68,54,10,0,'#cfbd4a'],
 ['Okyanus',79,82,29,7,11,'#34d6ff'],
 ['Saf Altın',70,92,61,13,0,'#f7ba16'],
 ['Porselen',90,56,30,14,-9,'#bb7173'],
 ['İnci',75,111,36,5,-4,'#a88d75'],
 ['Fildişi',51,37,50,15,-15,'#b78547'],
 ['Kar',83,40,61,13,-7,'#9da9b8'],
 ['Opal',80,101,48,15,-15,'#c96b34']
];
function makeSkin(s){
 const [,x,y,w,h,angle,iris]=markings[s.index];
 const skin=canvas(256,128),c=skin.getContext('2d');
 c.save();c.translate(128,64);c.scale(256/w,128/h);c.rotate(-angle*Math.PI/180);
 c.drawImage(s.im,-x,-y,140,140);c.restore();
 // Fine overlapping scale edges and highlights in texture space.
 for(let j=-1;j<13;j++)for(let i=-1;i<18;i++){
  const u=i*16+(j%2)*8,v=j*11;
  c.beginPath();c.moveTo(u,v);c.quadraticCurveTo(u+16,v+3,u+16,v+6);
  c.quadraticCurveTo(u+14,v+10,u,v+11);
  c.strokeStyle='#170d0940';c.lineWidth=1.3;c.stroke();
  c.fillStyle='#fff8d91c';c.fillRect(u+6,v+2,6,1.6);
 }
 s.body=skin;
 const head=canvas(384,256),g=head.getContext('2d');
 g.scale(2,2);
 const hood=[12,21,22,24,30].includes(s.index);
 const half=hood?60:37+(s.index%4)*2;
 g.save();
 g.beginPath();g.moveTo(0,27);
 g.bezierCurveTo(52,29,72,64-half,97,64-half);
 g.bezierCurveTo(129,64-half,168.5,42,168.5,64);
 g.bezierCurveTo(168.5,86,129,64+half,97,64+half);
 g.bezierCurveTo(72,64+half,52,99,0,101);g.closePath();g.clip();
 g.drawImage(skin,0,0,180,128);
 const shade=g.createRadialGradient(107,50,9,105,60,half+20);
 shade.addColorStop(0,'#fff4d325');shade.addColorStop(.58,'#21180508');shade.addColorStop(1,'#130b076b');
 g.fillStyle=shade;g.fillRect(0,0,180,128);
 g.strokeStyle='#140e0aa0';g.lineWidth=2;g.stroke();
 // Dorsal shields follow the jaw instead of the stripe direction.
 g.strokeStyle='#20150655';g.lineWidth=.9;
 for(const sign of [-1,1]){
  g.save();g.translate(0,64);g.scale(1,sign);
  const plate=new Path2D('M98 0 L109 13 L125 14 L136 0 M109 13 L105 27 L118 35 M125 14 L140 17 L148 9 L147 0 M148 9 L155 15 L168 13 M140 17 L143 31');
  g.stroke(plate);g.translate(0,1);g.strokeStyle='#fff6de40';g.stroke(plate);g.restore();
 }
 g.restore();
 for(const sign of [-1,1]){
  g.save();g.translate(0,64);g.scale(1,sign);
  const dot=(x,y,a,b,color)=>{g.beginPath();g.ellipse(x,y,a,b,0,0,TAU);g.fillStyle=color;g.fill()};
  dot(133,23,9,8,'#150f09');dot(133,23,7,6,iris);dot(134,23,2.8,6,'#080808');dot(131,21,2,1.6,'#fff');
  dot(159,8,2.6,1.4,'#201408');
  g.strokeStyle='#160e0999';g.lineWidth=1.3;g.beginPath();g.moveTo(142,25);g.quadraticCurveTo(164,17,168,2);g.stroke();
  g.restore();
 }
 s.head=head;
}
function animateGait(s,speed,dt){
 const [hidden,out]=gaitWeights;
 const a=clamp(speed/300,0,1),b=Math.min(1,Math.abs(s.rate)/4);
 const c=Math.min(1,Math.log2(Math.max(1,s.length/START))/10),d=(s.spec.index%11)/10;
 let amp=0,period=0,hz=0;
 for(let i=0;i<hidden.length;i++){
  const w=hidden[i],v=Math.tanh(a*w[0]+b*w[1]+c*w[2]+d*w[3]+w[4]);
  amp+=v*out[i][0];period+=v*out[i][1];hz+=v*out[i][2];
 }
 s.waveTime=((s.waveTime||0)+hz*dt*4)%TAU;
 s.waveAmp=(s.waveAmp??amp)+(amp-(s.waveAmp??amp))*Math.min(1,dt*5);
 s.period=(s.period??period)+(period-(s.period??period))*Math.min(1,dt*3);
}
