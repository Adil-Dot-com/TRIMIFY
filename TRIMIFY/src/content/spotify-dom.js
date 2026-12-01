"use strict";

globalThis.Trimify = globalThis.Trimify || {};

Trimify.DOM = {

    getTrackRows() {
        return Array.from(
            document.querySelectorAll(
                '[data-testid="tracklist-row"]'
            )
        );
    },

    getPlaylistId() {
        const match = window.location.pathname.match(
            /\/playlist\/([a-zA-Z0-9]+)/
        );

        return match ? match[1] : null;
    },

    getTrackInfo(row) {
        const trackLink = row.querySelector(
            'a[href*="/track/"]'
        );

        if (!trackLink) {
            return null;
        }

        const match = trackLink.getAttribute("href").match(
            /\/track\/([a-zA-Z0-9]+)/
        );

        if (!match) {
            return null;
        }

        return {
            trackId: match[1],
            title: trackLink.textContent.trim() || "Unknown track",
            playlistId: this.getPlaylistId()
        };
    }

};

console.log("[Trimify] DOM module loaded.");
Trimify.DOM.getDurationSeconds = function (row) {

    const cell = row.lastElementChild;

    if (!cell) return null;

    const elements = [cell, ...cell.querySelectorAll("span, div")];

    for (const element of elements) {

        const text = element.textContent.trim();

        if (/^\d+:[0-5]\d(?::[0-5]\d)?$/.test(text)) {

            const parts = text.split(":").map(Number);

            return parts.reduce(
                (total, part) => total * 60 + part,
                0
            );
        }
    }

    return null;
};