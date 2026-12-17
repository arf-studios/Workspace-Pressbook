---
name: Editorial Object Library
version: 1.0.0
reference: https://stripe.press/
reference_version: 'November 2026 redesign'
status: implementation-ready design specification
language: en
style: tactile-editorial-cinematic
rendering: webgl-with-accessible-dom-fallback
---

# DESIGN.md — Editorial Object Library

## 0. Agent contract

Build a premium, immersive editorial website inspired by the November 2026 Stripe Press experience. The interface should feel like a physical library or curated exhibition translated into a browser, rather than a conventional grid of product cards. The document defines an original implementation, not a copy of Stripe source code or its proprietary artwork, brand, or typography. Use the project's own identity and assets.

**Priority order:** interaction correctness and accessibility → visual composition → realistic materials and lighting → continuity of motion → decorative details. Do not replace the central 3D experience with a generic landing page. Do not add a generic SaaS dashboard aesthetic, gradients, glassmorphism, excessive card borders, or gratuitous effects.

**Evidence convention:** `Reference` denotes behaviors documented by public sources. `Target` denotes proposed measurements, algorithms, visual tokens, and design decisions for this implementation. Targets are not claimed to be extracted production values. The live WebGL scene was not rendered or instrumented for this specification; timings, dimensions, shaders, responsive arrangements, and exact input mappings require visual tuning against the reference in a real browser.

## 1. Creative direction

- Physical objects are the interface: their spines, covers, edges and pages communicate identity and affordance.
- Use a continuous visual stage, not a collection of boxed panels. Preserve generous negative space around the selected object.
- Pair large, characterful editorial serif typography with precise, compact monospaced utility labels.
- Treat motion as spatial continuity. A selected item leaves the shelf, turns to face the viewer, opens, closes, and returns to its slot. Avoid unrelated enter/exit animations that break object identity.
- Each item can have its own art-directed landscape, color atmosphere and lighting. Keep interface chrome subordinate to the object.
- Design for slow, intentional browsing and fast direct navigation simultaneously.
- Emotional keywords: quiet, cultured, tactile, archival, cinematic, precise, collectible.

Reference: current homepage exposes a featured index, an interactive catalog, open-book and detail controls, multimedia and a footer. Official documentation identifies a WebGL canvas for shelf, books and product views. Public descriptions of the redesign identify individual scenic backgrounds, page-by-page reading, audio preview and adjustable light. [1–5]

## 2. Visual tokens

### 2.1 Color system (target palette)

Use semantic tokens, rather than hard-coding colors in individual components. These are an art-directed implementation palette, not sampled values from the reference.

| Token | Value | Role |
|---|---|---|
| `--ink` | `#24221E` | Light-scene primary text |
| `--ink-muted` | `#625D53` | Light-scene secondary text |
| `--paper` | `#F0EDE4` | Light editorial background |
| `--paper-deep` | `#DDD7C9` | Paper edge / secondary surface |
| `--night` | `#201819` | Dark catalog and multimedia stage |
| `--night-deep` | `#141210` | Deep scene backdrop |
| `--light-ink` | `#F4F0E8` | Dark-scene primary text |
| `--light-muted` | `#C1B8AB` | Dark-scene secondary text |
| `--rule-light` | `rgba(36,34,30,.25)` | Decorative fine rules on paper |
| `--rule-dark` | `rgba(244,240,232,.23)` | Decorative fine rules on dark |
| `--olive` | `#555D49` | Landscape scene accent |
| `--clay` | `#A27151` | Earth-toned scene accent |
| `--gold` | `#C5A66A` | Cloth/foil detail, decorative only |
| `--blue-slate` | `#536875` | Cool scene accent |
| `--focus-light` | `#304B85` | Focus on light surface |
| `--focus-dark` | `#F4C97A` | Focus on dark surface |

Scene themes should provide `background`, `foreground`, `muted`, `rule`, `focus`, `accent`, `lightColor` and `exposure`. Accent colors belong primarily to objects and scenery. Reserve solid UI fills for focused controls or legibility. Ensure WCAG AA contrast (4.5:1 normal text, 3:1 large text and meaningful non-text controls); add a local neutral scrim if artwork interferes. Do not depend on color alone for active states.

```css
:root {
  --bg: #f0ede4;
  --fg: #24221e;
  --muted: #625d53;
  --rule: rgba(36,34,30,.25);
  --focus: #304b85;
  --gutter: clamp(16px, 3.33vw, 48px);
  --font-display: "Newsreader", Georgia, serif;
  --font-body: "Source Serif 4", Georgia, serif;
  --font-ui: "IBM Plex Mono", ui-monospace, monospace;
  --ease-out: cubic-bezier(.22,1,.36,1);
  --ease-in-out: cubic-bezier(.65,0,.35,1);
  --t-micro: 150ms;
  --t-ui: 250ms;
  --t-scene: 900ms;
}
[data-theme="dark"] {
  --bg: #201819;
  --fg: #f4f0e8;
  --muted: #c1b8ab;
  --rule: rgba(244,240,232,.23);
  --focus: #f4c97a;
}
```

### 2.2 Typography

Choose original, licensed fonts with comparable editorial character. Open-source starting point: Newsreader for display; Source Serif 4 for long reading; IBM Plex Mono for navigation, metadata, prices, counters and controls. Self-host WOFF2 with `font-display: swap`; preload only the critical face. Do not download or redistribute proprietary Stripe font files.

| Role | Desktop | Mobile | Line height | Tracking |
|---|---:|---:|---:|---:|
| Exhibition headline | 80–112px | 44–56px | .98–1.06 | -.045em |
| Item title | 44–64px | 32–40px | 1.03–1.12 | -.035em |
| Section title | 56–80px | 38–48px | 1.02 | -.035em |
| Editorial lead | 24–30px | 21–24px | 1.35 | -.015em |
| Reading body | 18–20px | 17–18px | 1.55–1.7 | 0 |
| Utility navigation | 11–13px | 12px | 1.35 | .025em |
| Metadata / caption | 11–12px | 11–12px | 1.4 | .03em |

Use mostly regular weights (400–500). Keep reading text at 55–72 characters per line. Italics are for emphasis, not pervasive decoration. Avoid all-caps paragraphs. The compact utility syntax `[ INDEX ]`, `[ 03 / 12 ]`, `Open object [+]`, `Close [×]` may be used with project-specific copy.

### 2.3 Spacing, surfaces and layout

- Spacing scale (px): 4, 8, 12, 16, 24, 32, 48, 64, 96, 128.
- Desktop: 12-column editorial grid, 24px gaps, 40–48px page margins at 1440px; stage is full-bleed. Text max-width 680px; content max-width 1440px.
- Tablet: 8 columns, 16–24px gaps, 24px margins. Mobile: 4 columns, 12–16px gaps, 16px margins.
- Stage uses `min-height: 100svh` and dynamic height for canvas when appropriate. Respect safe areas. Never conceal the mobile browser's native navigation.
- Radius: 0–2px on editorial UI; no rounded cards. A small pill is optional only for compact functional controls.
- Dividers: subtle 1px horizontal or vertical rules. No generic box shadows. Object shadows come from realistic 3D lighting or physically plausible compositing.
- Target artwork treatment: full bleed, subtle grain (optional, 2–4% opacity), no obvious banding, no overprocessed bloom or vignette. Use owned or licensed artwork.

## 3. Information architecture and spatial states

```text
HOME / FEATURED STAGE
    | select title by index / arrows / swipe
    v
FEATURED OBJECT <------> SHELF / ALL ITEMS
    | Open                    | select item
    v                         v
READER <--------------- FEATURED OBJECT
    | close                   | View details
    v                         v
FEATURED OBJECT <------ ITEM DETAIL
    |
    v native page scroll
MULTIMEDIA / PROJECTS -> MEDIA DETAIL
    |
    v
ABOUT / NEWSLETTER / FOOTER
```

Recommended routes: `/`, `/catalog`, `/item/[slug]`, `/item/[slug]/read`, `/media/[slug]`. A route can be represented by a scene transition rather than a full reload. URL and browser history must reflect committed states; deep links must work without WebGL. Do not create history entries for every incidental scroll or hover. Escape closes the active overlay/reader before returning to the previous browsing state.

## 4. Visual composition — wireframes (target, not screenshots)

### 4.1 Featured stage / cover view (desktop)

```text
┌──────────────────────────────────────────────────────────────────────┐
│ BRAND       [ FEATURED COLLECTION ]                 [ INDEX ] [ • ]   │
│                                                                      │
│  ... TITLE 01 ─ TITLE 02 ─ [ TITLE 03 ] ─ TITLE 04 ─ TITLE 05 ...      │
│ ──────────────────────────────────────────────────────────────────── │
│                                                                      │
│                atmospheric artwork / scenic backdrop                 │
│                                                                      │
│                             ╱──────────╱│                           │
│                            │           ││                           │
│                            │  OBJECT   ││                           │
│                            │   COVER   ││                           │
│                            │           │╱                           │
│                             ────────────                             │
│                              soft shadow                             │
│                                                                      │
│ [ 03 / 12 ]           Open object [+]  View details [+]    [ Light ] │
│                        ↓ Explore collection                          │
└──────────────────────────────────────────────────────────────────────┘
```

Layer stack: art/backdrop (0) → 3D canvas and shadows (1) → legibility scrim as required (2) → DOM typography and controls (3) → modal surfaces (4). Canvas must not intercept clicks on HTML controls. Header and title index are visually lightweight; active title is marked by both contrast and a rule/indicator. A long title may truncate visually, but expose its complete accessible label.

At 1440×900 target: header 48–64px, title strip 40–56px, central object occupies 45–62% of stage height and 25–40% of width, bottom controls 56–80px. Keep the object's silhouette legible against the art. The current reference uses a horizontal title index and cover foreground against scenic art. [3,4]

### 4.2 Shelf / all items

```text
┌──────────────────────────────────────────────────────────────────────┐
│ BRAND                       [ ALL ITEMS ]                [ Back ]    │
│                                                                      │
│         ║  ║  ║   ║ ║  ║     ╔══╗    ║  ║ ║ ║  ║  ║                 │
│         ║  ║  ║   ║ ║  ║     ║  ║    ║  ║ ║ ║  ║  ║                 │
│         ║  ║  ║   ║ ║  ║     ║  ║    ║  ║ ║ ║  ║  ║                 │
│         ║  ║  ║   ║ ║  ║     ║  ║    ║  ║ ║ ║  ║  ║                 │
│         ╚══╩══╩═══╩═╩══╩═════╚══╝════╩══╩═╩═╩══╩══╝                 │
│                                ↑                                     │
│                           selected item                              │
│                                                                      │
│ [ 01 ] ────────────────────────────●──────────────────────── [ 12 ] │
│                            Browse / Select                           │
└──────────────────────────────────────────────────────────────────────┘
```

Stage may show several spines simultaneously, each with authentic dimensions and distinct textures. Arrange standing books in one horizontal shelf for this implementation; do not confuse the redesigned site with the older stacked-book treatment. Preserve slot position when a book is extracted. Provide horizontal pan and discrete selection. Use a scrollable HTML title list as an equivalent and a fallback. A narrow screen shows fewer spines instead of shrinking them into illegibility.

### 4.3 Open reader

```text
┌──────────────────────────────────────────────────────────────────────┐
│ [ Back to item ]               TITLE                      [ Close × ]│
│                                                                      │
│                   ┌────────────────┬────────────────┐                │
│                   │ left page      │ right page     │                │
│                   │                │                │                │
│                   │ text / figure  │ text / figure  │                │
│                   │                │                │                │
│                   │      012       │      013       │                │
│                   └────────────────┴────────────────┘                │
│                                                                      │
│                [ ← ]         12–13 / 240         [ → ]               │
│                     Contents   Text view   [ Audio ]                 │
└──────────────────────────────────────────────────────────────────────┘
```

An optional page-turn canvas shows the physical page; the text view must be readable, selectable, zoomable and navigable. On narrow viewports use single page + native text flow, with pinch/zoom preserved. Avoid forcing users to read tiny canvas text. If preview rights are limited, show only licensed sample pages and label the limit.

### 4.4 Editorial detail and multimedia

```text
┌──────────────────────────────────────────────────────────────────────┐
│ [ ← Back ]                                          [ COLLECTION ]  │
│                                                                      │
│    3D object / cover               Item title                        │
│    sticky where useful             Creator / category / date        │
│                                    ───────────────                   │
│                                    Editorial summary                 │
│                                    [ Read / Preview ]                │
│                                    Further information               │
│                                                                      │
│ ──────────────────────────────────────────────────────────────────── │
│ [ FILMS / DIGITAL / AUDIO ]                                          │
│ Large editorial heading                                              │
│ Wide still / image                 Title + description + [ More ]  │
│ ──────────────────────────────────────────────────────────────────── │
│ About / updates / footer                                             │
└──────────────────────────────────────────────────────────────────────┘
```

Use a 5/7 or 6/6 split for desktop, with artwork left and copy right; on mobile place cover above title and body. Avoid a commerce-style card grid for multimedia: alternate expansive landscape frames and text blocks, with quiet mono metadata and direct controls. Use real video/audio controls when media exists; do not autoplay audio.

## 5. Motion system — choreograph a physical experience

All times are target values. Use a single scene timeline/state controller; do not let multiple libraries write the same transform. Scroll progress drives position; time-based tweens are for transitions that must complete independently. Prefer spring/damped motion for direct manipulation and deterministic tweens for page transitions.

| Interaction | Duration | Easing / behavior |
|---|---:|---|
| Text/button hover | 120–180ms | ease-out, rule or opacity |
| Focus indicator | immediate | never delay |
| Index selection | 220–360ms | smooth centering + active mark |
| Shelf hover / lift | 200–320ms | damped spring, no bounce |
| Shelf to featured | 750–1050ms | ease-in-out, coordinated camera |
| Featured item swap | 800–1100ms | sequenced object and scenery |
| Open hardcover | 850–1200ms | hinge rotation, stagger pages |
| Turn one page | 450–750ms | bend + physical hinge |
| Close and return | 700–1000ms | reverse coherent path |
| Detail panel | 300–500ms | fade + 12–24px translate |
| Lighting transition | 600–1000ms | lerp light intensity/color |
| Scroll-driven reveal | scrubbed | normalized progress, ~.18s damping |
| Reader reduced motion | 0–150ms | instant or short fade |

```css
@media (prefers-reduced-motion: reduce) {
  :root { --t-micro: 0ms; --t-ui: 100ms; --t-scene: 100ms; }
  html { scroll-behavior: auto; }
  .decorative-motion { animation: none !important; }
}
```

Reduced motion must also be implemented in the WebGL controller; CSS alone cannot stop a JS render loop. Stop decorative floating, parallax and page bending. A reduced-motion setting should preserve all navigation and reading features.

### 5.1 Initial load

1. Render semantic shell, title, controls and static poster immediately; reserve final scene dimensions to prevent layout shift.
2. Load the selected cover texture/model first; show a quiet loading label if needed, never an arbitrary fixed splash delay.
3. On readiness, crossfade poster to canvas over 220–350ms. Introduce object with a subtle 12–20px rise and opacity reveal (or no motion in reduced mode).
4. Bring in index and bottom actions over 150–220ms. They must remain functional even before optional scenery finishes loading.
5. Preload adjacent title assets after initial render. Fail to poster, not to blank canvas.

### 5.2 Featured item change — timeline

```text
progress     0%      20%      40%      60%      80%     100%
old object   ├────turn to spine────slide out────┤
new object                 ├────slide in────turn to front────┤
background          ├────────────crossfade───────────┤
index        ├──center active title───┤
text                     ├─old out─┤   ├──new text in──┤
light                 ├──────────interpolate────────────┤
```

At transition start, capture current transforms. For an outgoing object, rotate toward its spine (target yaw 0→±70–90°) and translate toward its shelf slot or screen edge. Incoming object emerges from the corresponding direction, then rotates to near-frontal view (yaw ±6–12°). Match perspective and shadows throughout. Blend scene art and lighting behind the objects; change text contrast with the incoming theme before text becomes fully visible. Do not abruptly swap textures while a visible old object is still onscreen.

Rapid input: retain latest requested index, interrupt and retarget safely from current sampled transforms; never queue many transitions. Keep visible title, object and actions synchronized. Disable only actions whose target is ambiguous during a brief transition, and preserve keyboard focus.

### 5.3 Shelf extraction and return

- Idle: objects stand in stable slots; no constant random rotation.
- Hover (mouse only): move forward 0.06–0.12 object widths along local depth and optionally lift 0.02–0.04 object heights. Highlight the corresponding DOM title. Pointer exit restores pose.
- Selection: slide out along depth, then turn, then reframe camera. The original slot remains identifiable. Use translation in 3D, not CSS scale as a fake zoom.
- Return: interpolate to original shelf transform and camera; only then settle neighboring items. User can select a new target mid-transition.
- Wheel/trackpad/drag: movement maps to shelf position, not one transition per wheel event. Snap to a nearby item after intentional settling; no continuous capture of vertical page scroll.

### 5.4 Scroll and parallax

Use native vertical scrolling for the document. Within a clearly bounded interactive stage, allow controlled horizontal browsing using horizontal gesture, explicit arrows or the index. If using an optional scroll-linked shelf sequence, allocate ~2–3 viewport heights and a sticky stage, release it at the section end, and always provide skip navigation. Do not hijack vertical wheel scrolling globally.

Target progress mapping for an optional scroll showcase:

| Local progress | Scene |
|---:|---|
| 0–.18 | Cover in featured pose; settle camera |
| .18–.42 | Rotate toward spine and reveal depth |
| .42–.67 | Move toward shelf slot |
| .67–.85 | Reframe to catalog composition |
| .85–1 | Release sticky stage to multimedia |

Use normalized scroll progress with a damped interpolation (frame-rate independent). Background parallax: 6–18px max, foreground pointer rotation: yaw ±4°, pitch ±2.5° max. Disable on coarse pointers, reduced motion and reader mode. Do not apply separate animation styles to every text line.

### 5.5 Opening the book / object

A hardcover consists of independent front board, spine, back board, page blocks and a page-turn mesh. Pivot the front cover at its spine, not its center. Move camera to reader position while the cover opens about 165–180° in its local hinge frame. Let paper settle after the cover, with 60–100ms stagger. Render inner pages on the proper side. Keep the book grounded in consistent lighting. Reader controls appear after the transition starts; allow close/cancel at any time.

Page turn: attach a segmented mesh to the binding edge, use a progress parameter 0..1 to rotate and bend the surface, render front/back content correctly, and update spread only when the turn commits. Shadow should travel with curl and soften at the end. Prevent mirrored glyphs, impossible intersections or invisible backfaces. Support next/previous, keyboard, touch swipe and direct page navigation. At boundary disable unavailable action. A canceled gesture returns to the current page. Avoid blank pages unless intentional content.

### 5.6 Interaction details

- Hover is enhancement, never prerequisite. Focus, keyboard and tap get equivalent features.
- Drag rotation optional: pointer capture after a 6–10px movement threshold; clamp yaw/pitch; release with damping and restore presentation pose. Do not block touch page scroll outside a dedicated drag target.
- Light control: switch between soft daylight, warm gallery and dusk presets; visible changes to key/fill intensity, color and exposure over 600–1000ms. Preserve text contrast. Remember the choice locally if desired.
- Sound: off by default. Audio preview is an explicit play action, includes pause, seek, duration, and transcript if available. Never fake unavailable audio.
- CTA: quiet text plus bracket/plus affordance, hover underline or slight icon shift (2–4px). No exaggerated button scaling.
- Page transitions: retain background continuity where practical, preserve URL/history and restore focus to trigger. Do not introduce a full-screen wipe unrelated to the object's movement.

## 6. 3D rendering specification

Recommended implementation: Next.js + React + TypeScript + Three.js / React Three Fiber + Drei. GSAP (or equivalent timeline) can orchestrate state transitions; ScrollTrigger optional for the bounded scroll scene. This is a proposed stack, not an assertion about the entire original implementation. Use WebGL with DOM/poster fallback. No backend required for static catalog preview; commerce and newsletter integrations are separate optional services.

### 6.1 Scene graph

```text
Scene
├── Environment (HDRI or soft procedural lighting)
├── KeyLight + FillLight + RimLight
├── CameraRig
│   └── PerspectiveCamera
├── ArtworkPlane / DOM ScenicBackground
├── ShelfGroup
│   ├── SlotAnchor[0..N]
│   └── BookGroup[id]
│       ├── FrontBoard (hinge pivot)
│       ├── BackBoard
│       ├── Spine
│       ├── LeftPageBlock / RightPageBlock
│       └── TurningPage (segmented, only active during flip)
└── GroundShadow / contact plane
```

Maintain stable book IDs and transforms across views. Use one canvas for the primary stage where practical. Use original GLB models or parametric geometry and cover textures; do not hotlink reference site models/art. A real object has front, back, spine and page edges, with thickness based on item metadata.

### 6.2 Geometry, camera and materials (starting values)

| Property | Target |
|---|---|
| Book height | 1.0 world unit (normalized) |
| Width | .62–.78 units |
| Thickness | .045–.14 units, vary by title |
| Board overhang | .008–.016 units |
| Edge bevel | .003–.007 units, 2–3 segments |
| Camera FOV | 32–42° desktop, fit object per aspect ratio |
| Camera position | approximately (0, .15, 3.2) in featured mode; auto-fit |
| Camera near/far | .05 / 50 units |
| Cloth/paper roughness | .75–.95 |
| Cover roughness | .45–.8 depending on finish |
| Foil metallic | .55–.9 on a dedicated mask only |
| Page turn geometry | 32–64 segments along bending axis |
| Key/fill ratio | around 2.5:1, adjust per theme |

Use MeshStandardMaterial or MeshPhysicalMaterial. Provide UV mapping for front, spine and back separately; use subtle normal maps for linen grain and page-edge texture. Color maps in sRGB, data maps linear; correct texture orientations. Keep paper slightly warm, edges differentiated, covers non-plastic. Use ACES-like tone mapping or calibrated neutral tone mapping, avoid blown highlights. Contact shadows and soft key light should establish mass. Use restrained environment reflections on foil, not glossy plastic surfaces.

For page curvature, parameterize x as distance from binding and t as turn progress. An illustrative starting curve in hinge coordinates is `bend = curl * sin(pi * x / width) * sin(pi * t)`; combine it with hinge rotation and update normals. This is a prototype, not a physically exact paper simulation. Validate normals, bounds and page collision visually; use a simpler hinge flip on low-end devices.

### 6.3 Scene themes and backgrounds

Each item defines original artwork, focal point, dominant palette, text mode, light preset and optional scene audio. Art should respond conceptually to the cover but not compete with it. Use two background layers during crossfade; unload previous layer afterward. Prefer CSS/DOM images for full-bleed art unless it needs 3D depth. `object-fit: cover` plus per-item `object-position` handles crops. On mobile select a portrait-friendly crop. A plain color matching the artwork is a valid fallback.

## 7. Component contract

| Component | Responsibility |
|---|---|
| `EditorialShell` | Shared header, footer, theme vars, skip link, route state |
| `FeaturedStage` | Layered canvas, art, controls and layout |
| `TitleIndex` | Scrollable title rail, active state, keyboard navigation |
| `BookCanvas` | One scene, camera rig, lighting and rendering lifecycle |
| `BookModel` | Stable transforms, meshes, textures, hit target |
| `ShelfView` | Slot layout, scroll/drag/select, DOM alternative |
| `SceneBackdrop` | Art crossfade and readable theme |
| `SceneControls` | Previous/next, open, details, light, count |
| `ReaderView` | Open animation, page flip, contents and semantic text |
| `ItemDetail` | Editorial title, metadata, body, actions |
| `MediaSection` | Film/podcast/digital project presentations |
| `LightControl` | Presets, selection and persistence |
| `PosterFallback` | Static cover, same controls, no WebGL required |
| `Newsletter` | Validated form with real endpoint or explicitly disabled demo |

Header target: brand left; context/index center; navigation controls right. Keep tap hit area at least 44×44 CSS px even if label visually tiny. Buttons are native buttons; navigational destinations are anchors. Title index supports a roving tab index if implemented as a composite; otherwise use straightforward links/buttons with visible focus. Do not make WebGL meshes the only accessible controls.

## 8. State machine and data

```ts
type View = 'featured' | 'shelf' | 'opening' | 'reader' | 'closing' | 'detail' | 'media';
type LightPreset = 'daylight' | 'warm' | 'dusk';
interface Item {
  id: string;
  slug: string;
  title: string;
  creator: string;
  summary: string;
  cover: string;
  spine?: string;
  back?: string;
  model?: string;
  artwork?: string;
  artworkPosition?: string;
  width: number;
  height: number;
  thickness: number;
  theme: { background: string; foreground: string; muted: string; accent: string; light: LightPreset };
  pages?: { image?: string; text?: string; alt?: string }[];
  audioPreview?: string;
  detailHref?: string;
}
interface SceneState {
  view: View;
  selectedId: string;
  requestedId: string | null;
  hoveredId: string | null;
  pageIndex: number;
  light: LightPreset;
  reducedMotion: boolean;
  transitioning: boolean;
}
```

Treat `selectedId` as the committed visible object; `requestedId` as the latest desired target. Expose pending state without mislabeling the outgoing object. Events: `SELECT`, `SHOW_SHELF`, `OPEN`, `OPEN_COMPLETE`, `FLIP`, `CLOSE`, `CLOSE_COMPLETE`, `DETAIL`, `BACK`, `SET_LIGHT`, `ASSET_FAILED`, `REDUCED_MOTION_CHANGED`. `OPEN` with no pages should show available detail or disable with explanation. Page index clamps to preview bounds. Route synchronization occurs only on committed state changes. Abort stale asset requests and dispose orphan resources.

Example project tree:

```text
app/
  page.tsx
  catalog/page.tsx
  item/[slug]/page.tsx
  item/[slug]/read/page.tsx
  media/[slug]/page.tsx
components/
  editorial/  scene/  reader/  navigation/  accessibility/
lib/
  catalog.ts  scene-state.ts  motion.ts  themes.ts  asset-loader.ts
public/
  artwork/  covers/  models/  pages/  fonts/  media/
styles/
  tokens.css  globals.css
```

## 9. Responsive and accessibility requirements

| Width | Behavior |
|---|---|
| ≥ 1200px | Full cinematic stage, extended index, multi-item shelf, two-page reader |
| 768–1199px | Shorter title rail, tighter stage, reframe camera and fewer visible spines |
| 480–767px | Compact header, horizontal title rail with clear active item, object centered, bottom controls wrap, single-page reader if needed |
| < 480px | Full-width stage with safe-area padding, native scroll, simple single-page reader, poster option for low GPU capability |

- Verify 320, 390, 768, 1024, 1440 and 1920 CSS-pixel widths. No horizontal page overflow except intentional rails. Test portrait and landscape; support browser zoom to 200%.
- Respect `prefers-reduced-motion`, keyboard navigation, focus visibility and contrast. Provide a persistent 'Reduce motion' or 'Simple view' setting when useful.
- Tab order follows visual logic. Arrow keys navigate focused catalog/reader components, not the whole document. Home/End optional for index. Escape closes overlays. Dialogs trap focus only while modal and return focus to trigger on close.
- Include semantic headings, title list, image alternatives, full textual summaries, page numbers and accessible text reader. Announce committed title/page changes politely; no announcements on every pointer move.
- Canvas is decorative to assistive technology if equivalent HTML controls and content are present. Label interactive canvas regions if necessary. Avoid duplicate focusable controls.
- Never disable pinch zoom or use a custom cursor that hides the system cursor. Ensure touch targets have adequate spacing. Avoid content that requires dragging as the only interaction.

## 10. Performance and delivery

Target first-load critical assets ≤ 2 MB compressed (excluding deferred media); first selected scene model + textures ≤ 1.2 MB where feasible. Treat this as a budget, not a claim about the reference. Compress GLB with Meshopt/Draco as appropriate, textures with KTX2/Basis, art with AVIF/WebP and sensible fallback. Use 1024–2048 px cover textures selectively; defer high-res reader assets until needed.

- Dynamic import the 3D renderer client-side; render HTML shell and metadata server-side or statically. Preload initial poster and critical font, not every texture.
- Limit DPR (e.g. 1–1.75 desktop, 1–1.5 mobile) and adapt to sustained frame times. Aim for 60fps on capable devices, 30fps or simpler scene on constrained devices; no guarantee for all hardware.
- Render on demand when idle; request frames during active motion. Pause when offscreen or document hidden. Clean up GPU textures, geometry, event listeners and tweens.
- Use one shared scene, instantiate only nearby detailed books, atlas or simplify distant items. Avoid excessive shadow map updates. Keep postprocessing optional and inexpensive.
- Prefetch neighboring covers and current reader pages, not entire library. Handle missing assets, slow network and WebGL context loss; retain HTML navigation and poster fallback.
- Target p75 LCP ≤ 2.5s, INP ≤ 200ms, CLS ≤ .1 on representative production traffic. Measure in Lighthouse and real-device tests; distinguish simulated lab measurements from field data.
- Deploy to Vercel or comparable static hosting. For static export, ensure dynamic routes are pre-generated and asset paths work; optional server endpoints for transactions are not required for a demo.

## 11. Acceptance checklist

### Visual
- [ ] Interface feels like an exhibition/library, not a SaaS template.
- [ ] Full-bleed artwork and object have coherent palette and readable controls.
- [ ] Object has visible realistic spine, thickness, page edges, cover material and soft shadow.
- [ ] Title index, selected object, and controls agree at rest and after rapid navigation.
- [ ] Fonts and assets are licensed, project-owned or legitimate substitutes.

### Motion and behavior
- [ ] Shelf extraction rotates and translates from a stable slot; return restores pose.
- [ ] Switching titles coordinates outgoing object, incoming object, art and lighting without flashes.
- [ ] Open/close uses binding hinge; page turning is reversible and supports direct navigation.
- [ ] Lighting switch visibly changes scene, not just UI label.
- [ ] Repeated next/previous, interruption, back, escape and deep links behave predictably.
- [ ] Vertical page scroll remains native and releases any sticky stage.
- [ ] Reduced motion has equivalent functionality and no decorative movement.

### Reliability
- [ ] No WebGL or failed model still yields a functional static catalog and details.
- [ ] All links and controls work; no fake checkout, play button or newsletter submission.
- [ ] Keyboard-only and touch-only paths support all primary tasks; focus returns on close.
- [ ] 320px through 1920px layout and landscape modes tested.
- [ ] No persistent animation loop when idle or offscreen; GPU resources disposed.
- [ ] Test in current Chromium, Safari/iOS and Firefox where available. Record actual test coverage and any failures.

## 12. Implementation sequence for AI coding agents

1. Build semantic DOM shell, routes, responsive tokens and a small original catalog with 3–5 items. Implement static posters and complete navigation before 3D.
2. Add featured stage and title index; implement scene themes and background crossfade. Establish screenshot baselines at 1440×900 and 390×844.
3. Build one realistic parametric book or owned GLB; verify materials, correct UVs, lighting and camera fit. Add remaining objects and shelf layout.
4. Add a single transition controller for shelf extraction, featured switching and return. Test rapid input and cancellation before adding flourishes.
5. Implement opening, page turning, accessible reader, preview boundaries, details and light control. Add media section and footer.
6. Optimize assets, add reduced motion and context-loss fallback; test browser/device/input combinations. Refine visuals using direct side-by-side browser review with the reference.
7. Report implemented functionality, unimplemented optional features and test results. Never assert pixel-perfect equivalence without measuring screenshots and interactions.

Do not use a full-page screenshot as the implementation. Do not substitute decorative SVG cards for required working 3D states. Do not overengineer a custom physics engine if a controlled mesh deformation produces the required result.

## 13. Optional adaptation to PressBook / an editorial PR platform

If the project is a PR or publishing platform, reuse this visual language without forcing book metaphors into every functional screen. In the public showcase, model press kits, case studies, brand dossiers, annual reports and media collections as physical editorial objects. 'Open' reveals the story or report; 'Details' reveals campaign metrics, industry, media assets and contact actions; multimedia presents campaign films and podcasts. The shelf becomes a catalog filtered by industry or project. Keep an authenticated analytics/dashboard view conventional, accessible and efficient; reserve cinematic interactions for discovery and presentation. This adaptation is optional and does not alter the reference-focused core design.

## 14. Reference and provenance

Reviewed 8 December 2026. Current official page and documentation are the primary source for scope; contemporary coverage supplements visual and interaction descriptions. Measurements and recommended implementation are authored targets.

1. Stripe Press homepage: https://stripe.press/
2. Stripe Press official machine-readable guide (WebGL architecture description): https://stripe.press/llms.txt
3. UI Skills, November 26, 2026 capture and interaction notes: https://uiskills.design/websites/stripe-press
4. landing.love, recent visual/animation overview: https://www.landing.love/sites/stripe-press-2/
5. MadeByWho, November 17, 2026 redesign attribution and interaction overview: https://www.madebywho.com/projects/devin-jacoviello/stripe-press-3d-bookshelf/
6. Historical design context only (2021, not the current layout): https://yuinchien.com/p/stripe-press

End of DESIGN.md.
