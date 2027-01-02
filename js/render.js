// Dựng hình: vẽ cảnh 3D ở độ phân giải thấp, thêm viền và giảm màu để ra chất pixel art.
import * as THREE from '../vendor/three.module.min.js';

// bản đồ chỗ trũng: chỗ nào giá trị cao thì đọng nước trước. Shader và phần chơi đọc chung một bảng.
const PN = 256, PM = .34, pudA = new Uint8Array(PN * PN);
{ let s = 77; const rn = () => (s = (s * 16807) % 2147483647) / 2147483647, oct = f => { const g = Float32Array.from({ length: f * f }, rn), q = PN / f; return (i, j) => { const x = i / q, y = j / q, a = Math.floor(x), b = Math.floor(y), u = x - a, v = y - b, U = u * u * (3 - 2 * u), V = v * v * (3 - 2 * v), G = (m, n) => g[(n % f) * f + m % f]; return (G(a, b) * (1 - U) + G(a + 1, b) * U) * (1 - V) + (G(a, b + 1) * (1 - U) + G(a + 1, b + 1) * U) * V; }; }, A = oct(16), B = oct(48), C = oct(104);
  const f = new Float32Array(PN * PN); for (let j = 0; j < PN; j++) for (let i = 0; i < PN; i++) f[j * PN + i] = A(i, j) * .3 + B(i, j) * .46 + C(i, j) * .24; const o = Float32Array.from(f).sort(); for (let i = 0; i < f.length; i++) { let a = 0, b = o.length; while (a < b) { const m = (a + b) >> 1; o[m] < f[i] ? a = m + 1 : b = m; } pudA[i] = Math.floor(a / o.length * 255); } } // thành phân vị: ngưỡng .97 nghĩa là 3% mặt đường
const pudT = new THREE.DataTexture(pudA, PN, PN, THREE.RedFormat, THREE.UnsignedByteType); pudT.wrapS = pudT.wrapT = THREE.RepeatWrapping; pudT.minFilter = pudT.magFilter = THREE.LinearFilter; pudT.unpackAlignment = 1; pudT.needsUpdate = true;
export function pudAt(x, z) { const u = x / PM - .5, v = z / PM - .5, a = Math.floor(u), b = Math.floor(v), U_ = u - a, V = v - b, G = (i, j) => pudA[((j % PN) + PN) % PN * PN + ((i % PN) + PN) % PN]; return ((G(a, b) * (1 - U_) + G(a + 1, b) * U_) * (1 - V) + (G(a, b + 1) * (1 - U_) + G(a + 1, b + 1) * U_) * V) / 255 > U.uPT.value; }

export const PX = 54; // số điểm ảnh cho mỗi đơn vị: cố định, để người và xe luôn đúng một cỡ pixel. Muốn to hơn thì phóng nguyên lần.
const EL = Math.PI / 6; // camera isometric 2:1
export const TOCAM = new THREE.Vector3(Math.cos(EL) / Math.SQRT2, Math.sin(EL), Math.cos(EL) / Math.SQRT2);
export const RIGHT = new THREE.Vector3(1, 0, -1).normalize();
export const UPV = new THREE.Vector3().crossVectors(TOCAM, RIGHT).normalize();

export const U = {
  uTime: { value: 0 }, uNight: { value: 0 }, uCut: { value: 0 }, uMenu: { value: 0 },
  uPS: { value: new THREE.Vector2() }, uPP: { value: new THREE.Vector3() }, uTo: { value: TOCAM }, uSun: { value: new THREE.Vector3(0, 1, 0) }, uMax: { value: 1 },
  uWind: { value: 1 }, uRain: { value: 0 }, uWet: { value: 0 }, uPT: { value: .975 }, uPud: { value: pudT }, uLight: { value: new THREE.Vector3(1, 1, 1) }, uSky: { value: new THREE.Color('#9fb6cc') },
  uTau: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, 1e5, 0, 0)) }, // tàu trên sông: x, z, hướng mũi, vận tốc; ô 0 là tàu gỗ
};

// gió: tán lá, tàu dừa, cỏ đung đưa theo từng đợt; cờ và đồ phơi phần phật. m: 3 lá, 24 tàu lá và cỏ, 25 vải
const SWAY = /* glsl */`
uniform float uWind,uTime;
vec3 sway(vec3 p, float m){ float lf=step(2.5,m)*step(m,3.5), fr=step(23.5,m)*step(m,24.5), cl=step(24.5,m)*step(m,25.5); if(lf+fr+cl<.5) return vec3(0.);
  float t=uTime, g=.55+.45*sin(t*.42+p.x*.045+p.z*.06)+.3*sin(t*.9+p.x*.09), h=clamp((p.y-.15)*.16,0.,1.4);
  float a=sin(t*1.35+p.x*.32+p.z*.27), b=sin(t*3.1+p.x*1.7+p.z*2.1+p.y*1.4), c=sin(t*2.3-p.x*1.3+p.z*1.6);
  vec3 o=vec3(.8,0.,-.45)*(h*(.09+.17*a)*g)+vec3(b,.55*c,-b*.6)*(lf*.05+fr*.06)*(.5+.7*g)*min(1.,.25+h*2.);
  if(cl>.5){ float w=sin(t*6.5-(p.x-p.z)*3.4+p.y*1.2), w2=sin(t*4.1-(p.x+p.z)*2.3); o=vec3(w*.075,.05*w2,w*.075)*(.45+.75*g); }
  return o*uWind; }`;

const PATTERN = /* glsl */`
uniform vec4 uTau[4];
float h21(vec2 p){ p=mod(p,97.13); p=fract(p*vec2(123.34,345.45)); p+=dot(p,p+34.345); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float bay(vec2 p){ vec2 a=mod(floor(p),4.); float x=a.x,y=a.y; float v=mod(x+y*2.,4.)*4.+mod(x*3.+y,4.); return (v+.5)/16.; }
vec3 glow=vec3(0.);
// bọt nước quanh thân tàu, sóng rẽ hai bên mũi, vệt nước sau đuôi. trả về (bọt, bóng nước sát mạn)
vec2 tauNuoc(vec2 p, float n){ vec2 o=vec2(0.); float tm=uTime;
  for(int i=0;i<4;i++){ vec4 b=uTau[i]; vec2 e=p-b.xy; if(dot(e,e)>3600.) continue; float c=cos(b.z), s=sin(b.z), v=b.w; vec2 l=vec2(c*e.x-s*e.y,s*e.x+c*e.y); float go=i==0?1.:0., W=mix(3.2,2.72,go), za=mix(-11.1,-9.9,go), zb=mix(11.4,10.9,go), ax=abs(l.x);
    float w=l.y<2.5?W:W*sqrt(max(0.,1.-pow((l.y-2.5)/(zb-2.5),2.3))), d=max(l.y>zb?length(vec2(ax,l.y-zb)):ax-w,za-l.y); if(d<0.) continue;
    float a=.15+.10*sin(l.y*1.9+l.x*1.7+tm*2.1)+.22*(n-.35)+min(v,14.)*.022; if(d<a) o.x=max(o.x,1.); // viền bọt áp sát mạn
    float g=fract(tm*.28+n*.35), q=abs(d-g*1.9); if(q<.045&&n>.42) o.x=max(o.x,.55*(1.-g)); o.y=max(o.y,1.-smoothstep(0.,2.1,d));
    if(v>.6){ float k=min(1.,v/9.), r=za-l.y; if(r>0.){ float m=2.5+r*.16, f=exp(-r/(6.+v*2.4)); if(ax<m&&vn(vec2(l.x*1.9,l.y*.9+tm*.6)*1.1)*.75+n*.4>1.12-.75*f*k) o.x=max(o.x,.9); }
      float t2=8.6-l.y, y=ax-(2.2+t2*.30), h=exp(-max(0.,t2)/(9.+v*1.7)); if(t2>0.&&abs(y+(n-.5)*.7)<(.12+.42*h)*k&&h>.12) o.x=max(o.x,h>.45?1.:.6); } }
  return o; }
// từng chiếc lá trên mặt màn hình: trả về (sáng tối, có lá hay là kẽ hở). fn: lá me li ti nằm ngang, còn lại là lá bản to
vec2 leafAt(vec3 wp, float fn){
  vec2 s=vec2((wp.x-wp.z)*.7071,wp.y*.866-(wp.x+wp.z)*.3536); s=(floor(s*42.)+.5)/42.; vec2 L=fn>.5?vec2(.19,.085):vec2(.19,.15); float on=0., v=0.;
  for(int i=0;i<3;i++){ float fi=float(i); vec2 q=s/L+vec2(fi*.37,fi*.61); float ro=floor(q.y); q.x+=.5*mod(ro,2.)+fi*.2; vec2 id=floor(q), f=fract(q)-.5; float h=h21(id+fi*19.+.5), g=h21(id+fi*7.+41.); f+=(vec2(h,g)-.5)*.42; float a=(g-.5)*(fn>.5?.7:2.2), c=cos(a), e=sin(a); f=vec2(c*f.x-e*f.y,e*f.x+c*f.y);
    float d=fn>.5?abs(f.x)*.95+abs(f.y)*1.25:length(f*vec2(1.,1.35))+max(0.,-f.y)*abs(f.x)*1.2; if(d<.47){ on=1.; v=(h-.5)*.62+(f.y>.06?.3:f.y<-.16?-.26:0.)+(fn<.5&&abs(f.x)<.07?.1:0.)-fi*.0; if(d>.4&&f.y<.0) v-=.3; } }
  return vec2(v,on); }
vec3 pat(vec3 c, float m, vec3 wp, vec3 n){
  vec2 uv = abs(n.y)>.6 ? wp.xz : (abs(n.x)>abs(n.z) ? wp.zy : wp.xy);
  vec2 t = floor(uv*32.+.01)/32.;
  float r = h21(t*7.13+3.1);
  if(wp.y<-.86&&wp.x<1300.&&(m<13.5||m>14.5)&&abs(n.y)<.7){ float x=wp.x+wp.z*.7, y=-1.13+.045*sin(x*1.3+uTime*1.5)+.035*sin(x*3.1-uTime*2.2); if(wp.y<y) return vec3(.93,.91,.82); c*=wp.y<y+.16?.55:.78; } // mép nước vỗ vào bờ, cọc
  if(m<.5||(m>18.5&&m<19.5)) return c*(.96+.08*r);
  if(m<1.5){ // ngói
    vec2 k=vec2(abs(n.x)>.4&&abs(n.y)>.3?wp.z:wp.x, wp.y*1.6); if(abs(n.y)>.95) k=wp.xz;
    k*=vec2(3.,2.2); float row=floor(k.y); k.x+=.5*mod(row,2.);
    float e=smoothstep(.0,.35,fract(k.y)); float g=step(.16,fract(k.x));
    return c*(.62+.38*e*g)*(.82+.3*h21(vec2(floor(k.x),row)));
  }
  if(m<2.5){ vec2 k=uv*vec2(2.5,5.); float row=floor(k.y); k.x+=.5*mod(row,2.); float g=step(.09,fract(k.x))*step(.18,fract(k.y));
    return c*(g>.5?.82+.3*h21(vec2(floor(k.x),row)):.55); }
  if(m<3.5){ // tán lá: từng chùm lá nổi khối, lấm tấm lá sáng, kẽ tối
    float fn=step(.248,fract(vMat+.001)); vec2 lf=leafAt(wp,fn), s=vec2((wp.x-wp.z)*.707,wp.y*.866-(wp.x+wp.z)*.354); float b=vn(s*3.1), e=(vn(s*2.6+7.)-vn(s*2.6+7.+vec2(-.3,.42)))*1.7, f=vn(s*(fn>.5?vec2(2.,7.5):vec2(5.))+40.);
    float k=n.y*.44+.40+(b-.5)*.55+e*.7+(f-.5)*.7+(lf.y>.5?lf.x:-.42); float q=k<.1?.2:k<.27?.36:k<.45?.56:k<.66?.82:k<.88?1.1:k<1.08?1.42:1.8;
    vec3 o=c*q; o.r*=.80+.25*q; o.b*=1.2-.36*q; return o; }
  if(m<4.5){ // vỏ cây: mảng vỏ xù xì, khe nứt dọc ngoằn ngoèo, rêu dưới gốc
    vec2 g=t; float wv=vn(vec2(g.x*2.,g.y*1.3))*.55; vec2 k=vec2(g.x*6.5+wv*2.,g.y*1.15); float a=vn(k), c1=abs(vn(vec2(g.x*5.+wv*2.4,g.y*.75)+30.)-.5), c2=abs(vn(vec2(g.x*9.+wv*2.,g.y*2.6)+60.)-.5), d=vn(g*vec2(1.6,.4)+9.);
    float o=a>.62?1.2:a>.42?.96:.76; if(c1<.05) o*=.42; else if(c1<.09) o*=1.14; if(c2<.035) o*=.62; vec3 q=c*o*(.8+.4*d)*(.92+.16*r);
    float ms=smoothstep(2.6,.1,wp.y)*.75+.12; if(vn(g*3.1+90.)*.7+r*.3<ms*.55) q=mix(q,vec3(.13,.17,.07)*(.7+.6*a),.62); if(vn(g*2.2+70.)>.83) q=mix(q,vec3(.42,.42,.36),.35); return q; }
  if(m<5.5){ return c*(fract(uv.x*4.)<.3?.74:1.)*(.94+.12*r); }
  if(m<6.5){ // tường sơn mới: phẳng, chân tường hơi sậm
    float a=vn(uv*.9); return c*(.955+.06*a)*(.985+.03*r)*mix(.9,1.,smoothstep(.0,.7,wp.y)); }
  if(m<7.5){ vec2 k=floor(wp.xz*.45)+floor(wp.y*.4); float on=step(.42,h21(k+7.));
    glow+=vec3(1.,.68,.3)*uNight*on*1.1; return c*(fract((uv.x+uv.y)*.9)<.16?1.5:1.); }
  if(m>9.5&&m<10.5&&wp.y>.6&&uNight>.01){ vec2 d=wp.xz-vec2(-769.,43.); float k=dot(d,vec2(.2099,.9777)), o=dot(d,vec2(.9777,-.2099)), q=(k-14.)/21., i=floor(q+.5); vec2 e=vec2((q-i)*21.,o-(mod(i,2.)<.5?3.:-3.)); glow+=vec3(1.,.62,.28)*uNight*.34*exp(-dot(e,e)*vec2(.05).x); } // vệt đèn vàng trên mặt cầu Rạch Miễu
  if(m<8.5){ glow+=vec3(1.,.8,.48)*uNight*2.2; return c; }
  if(m<9.5){ glow+=c*.8; return c; }
  if(m<10.5){ // nhựa đường: hạt đá li ti, mảng vá cũ mới, đường nứt, vết dầu
    float a=vn(t*.22), b=vn(t*vec2(.42,.5)+9.), cr=abs(vn(t*.42+40.)+.18*vn(t*2.1)-.59); vec3 o=c*(.97+.07*a)*(b>.72?.94:1.);
    vec2 pg=floor(t/11.); float ph=h21(pg*1.7+3.); if(ph>.9){ vec2 pd=abs(t-(pg+.5)*11.)-vec2(1.6+h21(pg+2.)*1.5,1.2); float pm=max(pd.x,pd.y); if(pm<0.) o*=.9; if(abs(pm)<.03) o*=.8; }
    if(cr<.005&&a>.6) o*=.72; float oil=vn(t*.55+150.); if(oil>.88) o*=.88; o*=.965+.07*r; if(r>.99) o*=1.22;
    return o*(.92+.12*smoothstep(.42,.6,vn(wp.xz*.16+3.))); }
  if(m<11.5){ // vỉa hè: ô gạch đồng tâm xếp như rẻ quạt, có viên vỡ, viên lún, vết ố
    vec2 kc=t/2.7, ci=floor(kc), f=(fract(kc)-.5)*2.7; float dd=length(f), a=vn(t*.45+3.), ln=0., id=0.; vec3 lt=vec3(1.27,1.33,1.42), dk=vec3(1.08,1.13,1.22);
    if(dd<1.28){ float q=dd/.32, fl=floor(q), nn=max(1.,floor((fl+.5)*5.2)), an=(atan(f.x,f.y)/6.2832+.5)*nn+fl*.5; ln=max(step(fract(q),.13),step(fract(an)*(dd+.02)*6.2832/nn,.045)*.8); id=h21(vec2(floor(an)+fl*17.,ci.x*7.+ci.y*13.)); lt=mod(fl,2.)<.5?dk:lt; }
    else { vec2 k=t/.54; ln=max(step(fract(k.x),.1),step(fract(k.y),.1)); id=h21(floor(k)); }
    float jt=max(step(abs(f.x),1.35)*step(1.31,abs(f.x)),step(abs(f.y),1.35)*step(1.31,abs(f.y))); vec3 o=c*lt*(id>.93?.8:.9+.15*id)*(.93+.12*a); o*=1.-.34*ln; o*=1.-.36*jt; { float ck=abs(vn(t*.9+110.)-.5); if(ck<.012&&a>.55) o*=.62; float st=vn(t*.35+210.); if(st>.74) o*=.86; } if(vn(t*.7+60.)>.84) o*=.93; return o*(.98+.04*r)*mix(.95,1.05,smoothstep(.46,.6,vn(wp.xz*.3+17.))); }
  if(m<12.5){ // cỏ: ngọn cỏ dựng theo chiều màn hình, chỗ rậm chỗ trụi đất
    vec2 s=vec2((wp.x-wp.z)*20.,(wp.x+wp.z)*8.5); float cl=vn(wp.xz*.8+5.), c2=vn(wp.xz*2.6+15.), co=floor(s.x), b=h21(vec2(co,floor(s.y+h21(vec2(co,1.))*3.))), d=h21(vec2(co,floor(s.y*.5+h21(vec2(co,9.))*7.)));
    float k=cl*.5+c2*.34+b*.4; float q=k<.36?.28:k<.52?.44:k<.7?.64:k<.86?.86:1.08; if(d>.93) q=1.34; { float dr=vn(wp.xz*.42+31.)+.22*vn(wp.xz*2.4+3.); if(dr>.93+b*.09){ float g2=vn(wp.xz*5.); return vec3(.27,.165,.085)*(.62+.5*g2+.22*r)*(dr<.99+b*.05?.72:1.); } } vec3 o=c*q; o.b*=.8; if(d>.988) o=h21(vec2(co,3.))>.5?vec3(.66,.55,.14):vec3(.62,.30,.10); return o*(.82+.3*smoothstep(.4,.62,vn(wp.xz*.3+17.))); }
  if(m<13.5){ vec2 k=t*2.; vec2 f=fract(k); float g=step(.13,f.x)*step(.13,f.y); return c*(g>.5?.84+.26*h21(floor(k)):.6)*(.95+.1*r); }
  if(m<14.5){ // nước sông: nhiều lớp sóng gối nhau chạy theo dòng, sườn sóng sáng tối theo nắng
    float tm=uTime; vec2 q=vec2(t.x-t.y,t.x+t.y); float a=vn(q*vec2(.045,.13)+vec2(tm*.03,-tm*.05)), e=vn(q*vec2(.13,.36)+vec2(-tm*.07,tm*.10)+50.), n=vn(q*vec2(.55,1.35)+vec2(tm*.35,-tm*.55)), n2=vn(q*vec2(1.15,3.1)+vec2(-tm*.4,-tm*.8)+20.);
    float wv=(e-.5)*5.5+(a-.5)*4., f1=q.y*.62+q.x*.10-tm*.95+wv, f2=q.y*1.12-q.x*.21-tm*1.45+wv*1.5, f3=q.y*2.35+q.x*.33-tm*2.3+wv*1.2+n*3.;
    float s=.42*cos(f1)+.34*cos(f2)+.24*cos(f3)*(.4+e)+(n-.5)*.75+(n2-.5)*.42; float lv=s<-.62?.72:s<-.24?.83:s<.16?.93:s<.52?1.03:s<.86?1.13:1.25;
    vec3 o=c*lv*(.9+.18*a); o*=mix(vec3(.90,1.0,1.07),vec3(1.03,1.01,.96),smoothstep(.72,1.15,lv));
    vec2 g=vec2(q.x*.9,q.y*2.6), id=floor(g); float h=h21(id+3.), ph=fract(tm*.38+h); if(s>.60&&h>.62&&ph<.5&&abs(fract(g.y)-.5+.35*sin(q.x*1.3))<.16) o=mix(o,vec3(1.,.93,.74),.62*(1.-uNight*.75)); // nắng lấp lánh trên ngọn sóng
    if(wp.y<-1.){ vec2 k=tauNuoc(t,n2*.6+n*.4); o*=1.-.24*k.y; o=mix(o,vec3(.97,.95,.86)*(.86+.2*n2),k.x*.88); }
    return o; }
  if(m<15.5){ vec2 f=fract(t*4.); return c*(length(f-.45)<.32?1.16:.84); }
  if(m<16.5){ float a=h21(vec2(floor(uv.y*5.),3.)); return c*(fract(uv.y*5.)<.18?.6:.84+.25*a)*(.94+.12*r); }
  if(m<17.5) return c;
  if(m>19.5&&m<20.5){ // rãnh sát bó vỉa: đất cát, cặn
    float a=vn(t*2.3), b=h21(floor(wp.xz*20.)); return b<.06+a*.16?c*.7:b>.95?c*1.3:c*(.92+.18*a); }
  if(m>20.5&&m<21.5){ // bó vỉa: c.x là vị trí dọc, c.y là bề ngang
    float s=c.x, j=step(fract(s/1.25),.035), e=h21(vec2(floor(s/1.25),4.)), a=vn(vec2(s*2.2,c.y*6.)); float k=c.y<.22?.6:c.y<.46?1.18:c.y<.86?.94:.7; k*=(.88+.2*e)*(.9+.2*a); if(j>.5) k*=.45; if(a>.8) k*=.82; return vec3(.5,.49,.45)*k*(.96+.08*r); }
  if(m>29.5){
    if(m<30.5){ // kính phản chiếu trời mây, tối lại thì từng ô sáng đèn
      vec2 q=floor(vec2(uv.x,wp.y)*14.)/14.; float sk=clamp(wp.y/17.,0.,1.), cl=vn(vec2(q.x*.2+q.y*.12,q.y*.3)+n.xz*9.), bd=fract((q.x+q.y*.8)*.13);
      vec3 o=c*mix(.62,1.22,sk); if(cl>.56) o=mix(o,vec3(.62,.72,.78),.34); if(bd<.1||(bd>.14&&bd<.17)) o=mix(o,vec3(.75,.86,.92),.42); vec2 k=floor(vec2(uv.x/2.1,wp.y/3.05)); float on=step(.34,h21(k+11.)), wm=h21(k+4.);
      o=mix(o,o*.42,uNight); glow+=mix(vec3(1.,.72,.36),vec3(.78,.88,1.),step(.72,wm))*uNight*on*(.55+.3*wm)*(.8+.2*step(.5,fract(uv.x*1.4))); return o; }
    if(m<31.5){ // tấm ốp phẳng, mạch rất mảnh
      vec2 f=fract(vec2(uv.x/1.5,wp.y/1.55)); float e=abs(n.y)>.6?1.:step(.022,f.x)*step(.022,f.y); return c*mix(.84,1.,e)*(.97+.05*h21(floor(vec2(uv.x/1.5,wp.y/1.55))))*(.99+.02*r)*mix(.92,1.,smoothstep(0.,.6,wp.y)); }
    if(m<32.5){} else if(m<33.5){ // sàn đá đánh bóng: tấm lớn, mạch mảnh, vân chìm
      vec2 k=wp.xz/vec2(2.5,2.5), i=floor(k), f=fract(k); float j=step(.012,f.x)*step(.012,f.y), q=h21(i+5.); vec2 w=wp.xz*mix(vec2(.34,.9),vec2(.9,.34),step(.5,q))+q*40.; float a=vn(w+vn(w*1.7)*1.3), b=abs(vn(w*.7+vn(w*2.1)*.8+9.)-.5);
      return c*(.975+.05*q)*(.965+.07*a)*(b<.012?1.-.1*step(.35,a):1.)*mix(.8,1.,j); }
    else if(m<34.5){ vec2 k=floor(wp.xz*12.); return c*(.9+.12*h21(k)+.06*mod(k.x+k.y,2.)); } // thảm dệt
    else { float f=fract((uv.x+uv.y*0.)*2.6); return c*(f<.14?.55:f<.24?1.12:f>.9?.8:.97+.05*r)*mix(.88,1.,smoothstep(0.,1.2,wp.y)); } // lam gỗ dọc
    float a=vn(uv*1.7+vn(uv*3.)*1.5), v=abs(vn(uv*vec2(.9,1.6)+vn(uv*2.2))-.5); return c*(.9+.14*a)*(v<.018?1.22:1.)*(.98+.04*r); }
  if(m>25.5){
    if(m<26.5){ float h=dot(wp.xz,vec2(.045,.03))-uTime*.09; vec3 k=clamp(abs(mod(h*6.+vec3(0.,4.,2.),6.)-3.)-1.,0.,1.); float d=step(.3,fract((wp.x+wp.z)*1.6)); glow+=k*k*(.35+1.25*d)*uNight; return mix(c*.8,k*.25,uNight); } // dải đèn đổi màu chạy dọc bờ kè
    if(m<27.5){ // chữ MỸ THO CITY: sáng dần từng chữ, chớp cả hàng, rồi chạy màu
      float i=floor(c.r*13.), f=step(.6,c.g), q=mod(uTime,16.), on=1.; vec3 k=vec3(1.,.72,.12);
      if(q<4.5) on=step(i*.33,q); else if(q<8.) on=step(.45,fract((q-4.5)*1.4)); else { float h=i*.077-uTime*.22; k=clamp(abs(mod(h*6.+vec3(0.,4.,2.),6.)-3.)-1.,0.,1.); k=mix(vec3(1.),k,.85); k*=k; on=.8+.2*sin(uTime*3.+i); }
      float d=.72+.5*step(length(fract(vec2(wp.x,wp.y)*3.4)-.5),.3); glow+=k*uNight*(.06+on*(f>.5?1.35*d:.07)); float dt=step(length(fract(vec2(wp.x,wp.y)*3.4)-.5),.24); vec3 b=f>.5?vec3(.80,.33,.03)*(1.-.35*dt):vec3(.60,.62,.66); return b*mix(1.,f>.5?.35:.8,uNight)*(.95+.08*r); }
    if(m<28.5){ glow+=c*vec3(1.,.78,.5)*uNight*(.34+.1*vn(wp.xz*.3+wp.y*.2)); return c*(.95+.08*r); }
    glow+=c*uNight*(1.15+.45*sin(uTime*1.7+wp.y*1.2+wp.x*.4)); return c; }
  if(m>23.5) return c*(.96+.08*r);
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
    const has = !map, sw = has && !dyn;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\n${has ? 'attribute float aMat;' : ''} varying float vMat; varying vec3 vWP; varying vec3 vWN;${sw ? SWAY : ''}`)
      .replace('#include <project_vertex>', `vec3 still=transformed; ${sw ? 'transformed+=sway((modelMatrix*vec4(still,1.)).xyz,aMat);' : ''}
#include <project_vertex>
        vWP=(modelMatrix*vec4(still,1.)).xyz; vWN=normalize(mat3(modelMatrix)*normal); vMat=${has ? 'aMat' : '17.'};`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
        varying float vMat; varying vec3 vWP; varying vec3 vWN;
        uniform float uTime,uNight,uCut,uMenu; uniform vec2 uPS; uniform vec3 uPP,uTo,uSun; uniform float uMax,uRain,uWet,uPT; uniform sampler2D uPud; uniform vec3 uLight; float pud=0.;${PATTERN}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        ${dyn ? '' : `if(uCut>0. && vWP.y>uPP.y+.8 && abs(vMat-27.)>.5 && dot(vWP-uPP,uTo)>1.){ vec2 d=(gl_FragCoord.xy-uPS)*vec2(1.,.9); float q=length(d)/uCut;
          if(q<1. && bay(gl_FragCoord.xy)<mix(1.05,.35,q*q)) discard; }
          ${map ? 'if(uMenu>.5 && vWP.y>.4 && vWN.y<.5 && dot(vWP-uPP,uTo)>1. && dot(vWP-uPP,uTo)<40. && vWP.y<3. && abs(vWN.x-vWN.z)<.01) discard;' : `if(uMenu>.5&&vMat>2.5&&vMat<4.5&&vWP.y>.155&&dot(vWP-uPP,uTo)>-.6) discard; if(vMat>2.5&&vMat<3.5&&fract(vMat+.001)>.004){ float fv=fract(vMat+.001), fn=step(.248,fv), t=(fv-fn*.25)*5.; if(t>.42){ vec2 lf=leafAt(vWP,fn); if(lf.y<.5||t+lf.x*.35>.9) discard; } } else if(vMat>2.5&&vMat<3.5){ float fr=dot(normalize(vWN),uTo); if(fr<.6){ vec2 lf=leafAt(vWP,0.); if(lf.y<.5||lf.x+fr*1.6<.12) discard; } }`}`}
        ${dyn ? `if(vMat>7.5&&vMat<8.5) glow+=diffuseColor.rgb*(.2+uNight*1.6); else if(vMat>8.5&&vMat<9.5) glow+=diffuseColor.rgb*.7; else if(vMat>29.5&&vMat<30.5) glow+=vec3(1.,.60,.22)*uNight*(.28+dot(diffuseColor.rgb,vec3(.8)));`
        : `diffuseColor.rgb=pat(diffuseColor.rgb,floor(vMat+.5),vWP,vWN);
        if(vWN.y>.8&&vWP.y>-.05&&vWP.y<.32&&(vMat>9.5&&vMat<11.5||vMat>12.5&&vMat<13.5||vMat>19.5&&vMat<21.5||vMat<.5&&vWP.y<.06)){ // đường ướt, vũng nước, giọt mưa rơi
          vec2 tp=floor(vWP.xz*20.+.01)/20.; float pn=texture2D(uPud,tp/87.04).r, onR=step(vWP.y,.06);
          diffuseColor.rgb*=mix(vec3(1.),vec3(.60,.63,.70),uWet*(.75+.25*smoothstep(.3,.7,pn)));
          float th=uPT+(1.-onR)*.05*step(.5,uPT); if(pn>th&&onR>.5){ pud=1.; diffuseColor.rgb=mix(diffuseColor.rgb*.5,vec3(.075,.085,.10),.55); vec2 rc=tp*1.6, ri=floor(rc); float rt=fract(uTime*1.3+h21(ri)), rd=length(fract(rc)-.5); if(uRain>.05&&h21(ri+floor(uTime*1.3+h21(ri))*3.)<uRain*.8&&abs(rd-rt*.45)<.045) glow+=vec3(.16,.19,.22)*(1.-rt); }
          else if(onR>.5&&pn>th-.012) diffuseColor.rgb*=.66;
          if(uRain>.05){ vec2 dc=floor(vWP.xz*8.); if(h21(dc+floor(uTime*9.)*1.7)<uRain*.014) glow+=vec3(.17,.19,.22)*(1.-uNight*.5); }
        }`}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n totalEmissiveRadiance+=glow${map ? '+diffuseColor.rgb*(.08+uNight*.62)' : ''};`)
      .replace('#include <opaque_fragment>', `${dyn ? `{ vec3 bc=diffuseColor.rgb; float t=dot(normalize(vWN),vec3(-.2318,.8764,.4222)); // nắng cố định từ phía trên bên trái màn hình, đúng bốn bậc màu như tranh pixel
          vec3 c=t>.9?mix(bc*1.22,vec3(1.,.97,.86),.10):t>.5?bc:t>.02?bc*vec3(.70,.70,.78):bc*vec3(.46,.45,.56); if(vMat>16.5&&vMat<17.5) c=bc; { float ll=dot(uLight,vec3(.3,.59,.11)); outgoingLight=c*mix(vec3(ll),uLight,.35+.65*uNight)*1.08; } outgoingLight+=vec3(0.)+totalEmissiveRadiance; }` : ''}\n#include <opaque_fragment>\n gl_FragColor.a=${dyn ? '(vMat>16.5&&vMat<17.5)?1.:.6+.38*fract(dot(floor(diffuseColor.rgb*90.),vec3(.113,.317,.571)))' : map ? '.4' : '(pud>.5||vMat>22.5&&vMat<23.5)?.45:(vMat>32.5&&vMat<33.5)?.38:(vMat>9.5&&vMat<15.5||vMat>19.5&&vMat<21.5)?0.:(vMat>2.5&&vMat<3.5||vMat>17.5&&vMat<18.5)?.1:(vMat>16.5&&vMat<17.5)?.05:.2+.1*fract(dot(floor(vColor.rgb*40.),vec3(.37,.61,.83)))'};`);
  };
  mat.userData.dyn = dyn; mat.customProgramCacheKey = () => `mytho${dyn}${!!map}`;
  return mat;
}

// bóng của lá, cờ cũng lay theo gió
export function swayDepth() {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  m.onBeforeCompile = s => { s.uniforms.uWind = U.uWind; s.uniforms.uTime = U.uTime; s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute float aMat;${SWAY}`).replace('#include <project_vertex>', 'transformed+=sway((modelMatrix*vec4(transformed,1.)).xyz,aMat);\n#include <project_vertex>'); };
  m.customProgramCacheKey = () => 'mythosway'; return m;
}

export class View {
  constructor(canvas) {
    this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    this.r.shadowMap.enabled = true; this.r.shadowMap.type = THREE.PCFShadowMap;
    this.scene = new THREE.Scene();
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 420);
    this.cam.up.copy(UPV);
    this.ppm = PX; this.rows = 400; this.target = new THREE.Vector3();
    this.sun = new THREE.DirectionalLight('#fff', 2); this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048); this.sun.shadow.bias = -.0012; this.sun.shadow.normalBias = .05; this.sun.shadow.radius = 2.6; this.sun.shadow.intensity = .8;
    this.hemi = new THREE.HemisphereLight('#aab', '#654', 1);
    this.scene.add(this.sun, this.sun.target, this.hemi);
    this.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    this.rt.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
    this.post = new THREE.ShaderMaterial({
      depthTest: false, depthWrite: false,
      uniforms: { tC: { value: this.rt.texture }, tD: { value: this.rt.depthTexture }, px: { value: new THREE.Vector2() }, tint: { value: new THREE.Color('#fff') }, uTime: U.uTime, uRain: U.uRain, uNight: U.uNight, uSky: U.uSky, ppm: { value: 20 } },
      vertexShader: 'varying vec2 u; void main(){u=uv; gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: /* glsl */`varying vec2 u; uniform sampler2D tC,tD; uniform vec2 px; uniform vec3 tint,uSky; uniform float uTime,uRain,uNight,ppm;
        float hh(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); }
        float D(vec2 o){return texture2D(tD,u+o*px).r*419.;}
        float bay(vec2 p){ vec2 a=mod(floor(p),4.); return (mod(a.x+a.y*2.,4.)*4.+mod(a.x*3.+a.y,4.)+.5)/16.; }
        void main(){
          vec4 c=texture2D(tC,u); float d=D(vec2(0.)); float edge=0.,soft=0.,inner=0.,part=0.;
          for(int i=0;i<4;i++){ vec2 o=i==0?vec2(1,0):i==1?vec2(-1,0):i==2?vec2(0,1):vec2(0,-1);
            float a=texture2D(tC,u+o*px).a, k=d-D(o);
            if(a>.55&&c.a<.5&&k>.02) edge=1.; if(a>.55&&c.a>.55){ if(k>.085) inner=1.; else if(abs(a-c.a)>.004&&k>.002&&a<.993&&c.a<.993) part=1.; } if(a<.5&&c.a<.5&&k>.5&&(a<.03||a>.07)&&!(a<.13&&c.a>.08&&c.a<.13)) soft=max(soft,a>.15?2.:k>.9?1.:0.); if(a>.15&&a<.35&&c.a>.15&&c.a<.35&&abs(a-c.a)>.004&&k>.012) soft=max(soft,1.); }
          if(c.a>.43&&c.a<.47){ // vũng nước: dò tia phản chiếu ngược lên ảnh vừa vẽ
            vec2 sp=floor(gl_FragCoord.xy); vec3 rf=uSky*(sin(sp.y*.23+sin(sp.x*.045+uTime*.4)*2.2+uTime*.5)>.93?.8:.6); float wob=floor(sin(gl_FragCoord.y*.85+uTime*3.)*(.55+uRain)+.5), got=0.;
            for(int i=1;i<=34;i++){ float s=float(i)*.085*(1.+float(i)*.055), k=floor(s*.866*ppm+.5); vec2 q=u+vec2(wob,k)*px; if(q.y>1.) break; vec4 h=texture2D(tC,q); float z=texture2D(tD,q).r*419., rz=d+.5*s; if(z<rz-.04&&z>rz-1.1-s*.3&&h.a<.5&&!(h.a>.43&&h.a<.47)&&h.a>.04){ rf=h.rgb; got=1.; break; } }
            c.rgb=mix(c.rgb,rf,got>.5?.7:.46); }
          if(c.a>.37&&c.a<.39){ // sàn bóng trong nhà: soi mờ đồ vật đứng trên, càng cao càng nhạt
            for(int i=1;i<=22;i++){ float s=float(i)*.1*(1.+float(i)*.07), k=floor(s*.866*ppm+.5); vec2 q=u+vec2(0.,k)*px; if(q.y>1.) break; vec4 h=texture2D(tC,q); float z=texture2D(tD,q).r*419., rz=d+.5*s; if(z<rz-.04&&z>rz-1.1-s*.35&&!(h.a>.37&&h.a<.39)){ c.rgb=mix(c.rgb,h.rgb,.34*exp(-s*.34)); break; } } }
          vec3 o=c.rgb*tint; if(inner>.5) o=o*.1+vec3(.004,.003,.008); else if(part>.5) o*=.3; if(soft>1.5) o*=.2; else if(soft>.5) o*=.5; if(edge>.5) o=vec3(.012,.010,.02);
          bool art=c.a>.505&&c.a<.53; if(!art) o=o/(1.+max(max(o.r,o.g),o.b)*.22)*1.27;
          o=mix(o*12.92,1.055*pow(max(o,0.),vec3(1./2.4))-.055,step(.0031,o));
          float l=dot(o,vec3(.3,.59,.11)); o=mix(vec3(l),o,art?1.04:c.a>.5?1.24:c.a>.35?1.25:c.a>.15?.92:.74); if(c.a<.15) o*=vec3(.98,.965,.95); if(c.a<.5) o=mix(o,o*o*(3.-2.*o),.4);
          if(uRain>.01){ // vệt mưa xiên
            for(int i=0;i<2;i++){ float f=float(i); vec2 p=gl_FragCoord.xy+vec2(gl_FragCoord.y*.22,0.); float co=floor(p.x/(1.+0.*f)), sp=430.+hh(vec2(co,f))*160., L=70.+f*40., y=p.y+uTime*sp+hh(vec2(co,f+7.))*300., n=floor(y/L); if(hh(vec2(co,n+f*31.))<uRain*.10&&mod(y,L)<9.+f*6.) o=mix(o,vec3(.72,.80,.90),f>.5?.38:.24); }
            o=mix(o,vec3(.42,.47,.55)*(1.-uNight*.6),uRain*.13); }
          vec2 q=u-.5; o*=1.03-dot(q,q)*.40; { float lm=1.-uNight*.65; vec3 b=1.-(1.-min(o,1.))*(1.-min(o,1.)); o=mix(o,b,(art||c.a>.5?.10:.20)*lm); float g=dot(o,vec3(.3,.59,.11)); o=mix(vec3(g),o,1.+(art||c.a>.5?.05:.16)*lm); o=max(o,0.); }
          o=art?floor(o*30.+.5)/30.:c.a>.5?floor(o*13.+.5)/13.:floor(o*24.+bay(gl_FragCoord.xy)*.22+.4)/24.;
          gl_FragColor=vec4(o,1.); }`,
    });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.post); this.quad.frustumCulled = false;
    this.pscene = new THREE.Scene(); this.pscene.add(this.quad);
    this.pcam = new THREE.Camera();
    this.resize();
  }
  // rows: muốn thấy chừng bao nhiêu hàng điểm ảnh; mỗi điểm luôn chiếm trọn một số nguyên điểm màn hình
  fit(rows) { this.rows = rows; this.nac(Math.max(1, Math.round(innerHeight * (window.devicePixelRatio || 1) / rows))); }
  nac(k) { const dpr = window.devicePixelRatio || 1, key = k + '/' + innerWidth + '/' + innerHeight + '/' + dpr; if (key !== this.key) { this.key = key; this.k = k; this.resize(); } }
  // m: mỗi đơn vị đường dài 27 × m điểm màn hình. Máy yếu (eco) thì vẽ thưa hơn nhưng khung nhìn giữ nguyên
  zoom(m) { const min = !(m % 2) && !this.eco; this.ppm = min ? PX : PX / 2; this.nac(min ? m / 2 : m); }
  resize() {
    const dpr = window.devicePixelRatio || 1; this.k ||= 2; this.scale = this.k / dpr;
    this.w = Math.ceil(innerWidth / this.scale); this.h = Math.ceil(innerHeight / this.scale);
    this.r.setPixelRatio(1); this.r.setSize(this.w, this.h, false); const st = this.r.domElement.style; st.imageRendering = 'pixelated'; st.width = this.w * this.scale + 'px'; st.height = this.h * this.scale + 'px';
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
    { const k = U.uRain.value; this.sun.intensity *= 1 - .55 * k; this.hemi.intensity *= 1 + .12 * k; this.sun.color.lerp(new C('#b8c4d8'), k * .7); this.sun.shadow.intensity = .8 - .45 * k; }
    U.uMax.value = (this.sun.intensity * (.3 * this.sun.color.r + .59 * this.sun.color.g + .11 * this.sun.color.b) + this.hemi.intensity * (.3 * this.hemi.color.r + .59 * this.hemi.color.g + .11 * this.hemi.color.b)) / Math.PI;
    U.uNight.value = a[6] + (b[6] - a[6]) * f; { const S = this.sun.color, H = this.hemi.color, i = this.sun.intensity / Math.PI * .8, j = this.hemi.intensity / Math.PI; U.uLight.value.set(S.r * i + H.r * j, S.g * i + H.g * j, S.b * i + H.b * j); U.uSky.value.copy(H).lerp(S, .35).multiplyScalar(.95 - U.uNight.value * .62); }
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
    U.uTime.value = time; this.post.uniforms.ppm.value = this.ppm;
    const t = this.target, s = 1 / this.ppm;
    const a = Math.round(t.dot(RIGHT) / s) * s, b = Math.round(t.dot(UPV) / s) * s, c = t.dot(TOCAM);
    this.ct = new THREE.Vector3().addScaledVector(RIGHT, a).addScaledVector(UPV, b).addScaledVector(TOCAM, c);
    const hw = this.w / 2 * s, hh = this.h / 2 * s, cam = this.cam;
    cam.left = -hw; cam.right = hw; cam.top = hh; cam.bottom = -hh; cam.updateProjectionMatrix();
    cam.position.copy(this.ct).addScaledVector(TOCAM, 200); cam.lookAt(this.ct); cam.updateMatrixWorld();
    // bóng đổ đi theo camera
    const R = Math.max(hw, hh * 2) + 12, sc = this.sun.shadow.camera;
    if (sc.right !== R) { sc.left = -R; sc.right = R; sc.top = R; sc.bottom = -R; sc.near = 1; sc.far = 220; sc.updateProjectionMatrix(); }
    this.sun.target.position.set(Math.round(this.ct.x / 2) * 2, Math.round(t.y / 2) * 2, Math.round(this.ct.z / 2) * 2);
    this.sun.position.copy(this.sun.target.position).addScaledVector(this.sunDir, 110);
    const [px, py] = this.project(U.uPP.value.x, U.uPP.value.y + .8, U.uPP.value.z);
    U.uPS.value.set(px / this.scale, this.h - py / this.scale);
    // người và xe luôn đứng đúng ô điểm ảnh, nên hình không rung hay đổi nét khi di chuyển
    for (const g of this.scene.children) if (g.userData.spr && g.visible) { const p = g.position, u = p.dot(RIGHT) / s, v = p.dot(UPV) / s; p.addScaledVector(RIGHT, (Math.round(u) - u) * s).addScaledVector(UPV, (Math.round(v) - v) * s); g.updateMatrixWorld(); if (g.userData.draw) { const e = 3.4, X = p.dot(RIGHT) - a, Y = p.dot(UPV) - b; if (Math.abs(X) < hw + e && Math.abs(Y) < hh + e || !g.userData.ve) { g.userData.ve = 1; g.userData.draw(); } } }
    this.r.setRenderTarget(this.rt); this.r.render(this.scene, cam); this.r.setRenderTarget(null); this.r.render(this.pscene, this.pcam);
  }
}
