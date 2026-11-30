/* Globe dans la colonne de l'article : WebGL2 sans dépendance. Tourne seul, s'efface quand un .vg-passage passe devant lui. */
(function () {
  'use strict';
  var R = {
    tour: 60,          // durée d'un tour complet, en secondes
    inclinaison: 16,   // latitude au centre, en degrés
    depart: 10,        // longitude au centre au chargement
    discret: 0.28,     // présence du globe derrière le texte (1 = pleine)
    ocean: '#d6f5e7', terre: '#1aa99f'
  };
  var ici = document.currentScript && document.currentScript.src;
  var BASE = ici ? ici.replace(/[^\/]*$/, '') : 'https://vert-le-media.github.io/cartes/globe-texte/';

  function demarrer(module) {
  var fond = module.querySelector('.vg-fond'), toile = fond.querySelector('canvas');
  var gl = toile.getContext('webgl2', {alpha: true, antialias: false, premultipliedAlpha: true});
  if (!gl) return;

  function rvb(h) { return [1, 3, 5].map(function (i) { return parseInt(h.substr(i, 2), 16) / 255; }); }

  // Planisphère noir et blanc, plaqué ensuite sur la sphère
  function planisphere() {
    var c = document.createElement('canvas'), x;
    c.width = Math.min(4096, gl.getParameter(gl.MAX_TEXTURE_SIZE)); c.height = c.width / 2;
    x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height);
    var k = c.width / 36000;
    x.fillStyle = '#fff'; x.beginPath();
    TERRES.forEach(function (a) {
      for (var i = 0; i < a.length; i += 2) x[i ? 'lineTo' : 'moveTo']((a[i] + 18000) * k, (9000 - a[i + 1]) * k);
      x.closePath();
    });
    x.fill('evenodd');
    return c;
  }

  var VS = '#version 300 es\nin vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  var FS = '#version 300 es\nprecision highp float;out vec4 o;uniform vec2 centre;uniform float rayon,lon,lat,lum;' +
    'uniform vec3 ocean,terre;uniform sampler2D t;const float PI=3.14159265;' +
    'void main(){vec2 q=(gl_FragCoord.xy-centre)/rayon;float d=length(q),px=1./rayon;' +
    'float z=sqrt(max(1.-d*d,0.));float cl=cos(lat),sl=sin(lat);' +
    'float y=q.y*cl+z*sl,zz=z*cl-q.y*sl;' +
    'vec2 uv=vec2(fract((atan(q.x,zz)+lon)/(2.*PI)+.5),.5-asin(clamp(y,-1.,1.))/PI);' +
    // dérivées corrigées au passage de l'antiméridien
    'vec2 dx=dFdx(uv),dy=dFdy(uv);dx.x-=floor(dx.x+.5);dy.x-=floor(dy.x+.5);' +
    'float m=textureGrad(t,uv,dx,dy).r;m=smoothstep(.3,.7,m);' +
    'float jour=.91+.12*clamp(dot(vec3(q,z),normalize(vec3(-.45,.5,.75))),0.,1.);' +
    'vec3 c=min(mix(ocean,terre,m)*jour,1.);' +
    'float disque=(1.-smoothstep(1.-px,1.+px,d))*lum;' +
    'o=vec4(c*disque,disque);}';

  function shader(type, src) {
    var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  }
  var u = {};
  function preparer() {
    var pr = gl.createProgram();
    gl.attachShader(pr, shader(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, shader(gl.FRAGMENT_SHADER, FS));
    gl.bindAttribLocation(pr, 0, 'p'); gl.linkProgram(pr); gl.useProgram(pr);
    ['centre', 'rayon', 'lon', 'lat', 'lum', 'ocean', 'terre'].forEach(function (n) { u[n] = gl.getUniformLocation(pr, n); });
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, planisphere());
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.uniform3fv(u.ocean, rvb(R.ocean)); gl.uniform3fv(u.terre, rvb(R.terre));
    gl.uniform1f(u.lat, R.inclinaison * Math.PI / 180);
  }

  var L, H, dpr, rayon;
  function dimensionner() {
    H = Math.round(Math.min(module.clientWidth, window.innerHeight * 0.8));
    module.style.setProperty('--vg-h', H + 'px');
    L = module.clientWidth; dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = Math.round(L * dpr), h = Math.round(H * dpr);
    if (toile.width === w && toile.height === h) return;
    toile.width = w; toile.height = h;
    rayon = Math.min(L, H) / 2 - 2;
    gl.viewport(0, 0, w, h);
  }

  // 1 = un passage est devant le globe ; décroît quand il s'en éloigne
  var passages = [].slice.call(module.querySelectorAll('.vg-passage'));
  function recouvrement() {
    var f = fond.getBoundingClientRect(), marge = window.innerHeight * 0.1, r = 0;
    passages.forEach(function (p) {
      var b = p.getBoundingClientRect();
      r = Math.max(r, 1 - Math.max(0, b.top - f.bottom, f.top - b.bottom) / marge);
    });
    return r;
  }

  var reduit = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var tourne = !reduit, lon = R.depart, dim = 0, avant = 0;
  function etiquette() { bouton.textContent = tourne ? '❚❚' : '►'; bouton.setAttribute('aria-label', tourne ? 'Arrêter le globe' : 'Faire tourner le globe'); }
  var bouton = document.createElement('button');
  bouton.type = 'button'; bouton.className = 'vg-pause'; fond.appendChild(bouton); etiquette();
  bouton.addEventListener('click', function () { tourne = !tourne; etiquette(); });

  function image(t) {
    var dt = Math.min((t - avant) / 1000, 0.1); avant = t;
    if (tourne) lon = (lon - 360 / R.tour * dt) % 360;   // la Terre tourne d'ouest en est
    dim += (recouvrement() - dim) * (1 - Math.exp(-dt * 9));
    if (!gl.isContextLost()) {
      gl.uniform2f(u.centre, toile.width / 2, toile.height / 2); gl.uniform1f(u.rayon, rayon * dpr);
      gl.uniform1f(u.lon, lon * Math.PI / 180); gl.uniform1f(u.lum, 1 - dim * (1 - R.discret));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    if (visible) requestAnimationFrame(image);
  }
  toile.addEventListener('webglcontextlost', function (e) { e.preventDefault(); });
  toile.addEventListener('webglcontextrestored', function () { preparer(); gl.viewport(0, 0, toile.width, toile.height); });
  // Le globe n'est calculé que lorsqu'il est à l'écran
  var visible = false;
  module.classList.add('vg-actif');
  preparer(); dimensionner();
  window.addEventListener('resize', dimensionner);
  if (window.ResizeObserver) new ResizeObserver(dimensionner).observe(module);
  new IntersectionObserver(function (e) {
    var v = e[e.length - 1].isIntersecting;
    if (v && !visible) { visible = true; requestAnimationFrame(image); } else visible = v;
  }).observe(module);
  }

  function lancer() { [].forEach.call(document.querySelectorAll('.vert-globe:not(.vg-actif)'), demarrer); }
  var s = document.createElement('script');
  s.src = BASE + 'terres.js'; s.onload = lancer;
  document.head.appendChild(s);
})();
