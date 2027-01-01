// Plain WebGL, no libraries. All the morphing happens in the vertex shader.
window.Stage = (canvas, N, shapes) => {
  const gl = canvas.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: 'high-performance' });
  if (!gl) return null;

  const VS = `
  precision highp float;
  attribute vec4 a, b; attribute float ca, cb, str; attribute vec3 rnd;
  uniform float t, time, asp, flow, tunA, tunB, szA, szB, turb, mForce, calm;
  uniform vec3 offA, offB, sclA, sclB, cols[6];
  uniform vec2 rotA, rotB, mouse;
  uniform float amp[6];
  varying vec3 col; varying float al;
  float puff = 1.;
  const float D = 5.0, F = 2.14451; // camera distance, 1/tan(25deg)

  vec3 place(vec4 p, vec3 off, vec3 scl, vec2 r, float tun) {
    vec3 q = p.xyz;
    if (tun > .5) q.z = mod(q.z + flow, ${shapes.TUNNEL}.0) - ${shapes.TUNNEL - 5}.0;
    if (p.w >= 4.) {
      float u = fract(p.w + time*.075 + str*.17);
      q.x += sin(u*7. - time*1.1 + str*2.)*.1*u*calm; q.y = u*2. - 1.; puff = sin(3.14159*u);
    }
    q *= scl;
    float cy = cos(r.x), sy = sin(r.x), cp = cos(r.y), sp = sin(r.y);
    q = vec3(q.x*cy + q.z*sy, q.y, -q.x*sy + q.z*cy);
    q = vec3(q.x, q.y*cp - q.z*sp, q.y*sp + q.z*cp) + off;
    if (p.w >= 0. && p.w < 4.) {
      float u = p.w, k = amp[int(str + .5)];
      if (u >= 2.) { u -= 2.; k = .085 * (.6 + .4*sin(time*1.3 + str)) * calm; }
      float pu = 3.14159*u, w = time*(26. + str*5.);
      q.y += k * (sin(pu)*sin(w) + .45*sin(2.*pu)*sin(w*2. + 1.) + .3*sin(3.*pu)*sin(w*3. + 2.));
    }
    return q;
  }
  vec3 field(vec3 p) {
    return vec3(sin(p.y*1.7 + time*.6) + cos(p.z*2.3 + p.x), sin(p.z*1.9 + time*.5) + cos(p.x*1.6 - time*.4), sin(p.x*1.8 + p.y) + cos(p.y*2.1 + time*.3));
  }
  void main() {
    float late = .55*str/5. + .45*rnd.x;
    float k = clamp(t*1.75 - late*.75, 0., 1.); k = k*k*(3. - 2.*k);
    vec3 A = place(a, offA, sclA, rotA, tunA); float pa = puff; puff = 1.;
    vec3 B = place(b, offB, sclB, rotB, tunB); puff = mix(pa, puff, k);
    vec3 p = mix(A, B, k);
    float burst = sin(3.14159*k) * calm;
    float ang = burst * (1.1 - .18*length(p.xy)) * (.6 + rnd.y*.5);
    float c = cos(ang), s = sin(ang);
    p.xy = mat2(c, s, -s, c) * p.xy;
    p += burst * (field(p*.9 + rnd*.6)*.42 + (rnd - .5)*.9);
    p.z += burst * (rnd.z*2.2 - .4);
    p += turb * (rnd - .5) * .25;
    float rigid = step(max(a.w, b.w), -.5) * (1. - max(tunA, tunB));
    float per = D / max(.01, D - p.z);
    vec2 d = p.xy*per - mouse;
    p.xy += normalize(d + .0001) * exp(-dot(d, d)*9.) * mForce * rigid * (.16 + .2*rnd.y);
    gl_Position = vec4(p.x*F/asp, p.y*F, (-p.z*1.02 + 4.8), D - p.z);
    float ia = floor(ca/10. + .0001), ib = floor(cb/10. + .0001);
    float size = mix((ca - ia*10.)*szA, (cb - ib*10.)*szB, k) * per * puff;
    gl_PointSize = clamp(size, 1., 90.);
    col = mix(cols[int(ia + .5)], cols[3 + int(ib + .5)], k);
    al = clamp((p.z + 27.)/14., 0., 1.) * smoothstep(4.9, 3.6, p.z) * smoothstep(0., .35, size);
  }`;
  const FS = `
  precision mediump float; varying vec3 col; varying float al;
  void main() {
    float r = length(gl_PointCoord - .5);
    float m = smoothstep(.5, .38, r) * al;
    if (m < .01) discard;
    gl_FragColor = vec4(col*m, m);
  }`;
  const prog = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s));
    gl.attachShader(prog, s);
  }
  gl.linkProgram(prog); gl.useProgram(prog);
  const loc = {}, U = n => loc[n] ??= gl.getUniformLocation(prog, n);
  const buf = data => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); return b; };

  const own = new Float32Array(N * 4);
  for (let i = 0; i < N; i++) own.set([i % 6, Math.random(), Math.random(), Math.random()], i * 4);
  const ownBuf = buf(own), bufs = shapes.list.map(buf), scatter = buf(shapes.scatter);
  const attr = (name, size, stride, off) => {
    const l = gl.getAttribLocation(prog, name); if (l < 0) return;
    gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, size, gl.FLOAT, false, stride, off);
  };
  gl.bindBuffer(gl.ARRAY_BUFFER, ownBuf); attr('str', 1, 16, 0); attr('rnd', 3, 16, 4);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  return {
    size(w, h, dpr) { canvas.width = w * dpr; canvas.height = h * dpr; gl.viewport(0, 0, canvas.width, canvas.height); },
    draw(s) {
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.bindBuffer(gl.ARRAY_BUFFER, s.A.i < 0 ? scatter : bufs[s.A.i]); attr('a', 4, 20, 0); attr('ca', 1, 20, 16);
      gl.bindBuffer(gl.ARRAY_BUFFER, bufs[s.B.i]); attr('b', 4, 20, 0); attr('cb', 1, 20, 16);
      for (const k of ['t', 'time', 'asp', 'flow', 'turb', 'mForce', 'calm']) gl.uniform1f(U(k), s[k]);
      for (const k of ['A', 'B']) {
        gl.uniform3fv(U('off' + k), s[k].off); gl.uniform3fv(U('scl' + k), s[k].scl);
        gl.uniform2fv(U('rot' + k), s[k].rot); gl.uniform1f(U('tun' + k), s[k].tun ? 1 : 0); gl.uniform1f(U('sz' + k), s[k].sz);
      }
      gl.uniform2fv(U('mouse'), s.mouse); gl.uniform1fv(U('amp[0]'), s.amp);
      gl.uniform3fv(U('cols[0]'), [...s.A.cols, ...s.B.cols]);
      gl.drawArrays(gl.POINTS, 0, N);
    }
  };
};
