// ============================================================
//  ADMIN PANEL — login + categories/menu-items CRUD + settings
// ============================================================

const $ = (id) => document.getElementById(id);

/* ---------- state ---------- */
let session = null;
let categories = [];
let items = [];

/* ---------- helpers ---------- */
function money(n) { return '$' + Number(n).toFixed(2); }
function escapeHtml(s) {
  return (s ?? '').toString()
    .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
    .replace(/"/g,'&quot;').replace(/'/g,'&#039;');
}
function toast(msg, type = '') {
  const el = document.createElement('div');
  el.className = 'toast ' + type;
  el.textContent = msg;
  $('toasts').appendChild(el);
  setTimeout(() => { el.style.opacity = '0'; el.style.transform = 'translateX(100%)'; }, 2400);
  setTimeout(() => el.remove(), 2800);
}
function openModal(id)  { $(id).classList.remove('hidden'); }
function closeModal(id) { $(id).classList.add('hidden'); }
document.querySelectorAll('[data-close]').forEach(b =>
  b.addEventListener('click', e => e.target.closest('.modal-backdrop').classList.add('hidden'))
);

/* ---------- view switching ---------- */
function showLogin() {
  $('loginView').classList.remove('hidden');
  $('dashView').classList.add('hidden');
}
async function showDash(user) {
  $('loginView').classList.add('hidden');
  $('dashView').classList.remove('hidden');
  $('who').textContent = 'Signed in as ' + (user.email || '');
  await window.AppSettings.load();
  await loadAll();
  hydrateSettingsForm();
}

/* ============================================================
   AUTH
   ============================================================ */
$('loginForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const email = $('email').value.trim();
  const pw    = $('password').value;
  const btn   = $('loginBtn');
  if (!window.sb) {
    toast("Supabase isn't configured. Open js/config.js.", 'error');
    return;
  }
  btn.disabled = true; btn.textContent = 'Signing in…';
  const { data, error } = await window.sb.auth.signInWithPassword({ email, password: pw });
  btn.disabled = false; btn.textContent = 'Sign in';
  if (error) { toast(error.message, 'error'); return; }
  session = data.session;
  showDash(data.user);
});

$('logoutBtn').addEventListener('click', async () => {
  await window.sb.auth.signOut();
  session = null;
  showLogin();
});

(async function bootstrap() {
  if (!window.sb) {
    $('loginView').innerHTML = `
      <div class="auth-card">
        <h1>Setup required</h1>
        <p class="sub">Open <code>js/config.js</code> and paste your Supabase URL + anon key first.</p>
      </div>`;
    return;
  }
  const { data } = await window.sb.auth.getSession();
  if (data.session) {
    session = data.session;
    showDash(data.session.user);
  } else {
    // still load settings so login screen can use the right theme/brand
    window.AppSettings.load();
  }
})();

/* ============================================================
   TABS
   ============================================================ */
document.querySelectorAll('.tabs-bar button').forEach(b => {
  b.addEventListener('click', () => {
    document.querySelectorAll('.tabs-bar button').forEach(x => x.classList.remove('active'));
    b.classList.add('active');
    const which = b.dataset.tab;
    $('tab-items').classList.toggle('hidden', which !== 'items');
    $('tab-categories').classList.toggle('hidden', which !== 'categories');
    $('tab-settings').classList.toggle('hidden', which !== 'settings');
  });
});

/* ============================================================
   DATA LOAD
   ============================================================ */
async function loadAll() {
  await Promise.all([loadCategories(), loadItems()]);
  populateCategorySelect();
}

async function loadCategories() {
  const { data, error } = await window.sb
    .from('categories').select('*').order('display_order', { ascending: true });
  if (error) { toast(error.message, 'error'); return; }
  categories = data || [];
  renderCategories();
}
async function loadItems() {
  const { data, error } = await window.sb
    .from('menu_items').select('*').order('display_order', { ascending: true });
  if (error) { toast(error.message, 'error'); return; }
  items = data || [];
  renderItems();
}

function populateCategorySelect() {
  $('itemCategory').innerHTML = categories
    .map(c => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join('');
}

/* ============================================================
   RENDER
   ============================================================ */
function renderItems() {
  const grid = $('itemsGrid');
  if (!items.length) {
    grid.innerHTML = `<div class="empty" style="grid-column:1/-1;">
      <div class="icon">🍽️</div><p>No menu items yet. Click <b>+ Add menu item</b>.</p></div>`;
    return;
  }
  grid.innerHTML = items.map(it => {
    const cat = categories.find(c => c.id === it.category_id);
    return `
      <article class="admin-card">
        <div class="thumb" style="background-image:url('${escapeHtml(it.image_url || '')}')"></div>
        <h4>${escapeHtml(it.name)}</h4>
        <div class="meta">
          ${escapeHtml(cat ? cat.name : '—')} · ${money(it.price)}
          ${it.is_featured ? ' · ★ Featured' : ''}
          ${!it.is_available ? ' · <span style="color:var(--danger)">Sold out</span>' : ''}
        </div>
        <div class="actions">
          <button class="btn btn-ghost"  data-edit-item="${it.id}">Edit</button>
          <button class="btn btn-danger" data-del-item="${it.id}">Delete</button>
        </div>
      </article>`;
  }).join('');
}

function renderCategories() {
  const grid = $('catsGrid');
  if (!categories.length) {
    grid.innerHTML = `<div class="empty" style="grid-column:1/-1;">
      <div class="icon">📂</div><p>No categories yet. Click <b>+ Add category</b>.</p></div>`;
    return;
  }
  grid.innerHTML = categories.map(c => {
    const count = items.filter(i => i.category_id === c.id).length;
    return `
      <article class="admin-card">
        <h4>${escapeHtml(c.name)}</h4>
        <div class="meta">${escapeHtml(c.description || '—')} · ${count} item${count === 1 ? '' : 's'}</div>
        <div class="actions">
          <button class="btn btn-ghost"  data-edit-cat="${c.id}">Edit</button>
          <button class="btn btn-danger" data-del-cat="${c.id}">Delete</button>
        </div>
      </article>`;
  }).join('');
}

/* ============================================================
   EVENT DELEGATION
   ============================================================ */
document.body.addEventListener('click', async (e) => {
  const t = e.target.closest('[data-edit-item], [data-del-item], [data-edit-cat], [data-del-cat]');
  if (!t) return;
  const editItem = t.dataset.editItem;
  const delItem  = t.dataset.delItem;
  const editCat  = t.dataset.editCat;
  const delCat   = t.dataset.delCat;

  if (editItem) openItemModal(items.find(i => i.id === editItem));
  if (delItem)  confirmDelete('Delete menu item?', 'This removes the item permanently.', async () => {
    const it = items.find(i => i.id === delItem);
    const { error } = await window.sb.from('menu_items').delete().eq('id', delItem);
    if (error) { toast(error.message, 'error'); return; }
    if (it && it.image_url && it.image_url.includes('/storage/v1/object/public/menu-images/')) {
      const path = it.image_url.split('/menu-images/')[1];
      await window.sb.storage.from('menu-images').remove([path]).catch(() => {});
    }
    toast('Item deleted', 'success');
    loadItems();
  });

  if (editCat) openCatModal(categories.find(c => c.id === editCat));
  if (delCat)  confirmDelete('Delete category?', 'Items inside it will also be deleted.', async () => {
    const { error } = await window.sb.from('categories').delete().eq('id', delCat);
    if (error) { toast(error.message, 'error'); return; }
    toast('Category deleted', 'success');
    await loadCategories();
    await loadItems();
    populateCategorySelect();
  });
});

function confirmDelete(title, msg, onOk) {
  $('confirmTitle').textContent = title;
  $('confirmMsg').textContent   = msg;
  const ok = $('confirmOk');
  const clone = ok.cloneNode(true);
  ok.parentNode.replaceChild(clone, ok);
  clone.addEventListener('click', async () => {
    closeModal('confirmModal');
    await onOk();
  });
  openModal('confirmModal');
}

/* ============================================================
   ITEM MODAL
   ============================================================ */
$('addBtn').addEventListener('click', () => openItemModal(null));

function openItemModal(it) {
  $('itemForm').reset();
  $('imagePreview').classList.add('hidden');
  $('uploadPrompt').textContent = '📷 Click to upload an image';

  $('itemModalTitle').textContent = it ? 'Edit menu item' : 'New menu item';
  $('itemId').value           = it?.id || '';
  $('itemName').value         = it?.name || '';
  $('itemPrice').value        = it?.price ?? '';
  $('itemDesc').value         = it?.description || '';
  $('itemOrder').value        = it?.display_order ?? 0;
  $('itemAvail').checked      = it ? !!it.is_available  : true;
  $('itemFeatured').checked   = it ? !!it.is_featured   : false;
  $('itemImageUrl').value     = it?.image_url || '';

  if (it?.image_url) {
    $('imagePreview').src = it.image_url;
    $('imagePreview').classList.remove('hidden');
    $('uploadPrompt').textContent = '📷 Replace image';
  }
  if (it?.category_id) $('itemCategory').value = it.category_id;

  openModal('itemModal');
}

$('itemImage').addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;
  if (file.size > 5 * 1024 * 1024) { toast('Image must be under 5 MB', 'error'); return; }
  const reader = new FileReader();
  reader.onload = () => {
    $('imagePreview').src = reader.result;
    $('imagePreview').classList.remove('hidden');
    $('uploadPrompt').textContent = '📷 Replace image';
  };
  reader.readAsDataURL(file);
});

async function uploadImage(file, prefix = 'items/') {
  const ext = file.name.split('.').pop();
  const path = `${prefix}${Date.now()}-${Math.random().toString(36).slice(2,8)}.${ext}`;
  const { error } = await window.sb.storage.from('menu-images').upload(path, file, {
    cacheControl: '3600', upsert: false
  });
  if (error) throw error;
  const { data } = window.sb.storage.from('menu-images').getPublicUrl(path);
  return data.publicUrl;
}

$('saveItemBtn').addEventListener('click', async () => {
  const id = $('itemId').value;
  const name = $('itemName').value.trim();
  const price = parseFloat($('itemPrice').value);
  const category_id = $('itemCategory').value;
  if (!name || isNaN(price) || !category_id) {
    toast('Please fill name, price and category', 'error'); return;
  }
  const btn = $('saveItemBtn');
  btn.disabled = true; btn.textContent = 'Saving…';
  try {
    let image_url = $('itemImageUrl').value || null;
    const file = $('itemImage').files[0];
    if (file) image_url = await uploadImage(file, 'items/');

    const payload = {
      name, price, category_id,
      description:   $('itemDesc').value.trim() || null,
      image_url,
      display_order: parseInt($('itemOrder').value) || 0,
      is_available:  $('itemAvail').checked,
      is_featured:   $('itemFeatured').checked,
    };

    let error;
    if (id) ({ error } = await window.sb.from('menu_items').update(payload).eq('id', id));
    else    ({ error } = await window.sb.from('menu_items').insert(payload));
    if (error) throw error;

    toast(id ? 'Item updated' : 'Item added', 'success');
    closeModal('itemModal');
    loadItems();
  } catch (err) {
    toast(err.message, 'error');
  } finally {
    btn.disabled = false; btn.textContent = 'Save';
  }
});

/* ============================================================
   CATEGORY MODAL
   ============================================================ */
$('addCatBtn').addEventListener('click', () => openCatModal(null));

function openCatModal(c) {
  $('catForm').reset();
  $('catModalTitle').textContent = c ? 'Edit category' : 'New category';
  $('catId').value    = c?.id || '';
  $('catName').value  = c?.name || '';
  $('catDesc').value  = c?.description || '';
  $('catOrder').value = c?.display_order ?? 0;
  openModal('catModal');
}

$('saveCatBtn').addEventListener('click', async () => {
  const id   = $('catId').value;
  const name = $('catName').value.trim();
  if (!name) { toast('Name is required', 'error'); return; }
  const btn = $('saveCatBtn');
  btn.disabled = true; btn.textContent = 'Saving…';
  try {
    const payload = {
      name,
      description:   $('catDesc').value.trim() || null,
      display_order: parseInt($('catOrder').value) || 0,
    };
    let error;
    if (id) ({ error } = await window.sb.from('categories').update(payload).eq('id', id));
    else    ({ error } = await window.sb.from('categories').insert(payload));
    if (error) throw error;
    toast(id ? 'Category updated' : 'Category added', 'success');
    closeModal('catModal');
    await loadCategories();
    await loadItems();
    populateCategorySelect();
  } catch (err) {
    toast(err.message, 'error');
  } finally {
    btn.disabled = false; btn.textContent = 'Save';
  }
});

/* ============================================================
   SETTINGS TAB
   ============================================================ */
function hydrateSettingsForm() {
  const s = window.AppSettings.current;
  $('setRestaurantName').value = s.restaurant_name || '';
  $('setTagline').value        = s.tagline || '';
  $('setHeroTitle').value      = s.hero_title || '';
  $('setHeroSubtitle').value   = s.hero_subtitle || '';
  $('setAdminTitle').value     = s.admin_title || '';
  $('setAccentColor').value    = s.accent_color || '#e8b86d';
  $('setAccentText').value     = s.accent_color || '#e8b86d';

  // mark active theme opt
  document.querySelectorAll('#themePicker .theme-opt').forEach(el => {
    el.classList.toggle('active', el.dataset.theme === (s.theme || 'dark'));
  });
  // mark active bg opt
  document.querySelectorAll('#bgPicker .bg-opt').forEach(el => {
    el.classList.toggle('active', el.dataset.bg === (s.background || 'gradient-gold'));
  });
  // show custom-image uploader if relevant
  $('customImageField').style.display = (s.background === 'custom-image') ? '' : 'none';
  if (s.background_image) {
    $('bgPreview').src = s.background_image;
    $('bgPreview').classList.remove('hidden');
    $('bgUploadPrompt').textContent = '📷 Replace image';
  } else {
    $('bgPreview').classList.add('hidden');
    $('bgUploadPrompt').textContent = '📷 Click to upload an image';
  }
}

// theme picker click
document.querySelectorAll('#themePicker .theme-opt').forEach(opt => {
  opt.addEventListener('click', () => {
    document.querySelectorAll('#themePicker .theme-opt').forEach(x => x.classList.remove('active'));
    opt.classList.add('active');
  });
});

// bg picker click
document.querySelectorAll('#bgPicker .bg-opt').forEach(opt => {
  opt.addEventListener('click', () => {
    document.querySelectorAll('#bgPicker .bg-opt').forEach(x => x.classList.remove('active'));
    opt.classList.add('active');
    $('customImageField').style.display = opt.dataset.bg === 'custom-image' ? '' : 'none';
  });
});

// color input sync
$('setAccentColor').addEventListener('input', e => {
  $('setAccentText').value = e.target.value;
});
$('setAccentText').addEventListener('input', e => {
  const v = e.target.value.trim();
  if (/^#[0-9a-f]{6}$/i.test(v)) $('setAccentColor').value = v;
});

// background image upload preview
$('setBgImage').addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;
  if (file.size > 5 * 1024 * 1024) { toast('Image must be under 5 MB', 'error'); return; }
  const reader = new FileReader();
  reader.onload = () => {
    $('bgPreview').src = reader.result;
    $('bgPreview').classList.remove('hidden');
    $('bgUploadPrompt').textContent = '📷 Replace image';
  };
  reader.readAsDataURL(file);
});

$('resetSettingsBtn').addEventListener('click', () => {
  Object.assign(window.AppSettings.current, window.AppSettings.DEFAULT_SETTINGS);
  window.AppSettings.apply();
  hydrateSettingsForm();
  toast('Reset to defaults (not saved yet)', '');
});

$('settingsForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const theme = document.querySelector('#themePicker .theme-opt.active')?.dataset.theme || 'dark';
  const bg    = document.querySelector('#bgPicker .bg-opt.active')?.dataset.bg || 'gradient-gold';

  const btn = $('saveSettingsBtn');
  btn.disabled = true; btn.textContent = 'Saving…';
  try {
    let background_image = window.AppSettings.current.background_image || null;
    if (bg === 'custom-image') {
      const file = $('setBgImage').files[0];
      if (file) background_image = await uploadImage(file, 'bg/');
    }

    await window.AppSettings.save({
      restaurant_name: $('setRestaurantName').value.trim() || 'Bistro',
      tagline:         $('setTagline').value.trim() || 'digital menu',
      hero_title:      $('setHeroTitle').value.trim() || 'Our menu',
      hero_subtitle:   $('setHeroSubtitle').value.trim(),
      admin_title:     $('setAdminTitle').value.trim() || 'Bistro Admin',
      theme,
      background:      bg,
      background_image,
      accent_color:    $('setAccentText').value.trim() || '#e8b86d',
    });
    toast('Settings saved', 'success');
  } catch (err) {
    toast(err.message, 'error');
  } finally {
    btn.disabled = false; btn.textContent = 'Save settings';
  }
});