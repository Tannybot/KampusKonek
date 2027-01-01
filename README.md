# KampusKonek

**Explore. Discover. Connect. Belong.**

An interactive orientation game for Surigao del Norte State University Main Campus in Surigao City. Explore the supplied campus plan in 3D or 2D, find 33 mapped stops, meet seven virtual guides and complete five tours. The desktop and phone views use the same map, routes and directory.

[Character creator](docs/character.png) · [SNSU blouse and tie](docs/snsu-uniform.png) · [Phone styles](docs/style-mobile.png) · [Map](docs/campus-map.png) · [Walk](docs/desktop.png) · [Aerial](docs/aerial.png) · [Phone map](docs/mobile.png) · [Phone entrance](docs/mobile-entrance.png) · [Guide roster](docs/guides.png)

**Use the routes for virtual orientation only.** The plan gives relative placement. It lacks a scale, north arrow and verified door locations. Headings start at 0° toward the top of the image. Walking times describe the character in the simulation. Confirm physical access and current services with SNSU.

## Try it locally

Use Node 22.19 or later, npm, Python 3.11 or later and uv. In the repository root, install the pinned dependencies.

```powershell
npm ci
uv sync --locked
```

Start the API and leave that terminal open.

```powershell
uv run python -m api.dev
```

Start the web app in a second terminal.

```powershell
npm run dev
```

Open [Map](http://localhost:3000/?view=map), [Walk](http://localhost:3000/?view=walk), [Aerial](http://localhost:3000/?view=aerial), the [lightweight 2D view](http://localhost:3000/?view=2d), or the [editor](http://localhost:3000/admin). On this Windows workspace the Python environment is already installed. You can also start the API with `.\.venv\Scripts\python.exe -m api.dev` from the project root.

The [API docs](http://127.0.0.1:8000/docs) list the available endpoints. Locally, the API creates a SQLite database from the shared content on first launch. With the API offline the web app still uses the bundled directory and client-side A*.

The loopback development launcher generates a private editor token in `.local/admin-token.txt` unless you set `KAMPUS_ADMIN_TOKEN`. Keep this file private. A production API with no configured token rejects all editor requests. The editor manages the directory, guide dialogue, five student guide articles, mission names, badges and ordered stops. It can add and remove missions. Map geometry stays in the versioned trace. Publishing checks for a stale revision before writing. Refresh the explorer to load changes. Progress stays in the browser or app WebView on the device.

## Exploring campus

**Map** opens an angled 3D model of the campus. Drag to pan. Zoom with the wheel, a pinch or the plus and minus buttons. Select a labeled roof or search by name. **Show on map** frames a destination. **Navigate** displays the route from your current position. Use the play button or **Walk here** to start walking.

**Aerial** opens a perspective view. Drag horizontally to orbit or vertically to tilt. Use Shift and drag, the right mouse button or two fingers to pan. The compass realigns the camera with the supplied plan. Select **Fit campus** to reset the framing, or hide the labels for a clear view. Switching out of Walk pauses automatic movement and keeps the route.

**Meet the guides** shows all seven portraits in the order below. Select a portrait to see the [full sprite and introduction](docs/ace.png). Choose **Start the guide tour** to begin at the entrance with Ronie. Meet each guide in the simulation to earn the Campus crew badge.

| Guide | Meeting point |
| --- | --- |
| Shane | College Library |
| Ronie | Main entrance |
| Kenn | Electrical labs |
| Cloed | Canteen |
| Ace | Computer labs |
| Mj Luis | Central parking |
| Alexander | Registrar Office |

## Campus passport

Open [Passport](http://localhost:3000/#passport) or press **P**. On a phone, choose a mission to see its route. You can add a nickname with the pencil. [Desktop passport](docs/passport.png) · [Phone route](docs/passport-mobile.png) · [Stamp collection](docs/stamps.png)

1. Choose **Start mission** to walk automatically to the first missing stop. To follow a trail yourself, select the stop and choose **Navigate**.
2. Auto walk checks you in on arrival. When walking manually, tap a nearby marker or press **E**. Each check-in inks the matching part of your stamp and reveals a field note. You can visit stops in any order. Shared stops count toward every matching mission. Reading a destination from a distance leaves the visit unchecked.
3. Choose **Next** to walk to the following stop. You can leave at any time and use **Continue mission** to resume at your first missing stop.
4. Visiting all stops earns the route badge. Choose **Take stamp challenge** and drag the stamp onto your answer, tap a choice, or focus it and press **Enter**. If you miss, follow the hint or choose **Review stops** to read the field notes before trying again.
5. **My stamps** shows the dated collection. Select any stamp to revisit the mission.

The nickname, visits and stamps stay in the current browser or mobile WebView. Clearing site data removes them. Visits from earlier versions still count. Renaming a mission preserves its stamp. Changing its ordered stop list creates a new challenge. Custom missions use a question about their first stop.

## Your character

Choose **Male** or **Female** for the corresponding SNSU uniform. The expand button shows a close-up of the uniform. Drag to rotate, or use the arrows. The preview offers Idle, Walk, Run and Wave. Your personality sets your passport description and the pace of your idle motion.

**Style** changes hair, skin tone, build and accessories. The Outfit arrows also open the casual wardrobe, where fabric colors are editable. The school uniforms keep their SNSU colors. To return to the standard uniform and hairstyle, select the student again. The dice button shuffles style choices while keeping the student, personality, skin tone and build. The lightweight 2D view uses a portrait.

Select **Enter campus** to save. Your optional nickname appears on your passport. Reopen **Edit character** from Menu or Settings or [open the character screen directly](http://localhost:3000/?view=walk#character). Returning players keep their passport visits and stamps when they change their character. Your character and progress stay in the current browser or app WebView.

## First walk

Walk opens with a street view of the main entrance. Choose **Walk through the gate**, move, or drag the scene to bring the camera behind your character. Click or tap open ground in Walk or on the 2D map to walk there. Select a new spot to redirect, use the stop button, or take over with manual controls. To return, select **Main entrance** on the map or in search results and choose **Start at main entrance**.

Approach Ronie and press E, or select the guide marker and choose **Walk here**. Open the next stop to follow the tour. **Navigate** draws a route and the play control starts walking. Moving manually takes over. Visit Ronie, the right Student Center wing, Registrar Office, College Library and Medical Clinic to earn the Campus explorer badge.

Open **Menu → Campus plan** for the numbered plan. **Directory** lists places and student guide articles. Switch missions to explore student services, laboratories and the upper section of the plan.

| Action | Desktop | Touch |
| --- | --- | --- |
| Walk to a spot | Click the ground | Tap the ground |
| Move or run | Arrow keys or WASD, hold Shift to run | Drag the joystick or start in the open space around it. Hold footprints to run. |
| Look around | Drag or turn with J and L | Swipe the scene |
| Zoom or recenter | Scroll or R | Return to start in Settings |
| Interact | E or select a marker | Tap a marker or prompt |
| Campus plan, passport, directory | M, P, I | Menu or Passport |
| Search and settings | / and Escape (stops automatic walking first) | Top controls |

In browsers with standard gamepad support, move with the left stick and look with the right stick. Hold the right trigger to run. Press the bottom face button to interact with the closest stop.

The graphics setting controls detail and resolution. Automatic mode reduces them on small screens and after sustained slow frames. Opening the 2D URL bypasses Three.js and Rapier. If WebGL fails, the app switches to the SVG map. The 2D mode supports the same routes, missions, and discovery rules.

## Mobile

The Expo project has its own dependency lock so its React version matches the native runtime. The WebView uses the same responsive client and API as the browser. It needs a reachable web server.

The mobile package overrides PostCSS for Expo Metro and semver for React Native Worklets. These pins address npm advisories while keeping Expo 54. Recheck them when upgrading either parent package and verify both platform exports before removing them.

```powershell
npm --prefix apps/mobile ci
npm run mobile
```

Set `EXPO_PUBLIC_CAMPUS_URL` in `apps/mobile/.env` to the accessible web origin with no trailing slash. For a physical phone, use the computer's reachable LAN address or a hosted HTTPS origin. The development defaults target the Android emulator or iOS simulator. Set an HTTPS origin before making a release build. EAS profiles live in `apps/mobile/eas.json`. Set the application's own identifiers before distribution.

## Code and data

| Location | Responsibility |
| --- | --- |
| `packages/world/trace.mjs` | Source drawing in image pixels, navigation graph and virtual approaches |
| `packages/world/layout.json` | Generated world shared by 3D, the SVG map, collision checks and both routers |
| `packages/world/content.json` | Campus directory, NPC dialogue and missions |
| `packages/world/handbook.json` | Student guide articles, enrollment overview and sources |
| `packages/world/navigation.ts` | Obstacle checks, edge projection, A* and offline routes |
| `apps/web/scene` | React Three Fiber renderer, instanced landscaping, rigged students and animation |
| `apps/web/lib` | Zustand session, camera, keyboard, touch and Rapier collisions on the ground plane |
| `apps/web/components` | HUD, map, accessible dialogs and navigation |
| `apps/mobile` | NativeWind and Reanimated Expo shell with WebView recovery |
| `api` | FastAPI, SQLAlchemy, Pydantic, Alembic and NetworkX |

The two overview cameras share an instanced model drawn on demand. The roofs, landscaping, cars and surroundings are illustrative. The overview and walk models derive from the same trace. The campus uses repeated geometry, distance-based detail for plants, signs and trim, real-time shadows on high, a cached campus shadow map on low, and character contact shadows.

The [male](apps/web/public/students/male.glb) and [female](apps/web/public/students/female.glb) student GLBs contain indexed, skinned meshes with embedded textures and six motion clips each. The creator and walking scene share these assets. [Rebuilding and editing the students](tools/students/README.md) covers the rig, wardrobe, preview and visual review. The campus icons in `apps/web/components/Icons.tsx` share a 24-unit SVG grid. Use `PlaceIcon` with a directory ID for walking markers, overview labels and search results.

### Maintaining the campus plan

The [right-side aerial view](http://localhost:3000/?view=aerial&focus=right-side) looks from the main entrance corner toward Exit Gate 2 along Magallanes. [Preview the model](docs/right-side.png). **Fit campus** returns to the wide view.

The wall segments in `packages/world/site.ts` follow the traced outline. The front opening follows the entrance wings, and the side opening aligns with the Exit Gate 2 approach. Map, Aerial and Walk use `apps/web/scene/perimeter.ts` and `eastWing.ts` for the walls and right-hand buildings. The numbered plan and minimap use the same openings. The ground-floor footprints and campus walking limits are unchanged.

The placement of the curved roof and service wing is an interpretation of the supplied `Right Side.png`. Wall finishes, heights, hidden elevations and roof dimensions are estimates. Adjust the vertical dimensions in `apps/web/scene/site.ts` as measurements become available. The model does not assign an unconfirmed name or use to the wing.

Map, Aerial and Walk share the entrance model in `apps/web/scene/entrance.ts`. The campus plan sets the passage location and width. The façade heights and details are estimates from the supplied street view. The supplied SNSU seal appears on signs, characters and the interface. The web texture lives in `apps/web/public/snsu-seal.png`, with icon sizes in `apps/web/app` and native assets in `apps/mobile/assets`.

The original reference was a 411 × 614 pixel image supplied in the conversation. The drawing in `packages/world/trace.mjs` records the trace. Run `npm run map` after changing that file and commit the regenerated `layout.json` with it. A point at pixel `[x,y]` becomes `[(x-202)/4,(y-308)/4]` in the model. Positive x points right and positive z points down the plan. These are game units. Rectangles in the trace use left, top, right and bottom. The generated rectangles hold center x, center z, width and depth.

- The entrance approach is at pixel [202,605]. The player starts just inside at [202,595]. The two Student Center wings sit on opposite sides of the central obstruction. The three computer labs and Registrar Office face the next corridor.
- Striped parking occupies the center. The management and cash office row is to the left. Exit Gate 2 is on the slanted Magallanes side. The upper half contains the Canteen, College Library, clinic, Garage, labs and teaching blocks.
- The 93 rectangular sections subdivide the drawing for rendering and collision checks. They do not represent 93 separate buildings. Small or unreadable rooms have no individual directory listing. The style, signs, floor counts, trees and virtual guides are illustrative.
- The walking graph follows open areas in the plan. Its 33 location stops and seven guides sit at virtual approach points. The trace does not establish that a corridor, door or accessible entrance is open. Check entrances, dimensions, elevations and the route network with campus staff before using the model for physical directions.

The guide portraits in `apps/web/public/guides` use frames 1–6 and 8 of the supplied sheet. Ace keeps the computer lab stop's original ID (`bob`) so existing routes and saved visits still work. The roster order in `apps/web/lib/guides.ts` is independent of the tour route. The roof colors in `apps/web/scene/materials.ts` apply to all three 3D views.

The layout ID scopes progress on the device. Database row 3 holds the seven-guide content. Earlier rows remain intact. Custom edits to the older two-guide directory stay in row 2. Use a new ID, content row and Alembic revision for an incompatible map. The PostGIS migration indexes the rectangle outlines with SRID 0. Keep the migration snapshot independent of future layout changes.

### Orientation sources

The [university's archived handbook](https://snsu.edu.ph/wp-content/uploads/2019/03/studenthandbook2012.pdf) informs program examples, office functions and registration terminology. It predates the current university name. The [Philippine Information Agency](https://pia.gov.ph/news/surigao-norte-state-u-to-open-dinagat-islands-campus/) identifies the Surigao City main campus and extension campuses. The [CHED directory](https://heida.ched.gov.ph/hei-directory/16?page=6) supplies the main contact. Check [SNSU](https://snsu.edu.ph/) for the current intake, course offerings, requirements and deadlines. The [PSU map](https://psumap.vercel.app/) was an interaction reference only.

## Verification

Run browser tests with Chrome installed and both local servers running.

```powershell
npm run typecheck
npm --prefix apps/mobile run typecheck
npm test
uv run pytest -q
npm run test:browser
npm run build
```

The route suite checks every graph node against every destination and samples over 4,000 positions reachable by free movement. The optional editor test writes and restores a guide name, incrementing the revision twice. Run it only against a disposable local database with the generated development key.

```powershell
$env:TEST_LOCAL_EDITOR = "1"
npm run test:browser -- admin.spec.ts
Remove-Item Env:TEST_LOCAL_EDITOR
```

To verify native JavaScript exports, run `npx expo export --platform android` and `npx expo export --platform ios` inside `apps/mobile` with the desired web origin set. Exports alone do not install or sign apps.

## Hosting

- **PostgreSQL and PostGIS**. Give `.env` private URL-safe values following `.env.example`. Stop any existing local API first. Run `docker compose up --build` to start the database and API on port 8000. For Supabase, enable PostGIS, use a server-side `DATABASE_URL` and apply `uv run alembic upgrade head` before starting the service. The plan uses local coordinates with SRID 0.
- **API**. The root Dockerfile runs migrations and starts Uvicorn on the provided port. Set `DATABASE_URL` and `KAMPUS_ADMIN_TOKEN` on the API service only. For a public launch, put the editor behind institutional sign-in, use HTTPS, and configure access logging, rate limits and backups.
- **Web**. Build the Next.js workspace from `apps/web` with access to the repository root and `packages/world`. Set `API_URL` to the API origin before building. The same-origin route `/campus-api/*` proxies to that origin. The web service needs no database password or editor key.
- **Mobile**. Configure the hosted web origin and EAS project credentials. Test on actual iOS and Android devices, including a low-memory phone, before distribution.
