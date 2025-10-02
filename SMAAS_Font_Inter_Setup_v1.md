# SMAAS Font Setup — Inter (v1)

A ready-to-use font setup for **SMAAS** that matches the clean, modern look of the referenced Dribbble UI.  
**Chosen family:** `Inter` (high-quality, free, great legibility, widely used in modern dashboards).

> This guide assumes **Next.js (App Router)**, **Tailwind CSS**, and **shadcn/ui**. If you use a different setup, see the *Alternatives* section.

---

## 1) Install & Register the Font (Next.js `next/font`)

Create `app/fonts.ts`:

```ts
// app/fonts.ts
import { Inter } from "next/font/google";

export const uiFont = Inter({
  subsets: ["latin"],
  variable: "--font-ui",
  display: "swap",
});
```

- `display: "swap"` keeps text visible while the font loads.
- `variable: "--font-ui"` exposes the font as a CSS variable you can reuse.

---

## 2) Apply Globally (App Layout)

Edit `app/layout.tsx` (or your root layout component):

```tsx
// app/layout.tsx
import "./globals.css";
import { uiFont } from "./fonts";

export const metadata = { title: "SMAAS" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={uiFont.variable}>
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
```

- The `className={uiFont.variable}` makes the CSS variable available to Tailwind.
- `font-sans` ensures your Tailwind “sans” stack uses Inter (we’ll set that next).

---

## 3) Tailwind Configuration

Update `tailwind.config.ts` to map Tailwind’s `font-sans` to your `--font-ui` variable:

```ts
// tailwind.config.ts
import type { Config } from "tailwindcss";
import defaultTheme from "tailwindcss/defaultTheme";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./pages/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./src/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        // All `font-sans` usage will prefer Inter via CSS variable:
        sans: ["var(--font-ui)", ...defaultTheme.fontFamily.sans],
      },
    },
  },
  plugins: [],
};
export default config;
```

Restart your dev server after changing Tailwind config.

---

## 4) Using the Font in Components

All shadcn components and your pages now inherit `font-sans`.  
Optional: apply typography utilities to match the minimal, crisp Dribbble look:

```tsx
<h1 className="text-2xl sm:text-3xl font-semibold tracking-tight leading-snug">Step title</h1>
<p className="text-[15px] leading-relaxed text-muted-foreground">
  Body copy with comfortable line height.
</p>
<label className="text-sm font-medium text-muted-foreground">Field label</label>
```

**Weights & rhythm (recommended):**
- Headings: **600–700**
- Labels/Buttons: **500**
- Body: **400**
- Tracking: headings `tracking-tight`, body `tracking-normal`
- Leading: headings `leading-snug`, body `leading-relaxed`

---

## 5) Integrate with the SMAAS Wizard

The wizard will pick up the font automatically via `font-sans`.  
If you want to be explicit, ensure the outer container has `font-sans`:

```tsx
// Example: ensure wrapper uses the sans family
<div className="font-sans">
  {/* <SMAASSidebarWizard /> */}
</div>
```

You can also refine titles/labels inside the wizard:
- Step title: `text-xl sm:text-2xl font-semibold tracking-tight`
- Section labels: `text-sm font-medium text-muted-foreground`
- Body text: `text-[15px] leading-relaxed`

---

## 6) Accessibility & Performance Tips

- **Contrast:** Use Tailwind tokens (e.g., `text-muted-foreground`) and check contrast with tools like axe/Chrome DevTools.
- **FOUT/FOIT:** `display: "swap"` avoids invisible text during load.
- **Language:** Set `<html lang="en">` (or user locale) for better screen-reader behavior.
- **Sizes:** Keep headings ≤ `text-3xl` in complex admin UIs for scannability.

---

## 7) Alternatives (if not on Next.js)

### Vite/CRA or non-Next environments
- Use [`@fontsource/inter`](https://www.npmjs.com/package/@fontsource/inter):
  ```bash
  npm i @fontsource/inter
  ```
  Then in your CSS entry (e.g., `src/index.css`):
  ```css
  @import "@fontsource/inter/400.css";
  @import "@fontsource/inter/500.css";
  @import "@fontsource/inter/600.css";
  @import "@fontsource/inter/700.css";

  :root { --font-ui: "Inter", ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Arial, "Apple Color Emoji", "Segoe UI Emoji"; }
  html { font-family: var(--font-ui); }
  ```
  And in `tailwind.config.ts`, set:
  ```ts
  theme: {
    extend: { fontFamily: { sans: ["var(--font-ui)", "ui-sans-serif", "system-ui"] } }
  }
  ```

### Custom/commercial font
If you later obtain a commercial family (e.g., Söhne, Suisse, Graphik), swap `Inter` with `next/font/local` and the same `--font-ui` variable—everything else stays the same.

---

## 8) QA Checklist

- [ ] Headings render with **600–700** weight and `tracking-tight`
- [ ] Labels/buttons render with **500** weight
- [ ] Body text is **400** with `leading-relaxed`
- [ ] Wizard screens look consistent on **mobile** (sidebar collapses) and **desktop**
- [ ] No layout shifts when font loads (`display: swap`)
- [ ] shadcn components inherit `font-sans`

---

## 9) Snippet: Quick Copy for the Wizard Title

```tsx
<CardHeader className="pb-2">
  <CardTitle className="text-xl sm:text-2xl font-semibold tracking-tight">2. Details</CardTitle>
</CardHeader>
```

That’s it—your SMAAS now uses **Inter** for a crisp, minimal, professional look aligned with the Dribbble reference.
