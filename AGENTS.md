# Working on Desktop Replay

Keep this a self-contained browser app. Open docs/index.html directly. Do not add external scripts, telemetry, remote fonts or network calls. Use textContent for scene data. Keep drafts local to the selected viewpoint. Only original or clearly MIT-compatible contributions belong here.

Run `node --test test/*.test.js` and `node tools/standalone.js`. Open the generated file, switch seats, edit, export and re-import. Describe the visible change and any untested behavior. Keep PRs focused.
