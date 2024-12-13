export interface Client {
    id: number;
    nom: string;
    prenom: string;
    email: string;
    password: string;
    role: string;
    sexe: string;
    age: number;
    ville: string;
    interresser_par: string;
    situation_matrimoniale: string;
    taille: number;
    forme_du_corps: string;
    langue: string;
    fumeur: boolean;
    scolarite: string;
    profession: string;
    photo_profil: string;
    isDeleted: boolean;
    createdAt: string;
    updatedAt: string;
  }