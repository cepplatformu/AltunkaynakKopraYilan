'use strict';
// Orthographic, open-bottom half tube. The hidden underside is never visible.
function createBodyRenderer(){
 const canvas=document.createElement('canvas');
 canvas.width=1536;canvas.height=1024;
 const gl=canvas.getContext('webgl',{alpha:true,antialias:true,depth:false});
 if(!gl)return null;
 const program=gl.createProgram();
 function shader(type,source){
  const sh=gl.createShader(type);
  gl.shaderSource(sh,source);
  gl.compileShader(sh);
  if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
  gl.attachShader(program,sh);
 }
 shader(gl.VERTEX_SHADER,`
 attribute vec2 position,uv;
 attribute vec3 normal;
 uniform vec4 bounds;
 varying vec2 v;
 varying vec3 n;
 void main(){
  gl_Position=vec4((position-bounds.xy)/bounds.zw*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
  v=uv;n=normal;
 }`);
 shader(gl.FRAGMENT_SHADER,`
 precision highp float;
 varying vec2 v;
 varying vec3 n;
 uniform sampler2D skin;
 uniform float time,variant,classic;
 void main(){
  vec3 N=normalize(n);
  vec3 L=normalize(vec3(-.45,-.65,.85));
  vec2 st=vec2(.5+.48*sin(v.x*.67),.5+.91*v.y);
  if(classic>.5)st=vec2(.5+.24*sin(v.x),.5+.55*v.y);
  vec3 color=texture2D(skin,st).rgb;
  // Only legacy skins use the V3.3 pattern palette.
  if(classic>.5){
    float family=mod(variant,6.);
    float phase=v.x*(1.65+.046*variant);
    float crosswise=v.y*12.;
    float mark;
    if(family<.5) mark=cos(phase+.28*sin(crosswise));
    else if(family<1.5) mark=cos(phase)*cos(crosswise);
    else if(family<2.5) mark=cos(phase+abs(crosswise));
    else if(family<3.5) mark=cos(2.*crosswise+.4*sin(phase));
    else if(family<4.5) mark=cos(phase+sin(phase*2.))+cos(crosswise)*.5;
    else mark=cos(phase*2.)*cos(crosswise*1.5)+.3*sin(phase);
    vec3 gold=mix(vec3(.94,.64,.27),vec3(.78,.88,.74),floor(variant/6.)/3.);
    color=mix(color,color*.32,smoothstep(.32,.67,mark)*.76);
    color=mix(color,gold,.36*(1.-smoothstep(.04,.21,abs(mark-.32))));
  }
  float spec=max(0.,dot(N,normalize(L+vec3(0.,0.,1.))));
  float scales=.82+.18*cos(19.*v.x+3.*cos(42.*v.y));
  float sun=pow(max(0.,cos(v.x*.87-time*.92+variant)),6.);
  float glint=.65+.85*sun;
  color*=scales*(1.+sun*.32);
  float gloss=(.13*pow(spec,9.)+.48*pow(spec,52.))*scales*glint;
  gl_FragColor=vec4(color*(.48+.78*max(0.,dot(N,L)))+(classic>.5?vec3(1.,.97,.88):vec3(1.))*gloss,1.);
 }`);
 gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);
 const classicMode=gl.getUniformLocation(program,"classic");
 const pattern=gl.getUniformLocation(program,"variant");
 const time=gl.getUniformLocation(program,"time");
 const bounds=gl.getUniformLocation(program,'bounds');
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
 for(const [key,size,offset] of [['position',2,0],['uv',2,8],['normal',3,16]]){
  const id=gl.getAttribLocation(program,key);
  gl.enableVertexAttribArray(id);
  gl.vertexAttribPointer(id,size,gl.FLOAT,false,28,offset);
 }
 const rings=Array.from({length:15},(_,j)=>[Math.cos(Math.PI*j/14),Math.sin(Math.PI*j/14)]);
 const textures=new WeakMap();
 const sides=14, stride=(sides+1)*7;
 let data=new Float32Array(128*stride);
 const indices=new Uint16Array(4096*sides*6);
 for(let i=0,k=0;i<4096;i++)for(let j=0;j<sides;j++){
  const a=i*(sides+1)+j,b=a+sides+1;
  indices.set([a,b,a+1,a+1,b,b+1],k);k+=6;
 }
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
 gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
 return function(s,r,t){
  const pts=s.points, count=pts.length-s.from;
  if(count<2||count>4097||gl.isContextLost())return false;
  if(data.length<count*stride)data=new Float32Array(count*stride);
  let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity;
  for(let i=s.from;i<pts.length;i++){
   const p=pts[i];
   if(!onScreen(p.x,p.y,r*4))continue;
   left=Math.min(left,p.x);right=Math.max(right,p.x);
   top=Math.min(top,p.y);bottom=Math.max(bottom,p.y);
  }
  if(!Number.isFinite(left))return true;
  const width=right-left+6*r,height=bottom-top+6*r;
  left-=3*r;top-=3*r;
  const image=s.spec.body;
  if(!textures.has(image)){
   const texture=gl.createTexture();
   gl.bindTexture(gl.TEXTURE_2D,texture);
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
   for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])
    gl.texParameteri(gl.TEXTURE_2D,axis,gl.CLAMP_TO_EDGE);
   textures.set(image,texture);
  }
  gl.bindTexture(gl.TEXTURE_2D,textures.get(image));
  let k=0;
  for(let i=s.from;i<pts.length;i++){
   const p=pts[i],a=pts[Math.max(s.from,i-2)],b=pts[Math.min(pts.length-1,i+2)];
   const len=Math.hypot(b.x-a.x,b.y-a.y)||1;
   const nx=(a.y-b.y)/len,ny=(b.x-a.x)/len;
   const d=(pts.length-1-i)*(s.spacing||STEP), u=(i-s.from)/(count-1);
   const radius=r*(.08+.92*Math.min(1,u*5))*(1-.18*Math.exp(-d/(3*r)));

   for(let j=0;j<=sides;j++){
    const side=rings[j][0],offset=radius*side;
    data[k++]=p.x+nx*offset;data[k++]=p.y+ny*offset;
    data[k++]=d/r;data[k++]=j/sides-.5;
    data[k++]=nx*side;data[k++]=ny*side;data[k++]=rings[j][1];
   }
  }
  const w=Math.min(canvas.width,Math.ceil(width*dpr*Math.min(1,camera.zoom*1.15))),h=Math.min(canvas.height,Math.ceil(height*dpr*Math.min(1,camera.zoom*1.15)));
  gl.viewport(0,0,w,h);
  gl.enable(gl.SCISSOR_TEST);
  gl.scissor(0,0,w,h);
  gl.clear(gl.COLOR_BUFFER_BIT);
  gl.uniform1f(pattern,s.spec.classic??s.spec.index);
  gl.uniform1f(classicMode,s.spec.classic===undefined?0:1);
  gl.uniform1f(time,(t*.001)%314.159265);
  gl.uniform4f(bounds,left,top,width,height);
  gl.bufferData(gl.ARRAY_BUFFER,data.subarray(0,k),gl.DYNAMIC_DRAW);
  gl.drawElements(gl.TRIANGLES,(count-1)*sides*6,gl.UNSIGNED_SHORT,0);
  ctx.drawImage(canvas,0,canvas.height-h,w,h,left,top,width,height);
  return true;
 };
}
let drawBody3D;
try{drawBody3D=createBodyRenderer()}catch(error){console.warn(error)}
