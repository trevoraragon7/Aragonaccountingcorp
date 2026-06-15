import React, { useState, useEffect, useRef } from "react";

const fmt = (n) => n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const ease = (x) => 1 - Math.pow(1 - x, 3);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const r100 = (n) => Math.round(n / 100) * 100;
const r500 = (n) => Math.round(n / 500) * 500;

const ink = "#0C0D10", cream = "#EFE9DC", brass = "#CBA86A";
const reduce = typeof window !== "undefined" && window.matchMedia &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// ── Real self-employment / payroll tax (2025) ────────────────────────
const SS_BASE = 176100, SS_R = 0.124, MED_R = 0.029, SE_F = 0.9235;
const seTax = (ni) => { const b = ni * SE_F; return Math.min(b, SS_BASE) * SS_R + b * MED_R + Math.max(0, b - 200000) * 0.009; };
const payroll = (c) => Math.min(c, SS_BASE) * SS_R + c * MED_R + Math.max(0, c - 200000) * 0.009;

// Tunables ----------------------------------------------------------------
const COMP_RATIO = 0.30;        // assumed reasonable W-2 comp as a share of net income
const COMP_FLOOR = 60000, COMP_CAP = 200000;
const GLOBAL_CAP = 0.55;        // full stack can move at most this share of the total tax bill

// Illustrative blended TOTAL effective tax (federal income + SE + state).
const estTax = (ni) => ni * (0.24 + 0.21 * (1 - Math.exp(-ni / 1000000)));

function buildLayers(ni) {
  // Core strategies — real, modest, not income-scaled to the moon.
  const comp = clamp(ni * COMP_RATIO, COMP_FLOOR, COMP_CAP);
  const sCorp = Math.max(0, seTax(ni) - payroll(comp));   // real SE-tax calc
  const sec199 = clamp(ni * 0.013, 5000, 10000);          // net of added payroll tax — a $5–10k swing
  const augusta = clamp(ni * 0.006, 1500, 4000);
  const fmc = clamp(ni * 0.012, 3000, 9000);
  const core = sCorp + sec199 + augusta + fmc;

  // Heavy timing strategies — scale with income (proxy for assets) for larger-client impact.
  const fiscalRaw = clamp(ni * 0.025, 0, 60000);
  const costRaw = clamp(ni * 0.05, 0, 250000);
  const dbRaw = clamp(ni * 0.08, 0, 110000);
  const lapRaw = clamp(ni * 0.07, 0, 350000);
  const heavyRaw = fiscalRaw + costRaw + dbRaw + lapRaw;

  // Fit the heavies into the room left under the global cap (keeps the total below the bill).
  const room = Math.max(0, GLOBAL_CAP * estTax(ni) - core);
  const scale = heavyRaw > 0 ? Math.min(1, room / heavyRaw) : 0;

  return [
    { title: "The S-corp election", mech: "Real self-employment-tax savings \u2014 the FICA you stop paying on every distribution dollar above a reasonable salary. The Social Security portion caps out, but the 2.9% + 0.9% Medicare keeps scaling with the business, so it grows for larger owners.", inc: r100(sCorp) },
    { title: "Augusta rule \u2014 \u00A7280A(g)", mech: "Rent your home to the business up to 14 days a year for board meetings and planning retreats. The entity deducts it; you receive it income-tax-free. Fair-market rent and documentation are the whole game.", note: "14 days \u00B7 fair rent + minutes", inc: r100(augusta) },
    { title: "Family management company", mech: "Pay your children reasonable wages for real work through a family management company \u2014 shifting income into their 0\u201310% brackets and funding Roth IRAs. Substance and defensible comp are required.", note: "real work \u00B7 reasonable wages", inc: r100(fmc) },
    { title: "Reasonable comp as a \u00A7199A optimization", mech: "Tune W-2 comp to satisfy the QBI wage limit and preserve the 20% federal deduction \u2014 netted against the extra payroll tax a higher salary costs. Typically a $5\u201310k swing, and federal only (California doesn\u2019t conform).", inc: r100(sec199) },
    { title: "Fiscal-year C-corporation", mech: "A C-corp with a non-calendar fiscal year-end banks earnings at 21% and shifts income across year-ends \u2014 deferring tax and smoothing brackets between the corporation and you. The recognizable version of \u201Crate and timing.\u201D", note: "rate arbitrage + deferral", inc: r100(fiscalRaw * scale) },
    { title: "Cost segregation", mech: "An engineering study reclassifies building components into 5-, 7-, and 15-year lives \u2014 routinely $50k\u2013$500k+ of accelerated and bonus depreciation pulled into year one. Requires owned real property; it\u2019s timing, but the front-loaded deduction is large.", note: "owned real property \u00B7 timing", inc: r100(costRaw * scale) },
    { title: "Defined-benefit / cash-balance overlay", mech: "For an established owner, a DB or cash-balance plan shelters six figures a year. Current-year tax deferred \u2014 not permanent \u2014 but the bracket and time-value arbitrage dwarf everything at the floor.", note: "deferral, not permanent", inc: r100(dbRaw * scale) },
    { title: "Leveraged asset purchase", mech: "Finance a qualifying depreciable asset \u2014 aircraft, software, heavy equipment, solar \u2014 so bonus and accelerated depreciation, often six or seven figures, land now while the cash spreads over years. A large deduction today on leveraged dollars; qualifying business use and substantiation are non-negotiable.", note: "qualifying business use", inc: r100(lapRaw * scale) },
  ];
}

const FRAG = `precision mediump float;
uniform float u_time; uniform vec2 u_res; uniform vec2 u_mouse;
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float noise(vec2 p){ vec2 i=floor(p),f=fract(p);
  float a=hash(i),b=hash(i+vec2(1.,0.)),c=hash(i+vec2(0.,1.)),d=hash(i+vec2(1.,1.));
  vec2 u=f*f*(3.-2.*f); return mix(mix(a,b,u.x),mix(c,d,u.x),u.y); }
float fbm(vec2 p){ float v=0.,a=.5; for(int i=0;i<4;i++){ v+=a*noise(p); p*=2.02; a*=.5; } return v; }
void main(){
  vec2 uv=gl_FragCoord.xy/u_res.xy;
  vec2 p=(gl_FragCoord.xy-.5*u_res.xy)/u_res.y;
  float t=u_time*.035;
  vec2 q=vec2(fbm(p*1.4+t), fbm(p*1.4-t+5.2));
  vec2 r=vec2(fbm(p*1.4+q*1.7+vec2(1.7,9.2)+t*.5), fbm(p*1.4+q*1.7+vec2(8.3,2.8)-t*.5));
  float f=fbm(p*1.4+r*2.1); f=smoothstep(0.,1.,f);
  vec3 inkc=vec3(.043,.047,.060); vec3 br=vec3(.796,.659,.416);
  vec3 col=mix(inkc, br, pow(f,2.3)*.6);
  float d=length(p-u_mouse*.4); col+=br*.10*exp(-d*2.6);
  col+=br*.05*smoothstep(1.,0.,uv.y);
  col*=mix(.55,1.0, smoothstep(1.25,.2,length(uv-.5)));
  col+=(hash(gl_FragCoord.xy+u_time)-.5)*.022;
  gl_FragColor=vec4(col,1.);
}`;

export default function StackStrategies() {
  const [phase, setPhase] = useState("loading");
  const [ni, setNi] = useState(750000);
  const [active, setActive] = useState(0);

  const scRef = useRef(null), glRef = useRef(null), barRef = useRef(null);
  const numRef = useRef(null), tiltRef = useRef(null), cueRef = useRef(null);
  const stackRef = useRef(null), dispRef = useRef(0), lastIdx = useRef(-1);
  const pointer = useRef({ tx: 0, ty: 0, x: 0, y: 0 });

  const layers = buildLayers(ni);
  const layersRef = useRef(layers); layersRef.current = layers;
  const total = layers.reduce((s, l) => s + l.inc, 0);
  const est = Math.round(estTax(ni));

  useEffect(() => { const t = setTimeout(() => setPhase("ready"), reduce ? 150 : 1500); return () => clearTimeout(t); }, []);

  useEffect(() => {
    const sc = scRef.current, cv = glRef.current; if (!sc || !cv) return;
    const gl = cv.getContext("webgl") || cv.getContext("experimental-webgl");
    let raf, uT, uR, uM, t0 = performance.now();
    if (gl) {
      const vs = "attribute vec2 p; void main(){ gl_Position=vec4(p,0.,1.); }";
      const mk = (ty, src) => { const s = gl.createShader(ty); gl.shaderSource(s, src); gl.compileShader(s); return s; };
      const prog = gl.createProgram();
      gl.attachShader(prog, mk(gl.VERTEX_SHADER, vs)); gl.attachShader(prog, mk(gl.FRAGMENT_SHADER, FRAG));
      gl.linkProgram(prog); gl.useProgram(prog);
      const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(prog, "p"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      uT = gl.getUniformLocation(prog, "u_time"); uR = gl.getUniformLocation(prog, "u_res"); uM = gl.getUniformLocation(prog, "u_mouse");
    }
    const resize = () => { const s = 0.65; cv.width = Math.floor(window.innerWidth * s); cv.height = Math.floor(window.innerHeight * s); if (gl) gl.viewport(0, 0, cv.width, cv.height); };
    resize();
    const loop = () => {
      const p = pointer.current; p.x += (p.tx - p.x) * 0.05; p.y += (p.ty - p.y) * 0.05;
      if (gl) { const t = reduce ? 3.0 : (performance.now() - t0) / 1000; gl.uniform1f(uT, t); gl.uniform2f(uR, cv.width, cv.height); gl.uniform2f(uM, p.x * 0.5, -p.y * 0.5); gl.drawArrays(gl.TRIANGLES, 0, 3); }
      if (tiltRef.current && !reduce) tiltRef.current.style.transform = `rotateY(${p.x * 7}deg) rotateX(${-p.y * 7}deg)`;
      const Ls = layersRef.current, n = Ls.length, st = stackRef.current, top = sc.scrollTop;
      if (st) {
        const prog = clamp((top - st.offsetTop) / (st.offsetHeight - sc.clientHeight), 0, 1);
        const f = prog * n, idx = Math.min(Math.floor(f), n - 1), sub = clamp(f - idx, 0, 1);
        let tot = 0; for (let i = 0; i < idx; i++) tot += Ls[i].inc; tot += Ls[idx].inc * ease(sub);
        dispRef.current += (tot - dispRef.current) * 0.12;
        if (numRef.current) numRef.current.textContent = fmt(Math.round(dispRef.current));
        if (idx !== lastIdx.current) { lastIdx.current = idx; setActive(idx); }
      }
      if (barRef.current) { const tt = sc.scrollHeight - sc.clientHeight; barRef.current.style.width = (tt > 0 ? (top / tt) * 100 : 0) + "%"; }
      if (cueRef.current) cueRef.current.style.opacity = String(clamp(1 - top / 260, 0, 1));
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    const onMove = (e) => { pointer.current.tx = (e.clientX / window.innerWidth - 0.5) * 2; pointer.current.ty = (e.clientY / window.innerHeight - 0.5) * 2; };
    window.addEventListener("resize", resize);
    if (!reduce) window.addEventListener("pointermove", onMove);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", resize); window.removeEventListener("pointermove", onMove); };
  }, []);

  const pct = (v, mn, mx) => ((v - mn) / (mx - mn)) * 100;

  return (
    <div style={St.root}>
      <style>{CSS}</style>
      <canvas ref={glRef} style={St.gl} />
      <div style={St.grain} />
      <div style={St.progress}><span ref={barRef} style={St.progressFill} /></div>

      <div style={{ ...St.loader, opacity: phase === "loading" ? 1 : 0, pointerEvents: phase === "loading" ? "auto" : "none" }}>
        <div style={St.loadEyebrow}>ARAGON</div>
        <div style={St.loadText}>Building the stack</div>
        <div style={St.loadBar}><span style={St.loadFill} /></div>
      </div>

      <div ref={scRef} style={{ ...St.scroller, opacity: phase === "ready" ? 1 : 0 }}>
        <section style={St.screen}>
          <div style={St.center}>
            <div style={St.eyebrow}>ARAGON · WHAT PLANNING ACTUALLY MOVES</div>
            <h1 style={St.hero}>A calculator can show you<br />the floor. Not the ceiling.</h1>
            <p style={St.sub}>Set your numbers. Then scroll \u2014 and watch the plan build, one strategy at a time.</p>
            <div style={St.controls}>
              <div style={St.ctrlRow}><span style={St.label}>Net business income</span><span style={St.value}>{fmt(ni)}</span></div>
              <input type="range" min={150000} max={3000000} step={25000} value={ni} onChange={(e) => setNi(+e.target.value)} style={{ ...St.range, "--pct": `${pct(ni, 150000, 3000000)}%` }} />
            </div>
          </div>
          <div ref={cueRef} style={St.cue}><span style={St.cueText}>SCROLL TO BUILD</span><span style={St.cueLine} /></div>
        </section>

        <section ref={stackRef} style={{ height: `${layers.length * 84}vh`, position: "relative" }}>
          <div style={St.sticky}>
            <div style={St.numBlock}>
              <div style={St.preNum}>Of an estimated {fmt(est)} tax bill, planning could move</div>
              <div style={St.persp}><div ref={tiltRef} style={St.tilt}><span ref={numRef} className="brassnum" style={St.bigNum}>$0</span></div></div>
              <div style={St.perYr}>per year · illustrative</div>
            </div>
            <div style={St.rail}>
              {layers.map((l, i) => {
                const state = i < active ? "done" : i === active ? "on" : "future";
                return (
                  <div key={i} style={{ ...St.item, ...(state === "future" ? St.itemFuture : {}), ...(state === "on" ? St.itemOn : {}) }}>
                    <div style={St.itemHead}>
                      <span style={{ ...St.dot, ...(state !== "future" ? St.dotOn : {}) }}>{i < active ? "\u2713" : i + 1}</span>
                      <span className="railtitle" style={{ ...St.itemTitle, fontVariationSettings: state === "on" ? "'opsz' 40, 'wght' 560" : "'opsz' 9, 'wght' 430" }}>{l.title}</span>
                      <span style={St.itemVal}>{`+${fmt(l.inc)}`}</span>
                    </div>
                    {state === "on" && <div style={St.itemMech}>{l.mech}{l.note && <span style={St.tag}> · {l.note}</span>}</div>}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <section style={St.screen}>
          <div style={St.center}>
            <h2 style={St.closeH}>Estimated tax: {fmt(est)}.<br />The stack moved ~{fmt(total)}.</h2>
            <p style={St.sub}>No single move is the answer \u2014 the stack is. Much of it is timing and deferral; the real value is the bracket, rate, and time-value arbitrage across all of it. Your actual return, structure, age, and assets set the number.</p>
            <button className="cta" style={St.cta}>Map my real number →</button>
            <p style={St.disc}>Tax estimate is an illustrative blended effective rate (federal income, self-employment, and state) and the stack is capped well below your total bill. Engagement-specific \u2014 not advice. Your return replaces all of it.</p>
          </div>
        </section>
      </div>
    </div>
  );
}

const St = {
  root: { position: "relative", height: "100vh", width: "100%", overflow: "hidden", background: ink, color: cream, fontFamily: "'DM Sans','Helvetica Neue',sans-serif" },
  gl: { position: "absolute", inset: 0, width: "100%", height: "100%", zIndex: 1, display: "block" },
  grain: { position: "absolute", inset: 0, pointerEvents: "none", opacity: 0.045, mixBlendMode: "overlay", zIndex: 2, backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")" },
  progress: { position: "absolute", top: 0, left: 0, right: 0, height: 2, background: "rgba(239,233,220,.07)", zIndex: 6 },
  progressFill: { display: "block", height: "100%", width: "0%", background: brass },
  loader: { position: "absolute", inset: 0, zIndex: 7, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", transition: "opacity .8s ease", gap: 18 },
  loadEyebrow: { fontSize: 12, letterSpacing: "0.4em", color: brass },
  loadText: { fontFamily: "'Fraunces','Georgia',serif", fontStyle: "italic", fontSize: 22, color: "rgba(239,233,220,.85)" },
  loadBar: { width: 180, height: 2, background: "rgba(239,233,220,.12)", borderRadius: 2, overflow: "hidden" },
  loadFill: { display: "block", height: "100%", width: "40%", background: brass, animation: "sweep 1.4s ease-in-out infinite" },
  scroller: { position: "absolute", inset: 0, zIndex: 3, overflowY: "auto", transition: "opacity 1s ease" },
  screen: { minHeight: "100vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "60px 22px", position: "relative", boxSizing: "border-box" },
  center: { textAlign: "center", maxWidth: 600, width: "100%" },
  eyebrow: { fontSize: 11, letterSpacing: "0.3em", color: brass, fontWeight: 500, marginBottom: 24 },
  hero: { fontFamily: "'Fraunces','Georgia',serif", fontWeight: 500, fontSize: "clamp(30px,6.5vw,52px)", lineHeight: 1.08, letterSpacing: "-0.015em", margin: "0 0 18px", color: cream },
  sub: { fontSize: "clamp(15px,3.3vw,18px)", lineHeight: 1.55, color: "rgba(239,233,220,.62)", margin: "0 auto", maxWidth: 460 },
  controls: { marginTop: 40, textAlign: "left" },
  ctrlRow: { display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 12 },
  label: { fontSize: 13, letterSpacing: "0.04em", color: "rgba(239,233,220,.62)" },
  value: { fontSize: 17, color: cream, fontVariantNumeric: "tabular-nums" },
  range: { width: "100%" },
  toggleRow: { display: "flex", gap: 8, marginTop: 18 },
  seg: { flex: 1, padding: "11px 8px", fontSize: 12.5, cursor: "pointer", background: "rgba(255,255,255,.04)", color: "rgba(239,233,220,.6)", border: "1px solid rgba(239,233,220,.14)", borderRadius: 10, fontFamily: "inherit", transition: "all .25s", backdropFilter: "blur(4px)" },
  segOn: { background: brass, color: ink, borderColor: brass, fontWeight: 500 },
  cue: { position: "absolute", bottom: 34, display: "flex", flexDirection: "column", alignItems: "center", gap: 10 },
  cueText: { fontSize: 10, letterSpacing: "0.32em", color: "rgba(239,233,220,.5)" },
  cueLine: { width: 1, height: 38, background: "linear-gradient(to bottom, rgba(203,168,106,.8), transparent)", animation: "fall 2s ease-in-out infinite" },
  sticky: { position: "sticky", top: 0, height: "100vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "32px 22px", boxSizing: "border-box", gap: "clamp(16px,3vh,38px)" },
  numBlock: { textAlign: "center" },
  preNum: { fontSize: 12, letterSpacing: "0.08em", color: "rgba(239,233,220,.62)", marginBottom: 10 },
  persp: { perspective: "760px" },
  tilt: { display: "inline-flex", alignItems: "baseline", justifyContent: "center", transformStyle: "preserve-3d", transition: "transform .12s ease-out", willChange: "transform" },
  bigNum: { fontSize: "clamp(50px,12vw,108px)", lineHeight: 1 },
  perYr: { fontSize: 11, letterSpacing: "0.2em", color: "rgba(239,233,220,.48)", marginTop: 12, textTransform: "uppercase" },
  rail: { width: "100%", maxWidth: 548, display: "flex", flexDirection: "column", gap: 3 },
  item: { padding: "9px 14px", borderRadius: 11, border: "1px solid transparent", transition: "all .45s cubic-bezier(.2,.7,.2,1)" },
  itemFuture: { opacity: 0.24 },
  itemOn: { background: "rgba(203,168,106,.07)", border: "1px solid rgba(203,168,106,.24)", backdropFilter: "blur(6px)" },
  itemHead: { display: "flex", alignItems: "center", gap: 11 },
  dot: { width: 21, height: 21, flexShrink: 0, borderRadius: "50%", border: "1px solid rgba(239,233,220,.25)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10.5, color: "rgba(239,233,220,.6)" },
  dotOn: { borderColor: brass, color: brass },
  itemTitle: { flex: 1, fontFamily: "'Fraunces','Georgia',serif", fontSize: "clamp(12.5px,2.4vw,15px)", color: cream, transition: "font-variation-settings .5s ease" },
  itemVal: { fontSize: 13.5, color: brass, fontVariantNumeric: "tabular-nums", fontWeight: 500 },
  itemMech: { marginTop: 8, paddingLeft: 32, fontSize: 12.5, lineHeight: 1.5, color: "rgba(239,233,220,.68)" },
  tag: { color: "rgba(203,168,106,.7)", fontStyle: "italic" },
  closeH: { fontFamily: "'Fraunces','Georgia',serif", fontWeight: 500, fontSize: "clamp(26px,5.5vw,42px)", lineHeight: 1.12, color: cream, margin: "0 0 18px" },
  cta: { marginTop: 28, padding: "16px 34px", fontSize: 15, cursor: "pointer", background: "transparent", color: cream, border: `1px solid ${brass}`, borderRadius: 12, fontFamily: "inherit", transition: "all .3s" },
  disc: { marginTop: 22, fontSize: 11, lineHeight: 1.6, color: "rgba(239,233,220,.34)", maxWidth: 410, margin: "22px auto 0" },
};

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,400;0,9..144,500;0,9..144,600;1,9..144,400&family=DM+Sans:wght@400;500&display=swap');
.brassnum{ font-family:'Fraunces','Georgia',serif; font-weight:600; font-variation-settings:'opsz' 144;
  background:linear-gradient(100deg,#7e6230 0%,#caa765 28%,#f1e0ad 47%,#fffaf0 52%,#f1e0ad 57%,#caa765 72%,#7e6230 100%);
  background-size:240% 100%; -webkit-background-clip:text; background-clip:text; color:transparent; -webkit-text-fill-color:transparent;
  filter:drop-shadow(0 1px 0 rgba(110,84,36,.95)) drop-shadow(0 2px 0 rgba(92,70,30,.85)) drop-shadow(0 3px 0 rgba(74,56,24,.72)) drop-shadow(0 7px 10px rgba(0,0,0,.55)) drop-shadow(0 0 36px rgba(203,168,106,.42));
  animation:sheen 6.5s linear infinite; }
@keyframes sheen{ 0%{background-position:150% 0;} 100%{background-position:-50% 0;} }
@keyframes sweep { 0%{transform:translateX(-120%);} 100%{transform:translateX(370%);} }
@keyframes fall { 0%{transform:translateY(-8px); opacity:.3;} 50%{opacity:1;} 100%{transform:translateY(8px); opacity:.3;} }
.cta:hover{ background:${brass}; color:${ink}; }
input[type=range]{ -webkit-appearance:none; appearance:none; height:3px; border-radius:3px; outline:none; background:linear-gradient(to right, ${brass} 0%, ${brass} var(--pct,50%), rgba(239,233,220,.16) var(--pct,50%), rgba(239,233,220,.16) 100%); }
input[type=range]::-webkit-slider-thumb{ -webkit-appearance:none; appearance:none; width:18px; height:18px; border-radius:50%; background:${cream}; cursor:pointer; box-shadow:0 0 0 5px rgba(203,168,106,.2); transition:box-shadow .2s; }
input[type=range]::-webkit-slider-thumb:hover{ box-shadow:0 0 0 8px rgba(203,168,106,.3); }
input[type=range]::-moz-range-thumb{ width:18px; height:18px; border:none; border-radius:50%; background:${cream}; cursor:pointer; box-shadow:0 0 0 5px rgba(203,168,106,.2); }
::-webkit-scrollbar{ width:7px; } ::-webkit-scrollbar-thumb{ background:rgba(203,168,106,.3); border-radius:4px; }
@media (prefers-reduced-motion: reduce){ .brassnum{ animation:none; } }
`;
