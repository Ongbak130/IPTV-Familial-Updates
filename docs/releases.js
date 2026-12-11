const repo = 'Ongbak130/IPTV-Familial-Updates';
const base = 'https://github.com/' + repo + '/releases/';
export const api = 'https://api.github.com/repos/' + repo + '/releases';
export const windowsStore = 'https://apps.microsoft.com/detail/9n11zz0qrrqs?hl=fr-CA&gl=CA';
function entry(kind, tag, version, installer, source, rank) {
  return {kind, version, rank, download: base + 'download/' + tag + '/' + installer,
    source: base + 'download/' + tag + '/' + source, notes: base + 'tag/' + tag};
}
const reference = {
  android: entry('android','v1.4.2-beta197','1.4.2-beta197','IPTV-Familial-BETA-197.apk','IPTV-Familial-BETA-197-SOURCE.zip',[1,4,2,197]),
  windows: entry('windows','desktop-v0.2.39','0.2.39','IPTV-Familial-Desktop-Setup-0.2.39.exe','IPTV-Familial-Desktop-0.2.39-SOURCE.zip',[0,2,39])
};
export const fallback = {...reference, windows:{...reference.windows,download:windowsStore}};
function newer(a,b) { for(let i=0;i<a.length;i++) { if(a[i]!==b[i]) return a[i]>b[i]; } return false; }
export function selectReleases(releases) {
  const chosen = {};
  for(const r of Array.isArray(releases) ? releases : []) {
    if(!r || r.draft !== false || !Array.isArray(r.assets)) continue;
    const tag = r.tag_name;
    if(typeof tag !== 'string') continue;
    let m = /^v(\d+)\.(\d+)\.(\d+)-beta(\d+)$/.exec(tag), v;
    if(m) v = entry('android',tag,tag.slice(1),'IPTV-Familial-BETA-'+m[4]+'.apk','IPTV-Familial-BETA-'+m[4]+'-SOURCE.zip',m.slice(1).map(Number));
    else if((m = /^desktop-v(\d+)\.(\d+)\.(\d+)$/.exec(tag))) {
      const version = m.slice(1).join('.');
      v = entry('windows',tag,version,'IPTV-Familial-Desktop-Setup-'+version+'.exe','IPTV-Familial-Desktop-'+version+'-SOURCE.zip',m.slice(1).map(Number));
      if(!r.assets.some(a=>a?.state==='uploaded' && a.browser_download_url===v.download && a.name===v.download.split('/').pop())) v.download=base+'download/'+tag+'/IPTV-Familial-Desktop-Setup.exe';
    } else continue;
    if(!v.rank.every(Number.isSafeInteger)) continue;
    const valid = url => r.assets.some(a=>a?.state==='uploaded' && a.browser_download_url===url && a.name===url.split('/').pop());
    if(!valid(v.download)||!valid(v.source)) continue;
    if(!chosen[v.kind] || newer(v.rank,chosen[v.kind].rank)) chosen[v.kind]=v;
  }
  if(chosen.windows) chosen.windows.download=windowsStore;
  return chosen;
}
export function currentReleases(releases) {
  const selected=selectReleases(releases), result={...fallback};
  for(const key of ['android','windows']) if(selected[key] && !newer(fallback[key].rank,selected[key].rank)) result[key]=selected[key];
  return result;
}
