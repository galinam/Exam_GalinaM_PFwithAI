const I18N = {
  en: {
    language: 'Language', currency: 'Currency', start: 'Campaign Start', end: 'Campaign End',
    revenue: 'Total Revenue', aov: 'Avg. Order Value', prospects: 'Prospects', leads: 'Leads',
    customers: 'Customers', leadRate: 'Lead Response Rate', prospectRate: 'Prospect Response Rate',
    months: 'Months', people: 'people', month: 'Month', follow: 'Follow us',
    locale: 'en-GB'
  },
  bg: {
    language: 'Език', currency: 'Валута', start: 'Начало на кампанията', end: 'Край на кампанията',
    revenue: 'Общ оборот', aov: 'Средна стойност на поръчка', prospects: 'Контакти', leads: 'Потенциални клиенти',
    customers: 'Клиенти', leadRate: 'Процент на отговорите от потенциални клиенти',
    prospectRate: 'Процент на отговорите от контакти',
    months: 'Месеци', people: 'души', month: 'Месец', follow: 'Последвайте ни',
    locale: 'bg-BG'
  },
  es: {
    language: 'Idioma', currency: 'Moneda', start: 'Inicio de la campaña', end: 'Fin de la campaña',
    revenue: 'Ingresos totales', aov: 'Valor medio del pedido', prospects: 'Contactos', leads: 'Clientes potenciales',
    customers: 'Clientes', leadRate: 'Tasa de respuesta de clientes potenciales',
    prospectRate: 'Tasa de respuesta de contactos',
    months: 'Meses', people: 'personas', month: 'Mes', follow: 'Síguenos',
    locale: 'es-ES'
  }
};

const SYMBOLS = { USD: '$', EUR: '€', BGN: 'лв', GBP: '£' };
const EN_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const BG_MONTHS = ['яну', 'фев', 'мар', 'апр', 'май', 'юни', 'юли', 'авг', 'сеп', 'окт', 'ное', 'дек'];
const ES_MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const MONTH_NAMES = { en: EN_MONTHS, bg: BG_MONTHS, es: ES_MONTHS };

const $ = id => document.getElementById(id);
const NS = 'http://www.w3.org/2000/svg';

function formatDate(value, lang) {
  if (!value) return '';
  const [y, m, d] = value.split('-').map(Number);
  const names = MONTH_NAMES[lang];
  return `${String(d).padStart(2, '0')}-${names[m - 1]}-${y}`;
}

function el(name, attrs = {}, text) {
  const node = document.createElementNS(NS, name);
  for (const k in attrs) node.setAttribute(k, attrs[k]);
  if (text !== undefined) node.textContent = text;
  return node;
}

function monthsBetween(start, end) {
  const s = new Date(start), e = new Date(end);
  if (isNaN(s) || isNaN(e) || e <= s) return 1;
  const days = (e - s) / 86400000;
  return Math.min(60, Math.max(1, Math.round(days / 30.44)));
}

function calculate() {
  const revenue = parseFloat($('revenue').value) || 0;
  const aov = parseFloat($('aov').value) || 0;
  const leadRate = parseFloat($('leadRate').value) || 0;
  const prospectRate = parseFloat($('prospectRate').value) || 0;

  // Formula 01: customers = revenue / average order value
  const customers = aov > 0 ? revenue / aov : 0;
  // Formula 02: leads = customers * 100 / lead response rate
  const leads = leadRate > 0 ? customers * 100 / leadRate : 0;
  // Formula 03: prospects = leads * 100 / prospect response rate
  const prospects = prospectRate > 0 ? leads * 100 / prospectRate : 0;
  return { customers, leads, prospects };
}

// Picks 1/2/5 × 10^k so the axis has about `target` ticks
function niceStep(max, target) {
  const pow = Math.pow(10, Math.floor(Math.log10(max / target)));
  let best = pow, bestDiff = Infinity;
  [1, 2, 5, 10].forEach(m => {
    const diff = Math.abs(max / (m * pow) - target);
    if (diff < bestDiff) { bestDiff = diff; best = m * pow; }
  });
  return best;
}

function setTooltip(html, evt) {
  const tip = $('tooltip');
  const host = tip.parentElement.getBoundingClientRect();
  tip.innerHTML = html;
  tip.hidden = false;
  let x = evt.clientX - host.left - tip.offsetWidth - 8;
  if (x < 0) x = evt.clientX - host.left + 12;
  const y = evt.clientY - host.top - tip.offsetHeight / 2;
  tip.style.left = `${x}px`;
  tip.style.top = `${y}px`;
}

function drawChart(data, t) {
  const svg = $('chart');
  const W = svg.clientWidth || 500;
  const H = svg.clientHeight || 408;
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.innerHTML = '';

  const compact = H < 380;
  const x0 = compact ? 34 : 45;
  const top = compact ? 12 : 43;
  const reserve = compact ? 34 : 61;
  const plotW = W - x0 - (compact ? 14 : 28);
  const n = monthsBetween($('start').value, $('end').value);
  const stepY = (H - top - reserve) / (n - 0.1);
  const band = stepY * 0.9;
  const bottom = top + (n - 1) * stepY + band;
  const axisY = bottom + 6;

  const max = Math.max(data.prospects, 1);
  const scale = plotW / max;
  const step = niceStep(max, Math.max(2, Math.round(plotW / 72)));

  for (let v = 0; v <= max + 1e-9; v += step) {
    const x = x0 + v * scale;
    svg.appendChild(el('line', { class: 'grid', x1: x, x2: x, y1: top - 6, y2: axisY }));
    svg.appendChild(el('text', { class: 'tick-x', x, y: axisY + 14 }, `${Math.round(v)}${compact ? '' : ' ' + t.people}`));
  }
  svg.appendChild(el('line', { class: 'axis', x1: x0, x2: x0, y1: top - 6, y2: axisY }));

  svg.appendChild(el('text', {
    class: 'axis-title', x: 0, y: 0,
    transform: `translate(${x0 - 18} ${(top + bottom) / 2}) rotate(-90)`
  }, t.months));

  const labelEvery = Math.max(1, Math.ceil(14 / stepY));
  for (let i = 1; i <= n; i++) {
    const y = top + (i - 1) * stepY;
    const share = i / n;
    const p = data.prospects * share, l = data.leads * share, c = data.customers * share;

    if ((i - 1) % labelEvery === 0) {
      svg.appendChild(el('line', { class: 'axis', x1: x0 - 4, x2: x0, y1: y + band / 2, y2: y + band / 2 }));
      svg.appendChild(el('text', { class: 'tick-y', x: x0 - 7, y: y + band / 2 + 3 }, i));
    }

    const g = el('g', { class: 'row' });
    g.appendChild(el('rect', { class: 'b-prospects', x: x0, y, width: p * scale, height: band }));
    g.appendChild(el('rect', { class: 'b-leads', x: x0, y, width: l * scale, height: band }));
    g.appendChild(el('rect', { class: 'b-customers', x: x0, y, width: c * scale, height: band }));
    // Transparent full-width hit area so thin or short bars are easy to tap
    g.appendChild(el('rect', { x: x0, y, width: plotW, height: stepY, fill: 'transparent' }));
    const show = evt => setTooltip(
      `${t.month} #${i}<br>${t.prospects}: ${Math.round(p)}<br>${t.leads}: ${Math.round(l)}<br>${t.customers}: ${Math.round(c)}`, evt);
    g.addEventListener('mouseenter', show);
    g.addEventListener('mousemove', show);
    g.addEventListener('click', show);
    g.addEventListener('mouseleave', () => { $('tooltip').hidden = true; });
    svg.appendChild(g);
  }
}

function render() {
  const lang = $('language').value;
  const t = I18N[lang];
  const data = calculate();

  document.documentElement.lang = lang;
  $('langWrap').dataset.flag = lang;
  document.querySelectorAll('[data-i18n]').forEach(n => { n.textContent = t[n.dataset.i18n]; });
  document.querySelectorAll('.card-title').forEach(n => n.classList.toggle('long', n.textContent.length > 12));
  document.querySelectorAll('.cur-sym').forEach(n => { n.textContent = SYMBOLS[$('currency').value]; });
  $('startText').textContent = formatDate($('start').value, lang);
  $('endText').textContent = formatDate($('end').value, lang);

  const fmt = v => Math.round(v).toLocaleString(t.locale === 'en-GB' ? 'en-US' : t.locale);
  const pct = v => (data.prospects > 0 ? Math.round(v / data.prospects * 100) : 0);
  const rows = [
    ['Prospects', data.prospects], ['Leads', data.leads], ['Customers', data.customers]
  ];
  rows.forEach(([name, v]) => {
    const p = pct(v);
    $('val' + name).textContent = fmt(v);
    $('pct' + name).textContent = `${p}%`;
    $('bar' + name).style.width = `${p}%`;
  });

  [['leadRate', 'leadRateVal'], ['prospectRate', 'prospectRateVal']].forEach(([id, out]) => {
    const input = $(id);
    $(out).textContent = `${parseFloat(input.value).toFixed(2)}%`;
    input.parentElement.style.setProperty('--pct', `${(input.value - input.min) / (input.max - input.min) * 100}%`);
  });

  drawChart(data, t);
}

document.querySelectorAll('input, select').forEach(n => n.addEventListener('input', render));
document.querySelectorAll('.date-wrap input').forEach(n => {
  n.addEventListener('click', () => { if (n.showPicker) { try { n.showPicker(); } catch (e) { /* ignore */ } } });
});
render();
window.addEventListener('resize', render);
document.addEventListener('click', e => { if (!e.target.closest('.row')) $('tooltip').hidden = true; });
