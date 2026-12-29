// Dựng hình: vẽ cảnh 3D ở độ phân giải thấp, thêm viền và giảm màu để ra chất pixel art.
import * as THREE from '../vendor/three.module.min.js';

const EL = Math.PI / 6; // camera isometric 2:1
export const TOCAM = new THREE.Vector3(Math.cos(EL) / Math.SQRT2, Math.sin(EL), Math.cos(EL) / Math.SQRT2);
export const RIGHT = new THREE.Vector3(1, 0, -1).normalize();
export const UPV = new THREE.Vector3().crossVectors(TOCAM, RIGHT).normalize();

export const U = {
  uTime: { value: 0 }, uNight: { value: 0 }, uCut: { value: 0 },
  uPS: { value: new THREE.Vector2() }, uPP: { value: new THREE.Vector3() }, uTo: { value: TOCAM },
};

const PATTERN = /* glsl */`
float h21(vec2 p){ p=mod(p,97.13); p=fract(p*vec2(123.34,345.45)); p+=dot(p,p+34.345); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float bay(vec2 p){ vec2 a=mod(floor(p),4.); float x=a.x,y=a.y; float v=mod(x+y*2.,4.)*4.+mod(x*3.+y,4.); return (v+.5)/16.; }
vec3 glow=vec3(0.);
vec3 pat(vec3 c, float m, vec3 wp, vec3 n){
  vec2 uv = abs(n.y)>.6 ? wp.xz : (abs(n.x)>abs(n.z) ? wp.zy : wp.xy);
  vec2 t = floor(uv*16.+.01)/16.;
  float r = h21(t*7.13+3.1);
  if(m<.5) return c*(.96+.08*r);
  if(m<1.5){ // ngói
    vec2 k=vec2(abs(n.x)>.4&&abs(n.y)>.3?wp.z:wp.x, wp.y*1.6); if(abs(n.y)>.95) k=wp.xz;
    k*=vec2(3.,2.2); float row=floor(k.y); k.x+=.5*mod(row,2.);
    float e=smoothstep(.0,.35,fract(k.y)); float g=step(.16,fract(k.x));
    return c*(.62+.38*e*g)*(.82+.3*h21(vec2(floor(k.x),row)));
  }
  if(m<2.5){ vec2 k=uv*vec2(2.5,5.); float row=floor(k.y); k.x+=.5*mod(row,2.); float g=step(.09,fract(k.x))*step(.18,fract(k.y));
    return c*(g>.5?.82+.3*h21(vec2(floor(k.x),row)):.55); }
  if(m<3.5){ // lá
    vec3 q3=floor(wp*7.)/7.; float a=h21(q3.xz*3.1+q3.y*5.7), b=vn(wp.xz*1.7+wp.y*1.3);
    return c*(.55+.42*step(.38,a)+.35*step(.8,a))*(.72+.5*b); }
  if(m<4.5){ float a=vn(vec2(uv.x*9.,uv.y*1.6)); return c*(a>.62?1.18:a<.36?.62:.92)*(.92+.16*r); }
  if(m<5.5){ return c*(fract(uv.x*4.)<.3?.74:1.)*(.94+.12*r); }
  if(m<6.5){ // tường vôi, ố nhẹ dưới chân
    float a=vn(uv*1.3), st=vn(vec2(uv.x*5.,uv.y*.6)); float base=smoothstep(1.6,.0,wp.y)*.22;
    return c*(.9+.12*a-.1*step(.68,st)-base*step(.45,a+r*.2))*(.97+.05*r); }
  if(m<7.5){ vec2 k=floor(wp.xz*.45)+floor(wp.y*.4); float on=step(.42,h21(k+7.));
    glow+=vec3(1.,.68,.3)*uNight*on*1.1; return c*(fract((uv.x+uv.y)*.9)<.16?1.5:1.); }
  if(m<8.5){ glow+=vec3(1.,.8,.48)*uNight*2.2; return c; }
  if(m<9.5){ glow+=c*.8; return c; }
  if(m<10.5){ // nhựa đường: vá, nứt, sỏi
    float a=vn(t*.35), b=vn(t*1.4+9.), cr=abs(vn(t*.55+40.)-.5), cr2=abs(vn(t*1.1+80.)-.5);
    vec3 o=c*(.86+.26*a)*(.95+.12*r); if(b>.72) o*=.84; if(b<.2) o*=1.1;
    if((cr<.008&&a>.45)||(cr2<.007&&a<.34)) o*=.52; if(r>.985) o*=1.35;
    return o; }
  if(m<11.5){ // vỉa hè vân rẻ quạt
    vec2 k=t*.52; float ln=0., id=0.;
    for(int j=2;j>=0;j--){ float rw=floor(k.y*2.)-float(j)+1.; float ox=mod(rw,2.)*.5; float cx=floor(k.x-ox+.5)+ox;
      float dd=length(vec2(k.x-cx,k.y-rw*.5)); if(dd<.5){ ln=step(fract(dd*8.+.1),.27); id=h21(vec2(cx,rw)); break; } }
    float a=vn(t*.5+3.), sq=step(fract(t.x/2.5),.026)+step(fract(t.y/2.5),.026);
    vec3 o=c*(.88+.2*a)*(.94+.1*id); if(ln>.5) o*=.66; if(sq>.5) o*=.62; if(vn(t*.9+60.)>.8) o*=.85;
    return o*(.96+.08*r); }
  if(m<12.5){ float a=vn(t*1.2), b=h21(floor(wp.xz*vec2(16.,8.))); return c*(.62+.3*a+.34*step(.6,b)+.22*step(.9,b)); }
  if(m<13.5){ vec2 k=t*2.; vec2 f=fract(k); float g=step(.13,f.x)*step(.13,f.y); return c*(g>.5?.84+.26*h21(floor(k)):.6)*(.95+.1*r); }
  if(m<14.5){ // nước sông
    vec2 w=vec2(wp.x-wp.z,wp.x+wp.z); vec2 k=floor(w*vec2(3.,8.)+vec2(floor(uTime*2.)*.5,0.));
    float a=vn(w*vec2(.16,.5)+uTime*.12), b=vn(w*vec2(.5,2.2)-vec2(uTime*.35,uTime*.2));
    vec3 o=c*(.78+.34*a); if(b>.68) o*=1.22; if(b>.8&&h21(k)>.45) o=mix(o,vec3(1.,.92,.72),.55*(1.-uNight*.7)); return o; }
  if(m<15.5){ vec2 f=fract(t*4.); return c*(length(f-.45)<.32?1.16:.84); }
  if(m<16.5){ float a=h21(vec2(floor(uv.y*5.),3.)); return c*(fract(uv.y*5.)<.18?.6:.84+.25*a)*(.94+.12*r); }
  if(m<17.5) return c;
  { float a=h21(floor(wp.xz*6.)+floor(wp.y*6.)); return a>.5?c*(.8+.5*r):vec3(.10,.24,.07)*(.7+.6*r); }
}`;

export function makeMat({ dyn = false, map = null, transparent = false } = {}) {
  const mat = new THREE.MeshLambertMaterial({ vertexColors: !map, map, alphaTest: map ? .5 : 0 });
  if (map) mat.side = THREE.DoubleSide;
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    const has = !map;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\n${has ? 'attribute float aMat;' : ''} varying float vMat; varying vec3 vWP; varying vec3 vWN;`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        vWP=(modelMatrix*vec4(transformed,1.)).xyz; vWN=normalize(mat3(modelMatrix)*normal); vMat=${has ? 'aMat' : '17.'};`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
        varying float vMat; varying vec3 vWP; varying vec3 vWN;
        uniform float uTime,uNight,uCut; uniform vec2 uPS; uniform vec3 uPP,uTo;${PATTERN}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        ${dyn ? '' : `if(uCut>0. && vWP.y>1.1 && dot(vWP-uPP,uTo)>1.){ vec2 d=(gl_FragCoord.xy-uPS)*vec2(1.,.9); float q=length(d)/uCut;
          if(q<1. && bay(gl_FragCoord.xy)<mix(1.05,.35,q*q)) discard; }`}
        ${dyn ? `if(vMat>7.5&&vMat<8.5) glow+=diffuseColor.rgb*(.25+uNight*1.6); else if(vMat>8.5&&vMat<9.5) glow+=diffuseColor.rgb*.7;`
        : 'diffuseColor.rgb=pat(diffuseColor.rgb,floor(vMat+.5),vWP,vWN);'}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n totalEmissiveRadiance+=glow${map ? '+diffuseColor.rgb*(.08+uNight*.5)' : ''};`)
      .replace('#include <opaque_fragment>', `#include <opaque_fragment>\n gl_FragColor.a=${dyn ? '1.' : '0.'};`);
  };
  mat.customProgramCacheKey = () => `mytho${dyn}${!!map}`;
  return mat;
}

export class View {
  constructor(canvas) {
    this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    this.r.shadowMap.enabled = true; this.r.shadowMap.type = THREE.BasicShadowMap;
    this.scene = new THREE.Scene();
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 420);
    this.cam.up.copy(UPV);
    this.ppm = 18; this.target = new THREE.Vector3();
    this.sun = new THREE.DirectionalLight('#fff', 2); this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048); this.sun.shadow.bias = -.0012; this.sun.shadow.normalBias = .04;
    this.hemi = new THREE.HemisphereLight('#aab', '#654', 1);
    this.scene.add(this.sun, this.sun.target, this.hemi);
    this.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    this.rt.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
    this.post = new THREE.ShaderMaterial({
      depthTest: false, depthWrite: false,
      uniforms: { tC: { value: this.rt.texture }, tD: { value: this.rt.depthTexture }, px: { value: new THREE.Vector2() }, tint: { value: new THREE.Color('#fff') } },
      vertexShader: 'varying vec2 u; void main(){u=uv; gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: /* glsl */`varying vec2 u; uniform sampler2D tC,tD; uniform vec2 px; uniform vec3 tint;
        float D(vec2 o){return texture2D(tD,u+o*px).r*419.;}
        float bay(vec2 p){ vec2 a=mod(floor(p),4.); return (mod(a.x+a.y*2.,4.)*4.+mod(a.x*3.+a.y,4.)+.5)/16.; }
        void main(){
          vec4 c=texture2D(tC,u); float d=D(vec2(0.)); float edge=0.,soft=0.,inner=0.;
          for(int i=0;i<4;i++){ vec2 o=i==0?vec2(1,0):i==1?vec2(-1,0):i==2?vec2(0,1):vec2(0,-1);
            float a=texture2D(tC,u+o*px).a, k=d-D(o);
            if(a>.5&&c.a<.5&&k>.02) edge=1.; if(a>.5&&c.a>.5&&k>.22) inner=1.; if(a<.5&&c.a<.5&&k>.9) soft=1.; }
          vec3 o=c.rgb*tint; if(inner>.5) o*=.35; if(soft>.5) o*=.55; if(edge>.5) o=vec3(.012,.010,.02);
          o=o/(1.+max(max(o.r,o.g),o.b)*.22)*1.27;
          o=mix(o*12.92,1.055*pow(max(o,0.),vec3(1./2.4))-.055,step(.0031,o));
          float l=dot(o,vec3(.3,.59,.11)); o=mix(vec3(l),o,1.12);
          vec2 q=u-.5; o*=1.-dot(q,q)*.34;
          o=floor(o*30.+bay(gl_FragCoord.xy)*.7+.15)/30.;
          gl_FragColor=vec4(o,1.); }`,
    });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.post); this.quad.frustumCulled = false;
    this.pscene = new THREE.Scene(); this.pscene.add(this.quad);
    this.pcam = new THREE.Camera();
    this.resize();
  }
  resize() {
    const w = innerWidth, h = innerHeight;
    this.scale = Math.max(2, Math.round(Math.min(w, h * 1.5) / 660));
    this.w = Math.ceil(w / this.scale); this.h = Math.ceil(h / this.scale);
    this.r.setPixelRatio(1); this.r.setSize(this.w, this.h, false);
    this.r.domElement.style.width = this.w * this.scale + 'px'; this.r.domElement.style.height = this.h * this.scale + 'px';
    this.rt.setSize(this.w, this.h); this.post.uniforms.px.value.set(1 / this.w, 1 / this.h);
  }
  // t: 0..24 giờ
  setTime(t) {
    const K = [[0, '#8f9fd8', 1.0, '#5a6296', '#3a3348', 2.0, 1], [4.8, '#8f9fd8', 1.0, '#5a6296', '#3a3348', 2.0, 1], [6.3, '#ffb277', 2.0, '#8f8fc0', '#5a4440', 1.5, .25],
      [8.5, '#ffe6bd', 3.1, '#a5b4d8', '#6b5a4c', 1.5, 0], [15, '#ffe9c4', 3.2, '#a5b4d8', '#6b5a4c', 1.5, 0], [17.2, '#ffc48c', 3.0, '#a3a0cc', '#6a5450', 1.6, .05],
      [18.4, '#f0a080', 1.7, '#8580b8', '#54465a', 1.9, .6], [19.4, '#8f9fd8', 1.0, '#5a6296', '#3a3348', 2.0, 1], [24, '#8f9fd8', 1.0, '#5a6296', '#3a3348', 2.0, 1]];
    let i = 0; while (i < K.length - 2 && K[i + 1][0] <= t) i++;
    const a = K[i], b = K[i + 1], f = Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0])));
    const C = THREE.Color, mix = (x, y) => new C(x).lerp(new C(y), f);
    this.sun.color.copy(mix(a[1], b[1])); this.sun.intensity = a[2] + (b[2] - a[2]) * f;
    this.hemi.color.copy(mix(a[3], b[3])); this.hemi.groundColor.copy(mix(a[4], b[4])); this.hemi.intensity = a[5] + (b[5] - a[5]) * f;
    U.uNight.value = a[6] + (b[6] - a[6]) * f;
    const s = Math.min(1, Math.max(0, (t - 6) / 12)); // nắng luôn chiếu từ phía camera thấy được
    this.sunDir = new THREE.Vector3(1.15 - .5 * s, 1.15 - Math.abs(s - .5) * .7, .1 + .75 * s).normalize();
  }
  project(x, y, z) { // ra pixel CSS
    const dx = x - this.ct.x, dy = y - this.ct.y, dz = z - this.ct.z;
    const a = dx * RIGHT.x + dz * RIGHT.z, b = dx * UPV.x + dy * UPV.y + dz * UPV.z;
    return [(this.w / 2 + a * this.ppm) * this.scale, (this.h / 2 - b * this.ppm) * this.scale];
  }
  // hướng trên màn hình (phải, lên) sang hướng mặt đất
  ground(ix, iy) { const u = iy * 2; return [(ix - u) * Math.SQRT1_2, (-ix - u) * Math.SQRT1_2]; }
  render(time) {
    U.uTime.value = time;
    const t = this.target, s = 1 / this.ppm;
    const a = Math.round(t.dot(RIGHT) / s) * s, b = Math.round(t.dot(UPV) / s) * s, c = t.dot(TOCAM);
    this.ct = new THREE.Vector3().addScaledVector(RIGHT, a).addScaledVector(UPV, b).addScaledVector(TOCAM, c);
    const hw = this.w / 2 * s, hh = this.h / 2 * s, cam = this.cam;
    cam.left = -hw; cam.right = hw; cam.top = hh; cam.bottom = -hh; cam.updateProjectionMatrix();
    cam.position.copy(this.ct).addScaledVector(TOCAM, 200); cam.lookAt(this.ct); cam.updateMatrixWorld();
    // bóng đổ đi theo camera
    const R = Math.max(hw, hh * 2) + 12, sc = this.sun.shadow.camera;
    if (sc.right !== R) { sc.left = -R; sc.right = R; sc.top = R; sc.bottom = -R; sc.near = 1; sc.far = 220; sc.updateProjectionMatrix(); }
    this.sun.target.position.set(Math.round(this.ct.x / 2) * 2, 0, Math.round(this.ct.z / 2) * 2);
    this.sun.position.copy(this.sun.target.position).addScaledVector(this.sunDir, 110);
    const [px, py] = this.project(U.uPP.value.x, U.uPP.value.y + .8, U.uPP.value.z);
    U.uPS.value.set(px / this.scale, this.h - py / this.scale);
    this.r.setRenderTarget(this.rt); this.r.render(this.scene, cam);
    this.r.setRenderTarget(null); this.r.render(this.pscene, this.pcam);
  }
}
