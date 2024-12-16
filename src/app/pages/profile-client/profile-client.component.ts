import { Component, ElementRef, ViewChild, ViewEncapsulation } from '@angular/core';
import { ClientService } from '../../services/client.service';
import { AuthService } from '../../services/auth.service';
import { Client } from '../../interfaces/client';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { FormGroup, FormBuilder } from '@angular/forms';
import Swal from 'sweetalert2';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-profile-client',
  standalone: true,
  imports: [RouterLink, CommonModule, FormsModule, ReactiveFormsModule],
  templateUrl: './profile-client.component.html',
  styleUrl: './profile-client.component.css',
  encapsulation: ViewEncapsulation.ShadowDom // Par défaut, pour encapsuler les styles

})
export class ProfileClientComponent {

  clientInfo: any = {};  // Contient les infos de l'clientistrateur connecté
  clientLog: Client | null = null;  // Les informations détaillées de l'client
  clients: Client[] = [];  // Liste de tous les clientistrateurs
  isModalOpen = false;
  profileForm: FormGroup;
  currentCompte_ClientId: number | null = null;
  selectedImage: string | null = null;

  selectedFiles: { [key: string]: File | null } = {};
  @ViewChild('photoProfilInput') photoProfilInput!: ElementRef;

  constructor(
    private authService: AuthService,
    private clientService: ClientService,
    private fb: FormBuilder
  ) {
    this.profileForm = this.fb.group({
      nom:[''],
      prenom:[''],
      interresser_par: [''],
      situation_matrimoniale: [''],
      scolarite: [''],
      profession: [''],
      langue: [''],
      taille: [''],
      forme_du_corps: [''],
      fumeur: [false],
      ville: [''],
      age: [''],
      photo_profil: ['']
    });
  }

  ngOnInit() {
    this.clientInfo = this.authService.getUserInfo();  // Récupère les infos de l'utilisateur connecté
    console.log("Récupère les infos de l'utilisateur connecté", this.clientInfo);

    // Récupère la liste de tous les clientistrateurs
    this.clientService.getAllClients().subscribe({
      next: (clients: Client[]) => {
        this.clients = clients;
        console.log('Liste des clientistrateurs:', this.clients);

        // Trouve l'clientistrateur connecté en comparant les IDs
        this.clientLog = this.clients.find(client => client.id === this.clientInfo?.userId) || null;

        if (this.clientLog) {
          console.log('Client trouvé:', this.clientLog);
        } else {
          console.error('Clientistrateur non trouvé.');
        }
      },
      error: (error) => {
        console.error('Erreur lors de la récupération des clientistrateurs:', error);
      }
    });
  }

    // Méthode pour gérer la sélection de fichiers
    onFileSelected(event: any, controlName: string) {
      const input = event.target as HTMLInputElement;
      
      if (input.files && input.files.length > 0) {
        const file = input.files[0];
        const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
        const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/gif'];
  
        // Validation du fichier
        if (file.size > MAX_FILE_SIZE) {
          this.showError('La taille du fichier dépasse 5Mo');
          this.resetFileInput(controlName);
          return;
        }
  
        if (!ALLOWED_TYPES.includes(file.type)) {
          this.showError('Type de fichier non autorisé');
          this.resetFileInput(controlName);
          return;
        }
  
        // Mise à jour du formulaire sans utiliser setValue/patchValue
        const control = this.profileForm.get(controlName);
        if (control) {
          control.setValue(file);
        }
      }
    }

    
   resetFileInput(controlName: string) {
    // Réinitialisation de l'input via la référence ViewChild
    switch(controlName) {
      case 'photo_profil':
        if (this.photoProfilInput) {
          this.photoProfilInput.nativeElement.value = '';
        } 
        break;
    }
    
    // Réinitialisation de la valeur du formulaire
    const control = this.profileForm.get(controlName);
    if (control) {
      control.setValue(null);
    }
  }

  showError(message: string) {
    Swal.fire('Erreur', message, 'error');
  }
  

  modifierClientLog(compte_clientId: number): void {
    this.currentCompte_ClientId = compte_clientId;
    this.isModalOpen = true;
    const compte_client = this.clients.find(a => a.id === compte_clientId);
    if (compte_client) {
      this.profileForm.patchValue({
        nom: compte_client.nom,
        prenom: compte_client.prenom,
        age: compte_client.age,
        sexe: compte_client.sexe,
        email: compte_client.email,
        password: compte_client.password,
        interresser_par: compte_client.interresser_par,
        situation_matrimoniale: compte_client.situation_matrimoniale,
        scolarite: compte_client.scolarite,
        profession: compte_client.profession,
        langue: compte_client.langue,
        taille: compte_client.taille,
        forme_du_corps: compte_client.forme_du_corps,
        fumeur: compte_client.fumeur,
        ville: compte_client.ville,
        photo_profil: compte_client.photo_profil
      });
    }
  }
  
  
  
  enregistrerCompte_client(): void {
    console.log('Début de enregistrerCompte_moderateur');
  
    if (this.profileForm.invalid) {
      console.log('Formulaire invalide:', this.profileForm.errors);
      Object.keys(this.profileForm.controls).forEach(key => {
        const control = this.profileForm.get(key);
        if (control?.errors) {
          console.log(`Erreur dans le champ ${key}:`, control.errors);
        }
      });
      return;
    }
  
    console.log('Formulaire valide, préparation des données');
    const formData = new FormData();
    console.log('Formulaire valide, préparation des données', formData );
    const formValues = this.profileForm.value;
    console.log('Valeurs du formulaire:', formValues);
  
    // Ajouter tous les champs au FormData
    Object.keys(formValues).forEach(key => {
      if (formValues[key] instanceof File) {
        formData.append(key, formValues[key], formValues[key].name);
      } else if (formValues[key] !== null && formValues[key] !== undefined) {
        formData.append(key, formValues[key]);
      }
    });
  
    if (this.currentCompte_ClientId) {
      console.log('Envoi de la mise à jour pour le client ID:', this.currentCompte_ClientId);
      this.clientService.updateClient(this.currentCompte_ClientId.toString(), formData).subscribe({
        next: () => {
          console.log('Mise à jour réussie');
          this.ngOnInit();
          Swal.fire('Succès', 'Compte modérateur mis à jour avec succès.', 'success');
          this.isModalOpen = false;
        },
        error: (error) => {
          console.error('Erreur lors de la mise à jour:', error);
          Swal.fire('Erreur', 'Échec de la mise à jour de votre Profil .', 'error');
        }
      });
    } else {
      console.error('currentCompte_ClientId est null ou undefined');
    }
  }
  


closeModal() {
    this.isModalOpen = false;
}

saveChanges() {
    console.log('Profil mis à jour :', this.clientLog);
    this.closeModal();
}
}
