"use strict";
globalThis.Trimify = globalThis.Trimify || {};
Trimify.Library = {
    isTrimKey(key) {
        return typeof key === "string" && /^(trimify:global:[A-Za-z0-9]{1,64}|trimify:playlist:[A-Za-z0-9]{1,64}:[A-Za-z0-9]{1,64})$/.test(key);
    },
    record(key, value) {
        if (!this.isTrimKey(key) || !value || typeof value !== "object") return null;
        const [,scope,first,second] = key.split(":");
        const trackId = scope === "global" ? first : second;
        const playlistId = scope === "playlist" ? first : null;
        if (value.scope !== scope || value.trackId !== trackId ||
            (value.playlistId ?? null) !== playlistId ||
            !Number.isSafeInteger(value.startMs) || !Number.isSafeInteger(value.endMs) ||
            value.startMs < 0 || value.endMs <= value.startMs) return null;
        return {key,scope,trackId,playlistId,startMs:value.startMs,endMs:value.endMs,
            title:typeof value.title === "string" && value.title.trim() ? value.title.trim() : "Unknown track",
            updatedAt:Number.isSafeInteger(value.updatedAt) ? value.updatedAt : 0};
    },
    async list(area = chrome.storage.local) {
        const data = await area.get(null), records = [];
        let invalid = 0;
        for (const [key,value] of Object.entries(data)) {
            if (!this.isTrimKey(key)) continue;
            const record = this.record(key,value);
            if (record) records.push(record); else invalid++;
        }
        records.sort((a,b)=>b.updatedAt-a.updatedAt || a.key.localeCompare(b.key));
        return {records,invalid};
    },
    filter(records,{query="",scope="all"}={}) {
        const q = query.trim().toLowerCase();
        return records.filter(r=>(scope==="all" || r.scope===scope) &&
            [r.title,r.trackId,r.playlistId || ""].some(v=>v.toLowerCase().includes(q)));
    },
    index(records) { return new Map(records.map(record=>[record.key,record])); },
    resolve(index,track,durationMs) {
        if (!track?.trackId || !Number.isSafeInteger(durationMs) || durationMs <= 0) return null;
        const keys = track.playlistId ? [`trimify:playlist:${track.playlistId}:${track.trackId}`,`trimify:global:${track.trackId}`] : [`trimify:global:${track.trackId}`];
        for (const key of keys) {
            const record = index.get(key);
            if (record && record.endMs <= durationMs) return record;
        }
        return null;
    },
    url(record) {
        if (!record || !this.isTrimKey(record.key)) throw new Error("Invalid trim key.");
        const [,scope,id] = record.key.split(":");
        return `https://open.spotify.com/${scope === "playlist" ? "playlist" : "track"}/${id}`;
    },
    async remove(record,area = chrome.storage.local) {
        if (!record || !this.isTrimKey(record.key)) throw new Error("Invalid trim key.");
        const data = await area.get(record.key);
        if (!Object.hasOwn(data,record.key)) return false;
        const current = this.record(record.key,data[record.key]);
        if (!current || JSON.stringify(current)!==JSON.stringify(record)) throw new Error("This trim changed. Refresh and try again.");
        await area.remove(record.key);
        return true;
    }
};
