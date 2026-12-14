import { useEffect, useRef } from "react";
import * as THREE from "three";
import { gsap } from "gsap";
import "./SpaceBackground.css";

/**
 * Fixed full-screen Three.js star-field that sits behind the whole app.
 * - twinkling, colour-tinted stars (custom shader)
 * - slow drift + pointer parallax + scroll parallax
 * - pauses when the tab is hidden, renders a static frame for prefers-reduced-motion
 */
const vertexShader = /* glsl */ `
  attribute float aSize;
  attribute float aPhase;
  attribute vec3 aColor;
  uniform float uTime;
  uniform float uPixelRatio;
  varying vec3 vColor;
  varying float vTwinkle;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    float tw = 0.65 + 0.35 * sin(uTime * 1.4 + aPhase * 6.2831);
    vTwinkle = tw;
    vColor = aColor;
    gl_PointSize = aSize * tw * uPixelRatio * (260.0 / -mv.z);
  }
`;

const fragmentShader = /* glsl */ `
  varying vec3 vColor;
  varying float vTwinkle;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;
    float glow = smoothstep(0.5, 0.0, d);
    gl_FragColor = vec4(vColor, glow * glow * vTwinkle);
  }
`;

export default function SpaceBackground() {
  const mountRef = useRef(null);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return undefined;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isMobile = window.innerWidth < 768;
    const COUNT = isMobile ? 900 : 2600;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true, powerPreference: "low-power" });
    } catch {
      return undefined; // WebGL unavailable – CSS gradient fallback stays visible
    }
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.75);
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setClearColor(0x000000, 0);
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 400);
    camera.position.z = 60;

    const positions = new Float32Array(COUNT * 3);
    const colors = new Float32Array(COUNT * 3);
    const sizes = new Float32Array(COUNT);
    const phases = new Float32Array(COUNT);
    const palette = [new THREE.Color("#ffffff"), new THREE.Color("#a5f3fc"), new THREE.Color("#c4b5fd"), new THREE.Color("#f9a8d4")];
    for (let i = 0; i < COUNT; i++) {
      const r = 30 + Math.random() * 150;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta) * 0.7;
      positions[i * 3 + 2] = r * Math.cos(phi) - 40;
      const c = palette[Math.floor(Math.random() * palette.length)];
      colors.set([c.r, c.g, c.b], i * 3);
      sizes[i] = 0.5 + Math.random() * 1.8;
      phases[i] = Math.random();
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute("aColor", new THREE.BufferAttribute(colors, 3));
    geometry.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
    geometry.setAttribute("aPhase", new THREE.BufferAttribute(phases, 1));

    const material = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uPixelRatio: { value: pixelRatio } },
    });
    const stars = new THREE.Points(geometry, material);
    scene.add(stars);

    // Pointer / scroll parallax (smoothed with gsap.quickTo)
    const target = { x: 0, y: 0, scroll: 0 };
    const state = { x: 0, y: 0, scroll: 0 };
    const setX = gsap.quickTo(state, "x", { duration: 1.6, ease: "power3.out" });
    const setY = gsap.quickTo(state, "y", { duration: 1.6, ease: "power3.out" });
    const setScroll = gsap.quickTo(state, "scroll", { duration: 1.2, ease: "power3.out" });

    const onPointer = (e) => {
      target.x = (e.clientX / window.innerWidth - 0.5) * 2;
      target.y = (e.clientY / window.innerHeight - 0.5) * 2;
      setX(target.x);
      setY(target.y);
    };
    const onScroll = () => setScroll(window.scrollY);
    const onResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener("pointermove", onPointer, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);

    const t0 = performance.now();
    const elapsed = () => (performance.now() - t0) / 1000;
    let raf = 0;
    let running = true;
    const render = () => {
      const t = elapsed();
      material.uniforms.uTime.value = t;
      stars.rotation.y = t * 0.012 + state.x * 0.08;
      stars.rotation.x = state.y * 0.05 + state.scroll * 0.00018;
      camera.position.y = -state.scroll * 0.004;
      renderer.render(scene, camera);
    };
    const loop = () => {
      if (!running) return;
      render();
      raf = requestAnimationFrame(loop);
    };
    if (reduceMotion) render();
    else loop();

    const onVisibility = () => {
      if (reduceMotion) return;
      if (document.hidden) {
        running = false;
        cancelAnimationFrame(raf);
      } else if (!running) {
        running = true;
        loop();
      }
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      running = false;
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", onVisibility);
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return <div className="space-bg" ref={mountRef} aria-hidden="true" />;
}
