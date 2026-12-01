"use strict";
// Runs only in the extension service worker. Never exposes tokens to web pages.
globalThis.TrimifyAuth = (() => {
    const config = TrimifyConfig;
    const base64url = bytes => btoa(String.fromCharCode(...bytes))
        .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    const random = () => base64url(crypto.getRandomValues(new Uint8Array(32)));
    async function read() {
        return (await chrome.storage.session.get(config.tokenKey))[config.tokenKey] || null;
    }
    async function disconnect() {
        await chrome.storage.session.remove(config.tokenKey);
    }
    async function exchange(params, previous = null) {
        const response = await fetch("https://accounts.spotify.com/api/token", {
            method: "POST",
            headers: {"Content-Type": "application/x-www-form-urlencoded"},
            body: new URLSearchParams({client_id: config.clientId, ...params}),
            cache: "no-store"
        });
        if (!response.ok) {
            if (previous && response.status === 400) {
                await disconnect();
                throw new Error("Spotify session expired. Connect again.");
            }
            throw new Error(`Spotify token request failed (${response.status}).`);
        }
        const data = await response.json();
        if (!data.access_token || !Number.isFinite(data.expires_in)) {
            throw new Error("Spotify returned an invalid token response.");
        }
        const granted = data.scope ?? previous?.scope ?? "";
        if (!config.scope.split(" ").every(scope => granted.split(/\s+/).includes(scope))) {
            await disconnect();
            throw new Error("Playback permissions missing. Connect Spotify and approve both permissions.");
        }
        const token = {
            scope: granted,
            accessToken: data.access_token,
            refreshToken: data.refresh_token || previous?.refreshToken || null,
            expiresAt: Date.now() + data.expires_in * 1000
        };
        await chrome.storage.session.set({[config.tokenKey]: token});
        return token.accessToken;
    }
    async function connect() {
        const redirect = chrome.identity.getRedirectURL(config.callbackPath);
        const expected = `https://${config.extensionId}.chromiumapp.org/${config.callbackPath}`;
        if (redirect !== expected) throw new Error(`Extension ID changed. Register this redirect URI and update constants.js: ${redirect}`);
        const verifier = random();
        const state = random();
        const challenge = base64url(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier))));
        const url = new URL("https://accounts.spotify.com/authorize");
        url.search = new URLSearchParams({client_id: config.clientId, response_type: "code", redirect_uri: redirect,
            scope: config.scope, show_dialog: "true", state, code_challenge_method: "S256", code_challenge: challenge}).toString();
        let result;
        try {
            result = await chrome.identity.launchWebAuthFlow({url: url.href, interactive: true});
        } catch {
            throw new Error("Spotify sign-in did not finish. Check the redirect URI and try again.");
        }
        if (!result) throw new Error("Spotify sign-in cancelled.");
        const callback = new URL(result);
        const target = new URL(redirect);
        if (callback.origin !== target.origin || callback.pathname !== target.pathname || callback.searchParams.get("state") !== state) {
            throw new Error("OAuth callback verification failed.");
        }
        if (callback.searchParams.has("error")) throw new Error("Spotify authorization was denied.");
        const code = callback.searchParams.get("code");
        if (!code) throw new Error("Spotify returned no authorization code.");
        await exchange({grant_type: "authorization_code", code, redirect_uri: redirect, code_verifier: verifier});
        return {connected: true};
    }
    async function accessToken(force = false) {
        const token = await read();
        if (!token) throw new Error("Connect Spotify first.");
        if (!force && token.expiresAt > Date.now() + 30000) return token.accessToken;
        if (!token.refreshToken) { await disconnect(); throw new Error("Spotify session expired. Connect again."); }
        return exchange({grant_type: "refresh_token", refresh_token: token.refreshToken}, token);
    }
    return {connect, disconnect, accessToken, status: async () => ({connected: Boolean(await read())})};
})();
