{
const $$=s=>[...document.querySelectorAll(s)];const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
/* ---------- the flowing colour ---------- */
const FS=`precision highp float;uniform vec2 r,m;uniform float t,s,k;
vec3 ramp(float v){vec3 c=vec3(.063,.075,.102);
c=mix(c,vec3(.052,.215,.222),smoothstep(.10,.36,v));c=mix(c,vec3(.62,.52,.36),smoothstep(.36,.52,v));c=mix(c,vec3(1.,.56,.25),smoothstep(.48,.62,v));
c=mix(c,vec3(1.,.27,.09),smoothstep(.66,.78,v));c=mix(c,vec3(.76,.05,.10),smoothstep(.78,.87,v));c=mix(c,vec3(.10,.03,.07),smoothstep(.86,.97,v));return c;}
void main(){vec2 u=gl_FragCoord.xy/r;float a=r.x/r.y;float T=(k>3.5&&a<1.)?t*.78:t;   // tall screens: the desktop picture, framed on its bright side
vec2 p=(u-.5)*vec2(a,1.)*(a<1.?1.9:1.5);if(k>3.5&&a<1.)p=(vec2(0.460,0.100)+vec2(u.x-.5,(u.y-.56)/a)*0.550)*1.5;p+=(m-.5)*.16;p=mat2(.82,-.57,.57,.82)*p;p.x*=.62;
for(int i=1;i<5;i++){float f=float(i);p.x+=.62/f*sin(f*1.55*p.y+T*.21+s);p.y+=.55/f*cos(f*1.35*p.x+T*.16+s*1.7);}
float v=.5+.5*sin(2.1*p.x+1.5*p.y+s);v=pow(v,1.7);
float q=1.;if(k>.5&&k<1.5)q=mix(.20,1.,smoothstep(.30,.82,a<1.?1.-u.y*.95:u.x+.10*sin(u.y*5.+s)));
if(k>1.5&&k<2.5)q=mix(.16,1.,smoothstep(.34,.78,a<1.?1.-u.y:u.x+.08*sin(u.y*4.+s)));
if(k>2.5&&k<3.5)q=mix(.14,1.,smoothstep(.52,.92,a<1.?1.22-u.y*1.5:u.x));
if(k>3.5&&a<1.){float h=smoothstep(.46,.555,a)*(1.-smoothstep(.62,.68,a));   // h: shorter phones, where the words need more room
q=mix(.16,1.,smoothstep(-.10+.22*h,.62+.20*h,u.x+.10*sin(u.y*5.+s)));q*=mix(.08,1.,smoothstep(.24+.13*h,.56+.09*h,u.y+(.10-.04*h)*u.x))*mix(.12,1.,1.-smoothstep(.70-.09*h,1.-.15*h,u.y-(.16-.06*h)*u.x));}else if(k>3.5)q=mix(.18,1.,smoothstep(.42,.90,u.x+.08*sin(u.y*4.+s)));

vec3 c=ramp(v*q);float n=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);gl_FragColor=vec4(c+(n-.5)/200.,1.);}`;
const gc=document.createElement('canvas'),gl=gc.getContext('webgl',{preserveDrawingBuffer:true,antialias:false});let U=null;
if(gl){const pr=gl.createProgram();for(const[ty,src]of[[gl.VERTEX_SHADER,'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'],[gl.FRAGMENT_SHADER,FS]]){const o=gl.createShader(ty);gl.shaderSource(o,src);gl.compileShader(o);gl.attachShader(pr,o)}
gl.linkProgram(pr);if(gl.getProgramParameter(pr,gl.LINK_STATUS)){gl.useProgram(pr);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.bindAttribLocation(pr,0,'a');gl.vertexAttribPointer(gl.getAttribLocation(pr,'a'),2,gl.FLOAT,false,0,0);U={};for(const n of'rmtsk')U[n]=gl.getUniformLocation(pr,n)}}
const mo=[.5,.5],to=[.5,.5];
function paint(c,seed,mode,time,w,h){if(!U)return;if(gc.width!==w||gc.height!==h){gc.width=w;gc.height=h}gl.viewport(0,0,w,h);gl.uniform2f(U.r,w,h);gl.uniform2f(U.m,mo[0],mo[1]);gl.uniform1f(U.t,time);gl.uniform1f(U.s,seed);gl.uniform1f(U.k,mode);gl.drawArrays(gl.TRIANGLES,0,3);
if(c.width!==w||c.height!==h){c.width=w;c.height=h}c.getContext('2d').drawImage(gc,0,0)}
const M={hero:1,home:4},vis=new Set();
const io=new IntersectionObserver(es=>es.forEach(e=>{e.isIntersecting?vis.add(e.target):vis.delete(e.target)}));
$$('canvas.flow').forEach(c=>io.observe(c));
addEventListener('pointermove',e=>{to[0]=e.clientX/innerWidth;to[1]=1-e.clientY/innerHeight},{passive:true});
// time swings between 0 and 9 so the glow never drifts out of frame
let last=0;const flow=T=>{mo[0]+=(to[0]-mo[0])*.05;mo[1]+=(to[1]-mo[1])*.05;for(const c of vis){const b=c.getBoundingClientRect(),d=Math.min(1,900/Math.max(b.width,b.height));if(b.width)paint(c,+c.dataset.s,M[c.dataset.m],4.5-4.5*Math.cos(T/1000*.15),Math.round(b.width*d),Math.round(b.height*d))}};
const loop=T=>{if(T-last>30){last=T;flow(T)}if(!calm)requestAnimationFrame(loop);else setTimeout(()=>loop(performance.now()),600)};
$$('canvas[data-c]').forEach(c=>{const wide=+c.dataset.r>1;paint(c,+c.dataset.c,0,40,wide?1000:640,800)});requestAnimationFrame(loop);
}
