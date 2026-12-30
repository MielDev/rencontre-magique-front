/** Mêmes codes que utils/interests.js, dans l'API. */
export const INTERESTS = [
  { code: 'voyages', label: 'Voyages' },
  { code: 'cuisine', label: 'Cuisine' },
  { code: 'sport', label: 'Sport' },
  { code: 'musique', label: 'Musique' },
  { code: 'cinema', label: 'Cinéma' },
  { code: 'lecture', label: 'Lecture' },
  { code: 'nature', label: 'Nature' },
  { code: 'art', label: 'Art' },
  { code: 'danse', label: 'Danse' },
  { code: 'animaux', label: 'Animaux' },
  { code: 'jeux', label: 'Jeux' },
  { code: 'bien-etre', label: 'Bien-être' },
];

/** « voyages,cinema » devient ['Voyages', 'Cinéma']. */
export function getInterestLabels(value: string | null | undefined): string[] {
  const codes = (value || '').split(',');
  return INTERESTS.filter(interest => codes.includes(interest.code)).map(interest => interest.label);
}

/** Ajoute ou retire un code, sans modifier la liste reçue. */
export function toggleInterest(codes: string[], code: string): string[] {
  return codes.includes(code) ? codes.filter(item => item !== code) : [...codes, code];
}
