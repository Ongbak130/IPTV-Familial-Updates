import test from 'node:test';
import assert from 'node:assert/strict';
import {selectReleases, fallback} from './releases.js';
const root='https://github.com/Ongbak130/IPTV-Familial-Updates/releases/download/';
function release(tag, names, extra={}) {return {tag_name:tag,draft:false,assets:names.map(name=>({name,state:'uploaded',browser_download_url:root+tag+'/'+name})),...extra};}
function android(n){return release('v1.4.2-beta'+n,['IPTV-Familial-BETA-'+n+'.apk','IPTV-Familial-BETA-'+n+'-SOURCE.zip']);}
function windows(n){return release('desktop-v0.2.'+n,['IPTV-Familial-Desktop-Setup.exe','IPTV-Familial-Desktop-0.2.'+n+'-SOURCE.zip']);}
test('only eligible releases and their matching source archives',()=>{const s=selectReleases([android(198),windows(40),release('hub-latest',['IPTV-Familial-Hub-Domicile-Setup-0.6.89.exe']),android(99),windows(9)]);assert.equal(s.android.version,'1.4.2-beta198');assert.equal(s.windows.version,'0.2.40');assert.deepEqual(Object.keys(s).sort(),['android','windows']);});
test('reject drafts, malformed assets, external URLs, and incomplete releases',()=>{const evil=android(999);evil.assets[0].browser_download_url='https://evil.example/file.apk';const partial=windows(999);partial.assets.pop();const draft={...android(1000),draft:true};const s=selectReleases([evil,partial,draft]);assert.deepEqual(s,{});});
test('fallback matches verified releases and excludes Hub',()=>{assert.equal(fallback.android.version,'1.4.2-beta197');assert.equal(fallback.windows.version,'0.2.39');assert.ok(!('hub' in fallback));});
test('never replaces a verified fallback with an older version', async()=>{const {currentReleases}=await import('./releases.js'); const s=currentReleases([android(196),windows(38)]);assert.equal(s.android.version,'1.4.2-beta197');assert.equal(s.windows.version,'0.2.39');});

test('Windows always opens the Microsoft Store, not a GitHub executable',()=>{const selected=selectReleases([windows(40)]);assert.equal(selected.windows.download,'https://apps.microsoft.com/detail/9n11zz0qrrqs?hl=fr-CA&gl=CA');assert.equal(fallback.windows.download,selected.windows.download);});

import {readFileSync} from 'node:fs';
const portalHtml=readFileSync(new URL('./index.html',import.meta.url),'utf8');
const stable='https://iptvfamilial.ngrok.app/download/';
test('portal keeps permanent download routes in its HTML, sources and Store remain available, Hub coming soon',()=>{
  for(const kind of ['android','windows']){
    assert.match(portalHtml,new RegExp('id="'+kind+'-download"[^>]*href="'+stable.replaceAll('.','\\.')+kind+'"'));
    assert.match(portalHtml,new RegExp('id="'+kind+'-source"[^>]*href="https://github\\.com/'));
  }
  assert.match(portalHtml,/href="https:\/\/apps\.microsoft\.com\/detail\//);
  assert.match(portalHtml,/Prochainement/);
  assert.doesNotMatch(portalHtml,/\/download\/hub|href="[^"]*Hub-Domicile-Setup/);
});
test('portal catalogue refresh never overwrites official download links',async()=>{
  const ids=['release-status',...['android','windows'].flatMap(k=>['version','download','source','notes'].map(f=>k+'-'+f))];
  const elements=new Map(ids.map(id=>[id,{textContent:'',href:''}]));
  for(const k of ['android','windows']) elements.get(k+'-download').href=stable+k;
  const previousDocument=globalThis.document, previousFetch=globalThis.fetch;
  try{
    globalThis.document={getElementById:id=>{assert.ok(elements.has(id));return elements.get(id);}};
    globalThis.fetch=async url=>{assert.ok(url.startsWith('https://api.github.com/'));return {ok:true,json:async()=>[android(198),windows(40)]};};
    await import('./portal.js?download-test');
    await new Promise(resolve=>setImmediate(resolve));
    assert.equal(elements.get('android-version').textContent,'1.4.2-beta198');
    assert.equal(elements.get('windows-version').textContent,'0.2.40');
    for(const k of ['android','windows']){
      assert.equal(elements.get(k+'-download').href,stable+k);
      assert.match(elements.get(k+'-source').href,/SOURCE\.zip$/);
      assert.match(elements.get(k+'-notes').href,/\/releases\/tag\//);
    }
  }finally{
    if(previousDocument===undefined)delete globalThis.document;else globalThis.document=previousDocument;
    globalThis.fetch=previousFetch;
  }
});
