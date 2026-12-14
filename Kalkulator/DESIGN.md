# DESIGN.md - HitungRapor

## Design Read
Reading this as: interactive SNBP report-card simulator and grade trend tool for Indonesian SMA/SMK students, in a modern Indonesian editorial report-card ("Buku Rapor Editorial") visual language, dial **ENERGY 2 / RHYTHM 2 / MOTION 1**.

## Dial
Dial: ENERGY 2 / RHYTHM 2 / MOTION 1

## Identity & Motif
- **Product:** HitungRapor (Simulasi & Tren Nilai SNBP untuk siswa SMA Merdeka, SMA K-13, dan SMK).
- **Identity Motif:** Garis Buku Rapor & Stempel Nilai (ledger rulings, hairline dividers, tabular grade columns, and an editorial grade-stamp status indicator).
- **Wordmark:** Typographic `HitungRapor` in `Newsreader` (no invented graphic icon/logo per R-23).

## Color Palette (2 Core + 1 Accent + Neutrals)
- **Light Mode (Kertas Buku Rapor):**
  - Page canvas: `#F3EFE6`
  - Elevated sheet: `#FBF9F4`
  - Recessed well / header strip: `#EAE4D7`
  - Primary ink: `#1A1917`
  - Secondary ink: `#4B4740`
  - Muted ink (WCAG AA >= 4.5:1): `#5C574E`
  - Core Brand 1 (Tinta Akademik): `#1E3A34` (active controls, primary structure, safe status)
  - Core Brand 2 (Tinta Kuning/Oker Peringatan): `#8A5A10` (competitive status indicator)
  - Accent (Tinta Stempel Vermilion): `#B84327` (focal combined score, target line, supporting-subject weight marker)
  - Hairline border: `#D6CEC0`
- **Dark Mode (Buku Catatan Malam):**
  - Page canvas: `#141513`
  - Elevated sheet: `#1D1F1C`
  - Recessed well: `#262925`
  - Primary ink: `#F2EFE9`
  - Secondary ink: `#C6C1B7`
  - Muted ink (WCAG AA >= 4.5:1): `#A39E93`
  - Core Brand 1: `#7AD0BA` (text/accent) & `#224A41` (solid fill)
  - Core Brand 2: `#E5B567` (competitive status text)
  - Accent: `#E87A5D` (score/line) & `#C24B2E` (solid button fill with `#FFFFFF` text)
  - Hairline border: `#343731`

## Typography
- **Display & Primary Score:** `Newsreader` (serif) - evokes Indonesian academic transcripts and editorial authority, paired with `tabular-nums` for crisp score alignment.
- **Interface & Tables:** `Plus Jakarta Sans` (sans-serif) - Indonesian-designed neo-grotesk with clear legibility for dense grade tables and mobile forms, using `tabular-nums` on numeric inputs and summaries.

## Major Decisions (R-31 One-Line Reasons)
- **Warm paper + charcoal notebook palette:** Reduces eye strain for students typing 60+ grades while feeling grounded in physical report cards rather than generic dark-neon SaaS.
- **Newsreader + Plus Jakarta Sans pairing:** Pairs document-grade serif headlines with an Indonesian humanist sans for dense tables instead of AI-default Inter/Geist or all-caps monospace labels.
- **Open ledger config bar + asymmetric 7/5 workspace:** Separates setup controls from the active grade table and elevates the SNBP score sheet as the single screen focal point without nested boxes.
- **Dedicated mobile card rows (< 768px) + desktop table (>= 768px):** Eliminates cramped horizontal scrolling on phones and guarantees >= 44px touch targets on every input and action.
- **Hairline dividers instead of nested cards and left stripes:** Creates clear visual hierarchy through spacing and thin ledger rules instead of stacking bordered boxes or decorative `border-l-4` stripes.
- **Custom minimal inline SVG icons only for functional controls:** Communicates supporting-subject weight, theme switching, and download/delete actions directly without generic star or Lucide clichés.
