# A.H. Wheeler: website + master admin

A heritage website for A.H. Wheeler & Co. with an admin dashboard that controls every
page's text and images, news, milestones, the archive and visitor submissions.

```bash
npm install
cp .env.example .env   # then set ADMIN_EMAIL, ADMIN_PASSWORD, SESSION_SECRET
npm run dev            # site http://localhost:5173/AH-Wheeler/  ·  API http://localhost:5174
```

Admin: `http://localhost:5173/AH-Wheeler/admin.html`, signing in with the email and password from `.env`.

**Production (one server for site + API + uploads):**

```bash
npm run build && npm start   # http://localhost:5174/AH-Wheeler/
```

No URL is hard-coded: the built site calls `/api` and `/uploads` on its own domain, so it works
on any host. Set `PORT` (most hosts provide it), `NODE_ENV=production` and `TRUST_PROXY=1` behind a proxy.

**Site and API on different domains** (e.g. site on GitHub Pages, server on Render), HTTPS only:

```bash
# server environment
CORS_ORIGIN=https://<user>.github.io
# when building the site
VITE_API_URL=https://<your-api-host> npm run build
```

Stack: Vite · vanilla JS · GSAP (ScrollTrigger, SplitText) · Lenis · Node/Express · sharp.

## Pages (from the site map)
| Page | File | Content from admin |
|---|---|---|
| Home: stall hero, History & Legacy (3D cube), Milestones train, footer | `index.html` | Home sections, Milestones, Site-wide |
| About Us, with Issues & CSR detail views (`?view=issues`, `?view=csr`) | `about.html` | About Us |
| History & Legacy | `history.html` | History & Legacy page |
| Timeline & Milestones (expandable cards, era filter) | `timeline.html` | Milestones |
| Chronicles: photos, videos, testimonies, letters (`?kind=…`) | `chronicles.html` | Chronicles |
| News (searchable, filter by type) and single stories (`story.html?s=slug`) | `news.html`, `story.html` | News |
| Share Your Story form | `share.html` | Submissions |
| Master admin | `admin.html` | |

## How content works
- **`shared/schema.js`** is the content model: every page → section → fields + image slots,
  their default text, and per-section upload limits. The admin forms are generated from it,
  so adding a field there adds it to the dashboard.
- **Server** (`server/`): content lives in `server/storage/db.json`, and uploads in
  `server/storage/uploads/`. The first run seeds the database from the schema and imports the
  site's existing images into the media library.
- **Images** are converted to WebP, resized and compressed to each section's target size (KB).
  No single image may be over **10 MB**, a cap the server enforces whatever Settings says.
  Videos are stored as uploaded (limit `VIDEO_MAX_MB`, default 50); long films are better as
  YouTube links.
- **News and rich-text fields** accept headings, links, images, YouTube/Vimeo embeds and raw
  HTML. The server sanitises all HTML (scripts, styles and event handlers are removed).
- **Visitor submissions** stay private (`server/storage/private/`) until approved. Approving one
  creates a *draft* Chronicles entry.
- If the API can't be reached (e.g. the GitHub Pages build), the public pages fall back to the
  built-in default content. The admin and the Share Your Story form need the server.

## Security notes
- Master admin credentials come only from `.env` (which git ignores). Change the default
  password and set a long random `SESSION_SECRET` before deploying.
- Sessions use HttpOnly, SameSite=Strict signed cookies (8 hours). Admin writes require an
  `X-AHW` header (CSRF guard). Five failed logins lock an IP for 15 minutes.
- Behind a hosting proxy, set `TRUST_PROXY=1`. Serve over HTTPS in production.

## Before launch
1. Real contact details and social URLs: Admin › Site-wide.
2. Text the deck doesn't provide yet (About Us, Issues, CSR, seven milestone descriptions)
   shows "To be added" or is empty. It must come from the company, not be written up.
3. Check dates against company records (e.g. T.K. Banerjee: joined 1899, partner 1922).
4. Replace `hist-stall.jpg` (it carries a fotor watermark) and the low-resolution 1961 photo.
5. Back up `server/storage/` regularly; it is the whole site's content.
