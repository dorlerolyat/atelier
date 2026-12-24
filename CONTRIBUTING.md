# Contributing

## Set up

```sh
npm install
npm run dev
```

Before opening a pull request, run:

```sh
npm run lint
npm run format
npm test
npm run build
npm run test:e2e
```

The browser tests need `npx playwright install chromium`, or set `CHROMIUM_PATH` to a Chromium you already have. Set `ALL_BROWSERS=1` to run them in Firefox and WebKit (Safari's engine) as well, after `npx playwright install firefox webkit`.

## Add a template

Templates are short lists of elements in `src/templates/`: `social.ts` (posts, stories, video), `print.ts` (posters, flyers, cards) and `slides.ts`. Add an entry to one of the lists and it shows up in the app.

```ts
{
  id: 'bake-sale',
  name: 'Bake sale',
  category: 'Social',
  width: 1080,
  height: 1080,
  unit: 'px',
  tags: ['school', 'cake', 'fundraiser'],
  pages: [
    {
      background: '#fff4e0',
      elements: [
        photo('ellipse', [290, 120, 500, 500], bowl('#fff4e0', '#ffffff', '#f2b880', ['#c2452d', '#f7d08a', '#5b8c5a'])),
        text('Bake sale', 'fraunces', [90, 660, 900], 150, '#5b2a1a', { fontWeight: 700, align: 'center' }),
        text('Friday at the school gate', 'dmSans', [90, 860, 900], 40, '#5b2a1a', { align: 'center' }),
      ],
    },
  ],
}
```

- Positions are in pixels from the top left of the page. Boxes are `[x, y, width, height]`; text is `[x, y, width]`, and its height follows from the words.
- `build.ts` has the building blocks: `text`, `shape`, `photo`, `line`, `icon` and `fade` (a gradient). Later elements are drawn on top of earlier ones.
- Use `photo` for anything people will replace with their own picture. `art.ts` has drawn scenes to fill it until then.
- Only use the font weights that ship with the app. `npm test` checks this.

What makes a good one: a clear idea, two fonts at most, words that sound like a real person wrote them, made-up names and `.example` addresses, and enough contrast to read as a small thumbnail. Please don't add photos, logos or anything you didn't make yourself.

## Rules of the house

- **Nothing may contact another site.** `npm run build` fails if the app contains an outside address.
- **Everything must work offline,** apart from the one-time background-removal download.
- **Saved designs must keep opening.** If you change the document format in `src/model/doc.ts`, raise `DOC_VERSION` and add a step to `src/model/migrate.ts`.
- New libraries and fonts need an open license. Run `npm run licenses` after adding one.

## Where things are

| Folder                         | What's in it                                                         |
| ------------------------------ | -------------------------------------------------------------------- |
| `src/model`                    | The document format and everything that works on it without a screen |
| `src/editor`                   | The canvas (Fabric.js), undo, snapping and the clipboard             |
| `src/panels`, `src/components` | The interface                                                        |
| `src/platform`                 | Storage, exports, imports and fonts                                  |
| `src/workers`                  | Background removal (ONNX Runtime)                                    |
| `e2e`                          | Browser tests, run against the real build                            |

The document in `src/editor/store.ts` is the source of truth. The canvas is redrawn from it, never the other way around.

By contributing, you agree that your work is shared under the project's [AGPL-3.0 license](LICENSE).
