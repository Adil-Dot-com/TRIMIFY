"use strict";
// One controller per extension, driven by heartbeats from the Spotify page.
// Decisions use official playback snapshots; never trust a page-supplied track ID.
(() => {
    const key = "trimify:settings:liveAutoTrimEnabled";
    const runtimeKey = "trimify:auto:runtime:v1";
    const same = (a,b) => a && b && a.trackId===b.trackId && a.deviceId===b.deviceId &&
        a.context===b.context && a.durationMs===b.durationMs;
    const supported = s => s?.active === true && s.type === "track" && s.trackId && s.deviceId &&
        !s.restricted && /web player/i.test(s.device || "") && Number.isSafeInteger(s.durationMs) &&
        s.durationMs>0 && Number.isSafeInteger(s.progressMs) && s.progressMs>=0 && s.progressMs<=s.durationMs;
    const equalTrim = (a,b) => a && b && a.startMs===b.startMs && a.endMs===b.endMs && a.scope===b.scope;
    class AutoTrimController {
        constructor({player,auth,local,session,storage,resolver,clock=Date.now,pollMs=2500}) {
            Object.assign(this,{player,auth,local,session,storage,resolver,clock,pollMs});
            this.busy=false;
        }
        async enabled(){return (await this.local.get(key))[key]===true;}
        async save(runtime){await this.session.set({[runtimeKey]:runtime});}
        async step({audible=false,canControl=async()=>true}={}) {
            if(this.busy)return {status:"busy"};
            this.busy=true;
            try {
                if(!await this.enabled()){await this.session.remove(runtimeKey);return {status:"off"};}
                if(!(await this.auth.status()).connected)return {status:"connect"};
                if(!audible)return {status:"waiting"};
                const now=this.clock();
                let r=(await this.session.get(runtimeKey))[runtimeKey]||{};
                if(now<(r.nextPoll||0))return {status:r.status||"monitoring"};
                r.nextPoll=now+this.pollMs; r.status="monitoring"; await this.save(r);
                let state;
                try{state=await this.player.getState();}catch(error){
                    r.nextPoll=now+15000;r.status="api-wait";await this.save(r);return {status:r.status};
                }
                if(!supported(state)){
                    // Do not attempt to control a phone, desktop player, ad or episode.
                    if(!state?.active || state?.type!=="track")r.occurrence=null;
                    r.status="waiting";await this.save(r);return {status:r.status};
                }
                const prev=r.occurrence;
                // The API does not supply a unique playback occurrence ID. Recognize
                // same-track restarts only after an observed end/advance and reset.
                const restarted= same(prev,state) && (prev.advanced || prev.progressMs>=state.durationMs-8000) &&
                    state.progressMs<=8000 && prev.progressMs-state.progressMs>=3000;
                if(!same(prev,state)||restarted){r.occurrence={trackId:state.trackId,deviceId:state.deviceId,context:state.context,
                    durationMs:state.durationMs,progressMs:state.progressMs,startHandled:false,advanced:false};}
                const o=r.occurrence;
                o.progressMs=state.progressMs;
                if(!state.playing){r.status="paused";await this.save(r);return {status:r.status};}
                const trim=await this.resolver.resolve(state,{storage:this.storage});
                if(!trim){r.status="full";await this.save(r);return {status:r.status};}
                if(o.advanced){r.status="advancing";await this.save(r);return {status:r.status};}
                let action=null;
                // At a natural end, let Spotify perform the transition itself.
                if(trim.endMs<state.durationMs && state.progressMs>=trim.endMs) action="next";
                else if(!o.startHandled && state.progressMs<trim.startMs)action="seek";
                else o.startHandled=true;
                if(!action){r.status="trimmed";await this.save(r);return {status:r.status};}
                if(state.disallowed?.[action==="seek"?"seeking":"skipping_next"]){r.status="restricted";await this.save(r);return {status:r.status};}
                // Save intent before sending a command to prevent duplicates if the worker stops.
                if(action==="next")o.advanced=true;else o.startHandled=true;
                r.status=action==="next"?"advancing":"seeking";await this.save(r);
                try {
                    const result=await this.player.command(action,{trackId:state.trackId,deviceId:state.deviceId,positionMs:trim.startMs},async fresh=>{
                        if(!await this.enabled() || !await canControl() || !supported(fresh) || !same(state,fresh) || !fresh.playing)return false;
                        const latest=await this.resolver.resolve(fresh,{storage:this.storage});
                        return await this.enabled() && !fresh.disallowed?.[action==="seek"?"seeking":"skipping_next"] && equalTrim(trim,latest) && (action==="seek"?fresh.progressMs<trim.startMs:fresh.progressMs>=trim.endMs && trim.endMs<fresh.durationMs);
                    });
                    if(!result.accepted){if(action==="next")o.advanced=false;else o.startHandled=false;r.status="monitoring";}
                } catch(error) {
                    // An ambiguous write might have succeeded. Never retry it automatically.
                    r.status="command-stopped";await this.local.set({[key]:false});
                }
                await this.save(r);return {status:r.status};
            } finally{this.busy=false;}
        }
    }
    globalThis.TrimifyAutoTrim={AutoTrimController,key,runtimeKey};
    if(typeof module!=="undefined"&&module.exports)module.exports=globalThis.TrimifyAutoTrim;
})();
