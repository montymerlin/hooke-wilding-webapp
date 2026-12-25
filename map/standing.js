// Everything that stands on the land: measured trees, hedges and roofs, drawn as simple solid shapes.
// Positions and heights come from the laser survey, packed into two small pictures and read back as numbers.
class Standing {
  constructor({ box, info, trees, roofs, exaggeration, phone }) {
    Object.assign(this, { off: false, id: "standing", type: "custom", renderingMode: "3d", info, ex: exaggeration, phone });
    const my = (la) => .5 - Math.log(Math.tan(Math.PI / 4 + la * Math.PI / 360)) / (2 * Math.PI);
    const [w, s, e, n] = box; // the sheet they stand on
    this.x0 = (w + 180) / 360; this.y0 = my(n); this.span = (e - w) / 360; this.side = 4000; // metres
    this.data = { trees, roofs };
    this.now = { grow: 0, roof: 1, sat: 0, tall: 0 }; this.aim = { grow: 1, roof: 1, sat: 0, tall: 0 };
  }
  set(aim, quick) { Object.assign(this.aim, aim); if (quick) Object.assign(this.now, aim); this.map?.triggerRepaint(); }

  onAdd(map, gl) { this.map = map; try { this.build(gl); } catch (e) { this.off = true; console.warn("The map carries on without its standing trees.", e); } }
  build(gl) {
    const shared = `#version 300 es
      precision highp float;
      uniform mat4 uM; uniform float uEx, uSide, uSat, uTall; uniform vec3 uGrow; out vec3 vC; out float vFog;
      float two(vec2 b) { return (b.x * 256. + b.y); }
      const vec3 sun = vec3(-.56, -.56, .61);`;
    const frag = `#version 300 es
      precision mediump float; in vec3 vC; in float vFog; out vec4 o; void main() { o = vec4(mix(vC, vec3(.969, .965, .933), vFog), 1.); }`;
    const make = (vs) => {
      const p = gl.createProgram();
      for (const [t, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, frag]]) {
        const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s);
      }
      ["p", "a", "b", "c", "d"].forEach((n, i) => gl.bindAttribLocation(p, i, n)); gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
      const u = {}; ["uM", "uEx", "uSide", "uSat", "uTall", "uGrow"].forEach((n) => u[n] = gl.getUniformLocation(p, n)); return { p, u };
    };
    this.tree = make(`${shared}
      in vec4 p; in vec4 a; in vec4 b; in vec4 c; // shape corner; place; ground height, height, spread; kind and satellite colour
      vec3 ramp(float h, float ev) {
        vec3 k = mix(vec3(.74, .80, .53), vec3(.58, .71, .46), smoothstep(1., 7., h));
        k = mix(k, vec3(.43, .61, .41), smoothstep(6., 15., h)); k = mix(k, vec3(.29, .48, .36), smoothstep(14., 26., h));
        return mix(k, vec3(.25, .42, .34), ev * .62);
      }
      vec3 tall(float h) {
        vec3 k = mix(vec3(.94, .84, .48), vec3(.73, .79, .37), smoothstep(2., 6., h)); k = mix(k, vec3(.38, .65, .40), smoothstep(6., 12., h));
        k = mix(k, vec3(.12, .48, .39), smoothstep(12., 20., h)); return mix(k, vec3(.07, .29, .32), smoothstep(20., 30., h));
      }
      void main() {
        float h = b.z / 6., r = b.w / 20., ev = c.x, id = fract(sin(dot(a, vec4(12.9, 78.2, 37.7, 4.1))) * 43758.5);
        float g = clamp((uGrow.x - id * .35) / .65, 0., 1.); g = g * g * (3. - 2. * g);
        vec2 at = vec2(two(a.xy), two(a.zw)) / 65535. * uSide;
        float t = id * 6.283; mat2 turn = mat2(cos(t), sin(t), -sin(t), cos(t));
        float low = h < 4. ? 0. : .2 * h, up = (p.z + 1.) * .5, wide = mix(1., (1. - up) * 1.35 + .06, ev) * (1. + .13 * sin(p.x * 5. + id * 9.) * (1. - ev));
        vec3 q, n;
        if (p.w > .5) { q = vec3(turn * p.xy * max(.16, r * .09), p.z < 0. ? -2. : h * .5); n = vec3(turn * p.xy, .1); }  // trunk
        else { q = vec3(turn * p.xy * r * wide, mix(low, h, up)); n = normalize(vec3(turn * p.xy / r, p.z / max(.5 * (h - low), .5) + ev * .35 / r)); }
        q *= vec3(g, g, g);
        float light = max(dot(n, sun), 0.);
        vec3 k = ramp(h, ev) * (1. + (fract(id * 17.) - .5) * .14); k = mix(k, clamp(c.yzw / 255. * 1.25 + .02, 0., 1.), uSat); k = mix(k, tall(h), uTall);
        if (p.w > .5) k = vec3(.45, .38, .31);
        vC = k * (.60 + .16 * up + .46 * light) + vec3(1., .96, .86) * .05 * light;
        gl_Position = uM * vec4(at + q.xy, two(b.xy) / 200. * uEx + q.z, 1.);
        vFog = clamp((gl_Position.w - uGrow.y) / uGrow.z, 0., .3); if (g < .02) gl_Position = vec4(2., 2., 2., 1.);
      }`);
    this.roof = make(`${shared}
      in vec4 a; in vec4 b; in vec4 c; // place; ground height, height above it; facing and brightness
      void main() {
        vec2 at = vec2(two(a.xy), two(a.zw)) / 65535. * uSide; float h = two(b.zw) / 200. - 10.;
        vec3 n = normalize((c.xyz - 128.) / 127.); float top = step(128., c.w), br = (c.w - 128. * top) / 120.;
        vec3 k = mix(vec3(.93, .87, .76), mix(vec3(.70, .50, .42), vec3(.88, .69, .57), br), top); k = mix(k, mix(vec3(.80, .77, .71), mix(vec3(.45, .42, .41), vec3(.80, .74, .69), br), top), uSat);
        vC = k * (.70 + .42 * max(dot(n, sun), 0.)); gl_Position = uM * vec4(at, two(b.xy) / 200. * uEx + (h > 0. ? h * uGrow.x : h), 1.);
        vFog = clamp((gl_Position.w - uGrow.y) / uGrow.z, 0., .3);
      }`);

    // a round crown in two levels of detail, each with a three-sided trunk
    const ball = (deep) => {
      const f = (1 + Math.sqrt(5)) / 2, v = [[-1, f, 0], [1, f, 0], [-1, -f, 0], [1, -f, 0], [0, -1, f], [0, 1, f], [0, -1, -f], [0, 1, -f], [f, 0, -1], [f, 0, 1], [-f, 0, -1], [-f, 0, 1]];
      let t = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]].map((q) => q.map((i) => v[i]));
      const unit = (q) => { const l = Math.hypot(...q); return q.map((c) => c / l); }, mid = (q, w) => q.map((c, i) => (c + w[i]) / 2);
      if (deep) t = t.flatMap(([a, b, c]) => [[a, mid(a, b), mid(a, c)], [mid(a, b), b, mid(b, c)], [mid(a, c), mid(b, c), c], [mid(a, b), mid(b, c), mid(a, c)]]);
      const out = t.flat().flatMap((q) => [...unit(q), 0]);
      if (deep) for (let i = 0; i < 3; i++) { const [a, b] = [i, i + 1].map((j) => [Math.cos(j * 2.0944), Math.sin(j * 2.0944)]); out.push(...a, -1, 1, ...b, -1, 1, ...b, 1, 1, ...a, -1, 1, ...b, 1, 1, ...a, 1, 1); }
      return new Float32Array(out);
    };
    const buf = (d) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); return b; };
    const bytes = (p, n) => { const o = new Uint8Array(n * 12); for (let i = 0, j = 0; j < o.length; i++) if (i % 4 < 3) o[j++] = p.d[i]; return o; }; // three data bytes to a pixel
    const inst = buf(bytes(this.data.trees, this.info.n));
    this.mesh = [ball(1), ball(0)].map((m) => { // detailed, simple
      const vao = gl.createVertexArray(); gl.bindVertexArray(vao); buf(m); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 16, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, inst); for (const i of [1, 2, 3]) { gl.enableVertexAttribArray(i); gl.vertexAttribDivisor(i, 1); } return { vao, n: m.length / 4 };
    });
    this.inst = inst; this.roofs = gl.createVertexArray(); gl.bindVertexArray(this.roofs); buf(bytes(this.data.roofs, this.info.roof));
    for (const i of [1, 2, 3]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.UNSIGNED_BYTE, false, 12, (i - 1) * 4); }
    gl.bindVertexArray(null); this.data = null;
    let at = 0; const N = this.info.grid; // squares of land, so that only those in view are drawn
    this.squares = this.info.counts.map((n, i) => { const q = { n, from: at, x: (i % N + .5) / N * this.side, y: ((i / N | 0) + .5) / N * this.side, z: this.info.top[i] }; at += n; return q; }).filter((q) => q.n);
  }

  render(gl, args) {
    const z = this.map.getZoom(), near = Math.min(1, Math.max(0, (z - 13) / .7)), { now, aim } = this;
    let moving = false; for (const k in aim) { const d = aim[k] - now[k]; if (Math.abs(d) > .004) { now[k] += d * .11; moving = true; } else now[k] = aim[k]; }
    if (moving) this.map.triggerRepaint();
    if (!near || this.off) return;
    // sheet metres to screen, worked out in full precision before it reaches the graphics card
    const m = args.defaultProjectionData.mainMatrix, k = this.span / this.side, M = new Float64Array(16), T = [this.x0, this.y0, 0];
    for (let r = 0; r < 4; r++) { M[r] = m[r] * k; M[4 + r] = m[4 + r] * k; M[8 + r] = m[8 + r] * k; M[12 + r] = m[r] * T[0] + m[4 + r] * T[1] + m[12 + r]; }
    const w1 = Math.hypot(M[3], M[7], M[11]) || 1, fog = [2200 * w1, 9000 * w1];
    const use = ({ p, u }, grow) => { gl.useProgram(p); gl.uniformMatrix4fv(u.uM, false, new Float32Array(M)); gl.uniform1f(u.uEx, this.ex); gl.uniform1f(u.uSide, this.side); gl.uniform1f(u.uSat, now.sat); gl.uniform1f(u.uTall, now.tall); gl.uniform3f(u.uGrow, grow, ...fog); };
    gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.enable(gl.DEPTH_TEST); gl.depthMask(true);
    if (now.roof > .01) { use(this.roof, near * now.roof); gl.bindVertexArray(this.roofs); gl.drawArrays(gl.TRIANGLES, 0, this.info.roof); }
    if (now.grow > .01) {
      use(this.tree, near * now.grow); let drawn = 0;
      const p = (x, y, h) => [0, 1, 3].map((r) => M[r] * x + M[4 + r] * y + M[8 + r] * h + M[12 + r]);
      for (const q of this.squares) {
        const [x, y, w] = p(q.x, q.y, q.z * this.ex), d = w / w1, room = 260 * w1; // metres from the eye, roughly
        if (w < -room || Math.abs(x) > Math.abs(w) + room * 2.4 || y > w + room * 2.4 || y < -w - room * 4) continue;
        const close = d < (this.phone ? 420 : 900), mesh = this.mesh[close ? 0 : 1], share = close ? 1 : d < 1800 ? (this.phone ? .7 : 1) : .6, n = Math.ceil(q.n * share);
        gl.bindVertexArray(mesh.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.inst); for (const i of [1, 2, 3]) gl.vertexAttribPointer(i, 4, gl.UNSIGNED_BYTE, false, 12, q.from * 12 + (i - 1) * 4);
        gl.drawArraysInstanced(gl.TRIANGLES, 0, mesh.n, n); drawn += n;
      }
      this.drawn = drawn;
    }
    gl.bindVertexArray(null);
  }
}
