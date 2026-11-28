# Kalbo’s Data Breach — The Compendium

Live compendium: https://kalvx.github.io/kalbos-data-breach/

Repository: https://github.com/kalvx/kalbos-data-breach

A standalone, static companion website by Kalvin W. / Kalvx. The game, streaming suite and Kalbo Experience are separate and are not modified by this project.

## Two ways to explore

- **Mindspace:** the actual workshop geometry from the game, adapted as a roofless interactive cutaway. Select its marked objects to open the reference chapters. Drag to look around; wheel to zoom.
- **Wiki:** searchable builds, abilities, enemies, equipment, achievements, routes, story, companions, controls and New Game+.

The Sound button starts/stops the supplied Mindspace score and workshop ambience. Audio starts off. Reduced-motion support pauses the workshop motion and model auto-rotation. The preview uses the supplied in-game attract footage, not a new story trailer.

Enemy and companion profiles show their 3D models directly below the descriptions. Model viewers load automatically as you scroll, with a limited number active at once. Supplied concept art is shown as small reference icons, keeping the in-game models prominent; the `PROFILE_ART` map in `content.mjs` accepts additional images. Nexus and Core have separate orb previews. Their real-body art and models remain inside the explicit story-spoiler disclosure.

## Edit your knowledge base

- `content.mjs`: edit the eight strategy builds, enemy tactics, expanded origin/lore, route explanations, companion descriptions and controller reference. Add your own tested strategies here.
- `data/game.json`: snapshot of all 14 protocols, 46 equipment records, six boss reward probabilities, 24 achievements, three trophy ranks and Aggregator upgrades. This is read by the site at runtime.
- `export-data.mjs`: regenerate that data from the **copied** game modules with `node export-data.mjs`. This does not read live saves or modify the game.
- `app.mjs`: wiki renderer, search, filters, audio, spoiler gate and view switch.
- `scene.mjs`: website-only camera, hotspots, workshop cutaway and inspectable models.
- `game/`: isolated geometry/data modules copied from Demo 1.0, with equipment data and 3D gear portraits verified against build 1.0.33. These are regular copies, not symlinks or live imports from another drive folder.
- `assets/`: supplied artwork, compressed game-preview video, music and ambience. Replace `game-preview.mp4` with your future trailer when ready.

Strategies are suggestions, not claims of an optimal or unbeatable build. Enemy attack numbers show raw damage/formulas. Equipment, shielding, encounter variants and NG+ can change the result. Do not describe all blue targets as mandatory: the outbound route is 65-second survival, eight banked blue orbs unlock Cache Charge, and the finale chase is damage-gated rather than time-gated.

## Spoilers

Nexus/Uplink and Core/Socket identities, the finale order and the planned ending are under Story’s explicit spoiler gate. Hidden spoiler text is excluded from normal search. The gate is a reading preference, not encryption: this is a public static site and the source contains the story. New original lore is companion framing; pending cinematics are identified as pending rather than advertised as completed game content.

## Preview on this PC

Double-click `Open Kalbo Compendium.vbs`, or run `node scripts/serve.mjs` from this folder, then open `http://127.0.0.1:47930`. The server is loopback-only and serves these files. It does not connect to game save APIs, cameras, microphones, local AI engines or the live suite. The website itself works on static hosting without this server.

## GitHub Pages

Published from the separate `kalvx/kalbos-data-breach` repository. Push updates to `main`; GitHub Pages automatically publishes that branch’s `/ (root)` folder. `.nojekyll` keeps the static modules intact. All asset paths are relative so the project works under a repository subpath. There are no keys, account services, backend dependencies or build packages to install.

The supplied download button points to the user’s Google Drive demo link; file sharing and download availability are controlled by that Drive file. GitHub Pages hosts only the compendium, not the large Windows installer.

## Rights and attribution

Original game identity, story, art, models and music belong to their respective creator/rights holders; this repository does not grant reuse rights to the game assets. Site/game creator credit: Kalvin W. / Kalvx. Three.js is included under the MIT License; its notice is at `game/vendor/three/LICENSE`. Display fonts are Barlow Condensed and DM Sans, loaded from Google Fonts with local system fallbacks.

Combat guide 1.0.28 includes lifesteal and optional Payload/finale counter mechanics. The public download is the complete Thanksgiving Demo setup, internal build 1.0.37, including both supplied finale cinematics. `data/releases.json` records the verified Drive file size and the matching local installer SHA-256. New and existing players use the same full installer; the wiki has no separate patch download.

Guide 1.0.33 uses the same createGearModel, gearStyle and gearPortrait modules as the current game for all 46 gear cards. They load only when near the viewport and share one renderer. Line icons remain as a fallback if 3D rendering is unavailable. Controller reference includes Aggregator quick call and Neural Architecture navigation.

Release 1.0.37 includes the current ring visuals and sounds, boss exhaust/aura scaling, and level-matched cinematic voice replacements with synchronized captions. The public Drive file size was verified as 1,085,152,557 bytes on 27 November 2026.
