// ============================================================
//  CUSTOMER MENU — load settings, then render from Supabase
// ============================================================

document.getElementById('year').textContent = new Date().getFullYear();

const tabsEl    = document.getElementById('tabs');
const contentEl = document.getElementById('content');

let categories = [];
let items      = [];
let activeCat  = null;

/* ---------- helpers ---------- */
function money(n) { return '$' + Number(n).toFixed(2); }

function placeholderImg(name) {
  const colors = ['#e8b86d', '#c8924c', '#6dcf8b', '#e25c5c', '#8aa1ff', '#b96de0'];
  const c1 = colors[(name.charCodeAt(0) || 0) % colors.length];
  const c2 = '#221e1b';
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 300'>
    <defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'>
      <stop offset='0%' stop-color='${c2}'/><stop offset='100%' stop-color='${c1}'/>
    </linearGradient></defs>
    <rect width='400' height='300' fill='url(%23g)'/>
    <text x='50%' y='50%' font-family='Playfair Display, serif' font-size='80' fill='%23ffffff' opacity='.85' text-anchor='middle' dominant-baseline='middle'>${name.charAt(0).toUpperCase()}</text>
  </svg>`;
  return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
}
function escapeHtml(s) {
  return (s ?? '').toString()
    .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
    .replace(/"/g,'&quot;').replace(/'/g,'&#039;');
}

/* ---------- theme toggle (instant override, doesn't persist to DB) ---------- */
const themeToggle = document.getElementById('themeToggle');
const themeIcon   = document.getElementById('themeIcon');
function paintToggleIcon() {
  const t = document.documentElement.getAttribute('data-theme');
  themeIcon.textContent = t === 'light' ? '☀️' : '🌙';
}
themeToggle.addEventListener('click', () => {
  const cur = document.documentElement.getAttribute('data-theme') || 'dark';
  const next = cur === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  paintToggleIcon();
});

/* ---------- tabs ---------- */
function renderTabs() {
  const all = '<button class="tab" data-id="">All</button>';
  const list = categories.map(c =>
    `<button class="tab" data-id="${c.id}">${escapeHtml(c.name)}</button>`
  ).join('');
  tabsEl.innerHTML = all + list;
  tabsEl.querySelectorAll('.tab').forEach(b => {
    b.addEventListener('click', () => {
      activeCat = b.dataset.id || null;
      tabsEl.querySelectorAll('.tab').forEach(x => x.classList.remove('active'));
      b.classList.add('active');
      renderItems();
    });
  });
  tabsEl.querySelector('.tab').classList.add('active');
}

/* ---------- items ---------- */
function renderItems() {
  const filtered = activeCat
    ? items.filter(i => i.category_id === activeCat)
    : items;

  if (!filtered.length) {
    contentEl.innerHTML = `
      <div class="empty">
        <div class="icon">🍽️</div>
        <p>No items in this category yet.</p>
      </div>`;
    return;
  }

  const byCategory = {};
  for (const it of filtered) (byCategory[it.category_id] ||= []).push(it);

  const sections = Object.entries(byCategory).map(([catId, list]) => {
    const cat = categories.find(c => c.id === catId);
    const catName = cat ? cat.name : 'Other';
    const cards = list.map(it => `
      <article class="card">
        <div class="card-img" style="background-image:url('${escapeHtml(it.image_url || placeholderImg(it.name))}')">
          ${it.is_featured ? '<span class="badge">★ Featured</span>' : ''}
          ${!it.is_available ? '<div class="unavail">Sold out</div>' : ''}
        </div>
        <div class="card-body">
          <h3>${escapeHtml(it.name)}</h3>
          <p>${escapeHtml(it.description || '')}</p>
          <div class="card-foot">
            <span class="price">${money(it.price)}</span>
          </div>
        </div>
      </article>
    `).join('');
    return `
      <section class="category-block">
        <h2 class="section-title">${escapeHtml(catName)}</h2>
        <div class="grid">${cards}</div>
      </section>`;
  }).join('');

  contentEl.innerHTML = sections;
}

/* ---------- data load ---------- */
async function load() {
  if (!window.sb) {
    contentEl.innerHTML = `
      <div class="empty">
        <div class="icon">⚠️</div>
        <p>Supabase isn't configured yet. Open <code>js/config.js</code> and add your project URL + anon key.</p>
      </div>`;
    return;
  }
  try {
    // settings first so the page paints with the right theme/bg/name
    await window.AppSettings.load();
    paintToggleIcon();

    const [{ data: cats, error: e1 }, { data: its, error: e2 }] = await Promise.all([
      window.sb.from('categories').select('*').order('display_order', { ascending: true }),
      window.sb.from('menu_items').select('*').order('display_order', { ascending: true })
    ]);
    if (e1) throw e1;
    if (e2) throw e2;
    categories = cats || [];
    items      = its  || [];
    renderTabs();
    renderItems();
  } catch (err) {
    console.error(err);
    contentEl.innerHTML = `
      <div class="empty">
        <div class="icon">⚠️</div>
        <p>Couldn't load the menu. Check your Supabase credentials and RLS policies.</p>
        <p class="muted" style="font-size:12px; margin-top:8px;">${escapeHtml(err.message)}</p>
      </div>`;
  }
}

load();