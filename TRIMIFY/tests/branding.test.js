"use strict";
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const manifest=JSON.parse(read('manifest.json'));
test('extension and toolbar icons exist as correctly sized PNGs',()=>{
 for(const size of [16,32,48,128]){
  assert.equal(manifest.icons[size],manifest.action.default_icon[size]);
  const bytes=fs.readFileSync(path.join(root,manifest.icons[size]));
  assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
  assert.equal(bytes.readUInt32BE(16),size);assert.equal(bytes.readUInt32BE(20),size);
 }
});
test('Studio uses recovery CSS without Phase 11 editor branding',()=>{
 const css=manifest.content_scripts[0].css;assert.ok(css.indexOf('src/ui/trim-studio.css')>=0);assert.ok(!css.includes('src/ui/brand-studio.css'));

});
test('dashboard retains direct navigation and popup control IDs',()=>{
 const html=read('src/popup/popup.html');assert.match(html,/<a\b[^>]*id="openLibrary"[^>]*href="trim-library.html"[^>]*target="_blank"/);
 for(const id of ['connect','refresh','disconnect','smartEnabled','openLab','playback','previous','toggle','next','seekSeconds','seek','trimValue','trimPlan'])assert.ok(html.includes(`id="${id}"`),id);
});
test('all extension pages use the same branding assets and release version',()=>{
 for(const page of ['popup','trim-library','playback-lab']){
  const html=read(`src/popup/${page}.html`);assert.ok(html.includes('href="brand.css"'));assert.ok(html.includes('src="../../assets/icons/icon48.png"'));assert.ok(html.includes(`v${manifest.version}`));
 }
});
test('branding introduces no new permissions or remote asset links',()=>{
 assert.deepEqual(manifest.permissions,['storage','identity']);assert.deepEqual(manifest.host_permissions,['https://accounts.spotify.com/*','https://api.spotify.com/*']);assert.equal(manifest.web_accessible_resources,undefined);
 for(const css of ['src/popup/brand.css','src/ui/brand-studio.css'])assert.doesNotMatch(read(css),/https?:\/\/|@import\b/);
});
