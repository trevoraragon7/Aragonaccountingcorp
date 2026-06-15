import React, { useState, useEffect, useRef } from "react";

const ease = (x) => 1 - Math.pow(1 - x, 3);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const initials = (name) =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();

const ink = "#0C0D10", cream = "#EFE9DC", brass = "#CBA86A";
const reduce = typeof window !== "undefined" && window.matchMedia &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ════════════════════════════════════════════════════════════════════
   ARAGON — TEAM
   • lead:true  → appears in the cascade leadership reveal (and NOT in the grid)
   • lead:false → appears in the departmental grid below
   To add a photo, set img:"/path.jpg" (any aspect, cropped to a card).
   `short` = the role label shown on the cascade card; `line` = its descriptor.
   ════════════════════════════════════════════════════════════════════ */
const TEAM = [
  // ── Leadership (cascade order = arrival order) ─────────────────────
  {
    name: "Eric Aragon, CPA", role: "President", short: "President", dept: "Administration", lead: true, img: null,
    line: "Sets the firm's direction and leads its most complex engagements.",
  },
  {
    name: "See Vang", role: "Vice President of Tax & Accounting", short: "VP, Tax & Accounting", dept: "Tax", lead: true, img: null,
    line: "Owns the technical standard across every return the firm touches.",
  },
  {
    name: "Shonna Levin", role: "Vice President of Operations", short: "VP, Operations", dept: "Sales & Marketing", lead: true, img: null,
    line: "Runs the systems and cadence that keep every engagement on time.",
  },
  {
    name: "Blake Henry, EA", role: "Tax Manager", short: "Tax Manager", dept: "Tax", lead: true, img: null,
    line: "Turns strategy into delivery that holds up under scrutiny.",
  },

  // ── Tax & Accounting ───────────────────────────────────────────────
  { name: "Agustin Lentino", role: "Senior Tax Accountant", dept: "Tax", lead: false, img: null },
  { name: "Anthony Mondella, CPA", role: "Senior Tax Accountant", dept: "Tax", lead: false, img: null },
  { name: "Ana Radomirovic, EA", role: "Senior Tax Accountant", dept: "Tax", lead: false, img: null },
  { name: "Caroline Serrano", role: "Senior Tax Accountant", dept: "Tax", lead: false, img: null },
  { name: "Ally Franklin", role: "Senior Tax Accountant", dept: "Tax", lead: false, img: null },
  { name: "Lisa White, CPA", role: "Senior Tax Accountant", dept: "Tax", lead: false, img: null },
  { name: "Amanda Duran", role: "Senior Tax Accountant", dept: "Tax", lead: false, img: null },

  // ── Bookkeeping ────────────────────────────────────────────────────
  { name: "Kelly Celia", role: "Bookkeeping Manager", dept: "Bookkeeping", lead: false, img: null },
  { name: "Din Bonny", role: "Bookkeeper", dept: "Bookkeeping", lead: false, img: null },
  { name: "Trish Hawkins", role: "Bookkeeper", dept: "Bookkeeping", lead: false, img: null },

  // ── Sales & Marketing ──────────────────────────────────────────────
  { name: "Andrew Cutkomp", role: "Account Executive", dept: "Sales & Marketing", lead: false, img: null },
  { name: "Tyrone Mobley", role: "Account Executive", dept: "Sales & Marketing", lead: false, img: null },
  { name: "Jo Stepka", role: "Account Executive", dept: "Sales & Marketing", lead: false, img: null },
  { name: "Jeremy Mitchell", role: "Sales Development Representative", dept: "Sales & Marketing", lead: false, img: null },

  // ── Administration ─────────────────────────────────────────────────
  { name: "Sarah Martinez", role: "Office Administrator", dept: "Administration", lead: false, img: null },
];

const DEPTS = [
  { key: "Tax", label: "Tax & Accounting" },
  { key: "Bookkeeping", label: "Bookkeeping" },
  { key: "Sales & Marketing", label: "Sales & Marketing" },
  { key: "Administration", label: "Administration" },
];

const LEAD = TEAM.filter((p) => p.lead);

/* Cascade collage layout (desktop). fx/fy are fractions of the half-viewport;
   d = parallax drift depth; enter = scroll-progress point the card arrives.
   Below 760px we fall back to a centered one-at-a-time crossfade. */
const SPEC = [
  { fx: -0.56, fy: -0.32, w: 300, d: -34, z: 5 }, // Eric — top-left, in front
  { fx: 0.575, fy: -0.27, w: 264, d: -56, z: 5 }, // See — top-right, in front
  { fx: -0.40, fy: 0.36, w: 300, d: -18, z: 3 },  // Shonna — bottom-left, behind
  { fx: 0.52, fy: 0.34, w: 286, d: -44, z: 3 },   // Blake — bottom-right, behind
];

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

function GridAvatar({ person }) {
  if (person.img) return <img src={person.img} alt={person.name} style={St.cardImg} />;
  return <div style={St.cardMono}><span className="brassnum" style={St.cardMonoText}>{initials(person.name)}</span></div>;
}

export default function AragonTeam() {
  const [phase, setPhase] = useState("loading");

  const scRef = useRef(null), glRef = useRef(null), barRef = useRef(null);
  const stageRef = useRef(null), headRef = useRef(null), cueRef = useRef(null);
  const cardRefs = useRef([]);
  const layoutRef = useRef([]);
  const pointer = useRef({ tx: 0, ty: 0, x: 0, y: 0 });

  useEffect(() => { const t = setTimeout(() => setPhase("ready"), reduce ? 150 : 1500); return () => clearTimeout(t); }, []);

  // Stagger-reveal the departmental grid cards as they enter the viewport.
  useEffect(() => {
    if (phase !== "ready") return;
    const root = scRef.current;
    const cards = root ? root.querySelectorAll(".tp-card") : [];
    if (reduce) { cards.forEach((c) => c.classList.add("in")); return; }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { root, threshold: 0.18 });
    cards.forEach((c) => io.observe(c));
    return () => io.disconnect();
  }, [phase]);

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

    const computeLayout = () => {
      const W = window.innerWidth, H = window.innerHeight, narrow = W < 760;
      const hw = W / 2, hh = H / 2;
      layoutRef.current = LEAD.map((_, i) => {
        if (narrow) return { x: 0, y: 0, w: Math.min(W * 0.78, 320), d: 0, enter: 0.05 + i * 0.22, solo: true };
        const s = SPEC[i % SPEC.length];
        return { x: s.fx * hw, y: s.fy * hh, w: s.w, d: s.d, enter: 0.06 + i * 0.20, solo: false };
      });
    };
    const resize = () => { const s = 0.65; cv.width = Math.floor(window.innerWidth * s); cv.height = Math.floor(window.innerHeight * s); if (gl) gl.viewport(0, 0, cv.width, cv.height); computeLayout(); };
    resize();

    const loop = () => {
      const p = pointer.current; p.x += (p.tx - p.x) * 0.05; p.y += (p.ty - p.y) * 0.05;
      if (gl) { const t = reduce ? 3.0 : (performance.now() - t0) / 1000; gl.uniform1f(uT, t); gl.uniform2f(uR, cv.width, cv.height); gl.uniform2f(uM, p.x * 0.5, -p.y * 0.5); gl.drawArrays(gl.TRIANGLES, 0, 3); }

      const st = stageRef.current, top = sc.scrollTop;
      let g = 0;
      if (st) g = clamp((top - st.offsetTop) / (st.offsetHeight - sc.clientHeight), 0, 1);

      if (headRef.current) {
        const hin = smooth(0.0, 0.06, g);
        headRef.current.style.opacity = String(0.25 + hin * 0.75);
        headRef.current.style.transform = `translateY(${(1 - hin) * 18}px)`;
      }

      const L = layoutRef.current;
      for (let i = 0; i < LEAD.length; i++) {
        const el = cardRefs.current[i], lo = L[i]; if (!el || !lo) continue;
        const local = g - lo.enter;
        let alpha, tx = lo.x, ty = lo.y, sc2;
        if (lo.solo) {
          const inA = smooth(0, 0.12, local);
          const outA = 1 - smooth(0.20, 0.34, local);
          alpha = clamp(Math.min(inA, outA), 0, 1);
          ty = lo.y + (1 - inA) * 44;
          sc2 = 0.92 + inA * 0.08;
        } else {
          const rev = smooth(0, 0.18, local);
          alpha = rev;
          const drift = clamp(local, 0, 1) * lo.d;
          tx = lo.x + p.x * (lo.d * -0.18);
          ty = lo.y + (1 - rev) * 72 + drift + p.y * (lo.d * -0.12);
          sc2 = 0.9 + rev * 0.1;
        }
        el.style.opacity = String(alpha);
        el.style.width = lo.w + "px";
        el.style.transform = `translate(calc(-50% + ${tx}px), calc(-50% + ${ty}px)) scale(${sc2})`;
      }

      if (barRef.current) { const tt = sc.scrollHeight - sc.clientHeight; barRef.current.style.width = (tt > 0 ? (top / tt) * 100 : 0) + "%"; }
      if (cueRef.current) cueRef.current.style.opacity = String(clamp(1 - top / 240, 0, 1));
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    const onMove = (e) => { pointer.current.tx = (e.clientX / window.innerWidth - 0.5) * 2; pointer.current.ty = (e.clientY / window.innerHeight - 0.5) * 2; };
    window.addEventListener("resize", resize);
    if (!reduce) window.addEventListener("pointermove", onMove);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", resize); window.removeEventListener("pointermove", onMove); };
  }, []);

  return (
    <div style={St.root}>
      <style>{CSS}</style>
      <canvas ref={glRef} style={St.gl} />
      <div style={St.grain} />
      <div style={St.progress}><span ref={barRef} style={St.progressFill} /></div>

      <div style={{ ...St.loader, opacity: phase === "loading" ? 1 : 0, pointerEvents: phase === "loading" ? "auto" : "none" }}>
        <div style={St.loadEyebrow}>ARAGON</div>
        <div style={St.loadText}>The people behind the plan</div>
        <div style={St.loadBar}><span style={St.loadFill} /></div>
      </div>

      <div ref={scRef} style={{ ...St.scroller, opacity: phase === "ready" ? 1 : 0 }}>
        {/* ── Hero ─────────────────────────────────────────────── */}
        <section style={St.screen}>
          <div style={St.center}>
            <div style={St.eyebrow}>ARAGON · OUR TEAM</div>
            <h1 style={St.hero}>A strategy is only as<br />good as the people<br />who run it.</h1>
            <p style={St.sub}>Specialists across tax, accounting, bookkeeping, and growth. Scroll to meet the team that will sit on your engagement.</p>
            <div style={St.statRow}>
              <div style={St.stat}><span className="brassnum" style={St.statNum}>{TEAM.length}</span><span style={St.statLab}>specialists</span></div>
              <div style={St.statDiv} />
              <div style={St.stat}><span className="brassnum" style={St.statNum}>{DEPTS.length}</span><span style={St.statLab}>disciplines</span></div>
              <div style={St.statDiv} />
              <div style={St.stat}><span className="brassnum" style={St.statNum}>1</span><span style={St.statLab}>plan, end to end</span></div>
            </div>
          </div>
          <div ref={cueRef} style={St.cue}><span style={St.cueText}>SCROLL TO MEET THEM</span><span style={St.cueLine} /></div>
        </section>

        {/* ── Leadership cascade ────────────────────────────────── */}
        <section ref={stageRef} style={St.stageWrap}>
          <div style={St.sticky}>
            <div ref={headRef} style={St.headBlock}>
              <div style={St.eyebrow}>LEADERSHIP</div>
              <h2 style={St.headH}>The people<br />behind the plan.</h2>
              <p style={St.headSub}>Specialists who build and run the work themselves.</p>
            </div>

            <div style={St.field}>
              {LEAD.map((c, i) => (
                <div key={i} ref={(el) => (cardRefs.current[i] = el)} style={{ ...St.ccCard, zIndex: SPEC[i % SPEC.length].z }}>
                  <div style={St.ccInner}>
                    {c.img
                      ? <img src={c.img} alt={c.name} style={St.ccImg} />
                      : <div style={St.ccMono}><span className="brassnum" style={St.ccMonoText}>{initials(c.name)}</span></div>}
                    <div style={St.ccVeil} />
                    <div style={St.ccMeta}>
                      <div style={St.ccRole}>{c.short || c.role}</div>
                      <div style={St.ccName}>{c.name}</div>
                      <div style={St.ccLine}>{c.line}</div>
                    </div>
                    <div style={St.ccFrame} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── Full team, by department (leadership excluded) ────── */}
        <section style={St.gridWrap}>
          <div style={St.gridIntro}>
            <div style={St.eyebrow}>ARAGON · THE FULL TEAM</div>
            <h2 style={St.gridTitle}>The bench behind them.</h2>
          </div>

          {DEPTS.map((d) => {
            const members = TEAM.filter((p) => p.dept === d.key && !p.lead);
            if (!members.length) return null;
            return (
              <div key={d.key} style={St.deptBlock}>
                <div style={St.deptHead}>
                  <span style={St.deptName}>{d.label}</span>
                  <span style={St.deptRule} />
                  <span style={St.deptCount}>{String(members.length).padStart(2, "0")}</span>
                </div>
                <div className="tp-grid">
                  {members.map((p, i) => (
                    <div key={p.name} className="tp-card" style={{ ...St.card, transitionDelay: `${(i % 4) * 70}ms` }}>
                      <div style={St.cardAv}>
                        <GridAvatar person={p} />
                        <div className="cardframe" style={St.cardFrame} />
                      </div>
                      <div style={St.cardName}>{p.name}</div>
                      <div style={St.cardRole}>{p.role}</div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </section>

        {/* ── Close ────────────────────────────────────────────── */}
        <section style={St.screen}>
          <div style={St.center}>
            <div style={St.eyebrow}>ARAGON</div>
            <h2 style={St.closeH}>You don't get a junior<br />and a pamphlet.<br />You get the whole team.</h2>
            <p style={St.sub}>Every engagement is built and run by the specialists you just met — strategy, compliance, advisory, and growth, working from one plan.</p>
            <button className="cta" style={St.cta}>Start a conversation →</button>
            <p style={St.disc}>Leadership descriptors and credentials shown here are placeholders for layout. Confirm titles and any CPA/EA designations, and add headshots, before publishing.</p>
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
  center: { textAlign: "center", maxWidth: 620, width: "100%" },
  eyebrow: { fontSize: 11, letterSpacing: "0.3em", color: brass, fontWeight: 500, marginBottom: 22 },
  hero: { fontFamily: "'Fraunces','Georgia',serif", fontWeight: 500, fontSize: "clamp(30px,6.5vw,54px)", lineHeight: 1.08, letterSpacing: "-0.015em", margin: "0 0 18px", color: cream },
  sub: { fontSize: "clamp(15px,3.3vw,18px)", lineHeight: 1.55, color: "rgba(239,233,220,.62)", margin: "0 auto", maxWidth: 480 },

  statRow: { display: "flex", alignItems: "center", justifyContent: "center", gap: "clamp(16px,4vw,34px)", marginTop: 42 },
  stat: { display: "flex", flexDirection: "column", alignItems: "center", gap: 6 },
  statNum: { fontSize: "clamp(30px,7vw,46px)", lineHeight: 1 },
  statLab: { fontSize: 10.5, letterSpacing: "0.18em", textTransform: "uppercase", color: "rgba(239,233,220,.5)" },
  statDiv: { width: 1, height: 38, background: "linear-gradient(to bottom,transparent,rgba(203,168,106,.4),transparent)" },

  cue: { position: "absolute", bottom: 34, display: "flex", flexDirection: "column", alignItems: "center", gap: 10 },
  cueText: { fontSize: 10, letterSpacing: "0.32em", color: "rgba(239,233,220,.5)" },
  cueLine: { width: 1, height: 38, background: "linear-gradient(to bottom, rgba(203,168,106,.8), transparent)", animation: "fall 2s ease-in-out infinite" },

  // ── Leadership cascade ──────────────────────────────────────────────
  stageWrap: { height: "360vh", position: "relative" },
  sticky: { position: "sticky", top: 0, height: "100vh", overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center" },
  headBlock: { position: "relative", zIndex: 5, textAlign: "center", maxWidth: 460, padding: "0 18px", pointerEvents: "none", willChange: "transform, opacity" },
  headH: { fontFamily: "'Fraunces','Georgia',serif", fontWeight: 500, fontSize: "clamp(30px,6vw,52px)", lineHeight: 1.07, letterSpacing: "-0.02em", color: cream, margin: "0 0 14px" },
  headSub: { fontSize: "clamp(14px,3vw,16px)", lineHeight: 1.5, color: "rgba(239,233,220,.6)", margin: 0 },
  field: { position: "absolute", inset: 0, zIndex: 3, pointerEvents: "none" },
  ccCard: { position: "absolute", left: "50%", top: "50%", willChange: "transform, opacity", opacity: 0 },
  ccInner: { position: "relative", width: "100%", aspectRatio: "4 / 5", borderRadius: 20, overflow: "hidden", boxShadow: "0 50px 100px -34px rgba(0,0,0,.85)" },
  ccImg: { position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", filter: "grayscale(.4) contrast(1.05)" },
  ccMono: { position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", background: "radial-gradient(125% 95% at 50% 6%, rgba(203,168,106,.26), rgba(12,13,16,.92) 60%), linear-gradient(160deg,#17181d,#0b0c0f)" },
  ccMonoText: { fontSize: "clamp(54px,7vw,84px)", lineHeight: 1, opacity: 0.9 },
  ccVeil: { position: "absolute", inset: 0, background: "linear-gradient(to top, rgba(8,9,11,.92) 4%, rgba(8,9,11,.5) 34%, transparent 62%)", pointerEvents: "none" },
  ccMeta: { position: "absolute", left: 0, right: 0, bottom: 0, padding: "18px 18px 20px", textAlign: "left" },
  ccRole: { fontSize: 10.5, letterSpacing: "0.2em", textTransform: "uppercase", color: brass, fontWeight: 500, marginBottom: 7 },
  ccName: { fontFamily: "'Fraunces','Georgia',serif", fontWeight: 500, fontSize: "clamp(19px,2vw,24px)", color: cream, lineHeight: 1.05, marginBottom: 8 },
  ccLine: { fontSize: 12.5, lineHeight: 1.45, color: "rgba(239,233,220,.74)" },
  ccFrame: { position: "absolute", inset: 0, borderRadius: 20, border: "1px solid rgba(203,168,106,.3)", boxShadow: "inset 0 0 0 1px rgba(239,233,220,.04)", pointerEvents: "none" },

  // ── Departmental grid ──────────────────────────────────────────────
  gridWrap: { position: "relative", padding: "clamp(70px,12vh,140px) 22px clamp(60px,10vh,120px)", maxWidth: 1140, margin: "0 auto", boxSizing: "border-box", width: "100%" },
  gridIntro: { textAlign: "center", marginBottom: "clamp(40px,7vh,72px)" },
  gridTitle: { fontFamily: "'Fraunces','Georgia',serif", fontWeight: 500, fontSize: "clamp(28px,5.5vw,46px)", lineHeight: 1.08, letterSpacing: "-0.015em", color: cream, margin: 0 },
  deptBlock: { marginBottom: "clamp(40px,6vh,64px)" },
  deptHead: { display: "flex", alignItems: "center", gap: 16, marginBottom: 26 },
  deptName: { fontFamily: "'Fraunces','Georgia',serif", fontStyle: "italic", fontSize: "clamp(17px,3.4vw,22px)", color: cream, whiteSpace: "nowrap" },
  deptRule: { flex: 1, height: 1, background: "linear-gradient(to right, rgba(203,168,106,.4), rgba(203,168,106,.05))" },
  deptCount: { fontSize: 12, letterSpacing: "0.1em", color: "rgba(203,168,106,.8)", fontVariantNumeric: "tabular-nums" },

  card: { textAlign: "center" },
  cardAv: { position: "relative", width: "100%", aspectRatio: "4 / 5", marginBottom: 14, borderRadius: "120px 120px 14px 14px", overflow: "hidden", boxShadow: "0 24px 50px -28px rgba(0,0,0,.7)" },
  cardImg: { position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", filter: "grayscale(.4) contrast(1.04)" },
  cardMono: { position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", background: "radial-gradient(120% 90% at 50% 6%, rgba(203,168,106,.16), rgba(12,13,16,.92) 60%), linear-gradient(160deg,#15161b,#0b0c0f)" },
  cardMonoText: { fontSize: "clamp(30px,6vw,46px)", lineHeight: 1 },
  cardFrame: { position: "absolute", inset: 0, borderRadius: "120px 120px 14px 14px", border: "1px solid rgba(203,168,106,.22)", transition: "border-color .35s, box-shadow .35s", pointerEvents: "none" },
  cardName: { fontFamily: "'Fraunces','Georgia',serif", fontWeight: 500, fontSize: "clamp(15px,2.6vw,18px)", color: cream, lineHeight: 1.2 },
  cardRole: { fontSize: 12, letterSpacing: "0.01em", color: "rgba(239,233,220,.55)", marginTop: 5, lineHeight: 1.35 },

  closeH: { fontFamily: "'Fraunces','Georgia',serif", fontWeight: 500, fontSize: "clamp(26px,5.5vw,46px)", lineHeight: 1.12, color: cream, margin: "0 0 18px" },
  cta: { marginTop: 28, padding: "16px 34px", fontSize: 15, cursor: "pointer", background: "transparent", color: cream, border: `1px solid ${brass}`, borderRadius: 12, fontFamily: "inherit", transition: "all .3s" },
  disc: { marginTop: 22, fontSize: 11, lineHeight: 1.6, color: "rgba(239,233,220,.32)", maxWidth: 440, margin: "22px auto 0" },
};

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,400;0,9..144,500;0,9..144,600;1,9..144,400&family=DM+Sans:wght@400;500&display=swap');
.brassnum{ font-family:'Fraunces','Georgia',serif; font-weight:600; font-variation-settings:'opsz' 144;
  background:linear-gradient(100deg,#7e6230 0%,#caa765 28%,#f1e0ad 47%,#fffaf0 52%,#f1e0ad 57%,#caa765 72%,#7e6230 100%);
  background-size:240% 100%; -webkit-background-clip:text; background-clip:text; color:transparent; -webkit-text-fill-color:transparent;
  filter:drop-shadow(0 1px 0 rgba(110,84,36,.95)) drop-shadow(0 7px 10px rgba(0,0,0,.55)) drop-shadow(0 0 30px rgba(203,168,106,.38));
  animation:sheen 6.5s linear infinite; }
@keyframes sheen{ 0%{background-position:150% 0;} 100%{background-position:-50% 0;} }
@keyframes sweep { 0%{transform:translateX(-120%);} 100%{transform:translateX(370%);} }
@keyframes fall { 0%{transform:translateY(-8px); opacity:.3;} 50%{opacity:1;} 100%{transform:translateY(8px); opacity:.3;} }

/* Departmental grid */
.tp-grid{ display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:clamp(16px,2.4vw,26px); }
.tp-card{ opacity:0; transform:translateY(20px); transition:opacity .7s cubic-bezier(.2,.7,.2,1), transform .55s cubic-bezier(.2,.7,.2,1); }
.tp-card.in{ opacity:1; transform:none; }
.tp-card.in:hover{ transform:translateY(-5px); }
.tp-card:hover .cardframe{ border-color:rgba(203,168,106,.55); box-shadow:inset 0 0 0 1px rgba(203,168,106,.22); }

@media (max-width:880px){ .tp-grid{ grid-template-columns:repeat(3,minmax(0,1fr)); } }
@media (max-width:560px){ .tp-grid{ grid-template-columns:repeat(2,minmax(0,1fr)); } }

.cta:hover{ background:${brass}; color:${ink}; }
::-webkit-scrollbar{ width:7px; } ::-webkit-scrollbar-thumb{ background:rgba(203,168,106,.3); border-radius:4px; }
@media (prefers-reduced-motion: reduce){ .brassnum{ animation:none; } .tp-card{ opacity:1; transform:none; } }
`;
