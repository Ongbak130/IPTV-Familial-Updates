import {api, selectReleases, currentReleases} from './releases.js';
const status = document.getElementById('release-status');
async function refresh() {
  const releases = [];
  try {
    for (let page=1; page<=3; page++) {
      const response = await fetch(api+'?per_page=100&page='+page, {
        headers: {Accept:'application/vnd.github+json'}, credentials:'omit',
        signal: AbortSignal.timeout(7000)
      });
      if (!response.ok) throw new Error('Release feed unavailable');
      const rows=await response.json();
      if(!Array.isArray(rows)) throw new Error('Invalid release feed');
      releases.push(...rows);
      const found=selectReleases(releases);
      if((found.android && found.windows)||rows.length<100) break;
    }
    const found=selectReleases(releases), selected=currentReleases(releases);
    for(const [key,release] of Object.entries(selected)){
      document.getElementById(key+'-version').textContent=release.version;
      for(const field of ['source','notes'])
        document.getElementById(key+'-'+field).href=release[field];
    }
    status.textContent=found.android && found.windows
      ? 'Archives de sources et notes actualisées depuis le catalogue GitHub. Les téléchargements restent sur le site officiel.'
      : 'Catalogue partiel : les archives de référence restent accessibles.';
  } catch (_) {
    status.textContent='Catalogue temporairement inaccessible : liens de téléchargement officiels inchangés.';
  }
}
refresh();
