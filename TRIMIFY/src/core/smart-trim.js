"use strict";
globalThis.Trimify = globalThis.Trimify || {};
Trimify.SmartTrim = {
    key: "trimify:settings:smartTrimEnabled",
    async getEnabled(area = chrome.storage.local) {
        return (await area.get(this.key))[this.key] === true;
    },
    async setEnabled(value, area = chrome.storage.local) {
        if (typeof value !== "boolean") throw new Error("Invalid Smart Trim preference.");
        await area.set({[this.key]:value});
    },
    async plan(track, {enabled, storage = Trimify.Storage} = {}) {
        if (!track?.trackId || !Number.isSafeInteger(track.durationMs) || track.durationMs <= 0 ||
            (track.type && track.type !== "track") || track.active === false) return null;
        const saved = await Trimify.Resolver.resolve(track,{storage});
        const trim = enabled === true ? saved : null;
        return {saved, startMs:trim?.startMs ?? 0, endMs:trim?.endMs ?? track.durationMs,
            scope:trim?.scope ?? "full", enabled:enabled === true};
    },
    labParams(track) {
        if (!track?.trackId || !/^[A-Za-z0-9]{1,64}$/.test(track.trackId) ||
            !Number.isSafeInteger(track.durationMs) || track.durationMs <= 0 || track.durationMs > 86400000 ||
            (track.type && track.type !== "track") || track.active === false) return null;
        const params = new URLSearchParams({trackId:track.trackId,durationMs:String(track.durationMs)});
        if (typeof track.playlistId === "string" && /^[A-Za-z0-9]{1,64}$/.test(track.playlistId)) params.set("playlistId",track.playlistId);
        return params.toString();
    },
    parseLabParams(query) {
        const params = new URLSearchParams(query);
        const track = {trackId:params.get("trackId"),playlistId:params.get("playlistId"),durationMs:Number(params.get("durationMs"))};
        if (!this.labParams(track)) return null;
        if (track.playlistId && !/^[A-Za-z0-9]{1,64}$/.test(track.playlistId)) return null;
        return track;
    }
};
