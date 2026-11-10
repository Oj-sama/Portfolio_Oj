import{t as e}from"./glsl-BQgYbVba.js";var t=`attribute vec2 aPos; void main(){ gl_Position = vec4(aPos, 0.0, 1.0); }`,n=`
precision highp float;
uniform vec2 uRes;
uniform float uTime, uCover, uReveal;
${e}
float embers(vec2 p, float t) {
  float acc = 0.0;
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    vec2 q = p * (7.0 + fi * 5.0) + vec2(fi * 7.1, -t * (1.1 + fi * 0.55));
    q.x += sin(q.y * 0.6 + fi * 2.0 + t * 0.7) * 0.5;
    vec2 id = floor(q), f = fract(q) - 0.5;
    float h = hash12(id + fi * 31.0);
    vec2 o = (hash22(id) - 0.5) * 0.6;
    acc += step(0.93, h) * smoothstep(0.1, 0.0, length(f - o)) * (0.55 + 0.45 * sin(t * 9.0 + h * 50.0));
  }
  return acc;
}
void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec2 p = vec2(uv.x * uRes.x / uRes.y, uv.y);
  float n = fbm(p * 2.0 + vec2(0.0, -uTime * 0.45));
  float front = uCover * 1.58 - 0.3;
  float d = front - (uv.y + (n - 0.5) * 0.44);
  float covered = smoothstep(-0.006, 0.012, d);
  float s1 = fbm(p * 2.4 + vec2(uTime * 0.05, -uTime * 0.24));
  float s2 = fbm3(p * 5.0 - vec2(uTime * 0.12, uTime * 0.33));
  vec3 smoke = mix(vec3(0.07, 0.05, 0.05), vec3(0.2, 0.13, 0.1), s1) + vec3(0.05, 0.03, 0.045) * s2;
  smoke += vec3(0.62, 0.2, 0.05) * pow(1.0 - uv.y, 2.4) * 0.6 * (1.0 - uReveal * 0.85);
  float rq = (d - 0.012) / 0.017;
  float rim = exp(-rq * rq) * (1.0 - uReveal);
  vec3 edge = vec3(1.0, 0.42, 0.07) * rim * 1.6 + vec3(1.0, 0.86, 0.5) * pow(rim, 5.0);
  float charBand = smoothstep(0.08, 0.0, -d) * (1.0 - covered) * (1.0 - uReveal);
  float rn = fbm(p * 2.2 + vec2(3.7, -uTime * 0.3));
  float cleared = smoothstep(rn - 0.12, rn + 0.12, uReveal * 1.38 - (1.0 - uv.y) * 0.34);
  float alpha = covered * (1.0 - cleared);
  float em = embers(p, uTime) * (covered * 0.7 + rim * 1.5) * (1.0 - uReveal * 0.7);
  vec3 col = smoke * alpha + edge + vec3(1.0, 0.55, 0.15) * em;
  float a = clamp(alpha + charBand * 0.9 + rim * 0.9 + em * 0.5, 0.0, 1.0);
  gl_FragColor = vec4(col, a);
}`,r=null;function i(e){let r=document.createElement(`div`);r.className=`eco-tx`;let i=document.createElement(`canvas`);r.appendChild(i),e.appendChild(r);let a=i.getContext(`webgl`,{premultipliedAlpha:!0,antialias:!1,alpha:!0}),o={wrap:r,canvas:i,gl:a,cover:0,reveal:0,raf:0,start:performance.now()},s=Math.min(window.devicePixelRatio||1,1.5)*.6;if(i.width=Math.max(2,Math.round(window.innerWidth*s)),i.height=Math.max(2,Math.round(window.innerHeight*s)),a){let e=(e,t)=>{let n=a.createShader(e);return a.shaderSource(n,t),a.compileShader(n),n},r=a.createProgram();if(a.attachShader(r,e(a.VERTEX_SHADER,t)),a.attachShader(r,e(a.FRAGMENT_SHADER,n)),a.linkProgram(r),!a.getProgramParameter(r,a.LINK_STATUS))o.gl=null;else{a.useProgram(r);let e=a.createBuffer();a.bindBuffer(a.ARRAY_BUFFER,e),a.bufferData(a.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),a.STATIC_DRAW);let t=a.getAttribLocation(r,`aPos`);a.enableVertexAttribArray(t),a.vertexAttribPointer(t,2,a.FLOAT,!1,0,0),o.u={res:a.getUniformLocation(r,`uRes`),time:a.getUniformLocation(r,`uTime`),cover:a.getUniformLocation(r,`uCover`),reveal:a.getUniformLocation(r,`uReveal`)},a.viewport(0,0,i.width,i.height)}}o.gl||(i.remove(),o.panel=document.createElement(`div`),o.panel.style.cssText=`position:absolute;inset:0;background:linear-gradient(0deg,#4a2010 0%,#1e1612 40%,#140f0d 100%);box-shadow:0 -6px 24px 4px rgba(255,120,40,.85);transform:translateY(102%)`,r.appendChild(o.panel));let c=()=>{if(o.raf=requestAnimationFrame(c),o.gl){let e=o.gl;e.uniform2f(o.u.res,i.width,i.height),e.uniform1f(o.u.time,(performance.now()-o.start)/1e3),e.uniform1f(o.u.cover,o.cover),e.uniform1f(o.u.reveal,o.reveal),e.clearColor(0,0,0,0),e.clear(e.COLOR_BUFFER_BIT),e.drawArrays(e.TRIANGLES,0,3)}else o.panel&&(o.panel.style.transform=`translateY(${(1-o.cover)*102-o.reveal*102}%)`)};return c(),o}function a(e){e.sound?.custom((e,t)=>{let n=e.currentTime;for(let r=0;r<14;r++){let r=n+Math.random()*.9,i=.006+Math.random()*.02,a=e.createBuffer(1,Math.max(1,Math.floor(e.sampleRate*i)),e.sampleRate),o=a.getChannelData(0);for(let e=0;e<o.length;e++)o[e]=(Math.random()*2-1)*(1-e/o.length);let s=e.createBufferSource(),c=e.createBiquadFilter(),l=e.createGain();s.buffer=a,c.type=`highpass`,c.frequency.value=900+Math.random()*2500,l.gain.value=.15+Math.random()*.25,s.connect(c).connect(l).connect(t),s.start(r)}})}async function o(e){let{gsap:t,layer:n,app:o}=e;r?.wrap.remove(),r=i(n);let s=document.createElement(`p`);s.className=`eco-tx-title`,s.textContent=e.toTitle||`Eco Rescue`;let c=document.createElement(`p`);c.className=`eco-tx-sub`,c.textContent=e.project?`World ${String(e.project.index+1).padStart(2,`0`)} · survive, scavenge, craft`:`survive, scavenge, craft`,r.wrap.append(s,c),r.title=s,r.sub=c,a(o);let l=r,u=t.timeline();u.to(l,{cover:1,duration:.95,ease:`power2.in`},0),u.fromTo([s,c],{autoAlpha:0,y:22,scale:.97},{autoAlpha:1,y:0,scale:1,duration:.32,ease:`power3.out`,stagger:.06},.72),await u}async function s(e){let{gsap:t}=e,n=r;if(!n)return;let i=t.timeline();i.to([n.title,n.sub],{autoAlpha:0,y:-28,duration:.35,ease:`power2.in`,stagger:.05},0),i.to(n,{reveal:1,duration:1.05,ease:`power2.out`},.12),await i,cancelAnimationFrame(n.raf),n.gl?.getExtension(`WEBGL_lose_context`)?.loseContext(),n.wrap.remove(),r===n&&(r=null)}export{o as cover,s as reveal};