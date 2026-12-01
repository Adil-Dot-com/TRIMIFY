# TRIMIFY v0.0.11 — Branding and UI polish

## Install over working v0.0.10.2
Back up F:\TRIMIFY. Do not uninstall the extension. Extract this archive directly into F:\TRIMIFY and merge folders, replacing only supplied files. Verify manifest version 0.0.11. Reload in chrome://extensions/, close and reopen Spotify, and reconnect if needed. Existing local trim data is not migrated or modified.

PowerShell (adjust download path if necessary):

```powershell
$zip = "$HOME\Downloads\Trimify_Phase_11_Branding.zip"
Expand-Archive -LiteralPath $zip -DestinationPath "F:\TRIMIFY" -Force
Set-Location "F:\TRIMIFY"
(Get-Content .\manifest.json -Raw | ConvertFrom-Json).version
node --test tests/*.test.js
```

## Changes
- Original waveform-in-selection-brackets mark, local SVG master and transparent PNG icons at 16, 32, 48 and 128 px. Existing icon placeholders are replaced.
- Consistent green/dark palette, typography, compact popup shortcuts, dashboard and Playback Lab header branding, scoped Studio polish, focus styles and reduced-motion styling.
- New branding stylesheets loaded after existing CSS. The direct dashboard link remains intact.
- Manifest version and icons updated; no new permissions or external resources.
- Existing Studio loading test now expects release 0.0.11; five new branding checks.
- No executable application JavaScript changed. The editor's 0.0.10.2 build log is intentionally retained (editor build versus extension release). No storage schema, authentication, playback or editor logic changes.

## File map
Updated: manifest.json, src/popup/popup.html, src/popup/trim-library.html, src/popup/playback-lab.html, tests/studio-loading.test.js, assets/icons/icon16.png, icon48.png, icon128.png.
New: assets/icons/icon32.png, assets/icons/trimify.svg, src/popup/brand.css, src/ui/brand-studio.css, tests/branding.test.js, PHASE_11.md.

## QA
94/94 Node tests passed (89 existing tests and 5 new tests) on a baseline reconstructed from the earlier ZIP updates. Chromium mocked-DOM checks passed for popup render, dashboard search/filter, Playback Lab start/pause, Studio opening/edit/save/close. The storage interface was mocked using a QA fixture, not shipped. Browser navigation to local/extension URLs was blocked by the test environment, so the dashboard link is statically checked, not verified by real Chrome extension navigation. The connected sample popup measured 631 CSS px tall; some scrolling may still occur. No live Spotify testing performed. New UI remains subject to verification on your browser.

## Acceptance checklist
Toolbar icon shows; version correct; Spotify connection and manual controls work; dashboard opens from direct link; existing trims visible; Studio opens, saves and previews; Lab simulation works; all 94 Node tests pass. Automatic live segment playback remains disabled pending policy clarification. This is a branding milestone, not a release-ready implementation of automatic live trimming.
