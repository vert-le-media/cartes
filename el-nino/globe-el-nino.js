/* El Niño derrière un texte défilant, dans la colonne de l'article (d'après le module globe-texte). WebGL2 sans dépendance.
   Chaque .vn-passage grise l'image en passant devant elle et la fait passer à l'étape suivante.
   Fichier généré par 06_scripts/07_globe-texte.py : modifier les gabarits, pas ce fichier. */
(function () {
'use strict';
const REG = {
  tour: 85,         // durée d'un tour complet du globe, en secondes
  discret: 0.28,    // présence de l'image derrière le texte (1 = pleine)
  gris: 1,          // part de gris derrière le texte (1 = noir et blanc)
  declenche: [-0.2, 0.42, 0.42, 0.42, 2, 0.42, 2],  // 1er (repère vide, au niveau du 1er texte) : -0.2 = dès que le texte approche du bas de l'image, quand elle commence à griser  // pour chaque texte, dans l'ordre du bloc ; 2 = ne déclenche rien (4 bis : épisodes extrêmes et La Niña ; 6 : fin de l'article, globe final en fond) : part de son trajet devant l'image à laquelle la transition part (0 = il entre, 1 = il est sorti)
  durees: [3.2, 5, 4, 4.2, 1.8]  // durée de chaque transition, en secondes : azimutale-globe, globe-Miller, normale-El Niño, Miller-globe, conséquences-super El Niño
};
// adresse des fichiers (donnees.js) : à côté du script s'il est servi par GitHub Pages ou en local ; sinon (copie mise en cache et minifiée par
// vert.eco sur la page publiée, ex. globe-el-nino.js?ver=…), l'adresse GitHub complète
const EN_LIGNE = 'https://vert-le-media.github.io/cartes/el-nino/';
const src = document.currentScript && document.currentScript.src,
  BASE = src && /^(file:|https?:\/\/(localhost|127\.0\.0\.1|vert-le-media\.github\.io)[:\/])/.test(src) ? src.replace(/[?#].*$/, '').replace(/[^\/]*$/, '') : EN_LIGNE;
const LEGENDE = 96, LEG_COTE = 230;   // LEG_COTE : largeur de la légende placée à droite du globe (data-legende="cote")   // hauteur réservée à la légende (= .vn-leg dans le css)
const calme = matchMedia('(prefers-reduced-motion:reduce)').matches;
const L2 = '<span><i class="trame" style="background:#de8c70"></i><i class="trame" style="background:#bf5d42"></i><i class="trame" style="background:#a02d14"></i>Eau chaude</span><span><i class="trame" style="background:#68b2cf"></i><i class="trame" style="background:#4691af"></i><i class="trame" style="background:#23708f"></i>Eau froide</span>';   // les trois niveaux des exports, aux couleurs des conséquences
// légende en colonnes (choix du 2026-12-17, maquette D) : couleur d'abord, puis ce qu'elle désigne ; titres alignés sur le bord gauche des figurés ; plus de cases à cocher
const COL1 = '<div class="vn-col"><b>Effets habituels</b><i style="background:#de8c70"></i><i style="background:#a02d14"></i><span class="vn-l">Plus sec</span><i style="background:#68b2cf"></i><i style="background:#23708f"></i><span class="vn-l">Plus humide</span></div>';
const L1 = '<div class="vn-cols">' + COL1 + '</div>';
// étapes : 0 azimutale, 1 globe vide, 2 Miller normale, 3 Miller El Niño, 4 globe des conséquences, 5 globe du super El Niño (zones + pictos)
const LEG = ['', '', L2, L2, L1, ''];
// étape 6 : légende en deux blocs séparés, effets habituels d'El Niño (zones) / super El Niño actuel (pictos) ;
// chaque couche s'active et se désactive depuis la légende (cases à cocher sur les titres) ; tout se rallume en quittant l'étape
const voir = {z: true, p: true}; let kz = 1, kp = 1;
const L6 = picto => '<div class="vn-cols">' + COL1 + '<div class="vn-col vn-col2"><b>Super El Niño actuel</b><span class="vn-p">' + picto + '</span><span class="vn-l">Retombées déjà constatées</span></div></div>';
const HTML = '<div class="vn-scene">' +
  '<div class="vn-plan vn-miller"><img class="vn-fondm" decoding="sync" alt=""><canvas class="vn-champ"></canvas><canvas class="vn-vents"></canvas>' +
  '' +
  '</div>' +
  '<div class="vn-plan vn-glob"><canvas class="vn-globe"></canvas><div class="vn-pictos"></div></div><div class="vn-plan vn-dessin"><img decoding="sync" alt=""></div><div class="vn-aide"></div></div><div class="vn-leg"></div>';

async function demarrer(module) {
const D = window.VERT_EL_NINO, fond = module.querySelector('.vn-fond');
fond.innerHTML = HTML;
const $ = s => module.querySelector(s.replace(/#/g, '.vn-'));
const u8 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)), lisse = k => k * k * (3 - 2 * k), rad = Math.PI / 180;
let etape = 0, touche = false; const aide = () => { touche = true; };   // etape 1 : globe manipulable
$('#dessin img').src = D.globe; $('#fondm').src = D.miller;
// --- WebGL
function gl2(c){return c.getContext('webgl2',{premultipliedAlpha:false,antialias:false,preserveDrawingBuffer:true})}
function prog(gl,fs){const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,`#version 300 es
in vec2 a;out vec2 uv;void main(){uv=a*.5+.5;gl_Position=vec4(a,0,1);}`],[gl.FRAGMENT_SHADER,`#version 300 es
precision highp float;precision highp sampler2D;in vec2 uv;out vec4 sortie;`+fs]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw gl.getShaderInfoLog(h);gl.attachShader(p,h)}
 gl.bindAttribLocation(p,0,'a');gl.linkProgram(p);gl.useProgram(p);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
 const u={};return{u:n=>u[n]||(u[n]=gl.getUniformLocation(p,n))}}
function tex(gl,n,src,w,h,fmt,rep){gl.activeTexture(gl.TEXTURE0+n);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);
 if(w){gl.texImage2D(gl.TEXTURE_2D,0,fmt=='r'?gl.R8:gl.RGBA8,w,h,0,fmt=='r'?gl.RED:gl.RGBA,gl.UNSIGNED_BYTE,src)}else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,src);
 for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,rep?gl.REPEAT:gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v)}
const charge=s=>new Promise((o,n)=>{const i=new Image;i.onload=()=>o(i);i.onerror=n;i.src=s});
// --- globe : famille azimutale r = sin(k·c). k = 0,5 : azimutale équivalente, globe entier (le dessin) ; k = 1 : orthographique (la sphère)
// pictos des conséquences déjà connues : carré (SVG/Plan de travail 7) ou losange (8), même symbole tourné
const dessinPicto=f=>`<svg viewBox="-2.2 -2.2 9.65 9.65" aria-hidden="true"><g transform="rotate(${f=='carre'?90:135} 2.625 2.625)"><path d="M.71.71h5.25v5.25H.71z" fill="#1d1d1b" opacity=".25" style="mix-blend-mode:multiply"/><path d="M0 0h5.25v5.25H0z" fill="#fff"/><path d="M.5.5h4.25v4.25H.5z"/></g></svg>`;
// bulle d'un lieu : nom, étiquettes d'effets (couleurs de la légende : plus sec / plus humide ; gris = prévision ou alerte), texte avec **gras**
const ETIQ={sec:'#a02d14',humide:'#23708f',alerte:'#5f6b6d'};
function contenuBulle(p){const f=document.createDocumentFragment(),el=(t,c,x)=>{const e=document.createElement(t);e.className=c;if(x!=null)e.textContent=x;return e};
 const t0=el('div','b-nom');t0.innerHTML=dessinPicto(G.forme);t0.append(p.nom);f.append(t0);
 if(p.l.effets){const e=el('div','b-etiq');for(const s of p.l.effets.split(';')){const[k,n]=s.split(':'),i=el('span','b-tag',n);i.style.setProperty('--c',ETIQ[k]||'#5f6b6d');e.append(i)}f.append(e)}
 if(p.l.texte){const t=el('div','b-texte');p.l.texte.split('**').forEach((s,i)=>t.append(i%2?el('strong','',s):s));f.append(t)}
 return f}
function pictos(c){const boite=$('#pictos'),bulle=document.createElement('div');bulle.className='bulle';bulle.setAttribute('role','status');let ouvert=null,minuteur=0;
 const fermer=()=>{clearTimeout(minuteur);if(!ouvert)return;ouvert=null;G.fige=0;if(G.actif)G.actif=performance.now();bulle.style.display='none'};
 const ouvrir=p=>{clearTimeout(minuteur);ouvert=p;G.fige=1;bulle.replaceChildren(contenuBulle(p));bulle.style.display='block';placer()};
 const ps=D.lieux.map(l=>{const b=document.createElement('button'),p={l,b,nom:l.pays+(l.lieu?` (${l.lieu})`:'')};b.type='button';b.dataset.prend='';b.style.touchAction='none';b.setAttribute('aria-label',p.nom);b.innerHTML=dessinPicto(G.forme);
  b.onpointerenter=e=>{if(e.pointerType!='touch')ouvrir(p)};b.onpointerleave=e=>{if(e.pointerType!='touch')fermer()};b.onfocus=()=>{if(b.matches(':focus-visible'))ouvrir(p)};b.onblur=fermer;
  // glisser depuis un picto : au-delà de 5 px, la main passe au globe (qui le fait tourner) ; un simple clic ouvre toujours l'infobulle
  let dep=null;b.addEventListener('pointerdown',e=>{if(e.button)return;dep={id:e.pointerId,x:e.clientX,y:e.clientY};try{b.setPointerCapture(e.pointerId)}catch(_){}});
  b.addEventListener('pointermove',e=>{if(!dep||e.pointerId!=dep.id||Math.hypot(e.clientX-dep.x,e.clientY-dep.y)<5)return;const d=dep;dep=null;fermer();c.onpointerdown({pointerId:d.id,clientX:d.x,clientY:d.y});c.onpointermove(e)});
  b.addEventListener('pointerup',()=>dep=null);b.addEventListener('pointercancel',()=>dep=null);
  b.onclick=()=>{ouvrir(p);aide('');if(matchMedia('(hover:none)').matches)minuteur=setTimeout(fermer,Math.max(4000,(p.l.texte||'').replace(/\*/g,'').length*70))};return p});
 // zone ronde invisible sur le disque du globe (globes manipulables) : un geste qui y commence fait tourner le globe dans tous les sens,
 // la page ne défile pas (touch-action:none) ; hors du disque, la page défile comme d'habitude
 const rond=document.createElement('div');rond.dataset.prend='';rond.setAttribute('aria-hidden','true');
 Object.assign(rond.style,{position:'absolute',borderRadius:'50%',touchAction:'none',cursor:'grab',pointerEvents:'auto',display:'none',WebkitTapHighlightColor:'transparent'});
 rond.addEventListener('pointerdown',e=>{if(e.button)return;fermer();c.onpointerdown(e)});
 boite.replaceChildren(rond,...ps.map(p=>p.b),bulle);c.addEventListener('pointerdown',fermer);
 function placer(){const W=c.clientWidth,H=c.clientHeight,R=W/2.24*G.zoom,o=G.k>.99&&G.m<=0?G.pic:0,sl=Math.sin(G.lat*rad),cl=Math.cos(G.lat*rad);boite.classList.toggle('vif',o>.5&&etape==1);if(o<.02)fermer();
  const rr=R*.98;Object.assign(rond.style,{display:etape==1&&G.k>.99&&G.m<=0?'block':'none',left:(W/2-rr)+'px',top:(H/2-G.dec*H-rr)+'px',width:2*rr+'px',height:2*rr+'px'});
  for(const p of ps){const f=p.l.lat*rad,d=(p.l.lon-G.lon)*rad,x=Math.cos(f)*Math.sin(d),a=Math.cos(f)*Math.cos(d),y=Math.sin(f)*cl-a*sl,z=Math.sin(f)*sl+a*cl,vu=o*Math.max(0,Math.min(1,(z-.03)/.07)),e=Math.sqrt(G.zoom);
   p.x=W/2+x*R;p.y=H/2-G.dec*H-y*R;p.b.style.transform=`translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px)`;p.b.style.opacity=vu;
   // le picto est posé à plat sur la sphère : est et nord locaux, projetés à l'écran
   const sf=Math.sin(f),ex=Math.cos(d),ey=Math.sin(d)*sl,nx=-sf*Math.sin(d),ny=Math.cos(f)*cl+sf*Math.cos(d)*sl;p.b.firstChild.style.transform=`matrix(${[ex,-ey,-nx,ny].map(v=>(v*e).toFixed(4))},0,0)`;p.b.style.visibility=vu>.02?'visible':'hidden';if(p==ouvert&&vu<.02)fermer()}
  if(ouvert){bulle.style.maxHeight=(H-8)+'px';const w=bulle.offsetWidth,h=bulle.offsetHeight,haut=ouvert.y-h-14,bas=ouvert.y+14,y=haut>=4?haut:bas+h<=H-4?bas:Math.max(4,H-h-4);bulle.style.transform=`translate(${Math.max(4,Math.min(W-w-4,ouvert.x-w/2)).toFixed(1)}px,${y.toFixed(1)}px)`}}  // bulle au-dessus du picto, sinon dessous, sinon calée dans l'image (petits écrans)
 return placer}
const G={lon:0,lat:10,k:.5,m:0,zoom:1,dec:0,zones:0,sais:[0,0,1,0],tourne:0,vl:0,vf:0,base:null,actif:0,ret:null,libre:0,pic:0,forme:'losange',fige:0};let gl,pg,dessinerGlobe=()=>{};
async function globe(){const c=$('#globe');gl=gl2(c);if(!gl)return false;pg=prog(gl,`
uniform sampler2D terres,relief,zones,carte;uniform vec2 res;uniform float R,lon,lat,z,dec,dp,k0,m;uniform vec4 sais;uniform int dbg;
// bruit sans sinus (le sinus de grands nombres est imprécis sur les puces de téléphone)
float h(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
float bruit(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
const float PI=3.14159265;
float myr(float f){return 1.25*log(tan(PI/4.+.4*f));}
void main(){vec2 px=(uv-.5)*res;px.y-=dec;vec2 q=px/R;float rr=length(q),rp=rr*R;float aa=1.;
 float bord=R+(bruit(q*9.)-.5)*1.2*dp;
 float la,lo,db;vec3 v;if(m<=0.){
 if(rp>bord+3.*dp+1.){float o=.22*exp(-max(0.,length(px-vec2(1.5,-2.)*dp)-R)/(9.*dp));sortie=vec4(vec3(1.-o),1.);return;}
 float cc=asin(min(rr,mix(.9995,.99995,k0*2.-1.)))/k0;vec2 dr=q/max(rr,1e-5);v=vec3(dr.x*sin(cc),dr.y*sin(cc),cos(cc));
 float cl=cos(lat),sl=sin(lat);vec3 w=vec3(v.x,v.y*cl+v.z*sl,v.z*cl-v.y*sl);
 la=asin(clamp(w.y,-1.,1.));lo=atan(w.x,w.z);db=bord-rp;}else{
 // déroulé : la sphère s'ouvre autour de l'axe des pôles (courbure 1 - m) pendant que les parallèles s'étirent vers la Miller
 float ka=max(1.-m,1e-4),m2=(mix(625.,817.3,m)/mix(625.,354.816,m)-1.)/1.3034,ym=mix(1.,myr(PI/2.),m2),y=clamp(q.y,-ym,ym),a=-PI/2.,b=PI/2.;
 for(int i=0;i<22;i++){float f=.5*(a+b);if(mix(sin(f),myr(f),m2)<y)a=f;else b=f;}la=.5*(a+b);
 float cf=max(cos(la),1e-4),ex=pow(ka,2.5),ro=pow(cf,ex),aM=min(PI/2.,ka*PI),xm=sin(aM)/ka,xl=ro*xm;
 lo=asin(clamp(q.x*ka/max(ro,1e-4),-.99995,.99995))/ka;
 
 // distance au bord : hauteur du triangle formé par les écarts horizontal et vertical à la silhouette
 float ax=abs(q.x),ay=abs(q.y),dx=xl-ax;
 if(ax>xm)db=dx;
 else{float fx=acos(clamp(pow(ax/xm,1./max(ex,1e-3)),0.,1.)),dy=mix(sin(fx),myr(fx),m2)-ay;db=dx*abs(dy)/max(sqrt(dx*dx+dy*dy),1e-6);}
 db=min(db,ym-ay);db=mix(1.-rr,db,smoothstep(0.,.12,m))*R+(bruit(q*9.)-.5)*1.2*dp;
 if(db<-3.*dp-1.){float o=.22*exp(min(0.,db)/(9.*dp))*(1.-m);sortie=vec4(mix(vec3(1.-o),texture(carte,vec2(uv.x,1.-uv.y)).rgb,smoothstep(.94,1.,m)),1.);return;}
 }
 lo+=lon;vec2 t=vec2(lo/6.2831853+.5,.5-la/3.14159265);
 float sd=(textureLod(terres,t,0.).r*255.-128.)/127.*500.;
 // pente de la distance : quatre lectures autour du point (plus lisse que dFdx(sd), constant par blocs de 2 × 2 pixels)
 vec2 jx=dFdx(t),jy=dFdy(t);jx.x-=floor(jx.x+.5);jy.x-=floor(jy.x+.5);vec2 px1=vec2(1.,0.)/2048.,py1=vec2(0.,1.)/1024.;
 vec2 gt=vec2(textureLod(terres,t+px1,0.).r-textureLod(terres,t-px1,0.).r,textureLod(terres,t+py1,0.).r-textureLod(terres,t-py1,0.).r)*255./127.*500.*vec2(1024.,512.);
 vec2 gr=vec2(dot(gt,jx),dot(gt,jy));if(any(isnan(gr))||any(isinf(gr)))gr=vec2(0);float g=clamp(length(gr),.5,400.),d=sd/g/dp;if(isnan(d)||isinf(d))d=sd;
 d+=(bruit(gl_FragCoord.xy/dp*.22)-.5)*.2;
 float terre=smoothstep(-.5,.5,d*dp),pa=smoothstep(.1,.75,m);
 vec2 so=q-vec2(-.35,.35);float om=smoothstep(.35,1.25,length(so)+.12*(bruit(q*5.)-.5))*(1.-smoothstep(0.,.6,m));
 float gn=step(h(floor(gl_FragCoord.xy/(1.15*dp))),smoothstep(.25,.85,om));
 vec3 mer=mix(vec3(153,204,255),vec3(120,188,244),gn)/255.;mer=mix(mer,vec3(194,224,255)/255.,pa);
 float f=textureLod(relief,t,0.).r;vec2 k=mat2(.94,.34,-.34,.94)*gl_FragCoord.xy/(2.6*dp);float pt=length(fract(k)-.5);
 float pts=(1.-smoothstep(-.12,.12,pt-.52*sqrt(clamp(f*2.1-.03,0.,.6))))*.85;
 float lis=smoothstep(5.2,7.2,d);vec3 sol=mix(vec3(.80),vec3(1),lis);
 float val=dot(texture(zones,t).rgba*255.-128.,sais)/127.,av=abs(val),s0=mix(1.,.45,z),s1=mix(1.1,.6,z),e=max(fwidth(val),.004);if(e>.3)e=.02;
 float z0=smoothstep(s0-e,s0+e,av)*step(.001,z),z1=smoothstep(s1-e,s1+e,av);
 vec3 cz=val>0.?mix(vec3(104,178,207),vec3(35,112,143),z1)/255.:mix(vec3(222,140,112),vec3(160,45,20),z1)/255.;
 sol=mix(sol,cz,z0*.92);
 sol=mix(sol,vec3(.07),pts*mix(1.,.45,z0));
 vec3 col=mix(mer,sol,terre);
 // littoral : pinceau Illustrator « Plat 5 pt » (arrondi 0 %, angle 90°) : plein sur les côtes horizontales, délié sur les verticales
 float tp=(.24+.62*abs(gr.y)/max(length(gr),1e-4))*dp,tr=1.-smoothstep(tp-.5,tp+.5,abs(d)*dp);col=mix(col,vec3(.07),tr);
 float an=atan(q.y,q.x);float u=(an-1.35)/1.85;if(u<0.)u=9.;float ep=(u<1.?1.5*dp*sin(3.14159*pow(u,.7)):0.)*(.7+.6*bruit(q*30.));
 col=mix(col,vec3(.97),smoothstep(.6,-.6,abs(rp-R*.957)-ep)*step(.01,ep)*(1.-smoothstep(.5,.8,k0)));   // reflet : azimutale seulement, il s'efface quand la sphère se forme
 if(m>0.){float dl=mod(lo-radians(214.513)+PI,2.*PI)-PI;vec2 tc=vec2((700.+dl*354.816)/1400.,(823.5-myr(la)*354.816)/1650.);vec3 cm=textureLod(carte,tc,0.).rgb;float eb=.5-abs(tc.x-.5);col=mix(col,cm,smoothstep(.66,.98,m)*smoothstep(0.,.002+.16*(1.-smoothstep(.75,1.,m)),eb));}
 float tb=smoothstep(-.6,.6,1.6*dp-db);col=mix(col,vec3(.08),tb);
 col=mix(col,vec3(1),smoothstep(-.6,.6,-1.4*dp-db));
 if(m>0.)col=mix(col,texture(carte,vec2(uv.x,1.-uv.y)).rgb,smoothstep(.97,1.,m));
 sortie=vec4(col,1);
 // diagnostic (page diag) : 1 = texture des terres, 2 = terre/mer, 3 = pente, 4 = relief, 5 = zones
 if(dbg==1)sortie=vec4(vec3(textureLod(terres,t,0.).r),1);if(dbg==2)sortie=vec4(sd>0.?vec3(1,.8,.6):vec3(.3,.5,1),1);if(dbg==3)sortie=vec4(vec3(clamp(g/60.,0.,1.)),1);
 if(dbg==4)sortie=vec4(vec3(textureLod(relief,t,0.).r),1);if(dbg==5)sortie=vec4(texture(zones,t).rgb,1);}`);
 const[a,b,ca]=await Promise.all([charge(D.terres),charge(D.relief),charge(D.miller)]);tex(gl,3,ca);tex(gl,0,a,0,0,0,1);tex(gl,1,b,0,0,0,1);tex(gl,2,u8(D.zones),360,180,'rgba',1);
 ['terres','relief','zones','carte'].forEach((n,i)=>gl.uniform1i(pg.u(n),i));let prevu=0;
 const rendre=()=>{prevu=0;const r=Math.min(2.5,devicePixelRatio||1),W=Math.round(c.clientWidth*r),H=Math.round(c.clientHeight*r);if(!W)return;if(c.width!=W||c.height!=H){c.width=W;c.height=H}gl.viewport(0,0,W,H);
  gl.uniform2f(pg.u('res'),W,H);gl.uniform1f(pg.u('m'),G.m);gl.uniform1f(pg.u('R'),W/2.24*G.zoom*(1-G.m)+W*354.816/1400*G.m);gl.uniform1f(pg.u('k0'),G.k);gl.uniform1f(pg.u('lon'),G.lon*rad);gl.uniform1f(pg.u('lat'),G.lat*rad);gl.uniform1f(pg.u('z'),G.zones);gl.uniform1f(pg.u('dec'),(G.dec*(1-G.m)+1.5/1650*G.m)*H);gl.uniform1f(pg.u('dp'),W/562);gl.uniform1i(pg.u('dbg'),G.dbg|0);gl.uniform4fv(pg.u('sais'),G.sais);gl.drawArrays(gl.TRIANGLES,0,3);G.placer()};G.placer=pictos(c);
 dessinerGlobe=()=>{if(!prevu){prevu=1;requestAnimationFrame(rendre)}};rendre();
 // glisser, inertie, pincer pour zoomer (comme le globe des jets) ; à la souris on tourne dans les deux sens
 const pts=new Map;let ecart=0,tp=0,verrou=0;const deg=()=>57.3/(c.clientWidth/2.24*G.zoom),bl=f=>Math.max(-65,Math.min(65,f)),span=()=>{const[a,b]=[...pts.values()];return Math.hypot(a.x-b.x,a.y-b.y)};
 c.onpointerdown=e=>{if(etape!=1)return;pts.set(e.pointerId,{x:e.clientX,y:e.clientY});G.tourne=G.vl=G.vf=0;G.ret=null;tp=G.actif=performance.now();if(pts.size==2)ecart=span();c.setPointerCapture(e.pointerId);c.classList.add('prise');aide('')};
 c.onpointermove=e=>{const p=pts.get(e.pointerId);if(!p||etape!=1||e.pointerType=='touch'&&verrou!=1)return;const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
  if(pts.size>1){const s=span();if(ecart)G.zoom=Math.max(1,Math.min(3,G.zoom*s/ecart));ecart=s}else{const k=deg(),t=performance.now(),dt=Math.max(8,t-tp);tp=t;const l=-dx*k,f=dy*k;G.lon+=l;G.lat=bl(G.lat+f);G.vl=l*16.7/dt;G.vf=f*16.7/dt}dessinerGlobe()};
 c.onpointerup=c.onpointercancel=e=>{if(pts.delete(e.pointerId))G.actif=performance.now();if(performance.now()-tp>90)G.vl=G.vf=0;if(!pts.size)c.classList.remove('prise')};
 // au doigt, le premier mouvement décide (verrou) : plutôt vertical, la page défile et le globe ne bouge pas ; sinon le globe prend la main
 // et la page ne défile plus jusqu'au lever du doigt (touchmove annulé). Deux doigts : zoom du globe, pas de la page.
 // La direction seule décide : juste après un défilement, la page glisse encore sur son élan et le navigateur rend touchmove non annulable ;
 // le globe tourne quand même (touch-action:pan-y : le navigateur ne fait pas défiler à l'horizontale ; s'il défile, il envoie pointercancel).
 let t0=null;const zone=c.parentNode;
 zone.addEventListener('touchstart',e=>{if(e.touches.length==1){t0={x:e.touches[0].clientX,y:e.touches[0].clientY};verrou=e.target.closest&&e.target.closest('[data-prend]')?1:0}else verrou=1},{passive:true});   // parti du disque ou d'un picto : le globe d'emblée
 zone.addEventListener('touchmove',e=>{if(etape!=1&&!G.libre)return;if(e.touches.length>1)verrou=1;
  if(!verrou&&t0){const t=e.touches[0],dx=Math.abs(t.clientX-t0.x),dy=Math.abs(t.clientY-t0.y);
   if(dy>dx*1.2&&dy>=6){verrou=2;pts.clear();c.classList.remove('prise');G.actif=performance.now()}else if(dx>=6)verrou=1}
  if(verrou==1&&e.cancelable)e.preventDefault()},{passive:false});
 // globes de fin (G.base) : 3 s après la dernière manipulation, le globe se redresse là où il est (latitude et zoom de départ, longitude gardée), puis la rotation reprend
 const DELAI=3000,RETOUR=1600;
 G.pas=p=>{if((etape!=1&&!G.libre)||pts.size||G.fige)return;const t=performance.now();
  if(G.ret){const r=G.ret,k=calme?1:Math.min(1,(t-r.t)/RETOUR),e=lisse(k);G.lat=r.lat+(G.base.lat-r.lat)*e;G.zoom=r.zoom+(1-r.zoom)*e;if(k>=1){G.ret=null;G.tourne=calme?0:1}dessinerGlobe();return}
  if(G.base&&G.actif&&t-G.actif>DELAI){G.actif=0;G.vl=G.vf=0;G.ret={t,lat:G.lat,zoom:G.zoom};return}
  if(G.tourne){G.lon-=.07*p*G.tourne;dessinerGlobe()}else if(Math.abs(G.vl)+Math.abs(G.vf)>.02){G.lon+=G.vl*p;G.lat=bl(G.lat+G.vf*p);const a=Math.pow(.94,p);G.vl*=a;G.vf*=a;dessinerGlobe()}};
 c.onkeydown=e=>{const m={ArrowLeft:[-15,0],ArrowRight:[15,0],ArrowUp:[0,10],ArrowDown:[0,-10]}[e.key];if(!m||etape!=1)return;e.preventDefault();G.tourne=0;G.ret=null;G.actif=performance.now();G.lon+=m[0];G.lat=Math.max(-60,Math.min(60,G.lat+m[1]));dessinerGlobe()};return true}
// --- Pacifique
const KM=6.1927,X180=486.27,YE=823.5,mx=l=>180+(l-X180)/KM,iy=y=>(Math.atan(Math.exp(y*rad/1.25))-Math.PI/4)/.4/rad,my=f=>1.25*Math.log(Math.tan(Math.PI/4+.4*f*rad))/rad;
const pX=l=>(X180+(l-180)*KM)/1400,pY=f=>(YE-my(f)*KM)/1650;
const M={nino:0,app:0};let rendreM=()=>{};
// schéma : carte sans zones -> situation normale (app) ; normale -> El Niño (n), l'eau chaude gagnant d'ouest en est
async function pacifique(){const c=$('#champ'),g=gl2(c);if(!g)return;const p=prog(g,`
uniform sampler2D base,lettres,cN,cE,fN,fE,terre;uniform float n,app,px;
// masses d'eau (distances signées tirées des deux exports, en px du fond) : la forme normale se résorbe pendant que la forme El Niño naît ;
// l'eau chaude s'avance d'ouest en est (front x, arrondi) ; l'eau froide glisse de sa forme normale à sa forme El Niño.
// Rendu (2026-12-14) : les trois niveaux de couleur des exports Illustrator (Plan de travail 4NORMALE / 4ELNINO), en aplats nets, aux couleurs
// de la légende des conséquences (clair et foncé) avec une teinte moyenne intercalée (chaud #de8c70 / #bf5d42 / #a02d14, froid #68b2cf / #4691af / #23708f), sans le grain du fond.
float dist(float e){float s=(e*255.-128.)/127.;return sign(s)*1000.*s*s;}
float smax(float a,float b,float r){float h=clamp(.5+.5*(a-b)/r,0.,1.);return mix(b,a,h)+r*h*(1.-h);}
float chaud(float a,float b,float o){float x=uv.x*1400.,f=mix(300.,1500.,smoothstep(.02,.9,n));return min(dist(a)+smoothstep(.35,1.,n)*130.,smax(dist(b),x-f+o,90.));}   // o : retrait du niveau intérieur derrière le front (px, mesuré sur les exports)
float froid(float a,float b){return mix(dist(a),dist(b),smoothstep(.1,.9,n));}
void main(){vec2 t=vec2(uv.x,1.-uv.y);vec3 b=texture(base,t).rgb;
 vec4 cn=texture(cN,t),ce=texture(cE,t),fn=texture(fN,t),fe=texture(fE,t);
 float c0=chaud(cn.r,ce.r,0.),c1=chaud(cn.g,ce.g,25.),c2=chaud(cn.b,ce.b,45.),f0=froid(fn.r,fe.r),f1=froid(fn.g,fe.g),f2=froid(fn.b,fe.b);
 // apparition comme les zones des conséquences : chaque masse naît de son cœur et s'étend (teinte claire d'abord, puis le cœur foncé) ;
 // 86 et 105 px = épaisseur maximale des masses chaude et froide (distance au bord la plus grande), donc rien à app = 0
 float oc=(1.-app)*86.,of=(1.-app)*105.;c0+=oc;c1+=oc;c2+=oc;f0+=of;f1+=of;f2+=of;
 // aplats, bords nets lissés sur un pixel d'écran.
 // Largeur du lissage = taille d'un pixel d'écran en px du fond (et non fwidth de la distance : codée en racine, sa pente s'annule sur le bord → crénelage)
 float w=.75*max(1400.*fwidth(uv.x),.2);vec3 ac=1.-smoothstep(-w,w,vec3(c0,c1,c2)),af=1.-smoothstep(-w,w,vec3(f0,f1,f2));
 vec3 z=vec3(194,224,254)/255.;
 z=mix(z,vec3(222,140,112)/255.,ac.x);z=mix(z,vec3(191,93,66)/255.,ac.y);z=mix(z,vec3(160,45,20)/255.,ac.z);
 z=mix(z,vec3(104,178,207)/255.,af.x);z=mix(z,vec3(70,145,175)/255.,af.y);z=mix(z,vec3(35,112,143)/255.,af.z);
 // posé sur le fond sans masses, sans son grain ; voile blanc des bords de la carte gardé ; pas sur les terres
 vec3 zc=mix(z,vec3(1),clamp((b.r*255.-196.)/59.,0.,1.));
 vec3 col=mix(b,zc,max(ac.x,af.x)*(1.-texture(terre,t).r));
 // équateur (pointillés du fond, y = 828 à 834 px du fond recadré) repassé par-dessus les masses d'eau
 float ye=t.y*1650.,eq=step(827.5,ye)*step(ye,834.5)*clamp((224./255.-b.g)/(206./255.),0.,1.);col=mix(col,vec3(18)/255.,eq*max(ac.x,af.x));
 vec2 tb=(t*vec2(1400,1650)-vec2(636,614))/vec2(256,100);
 if(tb.x>0.&&tb.x<1.&&tb.y>0.&&tb.y<1.){vec2 l=texture(lettres,tb).rg;col=mix(col,vec3(26)/255.,app*max(l.r*(1.-smoothstep(0.,.1,n)),l.g*smoothstep(.9,1.,n)));}
 sortie=vec4(col,1.);}`);
 const im=await Promise.all([D.miller,D.masses.lettres,D.masses['chaud-normale'],D.masses['chaud-el-nino'],D.masses['froid-normale'],D.masses['froid-el-nino'],D.masses.terre].map(charge));im.forEach((x,i)=>tex(g,i,x));['base','lettres','cN','cE','fN','fE','terre'].forEach((k,i)=>g.uniform1i(p.u(k),i));
 rendreM=()=>{const r=Math.min(2,devicePixelRatio||1),W=Math.round(c.clientWidth*r),H=Math.round(c.clientHeight*r);if(!W)return;if(c.width!=W||c.height!=H){c.width=W;c.height=H}g.viewport(0,0,W,H);g.uniform1f(p.u('n'),M.nino);g.uniform1f(p.u('app'),M.app);g.uniform1f(p.u('px'),r);g.drawArrays(g.TRIANGLES,0,3);}}
// vents schématiques : files de quatre flèches fixes (tracé de SVG/Plan de travail 6.svg) qui s'allument l'une après l'autre dans le sens du mouvement
const cv=$('#vents'),vx=cv.getContext('2d');let tV=0;
function tailleV(){const r=devicePixelRatio||1;cv.width=Math.round(cv.clientWidth*r);cv.height=Math.round(cv.clientHeight*r);vents(0)}
// repère du modèle ramené à la pointe (9,15 ; 48,7) ; sens 1 = vers l'est. Tête et tige : un seul contour
// chaque flèche est dessinée une fois dans une petite image, puis posée avec sa transparence
const images={};
function imageFleche(u,r,sens,coul){const id=coul+sens+':'+(u*r).toFixed(3);if(images[id])return images[id];const n=Object.keys(images);if(n.length>24)for(const k of n)delete images[k];
 const s=u*r,m=8*s+2,c=document.createElement('canvas'),x=c.getContext('2d');c.width=Math.ceil(LF*s+2*m);c.height=Math.ceil(40*s+2*m);const ox=sens>0?LF*s+m:m,oy=c.height/2;
 x.setTransform(s,0,0,s,ox,oy);x.lineCap=x.lineJoin='round';x.lineWidth=Math.max(1.75,.7/u);fleche(x,sens,coul);
 // courants marins : aplat, sans dégradé (2026-12-14)
 return images[id]={c,ox,oy}}
function fleche(c,sens,coul){const X=x=>-sens*(x-9.15),Y=y=>y-48.7,P=(f,l)=>l.forEach(([x,y],i)=>f[i?'lineTo':'moveTo'](X(x),Y(y))),tige=new Path2D,tete=new Path2D,tout=new Path2D;
 const pointe=f=>{f.lineTo(X(27.7),Y(39.01));f.lineTo(X(27.8),Y(33.63));f.bezierCurveTo(X(27.8),Y(33.63),X(20.11),Y(43.68),X(10.55),Y(48.02));f.lineTo(X(9.31),Y(48.4));f.bezierCurveTo(X(20.04),Y(53.58),X(26.74),Y(64.37),X(26.74),Y(64.37));f.lineTo(X(27.01),Y(58.99))};
 P(tige,[[204.55,49.9],[26.49,40.1],[26.16,59.06],[204.55,53.71]]);tige.closePath();tete.moveTo(X(27.64),Y(40.16));pointe(tete);tete.closePath();
 tout.moveTo(X(204.55),Y(49.9));tout.lineTo(X(27.64),Y(40.16));pointe(tout);tout.lineTo(X(204.55),Y(53.71));tout.closePath();
 c.fillStyle=c.strokeStyle='#1a1a1a';for(const[f,dy]of[[tige,4],[tete,3]]){c.save();c.translate(-1,dy);c.fill(f);c.stroke(f);c.restore()}c.fillStyle=coul||'#fff';c.strokeStyle='#000';c.fill(tout);c.stroke(tout)}
// apparition, disparition, décalage entre deux flèches, reprise de la file (secondes)
const LF=195.4,FON=.7,FOF=.62,DEC=.39,REP=1.7;
const eclat=t=>{let o=0;for(let x=((t%REP)+REP)%REP;x<FON+FOF;x+=REP)o=Math.max(o,x<FON?lisse(x/FON):lisse(1-(x-FON)/FOF));return o};
// n° de la flèche = ordre d'allumage ; milieu de la file en longitude, latitude ; taille ; sens 1 = vers l'est ; a = présence
function rang(pas,w,hh,r,l,f,taille,sens,a,coul,NF=w<450?3:4){if(a<.01)return;const u=w/1400*(w<450?1.12:.84)*taille,L=(LF+10)*u;
 for(let i=0;i<NF;i++){const o=a*M.app*(pas?eclat(tV/60-i*DEC):1);if(o<.004)continue;
  const im=imageFleche(u,r,sens,coul);vx.globalAlpha=o;vx.drawImage(im.c,r*(pX(l)*w+sens*L*(i-(NF-1)/2)+sens*LF/2*u)-im.ox,r*pY(f)*hh-im.oy)}
 vx.globalAlpha=1}
// alizés : bourrasques tracées en code, chacune d'un seul tenant. Ses filets partent ensemble de l'est et avancent vers l'ouest (chacun à sa
// vitesse), la queue effilée suivant la tête : on ne voit qu'un tronçon ; toutes les têtes atteignent leur boucle au même instant, puis les queues
// continuent jusqu'au bout et la bourrasque se referme dans ses boucles. Deux bourrasques à la fois, décalées d'un demi-cycle.
// Pendant El Niño : plus petites et plus lentes. Sans animation : une bourrasque entière, fixe.
// filets (du haut vers le bas) : décalage vertical, départ à l'est, arrêt à l'ouest (les filets extérieurs s'arrêtent avant), rayon de la boucle
// (+ vers le haut, - vers le bas : toujours vers l'extérieur de la bourrasque), retard (s) ; unités ≈ px du fond Miller
const FILETS=[[-16,560,85,20,0],[-4,620,15,12,.45],[8,580,0,-12,.9],[20,500,30,-11,1.3],[31,470,100,-17,1.75]],FV=270,FLONG=300,FEFFIL=170,FX=300,FTAILLE=.8;
const filets=FILETS.map(([dy,L,x0,R,ret])=>{const p=[];for(let x=L;x>x0;x-=3)p.push([x,dy+Math.sin(x/85+dy)*2.4]);
 if(R){const a=Math.abs(R),sg=Math.sign(R),y0=p.length?p[p.length-1][1]:dy;for(let t=0;t<=1.0001;t+=.015){const th=Math.PI/2+t*1.75*Math.PI,rr=a*(1-.6*t);p.push([x0+rr*Math.cos(th),y0+sg*(rr*Math.sin(th)-a)])}}
 let S=0;const s=p.map((q,k)=>k?S+=Math.hypot(q[0]-p[k-1][0],q[1]-p[k-1][1]):0);return{p,s,S,ret}});
let phaseV=0;function rafales(pas,w,hh,r,l,f,taille){const u=w/1400*(w<450?1.12:.84)*taille*FTAILLE,cx=pX(l)*w,cy=pY(f)*hh,ep=(w<450?1.25:1.5)*Math.sqrt(taille)*r,v=FV*(.55+.45*taille),fixe=calme||!(pas||tV);
 // cycle : la tête parcourt le filet, puis la queue la rejoint dans la boucle ; aucune pause. La phase avance image par image
 // (et non d'après le temps total) : la vitesse peut changer pendant la transition vers El Niño sans saut ni accélération
 const Smax=Math.max(...filets.map(f=>f.S)),tA=Smax/v,per=tA*(Smax+FLONG)/Smax;if(pas)phaseV=(phaseV+pas/60/per)%1;
 vx.save();vx.setTransform(r,0,0,r,0,0);vx.strokeStyle='#1d1d1b';vx.lineCap='round';vx.lineJoin='round';vx.globalAlpha=M.app;
 const X=q=>cx+(q[0]-FX)*u,Y=q=>cy+q[1]*u;
 for(const dec of fixe?[0]:[0,.5]){const T=((phaseV+dec)%1)*per;
  for(const fl of filets){let tete=fl.S,queue=0;
   if(!fixe){const h=fl.S*T/tA;tete=Math.min(fl.S,h);queue=Math.max(0,h-FLONG*fl.S/Smax)}
   if(queue>=fl.S||tete<=0)continue;
   for(let k=1;k<fl.p.length;k++){const sk=fl.s[k];if(sk<queue||fl.s[k-1]>tete)continue;
    // épaisseur : queue effilée, bout arrondi
    const q=fixe?1:Math.min(1,(sk-queue)/FEFFIL),b=Math.min(1,(tete-sk)/10+.35),fin=Math.min(1,(fl.S-sk)/14+.3);
    vx.lineWidth=ep/r*Math.max(.18,lisse(q))*Math.min(b,fin);vx.beginPath();vx.moveTo(X(fl.p[k-1]),Y(fl.p[k-1]));vx.lineTo(X(fl.p[k]),Y(fl.p[k]));vx.stroke()}}}
 vx.restore();vx.globalAlpha=1}
// courants marins : flèches colorées, immobiles et toutes identiques (même tracé, même taille) ; vents : flèches blanches animées
// Humboldt : une flèche, du Chili vers le Pérou (milieu en longitude, latitude ; inclinaison en degrés par rapport au nord, vers l'est)
const EAU='#68b2cf',CHAUD='#a02d14',HUM=[281,-35.5,7],HUMEN=.4;   // HUMEN : réduction de la flèche de Humboldt pendant El Niño
function humboldt(w,hh,r,a,taille=1){if(a<.01)return;const u=w/1400*(w<450?1.12:.84)*taille,im=imageFleche(u,r,1,EAU);
 vx.save();vx.globalAlpha=a*M.app;vx.translate(r*pX(HUM[0])*w,r*pY(HUM[1])*hh);vx.rotate((HUM[2]-90)*rad);vx.drawImage(im.c,r*LF*u/2-im.ox,-im.oy);vx.restore()}
// noms des courants au survol : un bouton transparent sur chaque flèche (ou file de flèches) ; M.ouvert = infobulles disponibles
const COUR=(()=>{const boite=document.createElement('div'),bulle=document.createElement('div');boite.className='courants';bulle.className='bulle';bulle.setAttribute('role','status');let ouvert=null,minuteur=0,cle='';
 const fermer=()=>{clearTimeout(minuteur);ouvert=null;bulle.style.display='none'};
 const caler=()=>{if(!ouvert)return;const p=ouvert,W=cv.clientWidth,w=bulle.offsetWidth,h=bulle.offsetHeight,haut=p.y-p.h/2-h-4;bulle.style.transform=`translate(${Math.max(4,Math.min(W-w-4,p.x-w/2)).toFixed(1)}px,${(haut<4?p.y+p.h/2+4:haut).toFixed(1)}px)`};
 const ouvrir=p=>{clearTimeout(minuteur);ouvert=p;bulle.textContent=p.nom;bulle.style.display='block';caler()};
 const ps=['Déplacement du courant chaud','Courant de Humboldt'].map(nom=>{const b=document.createElement('button'),p={nom,b};b.type='button';b.setAttribute('aria-label',nom);
  b.onpointerenter=e=>{if(e.pointerType!='touch')ouvrir(p)};b.onpointerleave=e=>{if(e.pointerType!='touch')fermer()};b.onfocus=()=>{if(b.matches(':focus-visible'))ouvrir(p)};b.onblur=fermer;
  b.onclick=()=>{ouvrir(p);if(matchMedia('(hover:none)').matches)minuteur=setTimeout(fermer,4000)};boite.append(b);return p});
 boite.append(bulle);$('#miller').append(boite);document.addEventListener('pointerdown',e=>{if(!boite.contains(e.target))fermer()});
 return(w,hh,chaud,froid)=>{const c=[w,hh,chaud,froid].join();if(c==cle)return;cle=c;boite.classList.toggle('vif',chaud||froid);const u=w/1400*(w<450?1.12:.84);
  [[chaud,203,-15.5,2*(LF+10)*u,36],[froid,HUM[0],HUM[1],40,LF*u*(chaud?1-HUMEN:1)+10]].forEach(([v,l,f,L,H],i)=>{const p=ps[i];p.x=pX(l)*w;p.y=pY(f)*hh;p.h=H;Object.assign(p.b.style,{display:v?'block':'none',left:p.x-L/2+'px',top:p.y-H/2+'px',width:L+'px',height:H+'px'});if(!v&&ouvert==p)fermer()});caler()}})();
function vents(pas){const r=devicePixelRatio||1,w=cv.clientWidth,hh=cv.clientHeight,n=M.nino;tV+=pas;vx.setTransform(1,0,0,1,0,0);vx.clearRect(0,0,cv.width,cv.height);const ok=M.ouvert!==0&&M.app>.9;COUR(w,hh,ok&&n>.9,ok);if(!w||M.app<=0)return;
 rafales(pas,w,hh,r,209+20*n,9+6.5*n,1-.42*n);                 // alizés, deux fois plus petits pendant El Niño
 humboldt(w,hh,r,1,1-HUMEN*n);                 // Humboldt : plus petit pendant El Niño
 rang(0,w,hh,r,203,-15.5,1,1,lisse(Math.max(0,n*2-1)),CHAUD,2);        // El Niño : l'eau chaude part vers l'est
}

// --- mise en page
const scene = $('.vn-scene'), leg = $('.vn-leg'), plans = {d: $('#dessin'), g: $('#glob'), m: $('#miller')};
let hFen = 0, lCol = 0;
const colCote = document.createElement('div'); colCote.className = 'vn-cotecol';
const srcs = module.nextElementSibling && module.nextElementSibling.classList.contains('vert-globe-nino-sources') ? module.nextElementSibling : null;
function dimensionner() {
  const l = module.clientWidth, h = innerHeight;
  // la barre d'adresse des mobiles fait varier la hauteur : on ne redimensionne que pour un vrai changement
  if (l === lCol && Math.abs(h - hFen) < 130) return;
  lCol = l; hFen = h;
  // data-reserve (pages autonomes) : sélecteur du titre au-dessus du globe, dont la hauteur (une ou deux lignes selon la largeur) est retirée au globe
  const tit = module.dataset.reserve && document.querySelector(module.dataset.reserve), res = tit ? tit.getBoundingClientRect().height + parseFloat(getComputedStyle(tit).marginBottom) : 0;
  // data-legende="cote" (page autonome) : légende à droite du globe, à sa hauteur, dès que la place le permet ; sinon dessous comme ailleurs
  const cote = module.dataset.legende === 'cote' && l >= 600, LG = cote ? 0 : LEGENDE; module.classList.toggle('vn-cote', cote);
  // côté : légende puis sources et signature dans une colonne à droite du globe ; sinon chacun reprend sa place (légende sous le globe, sources après le module)
  if (cote !== !!colCote.parentNode) {
    if (cote) { scene.after(colCote); colCote.append(leg); if (srcs) colCote.append(srcs); }
    else { scene.after(leg); if (srcs) module.after(srcs); colCote.remove(); }
  }
  const w = Math.round(Math.min(l - (cote ? LEG_COTE : 0), (h * 0.9 - LG - res) * 1400 / 1650));
  module.style.setProperty('--vn-w', w + 'px'); module.style.setProperty('--vn-h', Math.round(w * 1650 / 1400 + LG) + 'px');
  // premiers paragraphes avant la carte (repère vide en tête) : le 1er texte commence une hauteur d'écran après la fin du paragraphe précédent
  // (il apparaît en bas quand l'autre sort par le haut) ; mesuré, car les marges du site et de l'aperçu diffèrent
  const av = module.previousElementSibling;
  if (module.querySelector('.vn-vide') && av) {
    const e = module.getBoundingClientRect().top - av.getBoundingClientRect().bottom;
    module.style.setProperty('--vn-debut', Math.max(0, h - e - Math.round(w * 1650 / 1400 + LEGENDE)) + 'px');
  }
  dessinerGlobe(); rendreM(); tailleV(); applique = -1;
}
// --- avancement : un passage déclenche l'étape suivante en arrivant devant l'image ; la transition se déroule ensuite seule (retour en remontant)
const passages = [...module.querySelectorAll('.vn-passage')], borne = x => Math.max(0, Math.min(1, x)), bt = (k, a, b) => lisse(borne((k - a) / (b - a)));
let etapeVisee = 0;
// page autonome (globe-consequences.html) : data-etape fige l'image sur une étape, sans texte ni défilement
const FIXE = module.dataset.etape ? +module.dataset.etape : -1;
function mesure() {
  if (FIXE >= 0) return [FIXE, 0];
  const f = scene.getBoundingClientRect(), marge = innerHeight * 0.1; let t = 0, r = 0;
  for (const [n, p] of passages.entries()) {
    const b = p.getBoundingClientRect();
    if (!p.classList.contains('vn-vide')) r = Math.max(r, 1 - Math.max(0, b.top - f.bottom, f.top - b.bottom) / marge);   // repère vide : déclenche sans griser l'image
    const x = (f.bottom - b.top) / (f.height + Math.min(b.height, f.height));   // texte long : compté comme un texte de la hauteur de l'image, la transition part dès son début
    if (x > REG.declenche[n] - (t < etapeVisee ? 0.08 : 0)) t++;   // marge au retour : pas d'aller-retour au seuil
  }
  etapeVisee = t = Math.min(5, t);
  return [t, r];
}
// --- état de l'image pour un avancement T (0 à 5)
const C0 = 214.513, court = (a, b) => ((b - a) % 360 + 540) % 360 - 180;
let latG = 8, zoomG = 1, libre = false;
let T = 0, dim = 0, tourne = !calme, vTour = 0, lonG = -45, dLon = court(-45, C0), applique = -1, etapeLeg = -1;
function poser(T) {
  const i = Math.min(4, Math.floor(T)), p = T - i; let dessin = 0, app = 0, nino = 0;
  Object.assign(G, {pic: 0, zoom: 1, dec: 0, zones: 0, k: 1, m: 0, lat: 8, lon: lonG});
  if (i === 0) {                 // azimutale dessinée -> même projection calculée -> sphère
    const s = bt(p, 0, 1); dessin = 1 - bt(p, 0, 0.25);   // la sphère se forme dès le début (en même temps que l'image grise), le dessin s'efface sur le premier quart
    G.k = 0.5 + 0.5 * s; G.lat = 10 - 2 * s; G.lon = court(0, lonG) * s;
  } else if (i === 1) {          // la sphère se redresse, se centre sur le Pacifique et se déroule
    const k = p / 0.8, c = bt(k, 0, 0.36);
    G.lat = 8 * (1 - c); G.lon = lonG + dLon * bt(k, 0, 0.52); G.m = bt(k, 0.36, 1); app = bt(p, 0.8, 1);
  } else if (i === 2) {          // normale -> El Niño
    G.m = 1; G.lon = C0; G.lat = 0; app = 1; nino = lisse(p);
  } else if (i === 3) {          // la carte s'enroule, le globe se tourne vers les Amériques, les zones apparaissent
    const c = bt(p, 0.55, 0.9);
    app = 1 - bt(p, 0, 0.15); nino = 1; G.m = 1 - bt(p, 0.15, 0.65); G.lat = latG * c; G.zoom = 1 + (zoomG - 1) * c; G.lon = C0 + court(C0, lonG) * c; G.zones = bt(p, 0.65, 1);
  } else { G.lat = latG; G.zoom = zoomG; G.zones = kz; G.pic = bt(p, 0.5, 1) * kp; } // super El Niño : pictos des conséquences déjà connues, par-dessus les zones attendues (02_donnees/consequences-super-el-nino.csv)
  M.app = app; M.nino = nino;
  const mil = G.m >= 1;
  plans.m.style.visibility = mil ? 'visible' : 'hidden'; plans.g.style.visibility = mil || dessin >= 1 ? 'hidden' : 'visible';
  plans.d.style.visibility = dessin > 0 ? 'visible' : 'hidden'; plans.d.style.opacity = dessin;
  if (mil) rendreM(); else dessinerGlobe();
  const e = Math.round(T);
  if (e !== etapeLeg) { etapeLeg = e; if (e !== 5) { voir.z = voir.p = true; kz = kp = 1; } leg.innerHTML = e === 5 ? L6(dessinPicto(G.forme)) : LEG[e]; }
}
const doigt = matchMedia('(hover:none)').matches, fig = module.dataset.picto === 'carre' ? 'carré' : 'losange';
const AIDE = ['Faites tourner le globe',
  doigt ? 'Faites tourner le globe et touchez un ' + fig + ' pour voir le détail' : 'Faites tourner le globe et cliquez sur un ' + fig + ' pour voir le détail'];
const toile = $('#globe'), conseil = $('#aide'); toile.setAttribute('role', 'img');
// le thème de vert.eco (scroll-selection.js) prend tout glisser à la souris pour une sélection de texte et passe html/body en overflow:hidden,
// ce qui fige la page et décroche l'image collante : le glisser sur le globe ne doit pas lui parvenir
toile.addEventListener('mousedown', e => e.stopPropagation()); module.querySelector('.vn-pictos').addEventListener('mousedown', e => e.stopPropagation());
toile.setAttribute('aria-label', 'Globe interactif : conséquences d’El Niño. Flèches du clavier pour le faire tourner.'); toile.tabIndex = -1;
// --- boucle, seulement quand le module est à l'écran
let visible = false, avant = 0;
function image(t) {
  const dt = Math.min((t - avant) / 1000, 0.1); avant = t;
  const [cible, r0] = mesure(), e = cible - T;
  // l'azimutale devient globe entièrement en arrière-plan ; le globe vide (étape 1) reste en arrière-plan (grisé) : il ne porte pas d'information.
  // La couleur revient quand il se déroule en Miller (situation normale).
  const r = (T < 1 && cible >= 1) || (T > 0 && T <= 1) ? 1 : r0;
  if (calme || !e) T = cible;
  else if (Math.abs(e) > 1) T = e > 0 ? Math.max(T, cible - 1) : Math.min(T, cible + 1);  // défilement rapide : on saute les étapes dépassées, seule la dernière transition se joue
  else {                            // au rythme de chaque transition, plus vite s'il y a plusieurs étapes à rattraper
    const i = Math.max(0, Math.min(4, e > 0 ? Math.floor(T) : Math.ceil(T) - 1)), pas = dt / REG.durees[i] * (1 + 1.5 * Math.max(0, Math.abs(e) - 1));
    T = e > 0 ? Math.min(cible, T + pas) : Math.max(cible, T - pas);
  }
  // rotation : seulement globe affiché ; elle repart d'une vue fixe à chaque retour du dessin ou de la Miller
  const repos = T === 1, v = tourne && repos ? -360 / REG.tour : 0;
  vTour += (v - vTour) * (1 - Math.exp(-dt * 3)); if (Math.abs(vTour) < 0.02 && !v) vTour = 0;
  if (T <= 0) { lonG = -45; vTour = 0; } else if (T >= 2 && T <= 3) { lonG = -85; latG = 8; zoomG = 1; vTour = 0; }
  else if (T >= 1 && T < 2) { const d = vTour * dt; lonG += d; dLon -= d; }
  // conséquences (étapes 5 et 6) : le globe se manipule ; il tourne seul tant qu'on n'y a pas touché
  if (T >= 4) {
    if (!libre) { G.tourne = tourne ? 1 : 0; G.vl = G.vf = G.actif = 0; G.ret = null; G.base = {lon: -85, lat: 8}; G.libre = 1; }
    else { G.pas(dt * 60); lonG = G.lon; latG = G.lat; zoomG = G.zoom; }
    vTour = 0;
  } else if (libre) { libre = false; G.tourne = G.vl = G.vf = G.actif = G.libre = 0; G.ret = null; }
  if (T <= 1 || T >= 2) dLon = court(lonG, C0);
  if (T >= 4 && !libre) { applique = -1; }
  // fondu des couches activées ou désactivées depuis la légende
  for (const [k, v] of [['z', voir.z], ['p', voir.p]]) { const c = v ? 1 : 0, a = k === 'z' ? kz : kp, n = calme || Math.abs(c - a) < 0.01 ? c : a + (c - a) * (1 - Math.exp(-dt * 8)); if (k === 'z') kz = n; else kp = n; }
  const cle = T + ':' + lonG + ':' + kz + ':' + kp; if (cle !== applique) { applique = cle; poser(T); }
  if (T >= 4) libre = true;
  dim = calme ? r : dim + (r - dim) * (1 - Math.exp(-dt * 9));
  scene.style.opacity = 1 - dim * (1 - REG.discret); scene.style.filter = dim > 0.01 ? 'grayscale(' + (dim * REG.gris).toFixed(3) + ')' : 'none';
  leg.style.opacity = Math.max(0, 1 - dim * 1.5) * (Math.abs(T - Math.round(T)) < 0.3 ? 1 : 0);
  const prise = T >= 4 && dim < 0.5 ? 1 : 0;
  const lisible = T >= 2 && T <= 3 && dim < 0.5 ? 1 : 0;   // infobulles des courants marins, carte nette
  if (lisible !== M.ouvert) { M.ouvert = lisible; vents(0); }
  if (prise !== etape) {
    etape = prise; G.placer(); module.classList.toggle('vn-libre', !!prise); toile.tabIndex = prise ? 0 : -1;
  }
  const cache = !prise && !lisible;
  if (cache !== fond.hasAttribute('aria-hidden')) { if (cache) fond.setAttribute('aria-hidden', 'true'); else fond.removeAttribute('aria-hidden'); }
  // indication sous le globe, tant qu'il est manipulable : tourner (globe des effets habituels) ; tourner + losanges (super El Niño)
  if (prise) { const t = AIDE[T >= 4.5 ? 1 : 0]; if (conseil.textContent !== t) conseil.textContent = t; }
  conseil.style.opacity = prise && !G.fige ? 1 : 0;   // masquée pendant qu'une infobulle est ouverte (G.fige), pour ne pas passer sur son texte
  if (M.app > 0) vents(tourne ? Math.min(3, dt * 60) : 0);
  if (visible) requestAnimationFrame(image);
}
G.forme = module.dataset.picto === 'carre' ? 'carre' : 'losange';
leg.addEventListener('click', ev => {
  const b = ev.target.closest('.vn-bascule'); if (!b) return;
  const k = b.dataset.b; voir[k] = !voir[k]; b.setAttribute('aria-pressed', String(voir[k]));
  const g = b.closest('.grille'); if (g) g.classList.toggle('vn-eteint', !voir[k]);
});
if (!await globe()) { fond.innerHTML = ''; return; }
await pacifique(); module.classList.add('vn-actif'); dimensionner();
// au chargement, on se place directement à l'étape correspondant à la page
[T, dim] = mesure(); if (T >= 2) lonG = -85; dLon = court(lonG, C0); poser(T);
addEventListener('resize', dimensionner);
if (module.dataset.reserve && document.fonts) document.fonts.ready.then(() => { lCol = 0; dimensionner(); });   // le titre peut changer de hauteur une fois la police chargée
if (window.ResizeObserver) new ResizeObserver(dimensionner).observe(module);
$('#globe').addEventListener('webglcontextlost', e => e.preventDefault());
$('#globe').addEventListener('webglcontextrestored', async () => { await globe(); applique = -1; });
$('#champ').addEventListener('webglcontextlost', e => e.preventDefault());
$('#champ').addEventListener('webglcontextrestored', async () => { await pacifique(); applique = -1; });
new IntersectionObserver(e => {
  const v = e[e.length - 1].isIntersecting;
  if (v && !visible) { visible = true; avant = performance.now(); requestAnimationFrame(image); } else visible = v;
}).observe(module);
module.vnEtat = () => [T.toFixed(2), G.lon.toFixed(0), G.m.toFixed(2), M.app.toFixed(2), M.nino.toFixed(2), G.zones.toFixed(2), dim.toFixed(2), etape, G.lat.toFixed(0), G.zoom.toFixed(2)].join(' ');
}
// les données (2 Mo) ne sont chargées qu'à l'approche du module
const mods = [...document.querySelectorAll('.vert-globe-nino:not(.vn-vu)')];
const obs = new IntersectionObserver(es => {
  if (!es.some(e => e.isIntersecting)) return;
  obs.disconnect();
  const s = document.createElement('script'); s.src = BASE + 'donnees.js';
  s.onload = () => mods.forEach(m => { m.classList.add('vn-vu'); demarrer(m).catch(e => { console.error(e); window.erreur = String(e); }); });
  document.head.appendChild(s);
}, {rootMargin: '1500px 0px'});
mods.forEach(m => obs.observe(m));
})();
