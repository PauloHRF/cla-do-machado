// Aba "Jornais": edições do jornal do mundo (imagens), da mais recente para a mais antiga.
import { jornais, asset, paginasDe } from "./data";
import { esc, setTab } from "./ui";

export function montarJornais() {
  const sec = document.createElement("section");
  sec.innerHTML = `
    <h1>O Koboldiário</h1>
    <p class="muted">As notícias de Phantyr, edição por edição. Clique para ler em tela cheia, com zoom.</p>
    ${jornais.length
      ? `<div class="jornais">${jornais.map((j, i) => {
        const n = paginasDe(j).length, pags = n > 1 ? ` · ${n} páginas` : "";
        return `
        <button class="jornal" data-i="${i}" aria-label="Abrir ${esc(j.nome)}, edição ${j.edicao}${pags}">
          <img src="${asset(j.imagem)}" alt="${esc(j.manchete ?? j.nome)}" loading="lazy">
          <span class="jornal-nome">${esc(j.nome)}</span>
          <span class="jornal-ed">Edição ${j.edicao}${j.data ? ` · ${esc(j.data)}` : ""}${pags}</span>
        </button>`;
      }).join("")}</div>`
      : `<p class="muted">Ainda não há edições.</p>`}`;
  sec.addEventListener("click", (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>("[data-i]");
    if (!b) return;
    const j = jornais[+b.dataset.i!];
    abrirLeitor(paginasDe(j).map(asset), j.manchete ?? j.nome);
  });
  setTab("jornais", sec);
}

/**
 * Leitor em tela cheia: zoom (roda do mouse, botões, duplo clique, pinça) e arrastar, sem sair do site.
 * Com várias páginas: botões de página, setas ←/→ (ou PageUp/PageDown) e deslizar para o lado (sem zoom).
 */
export function abrirLeitor(src: string | string[], alt: string, inicio = 0) {
  const pags = Array.isArray(src) ? src : [src], varias = pags.length > 1;
  let p = Math.min(Math.max(0, inicio), pags.length - 1);
  const el = document.createElement("div");
  el.className = "leitor";
  el.innerHTML = `
    <div class="leitor-barra">
      <span class="leitor-titulo"></span>
      ${varias ? `
      <button class="btn" data-p="-1" aria-label="Página anterior"><i class="fa-solid fa-chevron-left"></i></button>
      <span class="leitor-pag" aria-live="polite"></span>
      <button class="btn" data-p="1" aria-label="Próxima página"><i class="fa-solid fa-chevron-right"></i></button>` : ""}
      <button class="btn" data-z="-" aria-label="Diminuir"><i class="fa-solid fa-magnifying-glass-minus"></i></button>
      <button class="btn" data-z="0" aria-label="Ajustar à tela"><i class="fa-solid fa-expand"></i></button>
      <button class="btn" data-z="+" aria-label="Aumentar"><i class="fa-solid fa-magnifying-glass-plus"></i></button>
      <button class="btn" data-z="x" aria-label="Fechar"><i class="fa-solid fa-xmark"></i></button>
    </div>
    <div class="leitor-area"><img src="${esc(pags[p])}" alt="" draggable="false"></div>`;
  document.body.append(el);
  const area = el.querySelector<HTMLElement>(".leitor-area")!, img = el.querySelector<HTMLImageElement>("img")!;
  let k = 1, tx = 0, ty = 0, base = 1;
  const aplicar = () => { img.style.transform = `translate(${tx}px, ${ty}px) scale(${k})`; };
  function ajustar() {
    const W = area.clientWidth, H = area.clientHeight, w = img.naturalWidth || W, h = img.naturalHeight || H;
    base = Math.min(W / w, H / h);
    img.style.width = `${w * base}px`; img.style.height = `${h * base}px`;
    k = 1; tx = (W - w * base) / 2; ty = (H - h * base) / 2; aplicar();
  }
  /** Zoom mantendo o ponto (cx, cy) da área parado. */
  function zoom(f: number, cx = area.clientWidth / 2, cy = area.clientHeight / 2) {
    const n = Math.min(8, Math.max(1, k * f)), r = n / k;
    tx = cx - (cx - tx) * r; ty = cy - (cy - ty) * r; k = n;
    if (k === 1) { ajustar(); return; }
    aplicar();
  }
  /** Atualiza o contador e os botões; pré-carrega as páginas vizinhas para a troca ser imediata. */
  function mostrarPagina() {
    img.alt = varias ? `${alt} — página ${p + 1} de ${pags.length}` : alt;
    if (!varias) return;
    el.querySelector(".leitor-pag")!.textContent = `${p + 1} / ${pags.length}`;
    el.querySelector<HTMLButtonElement>('[data-p="-1"]')!.disabled = p === 0;
    el.querySelector<HTMLButtonElement>('[data-p="1"]')!.disabled = p === pags.length - 1;
    for (const v of [p + 1, p - 1]) if (pags[v]) new Image().src = pags[v];
  }
  function irPara(n: number) {
    n = Math.min(Math.max(0, n), pags.length - 1);
    if (n === p) { aplicar(); return; }
    p = n;
    img.style.visibility = "hidden"; // some até carregar, para não aparecer esticada no tamanho da página anterior
    img.src = pags[p];
    mostrarPagina();
  }
  img.addEventListener("load", () => { img.style.visibility = ""; ajustar(); });
  img.addEventListener("error", () => { img.style.visibility = ""; });
  if (img.complete) ajustar();
  mostrarPagina();
  const fechar = () => { el.remove(); removeEventListener("keydown", tecla); removeEventListener("resize", ajustar); };
  const tecla = (e: KeyboardEvent) => {
    if (e.key === "Escape") fechar();
    else if (e.key === "+" || e.key === "=") zoom(1.4);
    else if (e.key === "-") zoom(1 / 1.4);
    else if (e.key === "0") ajustar();
    else if (varias && (e.key === "ArrowRight" || e.key === "PageDown")) { e.preventDefault(); irPara(p + 1); }
    else if (varias && (e.key === "ArrowLeft" || e.key === "PageUp")) { e.preventDefault(); irPara(p - 1); }
  };
  addEventListener("keydown", tecla); addEventListener("resize", ajustar);
  el.addEventListener("click", (e) => {
    const pb = (e.target as HTMLElement).closest<HTMLElement>("[data-p]");
    if (pb) { irPara(p + +pb.dataset.p!); return; }
    const b = (e.target as HTMLElement).closest<HTMLElement>("[data-z]"); if (!b) return;
    const z = b.dataset.z; if (z === "x") fechar(); else if (z === "0") ajustar(); else zoom(z === "+" ? 1.5 : 1 / 1.5);
  });
  area.addEventListener("wheel", (e) => {
    e.preventDefault();
    const r = area.getBoundingClientRect(); zoom(Math.exp(-e.deltaY * 0.0015), e.clientX - r.left, e.clientY - r.top);
  }, { passive: false });
  area.addEventListener("dblclick", (e) => {
    const r = area.getBoundingClientRect();
    if (k > 1) ajustar(); else zoom(2.5, e.clientX - r.left, e.clientY - r.top);
  });
  // arrastar (1 dedo/mouse), pinça (2 dedos) e, sem zoom, deslizar para o lado para trocar de página
  const toques = new Map<number, { x: number; y: number }>();
  let dist0 = 0;
  let cliqueFora: { id: number; x: number; y: number } | null = null;
  let deslize: { id: number; x: number; y: number } | null = null;
  area.addEventListener("pointerdown", (e) => {
    cliqueFora = toques.size === 0 && e.button === 0 && e.target === area
      ? { id: e.pointerId, x: e.clientX, y: e.clientY }
      : null;
    deslize = varias && k === 1 && toques.size === 0 && e.button === 0
      ? { id: e.pointerId, x: e.clientX, y: e.clientY }
      : null;
    area.setPointerCapture(e.pointerId);
    toques.set(e.pointerId, { x: e.clientX, y: e.clientY });
    dist0 = 0;
  });
  area.addEventListener("pointermove", (e) => {
    const ant = toques.get(e.pointerId); if (!ant) return;
    if (cliqueFora?.id === e.pointerId && Math.hypot(e.clientX - cliqueFora.x, e.clientY - cliqueFora.y) > 5) cliqueFora = null;
    toques.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (toques.size === 2) {
      const [a, b] = [...toques.values()], d = Math.hypot(a.x - b.x, a.y - b.y), r = area.getBoundingClientRect();
      if (dist0) zoom(d / dist0, (a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top);
      dist0 = d;
    } else if (k > 1) { tx += e.clientX - ant.x; ty += e.clientY - ant.y; aplicar(); }
    else if (deslize?.id === e.pointerId) img.style.transform = `translate(${tx + e.clientX - deslize.x}px, ${ty}px) scale(${k})`;
  });
  const solta = (e: PointerEvent) => {
    toques.delete(e.pointerId);
    dist0 = 0;
    if (e.type === "pointercancel") cliqueFora = null;
    if (deslize?.id === e.pointerId) {
      const dx = e.clientX - deslize.x, dy = e.clientY - deslize.y;
      deslize = null;
      // deslize claro para o lado troca de página; senão a página volta para o lugar
      if (e.type === "pointerup" && Math.abs(dx) > 60 && Math.abs(dx) > 1.5 * Math.abs(dy)) irPara(p + (dx < 0 ? 1 : -1));
      else aplicar();
    }
  };
  area.addEventListener("pointerup", solta); area.addEventListener("pointercancel", solta);
  area.addEventListener("click", (e) => {
    const inicio = cliqueFora;
    cliqueFora = null;
    if (!inicio || Math.hypot(e.clientX - inicio.x, e.clientY - inicio.y) > 5) return;
    if (document.elementFromPoint(e.clientX, e.clientY) === area) fechar();
  });
}
