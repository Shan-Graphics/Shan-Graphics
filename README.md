# Shan Graphics website

Website and admin for **Shan Graphics**. React + Vite + Firebase (free plan), published free on **GitHub Pages**.

## Publish on GitHub in one go

1. Unzip the file. Open the unzipped folder `shan-graphics`.
2. Open your repository on github.com, click **Add file > Upload files**, press **Ctrl+A** inside the unzipped folder and drag **everything** into the page (this includes the hidden `.github` folder).
3. Scroll down and click **Commit changes** (replace the old files if asked).
4. Only the first time: **Settings > Pages > Source: GitHub Actions**.
5. Open the **Actions** tab and wait for the green tick (1 to 3 minutes). If it shows a red X, click it and choose **Re-run all jobs**.
6. Your site is live at `https://USERNAME.github.io/REPOSITORY/` (shown in **Settings > Pages**).

Nothing else needs to be set. The build finds the web address from the repository name by itself.

## Firebase checklist (project shan-graphix)

1. **Authentication > Sign-in method:** Google = Enabled.
2. **Authentication > Settings > Authorized domains:** add `USERNAME.github.io` (only the part before the repository name).
3. **Firestore Database:** created, then paste all of `firestore.rules` under **Rules** and click **Publish**.
4. Optional but recommended: in Google Cloud Console > Credentials, restrict the browser API key to `https://USERNAME.github.io/*` and `https://shan-graphix.firebaseapp.com/*`.
5. Turn on 2-step verification for the admin Google account.

## After it is live

- Admin: open the site address and add `/#/admin` at the end, or tap the logo 5 times on the About page.
- In **Admin > Settings**, check that the texts you saved earlier (about us, intro, label above the headline) use the name **Shan Graphics**. Fill in WhatsApp, phone, email, social links, and a price for every service.
- Google Search Console: add the site address as a **URL prefix** property and submit `sitemap.xml` from the same address.

## Changing the repository name

The name in the web address comes from the repository. To show "graphics" in it, open **Settings > General > Repository name**, change it to `shan-graphics` and save. The next build adapts automatically. Open the new address afterwards.

## Using your own domain later

1. Buy the domain and, in **Settings > Pages > Custom domain**, enter it.
2. Add a file named `CNAME` inside the `public` folder containing only the domain, for example `shangraphics.com.lk`.
3. At the domain registrar, point the domain to GitHub Pages using the records GitHub shows on the Pages settings page.
4. In Firebase, add the domain to Authorized domains (step 2 above).

The build then switches to the domain address by itself (links, search tags, sitemap).

## Notes

- The browser tab shows only **Shan Graphics**.
- The folder also holds `.htaccess`, `_headers` and `_redirects`; these are only for other hosts (cPanel, Netlify) and are ignored by GitHub Pages.
- To build on a computer: `npm install` then `npm run build` (the finished site is in `dist`).
