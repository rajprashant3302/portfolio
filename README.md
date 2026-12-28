# Portfolio

Next.js site with a MongoDB-backed admin at `/admin`.

## Set up

1. Put your connection string in `.env.local` as `MONGODB_URI`. `SESSION_SECRET` is already filled in.
2. `npm run admin` creates your login. Run it again to reset a forgotten password.
3. `npm run seed` loads placeholder content (optional, only fills empty sections).
4. `npm run dev`, then open http://localhost:3000 and http://localhost:3000/admin.

Until `MONGODB_URI` is set, the site shows placeholder content and the admin is closed.

## Where things are

- `lib/collections.ts`: every editable field, including all site wording. Add one here and it appears in the admin; then show it on the site.
- `app/(site)`: public pages and `site.css` (theme colours are at the top; block colours are set in the admin).
- `components/site/scene.ts`: the 3D blocks (three.js). `stage.tsx` ties them to scroll with GSAP; `motion.tsx` animates the page.
- `app/admin`: dashboard and its server actions.

Images and the resume are stored in MongoDB (GridFS), up to 4 MB each. `/resume` always opens the latest one.

## Good to know

- The browser tab icon is made from the profile photo (`app/site-icon`), or from "Browser tab icon" in Profile & resume if set.
- The schedule, hackathons and applications in the admin are private: they live in their own collections (`plan_*`, see `lib/planner.ts`) and no public page reads them. Days and times follow the clock of the device you use.
- Visitors: daily totals only, no cookies. Days follow `SITE_TZ` (default `Asia/Kolkata`).
- Backup: Admin, Password & backup. `npm run restore -- backup.zip` fills an empty database from it and never overwrites. The zip holds messages and private resumes.
- Google: set `SITE_URL`, then add the site in Search Console, paste its tag in Profile & resume, and submit `/sitemap.xml`.
- Unsaved admin edits are kept in the browser (`components/admin-draft.tsx`) until they are saved.
- Blog posts: `/admin/posts`. Posts are written in Markdown and live at `/blog`. Drafts stay off the site.
- Hide or reorder home page sections: `/admin/sections`.
- Skill and social logos are matched by name from `public/logos`. After updating the `devicon` or `simple-icons` packages, run `npm run logos`. A logo uploaded on a skill replaces the matched one.

## Deploy to Vercel

1. In Vercel: Add New, Project, import this repository. Keep every build setting as it is.
2. Add two environment variables before the first deploy:
   - `MONGODB_URI`: the same Atlas string as in `.env.local`.
   - `SESSION_SECRET`: a new one from `openssl rand -hex 32`.
3. In Atlas, Network Access: allow `0.0.0.0/0`. Vercel's addresses change, so the database password is what protects it. Use a long one.
4. Deploy. Every push to `main` deploys again.

`vercel.json` runs the site in Mumbai (`bom1`), next to the database.

Own domain: Vercel, Settings, Domains. Links, previews and the sitemap switch to it on the next deploy.

If you host it yourself, put it behind HTTPS: login cookies are only sent over secure connections in production.
The proxy should set `X-Forwarded-For`, which the login limit uses.
