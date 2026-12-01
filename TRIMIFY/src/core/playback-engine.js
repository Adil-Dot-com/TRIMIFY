"use strict";
globalThis.Trimify = globalThis.Trimify || {};

// A player adapter must expose getState(), seek(ms), next().
// Each new playback occurrence needs a unique instanceId, even on repeat.
Trimify.PlaybackEngine = class {
    constructor({ player, storage, resolver = Trimify.Resolver, enabled = true }) {
        this.player = player;
        this.storage = storage;
        this.resolver = resolver;
        this.enabled = enabled;
        this.busy = false;
        this.instanceId = null;
        this.startHandled = false;
        this.advanced = false;
    }

    setEnabled(enabled) {
        this.enabled = Boolean(enabled);
    }

    async step() {
        if (!this.enabled || this.busy) return "idle";
        this.busy = true;
        try {
            const initial = await this.player.getState();
            if (!this.enabled || !initial?.track || initial.instanceId == null || initial.paused) return "idle";
            if (initial.instanceId !== this.instanceId) {
                this.instanceId = initial.instanceId;
                this.startHandled = false;
                this.advanced = false;
            }
            if (this.advanced) return "idle";
            const trim = await this.resolver.resolve(initial.track, { storage: this.storage, enabled: this.enabled });
            if (!trim) return "full";

            // Storage reads are asynchronous: avoid acting on an outdated track.
            const current = await this.player.getState();
            if (!this.enabled || !current || current.paused || current.instanceId !== initial.instanceId ||
                current.track?.trackId !== initial.track.trackId ||
                current.track?.playlistId !== initial.track.playlistId ||
                current.track?.durationMs !== initial.track.durationMs ||
                !Number.isFinite(current.positionMs) || current.positionMs < 0) return "idle";

            if (current.positionMs >= trim.endMs) {
                await this.player.next();
                this.advanced = true;
                return "next";
            }
            if (!this.startHandled) {
                if (current.positionMs < trim.startMs) {
                    await this.player.seek(trim.startMs);
                    this.startHandled = true;
                    return "seek";
                }
                this.startHandled = true;
            }
            return "playing";
        } finally {
            this.busy = false;
        }
    }
};
