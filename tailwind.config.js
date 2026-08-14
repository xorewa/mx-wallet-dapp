/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'sans-serif'],
        // Scoped to the "Canopy Split" Unlock screen only (per
        // canopy-unlock-dev-spec.md) -- does not replace the app-wide
        // `font-sans` (Plus Jakarta Sans) used everywhere else.
        canopySans: [
          '"IBM Plex Sans"',
          '"Noto Sans"',
          '-apple-system',
          'Segoe UI',
          'sans-serif'
        ],
        canopyMono: ['"IBM Plex Mono"', 'monospace']
      },
      colors: {
        // "Canopy Split" Unlock-screen palette (canopy-unlock-dev-spec.md
        // §2), additive only -- exact spec hex/rgba values, kept separate
        // from `brand`/`neutral`/`gold`/etc. above since none of those
        // literally match these values and reusing/renaming them would risk
        // changing what they mean elsewhere in the app.
        canopy: {
          bg: '#0A130E',
          bg2: '#0F1B14',
          bg3: '#142219',
          // Added for the "Canopy Dashboard" screen's panel-tier gradients
          // (canopy-dashboard-dev-spec.md §2) -- same shared token set as
          // the Unlock screen, this is the one value Unlock never needed.
          bg4: '#0C1710',
          forest: '#3E7A57',
          forestDim: '#2C5A40',
          gold: '#C6A227',
          off: '#F3EFE3',
          offDim: '#A9B3A6',
          terracotta: '#C1613D',
          line: 'rgba(243,239,227,0.09)',
          lineStrong: 'rgba(243,239,227,0.16)'
        },
        // Dharitri rebrand (Phase 10, decided 2026-07-30, see
        // Architectures/mx_Wallet_Reference_Parity_Architecture-V3.md §8.1)
        // -- "Dharitri" = Earth (Sanskrit); a grounded, non-synthetic
        // identity distinct from MultiversX's cold cyan-on-navy, for the
        // RWA/carbon/MRV use cases this wallet actually serves.
        brand: {
          DEFAULT: '#52c48a', // Dharitri Green -- brand/CTA only, NOT reused
          // for gain/loss (see `success` below -- the source palette used
          // the same hex for both and that ambiguity was deliberately
          // split, ratified 2026-07-30).
          light: '#a9e2c5',
          dark: '#3daf73', // Primary hover
          deepest: '#2b7b51',
          tinted: '#20422f',
          palest: '#e5f6ed',
          highlight: 'rgba(82, 196, 138, 0.16)'
        },
        // Positive-delta / success semantic (gains, confirmations, "funded
        // successfully") -- visually distinct sibling of `brand` so a green
        // CTA button and a green "+4.2%" next to it don't collapse into one
        // color. Also used wherever this app previously used Tailwind's
        // stock green/emerald palette.
        success: {
          400: '#7ed9a0',
          500: '#5fc988',
          950: '#0b2318'
        },
        // Replaces Tailwind's stock red palette (form validation, failed
        // transactions, error banners) with "Ember" -- terracotta-derived,
        // not clinical red, per the Dharitri token table.
        danger: {
          50: '#fceee7',
          300: '#f2bca4',
          400: '#ed9f82',
          500: '#e68563',
          600: '#e0724a',
          700: '#c15936',
          950: '#2e140b'
        },
        // Replaces Tailwind's stock amber/yellow palette (warnings,
        // insufficient-funds notices) with "Harvest Amber".
        warning: {
          200: '#f3ce8a',
          300: '#eebd5e',
          400: '#e8a835',
          700: '#b9822a',
          950: '#2e2008'
        },
        // Secondary accent ("Harvest Gold") -- bridges to the existing
        // Orewa ecosystem palette. Not yet consumed by any component; kept
        // available so future work has the token rather than a raw hex.
        gold: '#c9933a',
        // Soft accent / tags ("Sage Mist"). Also not yet consumed.
        sage: '#7ec9a8',
        // Info / link ("Sky Teal"). Also not yet consumed.
        info: '#3aa8c1',
        // Dark scale shifted from MultiversX's neutral cyan-grey to
        // Dharitri's green-tinted "peat/canopy" darks. Anchored at the 4
        // named surface tones (App background/Card/Elevated surface/
        // Divider-border = steps 900/825/800/700) and the 3 named text
        // tones (Primary/Secondary/Disabled = steps 200/400/500) from the
        // Dharitri token table; all other steps are interpolated between
        // those anchors, preserving the original scale's relative lightness
        // ordering. WCAG contrast re-verified for every anchor pair actually
        // used for text (see §11 2026-08-01 for the computed ratios).
        neutral: {
          50: '#fafcfa',
          100: '#f4f9f5',
          200: '#e8f2eb', // Primary text ("Ivory Green")
          300: '#b4cdbb',
          400: '#7fa88a', // Secondary text ("Sage Grey")
          500: '#4a6b58', // Disabled / hint ("Muted Moss")
          600: '#3f5d4c',
          650: '#355041',
          700: '#2a4235', // Divider / border ("Canopy Border")
          750: '#23392d',
          800: '#1c3025', // Elevated surface ("Moss Dark")
          825: '#132218', // Card / surface ("Canopy Dark")
          850: '#0f1b14',
          900: '#0b1410', // App background ("Peat Black")
          925: '#060a08',
          950: '#030504'
        }
      },
      borderRadius: {
        low: '8px',
        medium: '16px',
        high: '24px'
      },
      spacing: {
        // Right action rail (Send/Receive/Swap/Guardian) — confirmed exact
        // against the live reference wallet's `--frame-actions-width`.
        'sidebar-width': '80px',
        // Left nav sidebar — measured from the live reference wallet's
        // rendered dashboard (horizontal icon+label rows, not the rail's
        // narrow collapsed style); no exact CSS var was captured for this
        // one, so treat as a close visual match rather than pixel-exact.
        'sidebar-nav-width': '240px'
      }
    },
    backgroundImage: {
      // eslint-disable-next-line quotes
      'mvx-white': "url('../multiversx-white.svg')"
    }
  },
  plugins: []
};
