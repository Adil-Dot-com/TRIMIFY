"use strict";
const $=id=>document.getElementById(id);
const config=Trimify.SmartTrim.parseLabParams(location.search);
const first={...(config||{trackId:"demo",playlistId:"gym",durationMs:180000}),title:config?"Selected track simulation":"Example Song"};
const second={trackId:"synthetic-control-track",playlistId:null,durationMs:90000,title:"Second Song (untrimmed)"};
let player,engine,storage,busy=false,ready=false,enabled=false;
const fmt=ms=>`${Math.floor(ms/60000)}:${String(Math.floor(ms/1000)%60).padStart(2,"0")}`;
const log=text=>{$("log").textContent=(text+"\n"+$("log").textContent).slice(0,6000);};
function controls(){for(const id of ["enabled","reload","reset"])$(id).disabled=busy||(!ready&&id!=="reload");for(const id of ["play","pause","advance","next"])$(id).disabled=busy||!ready||!player?.getState();$("advance").disabled ||= Boolean(player?.paused);}
async function load(){
    ready=false;player?.pause();
    enabled=await Trimify.SmartTrim.getEnabled();$("enabled").checked=enabled;
    const saved=await Trimify.Resolver.resolve(first,{storage:config?Trimify.Storage:{async getTrim(t,scope){return scope==="playlist"?{startMs:60000,endMs:120000}:{startMs:30000,endMs:90000};}}});
    // Freeze the trim record for this run; never contact Spotify or retain tokens.
    storage={async getTrim(t,scope){return t.trackId===first.trackId&&t.playlistId===first.playlistId&&saved?.scope===scope?saved:null;}};
    $("source").textContent=config?"Using the saved trim for your selected playback snapshot.":"Using synthetic example timestamps (no active Spotify snapshot).";
    $("saved").textContent=saved?`Saved ${saved.scope} trim: ${fmt(saved.startMs)} – ${fmt(saved.endMs)}`:"No saved trim; full song will play.";
    reset();ready=true;await render();
}
function reset(){player=new Trimify.MockPlayer([first,second]);engine=new Trimify.PlaybackEngine({player,storage,enabled});$("log").textContent="Queue reset.";}
async function render(){const s=player.getState();if(!s){$("title").textContent="Queue complete";$("time").textContent="—";$("plan").textContent="Finished";$("progress").value=0;$("status").textContent="Reset queue to start again.";return;}const plan=await Trimify.SmartTrim.plan(s.track,{enabled,storage});$("title").textContent=s.track.title;$("plan").textContent=`${plan.scope.toUpperCase()} · ${fmt(plan.startMs)} – ${fmt(plan.endMs)}`;$("time").textContent=`${fmt(s.positionMs)} / ${fmt(s.track.durationMs)}`;$("progress").max=s.track.durationMs;$("progress").value=s.positionMs;$("status").textContent=s.paused?"Paused":"Playing (simulated)";}
async function step(){const result=await engine.step();if(result==="seek")log(`Engine seek → ${fmt(player.positionMs)}`);if(result==="next")log("Engine → next song");}
async function process(ms=0){await step();while(ms>0&&player.getState()&&!player.paused){const state=player.getState();const plan=await Trimify.SmartTrim.plan(state.track,{enabled,storage});const remaining=Math.max(0,plan.endMs-state.positionMs);const advance=Math.min(ms,remaining||ms,1000);player.tick(advance);ms-=advance;if(state.instanceId!==player.getState()?.instanceId)log("Natural track transition");await step();}await render();}
async function run(fn){if(busy)return;busy=true;controls();try{await fn();}catch(e){player?.pause();log(`ERROR: ${e.message}`);$("status").textContent="Simulation stopped. Reload saved settings to retry.";}finally{busy=false;controls();}}
$("reload").onclick=()=>run(load);$("reset").onclick=()=>run(async()=>{reset();await render();});$("play").onclick=()=>run(async()=>{player.play();await process();});$("pause").onclick=()=>run(async()=>{player.pause();await render();});$("advance").onclick=()=>run(()=>process(10000));$("next").onclick=()=>run(async()=>{player.next();log("Manual next song");await process();});
$("enabled").onchange=()=>run(async()=>{try{await Trimify.SmartTrim.setEnabled($("enabled").checked);enabled=$("enabled").checked;engine.setEnabled(enabled);await process();}finally{$("enabled").checked=enabled;}});
run(load);setInterval(()=>{if(ready&&!player.paused)run(()=>process(1000));},1000);
