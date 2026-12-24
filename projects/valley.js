/* global window, document, Image */
/*
  Paints the valley in stages. Two textures do the work: the finished painting, and a picture whose
  red, green and blue say where the lanes, trees and water are. The shader lets each one soak in.
*/
(function () {
  const { scene, clamp, ramp, queue } = window.HookeStory;
  const folder = "/assets/projects/valley/";
  const RATIO = 1.6;

  // Where the camera rests: x and y across the painting from its top left, and how close it is.
  const views = [
    { at: 0, x: .60, y: .56, z: 1.75 },
    { at: .11, x: .56, y: .53, z: 1.35 },
    { at: .225, x: .50, y: .5, z: 1.02 },
    { at: .375, x: .60, y: .46, z: 1.4 },
    { at: .42, x: .36, y: .5, z: 2 },
    { at: .525, x: .31, y: .56, z: 2.15 },
    { at: .57, x: .56, y: .46, z: 2.3 },
    { at: .675, x: .66, y: .68, z: 2.1 },
    { at: .72, x: .5, y: .42, z: 2.5 },
    { at: .815, x: .5, y: .4, z: 2.25 },
    { at: .94, x: .5, y: .5, z: 1 },
    { at: 1, x: .5, y: .5, z: 1 }
  ];
  const whole = { x: .5, y: .5, z: 1 };

  const vertex = "attribute vec2 p; varying vec2 v; void main(){ v = p * .5 + .5; v.y = 1. - v.y; gl_Position = vec4(p, 0., 1.); }";
  const fragment = `
    precision highp float;
    varying vec2 v;
    uniform sampler2D paint, layers, ground;
    uniform vec2 centre, spread, size;
    uniform float fields, trees, water, lanes, paper, tall, time;
    float hash(vec2 q){ q = fract(q * vec2(123.34, 456.21)); q += dot(q, q + 45.32); return fract(q.x * q.y); }
    float noise(vec2 q){ vec2 i = floor(q), f = fract(q); f = f * f * (3. - 2. * f);
      return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + vec2(1., 1.)), f.x), f.y); }
    float cloud(vec2 q){ return noise(q) * .55 + noise(q * 2.3 + 7.) * .28 + noise(q * 5.1 + 3.) * .17; }
    // How far a wash has soaked in here. The wet front is a touch darker, as it is on paper.
    vec2 soak(float amount, vec2 q){ float n = cloud(q); float s = smoothstep(n - .1, n + .1, amount * 1.3 - .15); return vec2(s, s * (1. - s) * 4.); }
    void main(){
      vec2 uv = centre + (v - .5) * spread;
      vec3 sheet = vec3(.953, .945, .886);
      vec4 full = texture2D(paint, uv);
      vec3 where = texture2D(layers, uv).rgb;
      float relief = texture2D(ground, uv).r - .588;
      vec3 col = sheet + relief * vec3(.92, .84, .86) - vec3(.075, .06, .10);
      // The river is there from the start as a faint pencil line, to show which way the valley runs.
      col = mix(col, vec3(.42, .46, .42), where.b * .55);
      vec2 q = uv * vec2(1.6, 1.) * 5.;
      float clear = (1. - max(where.g, max(where.b, where.r)));
      vec2 f = soak(fields, q), t = soak(trees, q * 1.4 + 11.), w = soak(water, vec2(uv.y * 5., 2.)), l = soak(lanes, q * 1.2 + 31.);
      float done = clamp(f.x * clear + t.x * where.g + w.x * where.b + l.x * where.r, 0., 1.);
      float wet = f.y * clear + t.y * where.g + w.y * where.b;
      col = mix(col, full.rgb, done) * (1. - .12 * wet);
      // Slow cloud shadows
      col *= 1. - .1 * smoothstep(.5, .75, cloud(uv * vec2(3.2, 4.) + vec2(time * .012, time * .004))) * done;
      // The painting breaks off into bare paper behind the words.
      vec2 r = v * size;
      float grain = (cloud(r * 6.) - .5) * .2 + (noise(r * 60.) - .5) * .03;
      float edge = mix(v.x - .36, .60 - v.y * -1. - 1.0, tall);
      float sheetHere = 1. - smoothstep(-.03, .07, edge + grain);
      float out_ = 1. - step(0., uv.x) * step(uv.x, 1.) * step(0., uv.y) * step(uv.y, 1.);
      col = mix(col, sheet, max(sheetHere * paper, out_));
      gl_FragColor = vec4(col, 1.);
    }`;

  let gl, at = {}, ready = 0, canvas, stage, title, size = { w: 0, h: 0 };
  const load = src => new Promise((done, fail) => { const i = new Image(); i.onload = () => done(i); i.onerror = fail; i.src = src; });

  function shader(type, source) {
    const s = gl.createShader(type);
    gl.shaderSource(s, source);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  }
  function start() {
    gl = canvas.getContext("webgl", { antialias: false, powerPreference: "low-power" });
    if (!gl) return false;
    const program = gl.createProgram();
    gl.attachShader(program, shader(gl.VERTEX_SHADER, vertex));
    gl.attachShader(program, shader(gl.FRAGMENT_SHADER, fragment));
    gl.linkProgram(program);
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const p = gl.getAttribLocation(program, "p");
    gl.enableVertexAttribArray(p);
    gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
    ["centre", "spread", "size", "fields", "trees", "water", "lanes", "paper", "tall", "time"].forEach(n => { at[n] = gl.getUniformLocation(program, n); });
    ["paint", "layers", "ground"].forEach((n, i) => gl.uniform1i(gl.getUniformLocation(program, n), i));
    return true;
  }
  function texture(slot, image) {
    gl.activeTexture(gl.TEXTURE0 + slot);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
  }

  function camera(p) {
    let i = views.findIndex(q => q.at >= p);
    if (i < 1) i = i === 0 ? 1 : views.length - 1;
    const a = views[i - 1], b = views[i];
    const t = ramp(p, a.at, b.at);
    return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z * Math.pow(b.z / a.z, t) };
  }

  scene("valley", {
    live: true,
    setup(el) {
      stage = el.querySelector(".scene__stage");
      canvas = el.querySelector("canvas");
      title = el.querySelector(".valley__title");
      const fit = () => {
        const dpr = Math.min(window.devicePixelRatio || 1, window.innerWidth < 741 ? 2 : 1.5);
        size = { w: stage.clientWidth, h: stage.clientHeight };
        canvas.width = Math.round(size.w * dpr);
        canvas.height = Math.round(size.h * dpr);
        if (gl) gl.viewport(0, 0, canvas.width, canvas.height);
        queue();
      };
      try { if (!start()) return; } catch (problem) { gl = null; return; }
      fit();
      new window.ResizeObserver(fit).observe(stage);
      canvas.addEventListener("webglcontextlost", () => { ready = 0; el.classList.remove("is-painting"); });
      const sharp = size.w * Math.min(window.devicePixelRatio || 1, 2) > 900 && gl.getParameter(gl.MAX_TEXTURE_SIZE) >= 3200;
      Promise.all([load(folder + (sharp ? "valley.webp" : "valley-1600.webp")), load(folder + "layers.webp"), load(folder + "ground.webp")]).then(images => {
        images.forEach((image, i) => texture(i, image));
        ready = 1;
        el.classList.add("is-painting");
        queue();
      }).catch(() => {});
    },
    draw(p, { now, still }) {
      const gone = ramp(p, .045, .085);
      title.style.setProperty("--gone", gone.toFixed(3));
      title.hidden = gone >= 1;
      if (!ready) return;
      const view = still ? whole : camera(p);
      const tall = size.w < 741 || size.w / size.h < .8;
      // Paper takes the left of a wide screen and the top of a tall one, so the subject moves over to suit.
      const paper = 1 - ramp(p, .83, .92);
      const zoom = tall ? 1 + (view.z - 1) * .45 : view.z;
      const shape = size.w / size.h;
      const span = shape > RATIO ? { x: 1 / zoom, y: RATIO / shape / zoom } : { x: shape / RATIO / zoom, y: 1 / zoom };
      const shift = tall ? { x: 0, y: -.2 * paper * (p < .1 ? -1 : 1) } : { x: -.17 * paper, y: 0 };
      const x = clamp(view.x + shift.x * span.x, span.x * (.5 - .36 * (tall ? 0 : paper)), 1 - span.x / 2);
      const y = clamp(view.y + shift.y * span.y, span.y * (.5 - .3 * (tall ? paper : 0)), 1 - span.y / 2);
      const drained = 1 - ramp(p, .07, .125);
      gl.uniform2f(at.centre, x, y);
      gl.uniform2f(at.spread, span.x, span.y);
      gl.uniform2f(at.size, shape, 1);
      gl.uniform1f(at.fields, Math.max(drained, ramp(p, .225, .30)));
      gl.uniform1f(at.trees, Math.max(drained, ramp(p, .375, .455)));
      gl.uniform1f(at.water, Math.max(drained, ramp(p, .525, .62)));
      gl.uniform1f(at.lanes, Math.max(drained, ramp(p, .675, .745)));
      gl.uniform1f(at.paper, paper);
      gl.uniform1f(at.tall, tall ? 1 : 0);
      gl.uniform1f(at.time, still ? 0 : now / 1000);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
  });

  // One drop, from the top of the river to the bottom of the painting. The painting slides so that the drop stays in view.
  scene("river", {
    setup(el) {
      el.pan = el.querySelector(".river__pan");
      el.line = el.querySelector(".river__line");
      el.drop = el.querySelector(".river__drop");
      el.long = el.line.getTotalLength();
      el.stage = el.querySelector(".scene__stage");
    },
    draw(p, { el }) {
      const w = el.stage.clientWidth, h = el.stage.clientHeight;
      const tall = w < 741 || w / h < .8;
      const wide = Math.max(w * 2.3, h * RATIO * (tall ? 2.3 : 1.55));
      const run = .02 + .98 * ramp(p, .04, .94) * .35 + .98 * clamp((p - .04) / .9) * .65;
      const at = el.line.getPointAtLength(el.long * run);
      const x = at.x / 1600 * wide, y = at.y / 1000 * wide / RATIO;
      const left = clamp(w * (tall ? .5 : .68) - x, w - wide, 0);
      const top = clamp(h * (tall ? .66 : .54) - y, h - wide / RATIO, tall ? 0 : 69);
      el.pan.style.setProperty("--wide", `${wide.toFixed(0)}px`);
      el.pan.style.setProperty("--run", run.toFixed(4));
      el.pan.style.transform = `translate3d(${left.toFixed(1)}px, ${top.toFixed(1)}px, 0)`;
      el.drop.setAttribute("cx", at.x.toFixed(1));
      el.drop.setAttribute("cy", at.y.toFixed(1));
    }
  });
  scene("sea", { draw(p, { el }) { el.style.setProperty("--down", ramp(p, .16, .72).toFixed(3)); } });
})();
