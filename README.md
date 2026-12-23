# Offtrue

Opens a web page, measures it, and says what keeps it from being clear: contrast, type, line length, alignment, blanks, the main button, small targets, images, weight. The report says what, why, and what to do, in English or in French. No dependencies.

A wall that is not quite straight is out of true. You see it before you can say why.

![A web page with its problems framed and numbered, red for faults and blue for points to consider. A list beside it would say: 1, the introduction is too pale; 6, the main button is only an outline; 13, a paragraph starts five pixels too far to the right.](docs/report/1440x1420.jpg)

*An invented page, with mistakes in it on purpose. [Its whole report](docs/report/report.md), and [the same in French](docs/report-fr/report.md). [The same page, put right](examples/reading-room/corrected.html), has nothing to correct. [The demonstration page](demo/index.html) shows the three side by side.*

## Start in a minute

You need Node 22.4 or later, and Chrome, Edge, or Chromium. You probably have one of them already; Offtrue downloads nothing.

```sh
npx github:VahagBarseghian/offtrue https://example.com
```

It also opens a file or a built folder, without a server, and the server on your own desk, as in `localhost:3000`:

```sh
npx github:VahagBarseghian/offtrue dist/index.html --lang fr
```

You get a folder, `offtrue-report`, with `report.md` and a picture of each place where something is wrong, on a wide screen and on a phone. If a style sheet or an image did not load, the report says which. A short page takes about twenty seconds; a very long one takes a few minutes.

A line of the report looks like this:

> **The main button, “Reserve a table”, is only an outline**
>
> *Fault, main action.* An outline reads as the second choice. Fill it, and leave the outline to the lesser action.

## What it measures

| Check | It speaks when | Limit |
| --- | --- | --- |
| `contrast` | text is too pale for what is really behind it, pictures included | `contrast` 4.5, `contrastLarge` 3 |
| `type` | there are too many typefaces or sizes, sizes too close to tell apart, or text too small | `families` 2, `sizes` 8, `textMin` 12, `bodyMin` 16 |
| `lines` | lines are too long, too short, or too tight | `lineMax` 80, `lineMin` 40, `leadingMin` 1.3 |
| `headings` | the page has no H1 or several, a level is skipped, or a heading is empty | |
| `alignment` | something starts a few pixels off an edge that others share | `edge` 6 |
| `blanks` | one blank differs from its kind, a heading is closer to what precedes it, or there are too many different blanks | `blanks` 14 |
| `action` | the main button is an outline or is missing, too many compete, or one page has several names | |
| `targets` | something to press is too small and too close to another | `target` 24, `targetPhone` 44 |
| `images` | an image has no description, or a file name for one, is broken, too large, or too heavy | `imageKB` 400 |
| `weight` | the page sends too much | `pageKB` 3000 |
| `frame` | the page is wider than the screen, or lacks its language, title, or viewport | |

The limits for contrast and for targets come from the [Web Content Accessibility Guidelines 2.2](https://www.w3.org/TR/WCAG22/), level AA, and the 44 pixels from their level AAA. The others are ours. They come from the practice of a small studio, and you may disagree with them.

A **fault** stops someone from reading or using the page. A **point to consider** is a loss of care, or a choice of yours. Only faults end in failure, unless you say otherwise.

### How it reads contrast

Offtrue does not work out the background from the style sheet. It hides the letters, photographs what remains, and measures the text against those very pixels. Text over a picture or a gradient is therefore judged like any other. It scrolls through the whole page and judges each text at its best moment, so that something still fading in is not counted as pale.

## Set it

| Option | What it does | If left out |
| --- | --- | --- |
| `--lang` | `en` or `fr` | `en` |
| `--at` | the screens, for example `1280x800,390x844` | `1440x900,390x844` |
| `--out` | the folder for the report | `offtrue-report` |
| `--json` | also writes `report.json`, with every measure | no |
| `--fail-on` | `fault`, `advice`, or `never` | `fault` |
| `--wait` | milliseconds to give the page once it has loaded | `300` |
| `--no-pictures` | words only, and faster | |
| `--browser` | which browser to use, or set `OFFTRUE_BROWSER` | the first one found |
| `--config` | a file of settings | `offtrue.json`, if there is one |

A settings file changes limits, leaves out checks, and ignores parts of the page:

```json
{
  "limits": { "families": 3, "lineMax": 90 },
  "off": ["weight", "type.twins"],
  "ignore": [".advert", "#map"],
  "at": "1280x800,390x844"
}
```

The command ends with 0 when all is well, 1 when something is wrong, and 2 when it could not do its work.

## On every change

In GitHub Actions, the report appears in the summary of the run, and the pictures can be kept:

```yaml
- uses: actions/checkout@v7
- uses: VahagBarseghian/offtrue@v1.0.0
  with:
    pages: dist/index.html   # or several, separated by spaces or lines
- uses: actions/upload-artifact@v7
  if: always()
  with: { name: offtrue-report, path: offtrue-report }
```

The whole file is in [examples/ci](examples/ci/offtrue.yml). Elsewhere, the command and its exit code are enough.

## From a script

```js
import { check, markdown } from 'offtrue';

const result = await check(['https://example.com'], { sizes: [{ width: 1440, height: 900 }], pictures: false });
result.pages[0].screens[0].problems;  // [{ check: 'contrast', key: 'low', level: 'fault', data: { ratio: 2.48, … } }, …]
result.pages[0].screens[0].missing;   // what did not load
markdown(result, { lang: 'fr' });
```

## Limits

- It does not know whether a page is beautiful, or whether it is true. A page can pass every check and be dull.
- It reads one moment of the page. It does not click, log in, open menus, or look inside frames.
- A Chinese, Japanese, or Korean sign counts as two characters of a line. Alignment is read on the left edge, so text written from right to left is left out of it.
- It is not an accessibility audit. It finds some barriers, those that can be measured from the outside. A person who uses a screen reader will find others.
- A page that moves while you scroll is judged where Offtrue stops, so two runs can differ. Words that never rest long enough for a picture are counted as not readable. When it reports a contrast there, look at the picture before you correct anything.
- Text blended with what is behind it (`mix-blend-mode`) is counted, but not judged.
- “Main button” means a button or a link drawn as one, on the first screen. A page that only informs may not need one.
- We tested it with Chrome 159 on Windows. The code has paths for macOS and Linux, and the workflow of this repository runs on Linux.

## Privacy

The page is opened by your own browser, on your own computer, in a new profile that is deleted afterwards, also when you stop it with Ctrl-C. Nothing is sent to us or to anyone else. The page itself behaves as for any visitor: if it counts visits, it counts this one.

## Help

Questions and faults go in the [issues](https://github.com/VahagBarseghian/offtrue/issues). A check that is wrong about your page is a fault of ours: tell us. To change something, read [CONTRIBUTING.md](CONTRIBUTING.md).

[MIT](LICENSE), the pictures included. Made by [VisuAura](https://visuaura.com/).
