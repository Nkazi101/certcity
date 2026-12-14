# CertCity 3D world

## Which people belong in the city?

Use the dressed people from `public/models/people/` in the city, depot and mission rooms on every device. The source files are `man.glb`, `woman.glb`, `hair.glb` and `motion.glb`. The route names Riley and Jules in the street layout describe pedestrian paths. The old street meshes with those names are retired.

`makePerson` in `lib/scene/actors.ts` creates the joints used for gestures and props. `People` in `lib/scene/people.ts` attaches a dressed body and drives it with those gestures and the animation clips. Keep the underlying block meshes hidden even while loading. They are an emergency fallback if the source rigs fail to load. Look for “Character assets unavailable” in the browser console if that happens.

The projected size determines the number of triangles in the body and hair. The city switches index buffers on the same rig. It keeps the character's build, skin, wardrobe and animation as the camera moves. If the optional `bodies.bin` is unavailable or incompatible, the browser can fit the source bodies itself.

## Rebuild derived files

- Run `npm run build:world` after changing the source meshes, hair, body fitting or clothing regions. Commit the generated files under `public/models/city-view/` with the change. The original models remain available for close views.
- Run `npm run build:missions` after changing mission pack registrations or summary metadata. `npm run check:city` checks the generated directory against the pack registry.

## Check a production export

Run `npm run build`, then serve the export from the repository root with `python3 -m http.server 48273 --directory out --bind 127.0.0.1`. In another terminal, install the browser once with `npx playwright install chromium` and run `npm run check:world`. Set `CERTCITY_URL` to use a different local server.

The browser check inspects active Three.js meshes at desktop and phone widths, exercises the weather and exploration controls, checks exam selection and opens three room routes. It also tests recovery from a truncated body file. Frame counts exclude shadow updates. Resource sizes are decoded bytes. Use the same viewport, time of day and movement for comparisons. Phone emulation uses the host GPU.

After a lighting or starting-view change, use `npm run check:world -- --posters` against the updated export. Review the ten WebP files under `public/brand/` and rebuild the export to pick them up.
