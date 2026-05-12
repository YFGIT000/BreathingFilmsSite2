# Breathing Films — Site (v1 functional draft)

Single-page, dark, scroll-driven brand site for Breathing Films.

## How to run

Open `index.html` in any modern browser. No build step, no server required.

If you see CORS errors loading the local fonts on `file://`, run a quick local server instead:
```bash
cd "/Users/yulifreed/Documents/Scuro/Coder/BreathingFilmsSite2"
python3 -m http.server 8000
# then open http://localhost:8000
```

## What's connected

| Asset | Path | Used by |
|---|---|---|
| Showreel video | `Assets/Showreel/Showreel_Placeholder.mov` | Hero + Section 2 |
| Showreel poster | `Assets/Showreel_Poster/Showreel_Poster.png` | Loading state |
| Main title font | `Assets/Fonts/MainTitle/CyGrotesk-GrandDark.otf` | Hero title, big headlines, CTA |
| Subheading font | `Assets/Fonts/Subheading/Futura.ttc` | Subheadings, statement labels |
| Body font | `Assets/Fonts/GeneralBody/Futura.ttc` | Body copy, form |
| Poetic overlay font | `Assets/Fonts/TitlePoeticOverlay/SpecialElite.ttf` | Scattered hero overlay text |
| Bio image | `Assets/BioImage/BioImage.png` | Section 7 |
| Film thumbnails | `Assets/FilmThumbnails/*` | Parallax track slider |
| Contact email | `Breathingfilms.yn@gmail.com` | Form fallback |

## Where to swap things

- **Hero poetic overlay copy** — `index.html`, inside `<g class="hero__poetic">`. Twelve placeholder lines of italic Latin text. Replace freely; vary `x`, `y`, `font-size`, `transform="rotate(...)"` to taste.
- **Showreel video** — drop a new file into `Assets/Showreel/`; if filename changes, update both `<source>` lines in `index.html` and the `<link rel="preload">`.
- **Bio image / video** — replace `Assets/BioImage/BioImage.png`. If you switch to a video, change the `<img class="bio__image">` to `<video class="bio__image" autoplay muted loop playsinline>`.
- **Bio orb artwork** — `index.html`, the `<span class="bio__orb">` block. Replace the `<svg>` contents with your custom artwork. The `.bio__orb` wrapper handles the rotation; orb art only needs to be a centred shape inside the viewBox.
- **Logo** — currently a "BF" wordmark placeholder in the top-left nav. Replace `<span class="nav__wordmark">BF</span>` in `index.html` with your `<img src="Assets/.../logo.svg" alt="Breathing Films">`.
- **Track slider thumbnails** — `index.html`, the `.rails__strip` blocks. Each `.thumb` is an `<img>` you can swap, reorder, or add to. Adjust the `data-speed` attribute on each `.rails__rail` to tune parallax intensity.
- **Form endpoint** — `index.html`, the `<form class="contact__form" action="">` attribute. Drop in a Formspree/Resend/Web3Forms URL. Until then, the form alerts the user and the email fallback link works.

## Stubs / placeholders

- Hero poetic overlay text is placeholder Latin (signed off as your-call to replace).
- Logo is a "BF" wordmark in the display font.
- Form endpoint is empty — the visible email fallback works.
- The 4 problem-section flowing lines are smooth bezier approximations of the sketch paths; they may need a final manual pass to match the exact sketch more closely.

## Tech notes

- Plain HTML/CSS/JS. No build step.
- GSAP 3.12 + ScrollTrigger via jsDelivr CDN.
- Lenis 1.1 (smooth scroll) via jsDelivr CDN.
- Cutout language via SVG `<mask>` elements with `feGaussianBlur` filters.
- All scroll moments scrubbed to scroll position via `ScrollTrigger({ scrub: true })`.
- `prefers-reduced-motion: reduce` provides a static fallback (statements stack vertically, no scrubs, no shimmer, no orb spin).

## Browser support

Tested mentally for: Chrome, Safari, Firefox, Edge (latest). The `.mov` showreel relies on H.264 — if Chrome refuses to autoplay it, export an `.mp4` alongside (`Assets/Showreel/Showreel_Placeholder.mp4`) and the `<source>` chain already references it.

The Futura `.ttc` font collections may fail to load via `@font-face` in some browsers (collection format support is patchy). Macs already have Futura installed so the fallback chain picks it up natively. If non-Mac users see a different sans, export `Futura-Bold.ttf` and `Futura-PT-Book.ttf` and update the `@font-face` blocks in `styles.css`.

## Round 2 ideas (not in v1)

- Real poetic overlay copy + font tuning.
- Final logo file.
- Connect form endpoint.
- Hand-traced exact flowing-line paths from the sketch (current paths are organic but not pixel-for-pixel).
- BreathingFilms color LUT page (separate route or link in nav).
- Reduce video file size / supply mobile-optimised showreel.
