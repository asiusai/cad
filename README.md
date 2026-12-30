# CAD

`cad/` owns the current editable brepjs models.
Native PCB designs live in `kicad/`. Original FreeCAD references remain available in Git history.

Each project has one `model.ts` for geometry or `project.ts` for a parts-only assembly. Folder names define project names and URLs.
A project cannot contain other projects. Put shared part files beside its `model.ts`.
Designed parts use brepjs operations. Only PCBs and purchased components use imported geometry.
All generated outputs and caches belong under `cad/build/`.

```text
cad/
  src/                    Shared viewer, publishing, import, and verification code
    assets/               Shared Asius logos
  cam/rev-a/model.ts      Historical PCB revision
  cam/rev-b/model.ts      Current PCB revision
  harness-box/
    pcb/rev-a/model.ts
    case/model.ts
  usb-c/pcb/rev-a/model.ts
  usb-c/pcb/rev-b/model.ts
  usb-c/spacer/model.ts
  antenna/spacer/model.ts
  mount/model.ts
  noctua-nf-a4x10-5v-pwm/model.ts
  v0/model.ts             Asius v0 with Panda rev B, USB-C rev B, and the GNSS shield board
  v0/case.ts              Case bottom, case top, and diffuser parts
  harnesses/toyota-a/project.ts
  components/ul1007-26awg/part.ts
  build/
```

PCB revisions keep `geometry.ts`, `schematic.svg`, and `placement.svg` beside `model.ts`.
Purchased parts have their own folders. Assemblies import those models directly.
Do not add root PCB models when revision folders already contain them.

## Run

Run these commands from `cad/`:

```sh
bun install --frozen-lockfile --ignore-scripts
bunx playwright install chromium
bun run dev
bun run publish
bun run test
bun run kicad ../kicad/cam --history
bun run kicad ../kicad/harness-box --update
```

The development listener uses `127.0.0.1:8890`.
The public viewer is <https://cad.asius.ai/>.
The local development viewer is <https://john.tail086968.ts.net:8890/>. Pass each private address with `--origin`; repeat it for several.
The homepage shows cached model images, folder paths, search, and type icons. Project pages link back to it.
The homepage loads without the geometry kernel.
Cloudflare Pages builds `master` from `asiusai/cad`.
Build command: `bun src/cloudflare-build.ts`. Output directory: `build/site`.
Use Bun `1.4.4`, Node `24.15.0`, and `SKIP_DEPENDENCY_INSTALL=true`. Disable branch previews and PR comments.
Only the static CAD output is public. Ops and local development remain behind Tailscale.
The workstation runs `asius-cad-dev.service` with `build/dev` as its output.

Publishing bundles every discovered project and the shared runtime into `build/site/`.
Viewer, model, preview, and file URLs carry source revisions. Static responses use `Cache-Control: no-cache, must-revalidate`.
Shared model chunks and segmented gzip previews keep assets below the Pages 25 MiB limit. Preview segments load in parallel and retain the complete mesh. Builds reject oversized assets.
The publisher renders project thumbnails with Chromium and caches them under `build/thumbnail-cache/`.
Source changes refresh the viewer. Failed builds retain the last complete preview and show an error.
Heavy meshes use bounded tessellation and shared material draw calls.
The browser caches previews by source, viewer, and parameter revisions. Exact exports wait for the live CAD kernel.
The preview cache retains at most eight projects within a 128 MB budget.
Each open project retains up to three visited parameter settings, including their precise export geometry.
The worker bounds cached mesh data to 128 MB and builds new settings only when requested.
Large imported models receive default previews during publishing. Use `export const preview = true` for other expensive builds.
Display settings and the active sidebar tab persist in local storage. Each project remembers its selected file.
The Files tab previews schematics, placement maps, and source files. Image previews support wheel zoom, drag, pinch, and `F` to fit.
Other tabs show the 3D model. File downloads sit beside each filename in the sidebar.
Projects without geometry keep their drawing open and do not start a geometry worker.

## Harnesses and parts without geometry

`harnesses/` contains the harness assemblies. `components/` contains reusable `part.ts` definitions.
Parts with only metadata stay in assembly BOMs; they do not have standalone pages or project links.
Each `project.ts` exports a `Definition` from `src/document.ts`:

```ts
import type { Definition } from '../../src/document.ts'
import wire from '../../components/ul1007-26awg/part.ts'

export default {
  id: 'example-harness', name: 'Example harness', kind: 'harness',
  wiringStatus: 'incomplete',
  components: [{ part: wire, quantity: 0.3, note: 'Black wire' }],
} satisfies Definition
```

Nested quantities multiply. BOM rows retain their units. Add a `project` link only when a part has a model or useful documentation in a published project.
A part with `components` is a build step (for example `connector-toyota-a`). The flat BOM lists the parts inside it.
Publishing generates an SVG assembly overview when no `schematic.svg` exists.
All 44 harnesses have parts lists. 43 also include comma's reference wiring drawings, converted to `schematic.svg` without changing connections. Each definition records the pinned upstream source and original PDF checksum. The Files tab links to that source.
OBD-II has an assembly overview and is marked incomplete because its matching wiring diagram is missing. Reference drawings do not confirm a locally built harness or reconcile every Ops BOM line. Do not infer connections from quantities or wire colors.
Keep prices, stock, purchase records, and private notes outside this repository.

## Model API

```ts
export const kind = 'part'
import { init, defineParams, box } from 'brepjs'
import pcb from '../cam/rev-b/model.ts'

await init()
export const params = defineParams({
  thickness: { type: 'number', default: 2, min: 1, max: 5, unit: 'mm' },
})

export default function build(p = params.values) {
  return box(24, 20, p.thickness)
}

export function components() {
  return { pcb: pcb() }
}
```

The default function returns exported geometry. Optional `components()` returns inspection references, including nested groups.
Use `assembly()` from `src/assembly.ts` for exported assemblies with named visibility groups.
Assemblies own copies of their inputs. Release temporary shapes with `using`.
Raw brepjs shapes, fluent shapes, successful shape results, and asynchronous builds are supported.

Use camelCase parameter names. Expose useful design controls and keep construction dimensions in ordinary TypeScript constants.
Names are the default labels. An optional label replaces the name once.
Project kinds are `part`, `assembly`, `pcb`, or `component`.

All 3D-printed parts use `blackPlastic` from `src/materials.ts`, including cases, clips, mounts, spacers, and fixtures.
Apply the color to the printed part itself so assemblies and exports retain it.
Purchased components, metal parts, thermal pads, and cut diffuser sheets keep their own colors.

Use `item()` from `src/bom.ts` to identify repeated physical parts.
Copies, assembly instances, and placements preserve item identity.
The BOM counts physical instances, includes project links, and exports CSV.
Populated PCBs count as assemblies. Inspection references remain separate from exported parts.

## BOM and part IDs

An item ID is the Asius Ops part ID of the part. Ops IDs use letters, digits, dots, hyphens, and underscores.
Use the ID that Ops already has. A new part gets a new ID in the same style. A new PCB revision gets `<family>-rev-<x>`, for example `v0-usb-c-rev-b`.
`item()` marks a purchased or made part. It counts as one part, also when it has many solids (`dragon-q6a-8gb`).
`buildStep()` marks an assembly that is built from the items inside it, for example `v0-cam-road` or `v0-usb-c`. It must contain an assembly.
The flat BOM (viewer and CSV) lists the items inside build steps. `bomLevels()` gives the multi-level BOM: each build step with its direct items and steps, per unit of the step.
`bun src/bom-export.ts <project>[=<root>]...` prints the multi-level BOM as JSON. `<root>` names the top assembly of a model project, for example `v0=asius-v0`.
Shapes without an item and items with an invalid ID are problems. A sync does not take their lines.
Part identities, specifications, quantities, units, and assembly notes go here. Costs, suppliers, stock, and purchase notes do not.

`usb-c/spacer` and `fan-mount` export their designed parts and show their purchased mating components as inspection references.
`dragon-q6a` has one `factoryComponents` toggle for USB-A, Ethernet, NVMe, AUX, HDMI, RTC, and PoE.
Its default retains the saved Asius population. Other components stay fixed.
All screw drives are T6, with countersunk or domed heads. The M2 domed heads are 3.5 mm wide and 1.1 mm high. Threads are simplified.
Countersunk lengths include the head; domed lengths are measured under the head.
The fan mount shows three M2 × 4 mm countersunk screws as references; compute and V0 include them as physical BOM items.
V0 uses M2 × 6 mm domed screws for the cameras and the Panda side of the heatsink, and M2 × 10 mm domed screws for the four case holes and the two Dragon-side heatsink holes that fix the GNSS shield board to the compute module. The case has flat head seats and blind screw-tip clearance below the camera inserts.
Each camera has one M2 × 4 mm countersunk lens-fixing screw in the radial tapped hole of the holder barrel (`lens-mount` `setScrewHeight`, on the holder +Y side; the side is not verified). The tip touches the lens thread, so the head stands off the barrel.
In V0, each camera build step holds its PCB, flex, holder, lens, lens-fixing screw, and four M2 × 6 mm screws (two into the holder, two into the case).
The case build step (`fitCase` in `v0/case.ts`) holds the case parts, the diffusers, and the ten heat-set inserts. The case screws belong to the top assembly.
V0 is the shipping BOM: its steps are `v0-case` (shells `v0-case-bottom-rev-b`, `v0-case-top-rev-b`) and `v0-compute`.
The compute module holds the fan build step `v0-fan` (fan, clip, three screws, cable plug). The robotics module has no compute step.
Panda rev A contains a populated PCB and a separately fitted AS01508MS-SC14-WP speaker. Its source snapshot excludes LS1 to avoid counting the speaker twice; use `--keep-geometry` when refreshing its schematic.
USB-C rev A contains a populated PCB, 13 generic signal pins, and four Mill-Max 9022 ground pins. Signal pins use a simple straight envelope and are cut to fit. Pins have separate project links and BOM quantities. Its PCB snapshot excludes J3; use `--keep-geometry` when refreshing its schematic.
USB-C rev B has the same posts at the same J3 positions. Its export leaves out the J3 model: `bun run kicad ../kicad/usb-c --exclude J3`. The model moves the export into the rev A board datum, so compute uses one placement for both.
USB-C rev A is the build step `v0-usb-c`: the PCBA `v0-usb-c-pcba` with the soldered pins. Rev B is `v0-usb-c-rev-b` with `v0-usb-c-pcba-rev-b`. Both use the spacer `v0-usb-c-spacer`.
The GNSS antenna board (`antenna/rev-a`) is the build step `v0-gnss`: the PCBA `v0-antenna` (board and U.FL connector J1) and the Bat Wireless BWGNSCNX25-25W4 patch, soldered on by hand. The model splits the KiCad export: solids above the board top are the patch. Five printed spacers `v0-antenna-spacer` (`antenna/spacer`) hold the board above the Dragon (four 3.5 mm press-fit spacers at H1, H2, H4, H5 and one flat spacer at H6; H3 stays empty). Two M2 × 10 mm heatsink screws through H5 and H6 fix the board to the compute module.
The fan cable plug contains one Molex 51021-0400 housing and four 50079-8100 contacts. The housing uses the manufacturer STEP model; crimped contact details are simplified from the manufacturer drawing.

## KiCad revisions

`src/kicad.py` calls the native KiCad helper and preserves revision letters and historical Git sources.
Its pinned Python environment lives under `build/python`. It uses Open CASCADE directly and needs no separate modeling workspace.
Public exports include mechanical geometry, soldermask, silkscreen, exposed outer copper finishes, `schematic.svg`, and a Top/Bottom component placement map (`placement.svg`). Tracks, vias, inner copper, covered pads/zones, and buried copper faces are excluded. Exports do not modify native sources.
Board copper uses the native surface finish; ENIG lands appear gold. Component materials remain unchanged.
Soldermask and off-white silkscreen render as opaque coatings. The viewer adjusts camera clipping during navigation to resolve the thin PCB layers.
If KiCad exports intersecting void wires in a thin copper layer, the importer rebuilds that layer from the same contours and thickness. It counts overlapping voids once and checks validity and the envelope. Board bodies and purchased component models keep strict volume checks.
`--update` replaces an active draft, including explicitly pinned draft geometry.
Historical revisions remain immutable. `--refresh-details --ref <tag>` refreshes their rendering from the same native commit.
For saved assemblies with separate hand-fitted components, this refresh replaces only added surface details. It retains the original solids, placements, and component exclusions. Repeated refreshes do not accumulate layers.
`--keep-geometry` updates schematics, placement maps, and provenance while retaining an existing assembly snapshot.
`--placement-only` refreshes only `placement.svg` inside an existing revision folder without changing `geometry.ts`, `model.ts`, or `schematic.svg`.
`--exclude REF` leaves out the 3D model of a separately fitted part, for example a header that the model adds as separate pins. Repeat it for several parts. The snapshot records the excluded references.
Do not use it when the requested correction changes component placement.

Native schematic and PCB revision letters must match. A new revision letter requires an explicit user request.
The `compute` project owns V0’s complete compute assembly, including its thermal pad, spacers, fan mount, and screws.
The standalone module is flipped around X. V0 uses it unrotated in its installed placement.
Both use HAT rev B (`hat/rev-b`) and USB-C rev B (`usb-c/pcb/rev-b`). V0 adds the GNSS shield board (`antenna/rev-a`); `v0/case.ts` takes the shield values from `v0/antenna.ts` and the bottom-shell changes from `v0/bottom.ts`.
Cam1 and Cam23 retain their installed bends, gold contacts, and polarity marks for the V0 assembly.
Their default revision views show the manufactured flat boards.

## Verification and downloads

```sh
bun src/verify.ts screw build/fidelity/screw
```

The verifier builds current models, validates solids, and exports BREP files for native comparison.
Reports go under `build/fidelity/`. Historical source hashes identify the original geometry references in Git history.
Native PCB exporter tests: `uv run --project src --frozen python -m unittest discover -s src -p 'test_pcb_*.py'`.

STEP preserves analytic geometry. STL contains triangles. 3MF includes face colors.
STEP downloads currently omit colors. Downloads contain the default build result; visibility settings do not change them.
Geometric checks do not establish printed fit, connector operation, or hardware reliability.

## Media export

`bun src/export.ts v0 build/v0.glb` exports the current assembly, hierarchy, and face colors.
An optional third argument supplies parameter values as JSON.
The GLB records the source revision and uses millimeters. Inspection references are excluded.
Publishing includes `projects/v0/model.glb.gz` for independent storefront builds.
The storefront regenerates and optimizes its model during each build. Local builds use the sibling CAD checkout.
