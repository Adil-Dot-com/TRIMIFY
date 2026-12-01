"use strict";
// Loaded after observer.js and before content.js. Keep the existing observer and button logic.
(() => {
    const {DOM,Observer,Library} = globalThis.Trimify;
    let index = new Map(), revision = 0;
    function decorate() {
        for (const row of DOM.getTrackRows()) {
            const button = row.querySelector(".trimify-button");
            if (!button) continue;
            const track = DOM.getTrackInfo(row);
            const duration = DOM.getDurationSeconds(row);
            const trim = Library.resolve(index,track,Number.isInteger(duration) ? duration*1000 : 0);
            const scope = trim?.scope || "none";
            if (button.dataset.trimifySaved !== scope) button.dataset.trimifySaved = scope;
            const time = ms=>{const s=Math.floor(ms/1000);return `${Math.floor(s/60)}:${String(s%60).padStart(2,"0")}`;};
            const label = trim ? `Edit saved ${scope} trim (${time(trim.startMs)}–${time(trim.endMs)})` : "Trim this song";
            if (button.title !== label) button.title=label;
            if (button.getAttribute("aria-label") !== label) button.setAttribute("aria-label",label);
        }
    }
    const originalScan = Observer.scan;
    Observer.scan = function (...args) {
        const result = originalScan.apply(this,args);
        decorate();
        return result;
    };
    async function refresh() {
        const seq = ++revision;
        try {
            const {records} = await Library.list();
            if (seq !== revision) return;
            index=Library.index(records);
        } catch (error) {
            if (seq !== revision) return;
            index=new Map();
            console.warn("[Trimify] Could not load saved trim indicators:",error.message);
        }
        decorate();
    }
    chrome.storage.onChanged.addListener((changes,area)=>{
        if(area === "local" && Object.keys(changes).some(key=>Library.isTrimKey(key))) refresh();
    });
    refresh();
    console.log("[Trimify] Saved trim indicators loaded.");
})();
