export interface Interest {
  code: string;
  label: string;
}

/** Réglés dans le back-office, page Paramètres. Remplis par SettingsService au démarrage. */
export const INTERESTS: Interest[] = [];

/** Garde le même tableau : les pages déjà ouvertes voient la nouvelle liste. */
export function setInterests(interests: Interest[]): void {
  INTERESTS.splice(0, INTERESTS.length, ...interests);
}

/** « voyages,cinema » devient ['Voyages', 'Cinéma']. */
export function getInterestLabels(value: string | null | undefined): string[] {
  const codes = (value || '').split(',');
  return INTERESTS.filter(interest => codes.includes(interest.code)).map(interest => interest.label);
}

/** Ajoute ou retire un code, sans modifier la liste reçue. */
export function toggleInterest(codes: string[], code: string): string[] {
  return codes.includes(code) ? codes.filter(item => item !== code) : [...codes, code];
}
