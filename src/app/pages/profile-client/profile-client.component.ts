import { PhotoFallbackDirective } from '../../directives/photo-fallback.directive';
import { Component, ElementRef, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import Swal from 'sweetalert2';

import { getInterestLabels, INTERESTS, toggleInterest } from '../../interests';
import { AuthService } from '../../services/auth.service';
import { ClientService } from '../../services/client.service';
import { Client } from '../../interfaces/client';
import { HeartLoaderComponent } from '../heart-loader/heart-loader.component';

type ClientFieldConfig = {
  label: string;
  key: keyof Client;
  icon: string;
  suffix?: string;
};

@Component({
  selector: 'app-profile-client',
  standalone: true,
  imports: [PhotoFallbackDirective, RouterLink, CommonModule, FormsModule, ReactiveFormsModule, HeartLoaderComponent],
  templateUrl: './profile-client.component.html',
  styleUrl: './profile-client.component.css',
})
export class ProfileClientComponent implements OnInit {
  clientInfo: any = {};
  clientLog: Client | null = null;
  clients: Client[] = [];
  isModalOpen = false;
  profileForm: FormGroup;
  currentCompte_ClientId: number | null = null;
  isDarkMode = false;
  isLoading = false;
  selectedFiles: Record<string, File | null> = {};

  private readonly fileControlNames = ['photo_profil', 'photo1', 'photo2', 'photo3', 'photo4'];

  readonly publicInfoFields: ClientFieldConfig[] = [
    { label: 'Je recherche', key: 'interresser_par', icon: 'bi-search-heart' },
    { label: 'Situation', key: 'situation_matrimoniale', icon: 'bi-heart' },
    { label: 'Profession', key: 'profession', icon: 'bi-briefcase' },
    { label: 'Scolarité', key: 'scolarite', icon: 'bi-mortarboard' },
    { label: 'Langue', key: 'langue', icon: 'bi-translate' },
    { label: 'Taille', key: 'taille', icon: 'bi-rulers', suffix: ' cm' },
    { label: 'Silhouette', key: 'forme_du_corps', icon: 'bi-person-standing' },
    { label: 'Fumeur', key: 'fumeur', icon: 'bi-slash-circle' },
    { label: 'Pays', key: 'pays', icon: 'bi-flag' },
    { label: 'Ville', key: 'ville', icon: 'bi-geo-alt' },
    { label: 'Âge', key: 'age', icon: 'bi-calendar-heart', suffix: ' ans' },
    { label: 'Sexe', key: 'sexe', icon: 'bi-gender-ambiguous' },
  ];

  readonly privateInfoFields: ClientFieldConfig[] = [
    { label: 'Nom civil', key: 'nom', icon: 'bi-person-vcard' },
    { label: 'Prénom civil', key: 'prenom', icon: 'bi-person-vcard' },
    { label: 'Date de naissance', key: 'date_anniversaire', icon: 'bi-calendar-date' },
    { label: 'Adresse e-mail', key: 'email', icon: 'bi-envelope' },
  ];

  readonly interests = INTERESTS;
  readonly getInterestLabels = getInterestLabels;

  @ViewChild('photoProfilInput') photoProfilInput!: ElementRef<HTMLInputElement>;
  @ViewChild('photo1Input') photo1Input!: ElementRef<HTMLInputElement>;
  @ViewChild('photo2Input') photo2Input!: ElementRef<HTMLInputElement>;
  @ViewChild('photo3Input') photo3Input!: ElementRef<HTMLInputElement>;
  @ViewChild('photo4Input') photo4Input!: ElementRef<HTMLInputElement>;

  constructor(
    private authService: AuthService,
    private clientService: ClientService,
    private fb: FormBuilder
  ) {
    this.profileForm = this.fb.group({
      username: [''],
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
      centres_interet: [[] as string[]],
      taille: [''],
      forme_du_corps: [''],
      fumeur: [''],
      ville: [''],
      pays: [''],
      age: [''],
      date_anniversaire: [''],
      description: [''],
      photo_profil: [null],
      photo1: [null],
      photo2: [null],
      photo3: [null],
      photo4: [null],
    });
  }

  ngOnInit(): void {
    this.loadCurrentClient();
  }

  async deleteAccount(): Promise<void> {
    const coins = Number(this.clientLog?.jeton || 0);
    const coinsText = coins > 0 ? ` Vos ${coins} jeton${coins > 1 ? 's' : ''} seront perdus.` : '';

    const { isConfirmed } = await Swal.fire({
      icon: 'warning',
      title: 'Supprimer votre compte ?',
      text: `Votre profil, vos photos et vos messages seront effacés définitivement.${coinsText} Saisissez votre mot de passe pour confirmer.`,
      input: 'password',
      inputPlaceholder: 'Votre mot de passe',
      inputAttributes: { autocomplete: 'current-password', 'aria-label': 'Votre mot de passe' },
      showCancelButton: true,
      confirmButtonText: 'Supprimer définitivement',
      cancelButtonText: 'Annuler',
      confirmButtonColor: 'var(--el-erreur)',
      cancelButtonColor: 'var(--el-gris)',
      reverseButtons: true,
      showLoaderOnConfirm: true,
      allowOutsideClick: () => !Swal.isLoading(),
      preConfirm: async (password: string) => {
        if (!password) {
          Swal.showValidationMessage('Saisissez votre mot de passe.');
          return false;
        }
        try {
          await firstValueFrom(this.clientService.deleteCurrentClient(password));
          return true;
        } catch (error: any) {
          Swal.showValidationMessage(error?.backendError?.message || 'La suppression a échoué. Réessayez plus tard.');
          return false;
        }
      },
    });

    if (isConfirmed) {
      this.authService.logout();
      Swal.fire({
        icon: 'success',
        title: 'Compte supprimé',
        text: 'Vos informations ont été effacées.',
        confirmButtonColor: 'var(--el-bordeaux)',
      });
    }
  }

  loadCurrentClient(): void {
    this.isLoading = true;
    this.clientInfo = this.authService.getUserInfo();

    this.clientService.getCurrentClient().subscribe({
      next: (client: Client) => {
        this.clientLog = client;
        this.clients = client ? [client] : [];
        this.isLoading = false;
      },
      error: (error) => {
        this.isLoading = false;
        if (this.authService.handleInvalidSession(error)) {
          return;
        }

        console.error('Erreur lors de la recuperation du client:', error);
      },
    });
  }

  getProfileImage(client: Client | null = this.clientLog): string {
    if (!client) {
      return '/img/femme.png';
    }

    return client.photo_profil || (client.sexe === 'Homme' ? '/img/homme.com.png' : '/img/femme.png');
  }

  getDisplayValue(client: Client | null, key: keyof Client, suffix = ''): string {
    const value = client?.[key];

    if (value === null || value === undefined || value === '') {
      return 'Non renseigné';
    }

    return `${value}${suffix}`;
  }

  getLocation(client: Client | null = this.clientLog): string {
    const location = [client?.ville, client?.pays].filter(Boolean).join(', ');
    return location || 'Localisation non renseignée';
  }

  getGalleryImages(client: Client | null = this.clientLog): string[] {
    if (!client) {
      return [];
    }

    const fallback = this.getProfileImage(client);
    return [client.photo_profil, client.photo1, client.photo2, client.photo3, client.photo4]
      .filter((photo): photo is string => !!photo)
      .slice(0, 5)
      .concat(fallback)
      .filter((photo, index, photos) => photos.indexOf(photo) === index)
      .slice(0, 5);
  }

  getCompletionPercent(client: Client | null = this.clientLog): number {
    if (!client) {
      return 0;
    }

    const fields: Array<keyof Client> = [
      'photo_profil',
      'description',
      'ville',
      'pays',
      'age',
      'sexe',
      'interresser_par',
      'situation_matrimoniale',
      'profession',
      'langue',
      'taille',
      'forme_du_corps',
    ];

    const completedFields = fields.filter(field => {
      const value = client[field];
      return value !== null && value !== undefined && value !== '';
    }).length;

    return Math.round((completedFields / fields.length) * 100);
  }

  getCompletionMessage(): string {
    const percent = this.getCompletionPercent();

    if (percent >= 85) {
      return 'Votre profil est complet.';
    }

    if (this.clientLog?.photo_profil && this.clientLog?.description) {
      return 'Encore quelques détails et votre profil sera complet.';
    }

    return 'Ajoutez une photo et une description pour vous présenter.';
  }

  hasInterest(code: string): boolean {
    return (this.profileForm.value.centres_interet || []).includes(code);
  }

  toggleInterest(code: string): void {
    const control = this.profileForm.get('centres_interet');
    control?.setValue(toggleInterest(control.value || [], code));
  }

  getSelectedFileName(controlName: string): string {
    return this.selectedFiles[controlName]?.name || '';
  }

  onFileSelected(event: Event, controlName: string): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];

    if (!file) {
      this.selectedFiles[controlName] = null;
      return;
    }

    const maxFileSize = 5 * 1024 * 1024;
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];

    if (file.size > maxFileSize) {
      this.showError('La taille du fichier dépasse 5 Mo');
      this.resetFileInput(controlName);
      return;
    }

    if (!allowedTypes.includes(file.type)) {
      this.showError('Type de fichier non autorisé. Utilisez JPG, PNG, WEBP ou GIF.');
      this.resetFileInput(controlName);
      return;
    }

    this.selectedFiles[controlName] = file;
  }

  resetFileInput(controlName: string): void {
    const inputMap: Record<string, ElementRef<HTMLInputElement> | undefined> = {
      photo_profil: this.photoProfilInput,
      photo1: this.photo1Input,
      photo2: this.photo2Input,
      photo3: this.photo3Input,
      photo4: this.photo4Input,
    };

    const inputRef = inputMap[controlName];
    if (inputRef) {
      inputRef.nativeElement.value = '';
    }

    this.selectedFiles[controlName] = null;
    this.profileForm.get(controlName)?.setValue(null);
  }

  showError(message: string): void {
    Swal.fire('Erreur', message, 'error');
  }

  modifierClientLog(compteClientId: number): void {
    this.currentCompte_ClientId = compteClientId;
    this.isModalOpen = true;
    this.selectedFiles = {};

    const compteClient = this.clients.find(client => client.id === compteClientId);
    if (!compteClient) {
      return;
    }

    this.profileForm.patchValue({
      username: compteClient.username,
      nom: compteClient.nom,
      prenom: compteClient.prenom,
      age: compteClient.age,
      sexe: compteClient.sexe,
      email: compteClient.email,
      password: '',
      // Anciennes valeurs au pluriel : la liste utilise celles de l'inscription.
      interresser_par: compteClient.interresser_par?.replace(/^(Femme|Homme)s$/, '$1'),
      situation_matrimoniale: compteClient.situation_matrimoniale,
      scolarite: compteClient.scolarite,
      profession: compteClient.profession,
      langue: compteClient.langue,
      centres_interet: (compteClient.centres_interet || '').split(',').filter(Boolean),
      taille: compteClient.taille,
      forme_du_corps: compteClient.forme_du_corps,
      fumeur: compteClient.fumeur,
      ville: compteClient.ville,
      pays: compteClient.pays,
      photo_profil: null,
      photo1: null,
      photo2: null,
      photo3: null,
      photo4: null,
      date_anniversaire: compteClient.date_anniversaire,
      description: compteClient.description,
    });
  }

  enregistrerCompte_client(clientId: number): void {
    if (this.profileForm.invalid) {
      Swal.fire('Erreur', 'Veuillez remplir correctement tous les champs requis.', 'error');
      return;
    }

    this.isLoading = true;
    if (!this.currentCompte_ClientId || this.currentCompte_ClientId !== clientId) {
      this.isLoading = false;
      Swal.fire('Erreur', 'ID du compte client non trouvé.', 'error');
      return;
    }

    const formData = new FormData();
    const formValues = this.profileForm.value;

    Object.keys(formValues).forEach(key => {
      if (this.fileControlNames.includes(key)) {
        return;
      }

      const value = formValues[key];
      if (key === 'password' && !value) {
        return;
      }

      if (value !== null && value !== undefined) {
        formData.append(key, typeof value === 'boolean' ? value.toString() : value);
      }
    });

    this.fileControlNames.forEach(controlName => {
      const file = this.selectedFiles[controlName];
      if (file instanceof File) {
        formData.append(controlName, file);
      }
    });

    formData.append('id', this.currentCompte_ClientId.toString());

    this.clientService.updateClient(this.currentCompte_ClientId.toString(), formData).subscribe({
      next: (updatedClient: Client) => {
        this.clientLog = updatedClient;
        this.clients = updatedClient ? [updatedClient] : [];
        this.selectedFiles = {};
        this.isLoading = false;

        Swal.fire({
          title: 'Succès',
          text: 'Profil mis à jour avec succès',
          icon: 'success',
          confirmButtonText: 'OK',
        }).then(() => {
          this.isModalOpen = false;
          this.loadCurrentClient();
        });
      },
      error: (error) => {
        this.isLoading = false;
        console.error('Erreur lors de la mise a jour:', error);
        Swal.fire({
          title: 'Erreur',
          text: 'Une erreur est survenue lors de la mise à jour du profil',
          icon: 'error',
          confirmButtonText: 'OK',
        });
      },
    });
  }

  closeModal(): void {
    this.isModalOpen = false;
    this.selectedFiles = {};
  }
}
