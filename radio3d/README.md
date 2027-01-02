# Radio 3D

The radio in the Projects section. Its dial, buttons and display pick one of the projects; the CD plays a short synthesized loop, the floppy disk opens GitHub, and the flip phone scrolls to Contact.

## How it is made

1. **Models.** `model/*.sculta` are written for [Sculta](https://github.com/wrong-nebula/sculta), a text-based 3D modeler (MIT). `npm run models` turns them into `.glb` files.
2. **Preparation.** `siapkan_model.py` runs Blender as a Python module: it smooths the rounded edges, bakes soft contact shadows into `ao.webp`, and packs the meshes into `model.bin.gz`.
3. **Scene.** `src/` draws everything with [three.js](https://threejs.org) (MIT). `npm run build` bundles it into `assets/3d/radio3d.js`.

```
cd radio3d
npm install
npm run models     # only after changing a .sculta file
npm run prepare3d  # only after changing a .sculta file (needs: pip install bpy numpy pillow)
npm run build
```

## Adding a project

The stations come from the project cards in `index.html`. Give a card these attributes and it appears on the dial:

```html
<article id="p-example" class="show-card" data-gallery
  data-station="96.0" data-short="Example" data-line="One sentence about the project.">
```

`data-station` is the frequency, between 88 and 108.

## Good to know

- The 3D files (about 540 KB compressed) are downloaded after the rest of the page and only when the section is close to the screen. Drawing stops when it is out of view.
- Without WebGL, with JavaScript modules blocked, or with data saver on, visitors see `poster.webp`; the station buttons still work.
- With "reduce motion" turned on, the grass stands still and the dial jumps straight to the station.
