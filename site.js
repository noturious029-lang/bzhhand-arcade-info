// site.js : affiche les annonces (data/nouveautes.json) sur l'accueil et sur la page Nouveautés
function formaterDate(d) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(d || '');
  if (!m) return d || '';
  const mois = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  return parseInt(m[3], 10) + ' ' + mois[parseInt(m[2], 10) - 1] + ' ' + m[1];
}

function creerAnnonce(a) {
  const art = document.createElement('article');
  art.className = 'annonce';
  const meta = document.createElement('div');
  meta.className = 'meta';
  const b = document.createElement('span');
  b.className = 'badge ' + (a.type || 'Info');
  b.textContent = a.type || 'Info';
  const d = document.createElement('span');
  d.textContent = formaterDate(a.date);
  meta.append(b, d);
  const h = document.createElement('h3');
  h.textContent = a.titre || '';
  art.append(meta, h);
  String(a.texte || '').split('\n').filter((l) => l.trim()).forEach((l) => {
    const p = document.createElement('p');
    p.textContent = l;
    art.append(p);
  });
  return art;
}

// idZone : la zone à remplir ; max : nombre d'annonces (0 = toutes)
async function afficherAnnonces(idZone, max) {
  const zone = document.getElementById(idZone);
  try {
    const r = await fetch('data/nouveautes.json?v=' + Date.now(), { cache: 'no-store' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const data = await r.json();
    let liste = Array.isArray(data.annonces) ? data.annonces : [];
    if (max > 0) liste = liste.slice(0, max);
    zone.textContent = '';
    if (!liste.length) { zone.innerHTML = '<p class="chargement">Aucune annonce pour le moment.</p>'; return; }
    liste.forEach((a) => zone.append(creerAnnonce(a)));
  } catch (e) {
    zone.innerHTML = '<p class="chargement">Impossible de charger les annonces pour le moment.</p>';
  }
}
