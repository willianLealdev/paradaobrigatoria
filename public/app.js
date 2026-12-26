/* Parada Obrigatória - app */
'use strict';

// ================= Utilidades =================
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const BRL = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const money = (c) => BRL.format((c || 0) / 100);
const moneyShort = (c) => {
  const v = (c || 0) / 100;
  if (Math.abs(v) >= 1000) return 'R$ ' + (v / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + 'k';
  return 'R$ ' + Math.round(v).toLocaleString('pt-BR');
};
const num = (n) => (n || 0).toLocaleString('pt-BR');
const pct = (n) => (isFinite(n) ? n : 0).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + '%';
// "12,50" | "12.50" | "1.234,56" -> centavos
function parseMoney(s) {
  s = String(s || '').trim().replace(/[^\d.,-]/g, '');
  if (!s) return NaN;
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  const v = Number(s);
  return isFinite(v) ? Math.round(v * 100) : NaN;
}
const centsToInput = (c) => ((c || 0) / 100).toFixed(2).replace('.', ',');
const pad = (n) => String(n).padStart(2, '0');
const dayKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const fmtDate = (ms) => new Date(ms).toLocaleDateString('pt-BR');
const fmtDateTime = (ms) => new Date(ms).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' });
const fmtTime = (ms) => new Date(ms).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
const MONTHS = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
const initials = (n) => String(n || '?').trim().split(/\s+/).slice(0, 2).map((p) => p[0]).join('').toUpperCase();

// ================= Ícones =================
const I = (p) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const ICON = {
  dash: I('<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>'),
  in: I('<path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="M12 13V8M9.5 10.5 12 13l2.5-2.5"/><path d="M3 8l9 5 9-5"/>'),
  out: I('<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/>'),
  report: I('<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 5-6"/>'),
  users: I('<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>'),
  logout: I('<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5M21 12H9"/>'),
  key: I('<circle cx="7.5" cy="15.5" r="5.5"/><path d="M21 2l-9.6 9.6M15.5 7.5l3 3L22 7l-3-3"/>'),
  money: I('<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 12h.01M18 12h.01"/>'),
  pix: I('<path d="M12 2.5 21.5 12 12 21.5 2.5 12z"/><path d="M8.5 9.5 12 13l3.5-3.5M8.5 14.5 12 11l3.5 3.5"/>'),
  card: I('<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h4"/>'),
  trend: I('<path d="M22 7 13.5 15.5 8.5 10.5 2 17"/><path d="M16 7h6v6"/>'),
  box: I('<path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="M3 8l9 5 9-5M12 13v8"/>'),
  cart: I('<circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.7 13.4a2 2 0 0 0 2 1.6h9.7a2 2 0 0 0 2-1.6L23 6H6"/>'),
  ticket: I('<path d="M3 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v3a2 2 0 0 0 0 4v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-3a2 2 0 0 0 0-4z"/>'),
  edit: I('<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>'),
  trash: I('<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/>'),
  plus: I('<path d="M12 5v14M5 12h14"/>'),
  search: I('<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>'),
  alert: I('<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>'),
  download: I('<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5M12 15V3"/>'),
  print: I('<path d="M6 9V2h12v7"/><rect x="6" y="14" width="12" height="8"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/>'),
  check: I('<path d="M20 6 9 17l-5-5"/>'),
  restock: I('<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>'),
};

const PAY_LABEL = (s) => {
  if (s.payment === 'dinheiro') return 'Dinheiro';
  if (s.payment === 'pix') return 'Pix';
  if (s.card_type === 'debito') return 'Débito';
  return s.installments > 1 ? `Crédito ${s.installments}x` : 'Crédito à vista';
};
const PAY_KEY = (s) => (s.payment === 'cartao' ? (s.card_type === 'debito' ? 'debito' : 'credito') : s.payment);
const PAY_META = {
  dinheiro: { label: 'Dinheiro', color: '#12A150', badge: 'b-green' },
  pix: { label: 'Pix', color: '#14B8A6', badge: 'b-blue' },
  debito: { label: 'Débito', color: '#2F6FEB', badge: 'b-blue' },
  credito: { label: 'Crédito', color: '#7C4DDB', badge: 'b-purple' },
};

// ================= API =================
async function api(method, url, body) {
  const opts = { method, headers: {}, credentials: 'same-origin' };
  if (body !== undefined) { opts.headers['Content-Type'] = 'application/json'; opts.body = JSON.stringify(body); }
  let res;
  try { res = await fetch(url, opts); }
  catch { throw new Error('Sem conexão com o servidor. Verifique a internet.'); }
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && url !== '/api/login' && url !== '/api/me/password') { state.user = null; renderLogin(); }
  if (!res.ok) throw new Error(data.error || 'Algo deu errado');
  return data;
}

// ================= Avisos e janelas =================
function toast(msg, type = 'ok') {
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.innerHTML = (type === 'ok' ? ICON.check.replace('<svg', '<svg width="18" height="18"') : '') + `<span>${esc(msg)}</span>`;
  $('#toasts').appendChild(el);
  setTimeout(() => { el.style.opacity = '0'; el.style.transition = '.3s'; setTimeout(() => el.remove(), 300); }, 3200);
}

function openModal(html, { locked = false } = {}) {
  closeModal();
  const ov = document.createElement('div');
  ov.className = 'overlay';
  ov.innerHTML = `<div class="modal" role="dialog" aria-modal="true">${html}</div>`;
  if (!locked) ov.addEventListener('mousedown', (e) => { if (e.target === ov) closeModal(); });
  document.body.appendChild(ov);
  $$('[data-close]', ov).forEach((b) => b.addEventListener('click', closeModal));
  setTimeout(() => $('input', ov)?.focus(), 50);
  return ov;
}
function closeModal() { $$('.overlay').forEach((o) => o.remove()); }

function confirmBox(title, text, okLabel = 'Confirmar', danger = true) {
  return new Promise((resolve) => {
    const ov = openModal(`<h3>${esc(title)}</h3><p class="card-sub">${esc(text)}</p>
      <div class="modal-actions"><button class="btn btn-ghost" data-no>Cancelar</button>
      <button class="btn ${danger ? 'btn-primary' : 'btn-dark'}" data-yes>${esc(okLabel)}</button></div>`);
    $('[data-no]', ov).onclick = () => { closeModal(); resolve(false); };
    $('[data-yes]', ov).onclick = () => { closeModal(); resolve(true); };
  });
}

function busy(btn, on) {
  if (!btn) return;
  if (on) { btn.dataset.label = btn.innerHTML; btn.disabled = true; btn.innerHTML = 'Salvando…'; }
  else { btn.disabled = false; if (btn.dataset.label) btn.innerHTML = btn.dataset.label; }
}

// ================= Estado =================
const state = { user: null, view: 'dashboard', products: [] };

async function loadProducts() { state.products = await api('GET', '/api/products'); return state.products; }

// ================= Períodos =================
const PERIODS = [
  { id: 'today', label: 'Hoje' },
  { id: 'yesterday', label: 'Ontem' },
  { id: '7', label: 'Últimos 7 dias' },
  { id: '30', label: 'Últimos 30 dias' },
  { id: 'month', label: 'Este mês' },
  { id: 'lastmonth', label: 'Mês passado' },
  { id: 'pickmonth', label: 'Escolher mês' },
  { id: 'custom', label: 'Personalizado' },
];
function periodRange(id, extra = {}) {
  const today = startOfDay(new Date());
  switch (id) {
    case 'today': return [today, addDays(today, 1)];
    case 'yesterday': return [addDays(today, -1), today];
    case '7': return [addDays(today, -6), addDays(today, 1)];
    case '30': return [addDays(today, -29), addDays(today, 1)];
    case 'month': return [new Date(today.getFullYear(), today.getMonth(), 1), addDays(today, 1)];
    case 'lastmonth': return [new Date(today.getFullYear(), today.getMonth() - 1, 1), new Date(today.getFullYear(), today.getMonth(), 1)];
    case 'pickmonth': {
      const [y, m] = (extra.month || dayKey(today).slice(0, 7)).split('-').map(Number);
      return [new Date(y, m - 1, 1), new Date(y, m, 1)];
    }
    case 'custom': {
      const f = extra.from ? new Date(extra.from + 'T00:00') : addDays(today, -29);
      const t = extra.to ? addDays(new Date(extra.to + 'T00:00'), 1) : addDays(today, 1);
      return [f, t];
    }
  }
  return [today, addDays(today, 1)];
}
const rangeQuery = ([f, t]) => `from=${f.getTime()}&to=${t.getTime()}`;

// ================= Cálculos =================
function summarize(sales, entries = []) {
  const s = { revenue: 0, cost: 0, profit: 0, count: sales.length, items: 0, invest: 0, entryItems: 0, byPay: {}, byProduct: {} };
  for (const v of sales) {
    const cost = v.unit_cost_cents * v.qty;
    s.revenue += v.total_cents; s.cost += cost; s.items += v.qty;
    const k = PAY_KEY(v);
    s.byPay[k] = s.byPay[k] || { total: 0, count: 0 };
    s.byPay[k].total += v.total_cents; s.byPay[k].count++;
    const p = (s.byProduct[v.product_id] = s.byProduct[v.product_id] || { name: v.product_name, qty: 0, total: 0, profit: 0 });
    p.qty += v.qty; p.total += v.total_cents; p.profit += v.total_cents - cost;
  }
  for (const e of entries) { s.invest += e.cost_cents * e.qty; s.entryItems += e.qty; }
  s.profit = s.revenue - s.cost;
  s.margin = s.revenue ? (s.profit / s.revenue) * 100 : 0;
  s.ticket = s.count ? s.revenue / s.count : 0;
  return s;
}

function dailySeries(sales, from, to) {
  const days = [];
  for (let d = new Date(from); d < to; d = addDays(d, 1)) days.push({ key: dayKey(d), date: new Date(d), revenue: 0, profit: 0, count: 0 });
  const map = Object.fromEntries(days.map((d) => [d.key, d]));
  for (const v of sales) {
    const d = map[dayKey(new Date(v.created_at))];
    if (d) { d.revenue += v.total_cents; d.profit += v.total_cents - v.unit_cost_cents * v.qty; d.count++; }
  }
  return days;
}

// ================= Gráficos (SVG) =================
function barChart(days) {
  const W = 760, H = 260, L = 54, R = 10, T = 14, B = 30;
  const max = Math.max(1, ...days.map((d) => Math.max(d.revenue, d.profit)));
  const nice = niceMax(max);
  const iw = W - L - R, ih = H - T - B;
  const slot = iw / days.length;
  const bw = Math.max(2, Math.min(18, slot * 0.34));
  let g = '';
  for (let i = 0; i <= 5; i++) {
    const y = T + ih - (ih * i) / 5;
    g += `<line x1="${L}" x2="${W - R}" y1="${y}" y2="${y}" stroke="#EEF0F5"/>`;
    g += `<text x="${L - 8}" y="${y + 4}" text-anchor="end">${moneyShort((nice * i) / 5)}</text>`;
  }
  const step = Math.ceil(days.length / 10);
  days.forEach((d, i) => {
    const cx = L + slot * i + slot / 2;
    const h1 = (d.revenue / nice) * ih, h2 = (Math.max(0, d.profit) / nice) * ih;
    const tip = `${d.date.toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' })}|Faturamento: ${money(d.revenue)}|Lucro: ${money(d.profit)}|Vendas: ${d.count}`;
    g += `<g data-tip="${esc(tip)}"><rect x="${cx - slot / 2}" y="${T}" width="${slot}" height="${ih}" fill="transparent"/>`;
    g += `<rect x="${cx - bw - 1}" y="${T + ih - h1}" width="${bw}" height="${h1}" rx="${Math.min(4, bw / 2)}" fill="#D62828"/>`;
    g += `<rect x="${cx + 1}" y="${T + ih - h2}" width="${bw}" height="${h2}" rx="${Math.min(4, bw / 2)}" fill="#12A150"/></g>`;
    if (i % step === 0 || days.length <= 10) {
      g += `<text x="${cx}" y="${H - 10}" text-anchor="middle">${pad(d.date.getDate())}/${pad(d.date.getMonth() + 1)}</text>`;
    }
  });
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet">${g}</svg>`;
}
function niceMax(v) {
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  for (const m of [1, 2, 2.5, 5, 10]) if (m * p >= v) return m * p;
  return 10 * p;
}

function donut(byPay) {
  const items = Object.keys(PAY_META).map((k) => ({ k, ...PAY_META[k], total: byPay[k]?.total || 0, count: byPay[k]?.count || 0 }));
  const sum = items.reduce((a, b) => a + b.total, 0);
  const R = 70, C = 2 * Math.PI * R;
  let off = 0, arcs = '';
  if (!sum) arcs = `<circle cx="90" cy="90" r="${R}" fill="none" stroke="#EEF0F5" stroke-width="24"/>`;
  for (const it of items) {
    if (!it.total) continue;
    const len = (it.total / sum) * C;
    arcs += `<circle cx="90" cy="90" r="${R}" fill="none" stroke="${it.color}" stroke-width="24" stroke-dasharray="${len} ${C - len}" stroke-dashoffset="${-off}" transform="rotate(-90 90 90)" data-tip="${esc(`${it.label}|${money(it.total)}|${it.count} venda(s)`)}"/>`;
    off += len;
  }
  const svg = `<svg viewBox="0 0 180 180">${arcs}<text x="90" y="84" text-anchor="middle" font-size="12" fill="#6B7385" font-family="inherit">Total</text>
    <text x="90" y="104" text-anchor="middle" font-size="17" font-weight="800" fill="#161A24" font-family="inherit">${moneyShort(sum)}</text></svg>`;
  const legend = items.map((it) => `<div class="dl"><span><i style="display:inline-block;width:10px;height:10px;border-radius:3px;background:${it.color};margin-right:8px"></i>${it.label}</span>
    <span><b>${money(it.total)}</b> <span class="muted small">${sum ? pct((it.total / sum) * 100) : '0%'}</span></span></div>`).join('');
  return `<div class="donut-wrap">${svg}<div class="donut-legend">${legend}</div></div>`;
}

function topProducts(byProduct, limit = 6) {
  const list = Object.values(byProduct).sort((a, b) => b.total - a.total).slice(0, limit);
  if (!list.length) return emptyState('Nenhuma venda no período');
  const max = list[0].total || 1;
  return list.map((p) => `<div class="bar-row"><div class="br-top"><span>${esc(p.name)}</span><span><b>${money(p.total)}</b> <span class="muted small">· ${num(p.qty)} un.</span></span></div>
    <div class="bar-track"><div class="bar-fill" style="width:${Math.max(3, (p.total / max) * 100)}%"></div></div></div>`).join('');
}

// ================= Busca de produto (digitar para filtrar) =================
const norm = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

function highlight(name, words) {
  const chars = [...name];
  const n = chars.map((c) => norm(c));
  if (!words.length || n.some((c) => c.length !== 1)) return esc(name);
  const flat = n.join(''), mark = new Array(chars.length).fill(false);
  for (const w of words) {
    for (let i = flat.indexOf(w); i !== -1; i = flat.indexOf(w, i + 1)) for (let k = i; k < i + w.length; k++) mark[k] = true;
  }
  let out = '', open = false;
  chars.forEach((c, i) => {
    if (mark[i] && !open) { out += '<mark>'; open = true; }
    if (!mark[i] && open) { out += '</mark>'; open = false; }
    out += esc(c);
  });
  return out + (open ? '</mark>' : '');
}

// root: onde o campo aparece; hidden: <input type=hidden> que guarda o id escolhido
function productPicker(root, hidden, list, { placeholder = 'Digite o nome do produto…', autofocus = false } = {}) {
  root.innerHTML = `<div class="search"><span>${ICON.search}</span>
      <input class="input" type="text" placeholder="${esc(placeholder)}" autocomplete="off" role="combobox" aria-expanded="false" ${list.length ? '' : 'disabled'}>
      <button type="button" class="picker-clear hidden" aria-label="Limpar">×</button></div>
    <div class="picker-list hidden" role="listbox"></div>`;
  const inp = $('input', root), box = $('.picker-list', root), clr = $('.picker-clear', root);
  let items = [], active = 0;

  const close = () => { box.classList.add('hidden'); inp.setAttribute('aria-expanded', 'false'); };
  const choose = (p) => {
    hidden.value = p ? p.id : '';
    inp.value = p ? p.name : '';
    clr.classList.toggle('hidden', !p);
    close();
    hidden.dispatchEvent(new Event('change'));
  };
  const render = () => {
    const words = norm(inp.value).trim().split(/\s+/).filter(Boolean);
    items = list.filter((p) => words.every((w) => norm(p.name).includes(w))).slice(0, 40);
    active = Math.min(active, Math.max(0, items.length - 1));
    box.innerHTML = items.length
      ? items.map((p, i) => `<button type="button" class="picker-item ${i === active ? 'on' : ''}" data-i="${i}">
          <span class="pi-name">${highlight(p.name, words)}</span>
          <span class="pi-meta"><b>${money(p.price_cents)}</b> · <span class="${p.qty <= 3 ? 'down' : ''}">${p.qty} em estoque</span></span></button>`).join('')
      : `<div class="picker-empty">Nenhum produto encontrado com "${esc(inp.value)}"</div>`;
    box.classList.remove('hidden');
    inp.setAttribute('aria-expanded', 'true');
    box.querySelector('.on')?.scrollIntoView({ block: 'nearest' });
  };

  inp.addEventListener('input', (e) => {
    e.stopPropagation();
    active = 0;
    if (hidden.value) { hidden.value = ''; hidden.dispatchEvent(new Event('change')); }
    clr.classList.toggle('hidden', !inp.value);
    render();
  });
  inp.addEventListener('focus', () => { if (!hidden.value) render(); else inp.select(); });
  inp.addEventListener('click', () => { if (box.classList.contains('hidden')) render(); });
  inp.addEventListener('blur', () => setTimeout(close, 150));
  inp.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (box.classList.contains('hidden')) return render();
      active = (active + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % Math.max(1, items.length);
      render();
    } else if (e.key === 'Enter') {
      if (!box.classList.contains('hidden') && items[active]) { e.preventDefault(); choose(items[active]); }
    } else if (e.key === 'Escape') close();
  });
  box.addEventListener('mousedown', (e) => e.preventDefault()); // não perder o foco ao clicar
  box.addEventListener('click', (e) => {
    const b = e.target.closest('[data-i]');
    if (b) choose(items[Number(b.dataset.i)]);
  });
  clr.addEventListener('click', () => { choose(null); inp.focus(); });
  if (autofocus && list.length && matchMedia('(min-width: 861px)').matches) setTimeout(() => inp.focus(), 60);
}

function emptyState(text) { return `<div class="empty">${ICON.box}${esc(text)}</div>`; }

// Dica ao passar o mouse nos gráficos
let tipEl;
document.addEventListener('mousemove', (e) => {
  const t = e.target.closest?.('[data-tip]');
  if (!t) { tipEl?.remove(); tipEl = null; return; }
  if (!tipEl) { tipEl = document.createElement('div'); tipEl.className = 'tip'; document.body.appendChild(tipEl); }
  const [h, ...rest] = t.dataset.tip.split('|');
  tipEl.innerHTML = `<b>${esc(h)}</b><br>${rest.map(esc).join('<br>')}`;
  const x = Math.min(e.clientX + 14, innerWidth - tipEl.offsetWidth - 10);
  tipEl.style.left = x + 'px'; tipEl.style.top = (e.clientY + 14) + 'px';
});

function kpi(label, value, foot, color, icon, hero = false) {
  return `<div class="card kpi c-${color} ${hero ? 'hero' : ''}"><div class="k-label"><span class="k-ico">${ICON[icon]}</span>${esc(label)}</div>
    <div class="k-value">${value}</div>${foot ? `<div class="k-foot">${foot}</div>` : ''}</div>`;
}

// ================= Login =================
function renderLogin() {
  closeModal();
  $('#root').innerHTML = `
  <div class="login-wrap">
    <div class="login-hero">
      <img src="/icons/logo.svg" alt="Parada Obrigatória">
      <h1>Parada Obrigatória</h1>
      <p>Controle de estoque, vendas e relatórios da loja, em um só lugar.</p>
    </div>
    <div class="login-box">
      <form class="login-card" id="loginForm" autocomplete="on">
        <img class="logo-mobile" src="/icons/logo.svg" alt="Parada Obrigatória">
        <h2>Bem-vindo(a)!</h2>
        <p class="sub">Entre com seu usuário e senha.</p>
        <div id="loginErr"></div>
        <label class="f"><span>Usuário</span><input class="input" name="username" autocomplete="username" autocapitalize="none" required></label>
        <label class="f"><span>Senha</span><input class="input" name="password" type="password" autocomplete="current-password" required></label>
        <button class="btn btn-primary btn-block" type="submit">Entrar</button>
        <p class="hint" style="text-align:center;margin-top:18px">Não tem acesso? Peça ao administrador da loja.</p>
      </form>
    </div>
  </div>`;
  $('#loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = new FormData(e.target), btn = $('button', e.target);
    busy(btn, true); $('#loginErr').innerHTML = '';
    try {
      const { user } = await api('POST', '/api/login', { username: f.get('username'), password: f.get('password') });
      state.user = user; state.view = 'dashboard';
      await startApp();
    } catch (err) {
      $('#loginErr').innerHTML = `<div class="error-msg">${esc(err.message)}</div>`;
      busy(btn, false);
    }
  });
}

function changePasswordModal(forced = false) {
  const ov = openModal(`
    <h3>${forced ? 'Crie uma nova senha' : 'Trocar minha senha'}</h3>
    <p class="card-sub">${forced ? 'Por segurança, troque a senha provisória antes de continuar.' : 'A nova senha precisa ter pelo menos 6 caracteres.'}</p>
    <form id="pwForm"><div id="pwErr"></div>
      <label class="f"><span>Senha atual</span><input class="input" type="password" name="current" autocomplete="current-password" required></label>
      <label class="f"><span>Nova senha</span><input class="input" type="password" name="password" minlength="6" autocomplete="new-password" required></label>
      <label class="f"><span>Repita a nova senha</span><input class="input" type="password" name="password2" minlength="6" autocomplete="new-password" required></label>
      <div class="modal-actions">${forced ? '' : '<button type="button" class="btn btn-ghost" data-close>Cancelar</button>'}
      <button class="btn btn-primary" type="submit">Salvar senha</button></div>
    </form>`, { locked: forced });
  $('#pwForm', ov).addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    if (f.get('password') !== f.get('password2')) { $('#pwErr').innerHTML = '<div class="error-msg">As senhas não são iguais</div>'; return; }
    try {
      await api('POST', '/api/me/password', { current: f.get('current'), password: f.get('password') });
      state.user.must_change = false;
      closeModal(); toast('Senha alterada!');
    } catch (err) { $('#pwErr').innerHTML = `<div class="error-msg">${esc(err.message)}</div>`; }
  });
}

async function logout() {
  await api('POST', '/api/logout').catch(() => {});
  state.user = null; renderLogin();
}

// ================= Estrutura do app =================
const NAV = [
  { id: 'dashboard', label: 'Dashboard', icon: 'dash' },
  { id: 'entrada', label: 'Entrada', icon: 'in' },
  { id: 'saida', label: 'Saída', icon: 'out' },
  { id: 'relatorios', label: 'Relatórios', icon: 'report' },
  { id: 'usuarios', label: 'Usuários', icon: 'users', admin: true },
];

async function startApp() {
  const isAdmin = state.user.role === 'admin';
  $('#root').innerHTML = `
  <div class="app">
    <aside class="side">
      <div class="brand"><img src="/icons/logo.svg" alt=""><div><b>Parada Obrigatória</b><small>Gestão da loja</small></div></div>
      <nav class="nav">${NAV.filter((n) => !n.admin || isAdmin).map((n) => `<button data-view="${n.id}">${ICON[n.icon]}<span>${n.label}</span></button>`).join('')}</nav>
      <div class="spacer"></div>
      <div class="me"><div class="avatar">${esc(initials(state.user.name))}</div>
        <div class="who"><b>${esc(state.user.name)}</b><small>${isAdmin ? 'Administrador' : 'Vendedor(a)'}</small></div>
        <button class="icon-btn" title="Trocar senha" data-pw>${ICON.key}</button>
        <button class="icon-btn" title="Sair" data-logout>${ICON.logout}</button></div>
    </aside>
    <div>
      <header class="mobile-head"><img src="/icons/logo.svg" alt=""><b>Parada Obrigatória</b>
        <button class="icon-btn" title="Trocar senha" data-pw>${ICON.key}</button>
        <button class="icon-btn" title="Sair" data-logout>${ICON.logout}</button></header>
      <main class="main" id="view"></main>
    </div>
  </div>`;
  $$('[data-view]').forEach((b) => b.addEventListener('click', () => go(b.dataset.view)));
  $$('[data-logout]').forEach((b) => b.addEventListener('click', logout));
  $$('[data-pw]').forEach((b) => b.addEventListener('click', () => changePasswordModal(false)));
  await go(state.view);
  if (state.user.must_change) changePasswordModal(true);
}

async function go(view) {
  if (view === 'usuarios' && state.user.role !== 'admin') view = 'dashboard';
  state.view = view;
  $$('[data-view]').forEach((b) => b.classList.toggle('active', b.dataset.view === view));
  const el = $('#view');
  el.innerHTML = `<div class="empty">Carregando…</div>`;
  window.scrollTo(0, 0);
  try { await VIEWS[view](el); }
  catch (err) { el.innerHTML = `<div class="error-msg">${esc(err.message)}</div>`; }
}

function topbar(title, sub, right = '') {
  return `<div class="topbar"><div><h1>${title}</h1>${sub ? `<p>${sub}</p>` : ''}</div>${right}</div>`;
}

// ================= Dashboard =================
async function viewDashboard(el) {
  const today = startOfDay(new Date());
  const from30 = addDays(today, -29), tomorrow = addDays(today, 1);
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
  const from = new Date(Math.min(from30, monthStart));
  const [sales, products] = await Promise.all([api('GET', `/api/sales?${rangeQuery([from, tomorrow])}`), loadProducts()]);
  const sToday = summarize(sales.filter((s) => s.created_at >= +today));
  const sYest = summarize(sales.filter((s) => s.created_at >= +addDays(today, -1) && s.created_at < +today));
  const sMonth = summarize(sales.filter((s) => s.created_at >= +monthStart));
  const s30 = sales.filter((s) => s.created_at >= +from30);
  const days = dailySeries(s30, from30, tomorrow);
  const stockItems = products.reduce((a, p) => a + p.qty, 0);
  const stockCost = products.reduce((a, p) => a + p.qty * p.cost_cents, 0);
  const stockSale = products.reduce((a, p) => a + p.qty * p.price_cents, 0);
  const low = products.filter((p) => p.qty <= 3).sort((a, b) => a.qty - b.qty);
  const hour = new Date().getHours();
  const hello = hour < 12 ? 'Bom dia' : hour < 18 ? 'Boa tarde' : 'Boa noite';
  const diff = sYest.revenue ? ((sToday.revenue - sYest.revenue) / sYest.revenue) * 100 : null;

  el.innerHTML = topbar(`${hello}, ${esc(state.user.name.split(' ')[0])}!`,
    new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }),
    `<button class="btn btn-primary" data-go="saida">${ICON.cart} Nova venda</button>`) + `
  <div class="grid g-kpi">
    ${kpi('Vendido hoje', money(sToday.revenue), diff === null ? `${sToday.count} venda(s)` : `<span class="${diff >= 0 ? 'up' : 'down'}">${diff >= 0 ? '▲' : '▼'} ${pct(Math.abs(diff))}</span> vs. ontem`, 'red', 'money', true)}
    ${kpi('Lucro hoje', money(sToday.profit), `Margem ${pct(sToday.margin)}`, 'green', 'trend')}
    ${kpi(`Vendido em ${MONTHS[today.getMonth()].toLowerCase()}`, money(sMonth.revenue), `${num(sMonth.count)} vendas · lucro ${money(sMonth.profit)}`, 'blue', 'report')}
    ${kpi('Estoque', `${num(stockItems)} un.`, `Custo ${money(stockCost)} · venda ${money(stockSale)}`, 'yellow', 'box')}
  </div>
  <div class="grid g-2" style="margin-top:18px">
    <div class="card"><div class="card-head"><div><h3>Últimos 30 dias</h3><p class="card-sub">Faturamento e lucro por dia</p></div>
      <div class="legend"><span><i style="background:#D62828"></i>Faturamento</span><span><i style="background:#12A150"></i>Lucro</span></div></div>
      ${barChart(days)}</div>
    <div class="card"><h3>Formas de pagamento</h3><p class="card-sub">Mês atual</p>${donut(sMonth.byPay)}</div>
  </div>
  <div class="grid g-2e" style="margin-top:18px">
    <div class="card"><div class="card-head"><div><h3>Últimas vendas</h3><p class="card-sub">As 8 mais recentes</p></div>
      <button class="btn btn-ghost btn-sm" data-go="relatorios">Ver relatório</button></div>
      <div class="list">${sales.slice(0, 8).map(saleLi).join('') || emptyState('Nenhuma venda ainda')}</div></div>
    <div class="card"><div class="card-head"><div><h3>Estoque baixo</h3><p class="card-sub">Produtos com 3 unidades ou menos</p></div>
      <button class="btn btn-ghost btn-sm" data-go="entrada">Repor</button></div>
      <div class="list">${low.slice(0, 8).map((p) => `<div class="li"><div class="li-ico" style="background:${p.qty === 0 ? 'var(--red-soft)' : 'var(--yellow-soft)'};color:${p.qty === 0 ? 'var(--red)' : '#B07A00'}">${ICON.alert}</div>
        <div class="li-main"><b>${esc(p.name)}</b><small>Venda ${money(p.price_cents)}</small></div>
        <div class="li-end"><span class="badge ${p.qty === 0 ? 'b-red' : 'b-yellow'}">${p.qty === 0 ? 'Esgotado' : p.qty + ' un.'}</span></div></div>`).join('') || emptyState('Tudo certo com o estoque 👍')}</div></div>
  </div>`;
  $$('[data-go]', el).forEach((b) => b.addEventListener('click', () => go(b.dataset.go)));
}

function saleLi(s) {
  const k = PAY_KEY(s);
  return `<div class="li"><div class="li-ico">${k === 'dinheiro' ? ICON.money : k === 'pix' ? ICON.pix : ICON.card}</div>
    <div class="li-main"><b>${esc(s.product_name)} <span class="muted small">× ${s.qty}</span></b><small>${fmtDateTime(s.created_at)} · ${esc(PAY_LABEL(s))}${s.user_name ? ' · ' + esc(s.user_name) : ''}</small></div>
    <div class="li-end">${money(s.total_cents)}<small>${money(s.unit_price_cents)} un.</small></div></div>`;
}

// ================= Entrada =================
async function viewEntrada(el) {
  const today = startOfDay(new Date());
  const [products, entries] = await Promise.all([loadProducts(), api('GET', `/api/entries?${rangeQuery([addDays(today, -29), addDays(today, 1)])}`)]);
  const isAdmin = state.user.role === 'admin';
  el.innerHTML = topbar('Entrada de produtos', 'Cadastre produtos novos ou reponha o estoque dos que já existem.') + `
  <div class="grid g-form">
    <div class="card">
      <div class="seg" id="mode" style="margin-bottom:18px">
        <button class="on" data-mode="new">${ICON.plus} Produto novo</button>
        <button data-mode="restock" ${products.length ? '' : 'disabled'}>${ICON.restock} Repor estoque</button>
      </div>
      <form id="entryForm" autocomplete="off">
        <div id="entryErr"></div>
        <label class="f" data-only="new"><span>Nome do produto</span><input class="input" name="name" placeholder="Ex.: Refrigerante lata 350ml" maxlength="120"></label>
        <div class="f hidden" data-only="restock"><span>Produto</span><input type="hidden" name="product_id"><div class="picker" id="restockPicker"></div></div>
        <label class="f"><span>Quantidade</span><div class="stepper"><button type="button" data-step="-1">−</button>
          <input class="input" name="qty" type="number" inputmode="numeric" min="0" step="1" value="1"><button type="button" data-step="1">+</button></div></label>
        <div class="row2">
          <label class="f"><span>Valor pago (unid.)</span><div class="input-money"><input class="input" name="cost" inputmode="decimal" placeholder="0,00"></div></label>
          <label class="f"><span>Valor de venda (unid.)</span><div class="input-money"><input class="input" name="price" inputmode="decimal" placeholder="0,00"></div></label>
        </div>
        <div class="info-box" id="entryPreview">
          <div><small>Lucro por unidade</small><b id="pvProfit">R$ 0,00</b></div>
          <div><small>Margem</small><b id="pvMargin">0%</b></div>
          <div><small>Total investido</small><b id="pvInvest">R$ 0,00</b></div>
          <div><small>Total se vender tudo</small><b id="pvSale">R$ 0,00</b></div>
        </div>
        <button class="btn btn-primary btn-block" type="submit">${ICON.check} <span id="entryBtn">Cadastrar produto</span></button>
      </form>
    </div>
    <div class="card">
      <div class="card-head"><div><h3>Produtos em estoque</h3><p class="card-sub">${products.length} produto(s) · ${num(products.reduce((a, p) => a + p.qty, 0))} unidade(s)</p></div>
        <div class="search"><span>${ICON.search}</span><input class="input" id="prodSearch" placeholder="Buscar produto"></div></div>
      <div class="table-wrap"><table class="t"><thead><tr><th>Produto</th><th class="num">Qtd.</th><th class="num">Pago</th><th class="num">Venda</th><th class="num hide-m">Margem</th><th class="actions"></th></tr></thead>
        <tbody id="prodRows"></tbody></table></div>
    </div>
  </div>
  <div class="card" style="margin-top:18px"><h3>Entradas dos últimos 30 dias</h3><p class="card-sub">Histórico de cadastros e reposições</p>
    <div class="table-wrap"><table class="t"><thead><tr><th>Data</th><th>Produto</th><th class="num">Qtd.</th><th class="num">Pago (un.)</th><th class="num">Total pago</th><th class="hide-m">Por</th></tr></thead>
    <tbody>${entries.slice(0, 50).map((e) => `<tr><td class="muted">${fmtDateTime(e.created_at)}</td><td class="prod-name">${esc(e.product_name)}</td><td class="num">${num(e.qty)}</td>
      <td class="num">${money(e.cost_cents)}</td><td class="num"><b>${money(e.cost_cents * e.qty)}</b></td><td class="hide-m muted">${esc(e.user_name || '—')}</td></tr>`).join('') || `<tr><td colspan="6">${emptyState('Nenhuma entrada nos últimos 30 dias')}</td></tr>`}</tbody></table></div>
  </div>`;

  const form = $('#entryForm', el);
  productPicker($('#restockPicker', el), form.product_id, products, { placeholder: 'Digite o nome do produto…' });
  let mode = 'new';
  const setMode = (m) => {
    mode = m;
    $$('#mode button', el).forEach((b) => b.classList.toggle('on', b.dataset.mode === m));
    $$('[data-only]', form).forEach((x) => x.classList.toggle('hidden', x.dataset.only !== m));
    $('#entryBtn', el).textContent = m === 'new' ? 'Cadastrar produto' : 'Adicionar ao estoque';
    form.qty.min = m === 'new' ? 0 : 1;
    if (m === 'new') { form.cost.value = ''; form.price.value = ''; }
    else form.product_id.dispatchEvent(new Event('change'));
    $('#entryErr', el).innerHTML = '';
    preview();
  };
  $$('#mode button', el).forEach((b) => b.addEventListener('click', () => setMode(b.dataset.mode)));
  form.product_id.addEventListener('change', () => {
    const p = products.find((x) => x.id === Number(form.product_id.value));
    if (p) { form.cost.value = centsToInput(p.cost_cents); form.price.value = centsToInput(p.price_cents); }
    preview();
  });
  $$('[data-step]', form).forEach((b) => b.addEventListener('click', () => {
    form.qty.value = Math.max(Number(form.qty.min), (parseInt(form.qty.value, 10) || 0) + Number(b.dataset.step)); preview();
  }));
  function preview() {
    const c = parseMoney(form.cost.value) || 0, p = parseMoney(form.price.value) || 0, q = parseInt(form.qty.value, 10) || 0;
    $('#pvProfit', el).textContent = money(p - c);
    $('#pvProfit', el).className = p - c < 0 ? 'down' : '';
    $('#pvMargin', el).textContent = p ? pct(((p - c) / p) * 100) : '0%';
    $('#pvInvest', el).textContent = money(c * q);
    $('#pvSale', el).textContent = money(p * q);
  }
  form.addEventListener('input', preview);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = $('button[type=submit]', form), err = $('#entryErr', el);
    err.innerHTML = '';
    const qty = parseInt(form.qty.value, 10), cost = parseMoney(form.cost.value), price = parseMoney(form.price.value);
    const fail = (m) => { err.innerHTML = `<div class="error-msg">${esc(m)}</div>`; };
    if (mode === 'new' && !form.name.value.trim()) return fail('Digite o nome do produto');
    if (mode === 'restock' && !form.product_id.value) return fail('Selecione o produto');
    if (!Number.isInteger(qty) || qty < (mode === 'new' ? 0 : 1)) return fail('Quantidade inválida');
    if (isNaN(cost) || cost < 0) return fail('Digite o valor pago');
    if (isNaN(price) || price < 0) return fail('Digite o valor de venda');
    busy(btn, true);
    try {
      if (mode === 'new') {
        const name = form.name.value.trim();
        if (products.some((p) => p.name.toLowerCase() === name.toLowerCase()) &&
          !(await confirmBox('Produto já existe', `Já existe um produto chamado "${name}". Quer cadastrar outro com o mesmo nome? (Para aumentar o estoque, use "Repor estoque".)`, 'Cadastrar mesmo assim', false))) { busy(btn, false); return; }
        await api('POST', '/api/products', { name, qty, cost_cents: cost, price_cents: price });
        toast('Produto cadastrado!');
      } else {
        await api('POST', `/api/products/${form.product_id.value}/stock`, { qty, cost_cents: cost, price_cents: price });
        toast('Estoque atualizado!');
      }
      await viewEntrada(el);
    } catch (ex) { fail(ex.message); busy(btn, false); }
  });

  const rows = $('#prodRows', el);
  const draw = (q = '') => {
    const list = products.filter((p) => p.name.toLowerCase().includes(q.toLowerCase()));
    rows.innerHTML = list.map((p) => {
      const m = p.price_cents ? ((p.price_cents - p.cost_cents) / p.price_cents) * 100 : 0;
      return `<tr><td class="prod-name">${esc(p.name)}</td>
        <td class="num"><span class="badge ${p.qty === 0 ? 'b-red' : p.qty <= 3 ? 'b-yellow' : 'b-gray'}">${num(p.qty)}</span></td>
        <td class="num">${money(p.cost_cents)}</td><td class="num"><b>${money(p.price_cents)}</b></td>
        <td class="num hide-m ${m < 0 ? 'down' : 'up'}">${pct(m)}</td>
        <td class="actions"><button class="icon-btn" title="Editar" data-edit="${p.id}" style="color:var(--ink-2)">${ICON.edit}</button>
        ${isAdmin ? `<button class="icon-btn" title="Excluir" data-del="${p.id}" style="color:var(--red)">${ICON.trash}</button>` : ''}</td></tr>`;
    }).join('') || `<tr><td colspan="6">${emptyState(products.length ? 'Nenhum produto encontrado' : 'Nenhum produto cadastrado ainda')}</td></tr>`;
    $$('[data-edit]', rows).forEach((b) => b.addEventListener('click', () => editProduct(products.find((p) => p.id === Number(b.dataset.edit)), () => viewEntrada(el))));
    $$('[data-del]', rows).forEach((b) => b.addEventListener('click', async () => {
      const p = products.find((x) => x.id === Number(b.dataset.del));
      if (!(await confirmBox('Excluir produto?', `"${p.name}" vai sair da lista de produtos. As vendas antigas continuam nos relatórios.`, 'Excluir'))) return;
      try { await api('DELETE', `/api/products/${p.id}`); toast('Produto excluído'); viewEntrada(el); } catch (ex) { toast(ex.message, 'err'); }
    }));
  };
  $('#prodSearch', el).addEventListener('input', (e) => draw(e.target.value));
  draw();
  preview();
}

function editProduct(p, after) {
  const ov = openModal(`<h3>Editar produto</h3><p class="card-sub">Mudar os valores aqui não altera vendas já feitas.</p>
    <form id="editForm"><div id="editErr"></div>
      <label class="f"><span>Nome do produto</span><input class="input" name="name" value="${esc(p.name)}" maxlength="120" required></label>
      <label class="f"><span>Quantidade em estoque</span><input class="input" name="qty" type="number" min="0" step="1" value="${p.qty}" required></label>
      <div class="row2">
        <label class="f"><span>Valor pago (unid.)</span><div class="input-money"><input class="input" name="cost" inputmode="decimal" value="${centsToInput(p.cost_cents)}"></div></label>
        <label class="f"><span>Valor de venda (unid.)</span><div class="input-money"><input class="input" name="price" inputmode="decimal" value="${centsToInput(p.price_cents)}"></div></label>
      </div>
      <div class="modal-actions"><button type="button" class="btn btn-ghost" data-close>Cancelar</button><button class="btn btn-primary" type="submit">Salvar</button></div>
    </form>`);
  $('#editForm', ov).addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target;
    const body = { name: f.name.value, qty: parseInt(f.qty.value, 10), cost_cents: parseMoney(f.cost.value), price_cents: parseMoney(f.price.value) };
    if (isNaN(body.cost_cents) || isNaN(body.price_cents)) { $('#editErr').innerHTML = '<div class="error-msg">Confira os valores</div>'; return; }
    try { await api('PUT', `/api/products/${p.id}`, body); closeModal(); toast('Produto atualizado!'); after(); }
    catch (ex) { $('#editErr').innerHTML = `<div class="error-msg">${esc(ex.message)}</div>`; }
  });
}

// ================= Saída =================
async function viewSaida(el) {
  const today = startOfDay(new Date());
  const [products, todaySales] = await Promise.all([loadProducts(), api('GET', `/api/sales?${rangeQuery([today, addDays(today, 1)])}`)]);
  const avail = products.filter((p) => p.qty > 0);
  const sumToday = summarize(todaySales);
  el.innerHTML = topbar('Saída / Venda', 'Selecione o produto, a quantidade e a forma de pagamento.') + `
  <div class="grid g-form">
    <div class="card">
      <form id="saleForm" autocomplete="off">
        <div id="saleErr"></div>
        <div class="f"><span>Produto</span><input type="hidden" name="product_id"><div class="picker" id="salePicker"></div></div>
        <div class="info-box hidden" id="prodInfo">
          <div><small>Em estoque</small><b id="piStock">0</b></div>
          <div><small>Valor de venda cadastrado</small><b id="piPrice">R$ 0,00</b></div>
        </div>
        <label class="f"><span>Quantidade</span><div class="stepper"><button type="button" data-step="-1">−</button>
          <input class="input" name="qty" type="number" inputmode="numeric" min="1" step="1" value="1"><button type="button" data-step="1">+</button></div></label>
        <label class="f"><span>Valor vendido (unid.)</span><div class="input-money"><input class="input" name="price" inputmode="decimal" placeholder="0,00"></div>
          <div class="hint" id="priceHint">Já vem com o valor cadastrado. Se vendeu mais caro ou mais barato, mude aqui — vale só para esta venda.</div></label>
        <label class="f"><span>Forma de pagamento</span>
          <div class="pay-grid" id="payGrid">
            <button type="button" class="pay" data-pay="dinheiro">${ICON.money}Dinheiro</button>
            <button type="button" class="pay" data-pay="pix">${ICON.pix}Pix</button>
            <button type="button" class="pay" data-pay="cartao">${ICON.card}Cartão</button>
          </div></label>
        <div id="cardBox" class="hidden">
          <label class="f"><span>Tipo do cartão</span><div class="seg" id="cardType">
            <button type="button" data-card="debito">Débito</button><button type="button" data-card="credito">Crédito</button></div></label>
          <label class="f hidden" id="instBox"><span>Parcelas</span><select class="input" name="installments"></select></label>
        </div>
        <label class="f hidden" id="cashBox"><span>Valor recebido (opcional, para calcular o troco)</span>
          <div class="input-money"><input class="input" name="received" inputmode="decimal" placeholder="0,00"></div><div class="hint" id="changeHint"></div></label>
        <div class="total-box"><div><small>Total da venda</small><b id="saleTotal">R$ 0,00</b></div><div style="text-align:right"><small id="saleProfitLbl">Lucro</small><b id="saleProfit" style="font-size:17px">R$ 0,00</b></div></div>
        <button class="btn btn-primary btn-block" type="submit">${ICON.check} Registrar venda</button>
      </form>
    </div>
    <div class="grid" style="gap:18px">
      <div class="grid g-kpi" style="grid-template-columns:repeat(auto-fit,minmax(150px,1fr))">
        ${kpi('Vendido hoje', money(sumToday.revenue), `${sumToday.count} venda(s)`, 'red', 'money', true)}
        ${kpi('Lucro hoje', money(sumToday.profit), `${num(sumToday.items)} item(ns)`, 'green', 'trend')}
      </div>
      <div class="card"><h3>Vendas de hoje</h3><p class="card-sub">${fmtDate(Date.now())}</p>
        <div class="list">${todaySales.map(saleLi).join('') || emptyState('Nenhuma venda hoje ainda')}</div></div>
    </div>
  </div>`;

  const form = $('#saleForm', el);
  productPicker($('#salePicker', el), form.product_id, avail, {
    placeholder: avail.length ? 'Digite o nome do produto…' : 'Nenhum produto com estoque', autofocus: true });
  let pay = '', card = '', prod = null;
  const instSel = form.installments;
  const fillInst = () => {
    const total = (parseMoney(form.price.value) || 0) * (parseInt(form.qty.value, 10) || 0);
    const cur = instSel.value || '1';
    instSel.innerHTML = Array.from({ length: 12 }, (_, i) => i + 1).map((n) =>
      `<option value="${n}">${n}x de ${money(Math.round(total / n))}${n === 1 ? ' (à vista)' : ''}</option>`).join('');
    instSel.value = cur;
  };
  const update = () => {
    const q = parseInt(form.qty.value, 10) || 0, price = parseMoney(form.price.value) || 0;
    $('#saleTotal', el).textContent = money(price * q);
    const profit = prod ? (price - prod.cost_cents) * q : 0;
    $('#saleProfit', el).textContent = money(profit);
    $('#saleProfit', el).style.color = profit < 0 ? '#FF8A80' : '#7EE2A8';
    const hint = $('#priceHint', el);
    if (prod && price && price !== prod.price_cents) {
      const d = price - prod.price_cents;
      hint.innerHTML = `<span class="${d > 0 ? 'up' : 'down'}"><b>${d > 0 ? '▲ Vendendo mais caro' : '▼ Vendendo mais barato'}</b> (${money(Math.abs(d))} por unidade)</span> — o valor cadastrado continua ${money(prod.price_cents)}. <a href="#" id="resetPrice">Voltar ao valor cadastrado</a>`;
      $('#resetPrice', el).onclick = (e) => { e.preventDefault(); form.price.value = centsToInput(prod.price_cents); update(); };
    } else hint.textContent = 'Já vem com o valor cadastrado. Se vendeu mais caro ou mais barato, mude aqui — vale só para esta venda.';
    const rec = parseMoney(form.received.value);
    $('#changeHint', el).innerHTML = !isNaN(rec) && rec > 0 ? (rec >= price * q ? `Troco: <b>${money(rec - price * q)}</b>` : `<span class="down">Faltam ${money(price * q - rec)}</span>`) : '';
    if (card === 'credito') fillInst();
  };
  form.product_id.addEventListener('change', () => {
    prod = avail.find((p) => p.id === Number(form.product_id.value)) || null;
    $('#prodInfo', el).classList.toggle('hidden', !prod);
    if (prod) {
      $('#piStock', el).textContent = `${prod.qty} un.`;
      $('#piPrice', el).textContent = money(prod.price_cents);
      form.price.value = centsToInput(prod.price_cents);
      form.qty.max = prod.qty;
      if (parseInt(form.qty.value, 10) > prod.qty) form.qty.value = prod.qty;
    } else form.price.value = '';
    update();
  });
  $$('[data-step]', form).forEach((b) => b.addEventListener('click', () => {
    let v = (parseInt(form.qty.value, 10) || 0) + Number(b.dataset.step);
    v = Math.max(1, prod ? Math.min(prod.qty, v) : v);
    form.qty.value = v; update();
  }));
  $$('[data-pay]', form).forEach((b) => b.addEventListener('click', () => {
    pay = b.dataset.pay;
    $$('[data-pay]', form).forEach((x) => x.classList.toggle('on', x === b));
    $('#cardBox', el).classList.toggle('hidden', pay !== 'cartao');
    $('#cashBox', el).classList.toggle('hidden', pay !== 'dinheiro');
  }));
  $$('[data-card]', form).forEach((b) => b.addEventListener('click', () => {
    card = b.dataset.card;
    $$('[data-card]', form).forEach((x) => x.classList.toggle('on', x === b));
    $('#instBox', el).classList.toggle('hidden', card !== 'credito');
    if (card === 'credito') fillInst();
  }));
  form.addEventListener('input', update);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const err = $('#saleErr', el), btn = $('button[type=submit]', form);
    const fail = (m) => { err.innerHTML = `<div class="error-msg">${esc(m)}</div>`; err.scrollIntoView({ behavior: 'smooth', block: 'center' }); };
    err.innerHTML = '';
    const qty = parseInt(form.qty.value, 10), price = parseMoney(form.price.value);
    if (!prod) return fail('Selecione o produto');
    if (!Number.isInteger(qty) || qty < 1) return fail('Quantidade inválida');
    if (qty > prod.qty) return fail(`Só tem ${prod.qty} unidade(s) em estoque`);
    if (isNaN(price) || price < 0) return fail('Digite o valor vendido');
    if (!pay) return fail('Escolha a forma de pagamento');
    if (pay === 'cartao' && !card) return fail('Escolha se o cartão é débito ou crédito');
    busy(btn, true);
    try {
      await api('POST', '/api/sales', { product_id: prod.id, qty, unit_price_cents: price, payment: pay, card_type: pay === 'cartao' ? card : null,
        installments: card === 'credito' && pay === 'cartao' ? Number(instSel.value || 1) : 1 });
      toast(`Venda registrada: ${money(price * qty)}`);
      await viewSaida(el);
    } catch (ex) { fail(ex.message); busy(btn, false); }
  });
  update();
}

// ================= Relatórios =================
const reportState = { period: '30', month: '', from: '', to: '', tab: 'vendas' };

async function viewRelatorios(el) {
  const rs = reportState;
  const [from, to] = periodRange(rs.period, rs);
  const [sales, entries] = await Promise.all([api('GET', `/api/sales?${rangeQuery([from, to])}`), api('GET', `/api/entries?${rangeQuery([from, to])}`)]);
  const s = summarize(sales, entries);
  const days = dailySeries(sales, from, to);
  const isAdmin = state.user.role === 'admin';
  const lastDay = addDays(to, -1);
  const periodText = dayKey(from) === dayKey(lastDay) ? fmtDate(from) : `${fmtDate(from)} até ${fmtDate(lastDay)}`;
  const nowMonth = dayKey(new Date()).slice(0, 7);

  el.innerHTML = topbar('Relatórios', `Período: <b>${periodText}</b>`,
    `<div class="no-print" style="display:flex;gap:8px"><button class="btn btn-ghost" id="csvBtn">${ICON.download} Exportar planilha</button>
     <button class="btn btn-ghost" onclick="window.print()">${ICON.print} Imprimir</button></div>`) + `
  <div class="card no-print" style="margin-bottom:18px">
    <div class="filters">
      <div class="chips">${PERIODS.map((p) => `<button class="chip ${rs.period === p.id ? 'on' : ''}" data-period="${p.id}">${p.label}</button>`).join('')}</div>
      ${rs.period === 'pickmonth' ? `<div class="custom"><input class="input" type="month" id="pMonth" value="${rs.month || nowMonth}" max="${nowMonth}"></div>` : ''}
      ${rs.period === 'custom' ? `<div class="custom"><input class="input" type="date" id="pFrom" value="${rs.from || dayKey(from)}"> até
        <input class="input" type="date" id="pTo" value="${rs.to || dayKey(lastDay)}"> <button class="btn btn-dark btn-sm" id="pApply">Aplicar</button></div>` : ''}
    </div>
  </div>
  <div class="grid g-kpi">
    ${kpi('Faturamento', money(s.revenue), `${num(s.count)} venda(s) · ${num(s.items)} item(ns)`, 'red', 'money', true)}
    ${kpi('Lucro', money(s.profit), `Margem de ${pct(s.margin)}`, 'green', 'trend')}
    ${kpi('Custo do que foi vendido', money(s.cost), 'Quanto você pagou nesses itens', 'blue', 'box')}
    ${kpi('Ticket médio', money(s.ticket), 'Valor médio por venda', 'yellow', 'ticket')}
    ${kpi('Investido em estoque', money(s.invest), `${num(s.entryItems)} unidade(s) que entraram`, 'blue', 'in')}
    ${kpi('Saídas (itens vendidos)', `${num(s.items)} un.`, `${Object.keys(s.byProduct).length} produto(s) diferente(s)`, 'red', 'out')}
  </div>
  <div class="grid g-2" style="margin-top:18px">
    <div class="card"><div class="card-head"><div><h3>Faturamento × Lucro</h3><p class="card-sub">Por dia no período</p></div>
      <div class="legend"><span><i style="background:#D62828"></i>Faturamento</span><span><i style="background:#12A150"></i>Lucro</span></div></div>
      ${days.length <= 92 ? barChart(days) : '<p class="muted">Escolha um período de até 3 meses para ver o gráfico.</p>'}</div>
    <div class="card"><h3>Formas de pagamento</h3><p class="card-sub">Quanto entrou por cada forma</p>${donut(s.byPay)}
      ${s.byPay.credito ? `<p class="hint" style="margin-top:12px">Crédito parcelado: ${money(sales.filter((v) => v.payment === 'cartao' && v.card_type === 'credito' && v.installments > 1).reduce((a, v) => a + v.total_cents, 0))}</p>` : ''}</div>
  </div>
  <div class="grid g-2e" style="margin-top:18px">
    <div class="card"><h3>Produtos mais vendidos</h3><p class="card-sub">Por faturamento</p>${topProducts(s.byProduct)}</div>
    <div class="card"><h3>Lucro por produto</h3><p class="card-sub">Quem mais deu lucro</p>
      ${(() => { const l = Object.values(s.byProduct).sort((a, b) => b.profit - a.profit).slice(0, 6);
    return l.length ? `<div class="list">${l.map((p) => `<div class="li"><div class="li-ico">${ICON.trend}</div><div class="li-main"><b>${esc(p.name)}</b><small>${num(p.qty)} un. · fat. ${money(p.total)}</small></div>
      <div class="li-end ${p.profit < 0 ? 'down' : 'up'}">${money(p.profit)}<small>${p.total ? pct((p.profit / p.total) * 100) : '0%'}</small></div></div>`).join('')}</div>` : emptyState('Nenhuma venda no período'); })()}</div>
  </div>
  <div class="card" style="margin-top:18px">
    <div class="card-head"><div class="seg no-print" id="repTab" style="min-width:280px">
      <button data-tab="vendas" class="${rs.tab === 'vendas' ? 'on' : ''}">${ICON.out} Saídas (${sales.length})</button>
      <button data-tab="entradas" class="${rs.tab === 'entradas' ? 'on' : ''}">${ICON.in} Entradas (${entries.length})</button></div></div>
    <div class="table-wrap" id="repTable"></div>
  </div>`;

  $$('[data-period]', el).forEach((b) => b.addEventListener('click', () => { rs.period = b.dataset.period; viewRelatorios(el); }));
  $('#pMonth', el)?.addEventListener('change', (e) => { rs.month = e.target.value; viewRelatorios(el); });
  $('#pApply', el)?.addEventListener('click', () => { rs.from = $('#pFrom', el).value; rs.to = $('#pTo', el).value; viewRelatorios(el); });
  $$('[data-tab]', el).forEach((b) => b.addEventListener('click', () => {
    rs.tab = b.dataset.tab; $$('[data-tab]', el).forEach((x) => x.classList.toggle('on', x === b)); drawTable();
  }));
  $('#csvBtn', el).addEventListener('click', () => exportCsv(sales, entries, periodText));

  function drawTable() {
    const box = $('#repTable', el);
    if (rs.tab === 'vendas') {
      box.innerHTML = `<table class="t"><thead><tr><th>Data</th><th>Produto</th><th class="num">Qtd.</th><th class="num">Valor un.</th><th class="num">Total</th><th class="num hide-m">Lucro</th><th>Pagamento</th><th class="hide-m">Vendedor</th>${isAdmin ? '<th class="actions no-print"></th>' : ''}</tr></thead><tbody>
        ${sales.map((v) => {
          const d = v.unit_price_cents - v.list_price_cents;
          const profit = v.total_cents - v.unit_cost_cents * v.qty;
          return `<tr><td class="muted">${fmtDateTime(v.created_at)}</td><td class="prod-name">${esc(v.product_name)}</td><td class="num">${num(v.qty)}</td>
          <td class="num">${money(v.unit_price_cents)}${d ? `<div class="small ${d > 0 ? 'up' : 'down'}" title="Valor cadastrado: ${money(v.list_price_cents)}">${d > 0 ? '▲' : '▼'} ${money(Math.abs(d))}</div>` : ''}</td>
          <td class="num"><b>${money(v.total_cents)}</b></td><td class="num hide-m ${profit < 0 ? 'down' : 'up'}">${money(profit)}</td>
          <td><span class="badge ${PAY_META[PAY_KEY(v)].badge}">${esc(PAY_LABEL(v))}</span></td><td class="hide-m muted">${esc(v.user_name || '—')}</td>
          ${isAdmin ? `<td class="actions no-print"><button class="icon-btn" title="Cancelar venda" data-cancel="${v.id}" style="color:var(--red)">${ICON.trash}</button></td>` : ''}</tr>`;
        }).join('') || `<tr><td colspan="9">${emptyState('Nenhuma venda no período')}</td></tr>`}</tbody></table>`;
      $$('[data-cancel]', box).forEach((b) => b.addEventListener('click', async () => {
        const v = sales.find((x) => x.id === Number(b.dataset.cancel));
        if (!(await confirmBox('Cancelar venda?', `A venda de ${v.qty}× ${v.product_name} (${money(v.total_cents)}) será apagada e as unidades voltam para o estoque.`, 'Cancelar venda'))) return;
        try { await api('DELETE', `/api/sales/${v.id}`); toast('Venda cancelada'); viewRelatorios(el); } catch (ex) { toast(ex.message, 'err'); }
      }));
    } else {
      box.innerHTML = `<table class="t"><thead><tr><th>Data</th><th>Produto</th><th class="num">Qtd.</th><th class="num">Pago (un.)</th><th class="num">Venda (un.)</th><th class="num">Total pago</th><th class="hide-m">Por</th></tr></thead><tbody>
        ${entries.map((e) => `<tr><td class="muted">${fmtDateTime(e.created_at)}</td><td class="prod-name">${esc(e.product_name)}</td><td class="num">${num(e.qty)}</td>
          <td class="num">${money(e.cost_cents)}</td><td class="num">${money(e.price_cents)}</td><td class="num"><b>${money(e.cost_cents * e.qty)}</b></td><td class="hide-m muted">${esc(e.user_name || '—')}</td></tr>`).join('')
        || `<tr><td colspan="7">${emptyState('Nenhuma entrada no período')}</td></tr>`}</tbody></table>`;
    }
  }
  drawTable();
}

function exportCsv(sales, entries, periodText) {
  const n = (c) => ((c || 0) / 100).toFixed(2).replace('.', ',');
  const q = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = [[`Relatório Parada Obrigatória - ${periodText}`], [], ['SAÍDAS / VENDAS'],
    ['Data', 'Produto', 'Quantidade', 'Valor unitário', 'Valor cadastrado', 'Total', 'Custo unitário', 'Lucro', 'Pagamento', 'Vendedor']];
  for (const v of sales) lines.push([fmtDateTime(v.created_at), v.product_name, v.qty, n(v.unit_price_cents), n(v.list_price_cents), n(v.total_cents), n(v.unit_cost_cents), n(v.total_cents - v.unit_cost_cents * v.qty), PAY_LABEL(v), v.user_name || '']);
  lines.push([], ['ENTRADAS'], ['Data', 'Produto', 'Quantidade', 'Valor pago unitário', 'Valor de venda', 'Total pago', 'Cadastrado por']);
  for (const e of entries) lines.push([fmtDateTime(e.created_at), e.product_name, e.qty, n(e.cost_cents), n(e.price_cents), n(e.cost_cents * e.qty), e.user_name || '']);
  const csv = '\uFEFF' + lines.map((l) => l.map(q).join(';')).join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  a.download = `relatorio-parada-obrigatoria-${dayKey(new Date())}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

// ================= Usuários =================
async function viewUsuarios(el) {
  const users = await api('GET', '/api/users');
  el.innerHTML = topbar('Usuários', 'Quem pode entrar no sistema. Só o administrador vê esta tela.',
    `<button class="btn btn-primary" id="newUser">${ICON.plus} Novo usuário</button>`) + `
  <div class="card"><div class="table-wrap"><table class="t"><thead><tr><th>Nome</th><th>Usuário</th><th>Tipo</th><th class="hide-m">Criado em</th><th class="actions"></th></tr></thead><tbody>
    ${users.map((u) => `<tr><td><div style="display:flex;align-items:center;gap:10px"><div class="avatar" style="width:32px;height:32px;font-size:13px;${u.role === 'admin' ? '' : 'background:#2F6FEB'}">${esc(initials(u.name))}</div>
      <b>${esc(u.name)}</b>${u.id === state.user.id ? ' <span class="badge b-gray">você</span>' : ''}</div></td>
      <td class="muted">${esc(u.username)}</td><td><span class="badge ${u.role === 'admin' ? 'b-red' : 'b-blue'}">${u.role === 'admin' ? 'Administrador' : 'Vendedor(a)'}</span>${u.must_change ? ' <span class="badge b-yellow">senha provisória</span>' : ''}</td>
      <td class="hide-m muted">${fmtDate(u.created_at)}</td>
      <td class="actions"><button class="icon-btn" title="Editar" data-edit="${u.id}" style="color:var(--ink-2)">${ICON.edit}</button>
      ${u.id !== state.user.id ? `<button class="icon-btn" title="Excluir" data-del="${u.id}" style="color:var(--red)">${ICON.trash}</button>` : ''}</td></tr>`).join('')}
  </tbody></table></div></div>
  <p class="hint" style="margin-top:14px">Dica: o <b>Administrador</b> vê tudo, cadastra usuários, exclui produtos e cancela vendas. O <b>Vendedor(a)</b> registra entradas e vendas e vê os relatórios.</p>`;
  $('#newUser', el).addEventListener('click', () => userModal(null, () => viewUsuarios(el)));
  $$('[data-edit]', el).forEach((b) => b.addEventListener('click', () => userModal(users.find((u) => u.id === Number(b.dataset.edit)), () => viewUsuarios(el))));
  $$('[data-del]', el).forEach((b) => b.addEventListener('click', async () => {
    const u = users.find((x) => x.id === Number(b.dataset.del));
    if (!(await confirmBox('Excluir usuário?', `${u.name} (${u.username}) não vai mais conseguir entrar. As vendas que essa pessoa fez continuam nos relatórios.`, 'Excluir'))) return;
    try { await api('DELETE', `/api/users/${u.id}`); toast('Usuário excluído'); viewUsuarios(el); } catch (ex) { toast(ex.message, 'err'); }
  }));
}

function userModal(u, after) {
  const isNew = !u;
  const ov = openModal(`<h3>${isNew ? 'Novo usuário' : 'Editar usuário'}</h3>
    <p class="card-sub">${isNew ? 'Crie o acesso e passe o usuário e a senha para a pessoa.' : 'Deixe a senha em branco para não mudar.'}</p>
    <form id="userForm" autocomplete="off"><div id="userErr"></div>
      <label class="f"><span>Nome</span><input class="input" name="name" value="${esc(u?.name || '')}" maxlength="80" required></label>
      <label class="f"><span>Usuário (para entrar)</span><input class="input" name="username" value="${esc(u?.username || '')}" autocapitalize="none" maxlength="40" placeholder="ex.: maria" required></label>
      <label class="f"><span>${isNew ? 'Senha' : 'Nova senha (opcional)'}</span><input class="input" name="password" type="text" minlength="6" autocomplete="new-password" ${isNew ? 'required' : ''} placeholder="mínimo 6 caracteres"></label>
      <label class="f"><span>Tipo de acesso</span><select class="input" name="role">
        <option value="user" ${u?.role === 'admin' ? '' : 'selected'}>Vendedor(a)</option><option value="admin" ${u?.role === 'admin' ? 'selected' : ''}>Administrador</option></select></label>
      <label style="display:flex;gap:10px;align-items:center;font-size:14px;margin-bottom:6px"><input type="checkbox" name="must_change" ${isNew ? 'checked' : ''}> Pedir para a pessoa trocar a senha no primeiro acesso</label>
      <div class="modal-actions"><button type="button" class="btn btn-ghost" data-close>Cancelar</button><button class="btn btn-primary" type="submit">${isNew ? 'Criar usuário' : 'Salvar'}</button></div>
    </form>`);
  $('#userForm', ov).addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target;
    const body = { name: f.name.value, username: f.username.value, role: f.role.value, must_change: f.must_change.checked };
    if (f.password.value) body.password = f.password.value;
    try {
      await api(isNew ? 'POST' : 'PUT', isNew ? '/api/users' : `/api/users/${u.id}`, body);
      closeModal(); toast(isNew ? 'Usuário criado!' : 'Usuário atualizado!');
      if (u && u.id === state.user.id) { const me = await api('GET', '/api/me'); state.user = me.user; await startApp(); return; }
      after();
    } catch (ex) { $('#userErr').innerHTML = `<div class="error-msg">${esc(ex.message)}</div>`; }
  });
}

const VIEWS = { dashboard: viewDashboard, entrada: viewEntrada, saida: viewSaida, relatorios: viewRelatorios, usuarios: viewUsuarios };

// ================= Início =================
(async function boot() {
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
  try {
    const { user } = await api('GET', '/api/me');
    state.user = user;
    await startApp();
  } catch { renderLogin(); }
})();
