/* Dexter Tech: comportamento da pagina. Sem biblioteca, sem rastreador. */
(function () {
  'use strict';
  const { iniciarFolhas, iniciarTunel, PARADO, lim } = window.DexterPontos;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const espera = ms => new Promise(r => setTimeout(r, ms));
  const suave = (a, b, x) => { const t = lim((x - a) / (b - a)); return t * t * (3 - 2 * t); };

  /* ---------- carregamento ---------- */
  const carga = $('#carga'), nEl = $('.carga__n', carga), pts = [];
  for (let i = 0; i < 96; i++) {
    const a = i / 96 * Math.PI * 2 - Math.PI / 2, c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    c.setAttribute('cx', (92 * Math.cos(a)).toFixed(2)); c.setAttribute('cy', (92 * Math.sin(a)).toFixed(2)); c.setAttribute('r', 1.7);
    $('svg', carga).append(c); pts.push(c);
  }
  const carregar = p => { if (carga.dataset.fim) return; pts.forEach((c, i) => c.classList.toggle('on', i / 96 < p)); nEl.textContent = String(Math.round(p * 100)).padStart(3, '0'); if (p >= 1) carga.dataset.fim = 1; };
  const pronto = () => document.body.classList.add('pronto');
  let ok = null; try { ok = iniciarFolhas($('#folhas'), pronto, carregar); } catch (e) { console.warn('folhas', e); }
  if (!ok) pronto();
  setTimeout(pronto, 2500);                              // nunca prender a pagina na tela de carga

  /* ---------- topo ---------- */
  const topo = $('#topo'), menu = $('#menu'), gaveta = $('#gaveta'), escuras = $$('main > .escuro');
  let ultimo = scrollY;
  function tomTopo() {
    const y = scrollY, esc = escuras.some(s => { const r = s.getBoundingClientRect(); return r.top <= 40 && r.bottom > 40; });
    topo.dataset.tom = esc ? 'escuro' : 'claro'; topo.classList.toggle('solto', y > 30);
    const aberto = menu.getAttribute('aria-expanded') === 'true';
    if (Math.abs(y - ultimo) > 6) { topo.classList.toggle('some', y > ultimo && y > innerHeight * .8 && !aberto); ultimo = y; }
  }
  const abrir = v => { menu.setAttribute('aria-expanded', v); menu.setAttribute('aria-label', v ? 'Fechar menu' : 'Abrir menu'); gaveta.classList.toggle('abre', v); gaveta.inert = !v; };
  menu.addEventListener('click', () => abrir(menu.getAttribute('aria-expanded') !== 'true'));
  gaveta.addEventListener('click', e => e.target.closest('a') && abrir(false));
  addEventListener('keydown', e => { if (e.key === 'Escape') { abrir(false); } });
  const links = $$('.pilula a');
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) links.forEach(a => a.getAttribute('href') === '#' + e.target.id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); }), { rootMargin: '-45% 0px -50%' });
  $$('main > section').forEach(s => io.observe(s));

  /* ---------- entrada ao rolar ---------- */
  $$('.dupla,.quarteto,.bento,.pilares').forEach(g => [...g.children].forEach((c, i) => c.style.setProperty('--a', (i % 3) * .09 + 's')));
  const iv = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('ve'); iv.unobserve(e.target); } }), { rootMargin: '0px 0px -10%' });
  $$('[data-r]').forEach(e => iv.observe(e));

  /* ---------- faixa ---------- */
  const faixa = $('#faixa'), larguraFaixa = (() => { const c = faixa.innerHTML; faixa.innerHTML = c + c + c; return () => faixa.scrollWidth / 3; })();
  /* nove itens: numero impar, entao a alternancia de peso acompanha a copia */
  $$('span', faixa).forEach((s, i) => { const par = (i % 9) % 2; s.style.fontWeight = par ? 400 : 700; s.style.color = par ? 'var(--nevoa)' : 'var(--marinho)'; });
  let fx = 0, vel = 0;

  /* ---------- 01 orbita ---------- */
  const rotina = $('#rotina'), orbita = $('#orbita'), sats = $$('.sat'), frase = $('[data-palavras]');
  const palavras = [];
  (function quebrar(no) {
    [...no.childNodes].forEach(n => {
      if (n.nodeType !== 3) return quebrar(n);
      const f = document.createDocumentFragment();
      n.nodeValue.split(/(\s+)/).forEach(p => { if (!p.trim()) return f.append(p); const s = document.createElement('span'); s.className = 'p'; s.textContent = p; f.append(s); palavras.push(s); });
      n.replaceWith(f);
    });
  })(frase);

  /* ---------- 02 troca: cada tarefa sai do lado do advogado e pousa no da Dexter ---------- */
  const troca = $('#troca'), vai = $$('#vai li'), vagas = $$('.vagas li'), tempoEl = $('#tempo'); let rota = [], pV = 0;
  const medirTroca = () => { vai.forEach(e => { e.style.transform = 'none'; e.style.width = ''; }); rota = vai.map((e, i) => { const a = vagas[i].getBoundingClientRect(), b = e.getBoundingClientRect(); return { x: a.left - b.left, y: a.top - b.top, de: a.width, para: b.width }; }); };
  medirTroca(); addEventListener('resize', medirTroca); document.fonts && document.fonts.ready.then(medirTroca);
  if (PARADO) troca.classList.add('livre');

  /* ---------- 04 passos do tunel ---------- */
  const tunel = $('#implantacao'), passos = $$('#passos li'), tN = $('#tunelN');
  const progTunel = () => { const r = tunel.getBoundingClientRect(); return lim(-r.top / (r.height - innerHeight)); };
  try { iniciarTunel($('#tunel'), progTunel); } catch (e) { console.warn('tunel', e); }

  /* ---------- quadro geral ---------- */
  let ant = performance.now(), tempo = 0, pT = 0, sujo = true;
  addEventListener('scroll', () => { sujo = true; }, { passive: true }); addEventListener('resize', () => { sujo = true; });
  const fichas = $$('.ficha'); let mx = 0, my = 0, cx = 0, cy = 0;
  addEventListener('pointermove', e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; }, { passive: true });
  let yA = scrollY;
  function quadro(agora) {
    requestAnimationFrame(quadro);
    const dt = Math.min(.05, (agora - ant) / 1000); ant = agora; tempo += dt;
    if (sujo) { tomTopo(); sujo = false; }
    if (PARADO) return;
    const dy = scrollY - yA; yA = scrollY; vel += (Math.min(60, Math.abs(dy)) - vel) * .1;
    if (scrollY < innerHeight * 1.8) {
      fx = (fx + dt * (46 + vel * 14)) % larguraFaixa(); faixa.style.transform = `translate3d(${-fx}px,0,0)`;
      cx += (mx - cx) * .06; cy += (my - cy) * .06;
      fichas.forEach((f, i) => { const p = +f.dataset.prof; f.style.transform = `translate3d(${-cx * p}px,${-cy * p + Math.sin(tempo * .9 + i * 2) * 5 - scrollY * p * .008}px,0)`; });
    }
    const r = rotina.getBoundingClientRect();
    if (r.top < innerHeight && r.bottom > 0) {
      const p = lim(-r.top / (r.height - innerHeight)), corte = suave(0, 1, p / .82) * (palavras.length + 3);
      palavras.forEach((w, i) => { w.style.opacity = .16 + .84 * lim((corte - i) / 3); });
      const raio = orbita.clientWidth / 2, g = p * 200 + tempo * 5;
      sats.forEach((s, i) => { const a = (i / sats.length * 360 + g - 90) * Math.PI / 180; s.style.transform = `translate(-50%,-50%) translate(${Math.cos(a) * raio}px,${Math.sin(a) * raio}px)`; s.classList.toggle('on', Math.floor(p * 5.99) === i); });
    }
    const tb = troca.getBoundingClientRect();
    if (tb.top < innerHeight && tb.bottom > 0) {
      const pa = lim(-tb.top / (tb.height - innerHeight)); pV += (pa - pV) * (1 - Math.exp(-dt * 10));
      vai.forEach((e, i) => { const r = rota[i], t = suave(0, 1, (pV - .06 - i * .085) / .2), v = 1 - t; e.style.width = r.de + (r.para - r.de) * t + 'px'; e.style.transform = `translate(${r.x * v}px,${r.y * v - Math.sin(t * Math.PI) * 34}px) rotate(${Math.sin(t * Math.PI) * -3}deg)`; vagas[i].style.opacity = .5 * (1 - suave(.55, .75, pV)); });
      const livre = suave(.72, .88, pV); tempoEl.style.opacity = livre; tempoEl.style.transform = `translateY(${(1 - livre) * 14}px)`; troca.classList.toggle('livre', livre > .5);
    }
    const alvo = progTunel(); pT += (alvo - pT) * (1 - Math.exp(-dt * 9));
    const rt = tunel.getBoundingClientRect();
    if (rt.top < innerHeight && rt.bottom > 0) {
      tN.textContent = String(Math.round(pT * 100)).padStart(3, '0');
      passos.forEach((li, i) => {
        const fim = i === 5, c = fim ? .93 : .07 + i * .158, d = (pT - c) / .079;             // cada passo nasce no fundo, para e passa pela camera
        const op = fim ? suave(-.8, .1, d) : suave(-1, -.45, d) * (1 - suave(.5, .98, d));
        const esc = fim ? .8 + .2 * suave(-.8, .3, d) : d < 0 ? 1 + d * .32 : 1 + d * d * .9;
        li.style.opacity = i === 0 && d < 0 ? 1 : op; li.style.transform = `scale(${i === 0 && d < 0 ? 1 : esc})`; li.style.visibility = op < .01 && !(i === 0 && d < 0) ? 'hidden' : 'visible';
      });
    }
  }
  if (PARADO) { sats.forEach((s, i) => { const a = i / 6 * Math.PI * 2 - Math.PI / 2, q = orbita.clientWidth / 2; s.style.transform = `translate(-50%,-50%) translate(${Math.cos(a) * q}px,${Math.sin(a) * q}px)`; }); }
  requestAnimationFrame(quadro);

  /* ---------- mini telas: cada uma so roda quando aparece ---------- */
  const visivel = new Map(), acordar = new Map();
  const ic = new IntersectionObserver(es => es.forEach(e => { visivel.set(e.target, e.isIntersecting); if (e.isIntersecting && acordar.has(e.target)) { acordar.get(e.target)(); acordar.delete(e.target); } }), { threshold: .25 });
  function ciclo(nome, passo, final) {
    const el = $(`[data-cena="${nome}"]`); if (!el) return;
    if (PARADO) return final && final(el);
    ic.observe(el);
    (async () => { for (;;) { if (!visivel.get(el)) await new Promise(r => acordar.set(el, r)); await passo(el); } })();
  }
  const liga = (l, v) => l.forEach(e => e.classList.toggle('on', v));

  /* Relator: le, escreve por area, rascunho pronto */
  const relE = $('#relEstado'), relS = $('#relSelo');
  ciclo('relator', async el => {
    const b = $$('.rel__bl', el); liga(b, false); relS.classList.remove('on'); relE.textContent = 'lendo a inicial'; await espera(1100);
    relE.textContent = 'escrevendo'; for (const x of b) { x.classList.add('on'); await espera(850); }
    relE.textContent = 'rascunho'; relS.classList.add('on'); await espera(3400);
  }, el => { liga($$('.rel__bl', el), true); relS.classList.add('on'); });

  /* Officium: pedido, agentes em paralelo, verificador */
  const NS = 'http://www.w3.org/2000/svg', rede = $('#rede'), agentes = ['Petição', 'Cálculo', 'Guia', 'E-mail', 'Agenda'], nos = {}, fios = [];
  const no = (x, y, w, t) => { const g = document.createElementNS(NS, 'g'), q = document.createElementNS(NS, 'rect'), s = document.createElementNS(NS, 'text'); q.setAttribute('x', x - w / 2); q.setAttribute('y', y - 16); q.setAttribute('width', w); q.setAttribute('height', 32); q.setAttribute('rx', 8); s.setAttribute('x', x); s.setAttribute('y', y + 1); s.textContent = t; g.append(q, s); return nos[t] = g; };
  const fio = (x1, y1, x2, y2) => { const d = `M${x1} ${y1} C${x1 + 34} ${y1} ${x2 - 34} ${y2} ${x2} ${y2}`; return ['', 'pulso'].map(c => { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); if (c) p.setAttribute('class', c); rede.append(p); return p; })[1]; };
  agentes.forEach((a, i) => { const y = 25 + i * 50; fios.push([fio(68, 125, 122, y), fio(198, y, 238, 125)]); });
  rede.append(no(40, 125, 58, 'Você')); agentes.forEach((a, i) => rede.append(no(160, 25 + i * 50, 76, a))); rede.append(no(274, 125, 74, 'Confere'));
  const corre = (p, ms) => p.animate([{ strokeDashoffset: 16 }, { strokeDashoffset: -140 }], { duration: ms, easing: 'ease-in-out' }).finished;
  ciclo('officium', async () => {
    Object.values(nos).forEach(n => n.classList.remove('on')); await espera(500); nos['Você'].classList.add('on'); await espera(450);
    await Promise.all(fios.map(([a, b], i) => (async () => { await espera(i * 90); corre(a, 1000); await espera(430); nos[agentes[i]].classList.add('on'); await espera(700 + ((i * 7) % 5) * 260); corre(b, 1000); await espera(420); })()));
    nos['Confere'].classList.add('on'); await espera(2600);
  }, () => Object.values(nos).forEach(n => n.classList.add('on')));

  /* Mesa: prazos caindo na semana */
  const grade = $('#grade'); for (let i = 0; i < 25; i++) grade.append(document.createElement('i'));
  const casas = [[1, 'Prazo', 1], [8, 'Peça', 2], [12, 'Prazo', 1], [4, 'Audiência', 3], [15, 'Tarefa', 2], [18, 'Prazo', 1], [6, 'Tarefa', 2], [22, 'Audiência', 3], [10, 'Prazo', 1], [24, 'Peça', 2]];
  casas.forEach(([i, t, c]) => { const q = grade.children[i]; q.dataset.t = t; q.dataset.k = c; });
  ciclo('mesa', async () => { liga([...grade.children], false); await espera(700); for (const [i] of casas) { grade.children[i].classList.add('on'); await espera(330); } await espera(3000); }, () => casas.forEach(([i]) => grade.children[i].classList.add('on')));

  /* cobranca */
  const cobs = $$('.cob'); ciclo('cobranca', async () => { cobs.forEach(c => { c.classList.remove('on'); const e = $('em', c); e.textContent = e.dataset.de; }); await espera(1300); for (const c of cobs) { const e = $('em', c); e.textContent = e.dataset.para; c.classList.add('on'); await espera(1000); } await espera(2800); }, () => cobs.forEach(c => { const e = $('em', c); e.textContent = e.dataset.para; c.classList.add('on'); }));

  /* automacao: um ponto percorre as tres etapas */
  const et = $$('.auto__t span'), pt = $('.auto__p'), at = $('#autoTxt'), fases = ['Chegou um e-mail', 'A IA leu e separou', 'Lançado no sistema'];
  ciclo('auto', async () => { for (let i = 0; i < 3; i++) { if (i === 0) { liga(et, false); pt.style.transform = 'none'; await espera(700); } else { pt.style.transform = `translateX(${i * 88}px)`; await espera(700); } et[i].classList.add('on'); at.textContent = fases[i]; await espera(1100); } await espera(1700); }, () => { liga(et, true); at.textContent = fases[2]; });

  /* sob medida: a tarefa contada vira blocos */
  const sob = $('#sobTxt'), blocos = $$('.sob__b u'), casos = ['Separar documentos', 'Montar relatório mensal', 'Responder andamento', 'Conferir contratos']; let ks = 0;
  ciclo('sob', async () => { const t = casos[ks++ % casos.length]; liga(blocos, false); sob.textContent = ''; await espera(400); for (const l of t) { sob.textContent += l; await espera(45); } await espera(500); for (const b of blocos.slice(0, 2)) { b.classList.add('on'); await espera(420); } await espera(1900); }, () => { sob.textContent = casos[0]; liga(blocos, true); });

  /* Mesa por dentro: abas clicaveis que tambem andam sozinhas */
  (function () {
    const abas = $$('.mesa__p button'), pns = $$('.pn'), tit = $('#mesaTit'), cont = $('#mesaCont'), raiz = $('.mesa'), pc = $('#pcTxt');
    const T = [['Publicações de hoje', '5 novas'], ['Agenda da semana', '6 compromissos'], ['Nova peça', 'rascunho']];
    const texto = 'A parte ré vem expor e requerer o que segue. O pedido do autor não se sustenta, porque o contrato foi cumprido no prazo combinado, como mostram os documentos em anexo.';
    let vez = 0, manual = false;
    if (!PARADO) raiz.classList.add('anda'); else pc.textContent = texto;
    function abrirAba(i) {
      const minha = ++vez; abas.forEach((a, j) => { const v = i === j; a.setAttribute('aria-selected', v); a.tabIndex = v ? 0 : -1; $('i', a).getAnimations().forEach(x => x.cancel()); }); pns.forEach((p, j) => { p.hidden = i !== j; });
      [tit.textContent, cont.textContent] = T[i]; return minha;
    }
    const itens = i => $$(['.pubs li', '.ag p', '.pc__l p'][i], raiz);
    async function rodar(i, auto) {
      const minha = abrirAba(i); if (PARADO) return; const l = itens(i); liga(l, false); if (i === 2) pc.textContent = '';
      if (auto) $('i', abas[i]).animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: i === 2 ? 8600 : 5600, fill: 'forwards' });
      await espera(450);
      if (i === 2) for (const c of texto) { if (vez !== minha) return; pc.textContent += c; await espera(24); }
      for (const x of l) { if (vez !== minha) return; x.classList.add('on'); await espera(i === 2 ? 420 : 520); }
    }
    abas.forEach((a, i) => { a.addEventListener('click', () => { manual = true; rodar(i, false); }); a.addEventListener('keydown', e => { const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (!d) return; e.preventDefault(); const n = (i + d + 3) % 3; abas[n].focus(); abas[n].click(); }); });
    let k = 0; ciclo('mesaapp', async () => { if (manual) return espera(1e8); const i = k++ % 3; rodar(i, true); await espera(i === 2 ? 8600 : 5600); });
  })();

  /* conversa */
  const falas = [1, 2, 3, 4].map(i => $('#f' + i)), digitar = async (e, t) => { e.textContent = ''; e.classList.add('on'); for (const l of t) { e.textContent += l; await espera(38); } };
  ciclo('conversa', async () => {
    liga(falas, false); falas[0].textContent = falas[2].textContent = ''; await espera(500);
    await digitar(falas[0], 'O que tem pra hoje?'); await espera(700); falas[1].classList.add('on'); await espera(1900);
    await digitar(falas[2], 'Pode fazer.'); await espera(600); falas[3].classList.add('on'); await espera(4200);
  }, () => { falas[0].textContent = 'O que tem pra hoje?'; falas[2].textContent = 'Pode fazer.'; liga(falas, true); });

  /* chaves de autonomia: clicaveis de verdade */
  const chaves = $$('.chave button'), rf = $('#reguaF');
  chaves.forEach(b => b.addEventListener('click', () => {
    b.setAttribute('aria-checked', b.getAttribute('aria-checked') !== 'true'); const n = chaves.filter(c => c.getAttribute('aria-checked') === 'true').length;
    rf.textContent = n === 4 ? 'Sozinho nas 4. Você confere o resultado.' : n === 0 ? 'Ele pergunta antes de cada passo.' : `Sozinho em ${n} de 4. No resto, ele pergunta antes.`;
  }));

  /* lote */
  const lote = $('#lote'), loteN = $('#loteN'); for (let i = 0; i < 24; i++) lote.append(document.createElement('i'));
  ciclo('lote', async () => { const t = [...lote.children]; liga(t, false); loteN.textContent = 0; await espera(600); for (let i = 0; i < 24; i++) { t[(i * 7) % 24].classList.add('on'); loteN.textContent = i + 1; await espera(120); } await espera(2600); }, () => { liga([...lote.children], true); loteN.textContent = 24; });

  /* verificador */
  const vs = $$('#verif li'); ciclo('verif', async () => { liga(vs, false); await espera(600); for (const l of vs) { l.classList.add('on'); await espera(560); } await espera(2600); }, () => liga(vs, true));

  /* regra */
  ciclo('regra', async el => { el.classList.remove('p1', 'p2', 'p3'); await espera(1200); for (const c of ['p1', 'p2', 'p3']) { el.classList.add(c); await espera(950); } await espera(2800); }, el => el.classList.add('p1', 'p2', 'p3'));

  /* ---------- ondas do fecho ---------- */
  const on = $('#ondas'), g = on.getContext('2d'); let vO = false, W = 0, H = 0; const dpr = Math.min(devicePixelRatio || 1, 2);
  const medir = () => { W = on.clientWidth; H = on.clientHeight; on.width = W * dpr; on.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0); };
  medir(); addEventListener('resize', () => { medir(); if (PARADO) ondas(0); });
  function ondas(t) {
    g.clearRect(0, 0, W, H); const col = Math.min(120, Math.floor(W / 11)), lin = 24;
    for (let j = 0; j < lin; j++) {
      const f = j / (lin - 1), y0 = H * (.3 + f * f * .72), esc = .5 + f * 1.3;
      for (let i = 0; i <= col; i++) {
        const n = i / col - .5, x = W / 2 + n * W * (.86 + f * .5), a = Math.sin(n * 9 + t * .7 + j * .32) + Math.sin(n * 5 - t * .5 + j * .21);
        const y = y0 - a * 15 * esc, b = lim(.13 + f * .5 + a * .16) * (1 - Math.abs(n) * .9);
        if (x < 0 || x > W) continue; g.fillStyle = a > 1.25 ? `rgba(77,193,238,${b})` : `rgba(201,211,227,${b * .62})`; const s = 1.1 * esc + .5; g.fillRect(x, y, s, s);
      }
    }
  }
  if (PARADO) ondas(0); else { new IntersectionObserver(e => { vO = e[0].isIntersecting; }).observe(on); (function q(t) { requestAnimationFrame(q); if (vO) ondas(t / 1000); })(0); }

  /* ---------- copiar e-mail ---------- */
  const cp = $('#copiar'); cp.addEventListener('click', async () => { const s = $('span', cp); try { await navigator.clipboard.writeText(cp.dataset.mail); s.textContent = 'copiado'; } catch { s.textContent = 'selecione e copie'; } setTimeout(() => { s.textContent = 'copiar'; }, 2200); });
})();
