# DESIGN.md — @cristianobleve/player Showcase (Light 2000s American Studio)

## 1. Visual World & Palette
- **Direction**: Light 2000s American software/media showcase inspired by videojs.org
- **Ground**: `#f4f4f2` (soft studio off-white)
- **Stage / Primary Surface**: `#ffffff` (pure white with soft elevation shadow)
- **Secondary Surface**: `#eaeae6` (light cool-warm gray for alternating bands & code wells)
- **Ink Primary**: `#111215`
- **Ink Secondary**: `#52555e`
- **Functional Accent**: `#0052cc` (classic American tech blue, hover `#0041a8`)
- **Structural Rule**: Avoid horizontal divider clutter. Separate sections via generous vertical spacing and surface tone shifts (`#f4f4f2` vs `#ffffff`).

## 2. Typography
- **UI & Display**: `Instrument Sans Variable`
- **Code Snippets**: `ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace`
- **Scale**:
  - Hero Display: `clamp(2.4rem, 5.2vw, 4.5rem)`, `line-height: 0.98`, `letter-spacing: -0.04em`
  - Section Heading: `clamp(1.65rem, 3vw, 2.4rem)`, `line-height: 1.08`, `letter-spacing: -0.03em`
  - Body: `1rem` (`max-width: 60ch`)
