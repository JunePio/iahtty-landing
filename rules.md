\## Technical Stack \& Architecture Spec (HTWKR-style 3D Interactive Book)



\### 1. Package Versions \& Environment

\- Vite + React 18.3 + TypeScript (strict mode)

\- `three`, `@types/three`, `@react-three/fiber@^8.17.10`, `@react-three/drei@^9.117.3`, `maath`

\- `zustand` (book state store), `tailwindcss`, `lucide-react`

\- Static build target: Must run cleanly on GitHub Pages / Cloudflare Pages with zero backend dependencies. Configure relative `base` in `vite.config.ts`.



\### 2. 3D Book Core Mechanics (NO rigid flat-plane flipping)

\- \*\*SkinnedMesh Page Curling:\*\*

&#x20; - Build each sheet as a subdivided `BoxGeometry(PAGE\_WIDTH, PAGE\_HEIGHT, PAGE\_DEPTH, PAGE\_SEGMENTS, 2)` where `PAGE\_SEGMENTS = 30`.

&#x20; - Bind a horizontal chain of `Bone`s (`SkinnedMesh`) with computed `skinIndex` and `skinWeight` along the X-axis starting from the spine (`x = 0`).

&#x20; - Animate page flips inside `useFrame` using `maath/easing` (`easing.dampAngle`) with distinct curve weights:

&#x20;   - Spine curve (subtle resting arch near the gutter)

&#x20;   - Turning curve (`Math.sin(turningTime \* Math.PI)` dynamic paper bend during flip)

&#x20;   - Fold curve (slight vertical twist at the outer corner)

\- \*\*Hardcover \& Stack Physics:\*\*

&#x20; - Front cover, back cover, and spine use slightly larger dimensions and higher roughness/matte material than inner pages.

&#x20; - Prevent Z-fighting by offsetting each sheet along the Z-axis dynamically based on `currentPage` and `opened` state.

&#x20; - Shift the entire book group's X-position smoothly when transitioning between Closed Cover (`x = 0`) and Open Spread (`x = PAGE\_WIDTH / 2`) so the visual center stays balanced.



\### 3. Crisp Typography \& Interaction Hybrid Strategy

\- \*\*DO NOT\*\* attach `@react-three/drei` `<Html transform>` directly onto bending `SkinnedMesh` pages.

\- \*\*High-DPI Procedural Page Textures:\*\*

&#x20; - Create a dedicated `src/utils/renderPageTexture.ts` module that renders each page's editorial layout (Korean `Noto Serif KR` / `Pretendard` fonts, warm paper background `#FAF7F2`, subtle paper grain noise, spine gutter shadow gradient, and vector graphics) onto an offscreen HTML5 `<canvas>` at high resolution (`1200 x 1680`), converted to `THREE.CanvasTexture` with `SRGBColorSpace` and `anisotropy = 16`.

&#x20; - Wait for `document.fonts.ready` before initial canvas texture generation so Korean webfonts never fall back to system fonts.

\- \*\*Interactive UI Separation:\*\*

&#x20; - Book page meshes handle visual storytelling and click-to-flip raycasting.

&#x20; - Interactive actions (external portfolio links, FAQ accordion, Contact inquiry form, Table of Contents) are triggered via clean floating contextual action pills that fade in ONLY when the current spread finishes flipping (`isFlipping === false`), opening a refined editorial slide-over drawer or modal.



\### 4. Camera, Lighting \& Audio Polish

\- \*\*Lighting:\*\* Soft warm studio `<Environment preset="studio" />` + one soft shadow-casting `directionalLight` + faint `ambientLight`. Background color smoothly interpolates per chapter spread.

\- \*\*Parallax:\*\* Subtle damped camera/book rotation following pointer coordinates (`easing.dampE`).

\- \*\*Audio:\*\* Synthesize a lightweight, realistic paper-turn whoosh/rustle using Web Audio API (filtered white noise envelope) with a mute/unmute toggle in the top HUD (muted until first user interaction).



\### 5. Responsive Fallback \& CLI Verification Rules

\- \*\*Mobile Fallback (`< 1024px`):\*\* Do NOT mount the R3F `<Canvas>`. Render a crisp 2D editorial swipeable card-book using the exact same `src/data/pages.ts` dataset.

\- \*\*2-Phase Execution:\*\*

&#x20; 1. First, scaffold the project and build ONLY the blank/numbered 3D SkinnedMesh book engine + flip controls + camera transitions. Run `npx tsc --noEmit \&\& npm run build` and verify zero errors.

&#x20; 2. Second, implement `renderPageTexture.ts`, all company content (`KR/EN`), contextual drawers (FAQ/Contact), and mobile fallback. Re-run `npx tsc --noEmit \&\& npm run build` to verify clean production build.

