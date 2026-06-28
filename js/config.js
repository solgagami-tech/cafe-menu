// ============================================================
//  SUPABASE CONFIG — fill these in with YOUR project values
// ============================================================
//  Get them from: Supabase Dashboard → Project Settings → API
// ============================================================

window.SUPABASE_CONFIG = {
  url:     'https://tcydfbuotbztktxbaknx.supabase.co',
  anonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRjeWRmYnVvdGJ6dGt0eGJha254Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODIxMTU1NjMsImV4cCI6MjA5NzY5MTU2M30.4rGGQa1BGqs1Qi6LwW1obd6sy-NXRLZjT9kdRuHEgc0'
};

// Initialize the Supabase client as soon as the SDK is ready.
// The CDN script tag (in each HTML file) must come BEFORE config.js.
(function () {
  if (!window.supabase) {
    console.error('Supabase SDK failed to load.');
    return;
  }
  const { url, anonKey } = window.SUPABASE_CONFIG;
  if (url.includes('YOUR-PROJECT-ID') || anonKey.includes('YOUR-ANON')) {
    console.warn('⚠️  Supabase credentials not set — open js/config.js');
  }
  window.sb = window.supabase.createClient(url, anonKey);
})();