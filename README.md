# WoW leveling timeline

A single page that shows the level ranges of World of Warcraft zones and dungeons on one timeline: zones above the level axis, dungeons below, coloured by faction (Alliance, Horde, Contested).

**Live:** https://b0wter.github.io/wow-leveling-timeline/

Tap a zone or dungeon to mark it as *Want to go*, *Started*, *Completed* or *Blacklisted*. Marks are saved in your browser (localStorage), and **Copy share link** puts them into a link you can send to someone. Opening a shared link shows those marks without touching your own until you choose *Keep this*.

## Editing the data

All zones and dungeons live in [`data.js`](data.js): name, level range, faction, continent, location and (for dungeons) the Wowhead journal link. The page draws itself from that file, so there is nothing else to change. Wowhead links must point into its `/forever/` section; its Classic and retail pages for the same instance differ (`node test.js` checks this).

Each entry has an `id`. Saved marks and share links refer to these ids, so **never change or reuse an id**; give a new entry the next unused number.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | Page frame: toolbar, legend, level axis |
| `data.js` | Zones and dungeons |
| `app.js` | Draws the timeline, handles marks, saving and share links |
| `style.css` | All styling |
| `test.js` | Checks the data and the share-link format: `node test.js` |
| `dungeons.html`, `zones.html` | Older single-chart pages, kept but no longer linked or published |

No build step and no dependencies: open `index.html` in a browser.

## Publishing

Pushing a tag that starts with `v` (for example `v1.1.0`) runs the tests and publishes the site to GitHub Pages ([workflow](.github/workflows/pages.yml)).

## License

[MIT](LICENSE)
