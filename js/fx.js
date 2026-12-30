// Hạt nhỏ: nước bắn, lá rơi, khói xả, hơi nước, lông chim. Mỗi hạt là một khối vuông tí hon.
import * as THREE from '../vendor/three.module.min.js';
import { U } from './render.js';

const N = 620, M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3();
export class Fx {
  constructor(scene) {
    const mat = new THREE.ShaderMaterial({ uniforms: { uL: U.uLight }, vertexShader: 'varying vec3 c; varying float n; void main(){ c=instanceColor; n=.75+.25*normal.y; gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.); }', fragmentShader: 'varying vec3 c; varying float n; uniform vec3 uL; void main(){ gl_FragColor=vec4(c*uL*n,.37); }' });
    this.m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat, N); this.m.frustumCulled = false; this.m.count = 0; this.m.setColorAt(0, new THREE.Color()); scene.add(this.m); this.p = []; this.c = new THREE.Color();
  }
  add(o) { if (this.p.length >= N) return; this.p.push({ vx: 0, vy: 0, vz: 0, g: 0, s: .08, grow: 0, t: 1, w: 0, fl: 0, y0: 0, ...o, t0: o.t || 1 }); }
  splash(x, z, dx, dz, n = 4, k = 1) { for (let i = 0; i < n; i++) { const s = i % 2 ? 1 : -1, v = (1.2 + Math.random() * 1.8) * k; this.add({ x: x - dz * s * .2, y: .06, z: z + dx * s * .2, vx: -dz * s * v - dx * .4, vy: 1.6 + Math.random() * 1.8 * k, vz: dx * s * v - dz * .4, g: 9, s: .04 + Math.random() * .045, t: .6, col: Math.random() < .4 ? '#dfeef4' : '#8fb4c8' }); } }
  smoke(x, y, z) { this.add({ x, y, z, vx: (Math.random() - .5) * .3, vy: .35 + Math.random() * .3, vz: (Math.random() - .5) * .3, s: .07, grow: .22, t: .55 + Math.random() * .3, col: Math.random() < .5 ? '#8d8c92' : '#77767d' }); }
  steam(x, y, z) { this.add({ x: x + (Math.random() - .5) * .3, y, z: z + (Math.random() - .5) * .3, vx: .12, vy: .55, s: .09, grow: .13, t: 1.3, col: '#e9e6df', fl: .25 }); }
  leaf(x, y, z, L) { this.add({ x, y, z, vx: .5 + Math.random() * .6, vy: -.75 - Math.random() * .5, vz: -.2 + Math.random() * .4, s: .13, t: 14, w: 2 + Math.random() * 3, fl: .9, leaf: 1, y0: .06, col: (L || ['#d8a02c', '#b8742a', '#8f9a3a', '#e0b83c'])[Math.floor(Math.random() * 4)] }); }
  feather(x, y, z) { this.add({ x, y, z, vx: (Math.random() - .5) * 1.4, vy: .4, vz: (Math.random() - .5) * 1.4, g: .8, s: .09, t: 1.4, w: 3, fl: .6, leaf: 1, col: '#d5d8de' }); }
  update(dt, wind) {
    let n = 0; const L = this.p;
    for (let i = 0; i < L.length; i++) {
      const o = L[i]; o.t -= dt; if (o.t <= 0) { L[i--] = L[L.length - 1]; L.pop(); if (i >= L.length) break; continue; }
      const age = o.t0 - o.t; if (o.y > o.y0 || o.vy > 0) { o.vy -= o.g * dt; o.x += (o.vx + Math.sin(age * 2.3 + o.t0) * o.fl + (o.leaf ? wind * .8 : 0)) * dt; o.z += (o.vz + Math.cos(age * 1.9) * o.fl) * dt; o.y += o.vy * dt * (o.leaf ? .75 + .5 * Math.sin(age * 5) : 1); if (o.y < o.y0) { o.y = o.y0; if (o.leaf) o.t = Math.min(o.t, 3); else o.t = 0; } } else if (o.leaf) { o.w = 0; }
      const s = (o.s + o.grow * age) * (o.t < .25 ? .4 + o.t * 2.4 : 1); E.set(o.leaf ? age * o.w : 0, o.leaf ? age * o.w * .7 : 0, 0); M4.compose(P.set(o.x, o.y, o.z), Q.setFromEuler(E), S.set(s, o.leaf ? .02 : s, o.leaf ? s * .6 : s)); this.m.setMatrixAt(n, M4); this.c.set(o.col); if (o.lit) { const l = U.uLight.value; this.c.setRGB(this.c.r * 1.5 / Math.max(.12, l.x ?? l.r), this.c.g * 1.5 / Math.max(.12, l.y ?? l.g), this.c.b * 1.5 / Math.max(.12, l.z ?? l.b)); } this.m.setColorAt(n++, this.c);
    }
    this.m.count = n; this.m.instanceMatrix.needsUpdate = true; this.m.instanceColor.needsUpdate = true;
  }
}
