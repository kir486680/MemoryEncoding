# Memory Encoding — Electrode Atlas

Interactive 3D viewer for the human single-neuron recordings in **DANDI:000469**.
Pick a patient, see their electrodes/neurons lit up inside a semi-transparent
MNI152 glass brain, and click any neuron to view its stimulus-aligned
raster + PSTH. 100% client-side (no server) — deployable to GitHub Pages.

## Run

```bash
cd app
npm install
npm run dev        # http://localhost:5173
```

Build a static bundle:

```bash
npm run build      # -> app/dist  (open dist/index.html or host anywhere)
npm run preview
```

## How the data is generated

The app reads JSON under `app/public/data/`, produced from the NWB files by two
scripts (run from the repo root, using the project venv):

```bash
../venv/bin/python prep/build_brain.py   # -> data/brain.json   (MNI152 mesh)
../venv/bin/python prep/build_data.py    # -> data/subjects.json + data/psth/*.json
```

- `brain.json` — glass-brain surface (marching cubes on the MNI152 template),
  vertices in MNI **mm**, so electrodes drop in at their true coordinates.
- `subjects.json` — light metadata for all 21 subjects/sessions: electrode MNI
  coords + per-neuron region/spike-count/SNR. Loaded upfront (~280 KB).
- `psth/<subject>_<session>.json` — per-neuron stimulus-aligned raster + binned
  PSTH. **Lazy-loaded** only for the selected session.

## Coordinate system

All coordinates are **MNI152, millimeters, RAS** (+x right, +y anterior,
+z superior). The brain mesh is in the same space, so anatomy and electrodes
are aligned. Neurons sharing one electrode-bundle coordinate are given a small
deterministic jitter so they're individually visible/clickable.

## Notes / extensibility

- `?select=<unitId>` URL param auto-selects a neuron on load (used by `verify.mjs`).
- The structure is ready for in-browser ML (TensorFlow.js / ONNX Runtime Web):
  the lazy PSTH files already contain per-trial spike data you can turn into
  feature matrices client-side. No backend required.

## Layout

```
app/
  src/
    App.jsx         # state, dropdowns, layout, lazy data loading
    Brain.jsx       # MNI152 glass-brain mesh
    Electrodes.jsx  # per-neuron instanced spheres (region-colored, jittered)
    PSTHPanel.jsx   # raster + PSTH canvas for the selected neuron
    coords.js       # MNI->world transform + jitter
    regions.js      # region color map / labels
  public/data/      # generated JSON (brain, subjects, psth/)
prep/               # python NWB -> JSON exporters
```
