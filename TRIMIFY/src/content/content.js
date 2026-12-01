"use strict";

/**
 * TRIMIFY
 * Main Content Script
 * Version: 0.0.2
 */

(function initializeTrimify() {

    console.log("[Trimify] Initializing...");

    try {

        Trimify.Observer.start();

        console.log(
            "[Trimify] Spotify Web Player detected."
        );

        console.log(
            "[Trimify] Initialized successfully."
        );

        console.log(
    "[Trimify] Version:",
    chrome.runtime.getManifest().version
);

    } catch (error) {

        console.error(
            "[Trimify] Initialization failed:",
            error
        );

    }

})();