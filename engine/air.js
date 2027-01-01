// Light, air and weather shared by everything that is drawn: uniforms, GLSL helpers and the sun/sky colour model.
import * as THREE from 'three';
import { N, CELL, HALF, REGIONS, NR, FROST, GLACIER, clamp, lerp, smooth, rng, weights } from '../world.js';
export const V3 = THREE.Vector3, C = THREE.Color, f1 = v => { const s = String(v); return /[.e]/.test(s) ? s : s + '.'; };
/** GLSL: 1 where the point p (a vec2 of x, z) lies in region k, going by the nearest region centre and no more than 11 km off. */
export const within = (p, k) => { const c = REGIONS[k], v = r => `vec2(${f1(r.x)},${f1(r.z)})`, d = r => Math.hypot(r.x - c.x, r.z - c.z); return `(step(distance(${p},${v(c)}),11000.)` + REGIONS.filter(r => r !== c && d(r) < 22000).map(r => `*step(distance(${p},${v(c)}),distance(${p},${v(r)}))`).join('') + ')'; };

export function makeNoise() { const n = 256, a = new Uint8Array(n * n * 4), r = rng(4), g = []; for (let o = 0; o < 5; o++) { const c = 8 << o; g.push([c, Float32Array.from({ length: c * c * 4 }, () => r())]); }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { let s = 0, A = .5; for (const [c, v] of g) { const x = i / n * c, y = j / n * c, X = x | 0, Y = y | 0; let f = x - X, h = y - Y; f = f * f * (3 - 2 * f); h = h * h * (3 - 2 * h); const q = (a, b) => v[((b % c) * c + a % c) * 4 + k]; s += A * lerp(lerp(q(X, Y), q(X + 1, Y), f), lerp(q(X, Y + 1), q(X + 1, Y + 1), f), h); A *= .5; } a[(j * n + i) * 4 + k] = clamp((s / .97 - .5) * 1.7 + .5, 0, 1) * 255; }
  const t = new THREE.DataTexture(a, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; }

const u = v => ({ value: v });
export const U = { uT: u(0), uSun: u(new V3(0, 1, 0)), uKey: u(new V3(0, 1, 0)), uHor: u(new C()), uZen: u(new C()), uGlow: u(new C()), uSunC: u(new C()), uAmb: u(new C()), uBounce: u(new C()), uDens: u(1e-4), uMist: u(0), uMistH: u(30), uNight: u(0), uMap: u(0), uFi: u(null), uFw: u(null), uFs: u(new THREE.Vector2(1, 18)), uShW: u(new V3(0, 0, 1e5)), uEye: u(new V3()), uWet: u(0), uPud: u(0), uRain: u(0), uCov: u(.4), uStorm: u(0), uWind: u(new THREE.Vector2(1, .4)), uGust: u(.4), uDrift: u(new THREE.Vector2()), uFlash: u(new C(0, 0, 0)), uFlashP: u(new V3()), uNoise: u(null), uH: u(null), uLow: u(null), uNrm: u(null), uF: u(null), uShade: u(null), uDomeA: u(null), uDomeB: u(null), uDomeK: u(0), uMoon: u(new V3(0, 1, 0)), uMoonP: u(new V3()), uMat: u(null), uMatN: u(null), uAvg: u(null), uCloud: u(null), uFrost: u(0), uTreeR: u(2900), uGrassR: u(90), uGrove: u(0), uLamp: u(1), uTownW: u(new THREE.Vector4()), uFine: u(0), uMid: u(0), uIn: u(0), uTown: u(new THREE.Vector4(0, 0, 0, 0)), uTownMap: u(null), uTownP: u(new THREE.Vector4(10, 9, 3, 0)), uCave: u(new THREE.Vector4()), uCaveD: u(new THREE.Vector2(1, 0)), uDepth: u(null), uScene: u(null), uRes: u(new THREE.Vector2()), uPV: u(new THREE.Matrix4()), uIPV: u(new THREE.Matrix4()) };

const TOWNAT = `vec4 townAt(vec2 p){vec2 m=(p-uTown.xy)/(2.*uTown.z)+.5;if(uTown.w<.5||any(lessThan(m,vec2(.004)))||any(greaterThan(m,vec2(.996))))return vec4(0.,0.,0.,1.);return texture2D(uTownMap,m);}`;
export const GL = `
float ign_(){return fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));}
uniform float uT,uDens,uMist,uMistH,uNight,uMap,uWet,uPud,uRain,uCov,uStorm,uGust,uDomeK,uFrost,uTreeR,uGrassR,uGrove;uniform vec3 uSun,uKey,uHor,uZen,uGlow,uSunC,uAmb,uBounce,uEye,uFlash,uFlashP;uniform vec2 uWind,uDrift,uCaveD;uniform vec4 uCave,uTown,uTownP;uniform sampler2D uTownMap;
uniform sampler2D uNoise,uH,uLow,uNrm,uF,uFi,uFw,uShade;uniform vec3 uShW;uniform vec2 uFs;
vec2 muv(vec2 p){return (p+${f1(HALF)})/${f1(CELL)}/${f1(N)}+.5/${f1(N)};}
// mountain shadow (r) and openness to the sky (g). The picture covers 64 km round the eye, or everything on the map
vec4 shadeAt(vec2 p){vec2 u=(p-uShW.xy)/uShW.z+.5;return all(lessThan(abs(u-.5),vec2(.499)))?texture2D(uShade,u):vec4(1.);}
// offsets to the nearest road (xy) and river (zw), from blocks of 16 cells packed side by side; w_ is the river's half-width
vec4 nearAt(vec2 p,out float w_){vec2 c=clamp((p+${f1(HALF)})/${f1(CELL)},vec2(0.),vec2(${f1(N)}-1.001)),b=floor(c/16.),e=floor(texelFetch(uFi,ivec2(b),0).rg*255.+.5);float k=e.x+e.y*256.;if(k<.5){w_=0.;return vec4(127.);}vec2 t=(vec2(mod(k,uFs.x),floor(k/uFs.x))*18.+c-b*16.+1.5)/uFs.y;w_=texture2D(uFw,t).r*255.;return texture2D(uF,t)*255.-128.;}
float h21(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
${TOWNAT}
vec2 h22(vec2 p){float n=h21(p);return vec2(n,h21(p+n+7.1));}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
float cover(vec2 p){vec2 q=p+uDrift;float a=texture2D(uNoise,q/47000.).r*.6+texture2D(uNoise,q/16000.).g*.4;return smoothstep(0.,.55,a-1.05+uCov*1.28);}
float cloudShade(vec3 p){vec2 q=p.xz+uKey.xz/max(uKey.y,.12)*max(1500.-p.y,0.);float c=cover(q);float s=c*smoothstep(.2,.75,texture2D(uNoise,(q+uDrift)/5200.).b*.7+c*.5);return mix(1.,.14,s*(1.-smoothstep(.8,1.,uCov)));}
float mistAt(vec3 p){float low=texture2D(uLow,muv(p.xz)).r;float k=exp(-max(p.y-low,0.)/uMistH);return k*(.35+1.3*texture2D(uNoise,p.xz/1400.+uDrift/2600.).r*texture2D(uNoise,p.xz/420.-uDrift/900.).g*1.6);}
float skyMist(float y){return 1.-exp(-uMist*mistAt(uEye)*uMistH*3./max(y,.03));}
vec3 airColor(vec3 d){float s=max(dot(d,uSun),0.);vec3 a=mix(uHor,uGlow,pow(s,5.)*.75);return a+uFlash*.25;}
vec3 air(vec3 c,vec3 p){vec3 d=p-uEye;float L=length(d);d/=max(L,.001);float y=d.y*L/1500.;float h0=max(uEye.y,0.)/1500.,hf=abs(y)<.001?exp(-h0):(exp(-h0)-exp(-min(h0+y,80.)))/y;vec3 od=vec3(.7,.95,1.35)*L*uDens*hf*(1.+.7*smoothstep(1200.,7000.,L)*(1.-uMap));vec3 a=airColor(d);c=mix(a,c,exp(-od));
if(uMist>.00001&&uMap<.5){float M=min(L,7000.),o=0.;for(int i=0;i<6;i++){float t=(float(i)+.5)/6.;t*=t;o+=mistAt(uEye+d*M*t)*(2.*(float(i)+.5)/36.);}float f=1.-exp(-o*M*uMist);c=mix(c,mix(a,uHor,.5)*1.02,f);}
return c;}
float ripple(vec2 p,out vec2 g){g=vec2(0.);float s=0.;for(int k=0;k<2;k++){vec2 q=p*(k==0?1.:1.37)+float(k)*7.3;vec2 c=floor(q),f=fract(q)-.5;float t=uT*1.5+h21(c)*9.;float n=floor(t);vec2 o=(h22(c+n*3.1)-.5)*.5;float r=length(f-o),a=fract(t);float w=sin((r-a*.42)*46.)*exp(-abs(r-a*.42)*26.)*(1.-a);g+=normalize(f-o+.0001)*w;s+=abs(w);}return s;}
`;
export const DOME = `uniform sampler2D uDomeA,uDomeB;
vec2 duv(vec3 d){float y=clamp(d.y,-.078,1.);float r=sqrt(1.-y)*.96;vec2 q=normalize(d.xz+vec2(1e-6,0.))*r;return q*.5+.5;}
vec4 dome(vec3 d){vec2 q=duv(d);return mix(texture2D(uDomeA,q),texture2D(uDomeB,q),uDomeK);}`;

// ---- a small physical sky, evaluated here for light colours and in sky.js for the picture ----
export const BR = [5.8e-6, 13.5e-6, 33.1e-6], BM = 8e-6, BO = [.65e-6, 1.88e-6, .085e-6], HR = 8000, HM = 1200, RE = 6371e3, RA = 6440e3, POW = 17;
const top = (y, m) => { const b = y * m, c = y * y - RA * RA; return -b + Math.sqrt(Math.max(b * b - c, 0)); };
function depth(y, m, haze) { if (m < 0 && y * y * (1 - m * m) < RE * RE) return null; const L = top(y, m), n = 12; let r = 0, k = 0; for (let i = 0; i < n; i++) { const t = (i + .5) / n * L, h = Math.sqrt(y * y + t * t + 2 * y * t * m) - RE; r += Math.exp(-h / HR); k += Math.exp(-h / HM); } const d = L / n; return BR.map((b, i) => b * r * d + BM * haze * k * d * 1.1 + BO[i] * r * d * 1.2); }
export const transmit = (sy, haze) => { const o = depth(RE + 200, sy, haze); return o ? o.map(v => Math.exp(-v)) : [0, 0, 0]; };
export function skyAt(d, s, haze) { const y0 = RE + 200, m = Math.max(d.y, .012), L = Math.min(top(y0, m), 9e5), n = 20, mu = d.dot(s), pr = .0597 * (1 + mu * mu), g = .76, pm = .1194 * (1 - g * g) * (1 + mu * mu) / ((2 + g * g) * Math.pow(1 + g * g - 2 * g * mu, 1.5)); const o = [0, 0, 0]; let r = 0, k = 0, pt = 0;
  for (let i = 0; i < n; i++) { const e = (i + 1) / n, t1 = e * e * L, dt = t1 - pt, t = (t1 + pt) / 2; pt = t1; const y = Math.sqrt(y0 * y0 + t * t + 2 * y0 * t * m), h = y - RE, a = Math.exp(-h / HR) * dt, b = Math.exp(-h / HM) * dt; r += a; k += b; const sm = (y0 * s.y + t * mu) / y, q = depth(y, sm, haze); if (!q) continue; for (let c = 0; c < 3; c++) { const T = Math.exp(-(BR[c] * r + BM * haze * k * 1.1 + BO[c] * r * 1.2 + q[c])); o[c] += T * (BR[c] * a * (pr + .035) + BM * haze * b * (pm + .02)); } } return o.map(v => v * POW); }

// ---- weather ----
export const WEATHER = {
  clear: { cov: .22, haze: 1, dens: .8, mist: .35, rain: 0, storm: 0, gust: .3 }, fair: { cov: .5, haze: 1.2, dens: 1, mist: .5, rain: 0, storm: 0, gust: .45 }, overcast: { cov: .95, haze: 2, dens: 1.5, mist: .9, rain: 0, storm: .12, gust: .5 },
  drizzle: { cov: .98, haze: 2.4, dens: 2.5, mist: 1.6, rain: .28, storm: .25, gust: .4 }, rain: { cov: 1.02, haze: 3, dens: 6.5, mist: 2, rain: .72, storm: .45, gust: .75 }, storm: { cov: 1.08, haze: 3, dens: 7, mist: 1.8, rain: 1, storm: 1, gust: 1.25 }, fog: { cov: .7, haze: 3, dens: 9, mist: 26, rain: 0, storm: 0, gust: .12 },
};
export const now = { ...WEATHER.fair, wet: 0, pud: 0, name: 'fair', auto: true, next: 150 };
const ORDER = ['fair', 'clear', 'fair', 'overcast', 'drizzle', 'rain', 'storm', 'rain', 'overcast', 'fair', 'fog'];
let step = 0; export const weatherChanged = { fn: null };
export function setWeather(n, instant) { now.name = n; if (instant) { Object.assign(now, WEATHER[n]); now.wet = Math.min(1, now.rain * 1.6); now.pud = smooth(.2, .8, now.rain); } }
export function tickWeather(dt) { if (now.auto) { now.next -= dt; if (now.next < 0) { step = (step + 1) % ORDER.length; setWeather(ORDER[step]); now.next = 100 + Math.random() * 90; weatherChanged.fn?.(); } }
  const w = WEATHER[now.name], k = 1 - Math.exp(-dt / 7); for (const q in w) now[q] += (w[q] - now[q]) * (q === 'rain' ? k * .8 : k); now.wet = clamp(now.wet + (now.rain > .05 ? dt * now.rain * .14 : -dt * .012 * (1 - now.cov * .6)), 0, 1); now.pud = clamp(now.pud + (now.rain > .15 ? dt * now.rain * .05 : -dt * .008), 0, 1); }

// Sun, moon, sky colours and exposure for the current hour, day and weather
const wv = new Float32Array(NR), fogT = new V3(1, 1, 1); let fogD = 1;
export function light(hour, day, cam, ground, dt, snap) { const a = (hour - 6) / 12 * Math.PI, s = U.uSun.value.set(Math.cos(a), Math.sin(a) * .9, .44).normalize(), y = s.y;
  const phase = ((day + hour / 24) % 29.5) / 29.5, ma = a - phase * Math.PI * 2, m = U.uMoon.value.set(Math.cos(ma), Math.sin(ma) * .85, .5).normalize(), full = (1 - Math.cos(phase * Math.PI * 2)) / 2; U.uMoonP.value.copy(s);
  const night = U.uNight.value = 1 - smooth(-.16, .06, y), T = transmit(y, now.haze), over = smooth(.72, 1, now.cov), st = now.storm; const up = new V3(0, 1, 0), side = [new V3(-s.x, .02, -s.z), new V3(s.z, .02, -s.x), new V3(-s.z, .02, s.x)].map(v => v.normalize()), avg = l => l[0].map((_, i) => l.reduce((q, e) => q + e[i], 0) / l.length); const sunSide = new V3(s.x, .03, s.z).normalize();
  let hor = avg(side.map(d => skyAt(d, s, now.haze))), zen = skyAt(up, s, now.haze), glow = skyAt(sunSide, s, now.haze); const tl = T[0] * .3 + T[1] * .59 + T[2] * .11, sunE = T.map(v => lerp(v, tl, .55) * 3.6 * smooth(-.03, .05, y)); glow = glow.map(v => lerp(v, (glow[0] + glow[1] + glow[2]) / 3, .3));
  // Cloud cover replaces blue sky with even grey light
  const grey = (sunE[0] * .3 + sunE[1] * .59 + sunE[2] * .11) * Math.max(y, .03) * .3 + (zen[0] + zen[1] + zen[2]) / 3 * .8, dark = 1 - .62 * st; const ov = l => l.map((v, i) => lerp(v, grey * [.95, 1, 1.07][i] * dark, over)); hor = ov(hor); zen = ov(zen); glow = ov(glow);
  const moonUp = smooth(-.02, .2, m.y) * (1 - over * .9), ml = .012 + .085 * full * moonUp, nb = night * (.0035 + .012 * full * moonUp) * (1 - .5 * st); hor = hor.map((v, i) => v + nb * [.55, .8, 1.3][i] * 1.3); zen = zen.map((v, i) => v + nb * [.45, .7, 1.3][i]); glow = glow.map((v, i) => v + nb * [.6, .8, 1.2][i]);
  const useMoon = y < -.05, key = U.uKey.value.copy(useMoon ? (m.y > .05 ? m : up) : s); if (key.y < .035) { key.y = .035; key.normalize(); } const kd = 1 - .97 * over; const sc = useMoon ? [.62 * ml, .78 * ml, 1.1 * ml].map(v => v * kd * (m.y > .05 ? 1 : .2)) : sunE.map(v => v * kd); U.uSunC.value.setRGB(...sc);
  // Regional air: swamp haze, ash, dust
  const reg = weights(cam.x, cam.z, wv); let f = [0, 0, 0], de = 0; for (let i = 0; i < NR; i++) { for (let c = 0; c < 3; c++) f[c] += wv[i] * REGIONS[i].fog[c]; de += wv[i] * REGIONS[i].dens; } const alt = smooth(200, 2200, cam.y - ground), k = snap ? 1 : 1 - Math.exp(-dt); const M = (f[0] + f[1] + f[2]) / 3; fogT.lerp(new V3(...f.map(v => lerp(lerp(1, v / M, .38), 1, alt))), k); fogD += (lerp(de, 1, alt) - fogD) * k; hor = hor.map((v, i) => v * fogT.getComponent(i)); glow = glow.map((v, i) => v * lerp(1, fogT.getComponent(i), .6));
  U.uHor.value.setRGB(...hor); U.uZen.value.setRGB(...zen); U.uGlow.value.setRGB(...glow); const amb = hor.map((v, i) => (v * .42 + zen[i] * .58) * (1.12 + .4 * over)); U.uAmb.value.setRGB(...amb); U.uBounce.value.setRGB(...amb.map((v, i) => (v * .55 + sc[i] * Math.max(key.y, 0) * .3) * [.2, .18, .13][i]));
  U.uDens.value = fogD * now.dens / 42000 * lerp(1, .14, U.uMap.value); const dawn = smooth(4.2, 5.8, hour) * smooth(9.5, 6.8, hour), dusk = smooth(18, 20.5, hour) * .35 + (hour < 5 ? .5 : 0); U.uMist.value = (now.mist * .00009 * Math.sqrt(fogD) * (1 + 7 * dawn + 2.5 * dusk)); U.uMistH.value = lerp(20, 60, smooth(1, 8, now.mist)) * (1 + .5 * dawn);
  U.uWet.value = now.wet; U.uPud.value = now.pud; U.uRain.value = now.rain; U.uCov.value = now.cov; U.uStorm.value = st; U.uGust.value = now.gust;
  const lum = (amb[0] * .3 + amb[1] * .59 + amb[2] * .11) * .9 + (sc[0] * .3 + sc[1] * .59 + sc[2] * .11) * Math.max(key.y, .06) * .32; return { reg, frost: wv[FROST] + wv[GLACIER], exposure: clamp(.46 * (1 - .5 * night) / Math.pow(Math.max(lum, 1e-4), .8), .5, 11), full, phase, useMoon }; }

// ---- a lit, physically based material with our shadows, wetness and air ----
const LC = (() => { const c = THREE.ShaderChunk.lights_fragment_begin, i = c.indexOf('#if ( NUM_DIR_LIGHTS > 0 )'), j = c.indexOf('#if ( NUM_RECT_AREA_LIGHTS > 0 )'); return c.slice(0, i) + `
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
{ DirectionalLight dl_=directionalLights[0];getDirectionalLightInfo(dl_,directLight);float sh_=csm()*shadeAt(vW.xz).r*cloudShade(vW)*selfShade_;directLight.color*=sh_;RE_Direct(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
#ifdef LEAFY
float bk_=pow(max(dot(geometryViewDir,-directLight.direction),0.),3.)*.9+.28;reflectedLight.directDiffuse+=directLight.color*diffuseColor.rgb*vec3(.4,.48,.15)*bk_*max(0.,.55-dot(geometryNormal,directLight.direction)*.5);
#endif
}
#endif
` + c.slice(j); })();
const CSM = `float selfShade_;float csm(){
#if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 2
if(!receiveShadow)return 1.;vec3 c;
${[0, 1, 2].map(i => `c=vDirectionalShadowCoord[${i}].xyz/vDirectionalShadowCoord[${i}].w;if(all(lessThan(abs(c.xy-.5),vec2(.485)))&&c.z<1.){float s=getShadow(directionalShadowMap[${i}],directionalLightShadows[${i}].shadowMapSize,1.,directionalLightShadows[${i}].shadowBias,directionalLightShadows[${i}].shadowRadius,vDirectionalShadowCoord[${i}]);${i === 2 ? 'vec2 e=abs(c.xy-.5);s=mix(s,1.,smoothstep(.4,.485,max(e.x,e.y)));' : ''}return s;}`).join('\n')}
#endif
return 1.;}`;
export function lit(opt, v = {}, f = {}) { const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, ...opt }); m.defines = { ...m.defines, ...(f.leafy ? { LEAFY: 1 } : {}) }; m.onBeforeCompile = s => { Object.assign(s.uniforms, U, f.uniforms || {}, v.uniforms || {});
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT,uGust;uniform vec2 uWind;uniform vec3 uEye;varying vec3 vW;' + (v.town ? 'uniform vec4 uTown;uniform sampler2D uTownMap;' + TOWNAT : '') + (v.head || '')).replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + (v.normal || '')).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (v.begin || '')).replace('#include <project_vertex>', '#include <project_vertex>\n{vec4 wp_=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwp_=instanceMatrix*wp_;\n#endif\nvW=(modelMatrix*wp_).xyz;}\n' + (v.end || ''));
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nprecision highp sampler2DArray;\n' + GL + 'varying vec3 vW;' + (f.head || '')).replace('#include <lights_pars_begin>', '#include <lights_pars_begin>').replace('void main() {', CSM + '\nvoid main() { selfShade_=1.;float ao_=1.,D=length(vW-uEye);\n').replace('#include <color_fragment>', '#include <color_fragment>\n' + (f.color || '')).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + (f.rough || '')).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + (f.normal || '')).replace('#include <emissivemap_fragment>', f.glow || '').replace('#include <lights_fragment_begin>', LC).replace('#include <aomap_fragment>', `ao_*=mix(1.,shadeAt(vW.xz).g,.85);reflectedLight.indirectDiffuse*=ao_;reflectedLight.indirectSpecular*=ao_*ao_;
#ifdef LEAFY
reflectedLight.indirectSpecular*=.22;
#endif
{vec3 fn_=normalize((vec4(normal,0.)*viewMatrix).xyz),fd_=normalize(uFlashP-vW);reflectedLight.indirectDiffuse+=diffuseColor.rgb*uFlash*(.25+max(dot(fn_,fd_),0.))*ao_;}`).replace('#include <opaque_fragment>', (f.out || '') + '\n#include <opaque_fragment>\ngl_FragColor.rgb=air(gl_FragColor.rgb,vW);' + (f.post || '')); }; m.customProgramCacheKey = () => (v.key || '') + '|' + (f.key || '') + (f.leafy ? 'L' : ''); return m; }
// Shadows are drawn into three nested areas. Things standing near you come first in their lists, so the small sharp area
// can stop after the nearest ones, and the widest area, only used far away, can skip them altogether.
export const NEAR1 = 50, NEAR2 = 175, nestShadow = (m, n) => { let all = 0; m.onBeforeShadow = (r, o, c, sc) => { all = m.count; m.count = sc.right < 27 ? n()[0] : sc.right < 105 ? n()[1] : sc.right < 420 ? all : 0; }; m.onAfterShadow = () => { m.count = all; }; };
// Whole-plant lean with gusts travelling across the land, plus a quick flutter at the tips. "h" is the plant height in metres.
export const SWAY = (h, lean, flutter) => `{vec3 o_=vec3(0.);
#ifdef USE_INSTANCING
o_=(modelMatrix*instanceMatrix[3]).xyz;
#endif
float b_=clamp(max(position.y,0.)/${f1(h)},0.,1.2);float w_=sin(dot(o_.xz,uWind)*.021-uT*1.15)*.5+.5;float g_=uGust*(.3+.7*w_*w_+.15*sin(uT*2.3+o_.x));vec2 l_=uWind*g_*b_*b_*${f1(lean)};float t_=uT*(2.2+uGust*2.)+o_.x*1.7+o_.z*2.3;l_+=vec2(sin(t_+position.y*2.1+position.x*3.),cos(t_*.87+position.z*3.+position.y))*${f1(flutter)}*b_*(.25+g_);
#ifdef USE_INSTANCING
l_=vec2(dot(l_,normalize(instanceMatrix[0].xz)),dot(l_,normalize(instanceMatrix[2].xz)));
#endif
transformed.xz+=l_;transformed.y-=dot(l_,l_)*.35/${f1(h)};}`;
