"use strict";
globalThis.Trimify = globalThis.Trimify || {};

Trimify.Resolver = {
    isValid(trim, durationMs) {
        return Boolean(trim && Number.isSafeInteger(trim.startMs) &&
            Number.isSafeInteger(trim.endMs) && trim.startMs >= 0 &&
            trim.endMs > trim.startMs && trim.endMs <= durationMs);
    },

    async resolve(track, { storage = Trimify.Storage, enabled = true } = {}) {
        if (!enabled || !track?.trackId || !Number.isSafeInteger(track.durationMs) || track.durationMs <= 0) return null;
        if (!storage) throw new Error("Trim storage is unavailable.");
        const scopes = track.playlistId ? ["playlist", "global"] : ["global"];
        for (const scope of scopes) {
            const trim = await storage.getTrim(track, scope);
            if (this.isValid(trim, track.durationMs)) {
                return { startMs: trim.startMs, endMs: trim.endMs, scope };
            }
        }
        return null;
    }
};
