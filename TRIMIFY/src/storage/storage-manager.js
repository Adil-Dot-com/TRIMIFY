"use strict";

globalThis.Trimify = globalThis.Trimify || {};

Trimify.Storage = {

    getKey(track, scope) {

        if (scope === "playlist") {

            if (!track.playlistId) {
                throw new Error("Playlist ID unavailable.");
            }

            return `trimify:playlist:${track.playlistId}:${track.trackId}`;
        }

        return `trimify:global:${track.trackId}`;
    },

    async saveTrim(track, scope, startMs, endMs) {

        if (
            !Number.isInteger(startMs) ||
            !Number.isInteger(endMs) ||
            startMs < 0 ||
            endMs <= startMs
        ) {
            throw new Error("Invalid trim timestamps.");
        }

        const key = this.getKey(track, scope);

        const trim = {
            trackId: track.trackId,
            title: track.title,
            playlistId: scope === "playlist"
                ? track.playlistId
                : null,
            scope: scope,
            startMs: startMs,
            endMs: endMs,
            updatedAt: Date.now()
        };

        await chrome.storage.local.set({
            [key]: trim
        });

        console.log("[Trimify] Trim saved:", trim);

        return trim;
    },

    async getTrim(track, scope) {

        const key = this.getKey(track, scope);

        const result = await chrome.storage.local.get(key);

        return result[key] || null;
    },

    async deleteTrim(track, scope) {

        const key = this.getKey(track, scope);

        await chrome.storage.local.remove(key);

        console.log("[Trimify] Trim deleted.");
    }

};

console.log("[Trimify] Storage module loaded.");