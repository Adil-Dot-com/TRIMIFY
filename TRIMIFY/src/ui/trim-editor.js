"use strict";
globalThis.Trimify = globalThis.Trimify || {};
// Embedded fallback generated from core/trim-editor-utils.js.
// The editor must also work if an older manifest omits the helper.
if (typeof Trimify.EditorUtils?.format !== "function" ||
    !["valid", "parse", "move", "stats", "preview"].every(k => typeof Trimify.EditorUtils[k] === "function")) {
    globalThis.Trimify.EditorUtils = (() => {
        const validDuration = d => Number.isSafeInteger(d) && d > 0;
        const valid = (a,b,d) => validDuration(d) && Number.isSafeInteger(a) && Number.isSafeInteger(b) && a >= 0 && a < b && b <= d;
        function format(seconds) {return `${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,"0")}`;}
        function parse(text) {
            const s=String(text).trim();
            if(!/^\d+:[0-5]\d$/.test(s))return null;
            const [m,sec]=s.split(":").map(Number), n=m*60+sec;
            return Number.isSafeInteger(n)?n:null;
        }
        function move(a,b,d,which,value) {
            if(!valid(a,b,d)||!Number.isSafeInteger(value))throw new Error("Invalid selection.");
            if(which==="start")return [Math.max(0,Math.min(value,b-1)),b];
            if(which==="end")return [a,Math.min(d,Math.max(value,a+1))];
            throw new Error("Unknown boundary.");
        }
        function stats(a,b,d) {
            if(!valid(a,b,d))throw new Error("Invalid selection.");
            return {original:d,selected:b-a,excluded:d-b+a,reduction:Math.round((d-b+a)/d*100)};
        }
        function preview(a,b,d,which) {
            if(!valid(a,b,d))throw new Error("Invalid selection.");
            if(which!=="start"&&which!=="end")throw new Error("Unknown preview.");
            // Preserve the existing adapter's >0 rule; 1 ms is effectively the start.
            return Math.max(1,(which==="start"?a:Math.max(a,b-5))*1000);
        }
        return {valid,format,parse,move,stats,preview};
    })();
    console.warn("[Trimify] Studio initialized embedded timestamp utilities.");
}
Trimify.Editor = {
    formatTime(seconds){return Trimify.EditorUtils.format(seconds);},
    open(track,row){
        const U=Trimify.EditorUtils, duration=Trimify.DOM.getDurationSeconds(row);
        if(!Number.isSafeInteger(duration)||duration<1){alert("Trimify could not detect this song's duration.");return;}
        const existing = document.querySelector(".trimify-editor");
        if (existing?.open) { existing.focus(); return; }
        if (existing) existing.remove();
        const dialog=document.createElement("dialog");
        dialog.className="trimify-editor trimify-studio";
        dialog.setAttribute("aria-labelledby","trimify-editor-heading");
        dialog.innerHTML=`
          <div class="trimify-header"><span>✂ TRIMIFY STUDIO</span><button type="button" class="trimify-close" aria-label="Close editor">×</button></div>
          <h2 id="trimify-editor-heading"></h2><p class="trimify-original-duration"></p>
          <fieldset class="trimify-fields">
            <label for="trimify-scope">Apply trim to</label>
            <select id="trimify-scope" class="trimify-scope"><option value="global">Global — All playlists</option><option value="playlist">Current playlist only</option></select>
            <p class="ts-help">Switching scope loads that scope's saved selection. Save changes first.</p>
            <div class="ts-timeline" aria-label="Selected portion of song">
              <div class="ts-rail"><div class="ts-selected"></div></div>
              <input id="trimify-start" class="ts-handle ts-start" type="range" min="0" step="1" aria-label="Start timestamp">
              <input id="trimify-end" class="ts-handle ts-end" type="range" min="0" step="1" aria-label="End timestamp">
            </div>
            <div class="ts-axis"><span>0:00</span><span class="ts-total"></span></div>
            <div class="ts-inputs">
              <label>Start timestamp<input class="ts-start-text" type="text" inputmode="text" placeholder="0:00" maxlength="12" autocomplete="off"></label>
              <label>End timestamp<input class="ts-end-text" type="text" inputmode="text" placeholder="2:30" maxlength="12" autocomplete="off"></label>
            </div>
            <p class="ts-help">Use M:SS (e.g. 1:05). Arrow keys adjust either handle by one second.</p>
            <div class="ts-stats"><div>Original<strong class="ts-original"></strong></div><div>Selected<strong class="ts-kept"></strong></div><div>Excluded<strong class="ts-excluded"></strong></div></div>
            <p class="ts-reduction"></p>
            <div class="ts-preview"><button type="button" class="ts-preview-start">Preview start</button><button type="button" class="ts-preview-end">Preview end</button></div>
            <p class="ts-help">Play this song on the active Spotify Web Player first. Preview seeks only; it does not resume paused music or stop at the trim end.</p>
            <div class="trimify-actions"><button type="button" class="trimify-reset">Reset</button><button type="button" class="trimify-save">Save trim</button></div>
            <button type="button" class="trimify-delete">Remove saved trim</button>
          </fieldset><p class="trimify-status" role="status" aria-live="polite"></p>`;
        try {
        document.body.appendChild(dialog);
        const $=s=>dialog.querySelector(s), fields=$(".trimify-fields"), scope=$(".trimify-scope"), status=$(".trimify-status");
        const start=$(".ts-start"),end=$(".ts-end"),aText=$(".ts-start-text"),bText=$(".ts-end-text");
        let a=0,b=duration,busy=false,loaded=false;
        $("h2").textContent=track.title;
        $(".trimify-original-duration").textContent=`Original duration: ${U.format(duration)}`;
        $(".ts-total").textContent=U.format(duration);
        start.max=end.max=duration;
        scope.value=track.playlistId?"playlist":"global";
        scope.querySelector('option[value="playlist"]').disabled=!track.playlistId;
        function draw(){
            start.value=a;end.value=b;aText.value=U.format(a);bText.value=U.format(b);
            start.setAttribute("aria-valuetext",U.format(a));end.setAttribute("aria-valuetext",U.format(b));
            aText.removeAttribute("aria-invalid");bText.removeAttribute("aria-invalid");
            const segment=$(".ts-selected");segment.style.left=`${a/duration*100}%`;segment.style.width=`${(b-a)/duration*100}%`;
            const stats=U.stats(a,b,duration);
            $(".ts-original").textContent=U.format(stats.original);$(".ts-kept").textContent=U.format(stats.selected);$(".ts-excluded").textContent=U.format(stats.excluded);
            $(".ts-reduction").textContent=`${stats.reduction}% of original duration excluded`;
        }
        function controls(){fields.disabled=busy;for(const s of [".trimify-save",".trimify-delete",".ts-preview-start",".ts-preview-end"])$(s).disabled=!loaded;}
        async function run(fn){if(busy)return;busy=true;controls();try{await fn();}catch(error){status.textContent=error?.message||"Action failed.";console.warn("[Trimify Studio]",error);}finally{busy=false;controls();}}
        function commitText(){
            const x=U.parse(aText.value),y=U.parse(bText.value);
            if(!U.valid(x,y,duration)){
                aText.setAttribute("aria-invalid","true");bText.setAttribute("aria-invalid","true");
                status.textContent=`Enter valid M:SS timestamps: start before end, within 0:00–${U.format(duration)}.`;return false;
            }
            a=x;b=y;draw();return true;
        }
        for(const [input,which] of [[start,"start"],[end,"end"]])input.addEventListener("input",()=>{[a,b]=U.move(a,b,duration,which,Number(input.value));draw();status.textContent="Unsaved selection.";});
        for(const input of [aText,bText]){
            input.addEventListener("change",()=>{if(commitText())status.textContent="Unsaved selection.";});
            input.addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();if(commitText())status.textContent="Unsaved selection.";}});
        }
        const load=()=>run(async()=>{
            loaded=false;controls();status.textContent="Loading saved trim…";
            a=0;b=duration;draw();const trim=await Trimify.Storage.getTrim(track,scope.value);
            if(trim&&U.valid(trim.startMs/1000,trim.endMs/1000,duration)){a=trim.startMs/1000;b=trim.endMs/1000;}
            draw();loaded=true;status.textContent=trim&&!U.valid(trim.startMs/1000,trim.endMs/1000,duration)?"Saved timestamps do not fit the detected duration. Review before saving.":"";
        });
        scope.addEventListener("change",load);
        $(".trimify-reset").addEventListener("click",()=>{a=0;b=duration;draw();status.textContent="Selection reset. Save to apply.";});
        $(".trimify-save").addEventListener("click",()=>{if(!loaded||!commitText())return;run(async()=>{await Trimify.Storage.saveTrim(track,scope.value,a*1000,b*1000);status.textContent="Trim saved successfully.";});});
        $(".trimify-delete").addEventListener("click",()=>{if(!loaded)return;run(async()=>{await Trimify.Storage.deleteTrim(track,scope.value);a=0;b=duration;draw();status.textContent="Saved trim removed.";});});
        for(const [selector,which] of [[".ts-preview-start","start"],[".ts-preview-end","end"]])$(selector).addEventListener("click",e=>{
            if(!e.isTrusted||!loaded||!commitText())return;
            const positionMs=U.preview(a,b,duration,which);
            run(async()=>{status.textContent="Checking active Spotify playback…";
                const reply=await chrome.runtime.sendMessage({action:"studio-preview",args:{trackId:track.trackId,positionMs}});
                if(!reply?.ok)throw new Error(reply?.error||"Preview unavailable. Reload Trimify and reconnect Spotify.");
                status.textContent=`Seek requested at ${U.format(Math.floor(positionMs/1000))}. Check Spotify playback.`;
            });
        });
        $(".trimify-close").addEventListener("click",()=>dialog.close());
        dialog.addEventListener("close",()=>dialog.remove());
        draw();dialog.showModal();load();
        console.log("[Trimify] Studio opened:", track.title);
        } catch (error) {
            dialog.remove();
            throw error;
        }
    }
};
console.log("[Trimify] Studio editor loaded. Build 0.0.10.2; utilities ready:", typeof Trimify.EditorUtils.format === "function");
