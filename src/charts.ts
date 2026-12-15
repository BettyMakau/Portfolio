// Small hand-drawn SVG/HTML charts used inside the panels.
import { C } from './content';

const NS = 'http://www.w3.org/2000/svg';
export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

export const el = (tag: string, attrs: Record<string, string | number> = {}, parent?: Element) => {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
  parent?.appendChild(e);
  return e;
};

type Hover = (node: Element, text: string) => void;

// Donut / pie. Returns a function that plays the fill-in animation.
export function donut(
  svg: SVGSVGElement,
  data: { label: string; value: number; color: string }[],
  o: { r: number; w: number; center?: [string, string]; fmt: (l: string, v: number, pct: number) => string; hover: Hover },
) {
  const vb = svg.viewBox.baseVal;
  const cx = vb.width / 2, cy = vb.height / 2;
  const total = data.reduce((s, d) => s + d.value, 0);
  const gap = data.length > 1 ? 0.8 : 0;
  el('circle', { cx, cy, r: o.r, fill: 'none', stroke: C.soft, 'stroke-width': o.w }, svg);
  let start = 0;
  const segs: { e: Element; len: number }[] = [];
  for (const d of data) {
    const pct = (d.value / total) * 100;
    const len = Math.max(pct - gap, 0.1);
    const seg = el('circle', { cx, cy, r: o.r, fill: 'none', stroke: d.color, 'stroke-width': o.w, pathLength: 100, 'stroke-dasharray': '0 100', 'stroke-dashoffset': -start, transform: `rotate(-90 ${cx} ${cy})` }, svg);
    (seg as SVGElement).style.transition = `stroke-dasharray 1.1s cubic-bezier(.2,.8,.2,1) ${segs.length * 0.12}s`;
    o.hover(seg, o.fmt(d.label, d.value, pct));
    segs.push({ e: seg, len });
    start += pct;
  }
  if (o.center) {
    const t1 = el('text', { x: cx, y: cy - 2, 'text-anchor': 'middle', 'font-size': o.r * 0.62, 'font-weight': 600, fill: C.ink }, svg);
    t1.textContent = o.center[0];
    const t2 = el('text', { x: cx, y: cy + o.r * 0.36, 'text-anchor': 'middle', 'font-size': o.r * 0.22, fill: C.muted }, svg);
    t2.textContent = o.center[1];
  }
  return () => segs.forEach((s) => s.e.setAttribute('stroke-dasharray', `${s.len} ${100 - s.len}`));
}

// Stacked bars: which production examples touched each pipeline stage.
export function stackedBars(
  host: HTMLElement,
  legend: HTMLElement,
  stages: string[],
  cases: { short: string; color: string; stages: string[] }[],
  hover: Hover,
) {
  const dark = (c: string) => c === C.aqua || c === C.yellow;
  host.innerHTML = stages
    .map((st) => {
      const hits = cases.map((c, i) => ({ c, i })).filter(({ c }) => c.stages.includes(st));
      const segs = hits.map(({ c, i }) => `<div class="seg" data-tip="${esc(c.short)} → ${st}" style="background:${c.color};color:${dark(c.color) ? C.ink : '#fff'}">${i + 1}</div>`).join('');
      return `<div class="bar"><b>${st}</b><div class="track">${segs}${hits.length ? '' : '<em class="none">My GitHub projects</em>'}</div><span>${hits.length}/${cases.length}</span></div>`;
    })
    .join('');
  legend.innerHTML = cases.map((c, i) => `<span><i style="background:${c.color}"></i>${i + 1} · ${esc(c.short)}</span>`).join('');
  host.querySelectorAll<HTMLElement>('.seg').forEach((s) => hover(s, s.dataset.tip!));
  return () => host.querySelectorAll<HTMLElement>('.seg').forEach((f, i) => setTimeout(() => f.classList.add('on'), i * 80));
}
