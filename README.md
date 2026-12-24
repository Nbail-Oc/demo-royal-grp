# Royal Estate

The Today Royal Group project website opens on the Royal Estate aerial overview. Explore project clears the landing controls from the same framed image and activates the six building outlines.

## Run locally

```sh
npm ci
npm run dev
```

Open `http://localhost:3000/`. Run `npm run lint`, `npm run typecheck`, and `npm run build` to check the project. Use `npm run start` after building to serve the production build.

## Deploy

Import this repository into Vercel as a Next.js project with the repository root as its project directory. A clean checkout contains all runtime assets.

| Folder | Contents |
| --- | --- |
| `src/` | Landing page, explorer, residences, and project data |
| `public/media/` | Intro, aerial artwork, and Tower B and Outdoor Amenities transitions |
| `public/plans/` | Tower B and apartment SVGs, plus the furnished Type 2 view |
| `public/tour/` | Shared 360° viewer, room and amenity panoramas, and viewer fonts |
| `public/fonts/` | Landing display font |

The Type 2 apartment tour’s **Watch walkthrough** button plays `public/tour/walkthrough.mp4` with sound.

## Project media

| Asset | Configuration |
| --- | --- |
| Intro film | `public/media/intro_video.mp4` includes the web-optimized clip and its original audio. Set `ROYAL_ESTATE_INTRO_URL` before building to use a hosted MP4 instead. |
| Landing image | `public/media/overview.webp` is the calibrated aerial render from `frames.zip`. The intro dissolves to this still at the end of playback. |
| Intro poster | `public/media/royal-estate-poster.webp` is derived from the opening shot. Update it alongside the film if the opening changes. |
| Builder logo | `public/media/royal-crest.webp` uses the crest from the matching mark in the developer's [Belantara Phase II brochure](https://www.belantara.in/Brochure-Belantara-Phase2.pdf). Replace with the approved transparent master when provided. |
| Landing display type | The supplied Higuen OTF is at `public/fonts/higuen.otf`. A `public/fonts/higuen.woff2` build asset takes precedence. The title uses Cormorant Garamond if neither file is present. |

On the first visit in a browser tab, Profile (`public/media/profile.mp4`), Landmark (`public/media/landmark.mp4`) and Project intro play in order. The chapter buttons jump within the sequence. From the landing page, Profile, Landmark and Replay intro each play one film and hold its final frame until Replay or Back. During opening, the white frame opens to a centered 16:9 viewport. If the browser blocks sound-on playback, the intro starts muted and offers **Play with sound**. An absent file, a playback error, a delay longer than seven seconds, or **Skip intro** leads to the landing. Reloading the tab or enabling reduced motion opens the landing directly. **Replay intro** starts with sound.

The intro frame fits the entire video at desktop and mobile sizes. The landing and tower stills fill the frame, and the floor masks share the tower image’s crop.

## Tower B explorer

Select Tower B on the aerial image or in the tower picker to play its zoom transition. The other towers have overview outlines. Reduced motion and playback errors open the mapped Tower B still directly. If the still fails to decode, the overview stays available.

After the Tower B still is visible, hover a traced floor to see its number and clearly labelled demo availability. Click or tap a floor to open its residence explorer. The native floor picker supports keyboard and touch selection. Overview clears the selection and Home restores the landing controls.

| Supplied asset | Runtime location |
| --- | --- |
| `frames/overview.webp` | `public/media/overview.webp` |
| `tower-B-transition.mp4` | `public/media/tower-B-transition.mp4` |
| `frames/tower-B-final.webp` | `public/media/tower-B-final.webp` |
| `overview-towers.svg`, `tower-B-floors.svg` and `mapping.json` | `src/tower-b-mapping.json` contains the matching paths, viewBoxes and floor IDs used by the React SVG. |

The Tower B close-up uses the original traced masks for floors 7–45.

The Outdoor Amenities deck is one SVG hotspot. It plays the approach clip full-frame and opens the Garden Courtyard panorama. Pool & Clubhouse is available in the same viewer.

## Residence explorer

Open **Find a Home** in the main navigation, or choose a mapped floor in Tower B. The floor view opens with its original SVG identifier in the URL. **Tower view** returns to that floor on the building. On small screens the index follows the drawing. The drawing supports fit, zoom, scrolling and an expanded view.

### Published information

The supplied Tower B drawing identifies six positions, 01–06. They are published as reference layouts, independent of floor assignment. Bedroom counts follow the drawn bedrooms. The numbers 2,930, 1,365, 1,390, 1,770, 1,340 and 1,300 are transcribed drawing labels. Their area basis and units need confirmation. The dedicated two-bedroom plan matches position 06 by its 1,300 label and room arrangement.

The Tower B reference and the six apartment SVGs in `public/plans/` use the client PDF’s vector artwork. The furnished Type 2 WebP is an illustrative view. Click a room within it to open the matching panorama. **Back to isometric** restores the apartment view and its floor context.

### Updating inventory

Edit `src/data/residences.ts`. The layout catalogue and individually verified flats have distinct, stable identifiers. Add a flat to `verifiedFlats` only when its unit number, floor ID and layout association are confirmed. Supply dated availability, documented INR prices, charge line items, carpet area in square feet and facing when known. Omit unknown fields. Keep published IDs stable when updating a record. Rebuild and deploy after changes. The explorer uses this manually maintained source. The earlier tower-hover demo counts are independent of it.

Until a floor schedule is supplied, the explorer shows the reference drawing alongside its six layouts. The currently selected floor is navigation context. A confirmed assignment enables the floor's flat list. Floor-specific artwork should be verified before it is presented as that floor's drawing.

### Collections, sharing and financing

Saved and Compare use versioned browser-local keys, with up to five comparison selections. Shared links encode only public record IDs. Removed IDs are ignored in collections and explained on shared routes. Filter and sort preferences are carried in the explorer URL.

EMI estimates use reducing monthly balances and rounded monthly tenure. Defaults are editable illustrative assumptions in `src/components/residences/finance.ts`. A layout without a listed price starts with an empty price field. A comparison uses the same percentage down payment, interest rate and term across all included layouts. No financing inputs are added to shared URLs.
