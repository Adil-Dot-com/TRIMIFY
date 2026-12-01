"use strict";
const $ = id => document.getElementById(id);
let busy = false, connected = false, snapshot = null;
let smartEnabled = false, settingsReady = false, planSequence = 0, settingsBusy = false;
const status = text => {$("status").textContent=text;};
const commands = {previous:"skipping_prev", next:"skipping_next", seek:"seeking"};
function buttons(){
    $("smartEnabled").disabled = !settingsReady || settingsBusy;
    $("openLab").disabled = !settingsReady || settingsBusy;
    $("connect").hidden=connected; $("connect").disabled=busy;
    $("account").hidden=!connected;
    $("refresh").disabled=busy||!connected; $("disconnect").disabled=busy||!connected;
    const control=connected&&!busy&&snapshot?.active&&snapshot.type==="track"&&snapshot.trackId&&snapshot.deviceId&&!snapshot.restricted;
    for(const [id,flag] of Object.entries(commands)) $(id).disabled=!control||snapshot?.disallowed?.[flag]===true;
    $("seek").disabled ||= !Number.isSafeInteger(snapshot?.durationMs)||snapshot.durationMs<=1000;
    $("seekSeconds").disabled=$("seek").disabled;
    $("toggle").disabled=!control||snapshot?.disallowed?.[snapshot?.playing?"pausing":"resuming"]===true;
}
async function call(action,args){const reply=await chrome.runtime.sendMessage({action,args});if(!reply?.ok)throw new Error(reply?.error||"Extension background unavailable.");return reply.data;}
function time(ms){if(!Number.isFinite(ms))return "—";const s=Math.floor(ms/1000);return `${Math.floor(s/60)}:${String(s%60).padStart(2,"0")}`;}
async function render(data){
    snapshot=data.active?data:null;$("playback").hidden=!data.active;
    if(!data.active){status("Connected. Start a song in Spotify, then refresh.");return;}
    for(const [id,value] of Object.entries({title:data.title,artist:data.artist,device:data.device,playing:data.playing?"Playing":"Paused",position:`${time(data.progressMs)} / ${time(data.durationMs)}`,track:data.trackId||"Unavailable",playlist:data.playlistId||"No playlist context"})) $(id).textContent=value;
    $("progress").max=Math.max(1,data.durationMs||0);$("progress").value=Math.max(0,data.progressMs||0);
    $("toggle").textContent=data.playing?"Pause":"Play";
    $("seekSeconds").max=Math.max(1,Math.floor(((data.durationMs||0)-1)/1000));
    $("seekSeconds").value=Math.min(Number($("seekSeconds").max),Math.max(1,Math.floor((data.progressMs||0)/1000)));
    await renderPlan();
    status(data.restricted?"Connected · Device restricts controls.":"Connected · Playback snapshot received.");
}
async function run(action){
    if(busy)return;busy=true;buttons();
    try{
        if(action==="connect"){status("Opening Spotify sign-in…");await call("connect");}
        if(action==="disconnect"){await call("disconnect");snapshot=null;$("playback").hidden=true;}
        connected=(await call("status")).connected;
        status(connected?"Spotify connected.":"Spotify not connected.");
        if(connected&&action!=="disconnect")await render(await call("playback"));
    }catch(error){snapshot=null;$("playback").hidden=true;status(error.message);try{connected=(await call("status")).connected;}catch{connected=false;}}
    finally{busy=false;buttons();}
}
async function manual(action){
    if(busy||!snapshot)return;
    const args={trackId:snapshot.trackId,deviceId:snapshot.deviceId};
    if(action==="seek"){
        if(!$("seekSeconds").checkValidity()||$("seekSeconds").value===""){status("Enter a valid timestamp within the song.");return;}
        args.positionMs=Number($("seekSeconds").value)*1000;
    }
    busy=true;buttons();
    try{const result=await call(action,args);status(result.message);}
    catch(error){status(error.message);}
    finally{snapshot=null;$("playing").textContent="Refresh required";busy=false;buttons();}
}
for(const action of ["connect","disconnect","refresh"])$(action).addEventListener("click",()=>run(action));
for(const action of ["previous","next","seek"])$(action).addEventListener("click",()=>manual(action));
$("toggle").addEventListener("click",()=>manual(snapshot?.playing?"pause":"resume"));
async function renderPlan(){
    const seq=++planSequence, track=snapshot;
    if(!track)return;
    $("trimValue").textContent="Checking…";$("trimScope").textContent="";$("trimPlan").textContent="";
    try{
        const plan=await Trimify.SmartTrim.plan(track,{enabled:smartEnabled});
        if(seq!==planSequence||track!==snapshot)return;
        const trim=plan?.saved;
        $("trimValue").textContent=trim?`${time(trim.startMs)} – ${time(trim.endMs)}`:"None";
        $("trimScope").textContent=trim?(trim.scope==="playlist"?"Current playlist takes priority":"Global trim"):"";
        $("trimPlan").textContent=plan?`Simulated plan: ${time(plan.startMs)} – ${time(plan.endMs)} (${plan.scope})`:"No supported music track";
    }catch{if(seq===planSequence&&track===snapshot)$("trimValue").textContent="Could not load saved trim";}
}
async function loadSetting(){
    try{smartEnabled=await Trimify.SmartTrim.getEnabled();settingsReady=true;$("smartEnabled").checked=smartEnabled;$("smartStatus").textContent=smartEnabled?"Enabled in simulator only.":"Off — full songs in simulator.";await renderPlan();}
    catch{$("smartStatus").textContent="Could not read preference. Reopen popup.";settingsReady=false;}
    finally{buttons();}
}
$("smartEnabled").addEventListener("change",async()=>{
    if(!settingsReady||settingsBusy)return;
    settingsBusy=true;buttons();
    try{await Trimify.SmartTrim.setEnabled($("smartEnabled").checked);await loadSetting();}
    catch{$("smartEnabled").checked=smartEnabled;$("smartStatus").textContent="Could not save preference.";}
    finally{settingsBusy=false;buttons();}
});
$("openLab").addEventListener("click",async()=>{
    const params=Trimify.SmartTrim.labParams(snapshot);
    const url=chrome.runtime.getURL("src/popup/playback-lab.html")+(params?`?${params}`:"");
    try{await chrome.tabs.create({url});}catch{$("smartStatus").textContent="Could not open Playback Lab.";}
});
chrome.storage.onChanged.addListener((changes,area)=>{
    if(area!=="local")return;
    if(Object.hasOwn(changes,Trimify.SmartTrim.key)&&!settingsBusy)loadSetting();
    else if(Object.keys(changes).some(k=>k.startsWith("trimify:global:")||k.startsWith("trimify:playlist:")))renderPlan();
});
loadSetting();run("status");

