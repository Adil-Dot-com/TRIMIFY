"use strict";
const library = Trimify.Library;
const $ = id=>document.getElementById(id);
let records=[], invalid=0, revision=0, busy=false, ready=false;
function time(ms){const s=Math.floor(ms/1000);return `${Math.floor(s/60)}:${String(s%60).padStart(2,"0")}`;}
function element(tag,text,cls){const node=document.createElement(tag);if(text!==undefined)node.textContent=text;if(cls)node.className=cls;return node;}
function render(message=""){
    $("total").textContent=records.length;
    $("globalCount").textContent=records.filter(r=>r.scope==="global").length;
    $("playlistCount").textContent=records.filter(r=>r.scope==="playlist").length;
    const matches=library.filter(records,{query:$("search").value,scope:$("scope").value});
    $("status").textContent=message || `${matches.length} of ${records.length} saved trims${invalid ? ` · ${invalid} invalid records omitted` : ""}.`;
    $("records").replaceChildren();
    if(!matches.length){$("records").append(element("p",records.length?"No trims match this filter.":"No saved trims yet. Open Spotify and use a scissors button to save your first segment.","empty"));return;}
    for(const record of matches){
        const card=element("article",undefined,"record"), info=element("div"), actions=element("div",undefined,"actions");
        info.append(element("h2",record.title),element("p",record.scope==="global"?"Global · All playback contexts":"Playlist-specific · "+record.playlistId,"meta"),element("p",`${time(record.startMs)} – ${time(record.endMs)}`,"times"),element("p",`Selected duration: ${time(record.endMs-record.startMs)}`,"meta"));
        const link=element("a",record.scope==="playlist"?"Open playlist":"Open song");link.href=library.url(record);link.target="_blank";link.rel="noopener noreferrer";
        const remove=element("button","Remove");remove.type="button";remove.disabled=busy||!ready;remove.setAttribute("aria-label",`Remove ${record.scope} trim for ${record.title}`);
        remove.addEventListener("click",async()=>{
            if(busy||!ready||!confirm(`Remove the ${record.scope} trim for ${record.title}?`))return;
            busy=true;render("Removing saved trim…");let message;
            try{message=await library.remove(record)?"Saved trim removed.":"Trim was already removed.";}
            catch(error){message=error.message||"Could not remove trim.";}
            finally{busy=false;await load(message);}
        });
        actions.append(link,remove);card.append(info,actions);$("records").append(card);
    }
}
async function load(message=""){
    const seq=++revision;
    try{const result=await library.list();if(seq!==revision)return;records=result.records;invalid=result.invalid;ready=true;render(message);}
    catch{if(seq!==revision)return;ready=false;render("Could not load saved trims. Click Refresh to retry.");}
}
$("search").addEventListener("input",()=>render());$("scope").addEventListener("change",()=>render());$("refresh").addEventListener("click",()=>load());
chrome.storage.onChanged.addListener((changes,area)=>{if(area==="local"&&Object.keys(changes).some(k=>library.isTrimKey(k)))load();});
load();
