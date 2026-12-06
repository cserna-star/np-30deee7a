/* Living sky: the photo's sky is warped and layered with drifting cloud wisps while the mountains stay still. */
(function () {
  const cv = document.getElementById('ph');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'low-power' });
  if (!gl) return;
  const VS = `#version 300 es
  in vec2 p; out vec2 v; void main(){ v = p*0.5+0.5; gl_Position = vec4(p,0.,1.); }`;
  const FS = `#version 300 es
  precision highp float;
  in vec2 v; out vec4 o;
  uniform sampler2D uImg, uSky, uMask;
  uniform vec2 uRes, uImgSize; uniform float uT; uniform vec2 uPos;
  float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
    return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
  float fbm(vec2 p){ float a = .5, s = 0.; for(int i=0;i<5;i++){ s += a*n(p); p = p*2.03 + vec2(7.1,3.7); a *= .5; } return s; }
  void main(){
    vec2 frag = vec2(v.x, 1.-v.y) * uRes;
    float sc = max(uRes.x/uImgSize.x, uRes.y/uImgSize.y);
    vec2 size = uImgSize*sc;
    vec2 off = (uRes - size) * uPos;
    vec2 uv = (frag - off) / size;
    float m = texture(uMask, uv).r;
    vec3 base = texture(uImg, uv).rgb;
    // height above the horizon: 0 at the ridge, 1 at the top. Clouds overhead move more than clouds on the horizon.
    float hgt = clamp((0.62 - uv.y) / 0.62, 0., 1.);
    float t = uT;
    float drift = 0.12 * sin(t*0.085) * hgt;
    vec2 q = vec2(uv.x * 3.0, uv.y * 4.5);
    vec2 flow = vec2(fbm(q + vec2(t*0.075, 0.)), fbm(q + vec2(4.3, 1.7) + vec2(0., t*0.05))) - 0.5;
    vec2 suv = uv + vec2(drift, 0.) + flow * 0.13 * hgt;
    vec3 skyc = texture(uSky, suv).rgb;
    vec3 col = mix(base, skyc, m);
    // cloud banks: drift left to right at different speeds, lit warm on one side and shaded on the other
    float band = smoothstep(0.60, 0.22, uv.y) * smoothstep(-0.02, 0.10, uv.y);
    float c1 = fbm(vec2(uv.x*2.2 - t*0.045, uv.y*6.0 + t*0.006));
    float c2 = fbm(vec2(uv.x*3.8 - t*0.085, uv.y*9.0 + 3.1));
    float d1 = smoothstep(.46, .74, c1), d2 = smoothstep(.50, .78, c2);
    float lit = fbm(vec2(uv.x*2.2 - t*0.045 + 0.02, uv.y*6.0 + t*0.006 - 0.02));
    float edge = clamp((c1 - lit) * 7. + .5, 0., 1.);
    vec3 warm = vec3(1.0, .74, .42), shade = vec3(.20, .22, .28);
    vec3 cc = mix(shade, warm, edge);
    col = mix(col, cc, d1 * band * m * 0.42);
    col = mix(col, vec3(1.0,.80,.56), d2 * band * m * 0.20);
    // breathing light shafts
    float shaft = fbm(vec2(uv.x*7. + t*0.01, uv.y*1.2)) ;
    col *= 1. + m * (shaft - .5) * 0.16 * (0.6 + 0.4*sin(t*0.5));
    o = vec4(col, 1.);
  }`;
  function sh(type, src) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(s)); return null } return s; }
  const vs = sh(gl.VERTEX_SHADER, VS), fs = sh(gl.FRAGMENT_SHADER, FS); if (!vs || !fs) return;
  const pr = gl.createProgram(); gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
  gl.useProgram(pr);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = n => gl.getUniformLocation(pr, n);
  const uRes = U('uRes'), uImgSize = U('uImgSize'), uT = U('uT'), uPos = U('uPos');
  let loaded = 0, imgW = 2800, imgH = 1866;
  function tex(url, unit, name, cb) {
    const im = new Image(); im.onload = () => {
      const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, unit === 1 ? gl.MIRRORED_REPEAT : gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.uniform1i(U(name), unit); if (cb) cb(im); if (++loaded === 3) start();
    }; im.src = url;
  }
  tex('img/hero.jpg', 0, 'uImg', im => { imgW = im.naturalWidth; imgH = im.naturalHeight; });
  tex('img/skyplate.jpg', 1, 'uSky');
  tex('img/skymask.png', 2, 'uMask');
  function size() {
    const r = cv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 1.5);
    const w = Math.round(r.width * d * 0.75), h = Math.round(r.height * d * 0.75);   // render at 75% and let the browser upscale: the sky is soft anyway
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; gl.viewport(0, 0, w, h); }
  }
  let t0 = performance.now(), vis = true;
  new IntersectionObserver(es => { vis = es[0].isIntersecting }).observe(cv);
  function draw(now) {
    size();
    gl.uniform2f(uRes, cv.width, cv.height); gl.uniform2f(uImgSize, imgW, imgH);
    gl.uniform1f(uT, reduce ? 6 : (now - t0) / 1000 + 4); gl.uniform2f(uPos, 0.5, 0.62);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  function loop(now) { requestAnimationFrame(loop); if (vis) draw(now); }
  function start() { cv.classList.add('live'); draw(performance.now()); if (!reduce) requestAnimationFrame(loop); window.__sky = { draw, t0: () => t0, setT: s => { t0 = performance.now() - s * 1000 } }; }
})();
