import { useEffect, useRef } from "react";
import * as THREE from "three";
import { gsap } from "gsap";

/**
 * Hero 3D "nova": a noise-displaced, fresnel-glowing core with wireframe shell,
 * two tilted orbit rings and a few orbiting satellites. Reacts to the pointer.
 */
const noise = /* glsl */ `
  vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
  vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
  vec4 permute(vec4 x){return mod289(((x*34.0)+1.0)*x);}
  vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
  float snoise(vec3 v){
    const vec2 C=vec2(1.0/6.0,1.0/3.0);
    const vec4 D=vec4(0.0,0.5,1.0,2.0);
    vec3 i=floor(v+dot(v,C.yyy));
    vec3 x0=v-i+dot(i,C.xxx);
    vec3 g=step(x0.yzx,x0.xyz);
    vec3 l=1.0-g;
    vec3 i1=min(g.xyz,l.zxy);
    vec3 i2=max(g.xyz,l.zxy);
    vec3 x1=x0-i1+C.xxx;
    vec3 x2=x0-i2+C.yyy;
    vec3 x3=x0-D.yyy;
    i=mod289(i);
    vec4 p=permute(permute(permute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
    float n_=0.142857142857;
    vec3 ns=n_*D.wyz-D.xzx;
    vec4 j=p-49.0*floor(p*ns.z*ns.z);
    vec4 x_=floor(j*ns.z);
    vec4 y_=floor(j-7.0*x_);
    vec4 x=x_*ns.x+ns.yyyy;
    vec4 y=y_*ns.x+ns.yyyy;
    vec4 h=1.0-abs(x)-abs(y);
    vec4 b0=vec4(x.xy,y.xy);
    vec4 b1=vec4(x.zw,y.zw);
    vec4 s0=floor(b0)*2.0+1.0;
    vec4 s1=floor(b1)*2.0+1.0;
    vec4 sh=-step(h,vec4(0.0));
    vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;
    vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
    vec3 p0=vec3(a0.xy,h.x);
    vec3 p1=vec3(a0.zw,h.y);
    vec3 p2=vec3(a1.xy,h.z);
    vec3 p3=vec3(a1.zw,h.w);
    vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
    p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;
    vec4 m=max(0.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0);
    m=m*m;
    return 42.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
  }
`;

const coreVertex = /* glsl */ `
  ${noise}
  uniform float uTime;
  uniform float uPulse;
  varying vec3 vNormal;
  varying vec3 vView;
  varying float vDisp;
  void main() {
    float n = snoise(normal * 1.6 + vec3(uTime * 0.25));
    float disp = n * (0.28 + uPulse * 0.18);
    vec3 p = position + normal * disp;
    vDisp = disp;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vView = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }
`;

const coreFragment = /* glsl */ `
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform vec3 uColorC;
  varying vec3 vNormal;
  varying vec3 vView;
  varying float vDisp;
  void main() {
    float fres = pow(1.0 - max(dot(normalize(vNormal), normalize(vView)), 0.0), 2.4);
    vec3 base = mix(uColorA, uColorB, smoothstep(-0.3, 0.3, vDisp));
    vec3 col = mix(base, uColorC, fres);
    col += fres * 0.55;
    gl_FragColor = vec4(col, 0.92);
  }
`;

export default function HeroScene() {
  const mountRef = useRef(null);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return undefined;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    } catch {
      return undefined;
    }
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(pixelRatio);
    renderer.setClearColor(0x000000, 0);
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
    camera.position.set(0, 0, 7.5);

    const group = new THREE.Group();
    scene.add(group);

    // Core
    const coreGeo = new THREE.IcosahedronGeometry(1.5, 48);
    const coreMat = new THREE.ShaderMaterial({
      vertexShader: coreVertex,
      fragmentShader: coreFragment,
      transparent: true,
      uniforms: {
        uTime: { value: 0 },
        uPulse: { value: 0 },
        uColorA: { value: new THREE.Color("#4f46e5") },
        uColorB: { value: new THREE.Color("#a855f7") },
        uColorC: { value: new THREE.Color("#22d3ee") },
      },
    });
    const core = new THREE.Mesh(coreGeo, coreMat);
    group.add(core);

    // Wire shell
    const shellGeo = new THREE.IcosahedronGeometry(2.05, 2);
    const shellMat = new THREE.MeshBasicMaterial({ color: 0x67e8f9, wireframe: true, transparent: true, opacity: 0.18 });
    const shell = new THREE.Mesh(shellGeo, shellMat);
    group.add(shell);

    // Rings
    const ringMat = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity });
    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(2.75, 0.012, 8, 220), ringMat(0x22d3ee, 0.75));
    ring1.rotation.x = Math.PI / 2.4;
    ring1.rotation.y = 0.3;
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(3.25, 0.01, 8, 240), ringMat(0xc084fc, 0.55));
    ring2.rotation.x = Math.PI / 1.9;
    ring2.rotation.y = -0.5;
    group.add(ring1, ring2);

    // Satellites
    const satGeo = new THREE.SphereGeometry(0.09, 16, 16);
    const satellites = [];
    [
      { ring: ring1, color: 0x22d3ee, speed: 0.55, offset: 0 },
      { ring: ring1, color: 0xffffff, speed: 0.55, offset: Math.PI },
      { ring: ring2, color: 0xf472b6, speed: -0.38, offset: 1.2 },
      { ring: ring2, color: 0xa5b4fc, speed: -0.38, offset: 4.2 },
    ].forEach((s) => {
      const m = new THREE.Mesh(satGeo, new THREE.MeshBasicMaterial({ color: s.color }));
      group.add(m);
      satellites.push({ ...s, mesh: m, radius: s.ring === ring1 ? 2.75 : 3.25 });
    });

    // Dust halo
    const dustCount = 420;
    const dustPos = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      const r = 3.4 + Math.random() * 2.6;
      const a = Math.random() * Math.PI * 2;
      const h = (Math.random() - 0.5) * 2.2;
      dustPos.set([Math.cos(a) * r, h, Math.sin(a) * r], i * 3);
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
    const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: 0xc7d2fe, size: 0.028, transparent: true, opacity: 0.75, depthWrite: false }));
    dust.rotation.x = 0.35;
    scene.add(dust);

    // Sizing
    const resize = () => {
      const { clientWidth: w, clientHeight: h } = mount;
      if (!w || !h) return;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.position.z = w < 520 ? 9.4 : 7.5;
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(mount);

    // Pointer interaction
    const rot = { x: 0, y: 0 };
    const rotX = gsap.quickTo(rot, "x", { duration: 1.1, ease: "power3.out" });
    const rotY = gsap.quickTo(rot, "y", { duration: 1.1, ease: "power3.out" });
    const onPointer = (e) => {
      const rect = mount.getBoundingClientRect();
      rotY(((e.clientX - rect.left) / rect.width - 0.5) * 1.1);
      rotX(((e.clientY - rect.top) / rect.height - 0.5) * 0.8);
    };
    window.addEventListener("pointermove", onPointer, { passive: true });
    const onClick = () => {
      gsap.fromTo(coreMat.uniforms.uPulse, { value: 1.4 }, { value: 0, duration: 1.4, ease: "elastic.out(1, 0.45)" });
    };
    mount.addEventListener("click", onClick);

    // Intro
    group.scale.setScalar(0.001);
    gsap.to(group.scale, { x: 1, y: 1, z: 1, duration: 1.6, ease: "elastic.out(1, 0.6)", delay: 0.15 });

    const t0 = performance.now();
    const elapsed = () => (performance.now() - t0) / 1000;
    let raf = 0;
    let running = true;
    const render = () => {
      const t = elapsed();
      coreMat.uniforms.uTime.value = t;
      core.rotation.y = t * 0.18;
      shell.rotation.y = -t * 0.08;
      shell.rotation.x = t * 0.05;
      group.rotation.y = rot.y + Math.sin(t * 0.2) * 0.15;
      group.rotation.x = rot.x * 0.8;
      satellites.forEach((s) => {
        const a = t * s.speed + s.offset;
        const v = new THREE.Vector3(Math.cos(a) * s.radius, Math.sin(a) * s.radius, 0).applyEuler(s.ring.rotation);
        s.mesh.position.copy(v);
      });
      dust.rotation.y = t * 0.03;
      renderer.render(scene, camera);
    };
    const loop = () => {
      if (!running) return;
      render();
      raf = requestAnimationFrame(loop);
    };

    // Only animate while on screen
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !reduceMotion) {
        if (!running) {
          running = true;
          loop();
        }
      } else {
        running = false;
        cancelAnimationFrame(raf);
      }
    });
    io.observe(mount);
    if (reduceMotion) render();
    else loop();

    return () => {
      running = false;
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      window.removeEventListener("pointermove", onPointer);
      mount.removeEventListener("click", onClick);
      gsap.killTweensOf([group.scale, coreMat.uniforms.uPulse, rot]);
      [coreGeo, shellGeo, ring1.geometry, ring2.geometry, satGeo, dustGeo].forEach((g) => g.dispose());
      [coreMat, shellMat, ring1.material, ring2.material, dust.material, ...satellites.map((s) => s.mesh.material)].forEach((m) => m.dispose());
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return <div className="hero-scene" ref={mountRef} aria-hidden="true" />;
}
