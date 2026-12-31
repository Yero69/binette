// Seul fichier qui sait où sont les données. Une sauvegarde en ligne le remplacera sans toucher au reste.
import { lireSauvegarde, potagerVide } from './potager.js';

const CLE = 'binette.potager';

// Mesures météo gardées pour l'affichage hors ligne. Elles ne font pas partie de la sauvegarde.
export function lireMeteo() {
  try {
    return JSON.parse(localStorage.getItem('binette.meteo')) ?? {};
  } catch {
    return {};
  }
}
export function garderMeteo(m) {
  try {
    localStorage.setItem('binette.meteo', JSON.stringify(m));
  } catch {
    // sans gravité : elle sera redemandée
  }
}

export function charger() {
  const texte = localStorage.getItem(CLE);
  if (!texte) return potagerVide();
  try {
    const brut = JSON.parse(texte);
    const { potager } = lireSauvegarde(brut);
    if (brut.version !== potager.version) localStorage.setItem(`${CLE}.v${brut.version}`, texte); // copie de l'ancien format, par prudence
    return potager;
  } catch {
    localStorage.setItem(CLE + '.illisible', texte); // ne rien perdre en repartant de zéro
    return potagerVide();
  }
}

export function enregistrer(potager) {
  localStorage.setItem(CLE, JSON.stringify(potager));
  navigator.storage?.persist?.().catch(() => {});
}

export async function exporter(potager, date) {
  const nom = `binette-${date}.json`;
  const fichier = new File([JSON.stringify(potager, null, 2)], nom, { type: 'application/json' });
  if (navigator.canShare?.({ files: [fichier] })) {
    try {
      await navigator.share({ files: [fichier] });
      return true;
    } catch (e) {
      if (e.name === 'AbortError') return false;
    }
  }
  const lien = document.createElement('a');
  lien.href = URL.createObjectURL(fichier);
  lien.download = nom;
  lien.click();
  setTimeout(() => URL.revokeObjectURL(lien.href), 10000);
  return true;
}

export const importer = async (fichier) => {
  let brut;
  try {
    brut = JSON.parse(await fichier.text());
  } catch {
    throw new Error('Ce fichier n’est pas une sauvegarde Binette.');
  }
  return lireSauvegarde(brut);
};
