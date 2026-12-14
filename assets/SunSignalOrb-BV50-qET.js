import{at as e,ot as t,rt as n}from"./index-DbpUebxX.js";var r=t(e(),1),i=n(),a=`/app/applet/src/components/iridium/SunSignalOrb.tsx`,o={connection:{c0:[.04,.25,.14],c1:[.16,.84,.48],c2:[1.4,2.5,1.9],glow:[.22,.88,.52],gI:.95,freq:3.1,warp:1.2,boil:1},runtime:{c0:[.22,.02,.04],c1:[.85,.12,.18],c2:[2.6,.75,.65],glow:[.92,.18,.24],gI:1.05,freq:3.6,warp:1.65,boil:1.3},editor:{c0:[.12,.14,.2],c1:[.55,.64,.82],c2:[2.2,2.35,2.6],glow:[.65,.74,.92],gI:.82,freq:2.7,warp:.95,boil:.75},output:{c0:[.06,.18,.24],c1:[.2,.72,.78],c2:[1.5,2.2,2.4],glow:[.28,.82,.86],gI:.92,freq:3.4,warp:1.4,boil:1.15}},s=`attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}`,c=`
precision highp float;
uniform vec2 res;
uniform float t, evo, rot, blur, freq, warp, gI;
uniform vec3 c0, c1, c2, glow;

float h(vec3 p){ p = fract(p*.3183099 + .1); p *= 17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float n3(vec3 x){
  vec3 i = floor(x), f = fract(x);
  f = f*f*(3.-2.*f);
  return mix(
    mix(mix(h(i),h(i+vec3(1,0,0)),f.x), mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x), f.y),
    mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x), mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x), f.y),
    f.z
  );
}
float fbm(vec3 p){
  float a=.5, s=0.;
  for(int i=0;i<4;i++){ s+=a*n3(p); p=p*2.03+vec3(1.7,9.2,3.1); a*=.5; }
  return s;
}

void main(){
  vec2 uv = (gl_FragCoord.xy - .5*res)/res.y;
  float rad = 0.34;
  float d = length(uv);
  float e = max(d - rad, 0.0);
  vec3 col = vec3(0.035, 0.04, 0.05);

  vec2 dir = uv / max(d, 1e-4);
  float rays = .78 + .44 * fbm(vec3(dir*2.4, evo*.45));
  float hal = exp(-e/(rad*.22)) * smoothstep(rad*.85, rad*.05, e);
  col += glow * gI * .55 * hal * rays;

  if (d < rad + 0.02) {
    float k = min(d / rad, 1.0);
    vec3 nrm = vec3(uv / rad, sqrt(max(1.0 - k*k, 0.0)));
    float cr = cos(rot), sr = sin(rot);
    vec3 n = vec3(nrm.x*cr + nrm.z*sr, nrm.y, -nrm.x*sr + nrm.z*cr);
    float sq = 1.0 / (1.0 + blur * 2.8);
    vec3 q = vec3(n.x * sq, n.y, n.z * sq);
    float w1 = fbm(q*freq + vec3(0.,0.,evo*.28));
    float w2 = fbm(q*freq*.9 + 7. - vec3(evo*.22,0.,0.));
    float v = fbm(q*freq*1.6 + warp*2.0*vec3(w1, w2, w1-w2));
    float s = smoothstep(.22, .78, v);
    vec3 c = mix(c0, c1, smoothstep(.0, .55, s));
    c = mix(c, c2, smoothstep(.5, 1.0, s));
    float mu = nrm.z;
    c *= mix(0.45, 1.0, pow(mu, 0.55));
    c += glow * pow(1.0 - mu, 2.5) * 0.45 * min(gI, 1.0);
    float a = smoothstep(1.0, 0.96, k);
    col = mix(col, c, a);
  }

  col = 1.0 - exp(-col * 1.15);
  gl_FragColor = vec4(pow(col, vec3(0.4545)), 1.0);
}
`;function l({stateKey:e}){let t=(0,r.useRef)(null),[n,l]=(0,r.useState)(!1),u=(0,r.useRef)(12),d=(0,r.useRef)(o[e]);return(0,r.useEffect)(()=>{d.current=o[e],u.current+=11},[e]),(0,r.useEffect)(()=>{let e=t.current;if(!e)return;let n=window.matchMedia(`(prefers-reduced-motion: reduce)`).matches,r=e.getContext(`webgl`,{antialias:!1,alpha:!0});if(!r){l(!0);return}let i=(e,t)=>{let n=r.createShader(e);return!n||(r.shaderSource(n,t),r.compileShader(n),!r.getShaderParameter(n,r.COMPILE_STATUS))?null:n},a=i(r.VERTEX_SHADER,s),o=i(r.FRAGMENT_SHADER,c),f=r.createProgram();if(!a||!o||!f){l(!0);return}if(r.attachShader(f,a),r.attachShader(f,o),r.linkProgram(f),!r.getProgramParameter(f,r.LINK_STATUS)){l(!0);return}r.useProgram(f);let p=r.createBuffer();r.bindBuffer(r.ARRAY_BUFFER,p),r.bufferData(r.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),r.STATIC_DRAW);let m=r.getAttribLocation(f,`a`);r.enableVertexAttribArray(m),r.vertexAttribPointer(m,2,r.FLOAT,!1,0,0);let h={res:r.getUniformLocation(f,`res`),t:r.getUniformLocation(f,`t`),evo:r.getUniformLocation(f,`evo`),rot:r.getUniformLocation(f,`rot`),blur:r.getUniformLocation(f,`blur`),freq:r.getUniformLocation(f,`freq`),warp:r.getUniformLocation(f,`warp`),gI:r.getUniformLocation(f,`gI`),c0:r.getUniformLocation(f,`c0`),c1:r.getUniformLocation(f,`c1`),c2:r.getUniformLocation(f,`c2`),glow:r.getUniformLocation(f,`glow`)},g=JSON.parse(JSON.stringify(d.current)),_=0,v=0,y=performance.now(),b=y,x=0,S=!1,C=()=>{let t=e.getBoundingClientRect(),n=Math.min(window.devicePixelRatio||1,1.5);e.width=Math.max(120,Math.floor(t.width*n)),e.height=Math.max(120,Math.floor(t.height*n)),r.viewport(0,0,e.width,e.height)},w=null,T=t=>{w=t.clientX,u.current+=8,e.setPointerCapture(t.pointerId)},E=e=>{if(w===null)return;let t=e.clientX-w;w=e.clientX,u.current+=t*.14},D=()=>{w=null},O=e=>{e.preventDefault(),l(!0)};C(),e.addEventListener(`pointerdown`,T),e.addEventListener(`pointermove`,E),e.addEventListener(`pointerup`,D),e.addEventListener(`pointercancel`,D),e.addEventListener(`webglcontextlost`,O),window.addEventListener(`resize`,C);let k=()=>{if(S)return;let t=performance.now(),i=Math.min(.05,Math.max(.001,(t-y)*.001));y=t;let a=(t-b)*.001,o=n?1:1-Math.exp(-i*10),s=d.current;for(let e=0;e<3;e++)g.c0[e]=g.c0[e]+(s.c0[e]-g.c0[e])*o,g.c1[e]=g.c1[e]+(s.c1[e]-g.c1[e])*o,g.c2[e]=g.c2[e]+(s.c2[e]-g.c2[e])*o,g.glow[e]=g.glow[e]+(s.glow[e]-g.glow[e])*o;g.gI+=(s.gI-g.gI)*o,g.freq+=(s.freq-g.freq)*o,g.warp+=(s.warp-g.warp)*o,g.boil+=(s.boil-g.boil)*o,u.current*=Math.exp(-i*3.8);let c=n?0:.25+u.current,l=Math.min(1.3,Math.abs(u.current)*.09);_+=c*i,v+=i*g.boil*(1+Math.abs(u.current)*.08),r.uniform2f(h.res,e.width,e.height),r.uniform1f(h.t,a),r.uniform1f(h.evo,v),r.uniform1f(h.rot,_),r.uniform1f(h.blur,l),r.uniform1f(h.freq,g.freq),r.uniform1f(h.warp,g.warp),r.uniform1f(h.gI,g.gI),r.uniform3fv(h.c0,g.c0),r.uniform3fv(h.c1,g.c1),r.uniform3fv(h.c2,g.c2),r.uniform3fv(h.glow,g.glow),r.drawArrays(r.TRIANGLES,0,3),n||(x=requestAnimationFrame(k))};return x=requestAnimationFrame(k),()=>{S=!0,cancelAnimationFrame(x),e.removeEventListener(`pointerdown`,T),e.removeEventListener(`pointermove`,E),e.removeEventListener(`pointerup`,D),e.removeEventListener(`pointercancel`,D),e.removeEventListener(`webglcontextlost`,O),window.removeEventListener(`resize`,C),r.deleteBuffer(p),r.deleteProgram(f),r.deleteShader(a),r.deleteShader(o)}},[]),n?(0,i.jsxDEV)(`div`,{className:`flex size-24 items-center justify-center rounded-full border border-[#36D67E]/40 bg-[#36D67E]/10 font-mono text-xs text-[#36D67E]`,children:`READY`},void 0,!1,{fileName:a,lineNumber:304,columnNumber:7},this):(0,i.jsxDEV)(`canvas`,{ref:t,title:`Drag to spin signal core`,"aria-label":`Interactive WebGL Iridium signal sphere. Drag to spin.`,className:`size-24 shrink-0 cursor-grab touch-none rounded-xl border border-white/10 active:cursor-grabbing sm:size-28`},void 0,!1,{fileName:a,lineNumber:311,columnNumber:5},this)}export{l as SunSignalOrb};