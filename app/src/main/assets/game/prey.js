// Render once at startup. Transparent silhouettes replace the round photograph badges.
function foodSprite(p){
 const a=canvas(160,120),c=a.getContext('2d');
 const shape=(path,fill)=>{const q=new Path2D(path);c.fillStyle=fill;c.fill(q);c.lineWidth=1.5;c.strokeStyle='#22150680';c.stroke(q)};
 const dot=(x,y,w,h,col)=>{c.fillStyle=col;c.beginPath();c.ellipse(x,y,w,h,0,0,TAU);c.fill()};
 const gradient=(...colors)=>{const g=c.createLinearGradient(0,24,0,94);colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g};
 const eye=(x,y)=>{dot(x,y,7,7,'#ead580');dot(x,y,5,5,'#110e09');dot(x-1,y-2,2,2,'white')};
 if(p.id==='Chicken_egg'){
  shape('M28 46 Q22 28 46 26 Q72 11 84 22 Q123 18 125 39 Q149 53 133 77 Q130 100 103 95 Q87 110 69 96 Q34 103 30 81 Q9 65 28 46',gradient('#fffde8','#faf3d3','#b18b51'));
  dot(77,57,28,24,'#e17307');dot(76,54,26,21,'#ffb909');dot(69,46,11,6,'#ffe570');
 }else if(p.id==='House_mouse'){
  c.lineWidth=5;c.strokeStyle='#d39b88';c.beginPath();c.moveTo(53,62);c.bezierCurveTo(-25,39,76,6,85,18);c.stroke();
  shape('M33 66 Q35 26 84 34 Q121 39 145 66 Q126 84 85 89 Q36 104 33 66',gradient('#725243','#b5977a','#604130'));
  for(const y of [41,85]){dot(99,y,14,13,'#704c40');dot(99,y,10,10,'#d59887')}
  eye(120,54);eye(120,76);dot(144,66,5,4,'#e7a29e');
 }else if(p.id==='European_tree_frog'){
  for(const sign of [-1,1]){
   c.save();c.translate(0,60);c.scale(1,sign);
   shape('M69 1 Q21 56 28 12 L15 31 L10 27 Q17 1 35 1 L44 18 L60 0 M86 9 L95 35 L126 43 L123 33 L107 29 L110 10','#83aa32');c.restore();
  }
  shape('M38 60 Q65 25 101 31 Q151 34 139 69 Q125 92 89 89 Q49 84 38 60',gradient('#335719','#b2d94d','#366128'));
  for(let i=0;i<13;i++)dot(53+i*4,61+Math.sin(i*2)*15,4,3,'#355024');
  eye(118,38);eye(118,81);
 }else{
  shape('M42 59 L9 31 L16 58 L8 90 L43 69 M64 43 L91 19 L99 46 M77 78 L96 103 L104 73','#789695');
  shape('M31 61 Q99 9 150 58 Q103 104 31 66',gradient('#142c44','#558c9a','#f8f6e5','#48616b'));
  for(let i=0;i<8;i++)dot(54+i*7,54,2,3,'#193742');
  eye(128,52);
 }
 return withShadow(a);
}
function withShadow(a){
 const out=canvas(176,140),c=out.getContext('2d');
 c.shadowColor='#0d0a05be';c.shadowBlur=6;c.shadowOffsetY=6;c.drawImage(a,8,6);
 return out;
}
function fragment(s,k){
 const a=canvas(160,120),c=a.getContext('2d');
 const cut=new Path2D(['M14 60L42 29L73 31L119 17L143 52L125 73L83 89L65 82L32 99Z','M13 40L49 21L92 45L131 33L146 68L101 94L68 81L39 84Z','M23 78L33 36L68 16L101 39L132 63L109 99L81 91L42 104Z'][k]);
 c.clip(cut);c.fillStyle='#ae5040';c.fillRect(0,0,160,120);c.drawImage(s.body,0,-9,156,89);
 c.lineWidth=9;c.strokeStyle='#d89268';c.stroke(cut);
 return withShadow(a);
}
