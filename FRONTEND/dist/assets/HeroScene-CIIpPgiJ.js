import{j as $}from"./index-hnbTjsTh.js";import{b as q}from"./react-C0bv1eI8.js";import{W as J,S as K,P as Q,G as U,I as L,b as Z,C,M as u,d as M,T as N,e as ee,B as oe,a as te,c as re,f as ne,V as ae}from"./three-C69QL6Fq.js";import{g as d}from"./gsap-oOvrYYTv.js";const se=`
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
`,ie=`
  ${se}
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
`,ce=`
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
`;function de(){const P=q.useRef(null);return q.useEffect(()=>{const r=P.current;if(!r)return;const b=window.matchMedia("(prefers-reduced-motion: reduce)").matches;let n;try{n=new J({antialias:!0,alpha:!0,powerPreference:"high-performance"})}catch{return}const W=Math.min(window.devicePixelRatio||1,2);n.setPixelRatio(W),n.setClearColor(0,0),r.appendChild(n.domElement);const x=new K,i=new Q(45,1,.1,100);i.position.set(0,0,7.5);const t=new U;x.add(t);const E=new L(1.5,48),c=new Z({vertexShader:ie,fragmentShader:ce,transparent:!0,uniforms:{uTime:{value:0},uPulse:{value:0},uColorA:{value:new C("#4f46e5")},uColorB:{value:new C("#a855f7")},uColorC:{value:new C("#22d3ee")}}}),S=new u(E,c);t.add(S);const G=new L(2.05,2),I=new M({color:6809849,wireframe:!0,transparent:!0,opacity:.18}),f=new u(G,I);t.add(f);const T=(e,o)=>new M({color:e,transparent:!0,opacity:o}),a=new u(new N(2.75,.012,8,220),T(2282478,.75));a.rotation.x=Math.PI/2.4,a.rotation.y=.3;const s=new u(new N(3.25,.01,8,240),T(12616956,.55));s.rotation.x=Math.PI/1.9,s.rotation.y=-.5,t.add(a,s);const A=new ee(.09,16,16),y=[];[{ring:a,color:2282478,speed:.55,offset:0},{ring:a,color:16777215,speed:.55,offset:Math.PI},{ring:s,color:16020150,speed:-.38,offset:1.2},{ring:s,color:10859772,speed:-.38,offset:4.2}].forEach(e=>{const o=new u(A,new M({color:e.color}));t.add(o),y.push({...e,mesh:o,radius:e.ring===a?2.75:3.25})});const R=420,_=new Float32Array(R*3);for(let e=0;e<R;e++){const o=3.4+Math.random()*2.6,m=Math.random()*Math.PI*2,g=(Math.random()-.5)*2.2;_.set([Math.cos(m)*o,g,Math.sin(m)*o],e*3)}const w=new oe;w.setAttribute("position",new te(_,3));const p=new re(w,new ne({color:13095678,size:.028,transparent:!0,opacity:.75,depthWrite:!1}));p.rotation.x=.35,x.add(p);const j=()=>{const{clientWidth:e,clientHeight:o}=r;!e||!o||(n.setSize(e,o),i.aspect=e/o,i.position.z=e<520?9.4:7.5,i.updateProjectionMatrix())};j();const B=new ResizeObserver(j);B.observe(r);const l={x:0,y:0},O=d.quickTo(l,"x",{duration:1.1,ease:"power3.out"}),H=d.quickTo(l,"y",{duration:1.1,ease:"power3.out"}),D=e=>{const o=r.getBoundingClientRect();H(((e.clientX-o.left)/o.width-.5)*1.1),O(((e.clientY-o.top)/o.height-.5)*.8)};window.addEventListener("pointermove",D,{passive:!0});const V=()=>{d.fromTo(c.uniforms.uPulse,{value:1.4},{value:0,duration:1.4,ease:"elastic.out(1, 0.45)"})};r.addEventListener("click",V),t.scale.setScalar(.001),d.to(t.scale,{x:1,y:1,z:1,duration:1.6,ease:"elastic.out(1, 0.6)",delay:.15});const X=performance.now(),Y=()=>(performance.now()-X)/1e3;let h=0,v=!0;const k=()=>{const e=Y();c.uniforms.uTime.value=e,S.rotation.y=e*.18,f.rotation.y=-e*.08,f.rotation.x=e*.05,t.rotation.y=l.y+Math.sin(e*.2)*.15,t.rotation.x=l.x*.8,y.forEach(o=>{const m=e*o.speed+o.offset,g=new ae(Math.cos(m)*o.radius,Math.sin(m)*o.radius,0).applyEuler(o.ring.rotation);o.mesh.position.copy(g)}),p.rotation.y=e*.03,n.render(x,i)},z=()=>{v&&(k(),h=requestAnimationFrame(z))},F=new IntersectionObserver(([e])=>{e.isIntersecting&&!b?v||(v=!0,z()):(v=!1,cancelAnimationFrame(h))});return F.observe(r),b?k():z(),()=>{v=!1,cancelAnimationFrame(h),F.disconnect(),B.disconnect(),window.removeEventListener("pointermove",D),r.removeEventListener("click",V),d.killTweensOf([t.scale,c.uniforms.uPulse,l]),[E,G,a.geometry,s.geometry,A,w].forEach(e=>e.dispose()),[c,I,a.material,s.material,p.material,...y.map(e=>e.mesh.material)].forEach(e=>e.dispose()),n.dispose(),n.domElement.remove()}},[]),$.jsx("div",{className:"hero-scene",ref:P,"aria-hidden":"true"})}export{de as default};
