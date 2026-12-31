import test from 'node:test';
import assert from 'node:assert/strict';
import { ESPECES } from '../js/especes.js';
import { conflit, croissance, dateValide, evenements, lireSauvegarde, position, potagerVide, stade, taches, versIso, versNumero } from '../js/potager.js';

const auj = versNumero('2027-06-15');
const plant = (o) => ({ id: 'a', espece: 'laitue', variete: '', lit: 'l1', rang: 0, mode: 'semis', date: '2027-05-01', fait: true, duree: null, recolteLe: null, ...o });
const avec = (...l) => ({ ...potagerVide(), plantations: l });

test('les dates font l’aller-retour et les dates impossibles sont refusées', () => {
  assert.equal(versIso(versNumero('2028-02-29')), '2028-02-29');
  assert.equal(dateValide('2027-02-30'), false);
  assert.equal(position(versNumero('2027-01-01')), 0);
});
test('la croissance va de 0 à 1 puis attend la récolte', () => {
  const p = plant();
  assert.equal(croissance(p, versNumero('2027-04-30'), auj), null);
  assert.equal(croissance(p, versNumero('2027-05-01'), auj), 0);
  assert.equal(croissance(p, versNumero('2027-05-22'), auj), 0.5);
  assert.equal(croissance(p, auj, auj), 1);
  assert.equal(stade(p, auj), 'À récolter');
  assert.equal(croissance({ ...p, recolteLe: '2027-06-10' }, auj, auj), null);
});
test('sans durée connue, aucune date de récolte n’est inventée', () => {
  const p = plant({ mode: 'plant' });
  assert.equal(stade(p, auj), 'En terre');
  assert.deepEqual(taches(avec(p), auj), []);
  assert.equal(evenements(avec(p), auj - 60, auj + 300, auj)[0].barres.some((e) => e.type === 2), false);
  assert.equal(stade({ ...p, duree: 30 }, auj), 'À récolter');
});
test('à faire : récoltes prêtes, semis proches ou en retard', () => {
  const l = taches(avec(plant(), plant({ id: 'b', fait: false, date: '2027-06-10' }), plant({ id: 'c', fait: false, date: '2027-07-30' })), auj);
  assert.deepEqual(l.map((t) => [t.id, t.type]), [['b', 'semer'], ['a', 'recolter']]);
});
test('un rang ne reçoit pas deux cultures à la fois', () => {
  const g = avec(plant());
  assert.ok(conflit(g, plant({ id: 'b', date: '2027-06-01' }), auj));
  assert.equal(conflit(g, plant({ id: 'b', rang: 1 }), auj), undefined);
  assert.equal(conflit(g, plant({ id: 'b', fait: false, date: '2027-08-15' }), auj), undefined);
});
test('la frise a une ligne par espèce et reste dans ses bornes', () => {
  const l = evenements(avec(plant(), plant({ id: 'b', rang: 1 }), plant({ id: 'c', espece: 'radis', rang: 2, date: '2027-06-01' })), auj - 30, auj + 300, auj);
  assert.deepEqual(l.map((x) => [x.nom, x.barres.length]), [['Laitues', 2], ['Radis', 2]]);
  for (const x of l) for (const b of x.barres) assert.ok(b.de >= auj - 30 && b.a <= auj + 300 && b.a > b.de);
});
test('la sauvegarde se relit, et un fichier étranger est refusé', () => {
  const g = avec(plant({ variete: 'Reine de mai' }));
  assert.deepEqual(lireSauvegarde(JSON.parse(JSON.stringify(g))).potager, g);
  assert.throws(() => lireSauvegarde({ a: 1 }));
  assert.equal(lireSauvegarde({ version: 1, plantations: [plant({ id: '"><img>' }), null] }).ignorees, 2);
});
test('chaque espèce cite au moins deux sources', () => {
  for (const e of ESPECES) assert.ok(new Set(e.sources).size >= 2, e.nom);
});
