# KampusKonek

**Explore. Discover. Connect. Belong.**

An interactive orientation game for Surigao del Norte State University Main Campus in Surigao City. Explore the supplied campus plan in 3D or 2D, find 33 mapped stops, meet two virtual guides and complete four tours. The desktop and phone views use the same map, routes and directory.

[Desktop view](docs/desktop.png) · [Campus map](docs/campus-map.png) · [Phone view](docs/mobile.png)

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

Open the [3D explorer](http://localhost:3000), the [lightweight 2D view](http://localhost:3000/?view=2d), or the [editor](http://localhost:3000/admin). On this Windows workspace the Python environment is already installed. You can also start the API with `.\.venv\Scripts\python.exe -m api.dev` from the project root.

The [API docs](http://127.0.0.1:8000/docs) list the available endpoints. Locally, the API creates a SQLite database from the shared content on first launch. With the API offline the web app still uses the bundled directory and client-side A*.

The loopback development launcher generates a private editor token in `.local/admin-token.txt` unless you set `KAMPUS_ADMIN_TOKEN`. Keep this file private. A production API with no configured token rejects all editor requests. The editor manages the directory, guide dialogue, five student guide articles, mission names, badges and ordered stops. It can add and remove missions. Map geometry stays in the versioned trace. Publishing checks for a stale revision before writing. Refresh the explorer to load changes. Progress stays in the browser or app WebView on the device.

## First walk

Start at the entrance between the two rows of numbered spaces. Approach Maya and press E, or select her marker and choose **Walk here**. Open the next stop to follow the tour. **Navigate** draws a route and the play control starts walking. Moving manually takes over. Visit Maya, the right Student Center wing, Registrar Office, College Library and Medical Clinic to earn the Campus explorer badge.

Open **Map** to select a numbered stop, zoom, drag the enlarged plan or fit the full site. **Directory** lists places and student guide articles. Switch missions to explore student services, laboratories and the upper section of the plan.

| Action | Desktop | Touch |
| --- | --- | --- |
| Move or run | WASD and Shift | Joystick and hold footprints |
| Look around | Drag, left and right arrows | Swipe the scene |
| Zoom or recenter | Scroll or R | Return to start in Settings |
| Interact | E or select a marker | Tap a marker or prompt |
| Map, missions, directory | M, P, I | Bottom menu |
| Search and settings | / and Escape | Top controls |

The graphics setting controls detail and resolution. Automatic mode reduces them on small screens and after sustained slow frames. Opening the 2D URL bypasses Three.js and Rapier. If WebGL fails, the app switches to the SVG map. The 2D mode supports the same routes, missions, and discovery rules.

## Mobile

The Expo project has its own dependency lock so its React version matches the native runtime. The WebView uses the same responsive client and API as the browser. It needs a reachable web server.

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

The procedural models and generated materials use no externally hosted model files. The prototype uses repeated geometry, merged character parts, distance-based detail for plants, signs and trim, real-time shadows on high, a cached campus shadow map on low, and character contact shadows. There is no Blender or Mixamo asset pack, baked lightmap, Draco or KTX2 export, or R2 upload in this version.

### Maintaining the campus plan

The original reference was a 411 × 614 pixel image supplied in the conversation. The drawing in `packages/world/trace.mjs` records the trace. Run `npm run map` after changing that file and commit the regenerated `layout.json` with it. A point at pixel `[x,y]` becomes `[(x-202)/4,(y-308)/4]` in the model. Positive x points right and positive z points down the plan. These are game units. Rectangles in the trace use left, top, right and bottom. The generated rectangles hold center x, center z, width and depth.

- The entrance approach is at pixel [202,605]. The player starts just inside at [202,595]. The two Student Center wings sit on opposite sides of the central obstruction. The three computer labs and Registrar Office face the next corridor.
- Striped parking occupies the center. The management and cash office row is to the left. Exit Gate 2 is on the slanted Magallanes side. The upper half contains the Canteen, College Library, clinic, Garage, labs and teaching blocks.
- The 93 rectangular sections subdivide the drawing for rendering and collision checks. They do not represent 93 separate buildings. Small or unreadable rooms have no individual directory listing. The style, signs, floor counts, trees and virtual guides are illustrative.
- The walking graph follows open areas in the plan. Its 33 location stops and two guides sit at virtual approach points. The trace does not establish that a corridor, door or accessible entrance is open. Check entrances, dimensions, elevations and the route network with campus staff before using the model for physical directions.

The layout ID scopes progress on the device. Database row 2 holds this plan's content and leaves the earlier preview row untouched. Use a new ID, content row and Alembic revision for an incompatible map. The PostGIS migration indexes the rectangle outlines with SRID 0. Keep the migration snapshot independent of future layout changes.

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
