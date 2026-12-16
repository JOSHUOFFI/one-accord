# OneAccord Phase 2 motion system

## Runtime

The static site loads a pinned GSAP 3.15.0 CDN build plus ScrollTrigger. There is no bundler or framework in this project. If either CDN script is unavailable, the public content and controls remain visible and work with the site's CSS interactions. SplitText is not used; the homepage headline uses a small accessible word wrapper because the page does not need the additional plugin.

## Modules

- `assets/js/animations/global.js`: GSAP registration, reduced-motion detection, reveal utilities, mutation observer helper and hover utility.
- `assets/js/animations/hero.js`: word-staggered homepage hero and desktop-only pointer parallax, with responsive listener cleanup.
- `assets/js/animations/scroll.js`: section/card reveals, dynamic announcement/ad reveals, ScrollTrigger refresh and attendance-pass QR scan.
- `assets/js/animations/navigation.js`: mobile menu, FAQ accordion and control micro-interactions.
- `assets/js/animations/global-page.js`: one short first-visit session intro on the homepage; skipped for reduced motion or a slow script load.
- `assets/js/animations/admin.js`: quick dashboard card, row, dialog and login entrance effects.
- `assets/js/animations/index.js`: public-page initializer.

Cross-document page changes use the browser View Transition API when supported. There is no client-side router, so ordinary links and browser back/forward stay intact.

## Accessibility and performance

Base content is not hidden by animation CSS. Animation code adds initial tween state only after GSAP is available. Reduced-motion settings remove parallax, the QR scan loop and page intro, and shorten entrance motion. Motion uses opacity/transforms rather than continuous layout changes; mobile uses no pointer parallax. ScrollTrigger recalculates on resize and is refreshed after dynamic Supabase content is inserted.

The QR line runs only while its pass is in view. No section is pinned, and there are no permanent particle or background loops. Button and link focus styles remain visible. The headline’s original text is exposed through `aria-label`; the visual split words are hidden from assistive technology.

## Verification status

Local JavaScript syntax, local asset links and sitemap checks are run after edits. Screenshot/browser interaction checks could not be completed in this session because the Windows native browser automation bridge could not connect. Supabase-backed announcements, ads and dashboard states need a configured project to verify at runtime.
