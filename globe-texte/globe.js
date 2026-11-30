/* Globe d'arrière-plan : WebGL2 sans dépendance. Tourne seul, s'assombrit quand un .passage arrive devant lui. */
(function () {
  'use strict';
  var R = {
    tour: 60,          // durée d'un tour complet, en secondes
    inclinaison: 16,   // latitude au centre, en degrés
    depart: 10,        // longitude au centre au chargement
    discret: 0.24,     // luminosité du globe derrière le texte (1 = pleine)
    ocean: '#0a5a4c', terre: '#7de2b4', halo: '#52efa8'
  };
  var toile = document.getElementById('globe'), bouton = document.getElementById('pause');
  var gl = toile.getContext('webgl2', {alpha: true, antialias: false, premultipliedAlpha: true});
  if (!gl || typeof TERRES === 'undefined') { toile.style.display = 'none'; return; }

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
    'uniform vec3 ocean,terre,halo;uniform sampler2D t;const float PI=3.14159265;' +
    'void main(){vec2 q=(gl_FragCoord.xy-centre)/rayon;float d=length(q),px=1./rayon;' +
    'float z=sqrt(max(1.-d*d,0.));float cl=cos(lat),sl=sin(lat);' +
    'float y=q.y*cl+z*sl,zz=z*cl-q.y*sl;' +
    'vec2 uv=vec2(fract((atan(q.x,zz)+lon)/(2.*PI)+.5),.5-asin(clamp(y,-1.,1.))/PI);' +
    // dérivées corrigées au passage de l'antiméridien
    'vec2 dx=dFdx(uv),dy=dFdy(uv);dx.x-=floor(dx.x+.5);dy.x-=floor(dy.x+.5);' +
    'float m=textureGrad(t,uv,dx,dy).r;m=smoothstep(.3,.7,m);' +
    'float jour=.55+.5*clamp(dot(vec3(q,z),normalize(vec3(-.45,.5,.75))),0.,1.);' +
    'vec3 c=mix(ocean,terre,m)*jour+halo*.22*pow(1.-z,3.);' +
    'float disque=1.-smoothstep(1.-px,1.+px,d);' +
    'float aura=.28*exp(-max(d-1.,0.)*11.)*(1.-disque);' +
    'o=vec4(c*disque+halo*aura,disque+aura)*lum;}';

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
    ['centre', 'rayon', 'lon', 'lat', 'lum', 'ocean', 'terre', 'halo'].forEach(function (n) { u[n] = gl.getUniformLocation(pr, n); });
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, planisphere());
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.uniform3fv(u.ocean, rvb(R.ocean)); gl.uniform3fv(u.terre, rvb(R.terre)); gl.uniform3fv(u.halo, rvb(R.halo));
    gl.uniform1f(u.lat, R.inclinaison * Math.PI / 180);
  }

  var L, H, dpr, rayon, cy;
  function dimensionner() {
    L = toile.clientWidth; H = toile.clientHeight; dpr = Math.min(window.devicePixelRatio || 1, 2);
    toile.width = Math.round(L * dpr); toile.height = Math.round(H * dpr);
    rayon = Math.min(L * 0.43, H * 0.33); cy = H * 0.42;
    gl.viewport(0, 0, toile.width, toile.height);
  }

  // 1 = un passage est devant le globe ; décroît quand il s'en éloigne
  var passages = [].slice.call(document.querySelectorAll('.passage')), titre = document.querySelector('.ouverture>div');
  function recouvrement() {
    var haut = cy - rayon, bas = cy + rayon, marge = H * 0.22, r = 0;
    passages.forEach(function (p) {
      var b = p.getBoundingClientRect();
      r = Math.max(r, 1 - Math.max(0, b.top - bas, haut - b.bottom) / marge);
    });
    // Le titre, posé sous le globe au chargement, ne l'assombrit qu'une fois le défilement commencé (ou s'il le touche déjà)
    var o = titre.getBoundingClientRect(), g = Math.max(0, o.top - bas, haut - o.bottom);
    return Math.max(r, (1 - g / marge) * (g === 0 ? 1 : Math.min(1, window.scrollY / (H * 0.08))));
  }

  var reduit = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var tourne = !reduit, lon = R.depart, dim = 0, avant = 0;
  function etiquette() { bouton.textContent = tourne ? 'Arrêter le globe' : 'Faire tourner le globe'; }
  bouton.hidden = false; etiquette();
  bouton.addEventListener('click', function () { tourne = !tourne; etiquette(); });

  function image(t) {
    var dt = Math.min((t - avant) / 1000, 0.1); avant = t;
    if (tourne) lon = (lon - 360 / R.tour * dt) % 360;   // la Terre tourne d'ouest en est
    dim += (recouvrement() - dim) * (1 - Math.exp(-dt * 9));
    if (!gl.isContextLost()) {
      gl.uniform2f(u.centre, toile.width / 2, (H - cy) * dpr); gl.uniform1f(u.rayon, rayon * dpr);
      gl.uniform1f(u.lon, lon * Math.PI / 180); gl.uniform1f(u.lum, 1 - dim * (1 - R.discret));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    requestAnimationFrame(image);
  }
  toile.addEventListener('webglcontextlost', function (e) { e.preventDefault(); });
  toile.addEventListener('webglcontextrestored', function () { preparer(); dimensionner(); });
  window.addEventListener('resize', dimensionner);
  preparer(); dimensionner(); requestAnimationFrame(image);
})();
