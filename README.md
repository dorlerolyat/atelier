# Atelier

A free, open-source design tool that runs entirely in your browser. Make posts, posters, slides, cards and menus, and remove photo backgrounds, with no account and no uploads. Open it once and it keeps working without internet.

**[Open Atelier](https://dorlerolyat.github.io/atelier/)**

![Choosing a photo of a cat, removing its background, and giving it an orange one](docs/images/demo.gif)

## Why another design tool

There is no server. Atelier is a folder of files: your designs and photos are stored by your browser, on your device, and nothing is ever sent anywhere. The app's security policy blocks requests to any other site, and the tests check that none are made.

## What it does

- **Background removal on your device.** It downloads once (about 68 MB) and then works offline. Fix edges with an erase and restore brush, or bring the background back at any time.
- **25 templates** for social posts, stories, video thumbnails, print, business cards and slides, all fully editable.
- **Real PDFs.** Text stays selectable with its fonts embedded, sizes are exact, and print files can have bleed and crop marks. Also PNG, JPG and SVG.
- **The essentials:** text styles and effects, over 40 font families, photo frames, crop and filters, shapes, lines, gradients, groups, layers, snapping, multiple pages, and undo for everything.
- **QR codes, 2,212 searchable icons,** and a brand kit with your colors, fonts and logos.
- **Imports** PDF, Word, Markdown and text files. Saves designs as `.atelier` files you can back up or share.

![The editor with a template open](docs/images/editor.webp)

![The home screen with sizes, the background remover, saved designs and templates](docs/images/home.webp)

## Run it

You need Node 22 or newer.

```sh
npm install
npm run dev
```

The first run downloads the background-removal model (200 MB) and shrinks it for the browser. Set `SKIP_MODEL=1` to go without it.

## Host it

```sh
npm run build
```

Upload the `dist` folder to any static host, at the top of a domain or in any folder. It needs HTTPS, except on `localhost`.

If your host lets you set headers, send these two so background removal is fast from the first visit (`_headers` already does this on Cloudflare Pages and Netlify). Elsewhere it speeds up from the second visit.

```
Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Embedder-Policy: require-corp
```

## Good to know

- Tested in Chromium, Firefox and WebKit, the engine inside Safari.
- Background removal looks for one clear subject. If it keeps something next to it, rub that out with **Refine cutout**.
- It's made for a computer screen. Editing on a phone isn't supported yet.
- Browsers can delete stored data when a device runs very low on space, so use **Save a copy** for designs you care about.
- Background removal needs a few GB of free memory while it runs.

## Contributing

New templates are especially welcome. [CONTRIBUTING.md](CONTRIBUTING.md) shows how to add one.

## License

[AGPL-3.0](LICENSE). If you host a changed version for others, share your changes too. What you make with Atelier is yours. Bundled fonts, icons, libraries and the background-removal model keep their own licenses, listed in [THIRD_PARTY.md](THIRD_PARTY.md).

The cat in the demo is Chelsea, photographed by Stefan van der Walt (CC0).
