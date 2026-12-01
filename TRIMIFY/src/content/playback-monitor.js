"use strict";
// In-page control and heartbeat; no hidden tabs, no injected player internals.
(() => {
    const key="trimify:settings:liveAutoTrimEnabled", id="trimify-auto-control";
    if(document.getElementById(id))return;
    const host=document.createElement("div");host.id=id;
    const shadow=host.attachShadow({mode:"open"});
    const style=document.createElement("style");style.textContent=`
        :host{position:fixed;bottom:108px;right:20px;z-index:1000;font:12px Arial,sans-serif;color:#f4f8f5}
        .pill{display:flex;align-items:center;gap:8px;background:#18251e;border:1px solid #405046;border-radius:22px;padding:6px 9px;box-shadow:0 3px 14px #0007;max-width:280px}
        button{font:600 12px Arial,sans-serif;border:0;border-radius:16px;padding:7px 11px;background:#35423a;color:white;cursor:pointer;white-space:nowrap}
        button[aria-pressed=true]{background:#1ed760;color:#101512}button:focus-visible{outline:2px solid white;outline-offset:2px}button:disabled{opacity:.65;cursor:default}
        span{max-width:145px;overflow-wrap:anywhere;color:#b1c0b6;line-height:1.25}`;
    const pill=document.createElement("div");pill.className="pill";
    const button=document.createElement("button");button.type="button";button.disabled=true;button.textContent="Auto Trim: Off";button.setAttribute("aria-pressed","false");
    const status=document.createElement("span");status.textContent="Loading…";status.setAttribute("role","status");
    pill.append(button,status);shadow.append(style,pill);document.body.append(host);
    let enabled=false,busy=false,dead=false,timer;
    const messages={off:"Full songs",connect:"Connect via Trimify popup",waiting:"Waiting for Web Player audio",paused:"Paused",full:"Full song",trimmed:"Playing selected segment",seeking:"Seeking to start",advancing:"Advancing at end",monitoring:"Monitoring",restricted:"Playback action unavailable", "api-wait":"API unavailable; waiting", "command-stopped":"Stopped after command error"};
    function paint(){button.textContent=`Auto Trim: ${enabled?"On":"Off"}`;button.setAttribute("aria-pressed",String(enabled));}
    function invalid(){dead=true;clearInterval(timer);button.disabled=true;status.textContent="Extension reloaded. Refresh Spotify.";}
    function fail(e){if(!chrome.runtime?.id||/context invalidated/i.test(String(e)))invalid();else status.textContent="Connection unavailable. Retrying…";}
    async function tick(){
        if(dead||busy||!enabled)return;
        if(!chrome.runtime?.id){invalid();return;}
        if(document.querySelector("dialog.trimify-editor[open]")){status.textContent="Editing — automation paused";return;}
        busy=true;
        try{const reply=await chrome.runtime.sendMessage({action:"auto-trim-tick"});if(!reply?.ok)throw new Error(reply?.error||"Background unavailable");if((enabled||reply.data.status==="command-stopped")&&reply.data.status!=="busy")status.textContent=messages[reply.data.status]||"Monitoring";}
        catch(e){fail(e);}finally{busy=false;}
    }
    async function init(){try{enabled=(await chrome.storage.local.get(key))[key]===true;paint();button.disabled=false;status.textContent=enabled?"Monitoring":"Full songs";tick();}catch(e){fail(e);}}
    button.addEventListener("click",async()=>{if(dead)return;button.disabled=true;try{const next=!enabled;await chrome.storage.local.set({[key]:next});enabled=next;paint();status.textContent=enabled?"Monitoring":"Full songs";if(enabled)tick();}catch(e){fail(e);}finally{if(!dead)button.disabled=false;}});
    chrome.storage.onChanged.addListener((changes,area)=>{if(area==="local"&&Object.hasOwn(changes,key)){enabled=changes[key].newValue===true;paint();status.textContent=enabled?"Monitoring":"Full songs";}});
    timer=setInterval(()=>{if(!chrome.runtime?.id)invalid();else {if(!host.isConnected)document.body.append(host);tick();}},2500);init();
})();
