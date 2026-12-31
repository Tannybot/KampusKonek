# SNSU students

The web app serves the checked-in GLBs directly. Regeneration is only needed to edit the character art.

## Rebuild

From the repository root, install the web dependencies with `npm ci`. The print sheet uses Node and the Sharp package installed with Next. Use a Python environment with NumPy and SciPy for the surfaces and animation curves. The original build used Python 3.13, NumPy 2.2.6 and SciPy 1.15.3.

```sh
python -m pip install numpy scipy
python tools/students/build.py
npm test
```

The exporter writes three files under `apps/web/public/students`. There is no Blender runtime dependency. Each student can be imported separately into a glTF editor or loaded with Three.js GLTFLoader. The web app uses the optional wardrobe library only for customized pieces and campus guides.

| File | Contents |
| --- | --- |
| male.glb | Short-sleeved shirt, piped pocket, trousers, lace-ups, lanyard and ID |
| female.glb | Piped blouse, striped tie, fitted skirt with inset pleats, pumps, lanyard and ID |
| wardrobe.glb | Named interchangeable mesh parts on the same bind skeleton. Only the selected pieces are attached at runtime. |

## Rig and materials

- `motion.py` defines the 20-joint hierarchy in metres, with Y up and the face toward +Z. `scene/student.ts` rotates the asset into controller space. All clips are in place. Idle, Walk, Run and Interact animate the whole body. TurnLeft and TurnRight provide the lean and gaze while the existing controller drives heading. Walk and Run share the same normalized contact phase.
- `head.py` defines face cross-sections and relief, sockets, eyelids, brow curves and tapered locks. The Eyes joint handles blinking and Tail handles ponytail follow-through.
- `tailor.py` defines garment sections, folds, pleats and fitted accessories. The shirt and its detailing share spine weights. The skirt interpolates between the thighs and knees, and the card hangs from Badge. Skin is trimmed under opaque garments. Preserve coverage when changing hem lengths.
- `mesh.py` builds indexed surfaces with smoothed seams, local UVs, normalized four-influence skin weights, vertex tints and PBR materials. UVs can overlap between independent pieces. A single painted body atlas would need a separate unwrap.
- `print.mjs` draws the eyes, mouth, green and yellow webbing and a fictional student ID. The curved chest patch and ID use the project's existing SNSU seal. The source photograph supplies garment references only. The characters have original faces and no personal information from the photograph is included.

## Review

Run the app and open [the character creator](http://localhost:3000/?view=walk#character). Check both profiles from the front, back and side, including at full stride, and use the expand button for the chest details. Verify the campus view at normal and low quality and the phone layout at 390 × 844. The browser suite covers saving, editing, movement and fallback to 2D.

The single front photograph leaves the back seams, exact fabric colors under neutral lighting and pleat depth open to interpretation. The crest is a texture on a fitted patch, with no individual thread geometry. The skirt and lanyard use skeletal motion. Before a close-up cinematic release, an artist can refine the hair tips, elbow and skirt weights, and shoe contact in a glTF editor. No external model is needed to play.
