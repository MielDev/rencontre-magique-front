import { ValidatorFn, Validators } from '@angular/forms';
import { Client } from '../../interfaces/client';

export type SectionId = 'presentation' | 'rencontre' | 'details' | 'prive';
export type Option = [value: string, label: string];

export interface ProfileField {
  key: keyof Client;
  label: string;
  type: 'text' | 'email' | 'date' | 'textarea' | 'interests' | 'select';
  options?: Option[];
  suffix?: string;
  validators?: ValidatorFn[];
  autocomplete?: string;
  /** Le serveur ne permet pas de l'effacer une fois rempli. */
  isPermanent?: boolean;
}

export interface ProfileSection {
  id: SectionId;
  title: string;
  note?: string;
  fields: ProfileField[];
}

const range = (from: number, to: number): Option[] =>
  Array.from({ length: to - from + 1 }, (_, i) => [String(from + i), String(from + i)]);

// Les valeurs sans accent sont celles déjà enregistrées : seul le libellé affiché est accentué.
export const SECTIONS: ProfileSection[] = [
  {
    id: 'presentation',
    title: 'Ma présentation',
    fields: [
      { key: 'description', label: 'Quelques lignes sur vous', type: 'textarea' },
      { key: 'centres_interet', label: 'Centres d\'intérêt', type: 'interests' }
    ]
  },
  {
    id: 'rencontre',
    title: 'Ma recherche',
    fields: [
      { key: 'interresser_par', label: 'Je recherche', type: 'select', options: [['Femme', 'Une femme'], ['Homme', 'Un homme'], ['Tous', 'Tous']] },
      { key: 'sexe', label: 'Je suis', type: 'select', options: [['Femme', 'Femme'], ['Homme', 'Homme'], ['Trans', 'Trans']] },
      { key: 'age', label: 'Âge', type: 'select', options: range(18, 100), suffix: ' ans', isPermanent: true },
      { key: 'situation_matrimoniale', label: 'Situation', type: 'select', options: [['Celibataire', 'Célibataire'], ['Marie', 'Marié'], ['C\'est complique', 'C\'est compliqué']] },
      { key: 'ville', label: 'Ville', type: 'text', autocomplete: 'address-level2' },
      { key: 'pays', label: 'Pays', type: 'text', autocomplete: 'country-name' }
    ]
  },
  {
    id: 'details',
    title: 'Mes détails',
    fields: [
      {
        key: 'profession', label: 'Profession', type: 'select', options: [
          ['Recherche d\'emploi', 'Recherche d\'emploi'], ['Apprenti', 'Apprenti'], ['Employe', 'Employé'], ['Fonctionnaire', 'Fonctionnaire'],
          ['Femme au foyer', 'Femme au foyer'], ['Retraite', 'Retraité'], ['Independant', 'Indépendant'], ['Etudiant', 'Étudiant']
        ]
      },
      {
        key: 'scolarite', label: 'Études', type: 'select', options: [
          ['En apprentissage', 'En apprentissage'], ['College', 'Collège'], ['Brevet', 'Brevet'], ['Lycee', 'Lycée'],
          ['Faculte/Universite', 'Faculté ou université'], ['Diplome d\'etude superieur', 'Diplôme d\'études supérieures']
        ]
      },
      {
        key: 'langue', label: 'Langue', type: 'select', options: [
          ['Francais', 'Français'], ['Anglais', 'Anglais'], ['Espagnol', 'Espagnol'], ['Allemand', 'Allemand'], ['Italien', 'Italien'],
          ['Portugais', 'Portugais'], ['Neerlandais', 'Néerlandais'], ['Russe', 'Russe'], ['Chinois', 'Chinois'], ['Japonais', 'Japonais'], ['Arabe', 'Arabe']
        ]
      },
      { key: 'taille', label: 'Taille', type: 'select', options: range(90, 230), suffix: ' cm' },
      {
        key: 'forme_du_corps', label: 'Silhouette', type: 'select', options: [
          ['Normal', 'Normale'], ['Fin', 'Fine'], ['Athletique', 'Athlétique'], ['Musclee', 'Musclée'], ['Enrobe', 'Enrobée']
        ]
      },
      {
        key: 'fumeur', label: 'Tabac', type: 'select', options: [
          ['Non fumeur', 'Non fumeur'], ['Ancien fumeur', 'Ancien fumeur'], ['Fumeur occasionnel', 'Fumeur occasionnel'], ['Fumeur regulier', 'Fumeur régulier']
        ]
      }
    ]
  },
  {
    id: 'prive',
    title: 'Mon compte',
    note: 'Votre nom civil, votre e-mail et votre date de naissance ne sont pas affichés aux autres membres.',
    fields: [
      { key: 'username', label: 'Pseudo', type: 'text', validators: [Validators.required, Validators.minLength(3)], autocomplete: 'nickname' },
      { key: 'email', label: 'Adresse email', type: 'email', validators: [Validators.required, Validators.email], autocomplete: 'email' },
      { key: 'prenom', label: 'Prénom', type: 'text', autocomplete: 'given-name' },
      { key: 'nom', label: 'Nom', type: 'text', autocomplete: 'family-name' },
      { key: 'date_anniversaire', label: 'Date de naissance', type: 'date', autocomplete: 'bday' }
    ]
  }
];

/** Ce qui complète le cœur, du plus utile au moins utile. */
export const COMPLETION: { key: keyof Client; label: string; section: SectionId | 'photos' }[] = [
  { key: 'photo_profil', label: 'une photo', section: 'photos' },
  { key: 'description', label: 'quelques lignes sur vous', section: 'presentation' },
  { key: 'centres_interet', label: 'vos centres d\'intérêt', section: 'presentation' },
  { key: 'ville', label: 'votre ville', section: 'rencontre' },
  { key: 'pays', label: 'votre pays', section: 'rencontre' },
  { key: 'age', label: 'votre âge', section: 'rencontre' },
  { key: 'sexe', label: 'qui vous êtes', section: 'rencontre' },
  { key: 'interresser_par', label: 'qui vous recherchez', section: 'rencontre' },
  { key: 'situation_matrimoniale', label: 'votre situation', section: 'rencontre' },
  { key: 'profession', label: 'votre profession', section: 'details' },
  { key: 'langue', label: 'votre langue', section: 'details' },
  { key: 'taille', label: 'votre taille', section: 'details' },
  { key: 'forme_du_corps', label: 'votre silhouette', section: 'details' }
];

const normalize = (value: string) => value.normalize('NFD').replace(/\p{M}/gu, '').trim().toLowerCase();

/** Retrouve l'option enregistrée malgré les accents, les majuscules et les anciens pluriels. */
export function findOption(field: ProfileField, value: unknown): Option | undefined {
  const text = normalize(String(value ?? ''));
  return field.options?.find(([saved, label]) => [saved, label, `${saved}s`].some(known => normalize(known) === text));
}
