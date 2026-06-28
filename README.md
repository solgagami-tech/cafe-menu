# 🍽️ Digital Menu + Admin Panel

A complete digital menu with a password-protected admin panel, powered by **Supabase**.
Customers browse `index.html`. Admins log in at `admin.html` to manage categories and menu items.

```
menu-app/
├── index.html              ← customer-facing menu
├── admin.html              ← login + dashboard
├── css/style.css           ← shared styles
├── js/
│   ├── config.js           ← 🔧 PUT YOUR SUPABASE KEYS HERE
│   ├── menu.js             ← customer-side logic
│   └── admin.js            ← admin login + CRUD
├── js/
│   ├── config.js           ← 🔧 PUT YOUR SUPABASE KEYS HERE
│   ├── settings.js         ← loads site settings (name, theme, background)
│   ├── menu.js             ← customer-side logic
│   └── admin.js            ← admin login + CRUD + settings editor
├── supabase/
│   ├── schema.sql          ← full schema (run once)
│   └── migration_settings.sql ← just the settings table (idempotent)
└── README.md
```

---

## 🚀 Setup (5 minutes)

### 1. Create a Supabase project
Go to [supabase.com](https://supabase.com) → **New project** → wait ~1 min for it to spin up.

### 2. Run the schema
Open **Supabase Dashboard → SQL Editor → New query**, paste the contents of
`supabase/schema.sql`, and hit **Run**.

This creates:
- `categories` table
- `menu_items` table
- Row-Level Security policies (public read, admin write)
- A `menu-images` storage bucket (public)
- Optional sample data (4 categories, 9 items)

### 3. Create your admin account
**Authentication → Users → Add user → Create new user**
- Email: anything you want (e.g. `admin@bistro.com`)
- Password: your secret password (min 6 chars)
- ✅ Auto Confirm User

That's the password you'll use to log in to `admin.html`.

### 4. Add your credentials to the app
Open `js/config.js` and replace:

```js
window.SUPABASE_CONFIG = {
  url:     'https://xxxxxxxxxxxx.supabase.co',
  anonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6...'
};
```

Get both values from **Project Settings → API** in the Supabase dashboard.

### 5. Run it
The app is fully static — open `index.html` in a browser, or serve it:

```bash
# any of these works
npx serve .
python3 -m http.server 8000
php -S localhost:8000
```

Then visit:
- **Menu:**  http://localhost:8000
- **Admin:** http://localhost:8000/admin.html

---

## 🔐 How the password protection works

- Visitors can ONLY read the menu (RLS policy).
- Editing requires authentication via Supabase Auth.
- The "password" you set during user creation is the admin password.
- Passwords are stored hashed (bcrypt) by Supabase — never in plain text.
- Add multiple admins by creating more users.

---

## ✨ Features

**Customer side**
- Beautiful responsive layout (mobile + desktop)
- Category tabs with smooth filtering
- "Featured" badges and "Sold out" overlays
- Image gallery with gradient fallback for items without photos

**Admin side**
- Email + password login
- Add / edit / delete menu items
- Add / edit / delete categories
- **Settings tab — edit restaurant name, dashboard name, tagline, hero text,
  pick theme (dark/light), pick background template (7 options including
  custom image upload), and tune the accent color. Changes apply live
  on the customer menu.**
- Image upload via Supabase Storage
- Toggle "Available" (sold out) and "Featured"
- Display order control
- Toast notifications
- Confirmation dialog for destructive actions

**Theme & backgrounds**
- Customer page has a 🌙/☀️ toggle in the top-right for instant dark/light.
- 7 background templates: gold gradient, ocean gradient, sunset gradient,
  solid dark, solid light, dotted pattern, custom image.
- Accent color is editable and applied site-wide via CSS variables.

---

## 🌐 Deploy (optional)

Drop the folder on any static host:

| Host | How |
|------|-----|
| **Netlify** | Drag & drop the `menu-app` folder at [app.netlify.com/drop](https://app.netlify.com/drop) |
| **Vercel** | `npx vercel` inside the folder |
| **GitHub Pages** | Push to a repo, enable Pages on `main` branch |
| **Cloudflare Pages** | Connect repo, build command empty, output dir `./` |

> No build step needed — pure HTML/CSS/JS with Supabase JS loaded from CDN.

---

## 🛠️ Troubleshooting

**"Supabase isn't configured yet"**
→ Open `js/config.js` and fill in your URL + anon key.

**Login fails with "Invalid login credentials"**
→ Check the user exists in Supabase Dashboard → Authentication → Users.

**Login works but I can't add items (RLS error)**
→ The schema sets RLS so only `authenticated` users can write. Make sure
   you created the user with **Auto Confirm User** enabled.

**Images won't upload**
→ The `menu-images` bucket must exist (schema creates it automatically).
   Confirm it in **Storage** with **Public** toggled on.

**CORS error in browser**
→ Supabase allows all origins by default for anon keys. If you self-host
   on a custom domain, add it to **API → Allowed CORS origins**.

---

## 📦 File-by-file overview

| File | Purpose |
|------|---------|
| `index.html` | Customer menu — categories tabs + item cards |
| `admin.html` | Login form + dashboard with item/category CRUD modals |
| `css/style.css` | Dark theme, mobile-first, ~370 lines |
| `js/config.js` | Supabase URL + anon key + client init |
| `js/menu.js` | Loads categories/items, renders filtered menu |
| `js/admin.js` | Auth, CRUD, image upload, toasts, confirm dialogs |
| `supabase/schema.sql` | Tables, RLS, storage bucket, sample data |

---

Made with ❤️ and Supabase.