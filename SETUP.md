# Huzaifa’s GitHub profile cards

The generated README and all 32 SVG files are ready to use. Copy this folder’s contents into your local checkout of `huzaifayaseen-bit/huzaifayaseen-bit`. Include `.github` and `.gitignore`. Keep your checkout’s existing `.git` directory. Review the changes before you publish them.

## Edit your profile

Edit `profile/config.json`. All personal copy, project URLs, tools, links and portrait settings live there. Running the renderer replaces `README.md` and the generated cards.

- Set `links.instagram` to your own handle, with or without `@`, or a full HTTPS profile URL. An empty value shows your public repositories in that spot.
- Check `links.email` before publishing. It appears in a public `mailto:` link.
- Use up to eight letters or digits for the pixel name. The log is displayed in the order you enter it. Its short hashes come from each message, independently of the repository’s Git history.
- Use up to 16 tool names and four projects, each with two or three tags and a brief description. Project icons can be `agents`, `store`, `art` or `city`.
- The original photo is a copy of your public GitHub avatar. The crop and outline are in source pixels. For a different portrait, put the photo in `profile/assets/`, change `photo.file`, and remove the old `crop` and `outline`. For a plain background, the renderer can use the top-left color. A transparent background also works.

## Build and preview

Use Node.js 24. Open a terminal at the root of the project and run these commands.

```sh
npm ci
npm run build
npm run preview
```

Open [the local preview](http://127.0.0.1:4173/). The **Light**, **Dark** and **Both** controls show the cards at up to 896 pixels of content width. Stop the server with Ctrl+C. After editing the configuration, run `npm run render` and refresh the page. For a standalone HTML copy that opens directly from disk, run `npm run preview -- --export` and open `profile/data/preview.html`.

## GitHub data and updates

- `npm run fetch` uses `GITHUB_TOKEN` from the environment. Without a token it exits successfully and leaves any existing cache untouched. The renderer uses matching cached data or labels the three example charts **Sample data**. Never paste a token into a file you commit.
- `npm run render` creates both color schemes from the local photo, bundled font package and cached data. `npm run check` parses and rasterizes the SVGs, checks the links and widths, and tests streaks, rounding, pagination and zero-activity cases.
- Commits, pull requests, issues and calendar totals cover 365 UTC dates through the fetch date. Current streaks allow an unfinished day. Equal longest streaks favor the latest run. Stars are stars received across owned public repositories. Repository and follower counts are snapshots. The language chart uses non-fork public repository bytes, grouping smaller languages and rounding to 100 tiles. Empty accounts get an empty grid.
- After you push, **Refresh profile cards** runs for source changes, daily at 03:23 UTC, and manually from GitHub Actions. It uses the built-in token. The workflow stages only the generated cards and README, then commits and pushes when they change. The branch needs to allow the workflow's write access. Generated card edits alone do not trigger a build.

JetBrains Mono is distributed under the SIL Open Font License in `profile/assets/JetBrains-Mono-LICENSE.txt`. Brand marks come from Simple Icons, with line drawings for missing marks. All SVG files are self-contained. Each image loops every 12 seconds and has a static reduced-motion state.
