import { environment } from './environments/environment';

interface Pictured {
  photo_profil?: string | null;
  sexe?: string | null;
}

/** Adresse complète d'une photo enregistrée sur le serveur. */
export function resolvePhoto(photo: string): string {
  return /^(https?:|data:|blob:|\/)/i.test(photo) ? photo : `${environment.urlDocBackend}/${photo.replace(/\\/g, '/')}`;
}

/** Dessin affiché sans photo. Selon le formulaire d'origine, un homme est « Homme », « homme » ou « Masculin ». */
export function getDefaultPhoto(sexe: string | null | undefined): string {
  return /^[hm]/i.test(sexe ?? '') ? '/img/homme.com.png' : '/img/femme.png';
}

export function getProfilePhoto(profile: Pictured | null | undefined): string {
  return profile?.photo_profil ? resolvePhoto(profile.photo_profil) : getDefaultPhoto(profile?.sexe);
}
