"use strict";
globalThis.Trimify = globalThis.Trimify || {};
Trimify.EditorUtils = (() => {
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
if(typeof module!=="undefined" && module.exports)module.exports=Trimify.EditorUtils;
