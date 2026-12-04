# Creasman Excavation & Hydroseeding website

Plain HTML/CSS/JS site with one Vercel serverless function (`/api/quote`) that emails quote requests, with photos, to Thomas.

```
index.html  services.html  projects.html  about.html  contact.html  404.html
assets/      photos, hero video, logos, site.js
api/quote.js quote form -> email (Resend)
vercel.json  clean URLs (/services instead of /services.html), caching
robots.txt  sitemap.xml
```

There is no build step. Vercel serves the files as they are.

---

## 1. Put it on GitHub and import to Vercel

1. Create a new GitHub repository (private is fine) and upload everything in this folder to it, keeping the folder structure.
2. In Vercel: **Add New → Project → Import** that repository.
3. Framework preset: **Other**. Leave Build Command and Output Directory empty. Root Directory: the folder that contains `index.html`.
4. Deploy. You get a `*.vercel.app` address to check everything before the domain moves.

(Alternatively: install the Vercel CLI and run `vercel` inside this folder.)

## 2. Make the quote form send email (Resend)

The form posts to `/api/quote`, which sends through [Resend](https://resend.com) (free plan covers 3,000 emails a month and supports photo attachments).

1. Create a Resend account (use Thomas's or your agency account).
2. **Domains → Add domain** → `creasmanexcavation.net`. Resend shows a few DNS records (SPF/DKIM, usually on a `send.` subdomain).
3. Add those records in **Cloudflare → DNS** exactly as shown, with the proxy **off (grey cloud / DNS only)**. Wait for Resend to show the domain as verified.
4. **API Keys → Create API key** (sending access is enough).
5. In Vercel: **Project → Settings → Environment Variables**, add for Production (and Preview if you want to test there):

   | Name | Value |
   |---|---|
   | `RESEND_API_KEY` | the key from step 4 |
   | `QUOTE_TO_EMAIL` | `ThomasCreasman32101@icloud.com` (comma-separate to add more) |
   | `QUOTE_FROM_EMAIL` | `Creasman Website <quotes@creasmanexcavation.net>` |

6. **Redeploy** (environment variables only apply to new deployments).
7. Send a test request from the live Contact page. Thomas gets an email with all the fields and the photos attached. Hitting **Reply** answers the customer directly when they gave an email.

Notes:
- Photos are shrunk in the visitor's browser (max 1400 px) before upload, and the form sends at most 6, so requests stay under Vercel's 4.5 MB limit.
- A hidden "company" field catches basic spam bots. Bot submissions are dropped silently.
- If email isn't set up, the form shows an error asking the visitor to call (423) 618-3172, so leads are never lost silently. Errors show up in **Vercel → Project → Logs**.

## 3. Point the domain at Vercel (Cloudflare DNS)

1. In Vercel: **Project → Settings → Domains → Add** `creasmanexcavation.net` and `www.creasmanexcavation.net`. Pick one as primary. The other redirects.
2. Vercel shows the records to create. Usually:
   - `A` record, name `@`, value `76.76.21.21`
   - `CNAME` record, name `www`, value `cname.vercel-dns.com`

   Use whatever values Vercel shows for your project, since they can change.
3. Add them in **Cloudflare → DNS**. Simplest and recommended by Vercel: **DNS only (grey cloud)**. Vercel then handles HTTPS and its own CDN.
   - If you want Cloudflare's proxy (orange cloud) on, set **SSL/TLS → Overview → Full (strict)**, or you'll get redirect loops.
4. Remove any old records that point the domain at the previous host (the old site appears to be on Weebly / Square Online). Keep MX/email records you still use.
5. Wait for Vercel to show the domain as **Valid** and the certificate as issued.

If the primary domain ends up being `www.` rather than the bare domain, update the domain in `sitemap.xml`, `robots.txt` and the `canonical` / `og:url` tags at the top of each page.

## 4. After launch

- **Google Search Console**: add the domain (Cloudflare DNS verification is one click), submit `https://creasmanexcavation.net/sitemap.xml`.
- **Google Business Profile**: set the website link to the new site. Same for the Facebook page.

## Editing the site

- **Text**: open the page's `.html` file, find the words, change them, commit. Vercel redeploys automatically in under a minute.
- **Photos**: crop to 4:3 and about 1000 px wide (around 150–250 KB), put the file in `assets/`, and point the `src` of the `<img>` at it. Update the `alt` text to describe the photo.
- **New project on the Projects page**: copy one `<article>` block in `projects.html`, change the image, the category line, title and description. The category must match one of the filter buttons exactly (e.g. `Septic`), or add a new button with the same text.
- **Hero video**: replace `assets/hero.mp4` (H.264, ~1920 px wide, no audio, a few MB) and `assets/hero-poster.jpg` (its first frame).
- **Quote form job types**: the buttons are in `contact.html` under "What do you need done?". Copy a button and change its text.

Still to fill in before launch: customer reviews on the Projects page (bracketed placeholders).
