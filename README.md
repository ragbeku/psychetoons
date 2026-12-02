# PsycheToons — static publishing website

This is the PHP/MySQL-free version of PsycheToons. The existing public design has been retained and connected to a static publishing system.

## What powers the website

- **Astro** builds the website into static HTML pages.
- **GitHub** stores the website, articles and uploaded images.
- **Pages CMS** provides the visual article editor at [app.pagescms.org](https://app.pagescms.org/).
- **GitHub Pages** hosts the generated site.
- **GitHub Actions** rebuilds and publishes the website whenever content is saved to the `main` branch.

There is no PHP application, MySQL database, server control panel or paid web-hosting account in this project.

## 1. Put the website on GitHub

1. Create or sign in to a GitHub account at [github.com](https://github.com/).
2. Create a **new public repository** named `psychetoons` (lowercase is recommended).
3. Extract this ZIP on your computer. In Windows File Explorer, turn on **View → Show → Hidden items** so you can see the `.github` folder and `.pages.yml` file.
4. Upload the contents of the extracted folder to the repository (not the parent folder itself). Make sure `.github/workflows/deploy.yml` and `.pages.yml` are included. If uploading folders through the browser is awkward, use GitHub Desktop to add the extracted project and publish it to the repository.
5. Open the repository's **Settings → Pages**.
6. Under **Build and deployment**, set the source to **GitHub Actions**.
7. Open the **Actions** tab. The first build should start after the files are pushed to the `main` branch. When it finishes successfully, GitHub will show the public website address.

The repository should remain public when using the free GitHub Pages plan. Your source files and articles will therefore be publicly visible in GitHub, even though the CMS editing controls require sign-in.

## 2. Connect the writing dashboard

1. Open [Pages CMS](https://app.pagescms.org/).
2. Sign in with the GitHub account that owns the repository.
3. Install/authorise the Pages CMS GitHub App for the `psychetoons` repository.
4. Open the repository from your Pages CMS projects.
5. It reads the `.pages.yml` configuration already included here.
6. Open **Articles** to create a post, or **Site settings** to update the website description and public contact email.

Pages CMS saves edits as commits to GitHub. The GitHub Actions workflow then builds and deploys the new version of the website.

## 3. Write and publish an article

In Pages CMS, open **Articles → New entry**. Fill in the title, URL slug, short description, section, category, author and publication date. Add a featured image, image description and tags where relevant, then write the article in the rich-text content editor.

**Important:** the **Keep as draft** switch is on by default. Leave it on while writing and reviewing. When the article is ready for readers, turn **Keep as draft** off and save. The article will appear automatically on the home page, its selected section, search results, RSS feed and sitemap. It will use the existing `/read/article-slug/` address pattern.

Use the **Feature on homepage** switch for a story you want to display as the main homepage feature.

### Image uploads

The CMS stores uploaded article images in `public/uploads` and writes the matching `/uploads/...` path into the article. A featured image should ideally be around 1200 × 675 px (16:9). Add meaningful alt text in **Image description**. Images inserted inside the article body are also supported.

### Choosing the right section

- **Psychology:** psychology, emotions, human behaviour, relationships, habits and learning.
- **News:** current affairs, science, culture, technology, education and explainers.
- **Ideas:** perspectives, useful concepts, culture, creativity and everyday life.

## 4. Test the website on your computer first (optional)

Install **Node.js 26 LTS** from [nodejs.org](https://nodejs.org/). Open a terminal in this project folder and run:

```bash
npm install
npm run dev
```

Open the local address printed by the command (usually `http://localhost:4321`). Press `Ctrl + C` in the terminal to stop the local preview.

To create a production build on your computer:

```bash
npm run build
npm run preview
```

## 5. Domain name (optional)

You can start with the free GitHub Pages address and only connect a custom domain later. A domain name may still have a separate registration/renewal fee; this project removes the need to pay for ordinary web hosting.

For a custom domain, first add it in **Settings → Pages** and follow the DNS records GitHub displays. Then add these two **repository Actions variables** under **Settings → Secrets and variables → Actions → Variables**:

- `PUBLIC_SITE_URL` = `https://your-domain.com`
- `PUBLIC_BASE_PATH` = `/`

Replace `your-domain.com` with your actual domain. Do not create these variables when using the standard `https://username.github.io/psychetoons/` address; the build detects that GitHub Pages address automatically.

## What is included

- Homepage with featured and latest articles
- Psychology, News and Ideas archive pages
- Individual article pages with reading time, reading progress, contents list, related posts and share links
- Client-side search across article titles, descriptions, categories, tags and body text
- Pages CMS writing dashboard configuration
- Featured image and in-article image uploads
- About, Contact and Privacy Policy pages
- Canonical URLs, Open Graph and Twitter metadata
- BlogPosting structured data on articles
- XML sitemap, robots.txt and RSS feed
- Responsive navigation and the existing visual styling
- Automatic deployment through GitHub Actions

## Important limitations to understand

- The site is static: readers do not need a database or login. Publishing is done through Pages CMS and GitHub.
- There is no built-in email newsletter subscriber database or working email subscription form. The existing PHP subscription mechanism was removed. Readers can follow the RSS feed instead. An email newsletter can be connected later through a separate service if needed.
- The Contact page displays the email address entered in **Site settings**. No placeholder email address has been invented.
- The GitHub repository contains the source code and article files. Keep it public for the free GitHub Pages arrangement described above.
- Search works in the visitor's browser from a generated JSON index. It does not require a search server.

## Main folders

```text
.github/workflows/   Automatic build and deployment
public/              Public assets and uploaded images
src/components/      Shared header, footer and article cards
src/content/articles/ Markdown article files
src/data/            Website settings
src/layouts/         Shared page and article layout
src/pages/           Homepage, archives, search, feed and static pages
public/assets/css/   Existing site stylesheet and responsive design
.pages.yml           Pages CMS editing configuration
astro.config.mjs     Astro build and URL configuration
```

## Technical note

The GitHub Pages deployment workflow uses `npm install` because this starter package does not include an environment-generated lockfile. Once the project is installed locally, retain the generated `package-lock.json` in GitHub so future builds install the same dependency versions.
