"use strict";

globalThis.Trimify = globalThis.Trimify || {};

Trimify.Observer = {

    observer: null,
    scanTimer: null,
    lastUrl: window.location.href,
    navigationTimer: null,

    scan() {

        const rows = Trimify.DOM.getTrackRows();

        let added = 0;

        rows.forEach((row) => {

            if (Trimify.TrimButton.create(row)) {
                added++;
            }

        });

        if (added > 0) {

            console.log(
                `[Trimify] Added ${added} trim buttons.`
            );

        }
    },

    scheduleScan() {

        clearTimeout(this.scanTimer);

        this.scanTimer = setTimeout(() => {
            this.scan();
        }, 250);

    },

    start() {

        if (this.observer) {
            return;
        }

        this.observer = new MutationObserver(() => {
            this.scheduleScan();
        });

        this.observer.observe(document.body, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ["href"]
        });

        this.navigationTimer = setInterval(() => {

            if (window.location.href !== this.lastUrl) {

                this.lastUrl = window.location.href;
                this.scheduleScan();

            }

        }, 500);

        this.scan();

        console.log("[Trimify] DOM observer started.");
    },

    stop() {

        this.observer?.disconnect();

        clearTimeout(this.scanTimer);
        clearInterval(this.navigationTimer);

        this.observer = null;

    }

};