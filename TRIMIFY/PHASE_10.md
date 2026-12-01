# TRIMIFY v0.0.10 — Advanced Trim Editor

## Install
Back up F:\TRIMIFY. Extract this archive and merge its contents into the existing project root. Replace the four updated files; keep all other files, including the Phase 09 dashboard hotfix. Reload the extension in chrome://extensions/, refresh Spotify, and reconnect Spotify from the extension popup if needed. Do not uninstall; local saved preferences use the same keys.

## Files
- Updated: manifest.json, src/ui/trim-editor.js, src/background/service-worker.js, src/popup/popup.html.
- New: src/core/trim-editor-utils.js, src/ui/trim-studio.css, tests/trim-studio.test.js, PHASE_10.md.

## Verification
Run `node --test tests/*.test.js` from F:\TRIMIFY (84 tests expected, 18 new). Open a playlist, click scissors, drag both handles, enter 0:30 and 1:30 on a long enough song, and save. Switch scopes and verify independent trims and reopen after refresh. Invalid/reversed timestamps cannot be saved. Reset selects the full song; Remove saved trim deletes the record. Check the library link and saved indicators still work.

## Manual preview
First play the exact song in Spotify Web Player, then open its editor. Preview start sends a single seek request to the active Web Player; Preview end seeks five seconds before the end (or the start of the selection if shorter). It never starts/resumes/stops playback automatically. A paused track remains paused. Zero seconds maps to 1 ms because the existing manual adapter rejects zero. The service worker checks the sender, track identity, device and real duration before passing a seek to the existing adapter, which rechecks the track and device. The active device name must include “Web Player”; localized or renamed devices may not work. Reconnect if a session has expired. No new scopes or permissions. Automatic live trimming is not enabled. The timeline is a duration graphic, not a waveform or audio extraction.

## Testing and limitations
84 Node tests passed on a merged copy of the prior distributed updates. Chromium browser tests used the actual new editor scripts and CSS with simulated DOM metadata, storage and messaging; pointer dragging, manual inputs, saving, invalid values, scope switching, reopening, deleting and manual-preview intent passed. Real Spotify behavior, actual host styles, account authorization and live preview still require local verification. No changes to the storage schema or playback engine. Save before switching scopes; switching loads the other scope's saved values.
