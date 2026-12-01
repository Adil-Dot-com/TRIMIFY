"use strict";
importScripts("../utils/constants.js", "../auth/spotify-auth.js", "../player/spotify-player.js", "../storage/storage-manager.js", "../core/trim-resolver.js", "../core/auto-trim-controller.js");
// Content scripts can request Studio previews or a bounded automatic playback tick.
// Tokens and general playback commands remain inaccessible to content scripts.
let queue = Promise.resolve();
let autoQueued = false, autoController;
function automatic(){
    return autoController ||= new TrimifyAutoTrim.AutoTrimController({player:TrimifySpotifyPlayer,auth:TrimifyAuth,
        local:chrome.storage.local,session:chrome.storage.session,storage:Trimify.Storage,resolver:Trimify.Resolver});
}
async function autoTick(sender){
    const canControl=async()=>{
        try{return (await chrome.tabs.get(sender.tab.id)).audible===true;}catch{return false;}
    };
    return automatic().step({audible:await canControl(),canControl});
}
function studioSender(sender){
    try{return sender.id===chrome.runtime.id && sender.frameId===0 && Number.isInteger(sender.tab?.id) && new URL(sender.url).origin==="https://open.spotify.com";}catch{return false;}
}
async function studioPreview(args){
    if(!args||typeof args.trackId!=="string"||! /^[A-Za-z0-9]{1,64}$/.test(args.trackId)||!Number.isSafeInteger(args.positionMs)||args.positionMs<1)throw new Error("Invalid preview selection.");
    const state=await TrimifySpotifyPlayer.getState();
    if(!state.active||state.type!=="track"||state.trackId!==args.trackId)throw new Error("Play this exact song in Spotify first, then try preview again.");
    if(!state.deviceId||state.restricted||! /web player/i.test(state.device||""))throw new Error("Preview requires an active, controllable Spotify Web Player device.");
    if(!Number.isSafeInteger(state.durationMs)||args.positionMs>=state.durationMs)throw new Error("Preview timestamp is outside the current song.");
    return TrimifySpotifyPlayer.command("seek",{trackId:state.trackId,deviceId:state.deviceId,positionMs:args.positionMs});
}
chrome.runtime.onMessage.addListener((message,sender,respond)=>{
    const popup=sender.id===chrome.runtime.id&&sender.url===chrome.runtime.getURL("src/popup/popup.html");
    let action;
    if(message?.action==="auto-trim-tick"&&studioSender(sender)){
        if(autoQueued){respond({ok:true,data:{status:"busy"}});return false;}
        autoQueued=true;
        action=async()=>{try{return await autoTick(sender);}finally{autoQueued=false;}};
    }
    else if(message?.action==="studio-preview"&&studioSender(sender))action=()=>studioPreview(message.args);
    else if(popup){
        const actions={status:()=>TrimifyAuth.status(),connect:()=>TrimifyAuth.connect(),disconnect:async()=>{await chrome.storage.local.set({[TrimifyAutoTrim.key]:false});await chrome.storage.session.remove(TrimifyAutoTrim.runtimeKey);await TrimifyAuth.disconnect();return {connected:false};},playback:()=>TrimifySpotifyPlayer.getState(),seek:()=>TrimifySpotifyPlayer.command("seek",message.args),next:()=>TrimifySpotifyPlayer.command("next",message.args),previous:()=>TrimifySpotifyPlayer.command("previous",message.args),pause:()=>TrimifySpotifyPlayer.command("pause",message.args),resume:()=>TrimifySpotifyPlayer.command("resume",message.args)};
        if(Object.hasOwn(actions,message?.action))action=actions[message.action];
    }
    if(!action)return false;
    queue=queue.then(async()=>{try{respond({ok:true,data:await action()});}catch(error){respond({ok:false,error:error?.message||"Unexpected error."});}}).catch(()=>{});
    return true;
});

// Reset occurrence tracking on an explicit preference change, even if no tab is polling.
chrome.storage?.onChanged?.addListener((changes,area)=>{
    if(area==="local"&&Object.hasOwn(changes,TrimifyAutoTrim.key))
        queue=queue.then(()=>chrome.storage.session.remove(TrimifyAutoTrim.runtimeKey)).catch(()=>{});
});
