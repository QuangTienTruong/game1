// Dựng hình: vẽ cảnh 3D ở độ phân giải thấp, thêm viền và giảm màu để ra chất pixel art.
import * as THREE from '../vendor/three.module.min.js';

const EL = Math.PI / 6; // camera isometric 2:1
export const TOCAM = new THREE.Vector3(Math.cos(EL) / Math.SQRT2, Math.sin(EL), Math.cos(EL) / Math.SQRT2);
export const RIGHT = new THREE.Vector3(1, 0, -1).normalize();
export const UPV = new THREE.Vector3().crossVectors(TOCAM, RIGHT).normalize();

export const U = {
  uTime: { value: 0 }, uNight: { value: 0 }, uCut: { value: 0 },
  uPS: { value: new THREE.Vector2() }, uPP: { value: new THREE.Vector3() }, uTo: { value: TOCAM }, uSun: { value: new THREE.Vector3(0, 1, 0) }, uMax: { value: 1 },
};

const PATTERN = /* glsl */`
float h21(vec2 p){ p=mod(p,97.13); p=fract(p*vec2(123.34,345.45)); p+=dot(p,p+34.345); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float bay(vec2 p){ vec2 a=mod(floor(p),4.); float x=a.x,y=a.y; float v=mod(x+y*2.,4.)*4.+mod(x*3.+y,4.); return (v+.5)/16.; }
vec3 glow=vec3(0.);
vec3 pat(vec3 c, float m, vec3 wp, vec3 n){
  vec2 uv = abs(n.y)>.6 ? wp.xz : (abs(n.x)>abs(n.z) ? wp.zy : wp.xy);
  vec2 t = floor(uv*20.+.01)/20.;
  float r = h21(t*7.13+3.1);
  if(m<.5||(m>18.5&&m<19.5)) return c*(.96+.08*r);
  if(m<1.5){ // ngói
    vec2 k=vec2(abs(n.x)>.4&&abs(n.y)>.3?wp.z:wp.x, wp.y*1.6); if(abs(n.y)>.95) k=wp.xz;
    k*=vec2(3.,2.2); float row=floor(k.y); k.x+=.5*mod(row,2.);
    float e=smoothstep(.0,.35,fract(k.y)); float g=step(.16,fract(k.x));
    return c*(.62+.38*e*g)*(.82+.3*h21(vec2(floor(k.x),row)));
  }
  if(m<2.5){ vec2 k=uv*vec2(2.5,5.); float row=floor(k.y); k.x+=.5*mod(row,2.); float g=step(.09,fract(k.x))*step(.18,fract(k.y));
    return c*(g>.5?.82+.3*h21(vec2(floor(k.x),row)):.55); }
  if(m<3.5){ // tán lá: mảng sáng trên, tối dưới, viền lá lấm tấm
    vec3 q3=floor(wp*11.)/11.; float a=h21(q3.xz*3.1+q3.y*5.7), b=vn(vec2((wp.x-wp.z)*2.6,wp.y*2.6-(wp.x+wp.z)*1.1));
    float k=n.y*.5+.42+(b-.5)*.75+(a-.5)*.3; float s=k<.2?.36:k<.42?.55:k<.66?.8:k<.9?1.04:1.3; vec3 o=c*s; o.r*=.86+.2*s; o.b*=1.12-.22*s; return o; }
  if(m<4.5){ // vỏ cây: thớ dọc, khe nứt đậm
    vec2 k=vec2(uv.x*7.,uv.y*.9); float a=vn(k+vec2(0.,vn(k*.6)*2.)), b=abs(vn(vec2(uv.x*11.,uv.y*1.7)+30.)-.5), d=vn(uv*vec2(2.,.35)+9.); float o=a>.64?1.16:a>.4?.92:.72; if(b<.045) o*=.5; return c*o*(.82+.36*d)*(.93+.14*r); }
  if(m<5.5){ return c*(fract(uv.x*4.)<.3?.74:1.)*(.94+.12*r); }
  if(m<6.5){ // tường vôi, ố nhẹ dưới chân
    float a=vn(uv*1.3), st=vn(vec2(uv.x*5.,uv.y*.6)); float base=smoothstep(1.6,.0,wp.y)*.22;
    return c*(.9+.12*a-.1*step(.68,st)-base*step(.45,a+r*.2))*(.97+.05*r); }
  if(m<7.5){ vec2 k=floor(wp.xz*.45)+floor(wp.y*.4); float on=step(.42,h21(k+7.));
    glow+=vec3(1.,.68,.3)*uNight*on*1.1; return c*(fract((uv.x+uv.y)*.9)<.16?1.5:1.); }
  if(m<8.5){ glow+=vec3(1.,.8,.48)*uNight*2.2; return c; }
  if(m<9.5){ glow+=c*.8; return c; }
  if(m<10.5){ // nhựa đường: mảng vá loang, nứt mảnh
    float a=vn(t*.22), b=vn(t*vec2(.42,.5)+9.), e=vn(t*.75+70.), cr=abs(vn(t*.42+40.)+.18*vn(t*2.1)-.59), cr2=abs(vn(t*.8+80.)+.16*vn(t*3.)-.58);
    vec3 o=c*(.95+.12*a); o*=b>.68?.84:b<.27?1.13:1.; if(e>.77) o*=.9;
    if((cr<.0065&&a>.4)||(cr2<.007&&b<.42)) o*=.5; o*=.975+.05*r; if(r>.992) o*=1.3; if(r<.006) o*=.7;
    return o*(.86+.2*smoothstep(.42,.6,vn(wp.xz*.16+3.))); }
  if(m<11.5){ // vỉa hè: gạch rẻ quạt xếp trong ô chéo, từng đoạn đổi sang gạch đỏ
    vec2 g=floor(wp.xz/vec2(58.,46.)); float red=step(.7,h21(g*3.7+1.));
    vec2 k=t*.4; float ln=0., id=0.;
    for(int j=2;j>=0;j--){ float rw=floor(k.y*2.)-float(j)+1.; float ox=mod(rw,2.)*.5; float cx=floor(k.x-ox+.5)+ox; vec2 v=vec2(k.x-cx,k.y-rw*.5);
      float dd=length(v); if(dd<.5){ float q=dd*6., f=floor(q), an=atan(v.x,v.y)*(f+1.2)*1.1+mod(f,2.)*.5; ln=max(step(fract(q),.2),step(fract(an),.13)*.4); id=h21(vec2(floor(an),f+cx*7.+rw*13.)); break; } }
    float a=vn(t*.45+3.), w=vn(t*.16+50.); vec2 dq=t/2.5; float sq=step(fract(dq.x),.017)+step(fract(dq.y),.017);
    vec3 bs=red>.5?c*vec3(1.02,.70,.64):c*(w>.62?vec3(.86,.86,.84):vec3(1.));
    vec3 o=bs*(.86+.2*id)*(.88+.22*a); o*=1.-.42*ln; if(sq>.5) o*=.42; if(vn(t*.7+60.)>.8) o*=.8; if(r>.97) o*=1.16;
    float da=smoothstep(.46,.6,vn(wp.xz*.3+17.)*.7+vn(wp.xz*.95)*.3); return o*mix(vec3(.74,.75,.84),vec3(1.12,1.07,.96),da); }
  if(m<12.5){ // cỏ: ngọn cỏ dựng theo chiều màn hình
    vec2 s=vec2((wp.x-wp.z)*13.,(wp.x+wp.z)*5.5); float cl=vn(wp.xz*.8+5.), co=floor(s.x), b=h21(vec2(co,floor(s.y+h21(vec2(co,1.))*3.))), d=h21(vec2(co,floor(s.y*.5+h21(vec2(co,9.))*7.)));
    float k=cl*.75+b*.38; float q=k<.38?.36:k<.6?.52:k<.8?.72:.92; if(d>.94) q=1.25; if(cl<.2&&b>.6) return vec3(.13,.085,.05)*(.8+.5*r); vec3 o=c*q; o.b*=.8; return o*(.82+.3*smoothstep(.4,.62,vn(wp.xz*.3+17.))); }
  if(m<13.5){ vec2 k=t*2.; vec2 f=fract(k); float g=step(.13,f.x)*step(.13,f.y); return c*(g>.5?.84+.26*h21(floor(k)):.6)*(.95+.1*r); }
  if(m<14.5){ // nước sông
    vec2 w=vec2(wp.x-wp.z,wp.x+wp.z); vec2 k=floor(w*vec2(3.,8.)+vec2(floor(uTime*2.)*.5,0.));
    float a=vn(w*vec2(.16,.5)+uTime*.12), b=vn(w*vec2(.5,2.2)-vec2(uTime*.35,uTime*.2));
    vec3 o=c*(.78+.34*a); if(b>.68) o*=1.22; if(b>.8&&h21(k)>.45) o=mix(o,vec3(1.,.92,.72),.55*(1.-uNight*.7)); return o; }
  if(m<15.5){ vec2 f=fract(t*4.); return c*(length(f-.45)<.32?1.16:.84); }
  if(m<16.5){ float a=h21(vec2(floor(uv.y*5.),3.)); return c*(fract(uv.y*5.)<.18?.6:.84+.25*a)*(.94+.12*r); }
  if(m<17.5) return c;
  if(m>19.5&&m<20.5){ // rãnh sát bó vỉa: đất cát, cặn
    float a=vn(t*2.3), b=h21(floor(wp.xz*20.)); return b<.2+a*.38?c*.48:b>.93?c*1.5:c*(.82+.35*a); }
  if(m>20.5&&m<21.5){ // bó vỉa: c.x là vị trí dọc, c.y là bề ngang
    float s=c.x, j=step(fract(s/1.25),.035), e=h21(vec2(floor(s/1.25),4.)), a=vn(vec2(s*2.2,c.y*6.)); float k=c.y<.22?.6:c.y<.46?1.18:c.y<.86?.94:.7; k*=(.88+.2*e)*(.9+.2*a); if(j>.5) k*=.45; if(a>.8) k*=.82; return vec3(.5,.49,.45)*k*(.96+.08*r); }
  if(m>22.5){ float a=vn(vec2((wp.x-wp.z)*.7,(wp.x+wp.z)*2.)); return c*(a>.6?1.5:a<.35?.75:1.)*(1.-uNight*.4); }
  if(m>21.5){ // đá hộc xây chân tường
    vec2 k=uv*2.4, i=floor(k), f=fract(k); float d1=9., d2=9.; for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 o=vec2(float(x),float(y)), p=o+vec2(h21(i+o),h21(i+o+31.))*.8-f; float d=dot(p,p); if(d<d1){d2=d1;d1=d;} else if(d<d2) d2=d; } return c*(d2-d1<.07?.4:.85+.3*vn(uv*5.)); }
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
        uniform float uTime,uNight,uCut; uniform vec2 uPS; uniform vec3 uPP,uTo,uSun; uniform float uMax;${PATTERN}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        ${dyn ? '' : `if(uCut>0. && vWP.y>1.1 && dot(vWP-uPP,uTo)>1.){ vec2 d=(gl_FragCoord.xy-uPS)*vec2(1.,.9); float q=length(d)/uCut;
          if(q<1. && bay(gl_FragCoord.xy)<mix(1.05,.35,q*q)) discard; }`}
        ${dyn ? `if(vMat>7.5&&vMat<8.5) glow+=diffuseColor.rgb*(.2+uNight*1.6); else if(vMat>8.5&&vMat<9.5) glow+=diffuseColor.rgb*.7;`
        : 'diffuseColor.rgb=pat(diffuseColor.rgb,floor(vMat+.5),vWP,vWN);'}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n totalEmissiveRadiance+=glow${map ? '+diffuseColor.rgb*(.08+uNight*.32)' : ''};`)
      .replace('#include <opaque_fragment>', `${dyn ? `{ vec3 bc=max(diffuseColor.rgb,vec3(.004)); float lm=dot(outgoingLight-totalEmissiveRadiance,vec3(.3,.59,.11))/dot(bc,vec3(.3,.59,.11)); float q=lm/uMax; float k=q<.3?.3:q<.52?.5:q<.76?.8:1.08; outgoingLight=(outgoingLight-totalEmissiveRadiance)*(k*uMax/max(lm,.02))+totalEmissiveRadiance; if(vMat>18.5&&vMat<19.5&&q>.3){ float sp=dot(normalize(vWN),normalize(uSun+uTo)); if(sp>.955) outgoingLight+=vec3(.55)*uMax; else if(sp>.88) outgoingLight*=1.28; } }` : ''}\n#include <opaque_fragment>\n gl_FragColor.a=${dyn ? '.6+.39*fract(dot(floor(diffuseColor.rgb*90.),vec3(.113,.317,.571)))' : '0.'};`);
  };
  mat.userData.dyn = dyn; mat.customProgramCacheKey = () => `mytho${dyn}${!!map}`;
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
          vec4 c=texture2D(tC,u); float d=D(vec2(0.)); float edge=0.,soft=0.,inner=0.,part=0.;
          for(int i=0;i<4;i++){ vec2 o=i==0?vec2(1,0):i==1?vec2(-1,0):i==2?vec2(0,1):vec2(0,-1);
            float a=texture2D(tC,u+o*px).a, k=d-D(o);
            if(a>.5&&c.a<.5&&k>.02) edge=1.; if(a>.5&&c.a>.5){ if(k>.22) inner=1.; else if(abs(a-c.a)>.004&&k>.003) part=1.; } if(a<.5&&c.a<.5&&k>.9) soft=1.; }
          vec3 o=c.rgb*tint; if(inner>.5) o*=.16; else if(part>.5) o*=.42; if(soft>.5) o*=.55; if(edge>.5) o=vec3(.012,.010,.02);
          o=o/(1.+max(max(o.r,o.g),o.b)*.22)*1.27;
          o=mix(o*12.92,1.055*pow(max(o,0.),vec3(1./2.4))-.055,step(.0031,o));
          float l=dot(o,vec3(.3,.59,.11)); o=mix(vec3(l),o,c.a>.5?1.1:.8); if(c.a<.5) o*=vec3(1.02,1.02,1.03); if(c.a<.5) o=mix(o,o*o*(3.-2.*o),.35);
          vec2 q=u-.5; o*=1.02-dot(q,q)*.62;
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
    const K = [[0, '#8f9fd8', 1.4, '#7480b8', '#4c4460', 2.5, 1], [4.8, '#8f9fd8', 1.4, '#7480b8', '#4c4460', 2.5, 1], [6.3, '#ffb277', 2.4, '#a09cc4', '#64504a', 1.8, .25],
      [8.5, '#ffeed6', 2.8, '#a9b4cc', '#655c56', 1.5, 0], [15, '#fff0d8', 2.9, '#a9b4cc', '#655c56', 1.5, 0], [17.2, '#ffc48c', 3.0, '#a3a0cc', '#6a5450', 1.6, .05],
      [18.4, '#f0a080', 2.0, '#918cc0', '#5c4c60', 2.2, .6], [19.4, '#8f9fd8', 1.4, '#7480b8', '#4c4460', 2.5, 1], [24, '#8f9fd8', 1.4, '#7480b8', '#4c4460', 2.5, 1]];
    let i = 0; while (i < K.length - 2 && K[i + 1][0] <= t) i++;
    const a = K[i], b = K[i + 1], f = Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0])));
    const C = THREE.Color, mix = (x, y) => new C(x).lerp(new C(y), f);
    this.sun.color.copy(mix(a[1], b[1])); this.sun.intensity = a[2] + (b[2] - a[2]) * f;
    this.hemi.color.copy(mix(a[3], b[3])); this.hemi.groundColor.copy(mix(a[4], b[4])); this.hemi.intensity = a[5] + (b[5] - a[5]) * f;
    U.uMax.value = (this.sun.intensity * (.3 * this.sun.color.r + .59 * this.sun.color.g + .11 * this.sun.color.b) + this.hemi.intensity * (.3 * this.hemi.color.r + .59 * this.hemi.color.g + .11 * this.hemi.color.b)) / Math.PI;
    U.uNight.value = a[6] + (b[6] - a[6]) * f;
    const s = Math.min(1, Math.max(0, (t - 6) / 12)); // nắng luôn chiếu từ phía camera thấy được
    this.sunDir = new THREE.Vector3(1.15 - .5 * s, 1.15 - Math.abs(s - .5) * .7, .1 + .75 * s).normalize(); U.uSun.value.copy(this.sunDir);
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
