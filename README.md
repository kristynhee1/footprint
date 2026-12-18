# Brick Atlas

**Live site:** [https://kristynhee1.github.io/footprint/](https://kristynhee1.github.io/footprint/)

Turn your travel photos into a little brick-built world. Spin the globe, and every place you have visited grows its own landmark. Click it to open the album.

The globe has two looks: soft felt (the default) and LEGO-style bricks. Use the switch at the top right to change it. The choice is saved in your browser (`js/theme.js`).

## Run it on your computer

The site uses JavaScript modules, so opening `index.html` by double-clicking will not work. Start a tiny local server in this folder:

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000

## Put it online with GitHub Pages

1. Create a new **public** repository on github.com, for example `brick-atlas`.
2. Upload everything in this folder (keep the folder structure, with `index.html` at the top). Or from a terminal:
   ```bash
   git init && git add . && git commit -m "Brick Atlas"
   git branch -M main
   git remote add origin https://github.com/YOUR-NAME/brick-atlas.git
   git push -u origin main
   ```
3. In the repository: **Settings → Pages → Build and deployment → Deploy from a branch → `main` / `(root)` → Save**.
4. After a minute or two the site is at `https://YOUR-NAME.github.io/brick-atlas/`.

No build step, no API keys, no server.

## How the 3D brick world is decomposed

```
Brick            one coloured box / stud / cylinder      js/world/bricks.js
  └ Recipe       a function that stacks bricks           js/world/landmarks.js
Tile             one terrain brick at a lat/lon          js/world/terrain.js
  └ Planet       ~8,000 instanced tiles + scenery
Marker           landmark + baseplate for one place      js/world/globe.js
Globe            camera, lights, picking, flights
──────────────── the 3D world knows nothing about photos ────────────────
Place            { id, name, lat, lon, landmark, note }  js/data/store.js
Photo            { id, placeId, blob, thumb, caption }
Destinations     popular spots + offline city search     js/data/destinations.js
Import pipeline  EXIF GPS → nearest city → resize        js/photos.js
UI               album panel, lightbox, dialogs          js/ui/
main.js          connects the three layers
```

Data flows one way: **photos → places → `globe.setPlaces(places)`**. The globe only reports back "this place was clicked" or "this spot on the surface was clicked".

Performance ideas used here: tiles and scenery are *instanced* (one draw call per shape), and each landmark's bricks are *merged* into one mesh.

## Add your own landmark

1. In `js/world/landmarks.js`, add a recipe (units are small studs, `y` is the bottom of a brick, `+Z` is the front):
   ```js
   lighthouse(b) {
     b.studded(0, 0, 0, 5, 1, 5, '#a9aeae');
     for (let i = 0; i < 6; i++) b.cylinder(0, 1 + i * 1.5, 0, 1.2, 1.3, 1.5, i % 2 ? '#fff' : '#d9503f');
   },
   ```
2. In `js/data/destinations.js`, add a line: `['Porto','','PT',41.15,-8.61,'lighthouse'],`

Places without their own landmark get a small town with a flag.

## Where photos are stored

Photos, captions and notes are saved in **the visitor's own browser** (IndexedDB), so each visitor has a private globe and it does not sync between devices. Photos are never uploaded; only city-search text is sent to the public Open-Meteo place-name service. Clearing browser data deletes the local globe, so use **Download backup** now and then.

## Good to know

- Phones and chat apps often remove location data from photos (the iPhone photo picker can do this). The app then asks you to choose the place.
- HEIC photos open in Safari; other browsers need JPEG.
- Backups with hundreds of photos make large files.

## Possible next steps

Accounts and cloud sync (e.g. Supabase or Firebase, by replacing `js/data/store.js`), shareable read-only globes, a trip timeline, more landmarks.

## Credits

- [three.js](https://threejs.org) (MIT) and [exifr](https://github.com/MikeKovarik/exifr) (MIT), included in `vendor/`
- Land shapes: [Natural Earth](https://www.naturalearthdata.com) (public domain)
- City list: [GeoNames](https://www.geonames.org) (CC BY 4.0)
- Cities in China: [DataV.GeoAtlas](https://datav.aliyun.com/portal/school/atlas/area_selector) (data from Amap)

LEGO® is a trademark of the LEGO Group, which does not sponsor or endorse this project.
