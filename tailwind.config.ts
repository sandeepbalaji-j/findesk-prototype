import type { Config } from "tailwindcss";
import tailwindcssAnimate from "tailwindcss-animate";

/*
  The type scale (27 Oct 2026): nine roles, read from the --type-* sizes in
  styles/globals.css, where the rules live. Headings carry their weight so a
  title can't drift. Nothing else is registered — text-xs/sm/lg… and the old
  text-body-3 / text-caption-1 names are gone, and `npm run type:check`
  rejects them along with any text-[Npx].
*/
const typeRole = (
  role: string,
  lineHeight: string,
  letterSpacing = "0px",
  fontWeight?: string
): [
  string,
  { lineHeight: string; letterSpacing: string; fontWeight?: string },
] => [
  `var(--type-${role})`,
  { lineHeight, letterSpacing, ...(fontWeight ? { fontWeight } : {}) },
];

const config = {
  darkMode: ["class"],
  content: [
    "./pages/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./config/auth/**/*.{ts,tsx}",
  ],
  prefix: "",
  theme: {
    container: {
      center: true,
      padding: "2rem",
      screens: {
        "2xl": "1400px",
      },
    },
    // Top level, not extend: Tailwind's own text-xs…9xl are switched off.
    // Expanded 9 Nov 2026 (styles/system.css "Typography"): twelve roles,
    // eight sizes, five weights. Each class carries its weight and tracking,
    // superseding the 5 Nov hygiene (tracking 0, no 700).
    fontSize: {
      display: typeRole("display", "var(--type-display-lh)", "var(--tracking-tight)", "700"),
      h1: typeRole("h1", "var(--type-h1-lh)", "var(--tracking-tight)", "600"),
      h2: typeRole("h2", "var(--type-h2-lh)", "0px", "600"),
      h3: typeRole("h3", "var(--type-h3-lh)", "0px", "600"),
      title: typeRole("title", "var(--type-title-lh)", "0px", "600"),
      lead: typeRole("lead", "var(--type-lead-lh)"),
      body: typeRole("body", "var(--type-body-lh)"),
      label: typeRole("label", "var(--type-label-lh)", "0px", "500"),
      small: typeRole("small", "var(--type-small-lh)"),
      caption: typeRole("caption", "var(--type-caption-lh)"),
      overline: typeRole("overline", "var(--type-overline-lh)", "var(--tracking-caps)", "600"),
      figure: typeRole("figure", "var(--type-figure-lh)", "var(--tracking-tight)", "600"),
    },
    extend: {
      fontFamily: {
        sans: ["var(--font-family-primary)", "system-ui", "sans-serif"],
        "open-sans": ["var(--font-family-primary)"],
        display: ["var(--font-display)"],
        mono: ["var(--font-mono)"],
      },
      colors: {
        // Precision Indigo raw tokens (styles/globals.css --pi-*): bg-pi-page,
        // text-pi-ink, border-pi-line … No opacity modifiers on these.
        // Data viz (9 Nov 2026, system.css "Data visualisation").
        viz: {
          1: "var(--viz-1)",
          2: "var(--viz-2)",
          3: "var(--viz-3)",
          4: "var(--viz-4)",
          5: "var(--viz-5)",
          neutral: "var(--viz-neutral)",
          grid: "var(--viz-grid)",
        },
        scrim: "var(--scrim)",
        "on-fill": "var(--on-fill)",
        "on-fill-muted": "var(--on-fill-muted)",
        "on-fill-tint": "var(--on-fill-tint)",
        canvas: "var(--image-canvas)",
        pi: {
          "page": "var(--pi-page)",
          "surface-panel": "var(--pi-surface-panel)",
          "sunken": "var(--pi-sunken)",
          "fill": "var(--pi-fill)",
          "fill-2": "var(--pi-fill-2)",
          "row-hover": "var(--pi-row-hover)",
          "head-bg": "var(--pi-head-bg)",
          "ink": "var(--pi-ink)",
          "ink-2": "var(--pi-ink-2)",
          "ink-3": "var(--pi-ink-3)",
          "body": "var(--pi-body)",
          "faint": "var(--pi-faint)",
          "line": "var(--pi-line)",
          "line-2": "var(--pi-line-2)",
          "line-strong": "var(--pi-line-strong)",
          "rule-ledger": "var(--pi-rule-ledger)",
          "brand": "var(--pi-brand)",
          "brand-hover": "var(--pi-brand-hover)",
          "brand-active": "var(--pi-brand-active)",
          "brand-tint": "var(--pi-brand-tint)",
          "brand-border": "var(--pi-brand-border)",
          "brand-vivid": "var(--pi-brand-vivid)",
          "btn-primary-edge": "var(--pi-btn-primary-edge)",
          "btn-fill": "var(--pi-btn-fill)",
          "btn-fill-hover": "var(--pi-btn-fill-hover)",
          "btn-fill-active": "var(--pi-btn-fill-active)",
          "success": "var(--pi-success)",
          "success-dot": "var(--pi-success-dot)",
          "success-bg": "var(--pi-success-bg)",
          "success-line": "var(--pi-success-line)",
          "warning": "var(--pi-warning)",
          "warning-dot": "var(--pi-warning-dot)",
          "warning-bg": "var(--pi-warning-bg)",
          "warning-line": "var(--pi-warning-line)",
          "danger": "var(--pi-danger)",
          "danger-dot": "var(--pi-danger-dot)",
          "danger-bg": "var(--pi-danger-bg)",
          "danger-line": "var(--pi-danger-line)",
          "ai-ink": "var(--pi-ai-ink)",
          "teal": "var(--pi-teal)",
          "teal-tint": "var(--pi-teal-tint)",
          "nav-top": "var(--pi-nav-top)",
          "nav-bottom": "var(--pi-nav-bottom)",
        },
        "primary-hover": "hsl(var(--primary-hover))",
        "primary-active": "hsl(var(--primary-active))",
        "input-hover": "hsl(var(--input-hover))",
        "topnav-text": "hsl(var(--topnav-text))",
        "topnav-avatar-text": "hsl(var(--topnav-avatar-text))",
        badge: Object.fromEntries(
          ["information", "positive", "notice", "negative", "neutral"].map(
            (tone) => [
              tone,
              {
                DEFAULT: `hsl(var(--badge-${tone}))`,
                foreground: `hsl(var(--badge-${tone}-foreground))`,
              },
            ]
          )
        ),
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
          border: "hsl(var(--popover-border))",
        },
        warning: {
          DEFAULT: "hsl(var(--warning-background))",
          foreground: "hsl(var(--warning-foreground))",
          border: "hsl(var(--warning-border))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        "neutral-gray": {
          DEFAULT: "hsl(var(--neutral-gray))",
        },
        section: {
          DEFAULT: "hsl(var(--section))",
        },
        "danger-action": "hsl(var(--danger-action))",
        "panel-border": "hsl(var(--panel-border))",
        // The saturated status grounds for the dark toast's icon circle.
        status: {
          success: "hsl(var(--status-success-icon))",
          warning: "hsl(var(--status-warning-icon))",
          error: "hsl(var(--status-error-icon))",
        },
        "success-green": {
          DEFAULT: "hsl(var(--green))",
          foreground: "hsl(var(--green-foreground))",
          // PROPOSED — see the marked block at the end of styles/globals.css.
          border: "hsl(var(--green-border))",
        },
        surface: {
          DEFAULT: "hsl(var(--surface))",
          muted: "hsl(var(--surface-muted))",
          stroke: "hsl(var(--surface-stroke))",
          // PROPOSED — see the marked block at the end of styles/globals.css.
          // Not in production yet; must be added before this screen ships.
          "foreground-muted": "hsl(var(--surface-foreground-muted))",
          badge: "hsl(var(--surface-badge))",
        },
        media: {
          dialog: "hsl(var(--media-dialog))",
        },
        sidebar: {
          DEFAULT: "hsl(var(--sidebar-background))",
          foreground: "hsl(var(--sidebar-foreground))",
          primary: "hsl(var(--sidebar-primary))",
          "primary-foreground": "hsl(var(--sidebar-primary-foreground))",
          accent: "hsl(var(--sidebar-accent))",
          "accent-foreground": "hsl(var(--sidebar-accent-foreground))",
          border: "hsl(var(--sidebar-border))",
          ring: "hsl(var(--sidebar-ring))",
        },
      },
      // The radius scale (27 Oct 2026), read from the CSS variables in
      // globals.css so a class and a var() can never disagree again:
      // xs 4 small items · sm 6 controls · md 8 floating and grouping
      // surfaces · lg 12 dialogs. `rounded` is a control. xl, 2xl and 3xl
      // are folded into lg so stray large radii fall back onto the scale.
      // Foundations sizes (5 Nov 2026). Rows and controls follow Density:
      // Standard on :root, [data-density] regions restate them.
      // Sizing (9 Nov 2026, system.css "Sizing"): the control ladder
      // 20 · 24 · 28 · 32 · 36 · 38 (form fields) · 40, by name.
      height: {
        "control-xs": "var(--control-xs)",
        "control-compact": "var(--control-compact)",
        "control-sm": "var(--control-sm)",
        control: "var(--control-md)",
        "control-nav": "var(--control-nav)",
        "control-field": "var(--control-field)",
        "control-lg": "var(--control-lg)",
        row: "var(--aia-size-row)",
        "row-header": "var(--aia-size-row-header)",
        "row-box": "calc(var(--aia-size-row) - 1px)",
      },
      minHeight: {
        "control-xs": "var(--control-xs)",
        "control-compact": "var(--control-compact)",
        "control-sm": "var(--control-sm)",
        control: "var(--control-md)",
        "control-nav": "var(--control-nav)",
        "control-field": "var(--control-field)",
        "control-lg": "var(--control-lg)",
        row: "var(--aia-size-row)",
      },
      width: {
        "control-xs": "var(--control-xs)",
        "control-compact": "var(--control-compact)",
        "control-sm": "var(--control-sm)",
        control: "var(--control-md)",
        "control-nav": "var(--control-nav)",
        "control-field": "var(--control-field)",
        "control-lg": "var(--control-lg)",
        sheet: "var(--sheet-width)",
      },
      maxWidth: {
        "dialog-sm": "var(--dialog-sm)",
        "dialog-md": "var(--dialog-md)",
        "dialog-lg": "var(--dialog-lg)",
        "dialog-xl": "var(--dialog-xl)",
        sheet: "var(--sheet-width)",
        reading: "var(--layout-reading)",
      },
      borderRadius: {
        DEFAULT: "var(--radius-sm)",
        xs: "var(--radius-xs)",
        sm: "var(--radius-sm)",
        md: "var(--radius-md)",
        lg: "var(--radius-lg)",
        xl: "var(--radius-lg)",
        "2xl": "var(--radius-lg)",
        "3xl": "var(--radius-lg)",
      },
      // Spacing by role (27 Oct 2026), read from the CSS variables in
      // globals.css. Inside is always tighter than outside:
      // inline 8 < stack 12 < field 16 = card 16 < card-lg 20 < section 24
      // < section-gap 32; page is the gutter (24, 40 from 1280px).
      // gap-inline, gap-stack, gap-field, p-card, p-card-lg, p-section,
      // gap-section-gap, px-page. The numeric scale stays for everything
      // that has no role.
      spacing: {
        inline: "var(--gap-inline)",
        stack: "var(--gap-stack)",
        field: "var(--gap-field)",
        card: "var(--pad-card)",
        "card-lg": "var(--pad-card-lg)",
        section: "var(--pad-section)",
        "section-gap": "var(--gap-section)",
        page: "var(--inset-page)",
      },
      // Elevation (9 Nov 2026, styles/system.css "Elevation"): four levels.
      // Every older name resolves to one of them, so there is no fifth shadow.
      boxShadow: {
        none: "none",
        e0: "var(--elevation-0)",
        e1: "var(--elevation-1)",
        e2: "var(--elevation-2)",
        e3: "var(--elevation-3)",
        focus: "var(--ring-focus)",
        "ring-danger": "var(--ring-danger)",
        "ring-warning": "var(--ring-warning)",
        "ring-success": "var(--ring-success)",
        "edge-selected": "var(--edge-selected)",
        "edge-active": "var(--edge-active-tab)",
        DEFAULT: "var(--elevation-1)",
        sm: "var(--elevation-1)",
        md: "var(--elevation-2)",
        lg: "var(--elevation-2)",
        xl: "var(--elevation-3)",
        "2xl": "var(--elevation-3)",
        contact: "var(--elevation-1)",
        "pi-1": "var(--elevation-1)",
        "pi-2": "var(--elevation-2)",
        table: "var(--shadow-table)",
        "floating-panel": "var(--elevation-2)",
        "popover-shadow": "var(--elevation-2)",
        "video-player": "var(--elevation-3)",
        toast: "var(--elevation-2)",
      },
      // Motion (9 Nov 2026, system.css "Motion"). The numeric names stay so
      // markup doesn't churn, but each lands on a role.
      transitionDuration: {
        0: "var(--duration-instant)",
        75: "var(--duration-fast)",
        100: "var(--duration-fast)",
        150: "var(--duration-base)",
        200: "var(--duration-moderate)",
        300: "var(--duration-slow)",
        500: "var(--duration-slower)",
        700: "var(--duration-slower)",
        1000: "var(--duration-loop)",
        DEFAULT: "var(--duration-base)",
        fast: "var(--duration-fast)",
        base: "var(--duration-base)",
        moderate: "var(--duration-moderate)",
        slow: "var(--duration-slow)",
        slower: "var(--duration-slower)",
      },
      transitionTimingFunction: {
        DEFAULT: "var(--ease-standard)",
        standard: "var(--ease-standard)",
        in: "var(--ease-exit)",
        out: "var(--ease-enter)",
        "in-out": "var(--ease-standard)",
        enter: "var(--ease-enter)",
        exit: "var(--ease-exit)",
        linear: "linear",
      },
      // Layers (9 Nov 2026): z-* by name; the numbers map onto them.
      zIndex: {
        base: "var(--layer-base)",
        sticky: "var(--layer-sticky)",
        nav: "var(--layer-nav)",
        floating: "var(--layer-floating)",
        panel: "var(--layer-panel)",
        modal: "var(--layer-modal)",
        popover: "var(--layer-popover)",
        toast: "var(--layer-toast)",
        spotlight: "var(--layer-spotlight)",
        tooltip: "var(--layer-tooltip)",
        top: "var(--layer-top)",
      },
      letterSpacing: {
        normal: "var(--tracking-normal)",
        tight: "var(--tracking-tight)",
        caps: "var(--tracking-caps)",
      },
      opacity: {
        disabled: "var(--opacity-disabled)",
        muted: "var(--opacity-muted)",
        busy: "var(--opacity-busy)",
      },
      size: {
        "control-xs": "var(--control-xs)",
        "control-compact": "var(--control-compact)",
        "control-sm": "var(--control-sm)",
        control: "var(--control-md)",
        "control-nav": "var(--control-nav)",
        "control-field": "var(--control-field)",
        "control-lg": "var(--control-lg)",
        "icon-xs": "var(--icon-xs)",
        "icon-sm": "var(--icon-sm)",
        "icon-md": "var(--icon-md)",
        "icon-lg": "var(--icon-lg)",
      },
      keyframes: {
        "ai-insight-progress": {
          from: { width: "0" },
          to: { width: "100%" },
        },
        "accordion-down": {
          from: {
            height: "0",
          },
          to: {
            height: "var(--radix-accordion-content-height)",
          },
        },
        "accordion-up": {
          from: {
            height: "var(--radix-accordion-content-height)",
          },
          to: {
            height: "0",
          },
        },
        bounceY: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(1rem)" },
        },
        "progress-sheen": {
          "0%": {
            left: "-35%",
            opacity: "0",
          },
          "20%": {
            opacity: "1",
          },
          "80%": {
            opacity: "1",
          },
          "100%": {
            left: "100%",
            opacity: "0",
          },
        },
      },
      animation: {
        "ai-insight-progress": "ai-insight-progress 5s linear forwards",
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
        // for file upload bouncing
        "bounce-delay-0": "bounceY 0.9s infinite",
        "bounce-delay-1": "bounceY 0.9s infinite 0.3s",
        "bounce-delay-2": "bounceY 0.9s infinite 0.6s",
        "progress-sheen": "progress-sheen 2.2s ease-in-out infinite",
      },
    },
  },
  plugins: [tailwindcssAnimate],
} satisfies Config;

export default config;
