// admin.js : ajoute ou retire une annonce en modifiant data/nouveautes.json dans le dépôt GitHub du site
const DEPOT = 'noturious029-lang/bzhhand-arcade-info';
const BRANCHE = 'main';
const FICHIER = 'data/nouveautes.json';
const API = 'https://api.github.com/repos/' + DEPOT + '/contents/' + FICHIER;
const $ = (id) => document.getElementById(id);

function lireCle() { try { return localStorage.getItem('bha_cle') || ''; } catch (e) { return ''; } }
function ecrireCle(v) { try { if (v) localStorage.setItem('bha_cle', v); else localStorage.removeItem('bha_cle'); } catch (e) { /* rien */ } }

function message(texte, ok) { const m = $('msg'); m.textContent = texte; m.className = 'msg ' + (ok ? 'ok' : 'ko'); }

const enTetes = () => ({ Authorization: 'Bearer ' + lireCle(), Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' });

function decoderBase64(b64) {
  const bin = atob(b64.replace(/\n/g, ''));
  const octets = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(octets);
}
function encoderBase64(texte) {
  const octets = new TextEncoder().encode(texte);
  let bin = '';
  octets.forEach((o) => { bin += String.fromCharCode(o); });
  return btoa(bin);
}

// Lit le fichier des annonces : { data, sha }
async function lire() {
  const r = await fetch(API + '?ref=' + BRANCHE + '&t=' + Date.now(), { headers: enTetes(), cache: 'no-store' });
  if (r.status === 401 || r.status === 403) throw new Error('Clé refusée par GitHub. Vérifie qu\'elle est valide et autorisée sur ce dépôt.');
  if (!r.ok) throw new Error('Lecture impossible (erreur ' + r.status + ').');
  const j = await r.json();
  const data = JSON.parse(decoderBase64(j.content));
  if (!Array.isArray(data.annonces)) data.annonces = [];
  return { data, sha: j.sha };
}

async function ecrire(data, sha, commentaire) {
  const corps = { message: commentaire, content: encoderBase64(JSON.stringify(data, null, 2) + '\n'), sha, branch: BRANCHE };
  const r = await fetch(API, { method: 'PUT', headers: Object.assign({ 'Content-Type': 'application/json' }, enTetes()), body: JSON.stringify(corps) });
  if (r.status === 401 || r.status === 403) throw new Error('Clé refusée : elle doit avoir le droit d\'écrire (Contents : Read and write).');
  if (r.status === 409 || r.status === 422) throw new Error('Le fichier a changé entre-temps. Réessaie.');
  if (!r.ok) throw new Error('Publication impossible (erreur ' + r.status + ').');
}

function afficherListe(annonces) {
  const zone = $('admin-liste');
  zone.textContent = '';
  if (!annonces.length) { zone.innerHTML = '<p class="chargement">Aucune annonce.</p>'; return; }
  annonces.forEach((a, i) => {
    const bloc = creerAnnonce(a);
    const ligne = document.createElement('div');
    ligne.className = 'ligne-admin';
    const sup = document.createElement('button');
    sup.className = 'btn';
    sup.textContent = 'Supprimer';
    sup.onclick = () => supprimer(i);
    bloc.append(sup);
    zone.append(bloc);
  });
}

async function charger() {
  $('zone-cle').hidden = !!lireCle();
  $('zone-edition').hidden = !lireCle();
  if (!lireCle()) return;
  try { const { data } = await lire(); afficherListe(data.annonces); }
  catch (e) { $('admin-liste').innerHTML = ''; message(e.message, false); }
}

async function publier() {
  const titre = $('titre').value.trim(), texte = $('texte').value.trim();
  if (!titre || !texte) { message('Écris un titre et un texte.', false); return; }
  $('btn-pub').disabled = true; message('Publication en cours…', true);
  try {
    const { data, sha } = await lire();
    data.annonces.unshift({ date: new Date().toISOString().slice(0, 10), type: $('type').value, titre, texte });
    await ecrire(data, sha, 'Annonce : ' + titre);
    $('titre').value = ''; $('texte').value = '';
    afficherListe(data.annonces);
    message('Publié ! Le site se met à jour dans environ une minute.', true);
  } catch (e) { message(e.message, false); }
  $('btn-pub').disabled = false;
}

async function supprimer(i) {
  if (!confirm('Supprimer cette annonce ?')) return;
  message('Suppression en cours…', true);
  try {
    const { data, sha } = await lire();
    const [retiree] = data.annonces.splice(i, 1);
    await ecrire(data, sha, 'Annonce retirée : ' + (retiree ? retiree.titre : ''));
    afficherListe(data.annonces);
    message('Supprimée. Le site se met à jour dans environ une minute.', true);
  } catch (e) { message(e.message, false); }
}

$('btn-cle').onclick = () => { const v = $('cle').value.trim(); if (!v) return; ecrireCle(v); $('cle').value = ''; charger(); };
$('btn-pub').onclick = publier;
$('btn-oubli').onclick = () => { ecrireCle(''); charger(); };
charger();
