import "@/lib/short-months";
import "@/styles/foundations.css";
import "@/styles/globals.css";
import "@/styles/sheet-bridge.css";
import "@/styles/form-workspace.css";
import "@/styles/dialog-workspace.css";
import "@/styles/bill-form.css";
import "@/styles/bill-refinement.css";
import "@/styles/neo-workspace.css";
import "@/styles/mercury-theme.css";
import "@/styles/mercury-overlays.css";
import "@/styles/palette.css";
import "@/styles/system.css";
import type { AppProps } from "next/app";
import Head from "next/head";
import localFont from "next/font/local";
import { ThemeProvider } from "next-themes";
import { Toaster } from "@/components/ui/sonner";
import GuideProvider from "@/components/guide/guide-provider";
import NeoProvider from "@/components/neo/provider";
import NeoShell from "@/components/neo/shell";
import NeoPanel from "@/components/neo";
import SheetDatePicker from "@/components/common/date-picker/sheet-date-picker";
import ErrorBoundary from "@/components/common/error-boundary";
import { demoNowIso } from "@/utils/demo-clock";

/* The vanilla AP/AR sheets read their "today" from here, so a new voucher is
   dated on the prototype's day (13 Oct 2026), not the real one. */
if (typeof window !== "undefined") {
  (window as unknown as { AIA_DEMO_TODAY?: string }).AIA_DEMO_TODAY =
    demoNowIso().slice(0, 10);
}

// Neutral system sans-serif approximates Mercury’s Arcadia UI face.
// Source Serif 4 is Dex's reading voice (19 Oct 2026): its answers are set
// apart from the UI the way a chat assistant's are, in a text face built for
// long reading. The latin-ext cut is a second family only for ₹, which the
// latin cut lacks.
const sourceSerif = localFont({
  src: [
    {
      path: "../public/fonts/source-serif-4-latin-wght-normal.woff2",
      weight: "200 900",
      style: "normal",
    },
    {
      path: "../public/fonts/source-serif-4-latin-wght-italic.woff2",
      weight: "200 900",
      style: "italic",
    },
  ],
  display: "swap",
});
// IBM Plex Sans is the UI face (9 Nov 2026, user's choice over Open Sans and
// Arial): a variable cut, 100–700, so every weight in the type scale is a
// real drawn weight. Arial (from the 5 Nov Mercury restyle) had only 400 and
// 700, so 500 and 600 never rendered. Plex Mono sets IDs and codes.
const plexSans = localFont({
  src: [
    {
      path: "../public/fonts/ibm-plex-sans-latin-wght-normal.woff2",
      weight: "100 700",
      style: "normal",
    },
    {
      path: "../public/fonts/ibm-plex-sans-latin-wght-italic.woff2",
      weight: "100 700",
      style: "italic",
    },
  ],
  display: "swap",
});
const plexMono = localFont({
  src: [
    { path: "../public/fonts/ibm-plex-mono-latin-400-normal.woff2", weight: "400" },
    { path: "../public/fonts/ibm-plex-mono-latin-500-normal.woff2", weight: "500" },
    { path: "../public/fonts/ibm-plex-mono-latin-600-normal.woff2", weight: "600" },
  ],
  display: "swap",
});
const sourceSerifExt = localFont({
  src: "../public/fonts/source-serif-4-latin-ext-wght-normal.woff2",
  weight: "200 900",
  display: "swap",
});

/**
 * PROTOTYPE STUB — mirrors pages/_app.tsx in aiaccountant-app.
 *
 * Production additionally mounts SessionProvider, QueryClientProvider,
 * EnvProvider, GuideProvider and the app-effects (AuthEffects, SetupGuard,
 * AppConfigPoller, AblyNotifications, UserCompaniesSync, BillingAccessGuard)
 * plus the global BulkUpload modal. None of those are needed to render a
 * screen, so they are omitted here.
 *
 * On handoff this file is DISCARDED — the real _app.tsx already provides the
 * font wrapper and the Toaster.
 */
export default function App({ Component, pageProps, router }: AppProps) {
  return (
    <div style={{ fontFamily: "var(--font-family-primary)" }}>
      <Head>
        <title>FinDesk</title>
      </Head>
      <style jsx global>{`
        :root {
          --font-family-primary:
            ${plexSans.style.fontFamily}, "IBM Plex Sans", system-ui,
            -apple-system, "Segoe UI", sans-serif;
          --font-family-display: var(--font-family-primary);
          --font-family-mono:
            ${plexMono.style.fontFamily}, ui-monospace, SFMono-Regular, Menlo,
            monospace;
          --font-family-reading:
            ${sourceSerif.style.fontFamily}, ${sourceSerifExt.style.fontFamily},
            Georgia, serif;
        }
      `}</style>
      {/* GuideProvider is mounted in production's _app.tsx too — a journey
          outlives the route it starts on, so it cannot live inside one. */}
      <ThemeProvider
        attribute="class"
        defaultTheme="light"
        enableSystem
        storageKey="aia-theme"
        disableTransitionOnChange
      >
        <GuideProvider>
          <NeoProvider>
            <NeoShell>
              <ErrorBoundary resetKey={router.asPath}>
                <Component {...pageProps} />
              </ErrorBoundary>
            </NeoShell>
            <NeoPanel />
          </NeoProvider>
        </GuideProvider>
        <Toaster position="top-right" duration={5000} closeButton />
        {/* The prototype's calendar for every native date input. */}
        <SheetDatePicker />
      </ThemeProvider>
    </div>
  );
}
