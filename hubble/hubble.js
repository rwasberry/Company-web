/* =====================================================================
   RAIWIN STUDIO · HUBBLE TELESCOPE FEED
   A full-screen telescope view of deep space. Bright stars are photo shoots:
   hover (or tap) a star to preview it, click to open the photos.

   Needs: three.js (r128) loaded as window.THREE, and hubble/shoots.js (window.RW_SHOOTS).
   API:   RWHubble.open({ onClose })   RWHubble.close()
   Used by space.html (opens when you click the Hubble) and hubble.html (opens straight away).
   ===================================================================== */
(function () {
  'use strict';
  var W = window, D = document;
  var st = null;
  var REDUCED = W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- styles ---------- */
  var CSS = [
    '#hb{position:fixed;inset:0;z-index:300;background:#02030a;color:#d9e4ff;overflow:hidden;touch-action:none;-webkit-user-select:none;user-select:none;',
    ' --mono:ui-monospace,SFMono-Regular,Menlo,Consolas,"Liberation Mono",monospace;font-family:var(--mono)}',
    '#hb canvas.hb-gl{position:absolute;inset:0;width:100%;height:100%;display:block;opacity:0;transition:opacity .6s ease}',
    '#hb.live canvas.hb-gl{opacity:1}',
    /* viewfinder: rounded dark corners, scanlines, corner brackets, crosshair */
    '#hb .hb-vig{position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse 78% 82% at 50% 50%,transparent 58%,rgba(1,2,8,.55) 78%,rgba(1,2,8,.96) 100%)}',
    '#hb .hb-scan{position:absolute;inset:0;pointer-events:none;background:repeating-linear-gradient(180deg,rgba(255,255,255,.022) 0 1px,transparent 1px 3px);mix-blend-mode:screen}',
    '#hb .hb-frame{position:absolute;inset:clamp(14px,3vw,34px);pointer-events:none}',
    '#hb .hb-frame i{position:absolute;width:34px;height:34px;border-color:rgba(170,200,255,.55);border-style:solid;border-width:0}',
    '#hb .hb-frame i:nth-child(1){left:0;top:0;border-left-width:2px;border-top-width:2px}',
    '#hb .hb-frame i:nth-child(2){right:0;top:0;border-right-width:2px;border-top-width:2px}',
    '#hb .hb-frame i:nth-child(3){left:0;bottom:0;border-left-width:2px;border-bottom-width:2px}',
    '#hb .hb-frame i:nth-child(4){right:0;bottom:0;border-right-width:2px;border-bottom-width:2px}',
    '#hb .hb-cross{position:absolute;left:50%;top:50%;width:120px;height:120px;margin:-60px 0 0 -60px;pointer-events:none;opacity:.5}',
    '#hb .hb-cross::before,#hb .hb-cross::after{content:"";position:absolute;background:linear-gradient(90deg,rgba(170,200,255,.7) 0 38%,transparent 38% 62%,rgba(170,200,255,.7) 62%)}',
    '#hb .hb-cross::before{left:0;right:0;top:50%;height:1px}',
    '#hb .hb-cross::after{top:0;bottom:0;left:50%;width:1px;background:linear-gradient(180deg,rgba(170,200,255,.7) 0 38%,transparent 38% 62%,rgba(170,200,255,.7) 62%)}',
    '#hb .hb-cross b{position:absolute;left:50%;top:50%;width:22px;height:22px;margin:-11px 0 0 -11px;border:1px solid rgba(170,200,255,.45);border-radius:50%}',
    /* HUD text */
    '#hb .hb-hud{position:absolute;font:600 11px/1.5 var(--mono);letter-spacing:.14em;text-transform:uppercase;color:#9fb6e6;text-shadow:0 0 10px rgba(120,160,255,.5);pointer-events:none}',
    '#hb .hb-tl{left:clamp(26px,4.4vw,56px);top:clamp(24px,4vw,50px)}',
    '#hb .hb-bl{left:clamp(26px,4.4vw,56px);bottom:clamp(24px,4vw,50px)}',
    '#hb .hb-br{right:clamp(26px,4.4vw,56px);bottom:clamp(24px,4vw,50px);text-align:right}',
    '#hb .hb-tl b{color:#e8f0ff}',
    '#hb .hb-rec{display:inline-block;width:8px;height:8px;border-radius:50%;background:#ff5a6e;margin-right:8px;box-shadow:0 0 10px #ff5a6e;animation:hbBlink 1.2s steps(2) infinite}',
    '@keyframes hbBlink{50%{opacity:0}}',
    '#hb .hb-x{position:absolute;right:clamp(20px,4vw,50px);top:clamp(18px,3.6vw,44px);min-height:44px;padding:0 16px;border-radius:10px;border:1px solid rgba(170,200,255,.45);background:rgba(6,10,24,.7);color:#e8f0ff;font:700 12px/1 var(--mono);letter-spacing:.14em;text-transform:uppercase;cursor:pointer;z-index:5}',
    '#hb .hb-x:hover,#hb .hb-x:focus-visible{background:rgba(30,46,96,.85);outline:none;box-shadow:0 0 0 2px rgba(170,200,255,.5)}',
    '#hb .hb-hint{position:absolute;left:50%;bottom:clamp(64px,9vh,96px);transform:translateX(-50%);font:600 11.5px/1.4 var(--mono);letter-spacing:.16em;text-transform:uppercase;color:#c8d6ff;opacity:.85;text-align:center;pointer-events:none;transition:opacity .4s;white-space:nowrap}',
    '#hb.hov .hb-hint,#hb.lbo .hb-hint{opacity:0}',
    /* star hit targets (real buttons, so keyboard and screen readers work) */
    '#hb .hb-stars{position:absolute;inset:0;pointer-events:none}',
    '#hb .hb-star{position:absolute;width:56px;height:56px;margin:-28px 0 0 -28px;border-radius:50%;border:0;background:transparent;cursor:pointer;pointer-events:auto;padding:0}',
    '#hb .hb-star:focus-visible{outline:none;box-shadow:0 0 0 2px rgba(200,220,255,.8),0 0 18px rgba(200,220,255,.6)}',
    /* preview card next to a hovered star */
    '#hb .hb-prev{position:absolute;width:min(240px,62vw);padding:10px;border-radius:12px;background:rgba(5,8,20,.86);border:1px solid rgba(170,200,255,.38);box-shadow:0 0 30px rgba(90,130,255,.25);opacity:0;transform:translateY(6px) scale(.98);transition:opacity .25s,transform .25s;pointer-events:none;z-index:3}',
    '#hb .hb-prev.on{opacity:1;transform:none}',
    '#hb .hb-prev .im{position:relative;width:100%;aspect-ratio:3/2;border-radius:8px;overflow:hidden;background:#0b1024}',
    '#hb .hb-prev img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transition:opacity .35s}',
    '#hb .hb-prev b{display:block;margin:10px 2px 2px;font:700 13px/1.3 var(--mono);letter-spacing:.1em;text-transform:uppercase;color:#fff}',
    '#hb .hb-prev small{display:block;margin:0 2px;font:500 11px/1.4 var(--mono);letter-spacing:.08em;color:#9fb6e6}',
    '#hb .hb-prev em{display:block;margin:8px 2px 0;font:600 10.5px/1 var(--mono);font-style:normal;letter-spacing:.14em;text-transform:uppercase;color:#7dffb2}',
    /* lightbox */
    '#hb .hb-lb{position:absolute;inset:0;z-index:6;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:clamp(70px,10vh,110px) clamp(16px,6vw,90px);background:rgba(1,2,8,.82);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);opacity:0;pointer-events:none;transition:opacity .3s}',
    '#hb.lbo .hb-lb{opacity:1;pointer-events:auto}',
    '#hb .hb-lb figure{margin:0;position:relative;display:flex;align-items:center;justify-content:center;width:100%;flex:1;min-height:0}',
    '#hb .hb-lb img{max-width:100%;max-height:100%;object-fit:contain;border-radius:10px;box-shadow:0 0 0 1px rgba(170,200,255,.3),0 20px 60px rgba(0,0,0,.6)}',
    '#hb .hb-lb .cap{display:flex;flex-wrap:wrap;gap:8px 18px;align-items:center;justify-content:center;font:600 12px/1.4 var(--mono);letter-spacing:.12em;text-transform:uppercase;color:#c8d6ff}',
    '#hb .hb-lb .cap b{color:#fff}',
    '#hb .hb-lb .cap span{color:#7dffb2}',
    '#hb .hb-lb .nav{display:flex;gap:10px;align-items:center}',
    '#hb .hb-lb button{min-height:44px;min-width:44px;padding:0 16px;border-radius:10px;border:1px solid rgba(170,200,255,.45);background:rgba(6,10,24,.8);color:#e8f0ff;font:700 12px/1 var(--mono);letter-spacing:.12em;text-transform:uppercase;cursor:pointer}',
    '#hb .hb-lb button:hover,#hb .hb-lb button:focus-visible{background:rgba(30,46,96,.9);outline:none;box-shadow:0 0 0 2px rgba(170,200,255,.5)}',
    /* the feed connecting / disconnecting */
    '#hb canvas.hb-static{position:absolute;inset:0;width:100%;height:100%;image-rendering:pixelated;pointer-events:none;opacity:0;z-index:8;mix-blend-mode:screen}',
    '#hb .hb-msg{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);z-index:9;font:700 12px/1.4 var(--mono);letter-spacing:.22em;text-transform:uppercase;color:#cfe0ff;text-shadow:0 0 12px rgba(150,190,255,.8);pointer-events:none;transition:opacity .3s}',
    '#hb.live .hb-msg{opacity:0}',
    '@media (max-width:640px){#hb .hb-br{display:none}#hb .hb-hint{bottom:clamp(40px,7vh,70px);font-size:10.5px}#hb .hb-cross{width:84px;height:84px;margin:-42px 0 0 -42px}}',
    '@media (prefers-reduced-motion:reduce){#hb .hb-rec{animation:none}#hb canvas.hb-gl,#hb .hb-prev,#hb .hb-lb{transition:none}}'
  ].join('\n');

  function addCSS() {
    if (D.getElementById('hb-css')) return;
    var s = D.createElement('style'); s.id = 'hb-css'; s.textContent = CSS; D.head.appendChild(s);
  }

  /* ---------- helpers ---------- */
  function el(tag, cls, html) { var e = D.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function hexRGB(h) { h = (h || '#ffffff').replace('#', ''); if (h.length === 3) h = h.replace(/./g, '$&$&'); var n = parseInt(h, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }

  /* placeholder frame for a shoot with no photos yet */
  var phCache = {};
  function placeholder(sh, i, n) {
    var key = sh.name + '|' + i;
    if (phCache[key]) return phCache[key];
    var c = D.createElement('canvas'); c.width = 1200; c.height = 800; var g = c.getContext('2d');
    var rgb = hexRGB(sh.color);
    var gr = g.createRadialGradient(780, 300, 40, 600, 400, 760);
    gr.addColorStop(0, 'rgba(' + rgb + ',.55)'); gr.addColorStop(.45, 'rgba(' + rgb + ',.12)'); gr.addColorStop(1, 'rgba(4,6,16,1)');
    g.fillStyle = '#05070f'; g.fillRect(0, 0, 1200, 800); g.fillStyle = gr; g.fillRect(0, 0, 1200, 800);
    var r = rng(i * 977 + sh.name.length * 31);
    for (var k = 0; k < 220; k++) { g.fillStyle = 'rgba(255,255,255,' + (r() * .7) + ')'; var s = r() * 2.2; g.fillRect(r() * 1200, r() * 800, s, s); }
    g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 3;
    [[60, 60, 1, 1], [1140, 60, -1, 1], [60, 740, 1, -1], [1140, 740, -1, -1]].forEach(function (p) { g.beginPath(); g.moveTo(p[0], p[1] + 50 * p[3]); g.lineTo(p[0], p[1]); g.lineTo(p[0] + 50 * p[2], p[1]); g.stroke(); });
    g.fillStyle = '#fff'; g.font = '800 64px ui-monospace,Menlo,monospace'; g.textAlign = 'center'; g.fillText(sh.name.toUpperCase(), 600, 380);
    g.fillStyle = 'rgba(255,255,255,.75)'; g.font = '600 28px ui-monospace,Menlo,monospace';
    g.fillText('FRAME ' + pad(i + 1) + ' / ' + pad(n) + '  ·  YOUR PHOTO HERE', 600, 440);
    return (phCache[key] = c.toDataURL('image/jpeg', .82));
  }
  function framesOf(sh) {
    if (sh.photos && sh.photos.length) return sh.photos.slice();
    var n = Math.max(1, sh.placeholders || 4), out = [];
    for (var i = 0; i < n; i++) out.push(placeholder(sh, i, n));
    return out;
  }

  /* star glow with Hubble-style diffraction spikes */
  function glowTex(T, color) {
    var c = D.createElement('canvas'); c.width = c.height = 256; var g = c.getContext('2d'), rgb = hexRGB(color);
    var gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.06, 'rgba(255,255,255,.95)');
    gr.addColorStop(.16, 'rgba(' + rgb + ',.55)'); gr.addColorStop(.42, 'rgba(' + rgb + ',.12)'); gr.addColorStop(1, 'rgba(' + rgb + ',0)');
    g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    g.globalCompositeOperation = 'lighter';
    [[1, 0], [0, 1]].forEach(function (d) {
      var lg = d[0] ? g.createLinearGradient(0, 128, 256, 128) : g.createLinearGradient(128, 0, 128, 256);
      lg.addColorStop(0, 'rgba(' + rgb + ',0)'); lg.addColorStop(.5, 'rgba(255,255,255,.9)'); lg.addColorStop(1, 'rgba(' + rgb + ',0)');
      g.fillStyle = lg; if (d[0]) g.fillRect(0, 127, 256, 2); else g.fillRect(127, 0, 2, 256);
    });
    var t = new T.CanvasTexture(c); return t;
  }

  var NOISE = [
    'float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}',
    'float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);',
    ' return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}',
    'float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*vn(p);p=p*2.03+vec2(17.1,9.2);a*=.5;}return v;}'
  ].join('\n');

  /* ---------- open ---------- */
  function open(opts) {
    if (st) return;
    var T = W.THREE;
    if (!T) { console.warn('[Hubble] three.js is not loaded'); return; }
    opts = opts || {};
    addCSS();
    var SHOOTS = (W.RW_SHOOTS && W.RW_SHOOTS.length ? W.RW_SHOOTS : [{ name: 'Shoot 01', meta: '', color: '#ffffff', photos: [], placeholders: 4 }]);
    var lastFocus = D.activeElement;

    /* DOM */
    var root = el('div'); root.id = 'hb';
    root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', 'Hubble telescope: photo shoots');
    var touch = W.matchMedia && W.matchMedia('(hover: none)').matches;
    root.innerHTML =
      '<canvas class="hb-gl" aria-hidden="true"></canvas>' +
      '<div class="hb-vig"></div><div class="hb-scan"></div>' +
      '<div class="hb-frame" aria-hidden="true"><i></i><i></i><i></i><i></i></div>' +
      '<div class="hb-cross" aria-hidden="true"><b></b></div>' +
      '<div class="hb-hud hb-tl" aria-hidden="true"><span class="hb-rec"></span><b>HST FEED</b> · LIVE<br><span class="hb-sub">WFC3 · ' + SHOOTS.length + ' TARGETS</span></div>' +
      '<div class="hb-hud hb-bl" aria-hidden="true"><span class="hb-ra">RA 14h 29m 43s</span><br><span class="hb-dec">DEC +42° 47′ 06″</span></div>' +
      '<div class="hb-hud hb-br" aria-hidden="true"><span class="hb-mag">MAG 4.2</span> · EXP 1/250<br>RAIWIN STUDIO · PHOTO</div>' +
      '<button type="button" class="hb-x">Exit feed ✕</button>' +
      '<div class="hb-hint">' + (touch ? 'Tap a bright star to view a shoot' : 'Hover a bright star to view a shoot') + '</div>' +
      '<div class="hb-stars"></div>' +
      '<div class="hb-prev" aria-hidden="true"><div class="im"><img alt=""></div><b></b><small></small><em></em></div>' +
      '<div class="hb-lb" role="group" aria-label="Photo viewer"><figure><img alt=""></figure>' +
      '<div class="cap"><b class="lb-n"></b><small class="lb-m"></small><span class="lb-c"></span></div>' +
      '<div class="nav"><button type="button" class="lb-p" aria-label="Previous photo">←</button><button type="button" class="lb-x">Back to the sky</button><button type="button" class="lb-nx" aria-label="Next photo">→</button></div></div>' +
      '<canvas class="hb-static" width="160" height="90" aria-hidden="true"></canvas>' +
      '<div class="hb-msg" aria-live="polite">Connecting to HST…</div>';
    D.body.appendChild(root);
    var q = function (s) { return root.querySelector(s); };

    /* renderer */
    var cvs = q('.hb-gl');
    var R;
    try { R = new T.WebGLRenderer({ canvas: cvs, antialias: false, alpha: false, powerPreference: 'high-performance' }); }
    catch (e) { console.warn('[Hubble] WebGL unavailable', e); root.remove(); if (opts.onClose) opts.onClose(); return; }
    var DPR = Math.min(W.devicePixelRatio || 1, innerWidth < 760 ? 1.25 : 1.5);
    R.setPixelRatio(DPR); R.setClearColor(0x02030a, 1);
    var S = new T.Scene(), C = new T.PerspectiveCamera(50, 1, .1, 400);
    C.position.set(0, 0, 10);

    /* background: cosmic radiation glow + nebula, drawn as a full-screen quad */
    var bgU = { uT: { value: 0 }, uRes: { value: new T.Vector2(1, 1) }, uOff: { value: new T.Vector2() } };
    var bg = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({
      uniforms: bgU, depthTest: false, depthWrite: false,
      vertexShader: 'void main(){gl_Position=vec4(position.xy,.999,1.);}',
      fragmentShader: [
        'uniform float uT;uniform vec2 uRes,uOff;', NOISE,
        'void main(){vec2 uv=(gl_FragCoord.xy-.5*uRes)/uRes.y+uOff*.025;',
        ' float t=uT*.006;',
        ' float c1=fbm(uv*2.6+vec2(t,-t*.6)),c2=fbm(uv*8.5-vec2(t*1.4,t));',
        ' float cmb=c1*.72+c2*.28;',
        ' vec3 col=mix(vec3(.012,.016,.05),vec3(.07,.035,.15),smoothstep(.32,.62,cmb));',
        ' col+=vec3(.20,.05,.07)*smoothstep(.58,.82,cmb);',
        ' col+=vec3(.02,.07,.16)*smoothstep(.42,.18,cmb);',
        ' vec2 w=vec2(fbm(uv*1.4+t*.7),fbm(uv*1.4+vec2(5.2,1.3)-t*.5));',
        ' float nb=fbm(uv*1.7+w*1.7),nb2=fbm(uv*2.3+w*2.2+3.1);',
        ' col+=vec3(.36,.11,.46)*pow(nb,3.2)*1.15+vec3(.05,.24,.34)*pow(nb2,4.)*1.05+vec3(.42,.16,.10)*pow(nb*nb2,2.6)*.9;',
        ' col*=1.-.38*smoothstep(.55,.82,fbm(uv*3.8+w*3.));',
        ' float d=length((gl_FragCoord.xy-.5*uRes)/uRes.y);col*=1.-.25*d;',
        ' col+=(h21(gl_FragCoord.xy+fract(uT)*91.)-.5)*.018;',
        ' gl_FragColor=vec4(max(col,0.),1.);}'
      ].join('\n')
    }));
    bg.frustumCulled = false; bg.renderOrder = -10; S.add(bg);

    /* star layers: far dust, mid field, a few bright near stars */
    var starU = { uT: { value: 0 }, uPx: { value: DPR } };
    var starMat = new T.ShaderMaterial({
      uniforms: starU, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
      vertexShader: [
        'attribute float aS,aP;attribute vec3 aC;uniform float uT,uPx;varying vec3 vC;varying float vA;',
        'void main(){vec4 mv=modelViewMatrix*vec4(position,1.);',
        ' float tw=.55+.45*sin(uT*(.8+aP*2.6)+aP*40.);vA=tw;vC=aC;',
        ' gl_PointSize=aS*uPx*(18./-mv.z);gl_Position=projectionMatrix*mv;}'
      ].join('\n'),
      fragmentShader: 'varying vec3 vC;varying float vA;void main(){float d=length(gl_PointCoord-.5);float a=smoothstep(.5,0.,d);a*=a;gl_FragColor=vec4(vC*vA,a*vA);}'
    });
    var r = rng(7);
    function layer(n, z0, z1, s0, s1) {
      var P = new Float32Array(n * 3), Sz = new Float32Array(n), Ph = new Float32Array(n), Cl = new Float32Array(n * 3);
      for (var i = 0; i < n; i++) {
        var z = z0 + (z1 - z0) * r(), hh = (10 - z) * Math.tan(25 * Math.PI / 180) * 1.35, hw = hh * 2.4;
        P[i * 3] = (r() * 2 - 1) * hw; P[i * 3 + 1] = (r() * 2 - 1) * hh; P[i * 3 + 2] = z;
        Sz[i] = s0 + (s1 - s0) * Math.pow(r(), 3); Ph[i] = r();
        var k = r(), c = k < .62 ? [1, 1, 1] : k < .84 ? [.72, .82, 1] : k < .95 ? [1, .86, .66] : [1, .7, .78];
        var b = .55 + r() * .45; Cl[i * 3] = c[0] * b; Cl[i * 3 + 1] = c[1] * b; Cl[i * 3 + 2] = c[2] * b;
      }
      var g = new T.BufferGeometry();
      g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('aS', new T.BufferAttribute(Sz, 1));
      g.setAttribute('aP', new T.BufferAttribute(Ph, 1)); g.setAttribute('aC', new T.BufferAttribute(Cl, 3));
      var p = new T.Points(g, starMat); p.frustumCulled = false; S.add(p); return p;
    }
    var layers = [layer(1700, -90, -60, 1.2, 3.2), layer(700, -50, -28, 1.6, 4.4), layer(140, -24, -14, 2.4, 7.5)];

    /* the shoots: bright stars with diffraction spikes */
    var SPOTS = [[-.52, .36], [.08, .56], [.6, .26], [-.22, -.2], [.42, -.42], [-.66, -.5], [.74, -.08], [-.02, .02], [-.4, .62], [.3, .1], [.66, .58], [-.8, .12]];
    var Z = -8, items = [];
    SHOOTS.forEach(function (sh, i) {
      var sp = SPOTS[i % SPOTS.length], ex = Math.floor(i / SPOTS.length);
      var m = new T.Sprite(new T.SpriteMaterial({ map: glowTex(T, sh.color), color: 0xffffff, transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
      m.renderOrder = 5; S.add(m);
      var b = el('button', 'hb-star'); b.type = 'button';
      var fr = framesOf(sh);
      b.setAttribute('aria-label', sh.name + (sh.meta ? ', ' + sh.meta : '') + ', ' + fr.length + ' photos');
      q('.hb-stars').appendChild(b);
      items.push({ sh: sh, m: m, b: b, frames: fr, nx: sp[0] + ex * .07, ny: sp[1] - ex * .05, ph: i * 1.7, k: 0, sx: 0, sy: 0, mag: (3 + i * .37 % 2.4).toFixed(1) });
    });

    /* state */
    var s = st = { root: root, R: R, raf: 0, run: true, t0: performance.now(), hov: -1, lb: -1, lbI: 0, mx: 0, my: 0, cx: 0, cy: 0, cycle: 0, cycleT: 0, ptr: 'mouse', closing: false, opts: opts, lastFocus: lastFocus, off: [] };
    function on(t, ev, fn, o) { t.addEventListener(ev, fn, o); s.off.push(function () { t.removeEventListener(ev, fn, o); }); }

    /* layout */
    function resize() {
      var w = innerWidth, h = innerHeight; R.setSize(w, h, false); C.aspect = w / h; C.updateProjectionMatrix();
      bgU.uRes.value.set(w * DPR, h * DPR);
      var hh = (10 - Z) * Math.tan(25 * Math.PI / 180), hw = hh * C.aspect, portrait = w < h;
      items.forEach(function (it) {
        var fx = portrait ? .72 : .78, fy = portrait ? .62 : .7;
        it.wx = it.nx * hw * fx; it.wy = it.ny * hh * fy;
        it.base = (portrait ? 1.35 : 1.7) * (h < 560 ? .8 : 1);
      });
    }
    resize(); on(W, 'resize', resize);

    /* preview card */
    var prev = q('.hb-prev'), pImg = prev.querySelector('img');
    function placePrev(it) {
      var pw = prev.offsetWidth || 240, ph = prev.offsetHeight || 230, x = it.sx + 34, y = it.sy - ph * .5;
      if (x + pw > innerWidth - 14) x = it.sx - 34 - pw;
      x = Math.max(12, x); y = Math.max(70, Math.min(innerHeight - ph - 70, y));
      prev.style.left = x + 'px'; prev.style.top = y + 'px';
    }
    function hover(i) {
      if (s.lb >= 0) return;
      s.hov = i; root.classList.toggle('hov', i >= 0);
      if (i < 0) { prev.classList.remove('on'); return; }
      var it = items[i]; s.cycle = 0; s.cycleT = 0;
      pImg.src = it.frames[0]; pImg.style.opacity = 1;
      prev.querySelector('b').textContent = it.sh.name;
      prev.querySelector('small').textContent = it.sh.meta || '';
      prev.querySelector('em').textContent = pad(it.frames.length) + ' frames · ' + (s.ptr === 'touch' ? 'tap again to open' : 'click to open');
      q('.hb-mag').textContent = 'MAG ' + it.mag;
      prev.classList.add('on'); placePrev(it);
    }

    /* lightbox */
    var lbImg = q('.hb-lb img');
    function lbShow() {
      var it = items[s.lb], n = it.frames.length; s.lbI = (s.lbI + n) % n;
      lbImg.src = it.frames[s.lbI]; lbImg.alt = it.sh.name + ', photo ' + (s.lbI + 1) + ' of ' + n;
      q('.lb-n').textContent = it.sh.name; q('.lb-m').textContent = it.sh.meta || ''; q('.lb-c').textContent = pad(s.lbI + 1) + ' / ' + pad(n);
      var multi = n > 1; q('.lb-p').hidden = q('.lb-nx').hidden = !multi;
    }
    function openLB(i) { s.lb = i; s.lbI = 0; prev.classList.remove('on'); root.classList.add('lbo'); lbShow(); setTimeout(function () { q('.lb-x').focus({ preventScroll: true }); }, 30); }
    function closeLB() { if (s.lb < 0) return; var i = s.lb; s.lb = -1; root.classList.remove('lbo'); items[i].b.focus({ preventScroll: true }); }
    on(q('.lb-p'), 'click', function () { s.lbI--; lbShow(); });
    on(q('.lb-nx'), 'click', function () { s.lbI++; lbShow(); });
    on(q('.lb-x'), 'click', closeLB);
    var sw = null;
    on(q('.hb-lb figure'), 'pointerdown', function (e) { sw = { x: e.clientX, y: e.clientY }; });
    on(q('.hb-lb figure'), 'pointerup', function (e) { if (!sw) return; var dx = e.clientX - sw.x; sw = null; if (Math.abs(dx) > 40) { s.lbI += dx < 0 ? 1 : -1; lbShow(); } });
    on(q('.hb-lb'), 'click', function (e) { if (e.target === q('.hb-lb')) closeLB(); });

    /* stars: hover, focus, click/tap */
    items.forEach(function (it, i) {
      on(it.b, 'pointerdown', function (e) { s.ptr = e.pointerType || 'mouse'; it.was = (s.hov === i); });
      on(it.b, 'pointerenter', function (e) { if (e.pointerType === 'mouse') hover(i); });
      on(it.b, 'pointerleave', function (e) { if (e.pointerType === 'mouse' && s.hov === i) hover(-1); });
      on(it.b, 'focus', function () { hover(i); });
      on(it.b, 'blur', function () { if (s.hov === i && s.ptr !== 'touch') hover(-1); });
      on(it.b, 'click', function () {
        if (s.ptr === 'touch' && !it.was) { it.was = true; hover(i); return; }
        openLB(i);
      });
    });
    /* tap on empty sky clears a touch preview */
    on(root, 'pointerdown', function (e) { if (e.target === root || e.target === cvs) { s.ptr = e.pointerType || 'mouse'; if (s.ptr === 'touch' && s.hov >= 0) hover(-1); } });

    /* parallax + coordinates readout */
    var raEl = q('.hb-ra'), decEl = q('.hb-dec');
    on(W, 'pointermove', function (e) {
      s.mx = e.clientX / innerWidth - .5; s.my = e.clientY / innerHeight - .5;
      var ra = 14 * 3600 + 29 * 60 + 43 + s.mx * 1800, dec = 42 * 3600 + 47 * 60 + 6 - s.my * 3600;
      raEl.textContent = 'RA ' + Math.floor(ra / 3600) + 'h ' + pad(Math.floor(ra / 60) % 60) + 'm ' + pad(Math.floor(ra) % 60) + 's';
      decEl.textContent = 'DEC +' + Math.floor(dec / 3600) + '° ' + pad(Math.floor(dec / 60) % 60) + '′ ' + pad(Math.floor(dec) % 60) + '″';
    }, { passive: true });

    /* keys */
    on(W, 'keydown', function (e) {
      if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); if (s.lb >= 0) closeLB(); else close(); return; }
      if (s.lb >= 0 && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { e.preventDefault(); e.stopImmediatePropagation(); s.lbI += e.key === 'ArrowRight' ? 1 : -1; lbShow(); }
      if (e.key === 'Tab') { /* keep focus inside the feed */
        var f = [].slice.call(root.querySelectorAll('button')).filter(function (b) { return !b.hidden && b.offsetParent !== null && (s.lb < 0 ? !b.closest('.hb-lb') : b.closest('.hb-lb')); });
        if (!f.length) return; var a = f.indexOf(D.activeElement);
        if (e.shiftKey && a <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && a === f.length - 1) { e.preventDefault(); f[0].focus(); }
      }
    }, true);
    on(q('.hb-x'), 'click', function () { close(); });

    /* the feed connecting */
    var stc = q('.hb-static'), sg = stc.getContext('2d'), simg = sg.createImageData(160, 90);
    function noise(a) {
      var d = simg.data; for (var i = 0; i < d.length; i += 4) { var v = Math.random() * 255; d[i] = v * .8; d[i + 1] = v * .88; d[i + 2] = v; d[i + 3] = 255; }
      sg.putImageData(simg, 0, 0); stc.style.opacity = a;
    }
    s.staticUntil = performance.now() + (REDUCED ? 0 : 650);
    setTimeout(function () { if (st === s) root.classList.add('live'); }, REDUCED ? 30 : 380);
    setTimeout(function () { try { q('.hb-x').focus({ preventScroll: true }); } catch (e) {} }, 60);

    /* loop */
    var _v = new T.Vector3(), last = performance.now();
    function frame(now) {
      if (!s.run) return;
      s.raf = requestAnimationFrame(frame);
      var dt = Math.min(.05, (now - last) / 1000); last = now;
      var t = (now - s.t0) / 1000, tm = REDUCED ? t * .25 : t;
      /* static while connecting / disconnecting */
      if (now < s.staticUntil || s.closing) {
        var left = s.closing ? 1 - Math.max(0, (s.closeAt - now) / 420) : Math.max(0, (s.staticUntil - now) / 650);
        noise(s.closing ? Math.min(.9, left * 1.1) : (.25 + .55 * left) * (Math.random() > .25 ? 1 : .4));
      } else if (stc.style.opacity !== '0') stc.style.opacity = '0';
      bgU.uT.value = tm; starU.uT.value = tm;
      /* drift + parallax */
      s.cx += (s.mx - s.cx) * Math.min(1, dt * 2.2); s.cy += (s.my - s.cy) * Math.min(1, dt * 2.2);
      C.position.x = s.cx * 1.2 + Math.sin(tm * .05) * .6; C.position.y = -s.cy * .8 + Math.cos(tm * .04) * .4;
      C.lookAt(Math.sin(tm * .05) * .3, Math.cos(tm * .04) * .2, -40);
      C.rotation.z += Math.sin(tm * .03) * .015;
      bgU.uOff.value.set(s.cx, -s.cy);
      layers[0].rotation.z = tm * .002;
      /* shoot stars */
      items.forEach(function (it, i) {
        var target = (s.hov === i || s.lb === i) ? 1 : 0; it.k += (target - it.k) * Math.min(1, dt * 6);
        var tw = REDUCED ? 1 : .86 + .14 * Math.sin(tm * 1.7 + it.ph) + .06 * Math.sin(tm * 5.3 + it.ph * 3.);
        it.m.position.set(it.wx, it.wy, Z);
        it.m.scale.setScalar(it.base * (tw + it.k * 1.1));
        it.m.material.rotation = it.k * .35 + Math.sin(tm * .2 + it.ph) * .05;
        it.m.material.opacity = .82 + it.k * .18;
        _v.set(it.wx, it.wy, Z).project(C);
        it.sx = (_v.x + 1) / 2 * innerWidth; it.sy = (1 - _v.y) / 2 * innerHeight;
        it.b.style.left = it.sx + 'px'; it.b.style.top = it.sy + 'px';
      });
      /* preview follows its star and flips through the shoot */
      if (s.hov >= 0 && s.lb < 0) {
        var it = items[s.hov]; placePrev(it);
        if (it.frames.length > 1) {
          s.cycleT += dt;
          if (s.cycleT > 1.15) { s.cycleT = 0; s.cycle = (s.cycle + 1) % it.frames.length; pImg.style.opacity = 0; (function (src) { setTimeout(function () { pImg.src = src; pImg.style.opacity = 1; }, 180); })(it.frames[s.cycle]); }
        }
      }
      R.render(S, C);
    }
    s.raf = requestAnimationFrame(frame);
    s.dispose = function () {
      s.run = false; cancelAnimationFrame(s.raf); s.off.forEach(function (f) { f(); });
      S.traverse(function (o) { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } });
      R.dispose(); try { R.forceContextLoss(); } catch (e) {}
      root.remove();
    };
    if (opts.onOpen) opts.onOpen();
  }

  /* ---------- close ---------- */
  function close() {
    var s = st; if (!s || s.closing) return;
    s.closing = true; s.closeAt = performance.now() + (REDUCED ? 0 : 420);
    s.root.classList.remove('live');
    setTimeout(function () {
      s.dispose(); st = null;
      try { s.lastFocus && s.lastFocus.focus && s.lastFocus.focus({ preventScroll: true }); } catch (e) {}
      if (s.opts.onClose) s.opts.onClose();
    }, REDUCED ? 60 : 460);
  }

  W.RWHubble = { open: open, close: close, isOpen: function () { return !!st; } };
})();
