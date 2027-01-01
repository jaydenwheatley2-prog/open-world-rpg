// The hero: loads the body built by tools/hero, draws it in an anime style that still takes the world's own light, and brings it to life.
// Motion: hero-gait.js moves the bones (from recordings of real people, fitted to the ground each frame), hero-face.js the face, hero-drape.js the cloak and skirt.
import * as THREE from 'three';
import { U, V3, lit } from './air.js';
import { makeGait } from './hero-gait.js';
import { makeFace } from './hero-face.js';
import { makeDrape } from './hero-drape.js';

const TYPES = { f4: Float32Array, u1: Uint8Array, u2: Uint16Array, i2: Int16Array, u4: Uint32Array };
const bitmap = async f => createImageBitmap(await (await fetch('textures/' + f)).blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
async function strip(f, aniso) { const im = await bitmap(f), n = im.width, k = im.height / n, c = document.createElement('canvas'); c.width = n; c.height = im.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); const t = new THREE.DataArrayTexture(new Uint8Array(g.getImageData(0, 0, n, im.height).data.buffer), n, n, k); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; t.needsUpdate = true; return t; }

// ---------- looks: change these freely ----------
/** Hair colours: [lit, shaded, shine], and if wanted a colour for the ends of long hair */
export const HAIRS = { brunette: ['#654638', '#3a2621', '#c09a82'], black: ['#302d2c', '#1b1819', '#77706e'], silver: ['#d5dae6', '#969dbb', '#ffffff'], honey: ['#ffb876', '#cf834c', '#fff6e4', '#ee8292'], peach: ['#f2b488', '#c97f5e', '#fff1e2'], blonde: ['#f0cd7c', '#bd8743', '#fff3c4'], red: ['#c2482f', '#76221f', '#ffa277'], blue: ['#4c7fc4', '#2a4684', '#b5dcff'] };
/** Eye colours: [top, bottom] of the iris */
export const EYES = { brown: ['#2b140c', '#8f5836'], pink: ['#701434', '#f2688a'], grey: ['#2f2d2c', '#75706b'], blue: ['#15336e', '#5fa8ea'], green: ['#12432f', '#62b878'], amber: ['#6b3208', '#f0ac3c'], violet: ['#3a1c6b', '#a884ec'] };
/** First style named is the one worn at the start; hair and eyes name the colours worn at the start */
export const LOOKS = {
  boy: { styles: { cropped: 'Cropped', tousled: 'Tousled', spiky: 'Wild', curtain: 'Parted', swept: 'Swept back', topknot: 'Topknot', tied: 'Tied back', curly: 'Curly' }, hair: 'black', skin: '#fbc9a2', eyes: 'grey', ex: 36, ew: 21.5, lid: [5.5, 9.8, .8, 7.4], lash: 3.5, girl: 0, iris: [6.7, 7.4], browY: 29, browW: 3.7, slant: -1, noseY: -38, mouthY: -68, mouthW: 17 },
  girl: { styles: { long: 'Long', bob: 'Short', ponytail: 'Ponytail', twintails: 'Twin tails', braid: 'Side braid', bun: 'Bun', wavy: 'Wavy' }, hair: 'brunette', skin: '#ffd9c2', eyes: 'brown', ex: 43, ew: 22, lid: [3.2, 13, 6.5, 15.2], lash: 4.6, girl: 1, iris: [13.6, 14.8], browY: 34, browW: 2.2, slant: .6, noseY: -26, mouthY: -59, mouthW: 15 },
};
/** Clothes both can wear; the first is worn at the start. Each is cut in tools/hero. */
export const OUTFITS = { adventurer: 'Adventurer', ranger: 'Ranger' };
/** cuts that leave the forehead free of a fringe's shadow */
const BARE = ['curtain', 'cropped', 'swept', 'topknot', 'tied'];
const LINE = '#4a2a2c', rgb = s => new THREE.Color(s), gl = s => { const c = rgb(s); return `vec3(${c.r.toFixed(4)},${c.g.toFixed(4)},${c.b.toFixed(4)})`; }, n1 = v => Number(v).toFixed(3);

// ---------- cel shading ----------
// Two flat tones split by the sun, on top of an even wash of sky light; candles, hearths and street lamps add to both.
const HOME = { value: 0 }, INK = { value: .003 }, NT = 'vec3 nT_;', FIRE = `{float lamp_=townAt(vW.xz).b*smoothstep(.3,.9,uNight+uStorm*.35)*(1.-uHome);vec3 fn_=normalize((vec4(nT_,0.)*viewMatrix).xyz);float h_=.72+.28*smoothstep(-.05,.05,dot(fn_,normalize(vec3(.35,.55,.6))));totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.72,.50)*uLamp*h_*(uHome*.50+lamp_*.9)+diffuseColor.rgb*uAmb*uNight*(1.-uHome)*.9;ao_*=mix(1.,.32,uHome);}`;
const FLAT = 'nT_=normal;normal=normalize(mix(normal,normalize((viewMatrix*vec4(0.,1.,.0,0.)).xyz),.75));';
const toon = (tint, edge = .10, soft = .035, high = 1) => `{vec3 L_=normalize((viewMatrix*vec4(uKey*vec3(1.,${n1(high)},1.),0.)).xyz);float sh_=csm()*texture2D(uShade,muv(vW.xz)).r*cloudShade(vW);lit_=smoothstep(${n1(edge - soft)},${n1(edge + soft)},dot(nT_,L_)-dark_)*sh_;vec3 amb_=reflectedLight.indirectDiffuse;outgoingLight=totalEmissiveRadiance+mix(${tint}*(amb_*1.30+diffuseColor.rgb*uSunC*.085*sh_),amb_*1.22+diffuseColor.rgb*uSunC*.27,lit_);}`;
const cel = (o, v, f, shift) => { const m = lit({ roughness: 1, ...o }, v, { ...f, uniforms: { ...f.uniforms, uHome: HOME }, head: 'uniform float uHome,uLamp;float dark_,lit_;' + NT + (f.head || ''), color: 'dark_=0.;' + (f.color || ''), normal: FLAT + (f.normal || ''), glow: (f.glow || '') + FIRE, out: toon(f.tint || 'vec3(.74,.70,.84)', f.edge, f.soft, f.high) + (f.out || '') });
  // the head and hair do not cast soft-edged shadows on themselves: their shadows are looked up a little nearer the sun
  if (shift) { const old = m.onBeforeCompile; m.onBeforeCompile = s => { old(s); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 uKey;').replace('#include <shadowmap_vertex>', `worldPosition.xyz+=uKey*${n1(shift)};\n#include <shadowmap_vertex>`); }; const k = m.customProgramCacheKey; m.customProgramCacheKey = () => k() + 'sh' + shift; } return m; };
// ink outline: the same shape once more, a little fatter, inside out and dark
const outline = (v, f) => lit({ roughness: 1, side: THREE.BackSide }, { ...v, uniforms: { ...v.uniforms, uInk: INK }, head: 'attribute vec3 aS;uniform float uInk;' + (v.head || '') }, { ...f, uniforms: { ...f.uniforms, uHome: HOME }, head: 'uniform float uHome,uLamp;' + NT + (f.head || ''), normal: FLAT, glow: FIRE, out: 'outgoingLight=totalEmissiveRadiance+reflectedLight.indirectDiffuse+diffuseColor.rgb*uSunC*.06;' });

const LAG = { value: new V3() };
const SWAYH = '{float k_=max(aA.x,0.)*aA.x*aA.w*2.4;transformed+=(uLag+vec3(sin(uT*2.1-aA.x*4.+aA.y*2.+position.x*5.),0.,cos(uT*1.7-aA.x*3.5+aA.y*3.))*(.009+.024*uGust))*k_;}';

function materials(tex, K) {
  const skinC = gl(K.skin), pink = 'vec3(.93,.60,.56)';
  const skin = cel({}, { key: 'askin' + K.girl }, { key: 'askin' + K.girl, tint: pink, color: `diffuseColor.rgb=${skinC};` }, .06), skinInk = outline({ key: 'askink', begin: 'transformed+=normalize(aS)*uInk*.75;' }, { key: 'askink', color: `diffuseColor.rgb=${gl(LINE)};` });

  // ---- the face, drawn in millimetres on the front of the head ----
  const ink = Object.fromEntries([['uLidL', new THREE.Vector4(0, 0, 0, 0)], ['uLidR', new THREE.Vector4(0, 0, 0, 0)], ['uBrows', new THREE.Vector4()], ['uMouth', new THREE.Vector4()], ['uMore', new THREE.Vector4()], ['uGaze', new THREE.Vector2()], ['uCamL', new V3(0, 0, 3)], ['uIrisA', new THREE.Color()], ['uIrisB', new THREE.Color()], ['uHairA', new THREE.Color()], ['uHairB', new THREE.Color()], ['uHairC', new THREE.Color()], ['uFringe', 1], ['uHairD', new THREE.Color()], ['uPart', new THREE.Vector4(0, .05, 0, -.03)]].map(([k, v]) => [k, { value: v }]));
  const FV = { uniforms: { uMouth: ink.uMouth }, head: 'attribute vec4 aA;attribute vec3 aT;uniform vec4 uMouth;varying vec3 vF;varying vec4 vA;', begin: 'transformed+=vec3(0.,-.0115,-.0035)*aA.x*uMouth.x*(1.-.25*uMouth.w);', end: 'vF=aT;vA=aA;' };
  const faceF = { key: 'aface' + K.girl, uniforms: ink, tint: pink, edge: .0, high: .3, head: `varying vec3 vF;varying vec4 vA;float over_;uniform vec4 uLidL,uLidR,uBrows,uMouth,uMore;uniform vec2 uGaze;uniform vec3 uCamL,uHairA,uHairB,uIrisA,uIrisB;uniform float uFringe;float px_;vec3 shine_;
float on_(float d){return clamp(.5-d/px_,0.,1.);}
/** a hair from a to b: r thick at the root, a point at the tip, bowed to its left by bend */
float hair_(vec2 q,vec2 a,vec2 b,float bend,float r){vec2 d=b-a;float l=length(d);d/=l;q-=a;float x=dot(q,d),t=clamp(x/l,0.,1.),y=dot(q,vec2(-d.y,d.x))-bend*4.*t*(1.-t);return on_(length(vec2(x-t*l,y/sqrt(1.+16.*bend*bend*(1.-2.*t)*(1.-2.*t)/(l*l))))-r*pow(1.-t,.8)-.14);}
/** heights of the upper and lower lid at u, from the inner corner (-1) to the outer (1). The lids end apart in height: the lower one leaves the upper like a bowl */
vec3 lids_(float u,vec4 lid){float v=min(abs(u),1.),f=1.-v*v,ends=mix(${n1(K.lid[0])},${n1(K.lid[2])},clamp(u*.5+.5,0.,1.)),w=abs(clamp(u,-1.,1.)+.14*f);
 float open=ends+${n1(K.lid[1] - (K.lid[0] + K.lid[2]) / 2)}*(1.-pow(w,2.3))+3.*lid.w*f,deep=${n1(K.lid[3])}*(1.+.12*lid.w)*(1.-.62*lid.y);
 float low=ends-(ends+deep)*pow(max(0.,1.-pow(v,${K.girl ? '2.5' : 'u>0.?2.1:3.2'})),${K.girl ? '.62' : 'u>0.?.85:.5'}),mid=mix(ends*.25-deep*.7*f,${n1(K.lid[1] * .48)}*f,lid.z),up=mix(open,mid,lid.x);return vec3(up,mix(min(low,mix(low,mid,lid.z*lid.x)),up,smoothstep(.55,1.,lid.x)),open);}
void eye_(inout vec3 c,vec2 p,float s,vec4 lid,vec2 brow){
 vec2 q=vec2(p.x*s-${n1(K.ex)},p.y);float u=q.x/${n1(K.ew)},v=min(abs(u),1.),shut=lid.x,hap=lid.z;if(abs(u)>1.7||p.y<-32.||p.y>48.)return;
 float um=u*u;vec3 l_=lids_(u,lid);float up=l_.x,low=l_.y,open=l_.z;if(u>1.)up+=(u-1.)*${n1(K.girl ? 2.5 : -4)};
 float in_=on_(q.y-up)*on_(low-q.y)*on_((abs(u)-1.)*${n1(K.ew)});
 vec3 V=normalize(uCamL-vF);vec2 par=V.xy/max(V.z,.35)*vec2(s,1.)*-2.2;
 vec2 r=vec2(${n1(K.iris[0])},${n1(K.iris[1])})*(1.-.10*max(lid.w,0.)),k=q-vec2(uGaze.x*s*13.,uGaze.y*11.+${n1(K.girl ? -.4 : 1.2)})+par+vec2(1.2,0.);float d=length(k/r);
 vec3 w=mix(vec3(1.,.955,.92),vec3(.76,.69,.72),on_(up-${n1(K.lid[1] * .22)}-q.y)*.8);
 float g=clamp(.5-k.y/r.y*.5,0.,1.);vec3 i=mix(uIrisA,uIrisB,smoothstep(.30,.95,g));i=mix(i,i*1.35+.03,on_((length((k+vec2(0.,r.y*.42))/(r*vec2(.62,.40)))-1.)*4.)*.6);
 i=mix(i,uIrisA*${n1(K.girl ? .42 : .75)},smoothstep(${K.girl ? '.80,.95' : '.86,.98'},d));float pu=length((k-vec2(0.,r.y*.04))/r);i=mix(i,uIrisA*.16,${K.girl ? '1.-smoothstep(.20,.40,pu)' : 'on_((pu-.17)*r.x)'});i*=mix(1.,.55,on_(up-${n1(K.lid[1] * .28)}-q.y));
 w=mix(w,i,on_((d-1.)*r.x));vec2 e=vec2(k.x*s,k.y);
 ${K.girl ? 'float hl=max(max(on_(length((e-vec2(.24,.44)*r)/vec2(1.,1.1))-r.x*.26),on_(length((e-vec2(-.36,.24)*r)/vec2(1.,1.15))-r.x*.15)),max(on_(length(e-vec2(-.50,-.52)*r)-r.x*.09),on_(length(e-vec2(.56,-.46)*r)-r.x*.10)));' : 'float hl=on_(length(e-vec2(-.36,.34)*r)-r.x*.26);'}w=mix(w,vec3(1.),hl);c=mix(c,w,in_);shine_+=vec3(hl*in_);
 vec3 dark=mix(vec3(.030,.016,.022),uHairB*.25,${n1(K.girl ? .12 : .35)});
 // the upper lid: one brush stroke, a point at each end
 float th=${n1(K.lash)}*${K.girl ? 'mix(.30,1.,smoothstep(-.9,.45,u))*smoothstep(-1.12,-.70,u)*(1.-smoothstep(.98,1.42,u))' : 'smoothstep(-1.16,-.25,u)*(1.-smoothstep(.35,1.20,u)*.96)*step(u,1.2)'}*mix(1.,.72,shut);
 float lash=on_(abs(q.y-up-th*.36)-th*.5)*step(.12,th),lo=0.;
 ${K.girl ? 'if(q.x>2.){' + [[.38, 2.8, 3.4, -.35, .7], [.58, 5.0, 5.0, -.6, .95], [.77, 7.6, 5.8, -.9, 1.15], [.94, 9.0, 4.8, -1.0, 1.25], [1.04, 10.0, 2.0, -1.0, 1.3], [1.02, 8.5, -1.8, -.6, 1.0]].map(([a, x, y, b, r]) => `{vec2 o=vec2(${n1(a * K.ew)},lids_(${n1(a)},lid).x+${n1(a > 1 ? .6 : 2.4)});lash=max(lash,hair_(q,o,o+vec2(${n1(x)},mix(${n1(y)},${n1(-3.5 + a)},shut)),${n1(b)},${n1(r)}));}`).join('')
  + 'float ls=1.-smoothstep(.3,.7,shut);' + [[.26, .5, -3.6, .35], [.40, 1.6, -4.5, .5], [.54, 2.6, -3.9, .5], [.84, 4.3, -3.0, .6], [.95, 5.0, -1.5, .6]].map(([a, x, y, b]) => `{vec2 o=vec2(${n1(a * K.ew)},lids_(${n1(a)},lid).y-1.1);lo=max(lo,hair_(q,o,o+vec2(${n1(x)},${n1(y)}),${n1(b)},.42)*ls);}`).join('') + '}' : ''}
 // the lower lid is only hinted at: a fine line that starts under the iris and breaks off before the corner
 lo=max(lo,on_(abs(q.y-low+.3)-${K.girl ? '.62*smoothstep(-.50,.10,u)*(1.-smoothstep(.45,.80,u))' : '.42*smoothstep(-.70,-.1,u)*(1.-smoothstep(.40,.66,u))'})*step(${K.girl ? '-.48,u)*step(u,.78' : '-.66,u)*step(u,.64'})*(1.-smoothstep(.5,.9,shut)));
 ${K.girl ? '' : `lo=max(lo,on_(abs(q.y-low+1.9-(u-.8)*3.)-.40*smoothstep(.50,.72,u)*(1.-smoothstep(.85,1.04,u)))*step(.52,u)*step(u,1.03)*(1.-shut));
 float y0=lids_(-.2,lid).y;c=mix(c,vec3(.55,.26,.13),.20*exp(-pow((q.x+4.5)/6.,2.)-pow((q.y-y0+3.6)/2.2,2.)));` + [[-9.5, 1.5, -2.6, 1.0], [-10.5, 2.2, -4.2, 1.2], [-7.5, 1.0, -5.7, .9]].map(([a, b, y, s]) => `lo=max(lo,hair_(q,vec2(${n1(a)},y0+${n1(y + s)}),vec2(${n1(b)},y0+${n1(y - s * .4)}),-.2,.34)*.85);`).join('') + 'if(s<0.)lo=max(lo,on_(length(q-vec2(13.,-19.))-.85));'}
 // the fold above the lid
 float fy=mix(up,open,.55)+${K.girl ? 'th*.8+2.9+1.2*max(0.,u)' : '7.6-1.5*u*u+(up-open)*.2'},cr=on_(abs(q.y-fy)-${K.girl ? '.46' : '.36'}*${K.girl ? 'smoothstep(-.85,-.1,u)*(1.-smoothstep(.55,.98,u))' : 'smoothstep(-.62,-.2,u)*(1.-smoothstep(.25,.66,u))'})*step(${K.girl ? '-.82,u)*step(u,.96' : '-.60,u)*step(u,.64'});
 ${K.girl ? 'c=mix(c,vec3(.93,.40,.38),.42*on_(up+th*.8-q.y)*on_(q.y-fy)*smoothstep(.0,.65,u)*(1.-smoothstep(.95,1.15,u)));' : ''}
 c=mix(c,dark,max(lash,max(lo*.92,cr*.72)));
 // the brow: ${K.girl ? 'a slim arch, fine at both ends' : 'cut off at a slant near the nose, then a long taper'}
 float bu=(u+${n1(K.girl ? .02 : .12)})/${n1(K.girl ? 1.10 : 1.26)},by=${n1(K.browY)}+brow.x*5.2+(${n1(K.slant)}+brow.y*${n1(K.girl ? 7.2 : 7.4)})*bu+${n1(K.girl ? 3.6 : 1.7)}*(1.-bu*bu)*(1.-.5*abs(brow.y)),bs=bu+(q.y-by)*${n1(K.girl ? 0 : .035)},bt=${n1(K.browW)}*${K.girl ? 'smoothstep(-1.05,-.25,bs)*pow(max(0.,1.-smoothstep(-.1,1.06,bs)),.6)' : 'smoothstep(-1.03,-.96,bs)*mix(.74,1.,smoothstep(-1.,-.35,bs))*pow(max(0.,1.-smoothstep(-.35,1.08,bs)),.62)'};
 float brow_=on_(abs(q.y-by)-bt*.5)*step(.1,bt)*step(abs(bu),1.12);over_=max(over_,max(brow_*.8,lash));c=mix(c,uHairB*${n1(K.girl ? .11 : .20)}+vec3(.02,.01,.01),brow_);}` , color: `diffuseColor.rgb=${skinC};px_=1.;over_=0.;shine_=vec3(0.);if(vF.x>-5.){vec2 p=vF.xy*1000.;px_=max(length(vec2(dFdx(p.x),dFdy(p.x))),length(vec2(dFdx(p.y),dFdy(p.y))))*1.15+1e-4;vec3 c=diffuseColor.rgb;float ax=abs(p.x);
if(vF.z>.012){
 float bl=exp(-pow((ax-43.)/12.,2.)-pow((p.y+21.)/7.,2.));c=mix(c,vec3(1.,.36,.30),bl*(${n1(K.girl ? .34 : .05)}+.34*uMore.z));
 float ha=0.;for(int i=0;i<3;i++){float hx=ax-37.-float(i)*5.5-(p.y+21.)*.35;ha=max(ha,on_(abs(hx)-.5)*step(abs(p.y+21.),3.2));}c=mix(c,vec3(.80,.22,.18),ha*smoothstep(.3,.6,uMore.z)*.6);
 float zz=${n1(K.girl ? 47 : 26)}+6.*abs(fract(p.x/19.+.5)-.5)*2.+ax*.10;dark_+=2.*on_(zz-p.y)*uFringe;
 ${K.girl ? 'c=mix(c,vec3(1.,.52,.40),on_(length((p-vec2(.6,' + n1(K.noseY + 2.5) + '))/vec2(2.6,3.6))-1.)*.55);c=mix(c,vec3(.62,.25,.20),on_(length((p-vec2(.4,' + n1(K.noseY - 2.5) + '))/vec2(1.3,.75))-1.)*.8);' : 'c=mix(c,vec3(.30,.12,.09),on_(abs(p.x-2.2+(p.y+' + n1(-K.noseY) + ')*.55)-.62*(1.-abs(p.y+' + n1(-K.noseY) + ')/3.4))*on_(abs(p.y+' + n1(-K.noseY) + ')-3.)*.85);'}
 float hw=${n1(K.mouthW)}*(1.+uMouth.z)*(1.-.52*uMouth.w),mx=p.x-uMore.y*2.,mv=clamp(mx/hw,-1.,1.),yc=${n1(K.mouthY)}+uMouth.y*${n1(K.girl ? 3.8 : 4.4)}*(mv*mv-.35)+uMore.y*mv*1.9,bow=pow(max(0.,1.-mv*mv),.55),o=uMouth.x;
 float yu=yc+o*bow*mix(1.5,5.,uMouth.w),yl=yc-o*bow*mix(11.5,9.,uMouth.w)*${n1(K.girl ? .85 : 1)};float im=on_(p.y-yu)*on_(yl-p.y)*on_(abs(mx)-hw)*smoothstep(.02,.09,o);
 vec3 m=vec3(.30,.045,.05);m=mix(m,vec3(.86,.26,.24),on_(length((vec2(mx,p.y)-vec2(0.,yl-.5))/vec2(hw*.66,4.6*o+.6))*4.-4.));m=mix(m,vec3(.96),on_(yu-2.6*min(1.,o*2.5)-p.y)*uMore.x);c=mix(c,m,im);
 float lt=.80*pow(max(0.,1.-pow(abs(mx/hw),5.)),.6);float ml=mix(on_(abs(p.y-yc)-lt),max(on_(abs(p.y-yu)-.65),on_(abs(p.y-yl)-.65)),smoothstep(.02,.09,o))*on_(abs(mx)-hw-.4);c=mix(c,vec3(.26,.07,.065),ml);
 float ll=on_(abs(p.y+${n1((K.girl ? 5 : 6.5) - K.mouthY)}+o*12.)-.42)*on_(abs(p.x)-3.2*(1.-.5*o));c=mix(c,vec3(.66,.28,.23),ll*(1.-smoothstep(.2,.5,o)));
 eye_(c,p,1.,uLidL,uBrows.xy);eye_(c,p,-1.,uLidR,uBrows.zw);}
 // roots: the scalp takes the colour of the hair
 float line_=${n1(K.girl ? 66 : 86)}-${n1(K.girl ? 18 : 30)}*smoothstep(${K.girl ? '32.' : '18.'},60.,ax)-58.*smoothstep(.052,.026,vF.z)-${n1(K.girl ? 46 : 48)}*smoothstep(-.004,-.034,vF.z);float rt=on_(line_-p.y)*step(.5,vA.y+vA.z*0.);if(vA.z>.5)c=mix(c,mix(uHairA,uHairB,${n1(K.girl ? .3 : .5)}),rt);
 diffuseColor.rgb=c;}dark_+=vA.w*2.;`, out: 'outgoingLight+=shine_*(uAmb*.35+uSunC*.05*lit_);' };
  const face = cel({}, { ...FV, key: 'aface' }, faceF, .35);
  // As in the drawings, brows and lashes also show through hair that hangs in front of them: they are drawn once more, 5 cm nearer in depth only, and fade as the head turns away
  const over = cel({ transparent: true, depthWrite: false }, { ...FV, key: 'aover' }, { ...faceF, key: 'aover' + K.girl, color: faceF.color + 'dark_=0.;diffuseColor.rgb=mix(vec3(.030,.016,.022),uHairB*.16,.4);diffuseColor.a=over_*.97*smoothstep(.35,.62,normalize(uCamL-vF).z);if(diffuseColor.a<.02)discard;' }, .35);
  { const old = over.onBeforeCompile; over.onBeforeCompile = s => { old(s); s.vertexShader = s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n{vec4 n_=projectionMatrix*(mvPosition+vec4(0.,0.,.05,0.));gl_Position.z=n_.z/n_.w*gl_Position.w;}'); }; }
  const faceInk = outline({ ...FV, key: 'afaceink', begin: FV.begin + 'transformed+=normalize(aS)*uInk*.8*aA.y;' }, { key: 'afaceink', head: 'varying vec3 vF;varying vec4 vA;', color: `if(vA.y<.5||(vA.z>.5&&abs(vF.y+.0165)<.038&&abs(vF.z+.002)<.026)||(vA.z<.5&&vF.x*vF.x>.0036&&vF.z>-.006))discard;diffuseColor.rgb=${gl(LINE)};` });

  // ---- clothes: woven cloth that creases, grained and scuffed leather, beaten metal, raised gold thread ----
  const GV = { key: 'agear', head: 'attribute vec3 aR,aRN,aC;attribute vec4 aA;varying vec3 vR,vRN,vC_;varying vec4 vA;', end: 'vR=aR;vRN=aRN;vC_=aC;vA=aA;' };
  const gear = cel({ side: THREE.DoubleSide }, GV, { key: 'agear', edge: .22, soft: .30, uniforms: { uCloth: { value: tex.cloth } }, head: `uniform sampler2DArray uCloth;varying vec3 vR,vRN,vC_;varying vec4 vA;float mt_,hg_,sh1_,fz_;
float tri_(float l,float s){vec3 w=pow(abs(normalize(vRN)),vec3(5.));w/=w.x+w.y+w.z;vec3 p=vR*s;float o=0.;if(w.x>.05)o+=texture(uCloth,vec3(p.zy,l)).b*w.x;if(w.y>.05)o+=texture(uCloth,vec3(p.xz,l)).b*w.y;if(w.z>.05)o+=texture(uCloth,vec3(p.xy,l)).b*w.z;return o;}`,
    color: `{int k=int(vA.x+.5);float e=vA.y;int tag=int(vA.w+.5);mt_=(k==3||k==7)?1.:0.;vec3 c=vC_;float t=tri_(k==1?1.:k==2?2.:k==3?3.:0.,k==1?14.:k==2?16.:6.5),big=texture2D(uNoise,vR.xy*1.7+vR.z).r;float near_=exp(-D*.28),cl_=(k==1||k==2||k==5)?1.:0.,lt_=(k==0||k==4)?1.:0.;
// creases: long soft folds pulled along the cloth, closer together round elbows and waist, and a few sharp ones between them
float an_=atan(vR.z,abs(vR.x)>.2?vR.y-1.3:vR.x);vec2 fp_=abs(vR.x)>.2?vec2(vR.x*2.1+an_*.07,an_*.11):vec2(vR.x*1.5+vR.y*.35+an_*.1,vR.y*.42);float f1_=texture2D(uNoise,fp_).r,f2_=texture2D(uNoise,fp_*2.3+.37).g,fo_=(f1_-.5)*.9+(.5-abs(f2_-.5)*2.)*.35;hg_=cl_*fo_*.022+(t-.5)*(k==1?.0011:k==2?.0009:k==3?.0006:.0016)*near_;
float lum_=dot(c,vec3(.3,.59,.11));c=mix(vec3(lum_),c,cl_>.5?.80:.9);c*=1.+(t-.5)*mix(.5,.3,cl_)*near_+(big-.5)*.34+cl_*(fo_-.1)*.5;
// wear: scuffs on leather, dust and mud low down, grime in the metal
float sc_=smoothstep(.58,.72,texture2D(uNoise,vR.xy*4.1+vR.zx*2.3).g+(t-.5)*.5);c=mix(c,c*1.5+.012,lt_*sc_*.5);float mud_=smoothstep(.42,.04,vR.y)*(.35+.65*texture2D(uNoise,vR.xy*5.+vR.z*3.).b);c=mix(c,vec3(.085,.062,.04),mud_*.55*(1.-mt_));c=mix(c,c*vec3(.45,.42,.4),mt_*smoothstep(.45,.3,big)*.6);sh1_=mix(.10,.34,lt_)*(.6+.8*sc_);fz_=cl_;
if(k==0||k==4)c=mix(c,c*1.45+.01,smoothstep(.0052,.0042,e)*.8);
float dash=step(.38,fract((vR.x*.7+vR.y+vR.z*.7)*70.));if((tag==1||tag==2)&&k==0)c=mix(c,vec3(.75,.55,.30),smoothstep(.0019,.0012,abs(e-.0115))*dash);
if(tag==3||tag==4){float w0=tag==4?.030:.020,y=(e-.0035)/(w0-.0035);if(y>0.&&y<1.){float x=tag==4?(vR.x+vR.y)*40.:(vR.x+vR.y*.6+vR.z)*46.;float kn=smoothstep(.20,.14,abs(y-.5-.30*sin(x*3.1416)))+smoothstep(.20,.14,abs(y-.5+.30*sin(x*3.1416))),rim=step(y,.12)+step(.88,y);float th_=.78+.3*sin((x*1.3+y*9.)*18.);kn=clamp(kn+rim,0.,1.);c=mix(c*.5,vec3(.62,.42,.15)*th_,kn);hg_+=kn*.0016;sh1_=mix(sh1_,.5,kn);}}
if(tag==5){float f=fract(vR.x/.0417),fw=fwidth(vR.x/.0417),w=fwidth(e)+1e-5;vec2 b=smoothstep(vec2(.0055,.0024)+w,vec2(.0055,.0024),abs(e-vec2(.022,.036)));c=mix(c,vec3(.86,.60,.20),max(b.x,b.y));c*=mix(1.,.62,smoothstep(.72,1.,f)*(1.-smoothstep(.98,1.,f)))*mix(1.,.45,(1.-smoothstep(.03,.03+fw,f)));}
dark_+=.55*(1.-smoothstep(.42,.62,vA.z));c*=mix(1.,.62,uWet*step(float(k),2.5));diffuseColor.rgb=c;}`,
    normal: '{vec3 sx_=dFdx(-vViewPosition),sy_=dFdy(-vViewPosition),a_=cross(sy_,nT_),b_=cross(nT_,sx_);float dt_=dot(sx_,a_);vec3 g_=sign(dt_)*(dFdx(hg_)*a_+dFdy(hg_)*b_);vec3 n_=normalize(abs(dt_)*nT_-g_*min(1.,1.6*exp(-D*.1)));nT_=n_;normal=normalize(mix(n_,normal,.35));}',
    out: '{vec3 V_=normalize(vViewPosition),H_=normalize(V_+normalize((viewMatrix*vec4(uKey,0.)).xyz));float nv_=max(dot(nT_,V_),0.),sp_=pow(max(dot(nT_,H_),0.),mix(mix(26.,10.,fz_),90.,mt_));outgoingLight+=uSunC*lit_*sp_*mix(vec3(sh1_*.16*(1.-fz_)),diffuseColor.rgb*1.5,mt_)+diffuseColor.rgb*fz_*pow(1.-nv_,3.)*(uAmb*.9+uSunC*.05*lit_);}{vec3 r_=reflect(-normalize(vViewPosition),nT_);float s_=smoothstep(.45,.52,r_.y)*(1.-smoothstep(.72,.78,r_.y))*mt_;outgoingLight+=diffuseColor.rgb*s_*(uAmb*1.1+uSunC*.22*lit_+vec3(1.,.7,.4)*uLamp*uHome*.4);}' });
  const gearInk = outline({ key: 'agearink', head: 'attribute vec3 aC;varying vec3 vC_;', begin: 'transformed+=normalize(aS)*uInk*.42;', end: 'vC_=aC;' }, { key: 'agearink', head: 'varying vec3 vC_;', color: `diffuseColor.rgb=mix(vC_*.12,${gl(LINE)}*.35,.4);` });

  // ---- hair: two tones, inked strands along each lock and a zigzag ring of shine ----
  const HU = { uHairA: ink.uHairA, uHairB: ink.uHairB, uHairC: ink.uHairC, uHairD: ink.uHairD, uPart: ink.uPart }, HV = { uniforms: { uLag: LAG }, head: 'attribute vec4 aA;uniform vec3 uLag;varying vec4 vA;varying vec3 vR;', begin: SWAYH, end: 'vA=aA;vR=position;' };
  const hair = cel({}, { ...HV, key: 'ahair' }, { key: 'ahair' + K.girl, uniforms: HU, edge: .16, soft: .03, tint: 'vec3(1.)', head: `varying vec4 vA;varying vec3 vR;uniform vec3 uHairA,uHairB,uHairC,uHairD;uniform vec4 uPart;float ring_;float h1_(float n){return fract(sin(n*91.7+3.1)*4375.5);}
float wave_(float u){return .5+.5*sin(u*2.3+sin(u*5.1)*1.3);}`, color: `{float a=vA.z,t=vA.x,s=0.;vec3 h=(vR-vec3(${K.head.map(n1).join()}))/${n1(K.size)};
// u runs round the head along the parting, so lines of equal u follow the way the hair is combed
vec2 g=uPart.xy-uPart.zw,o=h.xz-uPart.zw;float k=clamp(dot(o,g)/dot(g,g),0.,1.);vec2 e=o-g*k;float r=length(e),ang=atan(abs(e.x)+1e-5,e.y),u=(ang*1.5-k*2.6)*(e.x<0.?-1.:1.),top=smoothstep(.03,.06,h.y);
if(t<.0){for(int i=0;i<2;i++){float f=u*(i==0?3.1:4.7)+float(i)*.37,id=floor(f),x=abs(fract(f)-.5),w=fwidth(f)+1e-4,r0=.010+.05*h1_(id+float(i)*40.),r1=r0+.03+.05*h1_(id+9.);s=max(s,(1.-smoothstep(w*.35,w*1.1,x))*smoothstep(r0,r0+.012,r)*(1.-smoothstep(r1-.012,r1,r))*step(.35,h1_(id+77.))*clamp(1.2-w*3.,0.,1.)*max(step(0.,e.y),smoothstep(.003,.008,abs(e.x))));}
 s=max(s,(1.-smoothstep(.0006,.0014,abs(o.x-g.x*k+0.)))*step(.001,k)*step(k,.999)*step(0.,e.x*e.x+1.)*(uPart.x==0.&&${K.girl}==0?.6:1.));}
else{float w=fwidth(a)+1e-4,c=-.1+vA.y*.8;s=(1.-smoothstep(.0,.030*(1.-t)+w,abs(a-c)))*smoothstep(.30,.50,t)*(1.-smoothstep(.72,.93,t))*clamp(1.3-w*5.,0.,1.);}
float y=h.y,glow_=0.;` + (K.girl ? `glow_=exp(-pow((h.y-.096+.010*abs(h.x)/.09)/.017,2.))*.42;float m=wave_(u*1.1),yc=.098-.010*abs(h.x)/.09-.006*m,wd=.0058*smoothstep(.10,.60,m)*(.5+.5*wave_(u*2.7+2.));ring_=(1.-smoothstep(wd*.75,wd,abs(y-yc)))*step(.0002,wd);` : `glow_=exp(-pow((y-.098+.10*abs(h.x+.012))/.012,2.))*.17;`) + `
vec3 A_=uHairA;if(vA.w>.09&&vA.w<1.)A_=mix(A_,uHairD,smoothstep(-.215,-.300,h.y+.012*sin(vA.y*9.)));vec3 c=mix(A_,uHairB*A_/max(uHairA,vec3(.02)),s*.75);c=mix(c,uHairC,max(ring_*.62,glow_)*(1.-s));if(vA.w>1.5)c=${gl(K.girl ? '#b8304a' : '#5b3a26')}*(.86+.14*sin(vA.y*40.));dark_+=(gl_FrontFacing?0.:3.)+.10*min(vA.y,1.);diffuseColor.rgb=c*mix(1.,.7,uWet);}`,
    out: '' }, .35);
  // shaded hair changes hue rather than just going darker
  { const old = hair.onBeforeCompile; hair.onBeforeCompile = s => { old(s); s.fragmentShader = s.fragmentShader.replace('vec3(1.)*(amb_*1.30', 'mix(vec3(1.),uHairB/max(uHairA,vec3(.02)),.72)*1.05*(amb_*1.30'); }; }
  const hairInk = outline({ ...HV, uniforms: HV.uniforms, key: 'ahairink', begin: SWAYH + 'transformed+=normalize(aS)*uInk*.72*(aA.x<0.?1.:smoothstep(.10,.42,aA.x)*(1.-.5*aA.x));' }, { key: 'ahairink', uniforms: HU, head: 'uniform vec3 uHairA,uHairB;', color: 'diffuseColor.rgb=uHairB*.20;' });
  return { skin, face, over, gear, hair, cloth: gear, ink, lines: { skin: skinInk, face: faceInk, gear: gearInk, hair: hairInk } };
}

/** a packed file: its description, and a way to read the arrays in it */
async function unpack(name) {
  const r = await fetch(`data/${name}.json`); if (!r.ok) throw new Error(name + ' ' + r.status); const s = atob((await r.json()).hero), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i);
  const buf = a.buffer, n = new DataView(buf).getUint32(0, true); return { H: JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), arr: d => { const a = new TYPES[d[2]](buf, n + 4 + d[0], d[1]); return d[3] ? Float32Array.from(a, v => v * d[3]) : a; } };
}

let MOVES; // the recorded movements, shared by both heroes
/** who: 'boy' or 'girl' */
export async function makeHero({ q = {}, floorAt = () => 0, who = 'boy', style, colour, outfit, eyes } = {}) {
  const L = LOOKS[who], styles = Object.keys(L.styles), first = styles.includes(style) ? style : styles[0], combing = unpack(`hair-${who}-${first}`), [{ H, arr }, cloth, moves] = await Promise.all([unpack('hero-' + who), strip('hero_cloth.jpg', q.aniso || 4), MOVES ||= fetch('data/moves.json').then(r => r.json()), combing]);
  const mats = materials({ cloth }, { ...L, head: H.head.at, size: H.head.size });
  const group = new THREE.Group(), bones = H.bones.map(b => { const o = new THREE.Bone(); o.name = b.n; return o; }), B = {}; group.rotation.order = 'YXZ';
  H.bones.forEach((b, i) => { const p = b.p < 0 ? [0, 0, 0] : H.bones[b.p].h; bones[i].position.set(b.h[0] - p[0], b.h[1] - p[1], b.h[2] - p[2]); (b.p < 0 ? group : bones[b.p]).add(bones[i]); B[b.n] = bones[i]; }); group.updateMatrixWorld(true); const skel = new THREE.Skeleton(bones), parts = {}, meshes = {};
  function add(p, arr) { const at = (a, k, norm) => new THREE.BufferAttribute(arr(a), k, norm);
    const P = parts[p.name] = { ...p, pos: arr(p.P) }; for (const k of ['I', 'J', 'W']) P[k] = arr(p[k]); if (p.mat === 'none' || p.mat === 'cloth') return;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P.pos, 3)); g.setIndex(new THREE.BufferAttribute(P.I, 1)); g.setAttribute('skinIndex', at(p.J, 4)); g.setAttribute('skinWeight', at(p.W, 4, true)); g.setAttribute('normal', at(p.N, 3)); g.setAttribute('aS', at(p.S, 3)); if (p.A) g.setAttribute('aA', at(p.A, 4)); if (p.C) g.setAttribute('aC', at(p.C, 3)); if (p.T) g.setAttribute('aT', at(p.T, 3)); if (p.mat === 'gear') { g.setAttribute('aR', g.attributes.position); g.setAttribute('aRN', g.attributes.normal); }
    const both = [mats[p.mat], mats.lines[p.mat]].map((m, i) => { const e = new THREE.SkinnedMesh(g, m); group.add(e); e.bind(skel, new THREE.Matrix4()); e.frustumCulled = false; e.receiveShadow = !i; e.castShadow = !i; return e; }); meshes[p.name] = P.mesh = both[0]; P.line = both[1];
    if (p.mat === 'face') { const e = new THREE.SkinnedMesh(g, mats.over); group.add(e); e.bind(skel, new THREE.Matrix4()); e.frustumCulled = false; e.renderOrder = 5; } }
  for (const p of H.parts) add(p, arr);
  // haircuts: the one worn is here from the start, the others follow quietly
  const lines = {}, due = {}; let gone = false;
  const have = st => due[st] ||= (st === first ? combing : unpack(`hair-${who}-${st}`)).then(f => { if (gone) return; for (const p of f.H.parts) { add(p, f.arr); const P = parts[p.name]; P.mesh.visible = P.line.visible = false; } lines[st] = f.H.line; }).catch(e => { delete due[st]; throw e; });
  await have(first); setTimeout(async () => { for (const st of styles) { if (gone) return; await have(st).catch(() => { }); await new Promise(r => setTimeout(r, 250)); } }, 4000);

  const outer = new THREE.Group(); outer.add(group); const gait = makeGait(H, B, group, floorAt, moves), face = makeFace(H, mats.ink), drape = makeDrape(H, parts, B, mats.cloth, group); outer.add(drape.group); outer.visible = false;
  const lag = new V3(), lagV = new V3(), was = new V3(), qi = new THREE.Quaternion(), head = new V3(), t1 = new V3(); let fresh = true;
  const outfits = Object.keys(OUTFITS); let worn, dyed, dressed, seen;
  const hero = { who, look: L, styles, outfits, get outfit() { return dressed; }, get style() { return worn; }, get colour() { return dyed; }, get eyes() { return seen; }, group: outer, body: group, B, H, meshes, mats, gait, face, drape, head,
    /** s: { p feet position, yaw way to face, v velocity, ground on the ground?, look direction the player looks, cam camera position } */
    update(dt, s) { dt = Math.min(dt, .05); HOME.value += ((s.inside ? 1 : 0) - HOME.value) * (fresh ? 1 : 1 - Math.exp(-dt * 4)); outer.position.copy(s.p); gait.update(dt, s, fresh); outer.updateMatrixWorld(true); head.setFromMatrixPosition(B.head.matrixWorld); face.update(dt, s, gait, head, B);
      // the hair trails behind the head's own movement
      t1.copy(head).sub(was); if (fresh || t1.length() > 2) { t1.set(0, 0, 0); lag.set(0, 0, 0); lagV.set(0, 0, 0); } was.copy(head); if (dt > 0) { t1.multiplyScalar(-1 / dt * .015); t1.x += U.uWind.value.x * U.uGust.value * .10; t1.z += U.uWind.value.y * U.uGust.value * .10; t1.y = Math.max(-.12, Math.min(.12, t1.y)); if (t1.length() > .17) t1.setLength(.17); lagV.addScaledVector(t1.sub(lag), dt * 130).multiplyScalar(Math.exp(-dt * 9)); lag.addScaledVector(lagV, dt); }
      const far = s.cam ? s.cam.distanceTo(head) : 2; INK.value = Math.min(.0011 + far * .00055, .006); if (s.cam) face.watch(s.cam, B); const lg = LAG.value; B.head.getWorldQuaternion(qi).invert(); lg.copy(lag).applyQuaternion(qi); drape.update(dt, s, fresh); fresh = false; },
    /** resolves once a haircut can be worn */
    have,
    /** choose a haircut, a hair colour, clothes and an eye colour by name; a haircut that has not arrived yet leaves the present one on */
    wear(st, col, fit = dressed, eye = seen) { seen = EYES[eye] ? eye : L.eyes; EYES[seen].forEach((c, i) => mats.ink[i ? 'uIrisB' : 'uIrisA'].value.set(c)); dressed = outfits.includes(fit) ? fit : outfits[0]; for (const o of outfits) { const P = parts['gear-' + o]; P.mesh.visible = P.line.visible = o === dressed; } drape.wear(dressed); gait.armed = H.outfits[dressed].armed; worn = lines[st] ? st : worn || first; dyed = HAIRS[col] ? col : L.hair; for (const s in lines) { const on = s === worn, P = parts['hair-' + s]; P.mesh.visible = P.line.visible = on; } HAIRS[dyed].forEach((c, i) => mats.ink[['uHairA', 'uHairB', 'uHairC', 'uHairD'][i]].value.set(c)); if (!HAIRS[dyed][3]) mats.ink.uHairD.value.set(HAIRS[dyed][0]); mats.ink.uFringe.value = BARE.includes(worn) ? 0 : 1; mats.ink.uPart.value.fromArray(lines[worn]); },
    /** hand the memory back when another hero takes over */
    dispose() { gone = true; outer.traverse(o => { o.geometry?.dispose(); }); for (const m of [mats.skin, mats.face, mats.over, mats.gear, mats.hair, ...Object.values(mats.lines)]) m.dispose(); cloth.dispose(); skel.dispose(); },
    /** forget the past after a jump across the world, so cloth and hair do not whip */
    reset() { fresh = true; } };
  hero.wear(style, colour, outfit, eyes); return hero; }
