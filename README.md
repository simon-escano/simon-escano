# simon-escano — Personal Engineering Portfolio & Technical Blueprint

[![Live Site](https://img.shields.io/badge/Live-simon--escano.pages.dev-3845c9?style=flat-square&logo=cloudflare)](https://simon-escano.pages.dev)
[![React](https://img.shields.io/badge/React-18%20%7C%2019-61dafb?style=flat-square&logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.6-3178c6?style=flat-square&logo=typescript)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-6.0-646cff?style=flat-square&logo=vite)](https://vitejs.dev/)
[![Tailwind CSS](https://img.shields.io/badge/TailwindCSS-v3.4-38b2ac?style=flat-square&logo=tailwind-css)](https://tailwindcss.com/)
[![Cloudflare Pages](https://img.shields.io/badge/Deployment-Cloudflare%20Pages-f38020?style=flat-square&logo=cloudflare-pages)](https://pages.cloudflare.com/)

Welcome to the open-source repository for **simon-escano**, a modern personal portfolio and technical showcase engineered by **Simon Escaño**. 

Rather than a simple static resume, this application serves as an interactive, production-grade technical showcase demonstrating real-time computer vision, edge-native microservices, WebGL shader pipelines, offline-first healthcare engineering, and interactive structural system architectures.

---

## 🌟 Key Highlights & Innovations

- **Curated Engineering Showcase**: Deep technical case studies complete with problem statements, architectural decisions, quantified outcomes, live demo links, and high-fidelity galleries.
- **Interactive System Architecture Blueprints**: Custom pan & zoom architecture diagrams powered by **Mermaid.js**, rendering live SVG node graphs with zero layout shift.
- **Responsive WebGL Motion Layer**: Custom shaders (`ColorBends`, `DotField`, `ProfileCard`) built with **OGL** and **Three.js**, with lifecycle management via `IntersectionObserver` to automatically halt animation loops off-screen.
- **Micro-Interactions & Floating State**: Cursor-following floating achievement and skill inspection cards, 10-bar skill telemetry, and seamless frosted blur transitions.
- **Edge-Native Serverless & Bot Protection**: Contact submission pipeline routed through **Cloudflare Pages Functions** (`/api/contact`) guarded by an interactive **Cloudflare Turnstile** bot challenge.
- **Enterprise-Grade Security**: Strict Content Security Policy (CSP), HSTS, frame protection, and referrer directives configured in `public/_headers`.

---

## 🚀 Projects

See them on the live site: **[simon-escano.pages.dev/projects](https://simon-escano.pages.dev/projects)**. Projects, their order and every other fact come from [career-vault](https://github.com/simon-escano/career-vault), so this README doesn't list them.

---

## 🛠️ Technology Architecture

### **Frontend & Rendering**
- **Framework**: React 18 / 19, TypeScript
- **Bundler & Build Tooling**: Vite 6, PostCSS, Autoprefixer
- **Styling**: Tailwind CSS v3.4 (custom design system tokens, CSS variables, dark/light adaptive theming)
- **Routing**: React Router DOM v6 with dynamic slug-matching (`/projects/:id`)

### **Graphics, Shaders & Visual Motion**
- **Shaders & 3D**: Three.js, OGL (lightweight WebGL library for GPU particle fields and generative gradients)
- **Motion**: Motion (`framer-motion`), GSAP (GreenSock Animation Platform)
- **Interactive Graphs**: Mermaid.js 11 (interactive client-rendered structural diagrams)
- **Icons**: Lucide React

### **Edge & Infrastructure**
- **Hosting**: Cloudflare Pages (`simon-escano.pages.dev`)
- **Serverless Edge Functions**: Cloudflare Pages Functions (`functions/api/contact.ts`)
- **Bot Mitigation**: Cloudflare Turnstile CAPTCHA integration
- **Observability**: Cloudflare Web Analytics (zero-cookie, privacy-first)

---

## 📂 Project Structure

```text
simon-escano/
├── functions/                     # Cloudflare Pages Functions
│   └── api/
│       └── contact.ts             # Contact form handler + Turnstile verification
├── public/                        # Static assets served at root (sitemap.xml is generated at build from vault.json, see vite.config.ts)
│   ├── _headers                   # Security headers (CSP, HSTS, X-Frame-Options)
│   ├── _redirects                 # SPA routing fallback rules
│   ├── favicon.svg                # Vector brand favicon
│   ├── robots.txt                 # Search crawler indexing configuration
│   ├── sitemap.xml                # SEO URL catalog
│   ├── images/                    # Site assets (profile photo, icon pattern)
│   └── vault/images/              # Screenshots & photos synced from career-vault (don't edit)
├── src/
│   ├── components/
│   │   ├── common/                # Shared UI primitives (ArchitectureDiagram, RatingBars, etc.)
│   │   ├── layout/                # Global Navbar, Footer, Layout shells
│   │   └── reactbits/             # Interactive shaders & motion components (ColorBends, DotField, etc.)
│   ├── context/                   # ThemeContext (Dark/Light mode provider)
│   ├── data/
│   │   └── vault.json             # career-vault's public export, synced automatically (don't edit)
│   ├── pages/                     # Main page views
│   │   ├── Home.tsx               # Hero, Metrics, CardSwap, Skills loop, Achievements gallery
│   │   ├── Projects.tsx           # Filterable ChromaGrid portfolio explorer
│   │   ├── ProjectDetail.tsx      # Comprehensive case study view with lightbox & Mermaid diagram
│   │   ├── About.tsx              # Narrative bio, education, experience, core engineering principles
│   │   ├── Contact.tsx            # Contact channels + Turnstile challenge form
│   │   └── NotFound.tsx           # 404 error fallback
│   ├── services/
│   │   └── dataService.ts         # Adapts vault.json to the site's types (src/types/data.ts)
│   ├── types/
│   │   └── data.ts                # TypeScript interface definitions (Project, Experience, Profile, etc.)
│   ├── App.tsx                    # Route hierarchy & providers
│   ├── index.css                  # Global design tokens & utility styles
│   └── main.tsx                   # Application entry point
├── package.json                   # Dependencies and scripts
├── tsconfig.json                  # TypeScript compiler settings
├── vite.config.ts                 # Vite bundler, path aliases (@/), and code-splitting configuration
└── HANDOFF.md                     # Design guidelines, rhythm rules, and architectural notes
```

---

## 🗂️ Content comes from career-vault

All profile, project, experience, award and skill data lives in [career-vault](https://github.com/simon-escano/career-vault) (private). **Edit the vault, not this site**: `src/data/vault.json` and `public/vault/images/` are overwritten on every sync.

- Merging to career-vault `main` runs its `sync-portfolio` workflow: it validates, builds the public export (with a leak check) and commits it here as `chore: sync from career-vault <sha>`, only when something changed. That push deploys the site (see below).
- `src/services/dataService.ts` adapts the export to the types the pages use. Projects shown are those with a `rating` (highest first); awards are achievements with a `featured` position.
- To try vault changes locally before merging them: `npm run sync-vault` (uses `../career-vault`, or `$VAULT_DIR`).

---

## 💻 Local Development

### **Prerequisites**
- **Node.js**: `v18.0.0` or higher (Node 20+ recommended)
- **npm** or **pnpm**

### **Installation**
```bash
# Clone the repository
git clone https://github.com/simon-escano/simon-escano.git

# Navigate to project directory
cd simon-escano

# Install dependencies
npm install
```

### **Running Locally**
```bash
# Start the local development server (with HMR)
npm run dev
```
Open your browser and navigate to `http://localhost:3000`.

### **Production Build & Verification**
```bash
# Type check and build optimized bundle into dist/
npm run build

# Preview production build locally
npm run preview
```

---

## 🚀 Deployment

Deploys run from GitHub Actions (`.github/workflows/deploy.yml`). The Cloudflare Pages project `simon-escano` is Direct Upload, not connected to Git, so nothing deploys any other way.

- **Push to `main`** (including career-vault sync commits) → production, https://simon-escano.pages.dev
- **Pull request** → a preview at `<branch>.simon-escano.pages.dev`, linked in a comment on the PR
- Each run does `npm ci`, `npm run build`, then `wrangler pages deploy dist` from the repo root, so `functions/` (the contact API) deploys too.
- Secrets: `CLOUDFLARE_API_TOKEN` (Cloudflare Pages: Edit only) and `CLOUDFLARE_ACCOUNT_ID`.

---

## 🛡️ Security & Privacy

- **Content Security Policy (CSP)**: Strict script, style, and connect boundaries preventing XSS.
- **Turnstile Verification**: Server-side verification of cryptographic bot challenges before processing submissions.
- **Zero Tracker Bloat**: Privacy-respecting analytics with no third-party trackers or fingerprinting cookies.

---

## 👤 Author

**Simon Escaño**  
- **Portfolio**: [https://simon-escano.pages.dev](https://simon-escano.pages.dev)  
- **GitHub**: [@simon-escano](https://github.com/simon-escano)  
- Contact details are on the site's [Contact page](https://simon-escano.pages.dev/contact).

---

## 📄 License

This repository is maintained as an open-source technical showcase under the [MIT License](LICENSE).
