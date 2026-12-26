import { WEEKLY_WINDOWS, DAY_ORDER, formatClock, formatCountdown } from '../lib/hours';
import { hydrateSharedTray, renderTrayExtras, setupBanner, setupCommerce } from './commerce';

type MenuItem = {
  slug: string;
  title: string;
  price: number;
  priceFormatted: string;
  description: string;
  squareUrl: string;
  image: string | null;
  hasPhoto: boolean;
  category: string;
  element: string;
  specimen: string;
  modifiers: { name: string; choices: { name: string; price_aud: number }[] }[];
};

type TrayLine = { slug: string; qty: number };

const TRAY_KEY = 'breaking-bun-lab-tray';
const menu: MenuItem[] = JSON.parse(document.getElementById('menu-data')?.textContent || '[]');
const bySlug = new Map(menu.map((item) => [item.slug, item]));

function aud(value: number) {
  return `A$${value.toFixed(2)}`;
}

function perthParts(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-AU', {
    timeZone: 'Australia/Perth',
    weekday: 'long',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const get = (type: string) => parts.find((part) => part.type === type)?.value || '';
  return {
    weekday: get('weekday'),
    hour: Number(get('hour')),
    minute: Number(get('minute')),
    second: Number(get('second')),
    year: Number(get('year')),
    month: Number(get('month')),
    day: Number(get('day')),
  };
}

function minutesNow(parts: ReturnType<typeof perthParts>) {
  return parts.hour * 60 + parts.minute + parts.second / 60;
}

function nextOpen(from: ReturnType<typeof perthParts>) {
  const startIndex = DAY_ORDER.indexOf(from.weekday as (typeof DAY_ORDER)[number]);
  const nowMins = minutesNow(from);
  for (let offset = 0; offset < 8; offset += 1) {
    const day = DAY_ORDER[(startIndex + offset) % 7];
    const windows = WEEKLY_WINDOWS[day] || [];
    for (const window of windows) {
      if (offset === 0 && nowMins >= window.start) continue;
      return { day, start: window.start, offset, end: window.end };
    }
  }
  return { day: 'Tuesday', start: 17 * 60, offset: 1, end: 19 * 60 + 45 };
}

function currentWindow(parts: ReturnType<typeof perthParts>) {
  const nowMins = minutesNow(parts);
  return (WEEKLY_WINDOWS[parts.weekday] || []).find(
    (window) => nowMins >= window.start && nowMins < window.end,
  );
}

function msUntil(parts: ReturnType<typeof perthParts>, dayOffset: number, targetMinutes: number) {
  const nowMins = minutesNow(parts);
  const deltaMinutes = dayOffset * 24 * 60 + targetMinutes - nowMins;
  return Math.max(0, deltaMinutes * 60 * 1000);
}

function updateStatus() {
  const parts = perthParts();
  const open = currentWindow(parts);
  document.querySelectorAll('[data-lab-status]').forEach((root) => {
    const label = root.querySelector('[data-status-label]');
    const countdown = root.querySelector('[data-status-countdown]');
    const pulse = root.querySelector('[data-status-pulse]');
    if (!label || !countdown || !pulse) return;
    if (open) {
      label.textContent = `LAB OPEN · Pickup until ${formatClock(open.end)} AWST`;
      countdown.textContent = formatCountdown(msUntil(parts, 0, open.end));
      pulse.classList.add('open');
    } else {
      const next = nextOpen(parts);
      const dayLabel = next.offset === 0 ? 'today' : next.day.slice(0, 3);
      label.textContent = `LAB SEALED · Next drop ${dayLabel} ${formatClock(next.start)} AWST`;
      countdown.textContent = formatCountdown(msUntil(parts, next.offset, next.start));
      pulse.classList.remove('open');
    }
  });

  document.querySelectorAll('[data-hours-table] tr[data-day]').forEach((row) => {
    row.classList.toggle('today', row.getAttribute('data-day') === parts.weekday);
  });
}

function readTray(): TrayLine[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(TRAY_KEY) || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeTray(lines: TrayLine[]) {
  localStorage.setItem(TRAY_KEY, JSON.stringify(lines));
  renderTray();
  renderTrayExtras();
}

function trayCount(lines = readTray()) {
  return lines.reduce((sum, line) => sum + line.qty, 0);
}

function addToTray(slug: string, qty = 1) {
  const lines = readTray();
  const existing = lines.find((line) => line.slug === slug);
  if (existing) existing.qty += qty;
  else lines.push({ slug, qty });
  writeTray(lines);
}

function renderTray() {
  const lines = readTray();
  const count = trayCount(lines);
  document.querySelectorAll('[data-tray-count]').forEach((node) => {
    node.textContent = String(count);
  });
  const body = document.querySelector('[data-tray-body]');
  const totalNode = document.querySelector('[data-tray-total]');
  if (!body || !totalNode) return;
  if (!lines.length) {
    body.innerHTML = '<p class="note">Your tray is empty. Add formulas from the lab menu.</p>';
    totalNode.textContent = 'A$0.00';
    return;
  }
  let total = 0;
  body.innerHTML = lines
    .map((line) => {
      const item = bySlug.get(line.slug);
      if (!item) return '';
      total += item.price * line.qty;
      return `<div class="tray-line">
        <div>
          <strong>${item.title}</strong>
          <div class="note">${item.priceFormatted} each</div>
        </div>
        <div class="qty">
          <button type="button" data-qty="${item.slug}" data-delta="-1" aria-label="Decrease ${item.title}">-</button>
          <span>${line.qty}</span>
          <button type="button" data-qty="${item.slug}" data-delta="1" aria-label="Increase ${item.title}">+</button>
        </div>
      </div>`;
    })
    .join('');
  totalNode.textContent = aud(total);
}

function trayText() {
  const lines = readTray();
  const rows = lines
    .map((line) => {
      const item = bySlug.get(line.slug);
      if (!item) return '';
      return `${line.qty}x ${item.title}  ${aud(item.price * line.qty)}`;
    })
    .filter(Boolean);
  const total = lines.reduce((sum, line) => {
    const item = bySlug.get(line.slug);
    return sum + (item ? item.price * line.qty : 0);
  }, 0);
  return [
    'Breaking Bun Lab Tray',
    ...rows,
    `Total ${aud(total)}`,
    'Pickup: 2853 Albany Hwy, Kelmscott WA 6111',
    'Order: https://breakingbun.square.site/',
  ].join('\n');
}

function openTray() {
  const drawer = document.querySelector('[data-tray-drawer]');
  drawer?.classList.add('open');
  drawer?.setAttribute('aria-hidden', 'false');
  document.querySelector('[data-tray-backdrop]')?.classList.add('open');
}

function closeTray() {
  const drawer = document.querySelector('[data-tray-drawer]');
  drawer?.classList.remove('open');
  drawer?.setAttribute('aria-hidden', 'true');
  document.querySelector('[data-tray-backdrop]')?.classList.remove('open');
}

function openItem(slug: string) {
  const item = bySlug.get(slug);
  const modal = document.querySelector('[data-item-modal]');
  const body = document.querySelector('[data-modal-body]');
  const title = document.querySelector('[data-modal-title]');
  const square = document.querySelector('[data-modal-square]') as HTMLAnchorElement | null;
  const add = document.querySelector('[data-modal-add]') as HTMLButtonElement | null;
  if (!item || !modal || !body || !title || !square || !add) return;
  title.textContent = item.title;
  square.href = item.squareUrl;
  add.dataset.modalAdd = item.slug;
  const media = item.hasPhoto && item.image
    ? `<img src="${item.image.replace(/\.webp$/i, '-780.webp')}" alt="${item.title}" width="720" height="720" />`
    : `<div class="periodic" style="min-height:220px;border-radius:16px;"><div><div class="meta">SPEC ${item.specimen}</div><div class="code">${item.element}</div></div><div class="ings">${item.description || item.category}</div></div>`;
  const modifiers = item.modifiers
    .map((group) => {
      const choices = group.choices
        .map((choice) => `${choice.name}${choice.price_aud ? ` (+${aud(choice.price_aud)})` : ''}`)
        .join(', ');
      return `<p><strong>${group.name}:</strong> ${choices}</p>`;
    })
    .join('');
  body.innerHTML = `
    ${media}
    <p class="lab-pill">${item.element} · ${item.category}</p>
    <p>${item.description || 'Ask the Kelmscott crew for the latest notes on this formula.'}</p>
    <p class="price">${item.priceFormatted}</p>
    ${modifiers || '<p class="note">No extra modifiers listed for this item.</p>'}
  `;
  modal.classList.add('open');
  document.querySelector('[data-item-backdrop]')?.classList.add('open');
}

function closeItem() {
  document.querySelector('[data-item-modal]')?.classList.remove('open');
  document.querySelector('[data-item-backdrop]')?.classList.remove('open');
}

function applyMenuFilters() {
  const search = (document.querySelector('[data-menu-search]') as HTMLInputElement | null)?.value
    .trim()
    .toLowerCase() || '';
  const category = document.querySelector('[data-category-tab].active')?.getAttribute('data-category-tab') || 'all';
  const filterSelect = document.querySelector('[data-filter-select]') as HTMLSelectElement | null;
  const filter =
    filterSelect?.value ||
    document.querySelector('[data-filter-chip].active')?.getAttribute('data-filter-chip') ||
    'all';
  document.querySelectorAll<HTMLElement>('[data-item-card]').forEach((card) => {
    const matchesSearch =
      !search ||
      (card.dataset.title || '').includes(search) ||
      (card.dataset.description || '').includes(search) ||
      (card.dataset.slug || '').includes(search);
    const matchesCategory = category === 'all' || card.dataset.category === category;
    const matchesFilter = filter === 'all' || (card.dataset.filters || '').split(' ').includes(filter);
    card.classList.toggle('hidden', !(matchesSearch && matchesCategory && matchesFilter));
  });
  document.querySelectorAll<HTMLElement>('[data-category-section]').forEach((section) => {
    const visible = section.querySelector('[data-item-card]:not(.hidden)');
    section.classList.toggle('hidden', !visible);
  });
}

function selectedFormula(root: Element, attr: string) {
  return root.querySelector<HTMLElement>(`[${attr}].active`);
}

function meterValue(nodes: Array<HTMLElement | null>, key: 'flavour' | 'heat' | 'crunch') {
  const values = nodes.map((node) => Number(node?.dataset[key] || 0));
  if (!values.length) return 0;
  return Math.round(values.reduce((sum, value) => sum + value, 0) / values.length);
}

function updateFormulaLab(root: Element) {
  const base = selectedFormula(root, 'data-formula-base');
  const side = selectedFormula(root, 'data-formula-side');
  const drink = selectedFormula(root, 'data-formula-drink');
  const picks = [base, side, drink];
  const slugs = picks.map((node) => node?.dataset.formulaBase || node?.dataset.formulaSide || node?.dataset.formulaDrink || '');
  const items = slugs.map((slug) => bySlug.get(slug)).filter(Boolean);
  const total = items.reduce((sum, item) => sum + (item?.price || 0), 0);
  const flavour = root.querySelector('[data-meter-flavour]') as HTMLElement | null;
  const heat = root.querySelector('[data-meter-heat]') as HTMLElement | null;
  const crunch = root.querySelector('[data-meter-crunch]') as HTMLElement | null;
  if (flavour) flavour.style.width = `${meterValue(picks, 'flavour')}%`;
  if (heat) heat.style.width = `${meterValue(picks, 'heat')}%`;
  if (crunch) crunch.style.width = `${meterValue(picks, 'crunch')}%`;
  const totalNode = root.querySelector('[data-formula-total]');
  const copyNode = root.querySelector('[data-formula-copy]');
  if (totalNode) totalNode.textContent = aud(total);
  if (copyNode) copyNode.textContent = items.map((item) => item?.title).join(', ');
}

function setupFormulaLab() {
  document.querySelectorAll('[data-formula-lab]').forEach((root) => {
    updateFormulaLab(root);
    root.addEventListener('click', (event) => {
      const target = event.target as HTMLElement;
      const choice = target.closest('[data-formula-base], [data-formula-side], [data-formula-drink]') as HTMLElement | null;
      if (choice) {
        const group = choice.hasAttribute('data-formula-base')
          ? '[data-formula-base]'
          : choice.hasAttribute('data-formula-side')
            ? '[data-formula-side]'
            : '[data-formula-drink]';
        root.querySelectorAll(group).forEach((node) => {
          node.classList.remove('active');
          node.setAttribute('aria-pressed', 'false');
        });
        choice.classList.add('active');
        choice.setAttribute('aria-pressed', 'true');
        updateFormulaLab(root);
      }
      if (target.closest('[data-formula-add]')) {
        const slugs = [
          selectedFormula(root, 'data-formula-base')?.dataset.formulaBase,
          selectedFormula(root, 'data-formula-side')?.dataset.formulaSide,
          selectedFormula(root, 'data-formula-drink')?.dataset.formulaDrink,
        ].filter(Boolean) as string[];
        slugs.forEach((slug) => addToTray(slug));
        openTray();
      }
    });
  });
}

function setPressed(selector: string, active: Element) {
  document.querySelectorAll(selector).forEach((node) => {
    node.classList.toggle('active', node === active);
    node.setAttribute('aria-pressed', String(node === active));
  });
}

async function postForm(payload: Record<string, string>) {
  const endpoint = import.meta.env.PUBLIC_FORM_ENDPOINT;
  if (!endpoint) return false;
  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(payload),
    });
    return response.ok;
  } catch {
    return false;
  }
}

function setupForms() {
  const vip = document.querySelector('[data-vip-form]') as HTMLFormElement | null;
  vip?.addEventListener('submit', async (event) => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(vip).entries()) as Record<string, string>;
    await postForm({ ...data, form: 'vip' });
    localStorage.setItem('breaking-bun-vip', JSON.stringify({ ...data, at: Date.now() }));
    vip.querySelector('[data-vip-success]')?.classList.add('show');
    vip.reset();
  });

  const catering = document.querySelector('[data-catering-form]') as HTMLFormElement | null;
  catering?.addEventListener('submit', async (event) => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(catering).entries()) as Record<string, string>;
    const summary = [
      'Breaking Bun catering enquiry',
      `Name: ${data.name}`,
      `Email: ${data.email}`,
      `Phone: ${data.phone}`,
      `Event date: ${data.date}`,
      `Headcount: ${data.headcount}`,
      `Pack: ${data.pack}`,
      `Notes: ${data.notes || 'None'}`,
    ].join('\n');
    await postForm({ ...data, form: 'catering', summary });
    const success = catering.querySelector('[data-catering-success]');
    success?.classList.add('show');
    if (success) success.textContent = 'Enquiry ready. Your email app will open with the summary filled in.';
    window.location.href = `mailto:info@breakingbun.com.au?subject=${encodeURIComponent(
      'Breaking Bun catering enquiry',
    )}&body=${encodeURIComponent(summary)}`;
  });
}

function setupEstimator() {
  const root = document.querySelector('[data-estimator]');
  if (!root) return;
  const headcount = root.querySelector('[data-headcount]') as HTMLInputElement;
  const pack = root.querySelector('[data-pack]') as HTMLSelectElement;
  const output = root.querySelector('[data-estimate]');
  const packs: Record<string, { low: number; high: number; label: string }> = {
    classic: { low: 18 + 10 + 3.5, high: 21 + 14 + 7, label: 'Classic formula, fries and drink' },
    lab: { low: 22 + 16 + 3.5, high: 25 + 21 + 7, label: 'Lab burger, loaded fries and drink' },
    vegan: { low: 25 + 10 + 3.5, high: 25 + 14 + 7, label: 'Vegan formula, fries and drink' },
  };
  const update = () => {
    const count = Math.max(1, Number(headcount.value) || 1);
    const chosen = packs[pack.value] || packs.classic;
    const low = chosen.low * count;
    const high = chosen.high * count;
    if (output) {
      output.textContent = `${chosen.label}: estimated ${aud(low)} to ${aud(high)} for ${count} guests, using current public menu prices. This is a guide, not a quote.`;
    }
    const hiddenPack = document.querySelector('[name="pack"]') as HTMLInputElement | null;
    const hiddenCount = document.querySelector('[name="headcount"]') as HTMLInputElement | null;
    if (hiddenPack) hiddenPack.value = pack.options[pack.selectedIndex]?.text || pack.value;
    if (hiddenCount) hiddenCount.value = String(count);
  };
  headcount?.addEventListener('input', update);
  pack?.addEventListener('change', update);
  update();
}

function bindUi() {
  document.querySelector('[data-nav-toggle]')?.addEventListener('click', (event) => {
    const button = event.currentTarget as HTMLButtonElement;
    const nav = document.querySelector('[data-mobile-nav]');
    const open = !nav?.classList.contains('open');
    nav?.classList.toggle('open', open);
    button.setAttribute('aria-expanded', String(open));
  });

  document.body.addEventListener('click', (event) => {
    const target = event.target as HTMLElement;
    if (target.closest('[data-open-tray]')) openTray();
    if (target.closest('[data-close-tray]') || target.closest('[data-tray-backdrop]')) closeTray();
    if (target.closest('[data-close-item]') || target.closest('[data-item-backdrop]')) closeItem();
    const open = target.closest('[data-open-item]') as HTMLElement | null;
    if (open?.dataset.openItem) openItem(open.dataset.openItem);
    const add = target.closest('[data-add-item]') as HTMLElement | null;
    if (add?.dataset.addItem) {
      addToTray(add.dataset.addItem);
      openTray();
    }
    const modalAdd = target.closest('[data-modal-add]') as HTMLElement | null;
    if (modalAdd?.dataset.modalAdd) {
      addToTray(modalAdd.dataset.modalAdd);
      closeItem();
      openTray();
    }
    const qty = target.closest('[data-qty]') as HTMLElement | null;
    if (qty?.dataset.qty) {
      const delta = Number(qty.dataset.delta || 0);
      const lines = readTray()
        .map((line) => (line.slug === qty.dataset.qty ? { ...line, qty: line.qty + delta } : line))
        .filter((line) => line.qty > 0);
      writeTray(lines);
    }
    const cat = target.closest('[data-category-tab]') as HTMLElement | null;
    if (cat) {
      setPressed('[data-category-tab]', cat);
      applyMenuFilters();
    }
    const chip = target.closest('[data-filter-chip]') as HTMLElement | null;
    if (chip) {
      setPressed('[data-filter-chip]', chip);
      const select = document.querySelector('[data-filter-select]') as HTMLSelectElement | null;
      if (select && chip.dataset.filterChip) select.value = chip.dataset.filterChip;
      applyMenuFilters();
    }
  });

  document.querySelector('[data-copy-tray]')?.addEventListener('click', async () => {
    const text = trayText();
    try {
      await navigator.clipboard.writeText(text);
      const button = document.querySelector('[data-copy-tray]');
      if (button) button.textContent = 'Copied. Paste into WhatsApp or SMS';
    } catch {
      window.prompt('Copy this order', text);
    }
  });

  document.querySelector('[data-menu-search]')?.addEventListener('input', applyMenuFilters);
  document.querySelector('[data-filter-select]')?.addEventListener('change', (event) => {
    const select = event.currentTarget as HTMLSelectElement;
    const chip = document.querySelector(`[data-filter-chip="${select.value}"]`);
    if (chip) setPressed('[data-filter-chip]', chip);
    applyMenuFilters();
  });
  document.querySelector('[data-print-kit]')?.addEventListener('click', () => window.print());
}

window.addEventListener('load', () => {
  document.documentElement.classList.add('is-ready');
});
hydrateSharedTray();
setupBanner();
updateStatus();
setInterval(updateStatus, 1000);
renderTray();
bindUi();
if (new URLSearchParams(window.location.search).get('tray')) openTray();

const startIdleWork = () => {
  setupFormulaLab();
  applyMenuFilters();
  setupForms();
  setupEstimator();
  setupCommerce();
};

const needsCommerceNow = document.querySelector(
  '[data-checkout-form], [data-loyalty], [data-gift-form], [data-order-status], [data-owner-pay-status], [data-vault-form], [data-catering-form]',
);

if (needsCommerceNow) {
  startIdleWork();
} else if ('requestIdleCallback' in window) {
  window.requestIdleCallback(startIdleWork, { timeout: 1200 });
} else {
  window.setTimeout(startIdleWork, 900);
}
