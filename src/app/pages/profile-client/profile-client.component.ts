import { Component, ElementRef, ViewChild, ViewEncapsulation } from '@angular/core';
import { ClientService } from '../../services/client.service';
import { AuthService } from '../../services/auth.service';
import { Client } from '../../interfaces/client';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { FormGroup, FormBuilder } from '@angular/forms';
import Swal from 'sweetalert2';
import { RouterLink } from '@angular/router';
import { HeartLoaderComponent } from "../heart-loader/heart-loader.component";

@Component({
  selector: 'app-profile-client',
  standalone: true,
  imports: [RouterLink, CommonModule, FormsModule, ReactiveFormsModule, HeartLoaderComponent],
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
  isDarkMode: boolean = false;
  isLoading = false;
  selectedFiles: { [key: string]: File | null } = {};
  @ViewChild('photoProfilInput') photoProfilInput!: ElementRef;
  @ViewChild('photo1Input') photo1Input!: ElementRef;
  @ViewChild('photo2Input') photo2Input!: ElementRef;
  @ViewChild('photo3Input') photo3Input!: ElementRef;
  @ViewChild('photo4Input') photo4Input!: ElementRef;

  constructor(
    private authService: AuthService,
    private clientService: ClientService,
    private fb: FormBuilder
  ) {
    this.profileForm = this.fb.group({
      nom: [''],
      prenom: [''],
      email: [''],
      password: [''],
      sexe: [''],
      interresser_par: [''],
      situation_matrimoniale: [''],
      scolarite: [''],
      profession: [''],
      langue: [''],
      taille: [''],
      forme_du_corps: [''],
      fumeur: [''],
      ville: [''],
      pays: [''],
      age: [''],
      date_anniversaire: [''],
      description: [['']],
      photo_profil: [null] , // Initialisé à null pour le fichier
      photo1: [null],
      photo2: [null],
      photo3: [null],
      photo4: [null]
      
    });
  }

  ngOnInit() {
    this.isLoading = true; // Début du chargement
    this.clientInfo = this.authService.getUserInfo();

    this.clientService.getAllClients().subscribe({
      next: (clients: Client[]) => {
        this.clients = clients;
        this.clientLog = this.clients.find(client => client.id === this.clientInfo?.userId) || null;
        this.isLoading = false; // Fin du chargement
      },
      error: (error) => {
        console.error('Erreur lors de la récupération des clientistrateurs:', error);
        this.isLoading = false; // Fin du chargement en cas d'erreur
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
      case 'photo1':
        if (this.photo1Input) {
          this.photo1Input.nativeElement.value = '';
        }
        break;
      case 'photo2':
        if (this.photo2Input) {
          this.photo2Input.nativeElement.value = '';
        }
        break;
      case 'photo3':
        if (this.photo3Input) {
          this.photo3Input.nativeElement.value = '';
        }
        break;
      case 'photo4':
        if (this.photo4Input) {
          this.photo4Input.nativeElement.value = '';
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
        pays: compte_client.pays,
        photo_profil: compte_client.photo_profil,
        photo1: compte_client.photo1,
        photo2: compte_client.photo2,
        photo3: compte_client.photo3,
        photo4: compte_client.photo4,
        date_anniversaire: compte_client.date_anniversaire,
        description: compte_client.description
      });
    }
  }
  
  
  // Modifiez la méthode enregistrerCompte_client :
  enregistrerCompte_client(clientId: number): void {
    if (this.profileForm.invalid) {
      Swal.fire('Erreur', 'Veuillez remplir correctement tous les champs requis.', 'error');
      return;
    }

    this.isLoading = true;
    if (!this.currentCompte_ClientId) {
      Swal.fire('Erreur', 'ID du compte client non trouvé.', 'error');
      return;
    }

    const formData = new FormData();
    const formValues = this.profileForm.value;

    // Ajout des champs au FormData
    Object.keys(formValues).forEach(key => {
      // Gestion spéciale pour tous les champs de type File
      if (['photo_profil', 'photo1', 'photo2', 'photo3', 'photo4'].includes(key)) {
        if (formValues[key] instanceof File) {
          formData.append(key, formValues[key]);
        }
      } else if (formValues[key] !== null && formValues[key] !== undefined) {
        // Pour les autres champs
        if (typeof formValues[key] === 'boolean') {
          formData.append(key, formValues[key].toString());
        } else {
          formData.append(key, formValues[key]);
        }
      }
    });

    // Ajout de l'ID dans le FormData
    formData.append('id', this.currentCompte_ClientId.toString());

    // Appel au service avec gestion d'erreur améliorée
    this.clientService.updateClient(this.currentCompte_ClientId.toString(), formData).subscribe({
      next: (response) => {
        this.isLoading = false; // Fin du chargement
        Swal.fire({
          title: 'Succès',
          text: 'Profil mis à jour avec succès',
          icon: 'success',
          confirmButtonText: 'OK'
        }).then(() => {
          this.isModalOpen = false;
          this.ngOnInit(); // Rafraîchir les données
        });
      },
      error: (error) => {
        this.isLoading = false; // Fin du chargement en cas d'erreur
        console.error('Erreur lors de la mise à jour:', error);
        Swal.fire({
          title: 'Erreur',
          text: 'Une erreur est survenue lors de la mise à jour du profil',
          icon: 'error',
          confirmButtonText: 'OK'
        });
      }
    });
  }


closeModal() {
    this.isModalOpen = false;
}

saveChanges() {
    console.log('Profil mis à jour :', this.clientLog);
    this.closeModal();
}
}
