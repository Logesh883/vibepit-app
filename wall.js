// The homepage's story: a pit wall of four screens and a phone in a room, and a camera the page's own
// scrolling moves past them. Drawn by one WebGL2 shader that follows each ray to the screens, and off
// the floor to them again, so there's no 3D library to load. The copy is ordinary page text over it.
// Without WebGL2, on a very slow machine or with reduced motion the page keeps its pictures instead.
(() => {
  const story = document.querySelector(".story"), canvas = document.getElementById("wallView");
  if (!story || !canvas || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const gl = canvas.getContext("webgl2", {antialias: false, alpha: false, powerPreference: "high-performance"});
  if (!gl) return;

  // ---------- the room. A screen: where it is, how far it's turned (yaw) and leans back (tilt), half its size
  const SCREENS = [
    {at: [-2.58, 1.2, .42], yaw: .34, tilt: 0, half: [.8, .5]},
    {at: [-.87, 1.2, 0], yaw: .09, tilt: 0, half: [.8, .5]},
    {at: [.87, 1.2, 0], yaw: -.09, tilt: 0, half: [.8, .5]},
    {at: [2.58, 1.2, .42], yaw: -.34, tilt: 0, half: [.8, .5]},
    {at: [.02, .4, 1.55], yaw: .12, tilt: .2, half: [.17, .368]},
  ];
  const PICS = ["look-*-minimal", "w-ask-*", "w-done-*", "w-plan-*", "w-merge-*", "w-code-*", "phone-ask-*"];
  const SHOWS = [[0, 0], [1, 2], [3, 4], [5, 5], [6, 6]];  // each screen's picture, and the one it changes to
  const LIGHT = {all: [.5, .62, 1], you: [.96, .72, .3], on: [.95, .55, .42], ok: [.3, .85, .58]};
  const F = 2;  // focal length: half the view's height is 1/F at distance 1

  const VERT = `#version 300 es
  void main() { gl_Position = vec4(vec2((gl_VertexID << 1) & 2, gl_VertexID & 2) * 2. - 1., 0., 1.); }`;
  const FRAG = `#version 300 es
  precision highp float; precision highp sampler2DArray;
  uniform vec2 res, shift; uniform vec3 eye, X, Y, Z, ground, accent; uniform float dark, finish, scrim, side;
  uniform vec3 C[5], U[5], V[5], N[5], L[5], W[5]; uniform vec2 H[5]; uniform float lit[5];
  uniform sampler2DArray pics; out vec4 o;
  float box(vec2 p, vec2 h, float r) { vec2 d = abs(p) - h + r; return length(max(d, 0.)) + min(max(d.x, d.y), 0.) - r; }
  float room(vec3 from, vec3 ray) {  // the light the screens throw on the wall behind them
    float t = (-1.5 - from.z) / min(ray.z, -1e-3); vec3 p = from + ray * t; float s = 0.;
    for (int i = 0; i < 4; i++) { vec2 d = (p.xy - C[i].xy - vec2(0., .2)) / vec2(1.2, .8); s += exp(-dot(d, d) * 1.4); }
    return s * smoothstep(0., 1., p.y);
  }
  float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  vec2 place(int i, vec3 from, vec3 ray, out float t) {
    float d = dot(ray, N[i]); t = dot(C[i] - from, N[i]) / (abs(d) < 1e-4 ? -1e-4 : d);
    vec3 p = from + ray * t - C[i]; return vec2(dot(p, U[i]), dot(p, V[i]));
  }
  // what a screen shows at uv: its picture, or while it changes the next one behind a chevron with the flag on its edge
  vec3 shows(int i, vec2 uv, float blur) {
    vec3 a = blur < 0. ? texture(pics, vec3(uv, W[i].x)).rgb : textureLod(pics, vec3(uv, W[i].x), blur).rgb;
    vec3 b = blur < 0. ? texture(pics, vec3(uv, W[i].y)).rgb : textureLod(pics, vec3(uv, W[i].y), blur).rgb;
    float w = W[i].z, e = uv.x + .18 * abs(uv.y * 2. - 1.) - w * 1.42, k = fwidth(e) + 1e-4;
    vec2 cell = floor(vec2((e) / .035, uv.y / .056)); float flag = mod(cell.x + cell.y, 2.);
    vec3 c = mix(a, b, 1. - smoothstep(-k, k, e));
    float band = smoothstep(-k, k, e) * (1. - smoothstep(-k, k, e - .14)) * step(.001, w) * step(w, .999);
    return mix(c, mix(vec3(.06, .065, .08), vec3(.95), flag), band);
  }
  void main() {
    vec2 q = (gl_FragCoord.xy * 2. - res) / res.y - shift * vec2(res.x / res.y, 1.);
    vec3 ray = normalize(X * q.x + Y * q.y + Z * ${F.toFixed(1)}); float grain = hash(gl_FragCoord.xy);
    vec3 col = ground;
    // the room behind: light the screens throw back on it
    vec3 glow = dark > .5 ? accent * .2 : vec3(.09); col += glow * room(eye, ray);
    // the floor
    float tf = -eye.y / min(ray.y, -1e-4);
    if (ray.y < 0. && eye.z + ray.z * tf > -1.5) {
      vec3 p = eye + ray * tf; float far = exp(-max(tf - 2.5, 0.) * .2); vec3 up = vec3(ray.x, -ray.y, ray.z);
      vec3 fl = ground; float glance = pow(1. - abs(ray.y), 3.), mirror = dark > .5 ? mix(.3, .8, glance) : mix(.12, .46, glance);
      if (ray.z < 0.) fl += glow * room(p, up) * mirror * .8;
      for (int i = 0; i < 5; i++) {
        float t; vec2 s = place(i, p, up, t);
        float soft = .012 + max(t, 0.) * .085, on = t > 0. ? smoothstep(soft, -soft, box(s, H[i], .04)) : 0.;
        vec2 uv = clamp(s / H[i] * .5 + .5, 0., 1.); uv.y = 1. - uv.y; float lod = log2(max(soft / H[i].x * 520., 1.)), wob = (grain - .5) * soft / H[i].x;
        vec3 r = shows(i, uv + vec2(wob, 0.), lod) * .34 + shows(i, uv + vec2(.6 * soft, .5 * soft), lod) * .33 + shows(i, uv - vec2(.6 * soft, .5 * soft), lod) * .33;
        fl = mix(fl, dark > .5 ? ground + r * lit[i] * 1.5 : mix(ground, r, .8), on * mirror);
        if (i < 4) {
          vec2 b = s - vec2(0., -H[i].y - .085); float g = length(vec2(max(abs(b.x) - .16, 0.), b.y));  // its light, long on the floor
          if (t > 0.) fl += (dark > .5 ? 1. : .0) * L[i] * mirror * (.9 * exp(-g * g / (soft * soft * 1.6)) + .1 * exp(-g * 5.));
          if (dark < .5 && t > 0.) fl = mix(fl, L[i], mirror * 1.1 * exp(-g * g / (soft * soft * 1.6)));
          vec3 lp = C[i] - vec3(0., H[i].y + .085, 0.) - p; fl += (dark > .5 ? .035 : 0.) * L[i] / (dot(lp, lp) + .22);
          vec2 sh = p.xz - C[i].xz; if (dark < .5) fl *= 1. - .1 * exp(-dot(sh * vec2(.9, 2.2), sh * vec2(.9, 2.2)));
        } else { vec2 sh = p.xz - C[i].xz + vec2(0., .04); fl *= 1. - (dark > .5 ? .6 : .28) * exp(-dot(sh * vec2(5., 11.), sh * vec2(5., 11.))); }
      }
      // the finish line, painted across the floor
      vec2 g = p.xz / .2, w = max(fwidth(g), 1e-4), tri = abs(fract(g * .5) - .5) * 2. - .5; vec2 sq = clamp(tri * 2. / w, -1., 1.);
      float line = smoothstep(-.01, .01, p.z - .62) * smoothstep(.01, -.01, p.z - 1.22), chk = .5 + .5 * sq.x * sq.y;
      chk = mix(chk, .5, smoothstep(.6, 1.6, max(w.x, w.y)));
      fl = mix(fl, dark > .5 ? fl + vec3(.52, .53, .58) * chk : mix(fl, vec3(.1, .11, .15), chk), line * finish * smoothstep(5.6, 2.2, abs(p.x)));
      col = mix(ground + (col - ground) * .0, fl, far);
    }
    // the screens, the phone last: it stands in front
    for (int k = 0; k < 5; k++) {
      int i = k == 0 ? 0 : k == 1 ? 3 : k == 2 ? 1 : k == 3 ? 2 : 4;
      float t; vec2 s = place(i, eye, ray, t); bool phone = i == 4;
      float px = max(t, .01) * 2. / (${F.toFixed(1)} * res.y), rim = phone ? .013 : .02, r = phone ? .05 : .034;
      vec2 uv = s / H[i] * .5 + .5; uv.y = 1. - uv.y; vec3 pic = shows(i, clamp(uv, 0., 1.), -1.);
      if (t < 0. || t > tf && ray.y < 0.) continue;
      // its sides: the outline followed a little way back
      vec2 step2 = vec2(dot(ray, U[i]), dot(ray, V[i])) / max(-dot(ray, N[i]), .05) * (phone ? .028 : .045); float side = 1.;
      for (int j = 1; j < 6; j++) side = min(side, box(s + step2 * float(j) * .2, H[i] + rim, r + rim));
      vec3 metal = dark > .5 ? (.2 + .8 * lit[i]) * mix(vec3(.07, .075, .09), vec3(.3, .32, .38), smoothstep(-1., 1.2, s.y / H[i].y)) : mix(vec3(.55, .57, .62), vec3(.86, .87, .9), smoothstep(-1., 1., s.y / H[i].y));
      col = mix(col, metal, smoothstep(.6, -.6, side / px));
      float body = box(s, H[i] + rim, r + rim), glass = box(s, H[i], r);
      vec3 bezel = vec3(.024, .026, .032) + smoothstep(.006, 0., abs(body + .003)) * (dark > .5 ? .34 : .32) * (dark > .5 ? .25 + .75 * lit[i] : 1.) * smoothstep(-1.3, 1., s.y / H[i].y);
      col = mix(col, bezel, smoothstep(.6, -.6, body / px));
      // the glass: its picture, a little of the room on it
      vec3 bounce = reflect(ray, N[i]); float shine = smoothstep(.25, .9, bounce.y + bounce.x * .5 + .12) * .05;
      col = mix(col, pic * lit[i] + shine * dark, smoothstep(.6, -.6, glass / px));
      if (!phone) {
        vec2 b = s - vec2(0., -H[i].y - .085); float d = length(vec2(max(abs(b.x) - .16, 0.), b.y)) - .009;
        col += dark * L[i] * (.42 * exp(-max(d, 0.) * 26.) + .1 * exp(-max(d, 0.) * 6.)) * smoothstep(-.0, .02, body);
        col = mix(col, dark > .5 ? mix(L[i], vec3(1.), .35) : L[i] * .82, smoothstep(.8, -.8, d / px));
      }
    }
    // it ends in the page's own colour at the bottom, and under the text on a narrow screen
    vec2 at = gl_FragCoord.xy / res; float y = at.y, text = side > 0. ? at.x : 1. - at.x;
    col = mix(col, ground, abs(side) * smoothstep(.405, .345, text)); col = mix(col, ground, max(smoothstep(.07, 0., y), scrim * smoothstep(.52, .4, y)));
    o = vec4(col + (grain - .5) / 160., 1.);
  }`;

  // ---------- setting up
  function shader(type, text) { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); return s; }
  const prog = gl.createProgram(), parts = [shader(gl.VERTEX_SHADER, VERT), shader(gl.FRAGMENT_SHADER, FRAG)];
  parts.forEach((s) => gl.attachShader(prog, s)); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { if (!gl.isContextLost()) console.warn("The wall can't be drawn here:", parts.map((s) => gl.getShaderInfoLog(s)).join("")); return; }
  gl.useProgram(prog); gl.bindVertexArray(gl.createVertexArray());
  const at = {}, u = (n) => (at[n] ??= gl.getUniformLocation(prog, n));
  const small = Math.min(innerWidth, innerHeight) < 600, TW = small ? 1024 : 1600, TH = small ? 640 : 1000;
  const tone = () => (document.documentElement.dataset.theme === "light" ? "light" : "dark");
  const aniso = gl.getExtension("EXT_texture_filter_anisotropic"), sets = {};
  function load(t) {  // the seven pictures of a theme, kept once they've come
    return (sets[t] ??= (async () => {
      const pics = await Promise.all(PICS.map(async (n) => { const i = new Image(); i.src = `img/${n.replace("*", t)}.webp`; await i.decode(); return i; }));
      const tex = gl.createTexture(), c = Object.assign(document.createElement("canvas"), {width: TW, height: TH}), g = c.getContext("2d");
      g.imageSmoothingQuality = "high";
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, tex); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, Math.floor(Math.log2(TW)) + 1, gl.RGBA8, TW, TH, PICS.length);
      pics.forEach((p, i) => { g.drawImage(p, 0, 0, TW, TH); gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, TW, TH, 1, gl.RGBA, gl.UNSIGNED_BYTE, c); });
      gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
      gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, w, gl.CLAMP_TO_EDGE);
      if (aniso) gl.texParameterf(gl.TEXTURE_2D_ARRAY, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8);
      return tex;
    })());
  }

  // ---------- vectors, and where the camera stands for each part of the story
  const add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm = (a) => a.map((v) => v / Math.hypot(...a));
  const mix = (a, b, t) => (Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * t) : a + (b - a) * t), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ease = (t) => t * t * t * (t * (t * 6 - 15) + 10);
  for (const s of SCREENS) {
    const cy = Math.cos(s.yaw), sy = Math.sin(s.yaw), ct = Math.cos(s.tilt), st = Math.sin(s.tilt);
    s.n = [sy * ct, st, cy * ct]; s.u = [cy, 0, -sy]; s.v = cross(s.n, s.u);
  }
  function views(aspect, vh) {
    const narrow = aspect < .95, near = (i, side) => {  // before one screen, a little from the side
      const s = SCREENS[i], top = 73, room = copies[i].offsetTop - top;  // (narrow: between the bar and the text)
      const wide = narrow ? .93 : .56, tall = narrow ? Math.min(.42, (room - 44) / vh) : .74;
      const d = Math.max(F * s.half[0] / (aspect * wide), F * s.half[1] / tall);
      const x = narrow ? 0 : side * clamp(1 - F * s.half[0] / (d * aspect) - .03, .3, .5);
      return {eye: add(add(add(s.at, s.n, d), s.u, narrow ? 0 : -side * d * .13), s.v, d * .03), look: s.at, shift: [x, narrow ? 1 - (top + room / 2 - 8) * 2 / vh : -.03], scrim: narrow ? 1 : 0, side: narrow ? 0 : side};
    };
    const back = narrow ? 7.4 : clamp(7.9 / aspect, 4.1, 6.8);
    const under = (c, up, dist) => Math.min(narrow ? -.34 : -.3, 1 - (c.offsetTop + c.offsetHeight + 26) * 2 / vh - up * F / dist);  // the wall starts below the text
    return [
      {eye: [0, 1.18, back], look: [0, 1.1, 0], shift: [0, under(copies[0], .62, back)], scrim: 0, side: 0},
      near(1, 1), near(2, -1), near(3, 1), near(4, narrow ? 0 : 1),
      {eye: [narrow ? -.4 : -1.1, 1.75, back * 1.04], look: [0, .95, 0], shift: [0, under(copies[5], .68, back * 1.04)], scrim: 0, side: 0},
    ];
  }

  // ---------- the story's state: how far the page is, what's been answered
  const beats = [...story.querySelectorAll(".beat")], copies = beats.map((b) => b.querySelector(".copy"));
  const pressed = {}, wipe = [0, 0, 0, 0, 0], light = [LIGHT.all, LIGHT.you, LIGHT.you, LIGHT.on, LIGHT.ok].map((c) => [...c]);
  let where = 0, goal = 0, held = [], tex = null, mouse = [0, 0], lean = [0, 0], raf = 0, last = 0, scale = 1, slow = 0, seen = true, W = 0, H = 0, VW = [], ground = [0, 0, 0], accent = [0, 0, 0];
  function measure() {  // which part of the story the page is at: held while a part's text stands, moving as it leaves
    const vh = innerHeight; goal = 0; held = [];
    beats.forEach((b, i) => {
      const r = b.getBoundingClientRect(), hold = r.height - vh, gone = clamp(-(r.top + hold) / vh);
      held[i] = hold > 1 ? clamp(-r.top / hold) : r.top <= 0 ? 1 : 0;
      if (i < beats.length - 1) goal += ease(clamp((gone - .06) / .86));
      const out = i < beats.length - 1 ? 1 - clamp((gone - .04) / .26) : 1, into = i ? 1 - clamp((r.top / vh - .1) / .45) : 1;
      copies[i].style.opacity = Math.min(out, into);
    });
  }
  const changed = (i) => pressed[i] || goal > i + .5 || held[i] > .5;
  function size() {
    const r = canvas.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 1.75) * scale; W = Math.round(r.width * d); H = Math.round(r.height * d);
    canvas.width = W; canvas.height = H; gl.viewport(0, 0, W, H); VW = views(r.width / r.height, innerHeight);
  }
  function colours() {
    const c = getComputedStyle(document.documentElement), hex = (n) => [1, 3, 5].map((i) => parseInt(c.getPropertyValue(n).trim().slice(i, i + 2), 16) / 255);
    ground = hex("--ground"); accent = hex("--accent");
  }
  function draw(now) {
    raf = 0; if (!tex || !seen) { last = 0; return; }
    const ms = last ? Math.min(now - last, 100) : 16, k = 1 - Math.exp(-ms / 110); last = now;
    let busy = false; const to = (a, b, by) => { const n = a + (b - a) * by; if (Math.abs(b - n) > 4e-4) { busy = true; return n; } return b; };
    where = to(where, goal, k); lean = lean.map((v, i) => to(v, mouse[i], k * .5));
    for (const i of [1, 2]) { const t = changed(i) ? 1 : 0; if (wipe[i] !== t) { wipe[i] = clamp(wipe[i] + Math.sign(t - wipe[i]) * ms / 1000); busy = true; } }
    [LIGHT.all, wipe[1] > .8 ? LIGHT.ok : LIGHT.you, wipe[2] > .8 ? LIGHT.ok : LIGHT.you, where > 3.7 ? LIGHT.ok : LIGHT.on].forEach((c, i) => { light[i] = light[i].map((v, j) => to(v, c[j], k * .7)); });
    const i = Math.min(Math.floor(where), VW.length - 2), t = where - i, a = VW[i], b = VW[i + 1], arc = Math.sin(Math.PI * t);
    let eye = mix(a.eye, b.eye, t); const look = mix(a.look, b.look, t), shift = mix(a.shift, b.shift, t);
    if (i > 0 && i < 4) eye = add(eye, [0, .05, .75], arc);  // it steps back as it goes from one to the next
    const free = where < 1 ? 1 - where : where > 4 ? where - 4 : .12; eye = add(eye, [lean[0] * .32 * free, lean[1] * .12 * free, 0]);
    const z = norm(sub(look, eye)), x = norm(cross(z, [0, 1, 0])), y = cross(x, z);
    gl.uniform2f(u("res"), W, H); gl.uniform2fv(u("shift"), shift); gl.uniform3fv(u("eye"), eye); gl.uniform3fv(u("X"), x); gl.uniform3fv(u("Y"), y); gl.uniform3fv(u("Z"), z);
    gl.uniform3fv(u("ground"), ground); gl.uniform3fv(u("accent"), accent); gl.uniform1f(u("dark"), tone() === "dark" ? 1 : 0); gl.uniform1f(u("finish"), .3 * clamp(1 - where) + clamp(where - 4)); gl.uniform1f(u("scrim"), mix(a.scrim, b.scrim, t)); gl.uniform1f(u("side"), mix(a.side, b.side, t));
    const each = (n, f) => gl.uniform3fv(u(n), SCREENS.flatMap(f));
    each("C", (s) => s.at); each("U", (s) => s.u); each("V", (s) => s.v); each("N", (s) => s.n); each("L", (s, j) => light[j]); each("W", (s, j) => [...SHOWS[j], ease(wipe[j])]);
    gl.uniform2fv(u("H"), SCREENS.flatMap((s) => s.half));
    const near = clamp(where) * clamp(5 - where);  // up close the others step back
    gl.uniform1fv(u("lit"), SCREENS.map((s, j) => { const mine = clamp(1.25 - Math.abs(where - j)); return tone() === "dark" ? mix(1, .12 + .88 * mine, near) : mix(1, .8 + .2 * mine, near); }));
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, tex); gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (busy) {  // too slow for this machine: fewer pixels, and in the end the pictures
      slow = ms > 34 ? slow + 1 : Math.max(0, slow - 1);
      if (slow > 14) { slow = 0; if (scale > .5) { scale *= .75; size(); } else if (ms > 90) { lost = true; quit(); return; } }
      raf = requestAnimationFrame(draw);
    } else last = 0;
    marks();
  }
  const wake = () => { if (!raf) raf = requestAnimationFrame(draw); };
  let on = false, lost = false; const fits = () => innerHeight >= 480;  // a phone on its side has no room for it
  function quit() { on = false; tex = null; story.classList.remove("live"); copies.forEach((c) => { c.style.opacity = ""; }); }
  function marks() {  // the buttons in the text say what's happened on their screen
    story.querySelectorAll("[data-answer]").forEach((b) => { const i = +b.dataset.answer, done = changed(i); if (b.classList.contains("done") !== done) { b.classList.toggle("done", done); b.textContent = done ? b.dataset.after : b.dataset.before; b.setAttribute("aria-pressed", done); } });
  }
  async function begin() {
    if (lost || !fits()) return;
    const t = tone(); let set;
    try { set = await load(t); } catch (e) { return; }  // a picture didn't come: the page keeps its own
    if (t !== tone() || !fits()) return;
    colours(); tex = set;
    if (!on) { on = true; story.classList.add("live"); size(); measure(); where = goal; }
    wake();
  }
  story.addEventListener("click", (e) => { const b = e.target.closest("[data-answer]"); if (b) { pressed[b.dataset.answer] = true; wake(); } });
  addEventListener("scroll", () => { if (on) { measure(); wake(); } }, {passive: true});
  addEventListener("resize", () => { if (on && !fits()) quit(); else if (on) { size(); measure(); wake(); } else if (!lost) begin(); });
  document.fonts?.ready.then(() => { if (on) { size(); wake(); } });
  if (matchMedia("(hover: hover)").matches) story.addEventListener("pointermove", (e) => { mouse = [e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2]; if (on) wake(); });
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen && on) wake(); }).observe(story);
  new MutationObserver(begin).observe(document.documentElement, {attributeFilter: ["data-theme"]});
  matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change", (e) => { if (e.matches) { lost = true; quit(); } });
  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); lost = true; quit(); });
  begin();
})();
