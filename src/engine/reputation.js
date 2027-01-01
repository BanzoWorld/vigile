// La réputation du projet (GitHub) : âge, popularité, historique, fichiers à télécharger.
import { msg, num } from '../i18n/index.js';
const DAY = 864e5;
const days = (d, now) => Math.floor((now - new Date(d)) / DAY);
const span = (n) =>
  n < 2
    ? 'hier ou aujourd’hui'
    : n < 60
      ? msg`il y a ${n} jours`
      : n < 730
        ? msg`il y a ${Math.round(n / 30)} mois`
        : msg`il y a ${Math.round(n / 365)} ans`;

export function judgeReputation(m, { codeFiles, findings }) {
  const out = [];
  const now = m.now || Date.now();
  const add = (id, sev, title, why, link) => out.push({ id, sev, title, why, ...(link && { link }) });
  const age = m.createdAt && days(m.createdAt, now),
    owner = m.ownerCreatedAt && days(m.ownerCreatedAt, now);
  if (age != null && age < 14)
    add(
      'jeune',
      'moyen',
      'Projet tout neuf',
      msg`Créé ${span(age)}. Personne n’a encore eu le temps de le vérifier.`,
    );
  if (owner != null && owner < 30)
    add(
      'compte-neuf',
      'moyen',
      'Compte créé récemment',
      msg`Le compte « ${m.owner} » a été créé ${span(owner)}.`,
    );
  if (m.stars >= 50 && age != null && age < 60 && m.forks + m.watchers < m.stars * 0.02)
    add(
      'etoiles',
      'moyen',
      'Étoiles suspectes',
      msg`${m.stars} étoiles, mais presque aucune copie ni aucun suivi. Les étoiles s’achètent.`,
    );
  if (m.commits && m.commits.total <= 3 && codeFiles > 20 && m.stars > 20)
    add(
      'historique',
      'moyen',
      'Historique presque vide',
      msg`Tout le code est arrivé en ${m.commits.total} envoi(s). Souvent le signe d’un projet copié.`,
    );
  if (m.commits?.readmeOnly > 15)
    add(
      'commits-auto',
      'eleve',
      'Activité simulée',
      msg`${m.commits.readmeOnly} des dernières modifications portent le même message. Un robot fait semblant que le projet est vivant.`,
    );
  if (m.archived)
    add('archive', 'info', 'Projet abandonné', 'L’auteur l’a archivé : plus de corrections de sécurité.');
  for (const a of (m.assets || [])
    .filter((x) => /\.(?:exe|msi|scr|bat|zip|rar|7z|dmg|pkg|apk|jar)$/i.test(x.name))
    .slice(0, 6)) {
    const hash = /^sha256:([0-9a-f]{64})$/.exec(a.digest || '')?.[1];
    add(
      'telechargement',
      codeFiles < 3 ? 'eleve' : 'info',
      codeFiles < 3 ? 'Programme à télécharger sans code source' : 'Programme proposé au téléchargement',
      msg`« ${a.name} » (${num(a.size / 1e6, 1)} Mo) est dans les versions publiées. Rien ne prouve qu’il correspond au code affiché.`,
      hash ? { label: 'Voir sur VirusTotal', url: `https://www.virustotal.com/gui/file/${hash}` } : null,
    );
  }
  const weak = out.filter((f) => f.sev === 'moyen').length;
  if (
    weak >= 2 &&
    (age < 14 || owner < 30) &&
    findings.some((f) => /^(?:binaire|lien-|archive-opaque|zip-chiffre|mdp)/.test(f.id))
  )
    add(
      'combo',
      'critique',
      'Profil typique d’un faux projet',
      'Compte ou projet tout récent, popularité douteuse, et un fichier à télécharger : c’est exactement le schéma des campagnes de faux dépôts.',
    );
  return out;
}
