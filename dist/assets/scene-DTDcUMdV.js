import{t as e}from"./glsl-BQgYbVba.js";import{t}from"./BufferGeometryUtils-B7tLG3_J.js";import{t as n}from"./SkeletonUtils-CHxfGqZJ.js";import{a as r,t as i}from"./bank-B_NTTRVi.js";function a(t,n){let r={uTime:{value:0},uFlash:n.uFlash,uNight:{value:0},uZenith:{value:new t.Color(`#0c1130`)},uZenithNight:{value:new t.Color(`#05070f`)},uMid:{value:new t.Color(`#2a2448`)},uHorizon:{value:new t.Color(`#5e3446`)},uHorizonNight:{value:new t.Color(`#1a1428`)},uGlow:{value:new t.Color(`#d9642c`)},uLava:{value:new t.Color(`#ff4a1c`)},uGlowDir:{value:new t.Vector3(.45,0,-1).normalize()},uVolcanoDir:{value:new t.Vector3(.3,0,-1).normalize()}},i=new t.ShaderMaterial({uniforms:r,side:t.BackSide,depthWrite:!1,depthTest:!1,vertexShader:`
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        gl_Position = p.xyww;
      }`,fragmentShader:`
      precision highp float;
      varying vec3 vDir;
      uniform float uTime, uNight, uFlash;
      uniform vec3 uZenith, uZenithNight, uMid, uHorizon, uHorizonNight, uGlow, uLava, uGlowDir, uVolcanoDir;
      ${e}
      float star(vec2 g, float scale, float density, float t) {
        vec2 q = g * scale;
        vec2 id = floor(q), f = fract(q) - 0.5;
        float h = hash12(id);
        if (h < density) return 0.0;
        vec2 o = (hash22(id) - 0.5) * 0.7;
        float d = length(f - o);
        float tw = 0.65 + 0.35 * sin(t * (1.5 + h * 3.0) + h * 40.0);
        float size = mix(0.035, 0.09, fract(h * 17.0));
        return smoothstep(size, 0.0, d) * tw * (0.35 + 0.65 * fract(h * 91.0));
      }
      void main() {
        vec3 d = normalize(vDir);
        float h = d.y;
        vec3 zen = mix(uZenith, uZenithNight, uNight);
        vec3 hor = mix(uHorizon, uHorizonNight, uNight);
        vec3 mid = mix(uMid, uZenithNight * 1.6, uNight * 0.8);
        float t1 = smoothstep(-0.02, 0.22, h);
        float t2 = smoothstep(0.18, 0.75, h);
        vec3 col = mix(hor, mid, t1);
        col = mix(col, zen, t2);
        vec3 flat_ = normalize(vec3(d.x, 0.0, d.z) + 1e-4);
        float az = max(dot(flat_, uGlowDir), 0.0);
        float glow = pow(az, 5.0) * exp(-max(h, 0.0) * 7.0) * (1.0 - uNight * 0.75);
        col += uGlow * glow * 0.85;
        float vaz = max(dot(flat_, uVolcanoDir), 0.0);
        col += uLava * pow(vaz, 40.0) * exp(-max(h, 0.0) * 14.0) * 0.35 * (1.0 + uFlash * 2.5);
        col += uLava * pow(vaz, 9.0) * exp(-max(h, 0.0) * 4.5) * 0.22 * uFlash;
        // haze band near the horizon
        col += hor * 0.25 * exp(-abs(h) * 30.0);
        // stars, more of them as night falls
        vec2 g = vec2(atan(d.z, d.x), asin(clamp(h, -1.0, 1.0)));
        float s = star(g, 48.0, 0.86, uTime) + star(g + 3.1, 95.0, 0.9, uTime * 1.3) * 0.7;
        float starVis = smoothstep(0.06, 0.35, h) * (0.45 + 0.55 * uNight);
        col += vec3(1.0, 0.95, 0.88) * s * starVis;
        // a shooting star every ~11 s
        float cycle = floor(uTime / 11.0);
        float ph = fract(uTime / 11.0);
        if (ph < 0.09) {
          float r = hash12(vec2(cycle, 7.0));
          vec2 a = vec2(mix(-2.6, -0.6, r), mix(0.55, 0.85, fract(r * 13.0)));
          vec2 b = a + vec2(0.55, -0.22);
          vec2 headp = mix(a, b, ph / 0.09);
          vec2 pa = g - a, ba = headp - a;
          float k = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
          float dist = length(pa - ba * k);
          float trail = smoothstep(0.004, 0.0, dist) * k * k;
          col += vec3(1.0, 0.92, 0.8) * trail * (1.0 - ph / 0.09) * 1.6;
        }
        gl_FragColor = vec4(col, 1.0);
      }`}),a=new t.Mesh(new t.SphereGeometry(500,48,24),i);return a.renderOrder=-100,a.frustumCulled=!1,{mesh:a,uniforms:r}}var o=`
  float gustAt(vec2 xz) {
    float w = 0.5 + 0.5 * sin(xz.x * 0.16 + xz.y * 0.05 - uTime * 1.05 + sin(xz.y * 0.11 + uTime * 0.3) * 1.2);
    return w * w * w * w * w * w * uGust;
  }
`;function s(e){let t=.5+.5*Math.sin(e*.23+Math.sin(e*.071)*2.2);return .2+.8*t*t*t}function c(e,t,n,r){return(.5+.5*Math.sin(e*.16+t*.05-n*1.05+Math.sin(t*.11+n*.3)*1.2))**6*r}var l=`
  vec3 fireLight(vec3 world) {
    float d = length(world - uFireLight);
    return uFireColor * (uFireStrength * 2.8 / (1.0 + d * d * 0.42));
  }
`,u=`varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;function d(t,n,{quality:r,isMobile:i}){let a=new t.Group,s=new t.ShaderMaterial({uniforms:{...n,uGrassA:{value:new t.Color(`#283120`)},uGrassB:{value:new t.Color(`#373622`)},uDirt:{value:new t.Color(`#4d392a`)},uSand:{value:new t.Color(`#4a3c34`)}},vertexShader:`
      varying vec3 vWorld;
      void main() { vec4 w = modelMatrix * vec4(position, 1.0); vWorld = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,fragmentShader:`
      precision highp float;
      varying vec3 vWorld;
      uniform float uTime, uNight, uFireStrength;
      uniform vec3 uFirePos, uFireLight, uFireColor, uFog, uMoon, uGrassA, uGrassB, uDirt, uSand;
      ${e}
      ${l}
      void main() {
        vec2 p = vWorld.xz;
        float n = fbm3(p * 0.16);
        float n2 = noise(p * 1.6);
        vec3 base = mix(uGrassA, uGrassB, smoothstep(0.3, 0.75, n));
        float camp = smoothstep(3.6, 0.8, length(p - uFirePos.xz) + (n2 - 0.5) * 1.2);
        base = mix(base, uDirt, camp * 0.9);
        base = mix(base, uSand, smoothstep(-30.0, -80.0, p.y) * 0.5);
        base *= 0.85 + 0.3 * n2;
        vec3 lit = base * (uMoon * (0.36 - uNight * 0.1) + fireLight(vWorld));
        float dist = length(vWorld - cameraPosition);
        float fog = 1.0 - exp(-pow(dist * 0.017, 2.0));
        gl_FragColor = vec4(mix(lit, uFog * (1.0 - uNight * 0.4), fog), 1.0);
      }`}),c=new t.Mesh(new t.PlaneGeometry(420,260,1,1),s);c.rotation.x=-Math.PI/2,c.position.set(0,0,-100),a.add(c);let u=r=>new t.ShaderMaterial({transparent:!0,depthWrite:!1,uniforms:{...n,uSeed:{value:r.seed},uHeight:{value:r.height},uFreq:{value:r.freq},uTop:{value:new t.Color(r.top)},uBottom:{value:new t.Color(r.bottom)},uRim:{value:new t.Color(r.rim)},uHaze:{value:r.haze},uWarm:{value:new t.Color(`#c0452a`)},uWarmX:{value:30}},vertexShader:`
      varying vec3 vWorld;
      void main() { vec4 w = modelMatrix * vec4(position, 1.0); vWorld = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,fragmentShader:`
      precision highp float;
      varying vec3 vWorld;
      uniform float uSeed, uHeight, uFreq, uHaze, uNight, uWarmX, uFlash;
      uniform vec3 uTop, uBottom, uRim, uFog, uWarm;
      ${e}
      float ridged(float x, float f, float s) { return 1.0 - abs(noise(vec2(x * f + s, s * 1.37)) * 2.0 - 1.0); }
      float heightAt(float x) {
        float base = fbm3(vec2(x * uFreq * 0.5 + uSeed, uSeed));
        float r1 = pow(ridged(x, uFreq * 1.9, uSeed * 3.1), 2.2);
        float r2 = pow(ridged(x, uFreq * 4.7, uSeed * 5.3), 1.6);
        return uHeight * (0.18 + base * 0.45 + r1 * 0.45 + r2 * 0.12);
      }
      void main() {
        float x = vWorld.x;
        float h = heightAt(x);
        float y = vWorld.y + 1.0;
        float aa = fwidth(y) * 1.2;
        float alpha = smoothstep(h + aa, h - aa, y);
        if (alpha <= 0.002) discard;
        float slope = heightAt(x + 0.6) - heightAt(x - 0.6);
        float side = clamp(slope * 0.6 + 0.5, 0.0, 1.0);
        float t = clamp(y / max(h, 0.001), 0.0, 1.0);
        vec3 col = mix(uBottom, uTop, t * (0.55 + 0.45 * side));
        col += uRim * smoothstep(h - 0.35, h, y) * 0.35 * (1.0 - uNight * 0.6);
        // the volcano's red glow on nearby slopes, stronger while it erupts
        col += uWarm * (0.22 + uFlash * 0.55) * exp(-abs(x - uWarmX) * 0.035) * t * (1.0 - side) * (1.0 - uNight * 0.3);
        col *= 0.92 + 0.16 * fbm3(vec2(x * 0.09, y * 0.15) + uSeed);
        col = mix(col, uFog * (1.0 - uNight * 0.4), uHaze);
        gl_FragColor = vec4(col, alpha);
      }`}),d=[{z:-190,height:34,freq:.016,top:`#4e5683`,bottom:`#2b3150`,rim:`#9aa6d8`,haze:.5,seed:3.1},{z:-122,height:21,freq:.03,top:`#3f4a74`,bottom:`#1b2034`,rim:`#8a9ad0`,haze:.22,seed:8.4},{z:-66,height:8.5,freq:.07,top:`#22283a`,bottom:`#11141d`,rim:`#2e2a3a`,haze:.08,seed:1.9}].map((e,n)=>{let r=new t.Mesh(new t.PlaneGeometry(1,1),u(e));return r.userData=e,r.renderOrder=[-52,-49,-45][n],a.add(r),r}),g=Math.round((i?1e3:3e3)*Math.max(.5,r)),_=new t.BufferGeometry;_.setAttribute(`position`,new t.Float32BufferAttribute([-.5,0,0,.5,0,0,-.32,.5,0,.32,.5,0,0,1,0],3)),_.setIndex([0,1,2,2,1,3,2,3,4]);let v=new t.InstancedBufferGeometry;v.index=_.index,v.setAttribute(`position`,_.getAttribute(`position`));let y=new Float32Array(g*3),b=new Float32Array(g),x=new Float32Array(g),S=new Float32Array(g);v.setAttribute(`aOffset`,new t.InstancedBufferAttribute(y,3)),v.setAttribute(`aScale`,new t.InstancedBufferAttribute(b,1)),v.setAttribute(`aRot`,new t.InstancedBufferAttribute(x,1)),v.setAttribute(`aPhase`,new t.InstancedBufferAttribute(S,1)),v.instanceCount=g;let C=new t.ShaderMaterial({side:t.DoubleSide,uniforms:{...n,uBase:{value:new t.Color(`#121a0e`)},uTip:{value:new t.Color(`#5c652e`)}},vertexShader:`
      attribute vec3 aOffset; attribute float aScale; attribute float aRot; attribute float aPhase;
      uniform float uTime, uFireStrength, uGust; uniform vec2 uWind; uniform vec3 uFireLight, uFireColor, uMoon;
      varying float vH; varying vec3 vLight; varying float vDist; varying float vGust;
      ${l}
      ${o}
      void main() {
        float h = position.y;
        vec3 p = vec3(position.x * 0.07 * aScale, position.y * aScale, 0.0);
        float c = cos(aRot), s = sin(aRot);
        p = vec3(p.x * c, p.y, p.x * s);
        float g = gustAt(aOffset.xz);
        float sway = sin(uTime * 1.6 + aPhase + aOffset.x * 0.35) * 0.1 + sin(uTime * 3.1 + aPhase * 2.0) * 0.03;
        sway += uWind.x * 0.22 + g * 0.75 + sin(uTime * 7.0 + aPhase) * 0.04 * g;
        p.x += sway * h * h * aScale;
        p.y -= abs(sway) * 0.18 * h * h * aScale;
        p.z += sway * 0.25 * h * h * aScale;
        vec3 world = aOffset + p;
        vH = h;
        vGust = g;
        vLight = uMoon * 0.45 + fireLight(world) * 1.2;
        vec4 mv = viewMatrix * vec4(world, 1.0);
        vDist = -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,fragmentShader:`
      varying float vH; varying vec3 vLight; varying float vDist; varying float vGust;
      uniform vec3 uBase, uTip, uFog; uniform float uNight;
      void main() {
        vec3 col = mix(uBase, uTip, vH) * vLight;
        col += uTip * vLight * vGust * vH * 0.35;
        float fog = 1.0 - exp(-pow(vDist * 0.017, 2.0));
        gl_FragColor = vec4(mix(col, uFog * (1.0 - uNight * 0.4), fog), 1.0);
      }`}),w=new t.Mesh(v,C);w.frustumCulled=!1,a.add(w);let T=h(7),E=p(t,T),D=new t.MeshLambertMaterial({vertexColors:!0,flatShading:!0});D.onBeforeCompile=e=>{e.uniforms.uTime=n.uTime,e.uniforms.uGust=n.uGust,e.uniforms.uWind=n.uWind,e.vertexShader=e.vertexShader.replace(`#include <common>`,`#include <common>\nuniform float uTime; uniform float uGust; uniform vec2 uWind;\n${o}`).replace(`#include <begin_vertex>`,`#include <begin_vertex>
        #ifdef USE_INSTANCING
          vec3 ip = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
        #else
          vec3 ip = vec3(0.0);
        #endif
        float hh = max(position.y - 0.45, 0.0);
        float sway = sin(uTime * 0.85 + ip.x * 0.37 + ip.z * 0.21) * 0.03 + gustAt(ip.xz) * 0.11 + uWind.x * 0.02
                   + sin(uTime * 2.3 + ip.x) * 0.012 * gustAt(ip.xz);
        transformed.x += sway * hh * hh;
        transformed.z += sway * 0.3 * hh * hh * sin(ip.x * 1.7);`)};let O=[];for(let e=0;e<(i?34:64);e++)O.push({x:(T()*2-1)*78,z:-26-T()*24,s:2+T()*2.2,r:T()*6.28});for(let e=0;e<(i?8:16);e++){let e=(T()*2-1)*30;Math.abs(e-6)<8&&(e+=e<6?-8:8),O.push({x:e,z:-11-T()*10,s:1.5+T()*1.3,r:T()*6.28})}O.push({frame:-.97,z:-4.5,s:2.6,r:.4},{frame:-1.12,z:-7.5,s:2.2,r:1.2},{frame:1.02,z:-6,s:2.5,r:2.1});let k=new t.InstancedMesh(E,D,O.length);k.frustumCulled=!1,a.add(k);let A=new t.Group,j=new t.MeshLambertMaterial({color:`#4a3020`}),M=new t.Mesh(new t.BoxGeometry(1.6,.5,.9),j);M.position.y=.65;let N=new t.Mesh(new t.CylinderGeometry(.55,.55,1.6,12,1,!0,0,Math.PI),new t.MeshLambertMaterial({color:`#7a5a3a`,side:t.DoubleSide}));N.rotation.z=Math.PI/2,N.position.y=.9;let P=new t.TorusGeometry(.32,.06,6,14),F=new t.Mesh(P,j);F.position.set(-.45,.32,.48);let I=F.clone();I.position.z=-.48;let L=new t.Mesh(new t.CylinderGeometry(.03,.03,1.5,6),j);L.position.set(.95,.95,.3);let R=new t.Mesh(new t.PlaneGeometry(2.4,2.4),f(t,n,`#ffb24a`,40,1.4));R.position.set(.95,1.72,.32),A.add(M,N,F,I,L,R);let z=new t.PointLight(`#ffa24a`,3,0,2);z.position.set(.95,1.7,.6),A.add(z),a.add(A);let B=new t.Matrix4,V=new t.Quaternion,H=new t.Vector3,U=new t.Vector3,ee=new t.Vector3(0,1,0);function W(e){O.forEach((t,n)=>{let r=t.frame?t.frame*m(e,e.position.z-t.z):t.x;U.set(r,-.05,t.z),V.setFromAxisAngle(ee,t.r),H.setScalar(t.s),k.setMatrixAt(n,B.compose(U,V,H))}),k.instanceMatrix.needsUpdate=!0}function G(e,t){let n=h(21);for(let r=0;r<g;r++){let i,a,o=0;do a=7.8-n()**.8*16.5,i=(n()*2-1)*(m(e,e.position.z-a)+1.2),o++;while(Math.hypot(i-t.x,a-t.z)<1.15+(n()<.75?1.3:0)&&o<8);y[r*3]=i,y[r*3+1]=-.02,y[r*3+2]=a,b[r]=(.26+n()*.42)*(a>3?1.15:1),x[r]=n()*6.28,S[r]=n()*6.28}[`aOffset`,`aScale`,`aRot`,`aPhase`].forEach(e=>{v.getAttribute(e).needsUpdate=!0})}function K(e,t,n){let r=e.aspect<1;d.forEach(t=>{let r=t.userData,i=m(e,e.position.z-r.z)*3+60,a=r.height*1.15+4;t.scale.set(i,a,1),t.position.set(0,-1+a/2,r.z),t.material.uniforms.uWarmX.value=n});let i=-6.5,a=e.position.z-i;A.position.set(m(e,a)*(r?.62:.8),0,i),A.rotation.y=-.6,W(e),G(e,t)}return{group:a,ground:c,cart:A,cartLight:z,lanternGlow:R,layout:K,update(e){z.intensity=3+Math.sin(e*2.3)*.15}}}function f(e,t,n,r,i,a=``){return new e.ShaderMaterial({transparent:!0,depthWrite:!1,blending:e.AdditiveBlending,uniforms:{...t,uColor:{value:new e.Color(n)},uBoost:{value:0}},vertexShader:u,fragmentShader:`
      varying vec2 vUv; uniform float uTime, uBoost; uniform vec3 uColor;
      void main(){
        vec2 c = vUv - 0.5;
        float r2 = dot(c, c);
        float win = smoothstep(0.0, 0.18, vUv.x) * smoothstep(1.0, 0.82, vUv.x) * smoothstep(0.0, 0.18, vUv.y) * smoothstep(1.0, 0.82, vUv.y);
        float pulse = 0.88 + 0.12 * sin(uTime * 0.6) * sin(uTime * 0.37 + 1.0);
        float g = exp(-r2 * ${r.toFixed(1)}) * ${i.toFixed(2)} * win * pulse * (1.0 + uBoost);
        ${a}
        gl_FragColor = vec4(uColor * g, 1.0);
      }`})}function p(e,n){let r=[],i=(t,r,i=0)=>{let a=new e.Color(r),o=t.attributes.position.count,s=new Float32Array(o*3);for(let e=0;e<o;e++){let t=1-i/2+n()*i;s[e*3]=a.r*t,s[e*3+1]=a.g*t,s[e*3+2]=a.b*t}return t.setAttribute(`color`,new e.BufferAttribute(s,3)),t},a=new e.CylinderGeometry(.06,.1,.7,6).toNonIndexed();a.translate(0,.35,0),r.push(i(a,`#3b2618`,.2));for(let t=0;t<4;t++){let a=.68-t*.14,o=.78-t*.1,s=new e.ConeGeometry(a,o,7,1).toNonIndexed(),c=s.attributes.position;for(let e=0;e<c.count;e++)c.getY(e)<o/2-.01&&(c.setX(e,c.getX(e)*(.85+n()*.3)),c.setZ(e,c.getZ(e)*(.85+n()*.3)),c.setY(e,c.getY(e)-n()*.06));s.translate(0,.55+t*.38+o/2,0),r.push(i(s,t%2?`#1d3a31`:`#22433a`,.25))}let o=t(r,!1);return o.computeVertexNormals(),o}function m(e,t){return Math.tan(e.fov*Math.PI/360)*t*e.aspect}function h(e){let t=e>>>0;return()=>{t|=0,t=t+1831565813|0;let e=Math.imul(t^t>>>15,1|t);return e=e+Math.imul(e^e>>>7,61|e)^e,((e^e>>>14)>>>0)/4294967296}}var g=`varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,_=e=>{let t=Math.min(1,Math.max(0,e));return t*t*(3-2*t)};function v(t,n,{quality:r,isMobile:i}){let a=new t.Group,o=h(31),s={start:-1e3,big:0},c={uStart:{value:-1e3},uBig:{value:0}},l=0,u=100,d=42,p=38,v=-150,y=new t.ShaderMaterial({transparent:!0,depthWrite:!1,uniforms:{...n,uRock:{value:new t.Color(`#2a2330`)},uRockHi:{value:new t.Color(`#4d3f4f`)},uLava:{value:new t.Color(`#ff4416`)},uLavaHot:{value:new t.Color(`#ffb347`)}},vertexShader:g,fragmentShader:`
      precision highp float;
      varying vec2 vUv;
      uniform float uTime, uNight, uLavaBoost, uFlash;
      uniform vec3 uRock, uRockHi, uLava, uLavaHot, uFog;
      ${e}
      void main() {
        float u = vUv.x * 2.0 - 1.0;
        float v = vUv.y;
        float rough = (fbm(vec2(v * 9.0, 2.3)) - 0.5) * 0.08 + (noise(vec2(v * 40.0, 1.0)) - 0.5) * 0.02;
        float halfW = mix(1.0, 0.15, pow(clamp(v / 0.93, 0.0, 1.0), 0.8)) + rough;
        float top = 0.93 + (noise(vec2(u * 14.0, 1.0)) - 0.5) * 0.025;
        float aa = fwidth(u) * 1.5;
        float alpha = smoothstep(halfW + aa, halfW - aa, abs(u)) * smoothstep(top + 0.006, top - 0.006, v);
        if (alpha <= 0.002) discard;
        float lightSide = smoothstep(0.7, -0.7, u);
        vec3 col = mix(uRock, uRockHi, lightSide * smoothstep(0.0, 0.9, v) * 0.75);
        col *= 0.75 + 0.4 * fbm3(vec2(u * 7.0, v * 12.0));
        col *= 0.85 + 0.15 * smoothstep(0.3, 0.7, noise(vec2(u * 18.0 / (0.3 + v), v * 3.0)));
        float pulse = 0.78 + 0.22 * sin(uTime * 0.7);
        float lava = 0.0;
        for (int i = 0; i < 5; i++) {
          float fi = float(i);
          float gate = i < 3 ? 1.0 : smoothstep(0.05, 0.6, uLavaBoost);
          float cx = (fbm3(vec2(v * 2.4 + fi * 3.7, fi)) - 0.5) * 0.9 * (1.0 - v) + (fi - 2.0) * 0.1 * (1.0 - v);
          float w = (0.014 + 0.018 * (1.0 - v)) * (1.0 + uLavaBoost * 0.5);
          float reach = mix(0.38 + fi * 0.1, 0.12 + fi * 0.06, uLavaBoost);
          float ch = smoothstep(w, 0.0, abs(u - cx)) * smoothstep(reach, 0.92, v) * gate;
          lava += ch * (0.55 + 0.45 * noise(vec2(v * 30.0 - uTime * (0.5 + uLavaBoost), fi * 5.0)));
        }
        float cq = (v - 0.93) / 0.045;
        float crater = exp(-cq * cq) * smoothstep(0.24, 0.0, abs(u)) * 1.5;
        vec3 lavaCol = mix(uLava, uLavaHot, clamp(crater * 0.8 + uLavaBoost * 0.3, 0.0, 1.0));
        col += lavaCol * (lava * (0.85 + uLavaBoost * 1.6) * pulse + crater * pulse * (1.0 + uFlash * 1.6));
        // the whole cone warms during an eruption
        col += uLava * 0.08 * uFlash * smoothstep(0.2, 0.95, v);
        col = mix(col, uFog * (1.0 - uNight * 0.4), 0.14);
        gl_FragColor = vec4(col, alpha);
      }`}),b=new t.Mesh(new t.PlaneGeometry(1,1),y);b.renderOrder=-50,a.add(b);let x=new t.Mesh(new t.PlaneGeometry(1,1),f(t,n,`#ff4a1a`,18,.42));x.renderOrder=-48,a.add(x);let S=new t.ShaderMaterial({transparent:!0,depthWrite:!1,uniforms:{...n,uLit:{value:new t.Color(`#b8583a`)},uMidSmoke:{value:new t.Color(`#5a4a58`)},uDark:{value:new t.Color(`#403f52`)}},vertexShader:g,fragmentShader:`
      precision highp float;
      varying vec2 vUv;
      uniform float uTime, uNight, uAsh, uGust;
      uniform vec2 uWind;
      uniform vec3 uLit, uMidSmoke, uDark;
      ${e}
      void main() {
        float y = vUv.y;
        float bend = (0.26 + uWind.x * 0.05 + uGust * 0.06) * y * y + sin(y * 3.0 + uTime * 0.05) * 0.03 * y;
        float x = vUv.x - 0.32 - bend;
        float width = mix(0.035, 0.3, pow(y, 0.6)) * (1.0 + uAsh * 0.45);
        float n = fbm(vec2(x * 2.4 / (width + 0.12), y * 3.0 - uTime * (0.07 + uAsh * 0.08)));
        float n2 = fbm3(vec2(x * 6.0 + 3.0, y * 5.0 - uTime * 0.12));
        float body = smoothstep(width, width * 0.1, abs(x + (n - 0.5) * width * 1.4));
        float dens = body * smoothstep(0.0, 0.04, y) * smoothstep(1.0, 0.45 - uAsh * 0.2, y) * (0.4 + 0.8 * n2);
        vec3 col = mix(uLit * (1.0 + uAsh * 0.6), uMidSmoke, smoothstep(0.0, 0.3 + uAsh * 0.15, y));
        col = mix(col, uDark * (1.0 - uAsh * 0.35), smoothstep(0.3, 0.85, y));
        col *= 0.75 + 0.5 * n;
        float edge = smoothstep(0.0, 0.08, vUv.x) * smoothstep(1.0, 0.92, vUv.x);
        gl_FragColor = vec4(col * (1.0 - uNight * 0.25), min(1.0, dens * (0.95 + uAsh * 0.5)) * edge);
      }`}),C=new t.Mesh(new t.PlaneGeometry(1,1),S);C.renderOrder=-47,a.add(C);let w=new t.ShaderMaterial({transparent:!0,depthWrite:!1,uniforms:{...n,...c,uAshDark:{value:new t.Color(`#5d5360`)},uAshMid:{value:new t.Color(`#8a6a62`)},uAshLit:{value:new t.Color(`#e0703e`)}},vertexShader:g,fragmentShader:`
      precision highp float;
      varying vec2 vUv;
      uniform float uTime, uStart, uBig, uNight;
      uniform vec2 uWind;
      uniform vec3 uAshDark, uAshMid, uAshLit;
      ${e}
      void main() {
        float a = uTime - uStart;
        if (a < 0.0 || a > 30.0) discard;
        float grow = smoothstep(0.0, 3.0 + uBig * 1.6, a) * (0.72 + uBig * 0.28);
        float fade = 1.0 - smoothstep(7.0 + uBig * 3.0, 20.0 + uBig * 7.0, a);
        float y = vUv.y / max(grow, 0.02);
        if (y > 1.2) discard;
        float drift = (0.1 + uWind.x * 0.04) * vUv.y * vUv.y * smoothstep(2.0, 12.0, a);
        float x = vUv.x - 0.5 - drift;
        float young = smoothstep(0.0, 0.72 + uBig * 0.28, grow);
        float head = smoothstep(0.55, 0.9, y) * (1.0 - smoothstep(0.92, 1.15, y)) * smoothstep(0.35, 0.85, young);
        float w = (mix(0.045, 0.15, y) + head * (0.17 + uBig * 0.1)) * mix(0.3, 1.0, young);
        float n = fbm(vec2(x * 4.0, vUv.y * 3.0 - a * 0.25) + vec2(uStart * 0.37));
        float body = smoothstep(w, w * 0.2, abs(x + (n - 0.5) * w * 1.2)) * smoothstep(1.15, 0.8, y + (n - 0.5) * 0.25);
        float dens = body * fade * (0.6 + 0.6 * n) * smoothstep(0.0, 0.035, vUv.y);
        vec3 col = mix(uAshLit, uAshMid, smoothstep(0.0, 0.22, vUv.y));
        col = mix(col, uAshDark, smoothstep(0.25, 0.8, vUv.y));
        col *= 0.7 + 0.6 * n;
        col += uAshLit * 0.35 * (1.0 - smoothstep(0.0, 6.0, a)) * (1.0 - smoothstep(0.0, 0.6, vUv.y));
        gl_FragColor = vec4(col * (1.0 - uNight * 0.2), min(1.0, dens * 1.05));
      }`}),T=new t.Mesh(new t.PlaneGeometry(1,1),w);T.renderOrder=-46,a.add(T);let E=Math.round((i?90:220)*Math.max(.5,r)),D=E+Math.round((i?20:48)*Math.max(.5,r))*3,O=new Float32Array(D*4),k=new Float32Array(D),A=new Float32Array(D);for(let e=0;e<D;e++){let t=e>=E,n=t?Math.floor((e-E)/3):e,r=h(t?1e3+n:7+e);O.set([r(),r(),r(),r()],e*4),k[e]=+!!t,A[e]=t?(e-E)%3:0}let j=new t.BufferGeometry;j.setAttribute(`position`,new t.BufferAttribute(new Float32Array(D*3),3)),j.setAttribute(`aSeed`,new t.BufferAttribute(O,4)),j.setAttribute(`aKind`,new t.BufferAttribute(k,1)),j.setAttribute(`aTrail`,new t.BufferAttribute(A,1));let M=new t.ShaderMaterial({transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,uniforms:{...n,...c,uCrater:{value:new t.Vector3},uVW:{value:100},uVH:{value:42},uPx:{value:1},uHot:{value:new t.Color(`#fff0b0`)},uWarm:{value:new t.Color(`#ff7a1c`)},uCool:{value:new t.Color(`#8a1606`)}},vertexShader:`
      attribute vec4 aSeed; attribute float aKind; attribute float aTrail;
      uniform float uTime, uStart, uBig, uVW, uVH, uPx;
      uniform vec3 uCrater;
      varying float vHeat; varying float vAlpha;
      void main() {
        float a = uTime - uStart;
        float bomb = step(0.5, aKind);
        float second = bomb * step(0.5, uBig) * step(0.55, aSeed.w);
        float delay = mix(aSeed.x * (2.6 + uBig * 1.2), aSeed.x * 0.6 + second * 1.15, bomb);
        float age = a - delay - aTrail * 0.045;
        float vy = mix(mix(9.0, 22.0, aSeed.y), mix(16.0, 30.0, aSeed.y), bomb) * (1.0 + uBig * 0.28);
        float vx = (aSeed.z - 0.5) * mix(9.0, 27.0, bomb) * (1.0 + uBig * 0.3);
        float vz = (aSeed.w - 0.5) * 2.0;
        float g = 15.0;
        vec3 p = uCrater + vec3(vx * age, vy * age - 0.5 * g * age * age, vz * age + 0.6);
        float dx = abs(p.x - uCrater.x);
        float surf = -1.0 + uVH * clamp((1.0 - dx / (uVW * 0.5)) * (0.93 / 0.85), 0.0, 0.93);
        float landed = step(p.y, surf - 0.4) * step(0.3, age);
        float life = mix(2.4, 4.6, bomb);
        float alive = step(0.0, age) * step(age, life) * (1.0 - landed);
        float k = clamp(age / life, 0.0, 1.0);
        vHeat = 1.0 - k;
        vAlpha = alive * (1.0 - aTrail * 0.32) * (1.0 - smoothstep(life * 0.65, life, age));
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        float size = mix(mix(3.0, 5.6, aSeed.w), mix(7.5, 12.0, aSeed.w), bomb) * (1.0 - aTrail * 0.28) * (0.55 + 0.45 * vHeat);
        gl_PointSize = alive > 0.0 ? size * uPx : 0.0;
      }`,fragmentShader:`
      varying float vHeat; varying float vAlpha;
      uniform vec3 uHot, uWarm, uCool;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float a = smoothstep(0.5, 0.0, d);
        vec3 col = mix(uCool, uWarm, smoothstep(0.0, 0.5, vHeat));
        col = mix(col, uHot, smoothstep(0.6, 1.0, vHeat));
        gl_FragColor = vec4(col * a * vAlpha * 2.0, 1.0);
      }`}),N=new t.Points(j,M);N.frustumCulled=!1,N.renderOrder=-44,a.add(N);let P=Math.round((i?50:130)*Math.max(.5,r)),F=new Float32Array(P*4);for(let e=0;e<P;e++)F.set([o(),o(),o(),o()],e*4);let I=new t.BufferGeometry;I.setAttribute(`position`,new t.BufferAttribute(new Float32Array(P*3),3)),I.setAttribute(`aSeed`,new t.BufferAttribute(F,4));let L=new t.ShaderMaterial({transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,uniforms:{...n,...c,uScale:{value:60},uHot:{value:new t.Color(`#ffb24a`)},uCool:{value:new t.Color(`#ff3c0a`)}},vertexShader:`
      attribute vec4 aSeed;
      uniform float uTime, uStart, uBig, uScale;
      uniform vec2 uWind;
      varying float vA; varying float vHeat;
      void main() {
        float a = uTime - uStart;
        float env = smoothstep(2.0, 5.0, a) * (1.0 - smoothstep(11.0 + uBig * 6.0, 19.0 + uBig * 8.0, a));
        float fall = mix(0.45, 1.15, aSeed.y);
        float span = 15.0;
        float y = 13.5 - mod(a * fall + aSeed.x * span, span);
        float x = (aSeed.z - 0.5) * 36.0 + sin(a * (0.6 + aSeed.w) + aSeed.x * 6.28) * 0.9 + uWind.x * a * 0.35;
        float z = mix(-22.0, 6.5, aSeed.w);
        vec4 mv = viewMatrix * vec4(x, y, z, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = env > 0.001 ? mix(0.5, 1.3, aSeed.y) * uScale / max(-mv.z, 1.0) : 0.0;
        vA = env * (0.55 + 0.45 * sin(uTime * (2.5 + aSeed.z * 4.0) + aSeed.x * 20.0));
        vHeat = clamp(y / 13.5, 0.0, 1.0);
      }`,fragmentShader:`
      varying float vA; varying float vHeat; uniform vec3 uHot, uCool;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float a = smoothstep(0.5, 0.05, d);
        gl_FragColor = vec4(mix(uCool, uHot, vHeat) * a * vA * 1.5, 1.0);
      }`}),R=new t.Points(I,L);R.frustumCulled=!1,R.renderOrder=22,a.add(R);function z(e,t,n){let r=e.aspect<1;return v=-150,l=m(e,e.position.z-v)*(r?.1:.36),d=r?44:42,u=r?80:104,b.scale.set(u,d,1),b.position.set(l,-1+d/2,v),p=-1+d*.93,x.scale.set(u*.6,d*.7,1),x.position.set(l,p+1.5,v+.5),C.scale.set(u*1.3,d*2.2,1),C.position.set(l+u*1.3*.18,p+d*1.1,v+1),T.scale.set(u*.95,d*2.1,1),T.position.set(l,p+d*1.05-.5,v+1.5),M.uniforms.uCrater.value.set(l,p,v),M.uniforms.uVW.value=u,M.uniforms.uVH.value=d,M.uniforms.uPx.value=Math.max(.6,t/900*n),L.uniforms.uScale.value=30*n*(t/900)*2.2,l}return{group:a,layout:z,get x(){return l},erupt(e,t=!1){s.start=e,s.big=+!!t,c.uStart.value=e,c.uBig.value=s.big},update(e){let t=e-s.start,r=s.big,i=0,a=0,o=0,c=0;if(t>=0&&t<60){let e=r?.9:.7,n=r?4.5:3;i=(t<e?_(t/e):Math.exp(-((t-e)/n)*2.2))*(r?1.35:1),a=(t<1?_(t):Math.exp(-((t-1)/(r?20:14))*2.5))*(r?1.25:1),o=t<1.5?_(t/1.5):Math.exp(-((t-1.5)/14)*2.2),c=(t<.25?t/.25:Math.exp(-((t-.25)/(r?3.4:2.4))*3))*(r?.075:.035)}return n.uFlash.value=i,n.uLavaBoost.value=a,n.uAsh.value=o,x.material.uniforms.uBoost.value=i*2.2,c}}}var y=e=>`
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec4 mv = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    vec3 scale = vec3(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz), 1.0);
    mv.xy += (position.xy + vec2(0.0, ${e})) * scale.xy;
    gl_Position = projectionMatrix * mv;
  }`;function b(t,n,{quality:r,isMobile:i}){let a=new t.Group,o=h(5),s=new t.MeshLambertMaterial({color:`#6e6259`,emissive:new t.Color(`#2a1206`)}),c=new t.DodecahedronGeometry(.12,0);for(let e=0;e<13;e++){let n=e/13*Math.PI*2+o()*.2,r=new t.Mesh(c,s);r.position.set(Math.cos(n)*.66,.05,Math.sin(n)*.66),r.scale.set(1+o()*.5,.55+o()*.3,1+o()*.4),r.rotation.set(o()*3,o()*3,o()*3),a.add(r)}let l=new t.MeshLambertMaterial({color:`#3b2516`,emissive:new t.Color(`#ff5a10`),emissiveIntensity:0});l.onBeforeCompile=e=>{e.uniforms.uEmberGlow=n.uFireStrength,e.uniforms.uTime=n.uTime,e.fragmentShader=e.fragmentShader.replace(`#include <common>`,`#include <common>
uniform float uEmberGlow; uniform float uTime;
varying float vLocalY; varying float vLogX;`).replace(`#include <emissivemap_fragment>`,`#include <emissivemap_fragment>
 float crackle = 0.75 + 0.25 * sin(uTime * 3.1 + vLogX * 9.0) * sin(uTime * 1.7 + vLocalY * 13.0);
 totalEmissiveRadiance = vec3(1.0, 0.32, 0.05) * smoothstep(0.38, 0.85, vLocalY) * 1.9 * uEmberGlow * crackle;`),e.vertexShader=e.vertexShader.replace(`#include <common>`,`#include <common>
varying float vLocalY; varying float vLogX;`).replace(`#include <begin_vertex>`,`#include <begin_vertex>
 vLocalY = position.y + 0.45; vLogX = position.x + position.z;`)};let u=new t.CylinderGeometry(.06,.085,.9,7);for(let e=0;e<6;e++){let n=e/6*Math.PI*2+.3,r=new t.Mesh(u,l);r.position.set(Math.cos(n)*.3,.25,Math.sin(n)*.3),r.rotation.set(-Math.sin(n)*.95,0,Math.cos(n)*.95),a.add(r)}let d=new t.ShaderMaterial({uniforms:{...n,uHot:{value:new t.Color(`#ff6a1c`)},uAsh:{value:new t.Color(`#1c1512`)}},vertexShader:`varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,fragmentShader:`
      precision highp float;
      varying vec2 vUv; uniform float uTime, uFireStrength; uniform vec3 uHot, uAsh;
      ${e}
      void main() {
        vec2 c = vUv - 0.5;
        float r = length(c) * 2.0;
        float cells = noise(c * 14.0 + 3.0);
        float pulse = 0.6 + 0.4 * noise(c * 6.0 + uTime * 0.7);
        float hot = smoothstep(1.0, 0.2, r) * smoothstep(0.35, 0.75, cells) * pulse;
        gl_FragColor = vec4(mix(uAsh, uHot * (1.4 + 0.5 * uFireStrength), hot), 1.0);
      }`}),f=new t.Mesh(new t.CircleGeometry(.5,24),d);f.rotation.x=-Math.PI/2,f.position.y=.025,a.add(f);let p=i?9:16,m=new t.InstancedBufferGeometry,g=new t.PlaneGeometry(1,1);m.index=g.index,m.setAttribute(`position`,g.getAttribute(`position`)),m.setAttribute(`uv`,g.getAttribute(`uv`));let _=new Float32Array(p*4);for(let e=0;e<p;e++)_.set([o(),e/p,o(),o()],e*4);m.setAttribute(`aSeed`,new t.InstancedBufferAttribute(_,4)),m.instanceCount=p;let v=new t.ShaderMaterial({transparent:!0,depthWrite:!1,uniforms:{...n,uLit:{value:new t.Color(`#d98a52`)},uMid:{value:new t.Color(`#8a8090`)},uDark:{value:new t.Color(`#4a4452`)}},vertexShader:`
      attribute vec4 aSeed;
      uniform float uTime, uFireGust; uniform vec2 uWind;
      varying vec2 vUv; varying float vA; varying float vLow; varying float vSeed; varying float vK;
      void main() {
        float life = mix(4.6, 7.2, aSeed.x);
        float age = mod(uTime + aSeed.y * life, life);
        float k = age / life;
        float w = uWind.x * 0.5 + uFireGust * 1.2;
        vec3 c = vec3(0.0);
        c.y = 1.5 + age * mix(0.5, 0.8, aSeed.z) + age * age * 0.025;
        c.x = (aSeed.w - 0.5) * 0.35 + age * age * (0.05 + w * 0.11) + sin(age * 1.3 + aSeed.x * 6.28) * 0.28 * k;
        c.z = (aSeed.z - 0.5) * 0.35 + cos(age * 1.1 + aSeed.w * 6.28) * 0.22 * k;
        float size = mix(0.6, 3.4, k) * mix(0.8, 1.2, aSeed.w);
        float ang = aSeed.x * 6.28 + age * (aSeed.z - 0.5) * 1.5;
        vec2 q = mat2(cos(ang), -sin(ang), sin(ang), cos(ang)) * position.xy;
        vec4 mv = modelViewMatrix * vec4(c, 1.0);
        mv.xy += q * size;
        gl_Position = projectionMatrix * mv;
        vUv = uv; vA = smoothstep(0.0, 0.14, k) * (1.0 - k); vLow = 1.0 - smoothstep(0.0, 0.35, k); vSeed = aSeed.x; vK = k;
      }`,fragmentShader:`
      precision highp float;
      varying vec2 vUv; varying float vA; varying float vLow; varying float vSeed; varying float vK;
      uniform float uTime, uNight; uniform vec3 uLit, uMid, uDark;
      ${e}
      void main() {
        vec2 p = vUv - 0.5;
        vec2 warp = vec2(fbm3(p * 3.0 + vSeed * 7.0), fbm3(p * 3.0 + vSeed * 13.0 + 4.0)) - 0.5;
        float n = fbm(p * 2.6 + warp * 1.7 + vec2(0.0, -uTime * 0.12));
        float puff = smoothstep(0.5, 0.12, length(p) + (n - 0.5) * 0.38);
        float a = puff * vA * (0.5 + 0.5 * n) * 0.5;
        // lit warm from the fire below, a moonlit grey higher up, darker as it thins out
        vec3 col = mix(uMid, uDark, smoothstep(0.45, 1.0, vK));
        col = mix(col, uLit, vLow * 0.9) * (0.75 + 0.5 * n) * (1.0 - uNight * 0.25);
        gl_FragColor = vec4(col, a);
      }`}),b=new t.Mesh(m,v);b.frustumCulled=!1,b.renderOrder=18,a.add(b);let x=(r,i,a)=>new t.ShaderMaterial({transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,uniforms:{...n,uSeed:{value:r},uCore:{value:+!!a},uIntensity:{value:i},uPop:{value:0},uC1:{value:new t.Color(`#7a1404`)},uC2:{value:new t.Color(`#ff5a12`)},uC3:{value:new t.Color(`#ffb03a`)},uC4:{value:new t.Color(`#fff2c8`)}},vertexShader:y(`0.5`),fragmentShader:`
      precision highp float;
      varying vec2 vUv;
      uniform float uTime, uSeed, uCore, uIntensity, uFireStrength, uFireGust, uPop;
      uniform vec2 uWind;
      uniform vec3 uC1, uC2, uC3, uC4;
      ${e}
      void main() {
        vec2 uv = vUv;
        float t = uTime * 1.9 + uSeed * 10.0;
        float n1 = fbm(vec2(uv.x * 2.4 + uSeed, uv.y * 1.9 - t * 1.35));
        float n2 = fbm3(vec2(uv.x * 5.0 - uSeed, uv.y * 4.2 - t * 2.4));
        float x = uv.x - 0.5;
        x += (n1 - 0.5) * 0.5 * uv.y + sin(uv.y * 6.0 - t * 2.6 + uSeed * 10.0) * 0.05 * uv.y;
        x -= (uWind.x * 0.2 + uFireGust * 0.32) * uv.y * uv.y;
        float width = mix(uCore > 0.5 ? 0.2 : 0.38, 0.0, pow(uv.y, 0.8));
        float shape = smoothstep(width, width * 0.2, abs(x));
        shape *= smoothstep(1.0, 0.42, uv.y + (n2 - 0.5) * 0.55);
        shape *= smoothstep(0.0, 0.1, uv.y);
        float wisp = smoothstep(0.6, 0.82, n2) * smoothstep(0.35, 0.72, uv.y) * smoothstep(1.0, 0.68, uv.y) * smoothstep(0.17, 0.0, abs(x));
        float heat = max(shape, wisp * 0.7) * (0.6 + 0.75 * n2);
        vec3 col = mix(uC1, uC2, smoothstep(0.08, 0.42, heat));
        col = mix(col, uC3, smoothstep(0.42, 0.72, heat));
        col = mix(col, uC4, smoothstep(0.7, 1.0, heat) * (1.0 - uv.y * 0.8) * (uCore > 0.5 ? 1.0 : 0.4));
        gl_FragColor = vec4(col * heat * uIntensity * (0.8 + 0.25 * uFireStrength) * (1.0 + uPop * 0.18), 1.0);
      }`}),S=[{w:1.75,h:2.7,seed:.13,k:.95,x:0,z:0},{w:1.2,h:2.05,seed:.71,k:.82,x:.26,z:.05},{w:1.15,h:1.95,seed:.42,k:.78,x:-.25,z:-.04},{w:1,h:1.75,seed:.27,k:.7,x:.12,z:-.12},{w:.95,h:1.6,seed:.58,k:.7,x:-.1,z:.1},{w:.62,h:1.15,seed:.84,k:.75,x:.42,z:0},{w:.6,h:1.05,seed:.36,k:.72,x:-.4,z:.02},{w:.85,h:1.6,seed:.93,k:1.25,x:.02,z:.12,core:!0}].map((e,n)=>{let r=new t.Mesh(new t.PlaneGeometry(1,1),x(e.seed,e.k,e.core));return r.scale.set(e.w,e.h,1),r.position.set(e.x,.06,e.z),r.frustumCulled=!1,r.renderOrder=20,r.userData={...e,r1:2.2+o()*2.2,r2:4.5+o()*3,ph:o()*6.28},a.add(r),r}),C=new t.ShaderMaterial({transparent:!0,depthWrite:!1,depthTest:!1,blending:t.AdditiveBlending,uniforms:{...n,uColor:{value:new t.Color(`#ff7a2a`)},uPop:{value:0}},vertexShader:y(`0.0`),fragmentShader:`
      varying vec2 vUv; uniform vec3 uColor; uniform float uFireStrength, uPop;
      void main() {
        vec2 c = vUv - 0.5; c.y *= 1.25;
        float d = dot(c, c);
        float win = smoothstep(0.5, 0.18, length(vUv - 0.5));
        float g = (exp(-d * 10.0) * 0.22 + exp(-d * 45.0) * 0.38) * win;
        gl_FragColor = vec4(uColor * g * uFireStrength * (1.0 + uPop * 0.12), 1.0);
      }`}),w=new t.Mesh(new t.PlaneGeometry(1,1),C);w.scale.set(5.6,5.6,1),w.position.set(0,.85,.2),w.frustumCulled=!1,w.renderOrder=19,a.add(w);let T=Math.round((i?160:420)*Math.max(.5,r)),E=new t.BufferGeometry,D=new Float32Array(T),O=new Float32Array(T),k=new Float32Array(T);for(let e=0;e<T;e++)D[e]=o(),O[e]=2.2+o()*3.8,k[e]=o()*10;E.setAttribute(`position`,new t.BufferAttribute(new Float32Array(T*3),3)),E.setAttribute(`aSeed`,new t.BufferAttribute(D,1)),E.setAttribute(`aLife`,new t.BufferAttribute(O,1)),E.setAttribute(`aOffset`,new t.BufferAttribute(k,1));let A=new t.ShaderMaterial({transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,uniforms:{...n,uScale:{value:60},uBurst:{value:0},uHot:{value:new t.Color(`#ffd27a`)},uCool:{value:new t.Color(`#ff3c0a`)}},vertexShader:`
      attribute float aSeed; attribute float aLife; attribute float aOffset;
      uniform float uTime, uScale, uBurst, uFireGust; uniform vec2 uWind;
      varying float vFade; varying float vHeat;
      void main() {
        float age = mod(uTime + aOffset, aLife);
        float k = age / aLife;
        float r1 = fract(aSeed * 13.17), r2 = fract(aSeed * 71.3), r3 = fract(aSeed * 5.91);
        vec3 p = vec3((r2 - 0.5) * 0.7, 0.35, (r3 - 0.5) * 0.6);
        float rise = 0.75 + r1 * 1.05 + uBurst * 1.5;
        p.y += age * rise - age * age * 0.03;
        p.x += sin(age * (1.4 + r3 * 2.2) + aSeed * 6.28) * 0.32 * k + (uWind.x * 0.32 + uFireGust * 0.55) * age * age + 0.05 * age;
        p.z += cos(age * (1.2 + r1 * 2.0) + aSeed * 3.0) * 0.3 * k;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = (1.0 - k * 0.7) * (0.55 + r2 * 0.9) * uScale / max(-mv.z, 0.5);
        vFade = smoothstep(0.0, 0.06, k) * (1.0 - k) * (0.55 + 0.45 * sin(uTime * (6.0 + r1 * 8.0) + aSeed * 20.0));
        vHeat = 1.0 - k;
      }`,fragmentShader:`
      varying float vFade; varying float vHeat; uniform vec3 uHot, uCool;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float a = smoothstep(0.5, 0.05, d);
        gl_FragColor = vec4(mix(uCool, uHot, vHeat) * a * vFade * 1.8, 1.0);
      }`}),j=new t.Points(E,A);j.frustumCulled=!1,j.renderOrder=21,a.add(j);let M=Math.round((i?36:70)*Math.max(.5,r)),N=new t.BufferGeometry,P=new Float32Array(M*3*4),F=new Float32Array(M*3);for(let e=0;e<M*3;e++)P.set([o(),o(),o(),o()],e*4),F[e]=Math.floor(e/M);N.setAttribute(`position`,new t.BufferAttribute(new Float32Array(M*3*3),3)),N.setAttribute(`aSeed`,new t.BufferAttribute(P,4)),N.setAttribute(`aSlot`,new t.BufferAttribute(F,1));let I=new t.Vector3(-100,-100,-100),L=new t.ShaderMaterial({transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,uniforms:{...n,uBursts:{value:I},uScale:{value:60},uHot:{value:new t.Color(`#fff1b8`)},uCool:{value:new t.Color(`#ff4a12`)}},vertexShader:`
      attribute vec4 aSeed; attribute float aSlot;
      uniform float uTime, uScale, uFireGust; uniform vec3 uBursts; uniform vec2 uWind;
      varying float vFade; varying float vHeat;
      void main() {
        float start = aSlot < 0.5 ? uBursts.x : (aSlot < 1.5 ? uBursts.y : uBursts.z);
        float age = uTime - start - aSeed.w * 0.12;
        float life = mix(0.9, 2.0, aSeed.x);
        float alive = step(0.0, age) * step(age, life);
        float ang = aSeed.y * 6.2832;
        float spd = mix(0.8, 2.6, aSeed.z);
        vec3 v = vec3(cos(ang) * spd * 0.6, mix(2.6, 6.4, aSeed.z), sin(ang) * spd * 0.45);
        vec3 p = vec3(0.0, 0.7, 0.0) + v * age + vec3((uWind.x * 0.4 + uFireGust * 0.7) * age * age, -2.4 * age * age, 0.0);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        float k = clamp(age / life, 0.0, 1.0);
        gl_PointSize = alive * mix(0.7, 1.5, aSeed.x) * (1.0 - k * 0.6) * uScale / max(-mv.z, 0.5);
        vFade = alive * (1.0 - k) * (0.65 + 0.35 * sin(uTime * 24.0 + aSeed.x * 50.0));
        vHeat = 1.0 - k;
      }`,fragmentShader:`
      varying float vFade; varying float vHeat; uniform vec3 uHot, uCool;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float a = smoothstep(0.5, 0.0, d);
        gl_FragColor = vec4(mix(uCool, uHot, vHeat) * a * vFade * 2.0, 1.0);
      }`}),R=new t.Points(N,L);R.frustumCulled=!1,R.renderOrder=22,a.add(R);let z=new t.PointLight(`#ff7a2e`,18,0,2);z.position.set(0,.9,.15),a.add(z);let B=0,V=1.5,H=0,U=-100;return{group:a,light:z,flames:S,embers:j,burst(){B=1,V=0},resize(e,t){let n=26*t*(e/900)*2.2;A.uniforms.uScale.value=n,L.uniforms.uScale.value=n*1.1},update(e,t){t>0&&e>=V&&(H=(H+1)%3,I.setComponent(H,e),U=e,V=e+2.2+Math.random()*2.8);let r=Math.exp(-Math.max(0,e-U)*6),i=1+.07*Math.sin(e*2.1)*Math.sin(e*3.3+1.2)+.035*Math.sin(e*5.7+Math.sin(e*1.3))+.06*r;n.uFireStrength.value=i,z.intensity=18*i,z.position.set(Math.sin(e*1.7)*.14+Math.sin(e*4.1)*.04,.9+Math.sin(e*2.6)*.08,.15+Math.cos(e*1.3)*.1),a.updateMatrixWorld(),n.uFireLight.value.setFromMatrixPosition(z.matrixWorld),B=Math.max(0,B-t*.6),A.uniforms.uBurst.value=B,C.uniforms.uPop.value=r,w.scale.setScalar(5.6*(.97+.03*i)),S.forEach(t=>{let n=t.userData;t.material.uniforms.uPop.value=r,t.scale.y=n.h*(1+.1*Math.sin(e*n.r1+n.ph)+.06*Math.sin(e*n.r2+n.ph*2)+r*.14),t.scale.x=n.w*(1+.05*Math.sin(e*n.r1*1.3+n.ph)),t.position.x=n.x+Math.sin(e*.9+n.ph)*.03})}}}var x={deer:{file:`models/deer.glb`,height:1.5,walk:`Walk`,run:`Gallop`,idle:`Idle`,walkSpeed:1.1,runSpeed:6.6,walkRate:.95,runRate:1.15},stag:{file:`models/stag.glb`,height:1.95,walk:`Walk`,run:`Gallop`,idle:`Idle`,walkSpeed:1.1,runSpeed:6.4,walkRate:.9,runRate:1.1},horse:{file:`models/horse.glb`,height:1.75,walk:`Walk`,run:`Gallop`,idle:`Idle`,walkSpeed:1.3,runSpeed:7.6,walkRate:.95,runRate:1.1},alpaca:{file:`models/alpaca.glb`,height:1.6,walk:`Walk`,run:`Gallop`,idle:`Idle`,walkSpeed:.95,runSpeed:5.2,walkRate:1,runRate:1.15},wolf:{file:`models/wolf.glb`,height:.95,walk:`Walk`,run:`Gallop`,idle:`Idle`,walkSpeed:1.35,runSpeed:6.8,walkRate:1,runRate:1.2},fox:{file:`models/fox.glb`,height:.6,walk:`Walk`,run:`Run`,idle:`Survey`,walkSpeed:1,runSpeed:5,walkRate:1,runRate:1.1}},S={desktop:[{kinds:[`deer`,`deer`,`stag`],band:[-2.2,-4.4],gap:1.8},{kinds:[`horse`,`horse`,`horse`],band:[-4.8,-7.6],gap:2.5},{kinds:[`alpaca`,`alpaca`],band:[-.6,-2.4],gap:1.7},{kinds:[`wolf`],band:[-1.5,-6]},{kinds:[`fox`],band:[.4,-3]}],mobile:[{kinds:[`deer`,`stag`],band:[-2.2,-4.4],gap:1.8},{kinds:[`horse`,`horse`],band:[-4.8,-7.6],gap:2.5},{kinds:[`fox`],band:[.4,-3]}]},C=`a, button, input, select, textarea, label, summary, [role="button"], [tabindex]:not([tabindex="-1"]), .sheet, .reel-card, .reel-drum, .chrome, .pager, .hud, .demo, .case-role, .facts, .toc, figure, p, h1, h2, h3, h4, li, dd, dt, table, .stat, .case-next, .site-footer, .lightbox, .eco-hud`;function w(e,t,a,{isMobile:o,quality:s}){let c=new e.Group,l=[],u=[],d=h(11),f=null,p=!1,g=!1,_=new e.Vector3,v=(e,t,n)=>(_.set(e,t,n).project(f),{x:(_.x*.5+.5)*window.innerWidth,y:(-_.y*.5+.5)*window.innerHeight,z:_.z}),y=e=>m(f,f.position.z-e)+(f.aspect<1?2.5:4),b=(e,t)=>Math.abs(e)<m(f,f.position.z-t)-1,w=([e,t])=>e+(t-e)*d(),T={};async function E(n){if(T[n])return T[n];let r=x[n];return T[n]=t.loadGLTF(r.file).then(t=>{t.scene.updateMatrixWorld(!0);let n=new e.Box3().setFromObject(t.scene),i=n.getSize(new e.Vector3),a=r.height/Math.max(i.y,1e-4);return{gltf:t,scale:a,lift:-n.min.y*a,facesZ:i.z>=i.x}}),T[n]}function D(t,r){let i=x[t],a=n(r.gltf.scene);a.scale.setScalar(r.scale),a.position.y=r.lift,r.facesZ||(a.rotation.y=-Math.PI/2),a.traverse(e=>{e.isMesh&&(e.frustumCulled=!1,(Array.isArray(e.material)?e.material:[e.material]).forEach(e=>{`metalness`in e&&(e.metalness=0,e.roughness=.85)}))});let o=new e.Group;o.add(a),c.add(o);let s=new e.AnimationMixer(a),l={};r.gltf.animations.forEach(e=>{l[e.name]=s.clipAction(e)});let u={kind:t,spec:i,root:o,mixer:s,actions:l,current:null,x:0,z:0,yaw:Math.PI/2,height:i.height,looted:!1,ox:0,oz:0};return u.play=(e,t=1,n=.35)=>{let r=l[e];r&&(r.timeScale=t,u.current!==r&&(r.reset().setEffectiveWeight(1).fadeIn(n).play(),e===i.idle&&(r.time=Math.random()*r.getClip().duration),u.current?.fadeOut(n),u.current=r))},u}function O(e){e.members.forEach((t,n)=>{let r=n===0?0:n;t.ox=-e.dir*r*e.gap*(.85+n*.37%.3),t.oz=n===0?0:(n%2?.6:-.6)*Math.ceil(n/2)})}function k(e,t,n,r=w(e.band)){e.dir=n,e.z=r,e.x=t,O(e),e.members.forEach(t=>{t.x=e.x+t.ox,t.z=e.z+t.oz,t.looted=!1,t.yaw=n>0?Math.PI/2:-Math.PI/2,t.root.visible=!0,t.root.position.set(t.x,0,t.z),t.root.rotation.y=t.yaw})}function A(e,t){e.state=t,e.members.forEach(n=>{t===`walk`?n.play(n.spec.walk,n.spec.walkRate*(e.speed/n.spec.walkSpeed)):t===`flee`?n.play(n.spec.run,n.spec.runRate,.2):t===`graze`&&n.play(n.spec.idle,.8+Math.random()*.4,.5)})}function j(){let t=new e.MeshLambertMaterial({color:`#8d7a66`}),n=new e.MeshLambertMaterial({color:`#d8ccbb`}),r=new e.MeshLambertMaterial({color:`#120d0a`}),i=new e.MeshLambertMaterial({color:`#c79a8e`}),a=new e.SphereGeometry(.5,14,10),o=new e.Group,s=new e.Mesh(a,t);s.scale.set(.34,.3,.46),s.position.set(0,.25,-.02);let l=new e.Mesh(a,t);l.scale.set(.36,.3,.3),l.position.set(0,.2,-.14);let u=new e.Group;u.position.set(0,.44,.2);let f=new e.Mesh(a,t);f.scale.set(.22,.2,.26);let p=new e.Mesh(a,n);p.scale.set(.1,.08,.08),p.position.set(0,-.03,.12);let m=new e.Mesh(a,r);m.scale.setScalar(.045),m.position.set(.075,.03,.07);let h=m.clone();h.position.x=-.075;let g=new e.SphereGeometry(.5,10,8),_=new e.Group;_.position.set(.05,.08,-.02),_.rotation.set(-.35,0,-.18);let v=new e.Mesh(g,t);v.scale.set(.07,.3,.04),v.position.y=.14;let y=new e.Mesh(g,i);y.scale.set(.04,.24,.02),y.position.set(0,.14,.015),_.add(v,y);let b=_.clone();b.position.x=-.05,b.rotation.z=.18,u.add(f,p,m,h,_,b);let x=new e.Mesh(a,n);x.scale.setScalar(.12),x.position.set(0,.3,-.3);let S=new e.Mesh(a,t);S.scale.set(.09,.07,.22),S.position.set(.11,.035,-.04);let C=S.clone();C.position.x=-.11,o.add(s,l,u,x,S,C),o.scale.setScalar(1.15);let w=new e.Group;return w.add(o),c.add(w),{kind:`rabbit`,root:w,body:o,head:u,earL:_,earR:b,height:.7,x:0,z:1.6,dir:1,state:`walk`,timer:0,hop:0,hops:0,hopRest:d()*1.5,looted:!1,walkSpeed:1.5,runSpeed:4.2}}function M(e,t,n){let r=e.state===`flee`;if((e.state===`walk`||r)&&e.hopRest<=0){e.hop+=t/(r?.32:.42),e.hop>=1&&(e.hop=0,e.hops+=1,!r&&e.hops>=3+Math.floor(d()*3)&&(e.hops=0,e.hopRest=.6+d()*1.8));let n=Math.sin(e.hop*Math.PI);e.body.position.y=n*(r?.34:.24),e.body.rotation.x=Math.cos(e.hop*Math.PI)*.32,e.x+=e.dir*(r?e.runSpeed:e.walkSpeed)*t*1.6,e.body.scale.set(1.15,1.15*(1+n*.08),1.15)}else e.hopRest-=t,e.body.position.y*=.8,e.body.rotation.x*=.8,e.head.rotation.x=Math.sin(n*9+e.z)*.05,e.earL.rotation.z=-.18+Math.sin(n*3+e.z)*.08,e.earR.rotation.z=.18-Math.sin(n*3.4+e.z)*.08}let N=new e.Group,P=new e.MeshLambertMaterial({color:`#59634a`}),F=new e.MeshLambertMaterial({color:`#22261c`}),I=new e.MeshLambertMaterial({color:`#1e2a36`,emissive:new e.Color(`#0d1622`)}),L=new e.Mesh(new e.CapsuleGeometry(.72,1.9,6,14),P);L.rotation.z=Math.PI/2,L.position.y=1;let R=new e.Mesh(new e.SphereGeometry(.62,14,10),I);R.scale.set(1,.75,.9),R.position.set(1.35,1.12,0);let z=new e.Mesh(new e.CylinderGeometry(.11,.24,3,8),P);z.rotation.z=Math.PI/2,z.position.set(-2.55,1.28,0);let B=new e.Mesh(new e.BoxGeometry(.55,.95,.07),P);B.position.set(-3.92,1.68,0),B.rotation.z=-.32;let V=new e.CylinderGeometry(.05,.05,2.7,6),H=new e.Mesh(V,F);H.rotation.z=Math.PI/2,H.position.set(.1,.06,.62);let U=H.clone();U.position.z=-.62;let ee=new e.CylinderGeometry(.035,.035,.55,5),W=[[.7,.62],[-.5,.62],[.7,-.62],[-.5,-.62]].map(([t,n])=>{let r=new e.Mesh(ee,F);return r.position.set(t,.33,n*.85),r}),G=new e.Mesh(new e.CylinderGeometry(.07,.1,.42,8),F);G.position.set(0,1.92,0);let K=new e.Group;K.position.set(0,2.15,0);let te=new e.BoxGeometry(4.2,.035,.2);for(let t=0;t<2;t++){let n=new e.Mesh(te,F);n.rotation.y=t*Math.PI/2,K.add(n)}let q=new e.Group;q.position.set(-3.96,1.7,.09);for(let t=0;t<2;t++){let n=new e.Mesh(new e.BoxGeometry(.06,.95,.04),F);n.rotation.x=t*Math.PI/2,q.add(n)}let J=new e.Mesh(new e.SphereGeometry(.07,8,6),new e.MeshBasicMaterial({color:`#ff3020`}));J.position.set(-4,2.12,0),N.add(L,R,z,B,H,U,...W,G,K,q,J),c.add(N);let Y={mode:`broken`,t:0,spin:0,home:new e.Vector3,timer:0},X=()=>{Y.mode=`broken`,Y.t=0,Y.spin=0,K.visible=!1,q.visible=!1,J.visible=!1,N.position.copy(Y.home),N.rotation.set(.04,.42,.11),N.visible=!0};function ne(e){let t=Y;if(t.mode!==`broken`){if(t.t+=e,t.mode===`repair`){K.visible=!0,q.visible=!0,J.visible=!0;let n=Math.min(1,t.t/1.4);K.scale.setScalar(.3+.7*n),t.spin=26*n*n,N.rotation.z+=(0-N.rotation.z)*(1-Math.exp(-e*3)),N.rotation.x+=(0-N.rotation.x)*(1-Math.exp(-e*3)),t.t>1.5&&(t.mode=`fly`,t.t=0)}else if(t.mode===`fly`){let n=t.t;N.position.y=t.home.y+Math.min(n,1.2)**2*1.2+Math.max(0,n-1.2)*3.2,N.position.x+=e*Math.max(0,n-1)*6.5,N.position.z-=e*Math.max(0,n-1)*5,N.rotation.z+=(-.22*Math.min(1,Math.max(0,n-.9))-N.rotation.z)*(1-Math.exp(-e*2)),N.rotation.y+=(.1-N.rotation.y)*(1-Math.exp(-e*.8)),n>9&&(t.mode=`gone`,t.timer=40,N.visible=!1)}else t.mode===`gone`&&(t.timer-=e,t.timer<=0&&X());K.rotation.y+=t.spin*e,q.rotation.z+=t.spin*1.6*e,J.visible=t.mode!==`gone`&&Math.sin(performance.now()/500)>0}}function Z(e,n,r,i=0){setTimeout(()=>{let i=document.createElement(`div`);i.className=`eco-pop`,i.style.left=`${n}px`,i.style.top=`${r}px`,i.innerHTML=e,t.fx.appendChild(i),setTimeout(()=>i.remove(),1600)},i)}function re(e,n,a){e.looted=!0;let o=e.kind===`rabbit`?800:0,s=r(),{x:c,y:l}=a;if(o)for(let e=0;e<4;e++)Z(`<span class="eco-pop-coin">+200</span>`,c+(e-1.5)*30,l-24-e*10,e*140);else g||(g=!0,Z(`<span class="eco-pop-note">No coins: only rabbits pay</span>`,c,l-48,0));s.forEach((e,n)=>Z(`<span class="eco-pop-item"><img src="${t.url(`media/eco-rescue/${i[e]}-480.webp`)}" alt=""></span>`,c+(n-1.5)*48,l+26,280+n*120)),t.emit(`loot`,{species:e.kind,coins:o,drops:s});let u=e.x<f.position.x?-1:1;n?(n.dir=u,n.timer=4,A(n,`flee`)):(e.state=`flee`,e.timer=4,e.dir=u)}let Q=null,$={x:-1,y:-1,t:0},ie=e=>!!e&&!e.closest?.(C);function ae(){let e=[];return l.forEach(t=>{t.state!==`gone`&&t.members.forEach(n=>e.push([n,t]))}),u.forEach(t=>{t.state!==`gone`&&e.push([t,null])}),e}function oe(e,t){let n=null,r=1/0;for(let[i,a]of ae()){if(i.looted||!i.root.visible)continue;let o=v(i.x,i.height*.5,i.z);if(o.z>1)continue;let s=v(i.x,i.height,i.z).y,c=Math.max(26,Math.abs(o.y-s)*1.35),l=Math.hypot(e-o.x,t-o.y);l<c&&l<r&&(n={m:i,h:a,s:o},r=l)}return n}let se=e=>{if(!p||!f||e.button!==0||!ie(e.target))return;let t=oe(e.clientX,e.clientY);t&&re(t.m,t.h,t.s)},ce=e=>{Q=e.target,$={x:e.clientX,y:e.clientY,t:performance.now()}};window.addEventListener(`pointerdown`,se,{passive:!0}),window.addEventListener(`pointermove`,ce,{passive:!0});let le=(e,t,n,r)=>{let i=v(e,r*.5,n),a=Math.abs(v(e,r,n).y-v(e,0,n).y);return Math.hypot($.x-i.x,$.y-i.y)<25+a*.75?i:null};function ue(e){let t=d()<.5?-1:1,n=w(e.band);k(e,-t*(y(n)+2),t,n),A(e,`walk`)}function de(e,t,n,r){if(e.state===`gone`){e.timer-=n,e.timer<=0&&ue(e);return}if(p&&e.state!==`flee`&&r.pointer.active&&performance.now()-$.t<250)for(let t of e.members){let n=le(t.x,0,t.z,t.height);if(n){e.dir=n.x<$.x?-1:1,e.timer=3+d(),A(e,`flee`);break}}let i=y(e.z),a=b(e.x,e.z);e.state===`walk`?(e.x+=e.dir*e.speed*n,a&&e.grazed<2&&d()<.07*n&&(e.grazed+=1,e.timer=4+d()*5,A(e,`graze`))):e.state===`graze`?(e.timer-=n,e.timer<=0&&(d()<.2&&(e.dir=-e.dir),A(e,`walk`))):e.state===`flee`&&(e.x+=e.dir*e.run*n,e.timer-=n,e.timer<=0&&A(e,`walk`));let o=!0;e.members.forEach(t=>{if(e.state!==`graze`){let r=e.x+t.ox,i=e.z+t.oz,a=e.state===`flee`?e.run:e.speed;t.x+=e.dir*a*n+(r-t.x)*Math.min(1,n*1.6),t.z+=(i-t.z)*Math.min(1,n*1.2)}let r=e.dir>0?Math.PI/2:-Math.PI/2;t.yaw+=(r-t.yaw)*(1-Math.exp(-n*(e.state===`flee`?10:3))),t.root.position.set(t.x,0,t.z),t.root.rotation.y=t.yaw,t.mixer.update(n),(e.dir>0&&t.x<i||e.dir<0&&t.x>-i)&&(o=!1)}),o&&(e.state=`gone`,e.timer=f.aspect<1?.8+d()*2.5:1.5+d()*5,e.grazed=0,e.members.forEach(e=>{e.root.visible=!1,e.looted=!1}))}function fe(e,t,n,r){if(e.state===`gone`){e.timer-=n,e.timer<=0&&(e.dir=d()<.5?-1:1,e.z=.8+d()*1.8,e.x=-e.dir*y(e.z),e.state=`walk`,e.looted=!1,e.root.visible=!0);return}if(p&&!e.looted&&e.state!==`flee`&&r.pointer.active&&performance.now()-$.t<250){let t=le(e.x,0,e.z,e.height);t&&(e.state=`flee`,e.timer=2.4,e.dir=t.x<$.x?-1:1)}M(e,n,t);let i=y(e.z);if(e.state===`walk`&&b(e.x,e.z)&&d()<.08*n?(e.state=`idle`,e.timer=1.5+d()*2.5):e.state===`idle`?(e.timer-=n,e.timer<=0&&(d()<.3&&(e.dir=-e.dir),e.state=`walk`)):e.state===`flee`&&(e.timer-=n,e.timer<=0&&!e.looted&&(e.state=`walk`)),e.dir>0&&e.x>i||e.dir<0&&e.x<-i){e.state=`gone`,e.timer=1+d()*4,e.root.visible=!1;return}e.root.position.set(e.x,0,e.z);let a=e.dir>0?Math.PI/2:-Math.PI/2;e.root.rotation.y+=(a-e.root.rotation.y)*(1-Math.exp(-n*(e.state===`flee`?12:5)))}return{group:c,get animals(){return[...l.flatMap(e=>e.members),...u]},herds:l,rabbits:u,async load(e,{late:n}={}){f=e;let r=o?S.mobile:S.desktop;await Promise.all([...new Set(r.flatMap(e=>e.kinds))].map(e=>E(e).catch(t=>(console.warn(`[eco] animal failed`,e,t),null))));for(let e of r){let t=[];for(let n of e.kinds){let e=await T[n]?.catch?.(()=>null);e&&t.push(D(n,e))}if(!t.length)continue;let n=Math.min(...t.map(e=>e.spec.walkSpeed)),r=Math.min(...t.map(e=>e.spec.runSpeed));l.push({members:t,band:e.band,gap:e.gap||2,speed:n,run:r,x:0,z:0,dir:1,state:`walk`,timer:0,grazed:0})}for(let e=0;e<(o?1:3);e++)u.push(j());n?.()&&!t.reducedMotion?(l.forEach((e,t)=>{e.state=`gone`,e.timer=1.2+t*1.4,e.members.forEach(e=>{e.root.visible=!1})}),u.forEach((e,t)=>{e.state=`gone`,e.timer=1.6+t*1.7,e.root.visible=!1})):(l.forEach((e,t)=>{let n=t%2?-1:1,r=w(e.band),i=m(f,f.position.z-r)-1;k(e,((t*.41+.18)%1*2-1)*i*.75,n,r),t===1||t===2?(e.timer=3+d()*4,e.grazed=1,A(e,`graze`)):A(e,`walk`),e.members.forEach(e=>e.mixer.update(d()*2))}),u.forEach((e,t)=>{e.z=.9+t*.7,e.dir=t%2?1:-1,e.x=((t*.53+.31)%1*2-1)*(m(f,f.position.z-e.z)-1)*.7,e.root.position.set(e.x,0,e.z),e.root.rotation.y=e.dir>0?Math.PI/2:-Math.PI/2}),n?.()&&t.stage?.requestFrame?.())},layout(e,t){f=e,Y.home.copy(t),Y.mode===`broken`&&X()},setActive(e){p=e,e||document.documentElement.classList.remove(`eco-loot-hover`)},flyaway(){Y.mode===`broken`&&(Y.mode=`repair`,Y.t=0)},update(e,t,n){if(l.forEach(r=>de(r,e,t,n)),u.forEach(r=>fe(r,e,t,n)),ne(t),p&&Q&&performance.now()-$.t<1500){let e=ie(Q)&&!!oe($.x,$.y);document.documentElement.classList.toggle(`eco-loot-hover`,e)}},dispose(){window.removeEventListener(`pointerdown`,se),window.removeEventListener(`pointermove`,ce)}}}function T(e,t,{quality:n,isMobile:r}){let i=new e.Group,a=h(77),o=r?5:8,s=new Float32Array(o*12*3),c=new e.BufferGeometry;c.setAttribute(`position`,new e.BufferAttribute(s,3));let l=new e.MeshBasicMaterial({color:`#17131d`,side:e.DoubleSide,transparent:!0,opacity:.88,depthWrite:!1,fog:!1}),u=new e.Mesh(c,l);u.frustumCulled=!1,u.renderOrder=-40,i.add(u);let d={active:!1,x:0,y:20,z:-72,dir:1,speed:7,next:4,members:[]};for(let e=0;e<o;e++)d.members.push({k:0,ph:a()*6.28,rate:5.2+a()*1.6,dy:0,glide:a()*6.28});let f=null;function p(){d.active=!0,d.dir=Math.random()<.5?1:-1,d.z=-60-Math.random()*25,d.y=17+Math.random()*7,d.speed=6.5+Math.random()*2;let e=m(f,f.position.z-d.z);d.x=-d.dir*(e+8);let t=5+Math.floor(Math.random()*(o-4));d.members.forEach((e,n)=>{e.on=n<t,e.k=n===0?0:Math.ceil(n/2)*(n%2?1:-1),e.jx=(Math.random()-.5)*.8,e.jy=(Math.random()-.5)*.5})}function g(e,t,n,r,i,a,o){let c=e*12*3;if(!o){s.fill(0,c,c+36);return}let l=Math.sin(a)*.55*i,u=Math.sin(a+.7)*.22*i,d=.09*i,f=[];for(let e of[-1,1]){let a=[t,n,r],o=[t+e*.45*i,n+u,r],s=[t+e*i,n+l,r];f.push(...a,...o,t+e*.45*i,n+u-d,r),f.push(...o,...s,t+e*.45*i,n+u-d*.7,r)}s.set(f,c)}let _=Math.round((r?30:75)*Math.max(.5,n)),v=new Float32Array(_*4);for(let e=0;e<_;e++)v.set([a(),a(),a(),a()],e*4);let y=new e.BufferGeometry;y.setAttribute(`position`,new e.BufferAttribute(new Float32Array(_*3),3)),y.setAttribute(`aSeed`,new e.BufferAttribute(v,4));let b=new e.ShaderMaterial({transparent:!0,depthWrite:!1,blending:e.AdditiveBlending,uniforms:{...t,uScale:{value:60},uSpanX:{value:14},uColor:{value:new e.Color(`#d6ff6a`)}},vertexShader:`
      attribute vec4 aSeed;
      uniform float uTime, uScale, uSpanX, uNight;
      varying float vA;
      void main() {
        vec3 b = vec3((aSeed.x - 0.5) * 2.0 * uSpanX, mix(0.25, 1.6, aSeed.y), mix(-6.0, 7.5, aSeed.z));
        float t = uTime;
        b += vec3(sin(t * 0.31 * (0.7 + aSeed.w) + aSeed.x * 20.0) * 0.9,
                  sin(t * 0.53 * (0.6 + aSeed.z) + aSeed.y * 15.0) * 0.35,
                  cos(t * 0.27 * (0.8 + aSeed.y) + aSeed.w * 9.0) * 0.7);
        vec4 mv = viewMatrix * vec4(b, 1.0);
        gl_Position = projectionMatrix * mv;
        float blink = smoothstep(0.45, 1.0, sin(t * mix(0.5, 1.1, aSeed.w) + aSeed.x * 40.0));
        vA = blink * (0.45 + 0.55 * uNight);
        gl_PointSize = vA > 0.001 ? mix(0.8, 1.4, aSeed.y) * uScale / max(-mv.z, 1.0) : 0.0;
      }`,fragmentShader:`
      varying float vA; uniform vec3 uColor;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float a = smoothstep(0.5, 0.0, d);
        a = a * a;
        gl_FragColor = vec4(uColor * a * vA * 1.4, 1.0);
      }`}),x=new e.Points(y,b);return x.frustumCulled=!1,x.renderOrder=23,i.add(x),{group:i,layout(e,t,n){f=e,b.uniforms.uScale.value=30*n*(t/900)*2.2,b.uniforms.uSpanX.value=m(e,e.position.z)*1.1,d.active||(d.x=-m(e,e.position.z-d.z)-8)},seed(){f&&(p(),d.x=-d.dir*6)},update(e,t){if(f){if(!d.active&&t>0&&(d.next-=t,d.next<=0&&p()),d.active){d.x+=d.dir*d.speed*t;let e=m(f,f.position.z-d.z);(d.dir>0&&d.x>e+14||d.dir<0&&d.x<-e-14)&&(d.active=!1,d.next=14+Math.random()*18)}d.members.forEach((t,n)=>{let r=d.active&&t.on,i=Math.abs(t.k),a=d.x-d.dir*i*2.4+t.k*.3+t.jx,o=d.y-i*.9+t.jy+Math.sin(e*.7+t.ph)*.25,s=Math.sin(e*.4+t.glide)>.65?.5:e*t.rate+t.ph;g(n,a,o,d.z+t.k*.6,1.25,s,r)}),c.attributes.position.needsUpdate=!0}}}}var E={mask:`
    float burnHeight(vec2 uv) {
      float n = fbm(uv * vec2(3.2, 2.2) + vec2(0.0, -uTime * 0.25));
      return uv.y + (n - 0.5) * 0.38;
    }
    float transitionMask(vec2 uv, float p) {
      float front = p * 1.48 - 0.24;
      float h = burnHeight(uv);
      return smoothstep(h - 0.015, h + 0.015, front);
    }
    vec3 transitionEdge(vec2 uv, float p, float m) {
      float front = p * 1.48 - 0.24;
      float d = front - burnHeight(uv);
      float q = (d - 0.012) / 0.017;
      float rim = exp(-q * q);
      vec3 col = vec3(1.0, 0.34, 0.05) * rim * 1.8 + vec3(1.0, 0.82, 0.45) * pow(rim, 5.0) * 1.1;
      vec2 g = uv * vec2(70.0, 42.0) + vec2(0.0, -uTime * 5.0);
      float sp = step(0.965, hash12(floor(g))) * smoothstep(0.45, 0.0, length(fract(g) - 0.5));
      col += vec3(1.0, 0.55, 0.15) * sp * smoothstep(0.2, 0.0, abs(d - 0.07)) * 1.6;
      return col;
    }
  `};function D(e){let{THREE:t,renderer:n}=e,r=new t.Scene,i=new t.PerspectiveCamera(38,16/9,.1,900),o=new t.Vector3(0,2.1,0),l={x:0,y:1.9,z:13};i.position.set(l.x,l.y,l.z);let u={uTime:{value:0},uNight:{value:0},uFirePos:{value:new t.Vector3(2.2,0,5.4)},uFireLight:{value:new t.Vector3(2.2,.9,5.5)},uFireColor:{value:new t.Color(`#ff7a2e`)},uFireStrength:{value:1},uFog:{value:new t.Color(`#2b2438`)},uMoon:{value:new t.Color(`#8fa3dc`)},uWind:{value:new t.Vector2(0,0)},uGust:{value:.3},uFireGust:{value:0},uFlash:{value:0},uLavaBoost:{value:0},uAsh:{value:0}};r.fog=new t.FogExp2(u.uFog.value.clone(),.017);let f={quality:e.quality,isMobile:e.isMobile},p=a(t,u);r.add(p.mesh);let h=d(t,u,f);r.add(h.group);let g=v(t,u,f);r.add(g.group);let _=b(t,u,f);r.add(_.group);let y=w(t,e,u,f);r.add(y.group);let x=T(t,u,f);r.add(x.group);let S=new t.HemisphereLight(`#5d6ea8`,`#22170e`,1.1),C=new t.DirectionalLight(`#a9bbff`,1.25);C.position.set(-25,30,-40),r.add(S,C);let E=0,D=0,O=!1,k=0,A=8+Math.random()*5,j=900,M=1;function N(){let e=i.aspect<1;i.fov=e?50:38,i.updateProjectionMatrix();let n=5.4,r=l.z-n,a=e?m(i,r)*.22:Math.min(3.4,Math.max(1.2,m(i,r)*.46));u.uFirePos.value.set(a,0,n),_.group.position.set(a,0,n);let o=g.layout(i,j,M);h.layout(i,u.uFirePos.value,o),x.layout(i,j,M),y.layout(i,new t.Vector3(-m(i,l.z+15)*(e?.3:.6),0,-15))}let P=t=>{g.erupt(u.uTime.value,t),e.emit(`eruption`,{big:t})};async function F(t){let a=n.getRenderTarget();try{n.setRenderTarget(e.stage.rtA);let o=n.compileAsync?n.compileAsync(t,i,r):(n.compile(t,i,r),null);n.setRenderTarget(a),o&&await o}catch{n.setRenderTarget(a)}}function I(){let t=n.getRenderTarget();try{n.setRenderTarget(e.stage.rtA),n.render(r,i)}catch{}n.setRenderTarget(t)}return{toneMap:!1,exposure:1,async init(){N();let t=y.load(i,{late:()=>O}).then(()=>N()).catch(()=>{}),n=F(r);await Promise.race([t,new Promise(t=>setTimeout(t,e.reducedMotion?4e3:1200))]),await n,y.herds.length?await F(y.group):t.then(()=>F(y.group)),I(),e.reducedMotion&&x.seed(),O=!0},resize(e,t,n){j=t,M=n,i.aspect=e/t,N(),_.resize(t,n)},onEnter(){y.setActive(!0),k=0,A=8+Math.random()*5},onLeave(){y.setActive(!1)},event(e,t){e===`flyaway`&&y.flyaway(),e===`burst`&&_.burst(),e===`erupt`&&P(!!t?.big)},update(e,t,n){u.uTime.value=e;let a=n.pointer,d=document.documentElement.dataset.page===`home`?0:Math.min(1,Math.max(0,n.scroll.progress||0)),f=t?1-Math.exp(-t*2):1;E+=(Math.min(1,d*1.25)*.85-E)*f,u.uNight.value=E,p.uniforms.uNight.value=E,p.uniforms.uTime.value=e;let m=s(e);u.uGust.value=m;let v=Math.max(-1.6,Math.min(1.6,(a.active?a.vx:0)*.9));D+=(v+Math.sin(e*.37)*.22-D)*(t?1-Math.exp(-t*2.5):1),u.uWind.value.set(D,0),u.uFireGust.value=c(u.uFirePos.value.x,u.uFirePos.value.z,e,m),t>0&&O&&(k+=t,k>=A&&(P(Math.random()<.28),A=k+20+Math.random()*20));let b=g.update(e),w=b?(Math.sin(e*37)*.6+Math.sin(e*23+1.3)*.4)*b:0,T=b?(Math.sin(e*31+.7)*.6+Math.sin(e*19+2.1)*.4)*b:0;i.position.set(l.x+(a.sx-.5)*.9+w,l.y+d*.55+(.5-a.sy)*.3+Math.sin(e*.17)*.05+T,l.z-d*.4),o.set((a.sx-.5)*.3+w*.4,2.1+d*1.5+T*.4,0),i.lookAt(o),p.mesh.position.copy(i.position),r.fog.color.copy(u.uFog.value).multiplyScalar(1-E*.4),S.intensity=1.1-E*.35,C.intensity=1.25-E*.3,h.update(e),_.update(e,t),x.update(e,t),O&&y.update(e,t,n)},render(e){n.setRenderTarget(e),n.render(r,i)},dispose(){y.dispose()}}}export{E as crossfade,D as default};