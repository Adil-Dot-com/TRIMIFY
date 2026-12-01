"use strict";
globalThis.Trimify = globalThis.Trimify || {};

Trimify.MockPlayer = class {
    constructor(tracks) {
        this.tracks = tracks.map(track => ({ ...track }));
        this.index = 0;
        this.instanceId = 1;
        this.positionMs = 0;
        this.paused = true;
        this.actions = [];
    }

    getState() {
        const track = this.tracks[this.index];
        return track ? {
            track: { ...track }, instanceId: this.instanceId,
            positionMs: this.positionMs, paused: this.paused
        } : null;
    }

    play() { if (this.getState()) this.paused = false; }
    pause() { this.paused = true; }

    seek(ms) {
        const track = this.getState()?.track;
        if (!track || !Number.isFinite(ms)) throw new Error("Invalid seek");
        this.positionMs = Math.max(0, Math.min(ms, track.durationMs));
        this.actions.push({ type: "seek", ms: this.positionMs });
    }

    next() {
        this.actions.push({ type: "next" });
        this.advance();
    }

    advance() {
        this.index++;
        this.instanceId++;
        this.positionMs = 0;
        if (!this.tracks[this.index]) this.paused = true;
    }

    tick(ms) {
        if (!Number.isFinite(ms) || ms < 0) throw new Error("Invalid elapsed time");
        while (!this.paused && this.getState() && ms > 0) {
            const remaining = this.getState().track.durationMs - this.positionMs;
            if (ms < remaining) { this.positionMs += ms; return; }
            ms -= remaining;
            this.advance();
        }
    }
};
