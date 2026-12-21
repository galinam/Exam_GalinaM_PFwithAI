const I18N = {
  en: {
    language: 'Language', currency: 'Currency', start: 'Campaign Start', end: 'Campaign End',
    revenue: 'Total Revenue', aov: 'Avg. Order Value', prospects: 'Prospects', leads: 'Leads',
    customers: 'Customers', leadRate: 'Lead Response Rate', prospectRate: 'Prospect Response Rate',
    months: 'Months', people: 'people', month: 'Month',
    locale: 'en-GB'
  },
  bg: {
    language: 'Език', currency: 'Валута', start: 'Начало на кампанията', end: 'Край на кампанията',
    revenue: 'Общ оборот', aov: 'Средна стойност на поръчка', prospects: 'Контакти', leads: 'Потенциални клиенти',
    customers: 'Клиенти', leadRate: 'Процент на отговорите от потенциални клиенти',
    prospectRate: 'Процент на отговорите от контакти',
    months: 'Месеци', people: 'души', month: 'Месец',
    locale: 'bg-BG'
  }
};

const SYMBOLS = { USD: '$', EUR: '€', BGN: 'лв', GBP: '£' };
const EN_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const BG_MONTHS = ['яну', 'фев', 'мар', 'апр', 'май', 'юни', 'юли', 'авг', 'сеп', 'окт', 'ное', 'дек'];

const $ = id => document.getElementById(id);
const NS = 'http://www.w3.org/2000/svg';

// Plot geometry (SVG units)
const PLOT = { x0: 45, width: 436, top: 43, band: 46.5, step: 51.6 };

function formatDate(value, lang) {
  if (!value) return '';
  const [y, m, d] = value.split('-').map(Number);
  const names = lang === 'bg' ? BG_MONTHS : EN_MONTHS;
  return `${String(d).padStart(2, '0')}-${names[m - 1]}-${y}`;
}

function el(name, attrs = {}, text) {
  const node = document.createElementNS(NS, name);
  for (const k in attrs) node.setAttribute(k, attrs[k]);
  if (text !== undefined) node.textContent = text;
  return node;
}

function niceStep(max) {
  const raw = max / 6;
  const pow = Math.pow(10, Math.floor(Math.log10(raw)));
  const f = raw / pow;
  const nice = f >= 5 ? 5 : f >= 2 ? 2 : 1;
  return nice * pow;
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

function setTooltip(html, evt) {
  const tip = $('tooltip');
  const host = tip.parentElement.getBoundingClientRect();
  tip.innerHTML = html;
  tip.hidden = false;
  const x = evt.clientX - host.left - tip.offsetWidth - 8;
  const y = evt.clientY - host.top - tip.offsetHeight / 2;
  tip.style.left = `${Math.max(0, x)}px`;
  tip.style.top = `${y}px`;
}

function drawChart(data, t) {
  const svg = $('chart');
  svg.innerHTML = '';
  const n = monthsBetween($('start').value, $('end').value);
  const max = Math.max(data.prospects, 1);
  const scale = PLOT.width / max;
  const step = niceStep(max);
  const bottom = PLOT.top + (n - 1) * PLOT.step + PLOT.band;
  const axisY = Math.max(bottom + 6, 0);

  for (let v = 0; v <= max + 1e-9; v += step) {
    const x = PLOT.x0 + v * scale;
    svg.appendChild(el('line', { class: 'grid', x1: x, x2: x, y1: PLOT.top - 6, y2: axisY }));
    svg.appendChild(el('text', { class: 'tick-x', x, y: axisY + 14 }, `${Math.round(v)} ${t.people}`));
  }
  svg.appendChild(el('line', { class: 'axis', x1: PLOT.x0, x2: PLOT.x0, y1: PLOT.top - 6, y2: axisY }));

  svg.appendChild(el('text', {
    class: 'axis-title', x: 0, y: 0,
    transform: `translate(27 ${(PLOT.top + bottom) / 2}) rotate(-90)`
  }, t.months));

  for (let i = 1; i <= n; i++) {
    const y = PLOT.top + (i - 1) * PLOT.step;
    const share = i / n;
    const p = data.prospects * share, l = data.leads * share, c = data.customers * share;

    svg.appendChild(el('line', { class: 'axis', x1: PLOT.x0 - 4, x2: PLOT.x0, y1: y + PLOT.band / 2, y2: y + PLOT.band / 2 }));
    svg.appendChild(el('text', { class: 'tick-y', x: PLOT.x0 - 7, y: y + PLOT.band / 2 + 3 }, i));

    const g = el('g', { class: 'row' });
    g.appendChild(el('rect', { class: 'b-prospects', x: PLOT.x0, y, width: p * scale, height: PLOT.band }));
    g.appendChild(el('rect', { class: 'b-leads', x: PLOT.x0, y, width: l * scale, height: PLOT.band }));
    g.appendChild(el('rect', { class: 'b-customers', x: PLOT.x0, y, width: c * scale, height: PLOT.band }));
    const show = evt => setTooltip(
      `${t.month} #${i}<br>${t.prospects}: ${Math.round(p)}<br>${t.leads}: ${Math.round(l)}<br>${t.customers}: ${Math.round(c)}`, evt);
    g.addEventListener('mouseenter', show);
    g.addEventListener('mousemove', show);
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
  document.querySelectorAll('.cur-sym').forEach(n => { n.textContent = SYMBOLS[$('currency').value]; });
  $('startText').textContent = formatDate($('start').value, lang);
  $('endText').textContent = formatDate($('end').value, lang);

  const fmt = v => Math.round(v).toLocaleString(t.locale === 'bg-BG' ? 'bg-BG' : 'en-US');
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

