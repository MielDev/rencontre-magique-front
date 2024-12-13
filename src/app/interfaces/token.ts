import { JwtPayload } from 'jwt-decode';

// Déclaration de l'interface MyToken
export interface Token extends JwtPayload {
  name: string;
  exp: number;
  role: string;
  nom: string;
  prenom: string;
  userId: string;

}
