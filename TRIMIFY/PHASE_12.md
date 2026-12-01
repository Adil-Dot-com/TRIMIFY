# TRIMIFY v0.0.12 — Live Auto Trim (experimental)

Install over the verified v0.0.11.1 consolidated restore, not the older 0.0.10.1 repair. Back up the project first. Merge the archive into F:\TRIMIFY, keeping earlier files. The ZIP contains an update, not a standalone extension.

1. In PowerShell: `Expand-Archive -LiteralPath "$HOME\Downloads\Trimify_Phase_12_AutoTrim.zip" -DestinationPath 'F:\TRIMIFY' -Force`
2. Check `(Get-Content .\manifest.json -Raw | ConvertFrom-Json).version` returns `0.0.12`.
3. Run `node --test tests/*.test.js` from the project root. Expected: 113 tests passing, assuming all previous test files are present.
4. Close all Spotify tabs, reload Trimify in chrome://extensions/, then reopen Spotify and reconnect via the popup (session credentials clear on reload/restart).
5. Save a trim such as 0:30–0:50 on a song longer than 1 minute. Enable **Auto Trim** in the small control at the lower right of Spotify, then start that song normally. Close the popup; no Playback Lab is needed. The engine polls approximately every 2.5 seconds while audio is detected, seeks to the saved start and advances after the saved end. Untrimmed songs play normally. Playlist-specific trims override global trims. Turn Auto Trim off on the Spotify page to stop further automatic commands.

## Design
- New `src/core/auto-trim-controller.js`: resolves actual saved trims, tracks occurrences, handles rate/backoff and deduplicates commands across worker restarts.
- New `src/content/playback-monitor.js`: persistent opt-in and in-page heartbeat. Stops when the extension context is invalidated; refresh Spotify to recover.
- Updated `src/background/service-worker.js`: only accepts automatic ticks from top-level Spotify pages; serializes manual and automatic actions. No tokens are returned to content scripts.
- Updated `src/player/spotify-player.js`: revalidates the current track, device, context, trim, permission and toggle before automatic writes. Existing manual controls remain.
- Original simulation toggle remains separate. Live Auto Trim starts OFF. No additional OAuth scopes or Chrome permissions. No audio is captured, downloaded or edited. No private Spotify endpoints or access-control bypasses.

## Known limitations
- The current Spotify tab must be audible and the API must report a controllable Web Player; browser audio detection and timer throttling may delay or prevent automation. Use one Spotify tab and the same Spotify account initially. The API does not identify a precise browser tab or unique track occurrence; repeat-one, consecutive duplicate songs and manual backward seeks near an end are best effort. Manual backward seeks after the initial automatic seek are not undone. Auto advances at trimmed end; full-length ends are left to Spotify. Audio may briefly play before the selected start or past the end due to polling/API latency; no sample-accurate or gapless guarantee.
- Automation pauses while the editor dialog is open. A command already sent cannot be recalled. On ambiguous command errors the switch turns off; inspect status and re-enable only after confirming playback. Rate-limited reads back off. Session authentication requires reconnect after browser restart/reload. Live operation is experimental; the provider's platform terms remain applicable and public distribution compatibility is unconfirmed.
- Verification: 113 Node tests on reconstructed earlier packages, plus a Chromium UI test with mocked Chrome APIs. Actual Spotify account/device behavior and the full local installation must be verified by the user.
