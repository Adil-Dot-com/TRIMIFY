"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
require("../src/core/trim-resolver.js");
require("../src/core/playback-engine.js");
require("../src/player/mock-player.js");
function setup() {
    const player = new Trimify.MockPlayer([{trackId:"a",playlistId:"p",durationMs:180000},{trackId:"b",playlistId:"p",durationMs:90000}]);
    const storage = { async getTrim(track, scope) { return track.trackId === "a" && scope === "playlist" ? {startMs:60000,endMs:120000} : null; } };
    const engine = new Trimify.PlaybackEngine({ player, storage });
    return {player,engine,storage};
}
test("seek then advance at end", async () => { const {player,engine}=setup(); player.play(); assert.equal(await engine.step(),"seek"); assert.equal(player.positionMs,60000); player.tick(59999); assert.equal(await engine.step(),"playing"); player.tick(1); assert.equal(await engine.step(),"next"); assert.equal(player.getState().track.trackId,"b"); assert.equal(await engine.step(),"full"); assert.deepEqual(player.actions,[{type:"seek",ms:60000},{type:"next"}]); });
test("paused does not seek or skip", async () => {const {player,engine}=setup(); assert.equal(await engine.step(),"idle"); assert.deepEqual(player.actions,[]);});
test("disabled does not seek", async () => {const {player,engine}=setup(); player.play(); engine.setEnabled(false); await engine.step(); assert.deepEqual(player.actions,[]);});
test("manual backward seek after start is respected", async () => {const {player,engine}=setup(); player.play(); await engine.step(); player.seek(15000); await engine.step(); assert.equal(player.positionMs,15000);});
test("manual forward seek beyond end advances", async () => {const {player,engine}=setup(); player.play(); player.seek(130000); assert.equal(await engine.step(),"next");});
test("concurrent steps do not duplicate actions", async () => {const {player,engine}=setup(); player.play(); await Promise.all([engine.step(),engine.step(),engine.step()]); assert.equal(player.actions.length,1);});
test("track change during storage read avoids stale seek", async () => {const {player,engine}=setup(); player.play(); engine.storage={async getTrim(){player.next();return {startMs:60000,endMs:120000};}}; assert.equal(await engine.step(),"idle"); assert.equal(player.actions.filter(a=>a.type==="seek").length,0);});
test("same song on new playback occurrence seeks again", async () => {const {player,engine}=setup(); player.tracks[1]={...player.tracks[0]}; player.play(); await engine.step(); player.next(); assert.equal(await engine.step(),"seek");});
test("untrimmed song advances naturally", async () => {const {player,engine}=setup(); player.next(); player.play(); assert.equal(await engine.step(),"full"); player.tick(90000); assert.equal(player.getState(),null); assert.equal(await engine.step(),"idle");});
