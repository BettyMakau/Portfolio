import { C, GH, langColor, countWord, roles, stops, repos, areas, cases, work, journey, pipelineStages, type StopId } from './content';
import { donut, stackedBars, esc } from './charts';
import { createWorld, type View } from './world';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- tooltip ----------
const tip = $('tip');
const showTip = (text: string | null, x = 0, y = 0) => {
  if (!text) return void (tip.style.opacity = '0');
  tip.textContent = text;
  tip.style.opacity = '1';
  tip.style.left = Math.min(x + 14, window.innerWidth - tip.offsetWidth - 8) + 'px';
  tip.style.top = y - 36 + 'px';
};
const hover = (node: Element, text: string) => {
  node.addEventListener('pointermove', (e) => showTip(text, (e as PointerEvent).clientX, (e as PointerEvent).clientY));
  node.addEventListener('pointerleave', () => showTip(null));
};

// ---------- fill the panels from content.ts ----------
const dk = (c: string) => (c === C.yellow ? '#b27a00' : c === C.aqua ? '#008f73' : c === C.orange ? '#d65a1c' : c);
$('cases').innerHTML = cases
  .map(
    (c, i) => `<div class="case"><div class="top"><i style="background:${dk(c.color)}">${i + 1}</i><h4>${esc(c.title)}</h4></div>
      <dl><dt>Problem</dt><dd>${esc(c.problem)}</dd><dt>What I built</dt><dd>${esc(c.built)}</dd></dl>
      <ul class="chips">${c.tags.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></div>`,
  )
  .join('');
$('work').innerHTML = work
  .map((w) => `<div class="wcard" style="border-left-color:${w.c}"><h4>${esc(w.name)}</h4><p>${esc(w.text)}</p><ul class="chips">${w.tags.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></div>`)
  .join('');
$('repos').innerHTML = repos
  .map(
    (r) => `<a class="repo" href="${GH}/${r.name}" target="_blank" rel="noopener"><h4>${esc(r.name.replace(/-/g, ' '))}</h4><p>${esc(r.text)}</p>
      <ul class="chips">${r.tags.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
      <div class="meta"><span><i style="background:${langColor(r.lang)}"></i>${r.lang}</span><u>View on GitHub →</u></div></a>`,
  )
  .join('');
$('tl').innerHTML = journey.map((j) => `<li><b>${esc(j.when)}</b><span>${esc(j.what)}</span></li>`).join('');
const totalTools = areas.reduce((s, a) => s + a.tools.length, 0);
$('areas').innerHTML = areas.map((a) => `<div class="area"><i style="background:${a.color}"></i><div><b>${a.name}</b><p>${a.tools.map(esc).join(' · ')}</p></div><b>${a.tools.length}</b></div>`).join('');
const langs = [...new Set(repos.map((r) => r.lang))].map((l) => ({ label: l, value: repos.filter((r) => r.lang === l).length, color: langColor(l) }));
// project counts in the page text follow the repos list
document.querySelectorAll<HTMLElement>('[data-repo-count]').forEach((e) => {
  const w = countWord(repos.length);
  e.textContent = e.dataset.repoCount === 'cap' ? w[0].toUpperCase() + w.slice(1) : e.dataset.repoCount === 'num' ? String(repos.length) : w;
});
$('langLeg').innerHTML = langs.map((l) => `<span><i style="background:${l.color}"></i>${l.label} · ${l.value} repo${l.value > 1 ? 's' : ''}</span>`).join('');

// charts play the first time their panel opens
const plays: Partial<Record<StopId, () => void>> = {
  about: donut($('toolDonut') as unknown as SVGSVGElement, areas.map((a) => ({ label: a.name, value: a.tools.length, color: a.color })), { r: 76, w: 26, center: [String(totalTools), 'tools'], fmt: (l, v, p) => `${l}: ${v} tools (${Math.round(p)}%)`, hover }),
  engineering: stackedBars($('bars'), $('barsLeg'), pipelineStages, cases, hover),
  projects: donut($('langPie') as unknown as SVGSVGElement, langs, { r: 34, w: 44, fmt: (l, v) => `${l}: ${v} repo${v > 1 ? 's' : ''}`, hover }),
};

// ---------- "I am a ..." typing line ----------
const roleEl = $('role');
if (!reduced) {
  let r = 0, i = roles[0].length, deleting = false;
  const step = () => {
    const word = roles[r];
    if (!deleting && i < word.length) i++;
    else if (!deleting) deleting = true;
    else if (i > 0) i--;
    else {
      deleting = false;
      r = (r + 1) % roles.length;
    }
    roleEl.textContent = roles[r].slice(0, i);
    setTimeout(step, !deleting && i === roles[r].length ? 1900 : deleting ? 40 : 80);
  };
  setTimeout(step, 2000);
}

// ---------- the world + tour ----------
const panel = $('panel');
const hero = $('hero');
const now = $('now');
const panes = [...document.querySelectorAll<HTMLElement>('.pane')];
const navLinks = [...document.querySelectorAll<HTMLAnchorElement>('#nav a')];
let current: View = 'home';

let world: ReturnType<typeof createWorld> | null = null;
try {
  world = createWorld($('world') as HTMLCanvasElement, $('labels'), { tip: showTip, onPick: (id) => show(id), reduced });
} catch (e) {
  console.warn('WebGL unavailable: showing the page without the 3D world', e);
  document.body.classList.add('flat');
  panes.forEach((p) => (p.hidden = false));
  Object.values(plays).forEach((p) => p!());
}

function show(view: View, fromHash = false) {
  if (!world) return;
  current = view;
  const isStop = view !== 'home' && view !== 'overview';
  const idx = isStop ? stops.findIndex((s) => s.id === view) : -1;
  panes.forEach((p) => (p.hidden = p.id !== view));
  panel.classList.toggle('open', isStop);
  hero.classList.toggle('away', view !== 'home');
  $('hint').style.opacity = view === 'home' ? '1' : '0';
  if (isStop) {
    const s = stops[idx];
    now.innerHTML = `<em>${String(idx + 1).padStart(2, '0')} / ${String(stops.length).padStart(2, '0')}</em>${s.place}`;
    world.say(s.bot);
    $('panelScroll').scrollTop = 0;
    plays[view as StopId]?.();
    delete plays[view as StopId];
  } else {
    now.textContent = view === 'overview' ? 'Overview' : 'Start the tour';
    world.say(view === 'overview' ? 'This is the whole data world. Click any station to visit it.' : null);
  }
  navLinks.forEach((a) => a.classList.toggle('on', a.getAttribute('href') === '#' + view));
  world.go(view, isStop);
  const hash = isStop ? '#' + view : view === 'overview' ? '#overview' : '';
  if (!fromHash && location.hash !== hash) history.replaceState(null, '', hash || location.pathname);
}

const step = (d: number) => {
  const idx = stops.findIndex((s) => s.id === current);
  if (idx < 0) return show(stops[d > 0 ? 0 : stops.length - 1].id);
  const n = idx + d;
  if (n < 0) return show('home');
  if (n >= stops.length) return show('overview');
  show(stops[n].id);
};

if (world) {
  $('startTour').addEventListener('click', () => show(stops[0].id));
  $('next').addEventListener('click', () => step(1));
  $('prev').addEventListener('click', () => step(-1));
  $('restart').addEventListener('click', () => show('home'));
  $('overview').addEventListener('click', () => show('overview'));
  $('closePanel').addEventListener('click', () => show('overview'));
  $('homeLink').addEventListener('click', (e) => {
    e.preventDefault();
    show('home');
  });
  navLinks.forEach((a) =>
    a.addEventListener('click', (e) => {
      e.preventDefault();
      show(a.getAttribute('href')!.slice(1) as StopId);
    }),
  );

  // keyboard: arrows tour, O overview, Esc closes
  window.addEventListener('keydown', (e) => {
    if ((e.target as HTMLElement).closest('input,textarea')) return;
    if (e.key === 'ArrowRight') step(1);
    else if (e.key === 'ArrowLeft') step(-1);
    else if (e.key.toLowerCase() === 'o') show('overview');
    else if (e.key === 'Escape') show(current === 'home' ? 'home' : 'overview');
  });

  // scroll over the world (not the panel) moves along the tour
  let wheelLock = 0;
  $('world').addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      if (performance.now() < wheelLock || Math.abs(e.deltaY) < 8) return;
      wheelLock = performance.now() + 1100;
      step(e.deltaY > 0 ? 1 : -1);
    },
    { passive: false },
  );

  // deep links: #engineering etc.
  const fromHash = () => {
    const h = location.hash.slice(1);
    if (stops.some((s) => s.id === h)) show(h as StopId, true);
    else if (h === 'overview') show('overview', true);
    else show('home', true);
  };
  window.addEventListener('hashchange', fromHash);
  fromHash();

  // pause
  let paused = reduced;
  try {
    if (localStorage.getItem('motion-paused') === '1') paused = true;
  } catch {}
  const pauseBtn = $('pause');
  const syncPause = () => {
    world!.setPaused(paused);
    pauseBtn.setAttribute('aria-pressed', String(paused));
    pauseBtn.title = paused ? 'Play motion' : 'Pause motion';
    pauseBtn.innerHTML = paused
      ? '<svg width="14" height="14" viewBox="0 0 14 14"><path d="M3 1.5v11l9-5.5z"/></svg>'
      : '<svg width="14" height="14" viewBox="0 0 14 14"><rect x="2" y="1" width="3.5" height="12" rx="1"/><rect x="8.5" y="1" width="3.5" height="12" rx="1"/></svg>';
  };
  syncPause();
  pauseBtn.addEventListener('click', () => {
    paused = !paused;
    syncPause();
    try {
      localStorage.setItem('motion-paused', paused ? '1' : '0');
    } catch {}
  });
}
