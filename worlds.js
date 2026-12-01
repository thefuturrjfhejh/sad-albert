'use strict';
/* WebGL shader transitions between worlds.
   Opened as a local file, browsers block WebGL from reading image files, so the
   pictures come from assets/worlds-data.js. If WebGL fails anyway, plain images take over. */
(() => {
  const SRC = [
    { url: 'assets/w-ocean.webp', fx: .40 },
    { url: 'assets/w-bottle.webp', fx: .44 },
    { url: 'assets/w-alien.webp', fx: .50 },
    { url: 'assets/w-orbit.webp', fx: .49 }
  ];
  const cv = $('#gl'), texts = $$('.wtext'), num = $('#hudNum'), tc = $('#hudTime');

  texts.forEach(el => {
    const h = $('h2', el), words = h.textContent.split(' ');
    h.setAttribute('aria-label', h.textContent); h.textContent = '';
    words.forEach((w, i) => {
      const box = document.createElement('span'); box.style.display = 'inline-block'; box.style.whiteSpace = 'nowrap';
      [...w].forEach(c => { const s = document.createElement('span'); s.className = 'ch'; s.textContent = c; box.append(s); });
      h.append(box); if (i < words.length - 1) h.append(' ');
    });
  });

  const VS = 'attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0.,1.);}';
  const FS = `
  precision highp float;
  varying vec2 v;
  uniform sampler2D A,B;
  uniform vec2 res,sa,sb,mouse;
  uniform float fa,fb,t,time,za,zb,type;
  float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
  float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*noise(p);p=p*2.03+13.1;a*=.5;}return s;}
  vec3 pic(sampler2D tex,vec2 size,float fx,vec2 uv,float zoom){
    float sc=res.x/res.y, im=size.x/size.y;
    float vis=sc>im?1.:max(sc/im, sc<1.?.52:0.);
    float vy=vis*im/sc;
    vec2 q=(uv-.5)/zoom;
    float cx=clamp(fx,vis*.5,1.-vis*.5);
    vec2 p=vec2(q.x*vis+cx, q.y*vy+.5);
    float outside=max(max(-p.y,p.y-1.),0.);
    if(p.y<0.)p.y=-p.y; if(p.y>1.)p.y=2.-p.y;
    vec3 c=texture2D(tex,clamp(p,0.,1.)).rgb;
    if(outside>0.){
      vec3 b=vec3(0.);
      for(int i=0;i<16;i++){float a=float(i)*.785;float r=i<8?.035:.085;b+=texture2D(tex,clamp(p+vec2(cos(a)*r,sin(a)*r*1.7),0.,1.)).rgb;}
      c=mix(c,b/16.,clamp(outside*30.,0.,1.))*mix(1.,.2,clamp(outside*2.8,0.,1.));
    }
    return c;
  }
  vec3 A_(vec2 uv){return pic(A,sa,fa,uv,za);}
  vec3 B_(vec2 uv){return pic(B,sb,fb,uv,zb);}
  void main(){
    vec2 uv=v;
    vec2 d=(uv-mouse)*vec2(res.x/res.y,1.);
    float md=length(d);
    uv+=normalize(d+1e-5)*sin(md*55.-time*6.)*exp(-md*11.)*.006;
    vec3 col;
    float k=sin(t*3.14159265);
    if(t<=0.001){ col=A_(uv); }
    else if(t>=.999){ col=B_(uv); }
    else if(type<.5){
      /* liquid burn: noise front with a glowing edge */
      float n=fbm(uv*vec2(res.x/res.y,1.)*3.2+time*.05);
      float front=t*1.5-.25;
      float m=smoothstep(front-.07,front+.07,n);
      vec2 w=vec2(fbm(uv*4.+time*.2)-.5, fbm(uv*4.-time*.2+7.)-.5);
      col=mix(B_(uv-w*(1.-t)*.22), A_(uv+w*t*.22), m);
      float edge=1.-smoothstep(0.,.07,abs(n-front));
      col+=edge*vec3(.35,.7,1.)*1.1*k;
    } else if(type<1.5){
      /* four shutters, like a four-panel post */
      float i=floor(uv.x*4.);
      float l=clamp(t*1.6-i*.2,0.,1.);
      l=l<.5?4.*l*l*l:1.-pow(-2.*l+2.,3.)/2.;
      float dir=mod(i,2.)<.5?1.:-1.;
      float y=dir>0.?uv.y:1.-uv.y;
      vec2 off=vec2(0.,dir);
      if(y<l) col=B_(uv+off*(1.-l)*.6); else col=A_(uv-off*l*.6);
      float line=1.-smoothstep(0.,.004,abs(y-l));
      col+=line*step(.001,l)*step(l,.999)*vec3(1.);
      float gap=1.-smoothstep(0.,.006*k+.0001,min(fract(uv.x*4.),1.-fract(uv.x*4.))/4.);
      col*=1.-gap*k;
    } else {
      /* hyper zoom with chromatic split */
      vec3 acc=vec3(0.);
      float m=smoothstep(.38,.62,t);
      for(int i=0;i<10;i++){
        float f=float(i)/10.;
        float s=1.-f*k*.28;
        vec2 ua=(uv-.5)*s*(1.-t*t*.75)+.5;
        vec2 ub=(uv-.5)*s*(1.+(1.-t)*(1.-t)*.9)+.5;
        vec2 ca=(uv-.5)*.035*k;
        vec3 a=vec3(A_(ua+ca).r,A_(ua).g,A_(ua-ca).b);
        vec3 b=vec3(B_(ub+ca).r,B_(ub).g,B_(ub-ca).b);
        acc+=mix(a,b,m);
      }
      col=acc/10.+pow(k,6.)*.22;
    }
    col+=(hash(uv*res+time)-.5)*.035;
    float vig=1.-dot(v-.5,v-.5)*.55;
    gl_FragColor=vec4(col*vig,1.);
  }`;

  const gl = cv.getContext('webgl', { antialias: false, powerPreference: 'high-performance' });
  let prog, U = {}, tex = [], sizes = [], ready = false, loading = false;

  function init() {
    if (!gl) return false;
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.error(gl.getShaderInfoLog(s)); return null; } return s; };
    const vs = sh(gl.VERTEX_SHADER, VS), fs = sh(gl.FRAGMENT_SHADER, FS);
    if (!vs || !fs) return false;
    prog = gl.createProgram(); gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false;
    gl.useProgram(prog);
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(prog, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    for (const n of ['A', 'B', 'res', 'sa', 'sb', 'mouse', 'fa', 'fb', 't', 'time', 'za', 'zb', 'type']) U[n] = gl.getUniformLocation(prog, n);
    gl.uniform1i(U.A, 0); gl.uniform1i(U.B, 1);
    return true;
  }
  let useGL = init();
  let plain = null;
  function usePlainImages() {
    if (plain) return;
    useGL = false;
    plain = SRC.map(s => {
      const im = document.createElement('img');
      im.src = s.url; im.alt = '';
      Object.assign(im.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', objectFit: 'cover', objectPosition: s.fx * 100 + '% 50%', opacity: 0 });
      cv.parentNode.insertBefore(im, cv);
      return im;
    });
    cv.style.display = 'none';
  }
  if (!useGL) usePlainImages();
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); usePlainImages(); });

  function upload(img, i) {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
    for (const [k, val] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, val);
    tex[i] = t; sizes[i] = [img.width, img.height];
  }

  function load() {
    if (loading) return; loading = true;
    const start = urls => {
      let n = 0;
      urls.forEach((url, i) => {
        const img = new Image();
        img.onload = () => {
          if (useGL) { try { upload(img, i); } catch (err) { console.warn('WebGL unavailable for images', err.name); usePlainImages(); } }
          if (++n === SRC.length) ready = true;
        };
        img.onerror = usePlainImages;
        img.src = url;
      });
    };
    if (location.protocol !== 'file:') return start(SRC.map(s => s.url));
    const tag = document.createElement('script');
    tag.src = 'assets/worlds-data.js';
    tag.onload = () => start(window.WORLD_DATA);
    tag.onerror = () => { usePlainImages(); ready = true; };
    document.head.append(tag);
  }
  new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { load(); o.disconnect(); } }, { rootMargin: '250% 0px' }).observe($('#worlds'));

  resizers.push(() => {
    const st = $('#worlds .stage'), d = Math.min(devicePixelRatio || 1, VW < 700 ? 1.5 : 1.25) * (LITE ? .65 : 1);
    cv.width = Math.round(st.clientWidth * d); cv.height = Math.round(st.clientHeight * d);
    if (useGL) gl.viewport(0, 0, cv.width, cv.height);
  });

  scene('#worlds', (p, t) => {
    load();
    const n = SRC.length, pos = p * (n - 1);
    let i = Math.min(n - 2, Math.floor(pos)), f = pos - i;
    const k = ease(seg(f, .3, .78));
    const current = k > .5 ? i + 1 : i;
    num.textContent = `WORLD 0${current + 1} / 0${n}`;
    const fr = Math.floor(p * 5000);
    tc.textContent = [Math.floor(fr / 86400), Math.floor(fr / 1440) % 60, Math.floor(fr / 24) % 60, fr % 24].map(x => String(x).padStart(2, '0')).join(':');

    texts.forEach((el, j) => {
      let show = 0, dir = 1;
      if (j === i) { show = 1 - seg(f, .24, .46); dir = -1; }
      else if (j === i + 1) show = seg(f, .62, .9);
      const chars = $$('.ch', el);
      chars.forEach((c, m) => {
        const local = easeOut(clamp(show * 1.8 - (m / chars.length) * .8));
        c.style.opacity = local;
        c.style.transform = `translateY(${(1 - local) * .8 * dir}em) rotate(${(1 - local) * 14 * dir}deg)`;
      });
      $('p', el).style.opacity = clamp(show * 2 - 1);
    });

    if (plain) {
      /* simple wipe between plain images */
      plain.forEach((im, j) => {
        im.style.opacity = j === i || j === i + 1 ? 1 : 0;
        im.style.clipPath = j === i + 1 ? `inset(0 0 0 ${(1 - k) * 100}%)` : 'none';
      });
      return;
    }
    if (!ready) return;
    const za = 1.02 + clamp((pos - i + .3) / 1.3) * .1, zb = 1.02 + clamp((pos - i - .7) / 1.3) * .1;
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex[i]);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tex[i + 1]);
    gl.uniform2f(U.res, cv.width, cv.height);
    gl.uniform2f(U.sa, ...sizes[i]); gl.uniform2f(U.sb, ...sizes[i + 1]);
    gl.uniform1f(U.fa, SRC[i].fx); gl.uniform1f(U.fb, SRC[i + 1].fx);
    gl.uniform2f(U.mouse, FINE ? mouse.x / VW : -9, FINE ? 1 - mouse.y / VH : -9);
    gl.uniform1f(U.t, k); gl.uniform1f(U.time, t % 1000);
    gl.uniform1f(U.za, za); gl.uniform1f(U.zb, zb);
    gl.uniform1f(U.type, i);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  });
})();
