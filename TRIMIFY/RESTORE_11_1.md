# Trimify v0.0.11.1 restoration overlay
This package combines the v0.0.10.2 loading fix, v0.0.11 branding and v0.0.11.1 Studio repair in that order. It restores the fallback editor, brand assets, preview service worker, matching manifest and matching regression tests. Studio-only branding CSS is intentionally not registered.

Back up F:\TRIMIFY first. Extract this ZIP directly over the existing project (do not delete other files or uninstall the extension). Run `node --test tests/*.test.js` from the root. Close Spotify tabs, reload the extension, verify version 0.0.11.1, and reopen Spotify. Reconnect if needed.

This is an overlay, not a standalone extension. All 94 automated tests passed against the earlier update archives merged with this overlay. Initial Phase 01–03 files already on your PC are required; actual Chrome/Spotify behavior is not verified by these tests.
