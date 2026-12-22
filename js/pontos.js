/* Dexter Tech: cenas de pontos em WebGL2 puro, sem biblioteca.
   1) Folhas: tres paginas de autos feitas de pontos, sendo lidas; o cursor bagunca e elas se arrumam.
   2) Tunel: corredor de paginas que o scroll atravessa. */
(function () {
  'use strict';
  const PARADO = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const DPR = Math.min(devicePixelRatio || 1, innerWidth < 760 ? 1.75 : 2);
  const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const T15 = Math.tan(15 * Math.PI / 180);          // meia abertura de uma camera de 30 graus

  function programa(gl, vs, fs) {
    const p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const o = gl.createShader(t); gl.shaderSource(o, '#version 300 es\nprecision highp float;\n' + s); gl.compileShader(o);
      if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o));
      gl.attachShader(p, o);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i).name; u[a.replace('[0]', '')] = gl.getUniformLocation(p, a); }
    return { p, u };
  }
  function atributo(gl, prog, nome, dados, tam) {
    const l = gl.getAttribLocation(prog, nome); if (l < 0) return;
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, dados, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, tam, gl.FLOAT, false, 0, 0);
  }
  function contexto(cv) {
    const gl = cv.getContext('webgl2', { alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: 'high-performance' });
    if (!gl) return null;
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.DEPTH_TEST); gl.clearColor(0, 0, 0, 0);
    return gl;
  }
  const persp = (asp, n = .05, f = 80) => { const c = 1 / T15; return new Float32Array([c / asp, 0, 0, 0, 0, c, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]); };
  function pose(x, y, z, rx, ry, rz, s) {
    const a = Math.cos(rx), b = Math.sin(rx), c = Math.cos(ry), d = Math.sin(ry), e = Math.cos(rz), f = Math.sin(rz);
    return [c * e * s, (a * f + b * d * e) * s, (b * f - a * d * e) * s, 0, -c * f * s, (a * e - b * d * f) * s, (b * e + a * d * f) * s, 0, d * s, -b * c * s, a * c * s, 0, x, y, z, 1];
  }
  const PONTO = `in vec3 vC; in float vA; out vec4 o;
    void main(){ vec2 q=gl_PointCoord-.5; float r=dot(q,q); if(r>.25) discard; float a=min(1.,exp(-11.*r)*vA); o=vec4(vC*a,a); }`;

  /* ---------- 1) folhas ---------- */
  const LARG = 2.1, ALT = 2.95, DOBRA = .42;
  function folha(n, idx, pos, info, k, sem) {
    let s = sem; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    /* linhas do texto: [y, x inicial, comprimento, tipo] */
    const linhas = []; let y = ALT / 2 - .36;
    linhas.push([y, -LARG / 2 + .5, 1.1, 2]); y -= .3;
    const curta = [5, 10, 14], marca = [8, 4, 11][idx % 3];
    for (let i = 0; y > -ALT / 2 + .42; i++) {
      const c = curta.includes(i) ? .5 + r() * .5 : 1.42 + r() * .2;
      linhas.push([y, -LARG / 2 + .23, c, i === marca ? 3 : 1]); y -= curta.includes(i) ? .2 : .122;
    }
    linhas.push([-ALT / 2 + .24, .1, .7, 1]);
    const peso = linhas.map(l => l[2] * (l[3] === 1 ? 1 : 1.9)), total = peso.reduce((a, b) => a + b, 0);
    for (let i = 0; i < n; i++) {
      const q = r(); let x, yy, tipo;
      if (q < .2) {                                   // borda com o canto dobrado
        const per = 2 * (LARG + ALT) - DOBRA * .6; let t = r() * per; tipo = 2;
        const L = LARG / 2, A = ALT / 2;
        if (t < LARG) { x = -L + t; yy = -A; }
        else if ((t -= LARG) < ALT) { x = -L; yy = -A + t; }
        else if ((t -= ALT) < ALT - DOBRA) { x = L; yy = -A + t; }
        else if ((t -= ALT - DOBRA) < LARG - DOBRA) { x = -L + t; yy = A; }
        else { const v = r(); x = L - DOBRA + v * DOBRA; yy = A - v * DOBRA; }
        x += (r() - .5) * .014; yy += (r() - .5) * .014;
      } else if (q < .3) {                            // papel
        do { x = (r() - .5) * LARG; yy = (r() - .5) * ALT; } while (x - (LARG / 2 - DOBRA) + (yy - (ALT / 2 - DOBRA)) > DOBRA); tipo = 0;
      } else {                                        // texto
        let t = r() * total, j = 0; while (t > peso[j] && j < peso.length - 1) t -= peso[j++];
        const l = linhas[j]; let f; do { f = r(); } while (l[3] === 1 && Math.sin(f * l[2] * 31 + j * 7) > .82);   // espacos entre palavras
        x = l[1] + f * l[2]; yy = l[0] + (r() - .5) * (l[3] === 1 ? .042 : .062); tipo = l[3];
      }
      pos.set([x, yy, idx], k * 3); info.set([tipo, r()], k * 2); k++;
    }
    return k;
  }

  function iniciarFolhas(cv, aoPronto, aoCarregar) {
    const gl = contexto(cv); if (!gl) return null;
    const pequeno = innerWidth < 760, N = pequeno ? 9000 : 17000, POEIRA = 700, T = N * 3 + POEIRA;
    const pos = new Float32Array(T * 3), info = new Float32Array(T * 2);
    let k = 0; for (let i = 0; i < 3; i++) k = folha(N, i, pos, info, k, 11 + i * 97);
    for (let i = 0; i < POEIRA; i++, k++) { pos.set([(Math.random() - .5) * 15, (Math.random() - .5) * 8, 3], k * 3); info.set([4, Math.random()], k * 2); }
    const { p, u } = programa(gl, `
      in vec3 aPos; in vec2 aInfo; uniform mat4 uP, uM[3]; uniform vec3 uRastro[10];
      uniform float uT,uMonta,uEspalha,uTam,uAsp,uAnel,uDist,uLe[3]; out vec3 vC; out float vA;
      void main(){
        float r=aInfo.y, r2=fract(sin(r*91.7)*43758.5453), k=aInfo.x; int s=int(aPos.z+.5);
        vec3 branco=vec3(.86,.9,.96), ciano=vec3(.302,.757,.933); vec3 w; float b;
        float e=clamp((uMonta-r*.45)/.55,0.,1.); e=e<.5?4.*e*e*e:1.-pow(-2.*e+2.,3.)/2.;
        if(k>3.5){ w=vec3(aPos.x+sin(uT*.2+r*40.)*.2, mod(aPos.y+4.+uT*(.03+r*.05),8.)-4., -uDist-3.+r2*5.); b=.1+r*.35; b*=e; vC=mix(branco,ciano,step(.72,r2)); }
        else {
          vec3 l=vec3(aPos.xy, .06*sin(aPos.x*1.7+uT*.8+float(s)*2.)+.05*sin(aPos.y*1.3-uT*.6));
          vec3 casa=(uM[s]*vec4(l,1.)).xyz;
          float a=r*6.2831853, rr=uAnel*(1.+(r2-.5)*.05);
          vec3 anel=vec3(sin(a)*rr,cos(a)*rr,-uDist);
          w=mix(anel,casa,e)+vec3(sin(r*40.+uT*.3),cos(r*31.),.8+r2*1.4)*sin(e*3.14159)*.5;
          w+=(normalize(vec3(casa.xy-vec2(uM[0][3][0],0.),.5)+1e-4)*2.4+vec3(0.,1.2*(r-.3),2.6*r2))*uEspalha*uEspalha;
          /* a leitura: uma faixa clara desce a pagina; a linha do prazo acende e fica */
          float d=aPos.y-uLe[s], faixa=exp(-d*d*90.), lido=step(aPos.y,99.)*smoothstep(-.02,.12,d);
          b = k<.5?.16 : k<1.5?.62 : k<2.5?.8 : .75;
          b*=.62+r2*.6; b*= s==0?1.:.62; b+=faixa*(k<.5?.35:.85);
          vC=mix(branco,ciano,k>2.5?lido:faixa*.75); if(k>2.5) b+=lido*.8;
          b=mix(.55,b,e)*(1.-uEspalha*.85);
        }
        vec4 c=uP*vec4(w,1.); vec2 ndc=c.xy/c.w, emp=vec2(0.); float ac=0.;
        for(int i=0;i<10;i++){ vec3 t=uRastro[i]; if(t.z<=0.) continue; vec2 dv=(ndc-t.xy)*vec2(uAsp,1.); float f=exp(-dot(dv,dv)/.016)*t.z; ac+=f; emp+=normalize(dv+1e-5)*f; }
        if(k<3.5){ ac=min(ac,1.4)*e; float g=(r2-.5)*2.4; emp=mat2(cos(g),sin(g),-sin(g),cos(g))*emp*e; w.xy+=emp*(.3+r2*.7)*.6; w.z+=ac*(.3+r2*1.5)*.7; b+=ac*.35; }
        gl_Position=uP*vec4(w,1.); vA=b;
        gl_PointSize=min(uTam*(.55+r2*r2*1.1)*(k>2.5&&k<3.5?1.25:1.)/-w.z, 18.);
      }`, PONTO);
    gl.useProgram(p); atributo(gl, p, 'aPos', pos, 3); atributo(gl, p, 'aInfo', info, 2);
    let W = 1, H = 1, asp = 1, dist = 10;
    function medir() {
      W = cv.clientWidth; H = cv.clientHeight; asp = W / H; cv.width = W * DPR; cv.height = H * DPR;
      gl.viewport(0, 0, cv.width, cv.height); gl.uniformMatrix4fv(u.uP, false, persp(asp)); gl.uniform1f(u.uAsp, asp);
      gl.uniform1f(u.uDist, dist); gl.uniform1f(u.uAnel, 92 * (2 * dist * T15 / H)); gl.uniform1f(u.uTam, (pequeno ? 17 : 21) * DPR * Math.max(.75, H / 820));
    }
    medir(); addEventListener('resize', medir);

    const rastro = Array.from({ length: 9 }, () => ({ x: 0, y: 0, f: 0, t: 9 })), buf = new Float32Array(30);
    let ri = 0, px = 0, py = 0, dentro = false, vivo = 0, ux = 9, uy = 9, incX = 0, incY = 0;
    const alvo = cv.parentElement;
    const mover = ev => {
      const q = cv.getBoundingClientRect(); px = (ev.clientX - q.left) / q.width * 2 - 1; py = 1 - (ev.clientY - q.top) / q.height * 2; dentro = true;
      const m = Math.hypot(px - ux, py - uy); if (m > .03) { const t = rastro[ri++ % 9]; t.x = px; t.y = py; t.t = 0; t.f = Math.min(1, .4 + m * 5); ux = px; uy = py; }
    };
    alvo.addEventListener('pointermove', mover); alvo.addEventListener('pointerleave', () => dentro = false);

    const M = new Float32Array(48), le = new Float32Array(3);
    const t0 = performance.now(); let ant = t0, t = 0, pronto = false, esp = 0;
    function quadro(agora) {
      requestAnimationFrame(quadro);
      const dt = Math.min(.05, (agora - ant) / 1000); ant = agora;
      const alvoE = lim(scrollY / H); esp += (alvoE - esp) * (1 - Math.exp(-dt * 8));
      if (alvoE >= 1 && esp > .99) return;
      t += dt;
      const real = (agora - t0) / 1000, monta = PARADO ? 1 : lim((real - .1) / 2.5);                    // relogio de verdade: PC lento nao fica preso no anel
      if (aoCarregar) aoCarregar(PARADO ? 1 : lim(real / .95));
      if (!pronto && (PARADO || real > 1)) { pronto = true; aoPronto(); }
      const kk = 1 - Math.exp(-dt * 2.5); incX += ((dentro ? px : 0) - incX) * kk; incY += ((dentro ? py : 0) - incY) * kk;
      const cel = asp < .85, meio = !cel && asp < 1.35, s = cel ? .54 : meio ? .8 : 1, meia = dist * T15 * asp;
      const bx = cel ? .15 : meia * (meio ? .56 : .6), by = cel ? -1.42 : -.05, tt = PARADO ? 0 : t, on = (a, v) => Math.sin(tt * v + a);
      M.set(pose(bx, by + on(0, .7) * .05, -dist, -.06 - incY * .1, -.32 + incX * .16, .045 + on(1, .4) * .012, s), 0);
      M.set(pose(bx + 1.75 * s, by + .42 * s + on(2, .6) * .07, -dist - 1.5, -.04 - incY * .07, -.5 + incX * .13, -.09 + on(3, .4) * .015, s), 16);
      M.set(pose(bx - 1.32 * s, by + .55 * s + on(4, .5) * .07, -dist - 2.4, -.08 - incY * .07, -.12 + incX * .13, .12 + on(5, .4) * .015, s), 32);
      for (let i = 0; i < 3; i++) { const c = ((tt - 2.6 - i * 1.1) / 5.2); le[i] = PARADO ? -1.7 : c < 0 ? 1.9 : 1.75 - (c % 1.35) * 3.5; }
      rastro.forEach((r, i) => { r.t += dt; const v = lim((r.t - .1) / 1.6); buf.set([r.x, r.y, PARADO ? 0 : r.f * (1 - v * v * (3 - 2 * v))], i * 3); });
      vivo += ((dentro && !PARADO ? .4 : 0) - vivo) * (1 - Math.exp(-dt * 6)); buf.set([px, py, vivo], 27);
      gl.uniform1f(u.uT, tt); gl.uniform1f(u.uMonta, monta); gl.uniform1f(u.uEspalha, PARADO ? 0 : esp);
      gl.uniformMatrix4fv(u.uM, false, M); gl.uniform1fv(u.uLe, le); gl.uniform3fv(u.uRastro, buf);
      gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.POINTS, 0, T);
    }
    requestAnimationFrame(quadro);
    return true;
  }

  /* ---------- 2) tunel ---------- */
  function iniciarTunel(cv, progresso) {
    const gl = contexto(cv); if (!gl) return null;
    const pequeno = innerWidth < 760, QUADROS = 30, PASSO = 1.5, PQ = pequeno ? 620 : 1150, PAREDE = pequeno ? 9000 : 20000, T = QUADROS * PQ + PAREDE;
    const pos = new Float32Array(T * 3), info = new Float32Array(T * 2); let k = 0;
    const L = 2.5, A = 1.42, D = .7; let s = 77; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let q = 0; q < QUADROS; q++) for (let i = 0; i < PQ; i++, k++) {          // molduras: a pagina de canto cortado
      let t = r() * (4 * (L + A) - 2 * D + D * 1.42), x, y;
      if (t < 2 * L) { x = -L + t; y = -A; } else if ((t -= 2 * L) < 2 * A) { x = -L; y = -A + t; }
      else if ((t -= 2 * A) < 2 * A - D) { x = L; y = -A + t; } else if ((t -= 2 * A - D) < 2 * L - D) { x = -L + t; y = A; }
      else { const v = r(); x = L - D + v * D; y = A - v * D; }
      const g = r() < .2 ? .09 : .016;
      pos.set([x + (r() - .5) * g, y + (r() - .5) * g, -q * PASSO + (r() - .5) * g], k * 3); info.set([q % 5 === 4 ? 2 : 1, r()], k * 2);
    }
    const tracos = []; for (let i = 0; i < 520; i++) tracos.push([Math.floor(r() * 4), r() * 2 - 1, -r() * QUADROS * PASSO, .25 + r() * .8]);
    for (let i = 0; i < PAREDE; i++, k++) {                                       // paredes: linhas de texto correndo para o fundo
      const c = tracos[Math.floor(r() * tracos.length)], z = c[2] - r() * c[3], j = (r() - .5) * .02, f = 1.08; let x, y;
      if (c[0] === 0) { x = c[1] * L; y = -A * f; } else if (c[0] === 1) { x = c[1] * (L - D); y = A * f; } else if (c[0] === 2) { x = -L * f; y = c[1] * A; } else { x = L * f; y = Math.min(c[1] * A, A - D); }
      pos.set([x + j, y + j, z], k * 3); info.set([0, r()], k * 2);
    }
    const { p, u } = programa(gl, `
      in vec3 aPos; in vec2 aInfo; uniform mat4 uP; uniform float uZ,uT,uTam,uPx,uSx,uAbre,uGx,uGy; out vec3 vC; out float vA;
      void main(){
        float r=aInfo.y, r2=fract(sin(r*91.7)*43758.5453), k=aInfo.x; vec3 w=aPos; w.z+=uZ; float d=-w.z;
        w.xy*=vec2(uSx,mix(1.35,1.,uSx)); float g=d*.05; float cs=cos(uGx*g),sn=sin(uGx*g); w.xy=mat2(cs,sn,-sn,cs)*w.xy;
        w.x+=sin(d*.16+uT*.15)*d*.035+uGx*d*.03; w.y+=cos(d*.13+uT*.12)*d*.025+uGy*d*.03;
        w.xy*=1.+uAbre*uAbre*2.6; w.xy+=vec2(sin(r*50.+uT),cos(r*37.+uT*.8))*.006;
        vC=k>1.5?vec3(.302,.757,.933):vec3(.82,.87,.95);
        float nevoa=exp(-d*.058)*smoothstep(.12,1.1,d);
        vA=(k<.5?1.05:k<1.5?1.7:2.5)*(.5+r2*.7)*nevoa*(1.-uAbre*.9);
        gl_Position=d<.1?vec4(2.,2.,2.,1.):uP*vec4(w,1.); gl_PointSize=clamp(uTam*(.6+r2*.9)/max(d,.25),1.6*uPx,13.*uPx);
      }`, PONTO);
    gl.useProgram(p); atributo(gl, p, 'aPos', pos, 3); atributo(gl, p, 'aInfo', info, 2);
    function medir() {
      const W = cv.clientWidth, H = cv.clientHeight, asp = W / H; cv.width = W * DPR; cv.height = H * DPR; gl.viewport(0, 0, cv.width, cv.height);
      gl.uniformMatrix4fv(u.uP, false, persp(asp)); gl.uniform1f(u.uSx, lim(asp / 1.75, .34, 1)); gl.uniform1f(u.uPx, DPR); gl.uniform1f(u.uTam, (pequeno ? 17 : 25) * DPR * Math.max(.75, H / 820));
    }
    medir(); addEventListener('resize', medir);
    let gx = 0, gy = 0, ax = 0, ay = 0, z = 0, ant = performance.now(), t = 0;
    cv.parentElement.addEventListener('pointermove', e => { ax = e.clientX / innerWidth * 2 - 1; ay = 1 - e.clientY / innerHeight * 2; });
    let perto = false; new IntersectionObserver(e => { perto = e[0].isIntersecting; if (perto) ant = performance.now(); }, { rootMargin: '20%' }).observe(cv);
    function quadro(agora) {
      requestAnimationFrame(quadro); if (!perto) return;
      const dt = Math.min(.05, (agora - ant) / 1000); ant = agora; t += dt;
      const pr = PARADO ? .1 : progresso(), v = 1 - Math.exp(-dt * 7);
      z += (pr - z) * v; gx += (ax - gx) * dt * 2; gy += (ay - gy) * dt * 2;
      gl.uniform1f(u.uZ, -1.6 + z * 36); gl.uniform1f(u.uT, PARADO ? 0 : t); gl.uniform1f(u.uAbre, lim((z - .8) / .16));
      gl.uniform1f(u.uGx, -gx); gl.uniform1f(u.uGy, -gy);
      gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.POINTS, 0, T);
    }
    requestAnimationFrame(quadro);
    return true;
  }
  window.DexterPontos = { iniciarFolhas, iniciarTunel, PARADO, lim };
})();
