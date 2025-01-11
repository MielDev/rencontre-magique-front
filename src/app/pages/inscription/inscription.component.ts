import { Component, OnInit } from '@angular/core';
import { HeaderComponent } from "../layout/header/header.component";
import { FooterComponent } from "../layout/footer/footer.component";
import { FormBuilder, FormGroup, Validators, AbstractControl } from '@angular/forms';
import { ClientService } from '../../services/client.service'; // Chemin vers le service
import { Router, RouterModule } from '@angular/router';
import { ReactiveFormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';

import Swal from 'sweetalert2';

interface ValidationMessages {
  [key: string]: {
    [key: string]: string;
  };
}
@Component({
  selector: 'app-inscription',
  standalone: true,
  imports: [CommonModule, RouterModule, ReactiveFormsModule],
  templateUrl: './inscription.component.html',
  styleUrl: './inscription.component.css'
})

export class InscriptionComponent  {
  showPassword: boolean = false;
  showConfirmPassword: boolean = false;
  ageOptions = Array.from({ length: 82 }, (_, i) => i + 18);
  clientForm!: FormGroup;

  // Messages d'erreur personnalisés
  validationMessages: ValidationMessages = {
    username: {
      required: 'Le nom d\'utilisateur est obligatoire',
      minlength: 'Le nom d\'utilisateur doit contenir au moins 3 caractères'
    },
    nom: {
      minlength: 'Le nom doit contenir au moins 3 caractères'
    },
    prenom: {
      minlength: 'Le prénom doit contenir au moins 3 caractères'
    },
    password: {
      required: 'Le mot de passe est obligatoire',
      minlength: 'Le mot de passe doit contenir au moins 6 caractères',
      pattern: 'Le mot de passe doit contenir au moins une majuscule, une minuscule et un chiffre'
    },
    confirmPassword: {
      required: 'Veuillez confirmer votre mot de passe',
      passwordMismatch: 'Les mots de passe ne correspondent pas'
    },
    email: {
      required: 'L\'adresse email est obligatoire',
      email: 'Veuillez entrer une adresse email valide'
    },
    age: {
      required: 'Veuillez sélectionner votre âge'
    },
    sexe: {
      required: 'Veuillez sélectionner votre genre'
    },
    interresser_par: {
      required: 'Veuillez sélectionner votre préférence'
    },
    terms: {
      required: 'Vous devez accepter les conditions générales pour continuer'
    }
  };

  constructor(
    private fb: FormBuilder,
    private clientService: ClientService,
    private router: Router
  ) {
    this.initForm();
  }

  private initForm(): void {
    this.clientForm = this.fb.group({
      username: ['', [
        Validators.required,
        Validators.minLength(3)
      ]],
      // nom: ['', [Validators.minLength(3)]],
      // prenom: ['', [Validators.minLength(3)]],
      password: ['', [
        Validators.required,
        Validators.minLength(6),
      ]],
      confirmPassword: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]],
      age: ['', Validators.required],
      sexe: ['', Validators.required],
      interresser_par: ['', Validators.required],
      terms: [false, Validators.requiredTrue],
    }, {
      validators: this.passwordMatchValidator
    });

    // Surveiller les changements pour une validation en temps réel
    this.clientForm.valueChanges.subscribe(() => {
      this.onFormValueChanged();
    });
  }

  // Obtenir le message d'erreur pour un champ spécifique
  getErrorMessage(fieldName: string): string {
    const control = this.clientForm.get(fieldName);
    if (control && control.errors && (control.dirty || control.touched)) {
      const errors = Object.keys(control.errors);
      return this.validationMessages[fieldName][errors[0]] || 'Erreur de validation';
    }
    return '';
  }

  // Vérifier si un champ a des erreurs
  hasError(fieldName: string): boolean {
    const control = this.clientForm.get(fieldName);
    return control ? (control.invalid && (control.dirty || control.touched)) : false;
  }

  private passwordMatchValidator(control: AbstractControl) {
    const password = control.get('password');
    const confirmPassword = control.get('confirmPassword');

    if (password && confirmPassword && password.value !== confirmPassword.value) {
      confirmPassword.setErrors({ passwordMismatch: true });
      return { passwordMismatch: true };
    }
    return null;
  }

  private onFormValueChanged(): void {
    Object.keys(this.clientForm.controls).forEach(field => {
      const control = this.clientForm.get(field);
      if (control && control.dirty && control.invalid) {
        this.getErrorMessage(field);
      }
    });
  }

  onSubmit(): void {
    if (this.clientForm.valid) {
      Swal.fire({
        title: 'Création du compte',
        text: 'Veuillez patienter...',
        allowOutsideClick: false,
        didOpen: () => {
          Swal.showLoading();
        }
      });

      this.clientService.createClient(this.clientForm.value).subscribe({
        next: () => {
          Swal.fire({
            icon: 'success',
            title: 'Bienvenue !',
            text: 'Votre compte a été créé avec succès.',
            timer: 2000,
            showConfirmButton: false
          }).then(() => {
            this.router.navigate(['/connexion']);
          });
        },
        error: (error) => {
          let errorMessage = 'Une erreur est survenue lors de la création du compte.';

          // Gestion personnalisée des erreurs du serveur
          if (error.error?.message) {
            switch (error.error.message) {
              case 'EMAIL_EXISTS':
                errorMessage = 'Cette adresse email est déjà utilisée.';
                break;
              case 'USERNAME_EXISTS':
                errorMessage = 'Ce nom d\'utilisateur est déjà pris.';
                break;
              default:
                errorMessage = error.error.message;
            }
          }

          Swal.fire({
            icon: 'error',
            title: 'Oops...',
            text: errorMessage,
            confirmButtonText: 'Réessayer'
          });
        }
      });
    } else {
      // Marquer tous les champs comme touchés pour afficher les erreurs
      Object.keys(this.clientForm.controls).forEach(key => {
        const control = this.clientForm.get(key);
        control?.markAsTouched();
      });

      // Afficher un message plus convivial
      Swal.fire({
        icon: 'warning',
        title: 'Formulaire incomplet',
        text: 'Certains champs ne sont pas correctement remplis. Veuillez vérifier les informations en rouge.',
        confirmButtonText: 'Compris'
      });
    }
  }
}