"use strict";
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'), path=require('node:path'), vm=require('node:vm');
const root=path.join(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const create=()=>vm.createContext({console:{log(){},warn(){},error(){}}});
const run=(ctx,p)=>vm.runInContext(read(p),ctx,{filename:p});
const util='src/core/trim-editor-utils.js', editor='src/ui/trim-editor.js';
test('manifest registers utilities before editor and the editor before the button',()=>{
 const m=JSON.parse(read('manifest.json'));const js=m.content_scripts[0].js;
 assert.equal(m.version,'0.0.12');assert.ok(js.includes(util));assert.ok(js.indexOf(util)<js.indexOf(editor));assert.ok(js.indexOf(editor)<js.indexOf('src/ui/trim-button.js'));
});
test('editor runs in a browser-like isolated world without the utility module',()=>{
 const ctx=create();run(ctx,editor);assert.equal(ctx.Trimify.Editor.formatTime(125),'2:05');assert.equal(typeof ctx.Trimify.Editor.open,'function');
});
test('fallback and standalone helpers have matching behavior',()=>{
 const a=create(),b=create();run(a,editor);run(b,util);
 for(const [fn,args] of [['format',[125]],['parse',['1:05']],['parse',['1:99']],['move',[0,90,180,'start',100]],['stats',[30,120,180]],['preview',[30,90,180,'end']],['valid',[0,180,180]]])assert.equal(JSON.stringify(a.Trimify.EditorUtils[fn](...args)),JSON.stringify(b.Trimify.EditorUtils[fn](...args)));
});
test('normal manifest order retains standalone helper',()=>{
 const ctx=create();run(ctx,util);const before=ctx.Trimify.EditorUtils;run(ctx,editor);assert.equal(ctx.Trimify.EditorUtils,before);assert.equal(ctx.Trimify.Editor.formatTime(60),'1:00');
});
test('recovers from incomplete utility object',()=>{
 const ctx=create();ctx.Trimify={EditorUtils:{format(){return 'bad';}}};run(ctx,editor);assert.equal(ctx.Trimify.Editor.formatTime(60),'1:00');assert.equal(ctx.Trimify.EditorUtils.parse('1:05'),65);
});
