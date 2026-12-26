import { WEEKLY_WINDOWS, DAY_ORDER, formatClock } from '../lib/hours';
import { siteStatus } from '../data/site-status';

type MenuItem = {
  slug: string;
  title: string;
  price: number;
  priceFormatted: string;
  category: string;
};

type TrayLine = { slug: string; qty: number };

type OrderRecord = {
  id: string;
  demo: boolean;
  provider: string;
  kind: 'order' | 'gift';
  createdAt: number;
  pickupSlot: string;
  customer: { name: string; phone: string; email: string };
  pending?: boolean;
  lines: { title: string; qty: number; price: number }[];
  total: number;
  gift?: { amount: number; recipient: string; message: string };
};

const TRAY_KEY = 'breaking-bun-lab-tray';
const ORDER_KEY = 'breaking-bun-orders';
const LOYALTY_KEY = 'breaking-bun-loyalty';

function aud(value: number) {
  return `A$${value.toFixed(2)}`;
}

function menu(): MenuItem[] {
  return JSON.parse(document.getElementById('menu-data')?.textContent || '[]');
}

function bySlug() {
  return new Map(menu().map((item) => [item.slug, item]));
}

export function readTray(): TrayLine[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(TRAY_KEY) || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function writeTray(lines: TrayLine[]) {
  localStorage.setItem(TRAY_KEY, JSON.stringify(lines));
}

function trayTotal(lines = readTray()) {
  const map = bySlug();
  return lines.reduce((sum, line) => sum + (map.get(line.slug)?.price || 0) * line.qty, 0);
}

function encodeTray(lines: TrayLine[]) {
  return lines.map((line) => `${line.slug}:${line.qty}`).join(',');
}

function decodeTray(value: string): TrayLine[] {
  return value
    .split(',')
    .map((part) => {
      const [slug, qty] = part.split(':');
      return { slug, qty: Number(qty) };
    })
    .filter((line) => line.slug && line.qty > 0);
}

function perthNow() {
  const parts = new Intl.DateTimeFormat('en-AU', {
    timeZone: 'Australia/Perth',
    weekday: 'long',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const get = (type: string) => parts.find((part) => part.type === type)?.value || '';
  return {
    weekday: get('weekday'),
    hour: Number(get('hour')),
    minute: Number(get('minute')),
  };
}

export function pickupSlots() {
  const now = perthNow();
  const startIndex = DAY_ORDER.indexOf(now.weekday as (typeof DAY_ORDER)[number]);
  const nowMins = now.hour * 60 + now.minute;
  const slots: { value: string; label: string }[] = [];

  for (let offset = 0; offset < 7 && slots.length < 16; offset += 1) {
    const day = DAY_ORDER[(startIndex + offset) % 7];
    const windows = WEEKLY_WINDOWS[day] || [];
    for (const window of windows) {
      for (let minute = window.start; minute + 15 <= window.end; minute += 15) {
        if (offset === 0 && minute < nowMins + 15) continue;
        const labelDay = offset === 0 ? 'Today' : day;
        slots.push({
          value: `${labelDay} ${formatClock(minute)} AWST`,
          label: `${labelDay} ${formatClock(minute)} AWST`,
        });
        if (slots.length >= 16) break;
      }
    }
  }
  return slots;
}

function nextOrderId() {
  const current = Number(localStorage.getItem('breaking-bun-order-seq') || '401');
  const next = Number.isFinite(current) ? current + 1 : 402;
  localStorage.setItem('breaking-bun-order-seq', String(next));
  return `BB-${next}`;
}

function pickUpsells(lines: TrayLine[]) {
  const categories = ['Classified reaction', 'Neutralisers', 'Catalysts', 'Level up'];
  const picked: MenuItem[] = [];
  for (const category of categories) {
    const item = menu().find(
      (entry) => entry.category === category && !lines.some((line) => line.slug === entry.slug),
    );
    if (item) picked.push(item);
  }
  return picked;
}

function saveOrder(order: OrderRecord) {
  const existing = JSON.parse(localStorage.getItem(ORDER_KEY) || '[]') as OrderRecord[];
  existing.unshift(order);
  localStorage.setItem(ORDER_KEY, JSON.stringify(existing.slice(0, 12)));
  localStorage.setItem('breaking-bun-last-order', order.id);
}

function loadOrder(id?: string | null) {
  const orders = JSON.parse(localStorage.getItem(ORDER_KEY) || '[]') as OrderRecord[];
  if (id) return orders.find((order) => order.id === id) || orders[0];
  const last = localStorage.getItem('breaking-bun-last-order');
  return orders.find((order) => order.id === last) || orders[0];
}

async function paymentStatus() {
  try {
    const response = await fetch('/api/payments/status');
    if (!response.ok) throw new Error('no api');
    return (await response.json()) as { square: boolean; stripe: boolean; demo: boolean };
  } catch {
    return { square: false, stripe: false, demo: true };
  }
}

async function startCheckout(provider: 'square' | 'stripe', payload: Record<string, unknown>) {
  try {
    const response = await fetch(`/api/checkout/${provider}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!response.ok) throw new Error('checkout failed');
    return (await response.json()) as { demo?: boolean; checkoutUrl?: string; error?: string };
  } catch {
    return { demo: true };
  }
}

function completeDemoOrder(order: Omit<OrderRecord, 'id' | 'createdAt' | 'demo'>, id = nextOrderId()) {
  const record: OrderRecord = {
    ...order,
    id,
    createdAt: Date.now(),
    demo: true,
  };
  saveOrder(record);
  if (record.kind === 'order') writeTray([]);
  window.location.href = `/order-status?order=${record.id}`;
}

function savePendingLiveOrder(order: Omit<OrderRecord, 'createdAt' | 'demo'>) {
  saveOrder({
    ...order,
    createdAt: Date.now(),
    demo: false,
    pending: true,
  });
}

export function hydrateSharedTray() {
  const params = new URLSearchParams(window.location.search);
  const shared = params.get('tray');
  if (!shared) return;
  const lines = decodeTray(shared);
  if (lines.length) writeTray(lines);
}

function refreshCheckoutTray() {
  const list = document.querySelector('[data-checkout-lines]');
  const totalNode = document.querySelector('[data-checkout-total]');
  if (!list && !totalNode) return;
  const map = bySlug();
  const lines = readTray();
  if (list) {
    list.innerHTML = lines.length
      ? lines
          .map((line) => {
            const item = map.get(line.slug);
            return item ? `<p>${line.qty}x ${item.title} · ${aud(item.price * line.qty)}</p>` : '';
          })
          .join('')
      : '<p class="note">Your tray is empty. Add formulas from the lab menu.</p>';
  }
  if (totalNode) totalNode.textContent = aud(trayTotal(lines));
}

export function renderTrayExtras() {
  refreshCheckoutTray();
  const extras = document.querySelector('[data-tray-extras]');
  if (!extras) return;
  const lines = readTray();
  const total = trayTotal(lines);
  const share = `${window.location.origin}/menu?tray=${encodeURIComponent(encodeTray(lines))}`;
  const upsells = pickUpsells(lines);

  extras.innerHTML = `
    <div class="upsell-box">
      <strong>Complete your reaction</strong>
      <div class="cluster">
        ${upsells
          .map(
            (item) =>
              `<button class="chip" type="button" data-add-item="${item.slug}">${item.title} · ${item.priceFormatted}</button>`,
          )
          .join('')}
      </div>
    </div>
    <label>Split the bill
      <input data-split-n type="number" min="1" value="2" />
    </label>
    <p class="note" data-split-copy>${lines.length ? `${aud(total / 2)} each if split 2 ways` : 'Add items to split the bill.'}</p>
    <button class="btn btn-outline" type="button" data-share-tray>Copy shareable tray link</button>
    <a class="btn btn-primary" href="/checkout">Checkout tray</a>
  `;

  extras.querySelector('[data-split-n]')?.addEventListener('input', (event) => {
    const n = Math.max(1, Number((event.target as HTMLInputElement).value) || 1);
    const copy = extras.querySelector('[data-split-copy]');
    if (copy) copy.textContent = `${aud(total / n)} each if split ${n} ways`;
  });

  extras.querySelector('[data-share-tray]')?.addEventListener('click', async () => {
    const button = extras.querySelector('[data-share-tray]');
    try {
      await navigator.clipboard.writeText(share);
      if (button) button.textContent = 'Tray link copied';
    } catch {
      window.prompt('Share this tray', share);
    }
  });
}

function fillSlots(select: HTMLSelectElement | null) {
  if (!select) return;
  const slots = pickupSlots();
  select.innerHTML = slots.map((slot) => `<option value="${slot.value}">${slot.label}</option>`).join('');
}

async function setupCheckoutPage() {
  const form = document.querySelector('[data-checkout-form]') as HTMLFormElement | null;
  if (!form) return;
  const map = bySlug();
  refreshCheckoutTray();
  fillSlots(form.querySelector('[data-slot-select]'));

  const status = await paymentStatus();
  const mode = document.querySelector('[data-pay-mode]');
  const demoCard = document.querySelector('[data-demo-card]') as HTMLElement | null;
  if (mode) {
    mode.textContent = status.demo
      ? 'Preview checkout: you can walk through the full ticket flow here'
      : 'Live checkout available';
  }
  if (demoCard) demoCard.hidden = !status.demo;

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!readTray().length) {
      const error = form.querySelector('[data-checkout-error]');
      error?.classList.add('show');
      if (error) error.textContent = 'Add formulas to the Lab Tray before checkout.';
      return;
    }
    const data = Object.fromEntries(new FormData(form).entries()) as Record<string, string>;
    const provider = (data.provider === 'stripe' ? 'stripe' : 'square') as 'square' | 'stripe';
    const payload = {
      kind: 'order',
      items: readTray(),
      pickupSlot: data.pickupSlot,
      customer: { name: data.name, phone: data.phone, email: data.email },
    };
    const orderId = nextOrderId();
    const lines = readTray().map((line) => {
      const item = map.get(line.slug)!;
      return { title: item.title, qty: line.qty, price: item.price };
    });
    const result = await startCheckout(provider, { ...payload, orderId });
    if (!result.demo && result.checkoutUrl) {
      savePendingLiveOrder({
        id: orderId,
        provider,
        kind: 'order',
        pickupSlot: data.pickupSlot,
        customer: { name: data.name, phone: data.phone, email: data.email },
        lines,
        total: trayTotal(),
      });
      writeTray([]);
      window.location.href = result.checkoutUrl;
      return;
    }
    completeDemoOrder(
      {
        provider,
        kind: 'order',
        pickupSlot: data.pickupSlot,
        customer: { name: data.name, phone: data.phone, email: data.email },
        lines,
        total: trayTotal(),
      },
      orderId,
    );
  });

  const upsellHost = document.querySelector('[data-checkout-upsells]');
  if (upsellHost) {
    const extras = pickUpsells(readTray());
    upsellHost.innerHTML = extras.length
      ? `<p class="note">Complete your reaction</p><div class="cluster">${extras
          .map((item) => `<button class="chip" type="button" data-add-item="${item.slug}">${item.title} · ${item.priceFormatted}</button>`)
          .join('')}</div>`
      : '';
  }
}

function setupOrderStatus() {
  const root = document.querySelector('[data-order-status]');
  if (!root) return;
  const params = new URLSearchParams(window.location.search);
  const order = loadOrder(params.get('order'));
  if (!order) return;

  const isGift = order.kind === 'gift';
  const kicker = document.querySelector('.page-hero .kicker');
  const heading = document.querySelector('.page-hero h1');
  const lede = document.querySelector('.page-hero .wrap p:not(.kicker)');
  if (isGift) {
    if (kicker) kicker.textContent = 'Digital gift voucher';
    if (heading) heading.textContent = 'Voucher tracker';
    if (lede) lede.textContent = 'Follow the gift voucher from payment through to ready to redeem at 2853 Albany Hwy.';
  }
  const stages = isGift
    ? ['Received', 'Voucher prepared', 'Sent to recipient', 'Ready to redeem at 2853 Albany Hwy']
    : ['Received', 'Smashing', 'Packing', 'Ready for Pickup at 2853 Albany Hwy'];
  const elapsed = Date.now() - order.createdAt;
  const stageIndex = Math.min(3, Math.floor(elapsed / 8000));

  root.innerHTML = `
    <div class="panel">
      ${order.demo ? '<p class="lab-pill">Preview ticket. No real charge was made.</p>' : ''}
      ${order.pending ? '<p class="lab-pill">Live checkout started. Show this ticket after payment.</p>' : ''}
      <h2>Order ${order.id}</h2>
      <p>${order.provider.toUpperCase()} · ${isGift ? 'Digital gift voucher' : `Pickup ${order.pickupSlot || 'See ticket'}`}</p>
      <ol class="tracker">
        ${stages
          .map((stage, index) => `<li class="${index <= stageIndex ? 'done' : ''}">${stage}</li>`)
          .join('')}
      </ol>
      <div>
        ${order.lines.map((line) => `<p>${line.qty}x ${line.title} · ${aud(line.price * line.qty)}</p>`).join('')}
      </div>
      <p class="price">Total ${aud(order.total)}</p>
      <p>${isGift ? 'Digital voucher for the recipient. Redeem at 2853 Albany Hwy, Kelmscott WA 6111.' : 'Pickup at 2853 Albany Hwy, Kelmscott WA 6111'}</p>
    </div>
  `;

  if (stageIndex < 3) {
    window.setTimeout(() => setupOrderStatus(), 2000);
  }
}

async function setupLoyalty() {
  const root = document.querySelector('[data-loyalty]');
  if (!root) return;
  const state = JSON.parse(localStorage.getItem(LOYALTY_KEY) || 'null') || {
    id: `LAB-${Math.floor(1000 + Math.random() * 9000)}`,
    stamps: 0,
  };
  const save = () => localStorage.setItem(LOYALTY_KEY, JSON.stringify(state));
  const render = async () => {
    (root.querySelector('[data-loyalty-id]') as HTMLElement).textContent = state.id;
    const grid = root.querySelector('[data-stamp-grid]');
    if (grid) {
      grid.innerHTML = Array.from({ length: 10 }, (_, index) => {
        const filled = index < state.stamps;
        return `<span class="stamp ${filled ? 'filled' : ''}">${filled ? 'BB' : index + 1}</span>`;
      }).join('');
    }
    const bar = root.querySelector('[data-loyalty-bar]') as HTMLElement | null;
    if (bar) bar.style.width = `${Math.min(100, state.stamps * 10)}%`;
    const copy = root.querySelector('[data-loyalty-copy]');
    if (copy) copy.textContent = `${state.stamps} of 10 stamps`;
    const qrHost = document.querySelector('[data-loyalty-qr]');
    if (qrHost) {
      const QRCode = (await import('qrcode')).default;
      qrHost.innerHTML = await QRCode.toString(`https://breakingbun.com.au/loyalty?member=${state.id}`, {
        type: 'svg',
        margin: 1,
        color: { dark: '#092143', light: '#FAFBFC' },
      });
    }
  };
  root.querySelector('[data-add-stamp]')?.addEventListener('click', () => {
    state.stamps = state.stamps >= 10 ? 0 : state.stamps + 1;
    save();
    void render();
  });
  root.querySelector('[data-reset-loyalty]')?.addEventListener('click', () => {
    state.stamps = 0;
    save();
    void render();
  });
  save();
  await render();
}

async function setupGifts() {
  const form = document.querySelector('[data-gift-form]') as HTMLFormElement | null;
  if (!form) return;
  let amount = 25;
  const previewAmount = document.querySelector('[data-gift-preview-amount]');
  const previewTo = document.querySelector('[data-gift-preview-to]');
  const previewMessage = document.querySelector('[data-gift-preview-message]');
  const refresh = () => {
    if (previewAmount) previewAmount.textContent = aud(amount);
  };
  form.querySelectorAll('[data-gift-amount]').forEach((button) => {
    button.addEventListener('click', () => {
      amount = Number((button as HTMLElement).dataset.giftAmount);
      form.querySelectorAll('[data-gift-amount]').forEach((node) => node.classList.remove('active'));
      button.classList.add('active');
      refresh();
    });
  });
  form.addEventListener('input', () => {
    const custom = Number((form.elements.namedItem('custom') as HTMLInputElement).value);
    if (custom >= 10) amount = custom;
    if (previewTo) previewTo.textContent = `For ${(form.elements.namedItem('recipient') as HTMLInputElement).value || 'a friend'}`;
    if (previewMessage) previewMessage.textContent = (form.elements.namedItem('message') as HTMLTextAreaElement).value || 'Enjoy a formula from the lab.';
    refresh();
  });
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(form).entries()) as Record<string, string>;
    const provider = (data.provider === 'stripe' ? 'stripe' : 'square') as 'square' | 'stripe';
    const custom = Number(data.custom);
    if (custom >= 10 && custom <= 500) amount = custom;
    const orderId = nextOrderId();
    const result = await startCheckout(provider, {
      kind: 'gift',
      orderId,
      gift: { amount, recipient: data.recipient, message: data.message },
      customer: { name: data.recipient, email: data.email },
    });
    const giftOrder = {
      provider,
      kind: 'gift' as const,
      pickupSlot: 'Digital delivery',
      customer: { name: data.recipient, phone: '', email: data.email },
      lines: [{ title: `Gift voucher for ${data.recipient}`, qty: 1, price: amount }],
      total: amount,
      gift: { amount, recipient: data.recipient, message: data.message },
    };
    if (!result.demo && result.checkoutUrl) {
      savePendingLiveOrder({ ...giftOrder, id: orderId });
      window.location.href = result.checkoutUrl;
      return;
    }
    completeDemoOrder(giftOrder, orderId);
  });
}

function setupVault() {
  const form = document.querySelector('[data-vault-form]') as HTMLFormElement | null;
  if (!form) return;
  const unlock = (demo: boolean) => {
    document.querySelector('[data-vault-panel]')?.removeAttribute('hidden');
    const status = document.querySelector('[data-vault-status]');
    status?.classList.add('show');
    if (status) {
      status.textContent = demo
        ? 'Vault preview unlocked. Join VIP for the next limited drop alert.'
        : 'Vault unlocked. Join VIP for the next limited drop alert.';
    }
  };
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const code = String(new FormData(form).get('code') || '')
      .trim()
      .toUpperCase();
    if (code === 'B01') unlock(false);
    else {
      const status = document.querySelector('[data-vault-status]');
      status?.classList.add('show');
      if (status) status.textContent = 'Code not recognised. Try the classic smash formula code, or preview the vault.';
    }
  });
  document.querySelector('[data-vault-demo]')?.addEventListener('click', () => unlock(true));
}

async function setupOwnerHub() {
  const node = document.querySelector('[data-owner-pay-status]');
  if (!node) return;
  const status = await paymentStatus();
  node.textContent = status.demo
    ? 'Demo mode is active. Square and Stripe keys are not configured on this host yet.'
    : `Square ${status.square ? 'ready' : 'missing'} · Stripe ${status.stripe ? 'ready' : 'missing'}`;
}

export function setupBanner() {
  const banner = document.querySelector('[data-site-banner]');
  if (!banner || siteStatus.soldOutTonight) return;
  const countdown = banner.querySelector('[data-opening-countdown]');
  const tick = () => {
    if (!countdown) return;
    if (siteStatus.grandOpeningAt) {
      const ms = new Date(siteStatus.grandOpeningAt).getTime() - Date.now();
      countdown.textContent = ms > 0 ? formatCountdownLocal(ms) : 'Doors are open';
      return;
    }
    const slots = pickupSlots();
    countdown.textContent = slots[0] ? slots[0].label : 'See pickup hours';
  };
  tick();
  window.setInterval(tick, 30000);
}

function formatCountdownLocal(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const days = Math.floor(total / 86400);
  const hours = Math.floor((total % 86400) / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  return `${days}d ${hours}h ${minutes}m`;
}

export function setupCommerce() {
  hydrateSharedTray();
  if (new URLSearchParams(window.location.search).get('tray')) {
    const drawer = document.querySelector('[data-tray-drawer]');
    drawer?.classList.add('open');
    drawer?.setAttribute('aria-hidden', 'false');
    document.querySelector('[data-tray-backdrop]')?.classList.add('open');
  }
  renderTrayExtras();
  void setupCheckoutPage();
  setupOrderStatus();
  void setupLoyalty();
  void setupGifts();
  setupVault();
  void setupOwnerHub();
  if ('serviceWorker' in navigator) {
    void navigator.serviceWorker.register('/sw.js');
  }
}
