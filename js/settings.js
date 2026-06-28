// ============================================================
//  SETTINGS — load from Supabase, apply theme + background,
//  expose helpers used by menu.js and admin.js
// ============================================================

const DEFAULT_SETTINGS = {
  restaurant_name:  'Bistro',
  tagline:          'digital menu',
  hero_title:       'Our menu',
  hero_subtitle:    'Fresh ingredients, time-honoured recipes. Browse our selection by category.',
  theme:            'dark',
  background:       'gradient-gold',
  background_image: null,
  accent_color:     '#e8b86d',
  admin_title:      'Bistro Admin'
};

const BG_KEYS = new Set([
  'gradient-gold', 'gradient-ocean', 'gradient-sunset',
  'solid-dark', 'solid-light', 'pattern-dots', 'custom-image'
]);

let settings = { ...DEFAULT_SETTINGS };

/* ---------- fetch ---------- */
async function loadSettings() {
  if (!window.sb) return settings;
  try {
    const { data, error } = await window.sb
      .from('settings').select('*').eq('id', 1).maybeSingle();
    if (error) throw error;
    if (data) settings = { ...DEFAULT_SETTINGS, ...data };
  } catch (e) {
    console.warn('Settings load failed, using defaults:', e.message);
  }
  applySettings();
  return settings;
}

/* ---------- apply to DOM ---------- */
function applySettings() {
  // theme on <html>
  document.documentElement.setAttribute('data-theme', settings.theme || 'dark');

  // background on <body>
  document.body.setAttribute('data-bg', settings.background || 'gradient-gold');
  if (settings.background === 'custom-image' && settings.background_image) {
    document.body.style.backgroundImage = `url('${settings.background_image}')`;
  } else {
    document.body.style.backgroundImage = '';
  }

  // dynamic accent color via CSS custom property
  if (settings.accent_color) {
    document.documentElement.style.setProperty('--accent-color', settings.accent_color);
    // derive accent-2 by darkening 15%
    document.documentElement.style.setProperty('--accent-color-2', darken(settings.accent_color, 0.15));
  }

  // any element with data-bind="<key>" gets updated
  document.querySelectorAll('[data-bind]').forEach(el => {
    const key = el.dataset.bind;
    if (settings[key] == null) return;
    if (key === 'hero_title') {
      // special: highlight the last word in italic accent
      const words = String(settings[key]).trim().split(/\s+/);
      const last  = words.pop();
      const first = words.join(' ');
      el.innerHTML = `${first ? escapeHtml(first) + ' ' : ''}<span class="accent">${escapeHtml(last)}</span>`;
    } else {
      el.textContent = settings[key];
    }
  });
}

function escapeHtml(s) {
  return (s ?? '').toString()
    .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
    .replace(/"/g,'&quot;').replace(/'/g,'&#039;');
}

/* ---------- utility: darken a hex color ---------- */
function darken(hex, amt) {
  const m = hex.replace('#','').match(/.{2}/g);
  if (!m) return hex;
  const [r,g,b] = m.map(h => Math.max(0, Math.min(255,
    Math.round(parseInt(h, 16) * (1 - amt))
  )));
  return '#' + [r,g,b].map(h => h.toString(16).padStart(2,'0')).join('');
}

/* ---------- save (admin only) ---------- */
async function saveSettings(patch) {
  if (!window.sb) throw new Error('Supabase not configured');
  const payload = { ...settings, ...patch, id: 1 };
  const { error } = await window.sb
    .from('settings')
    .upsert(payload, { onConflict: 'id' });
  if (error) throw error;
  settings = payload;
  applySettings();
  return settings;
}

/* expose */
window.AppSettings = {
  DEFAULT_SETTINGS,
  BG_KEYS,
  get current() { return settings; },
  load: loadSettings,
  apply: applySettings,
  save: saveSettings,
};