"use strict";
// Verified playback commands; optional internal guard for automatic actions.
globalThis.TrimifySpotifyPlayer = (() => {
    const base = "https://api.spotify.com/v1/me/player";
    const rateKey = "trimify:spotify:retryUntil";
    const operations = {
        seek: ["PUT", "seek", "seeking"],
        next: ["POST", "next", "skipping_next"],
        previous: ["POST", "previous", "skipping_prev"],
        pause: ["PUT", "pause", "pausing"],
        resume: ["PUT", "play", "resuming"]
    };
    async function request(url, method = "GET") {
        const until = (await chrome.storage.session.get(rateKey))[rateKey] || 0;
        if (Date.now() < until) throw new Error(`Spotify rate limit: try again in ${Math.ceil((until-Date.now())/1000)} seconds.`);
        const send = token => fetch(url, {method, headers: {Authorization: `Bearer ${token}`}, cache: "no-store"});
        let response = await send(await TrimifyAuth.accessToken());
        // Retry only an explicit authentication failure, never an ambiguous network failure.
        if (response.status === 401) response = await send(await TrimifyAuth.accessToken(true));
        if (response.status === 429) {
            const raw = response.headers.get("Retry-After");
            const seconds = raw && Number.isFinite(Number(raw)) ? Math.max(1, Number(raw)) : 30;
            await chrome.storage.session.set({[rateKey]: Date.now() + seconds * 1000});
            throw new Error(`Spotify rate limit or quota reached. Try again after ${Math.ceil(seconds)} seconds.`);
        }
        if (response.status === 403) throw new Error("Spotify denied access (403). Check permissions, Premium and device restrictions.");
        if (response.status === 404) throw new Error("Spotify could not find the active device. Refresh playback.");
        if (!response.ok) throw new Error(`Spotify request failed (${response.status}).`);
        return response;
    }
    async function getState() {
        const response = await request(base);
        if (response.status === 204) return {active:false};
        const data = await response.json();
        if (!data?.item) return {active:false};
        const item = data.item;
        const context = data.context?.uri || null;
        const disallowed = data.actions?.disallows || data.actions || {};
        return {active:true, trackId:item.type === "track" ? item.id : null,
            title:item.name || "Unknown title", artist:(item.artists || []).map(a=>a.name).join(", "),
            durationMs:item.duration_ms ?? null, progressMs:data.progress_ms ?? null,
            playing:Boolean(data.is_playing), context,
            playlistId:context?.startsWith("spotify:playlist:") ? context.split(":")[2] : null,
            device:data.device?.name || "Unknown device", deviceId:data.device?.id || null,
            restricted:Boolean(data.device?.is_restricted), type:item.type || "unknown",
            disallowed:Object.fromEntries(Object.values(operations).map(([, , flag])=>[flag, disallowed[flag] === true]))};
    }
    async function command(action, args, guard) {
        if (!Object.hasOwn(operations, action)) throw new Error("Unsupported playback command.");
        if (!args || typeof args.trackId !== "string" || !args.trackId || typeof args.deviceId !== "string" || !args.deviceId) throw new Error("Refresh playback before using controls.");
        const state = await getState();
        if (guard && !await guard(state)) return {accepted:false,message:"Playback changed; automatic command cancelled."};
        if (!state.active || state.type !== "track" || state.restricted || !state.deviceId) throw new Error("No controllable music track. Refresh playback.");
        if (state.trackId !== args.trackId || state.deviceId !== args.deviceId) throw new Error("Song or device changed. Refresh playback and try again.");
        const [method,path,flag] = operations[action];
        if (state.disallowed[flag]) throw new Error("Spotify does not allow this action right now.");
        if ((action === "pause" && !state.playing) || (action === "resume" && state.playing)) return {accepted:false, message:"Playback already in requested state."};
        const url = new URL(`${base}/${path}`);
        url.searchParams.set("device_id",state.deviceId);
        if (action === "seek") {
            if (!Number.isSafeInteger(args.positionMs) || !Number.isSafeInteger(state.durationMs) || args.positionMs < 1 || args.positionMs >= state.durationMs) throw new Error("Choose a timestamp within this song (greater than zero). ");
            url.searchParams.set("position_ms",String(args.positionMs));
        }
        await request(url.href,method);
        return {accepted:true,message:"Command accepted. Refresh to confirm playback."};
    }
    return {getState,command};
})();
