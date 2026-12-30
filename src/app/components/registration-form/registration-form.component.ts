import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import { AbstractControl, FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import Swal from 'sweetalert2';

import { AuthService } from '../../services/auth.service';

interface ValidationMessages {
  [key: string]: {
    [key: string]: string;
  };
}

interface RegistrationLocation {
  geolocalisation: string;
  geolocationAccuracy: number | null;
}

@Component({
  selector: 'app-registration-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './registration-form.component.html',
  styleUrl: './registration-form.component.css'
})
export class RegistrationFormComponent {
  @Input() submitLabel = 'S’inscrire gratuitement';
  @Input() title = 'Créer mon compte';
  @Input() eyebrow = 'Profil membre';

  showPassword = false;
  showConfirmPassword = false;
  ageOptions = Array.from({ length: 82 }, (_, i) => i + 18);
  clientForm: FormGroup;

  validationMessages: ValidationMessages = {
    username: {
      required: 'Le pseudo est obligatoire',
      minlength: 'Le pseudo doit contenir au moins 3 caractères'
    },
    password: {
      required: 'Le mot de passe est obligatoire',
      minlength: 'Le mot de passe doit contenir au moins 6 caractères'
    },
    confirmPassword: {
      required: 'Veuillez confirmer votre mot de passe',
      passwordMismatch: 'Les mots de passe ne correspondent pas'
    },
    email: {
      required: 'L’adresse email est obligatoire',
      email: 'Veuillez entrer une adresse email valide'
    },
    age: {
      required: 'Veuillez choisir votre âge'
    },
    sexe: {
      required: 'Veuillez choisir votre genre'
    },
    interresser_par: {
      required: 'Veuillez choisir votre préférence'
    },
    terms: {
      required: 'Vous devez accepter les conditions générales et la politique de confidentialité'
    },
    locationConsent: {
      required: 'Vous devez accepter la vérification de localisation pour continuer'
    }
  };

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router
  ) {
    this.clientForm = this.fb.group({
      username: ['', [Validators.required, Validators.minLength(3)]],
      password: ['', [Validators.required, Validators.minLength(6)]],
      confirmPassword: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]],
      age: ['', Validators.required],
      sexe: ['', Validators.required],
      interresser_par: ['', Validators.required],
      terms: [false, Validators.requiredTrue],
      locationConsent: [false, Validators.requiredTrue],
    }, {
      validators: this.passwordMatchValidator
    });
  }

  getErrorMessage(fieldName: string): string {
    const control = this.clientForm.get(fieldName);

    if (control?.errors && (control.dirty || control.touched)) {
      const firstError = Object.keys(control.errors)[0];
      return this.validationMessages[fieldName]?.[firstError] || 'Erreur de validation';
    }

    return '';
  }

  hasError(fieldName: string): boolean {
    const control = this.clientForm.get(fieldName);
    return control ? control.invalid && (control.dirty || control.touched) : false;
  }

  async onSubmit(): Promise<void> {
    if (!this.clientForm.valid) {
      this.markFormAsTouched();

      Swal.fire({
        icon: 'warning',
        title: 'Formulaire incomplet',
        text: 'Certains champs ne sont pas correctement remplis. Veuillez vérifier les informations en rouge.',
        confirmButtonText: 'Compris'
      });
      return;
    }

    Swal.fire({
      title: 'Création du compte',
      text: 'Veuillez patienter...',
      allowOutsideClick: false,
      didOpen: () => {
        Swal.showLoading();
      }
    });

    const payload = await this.buildRegistrationPayload();

    this.authService.registerClient(payload).subscribe({
      next: ({ token }) => {
        // Le nouveau membre entre directement, sans ressaisir ses identifiants.
        sessionStorage.setItem('token', token);
        Swal.fire({
          icon: 'success',
          title: 'Bienvenue !',
          text: 'Votre compte a été créé avec succès.',
          timer: 2000,
          showConfirmButton: false
        }).then(() => {
          this.router.navigate(['/dashboard']);
        });
      },
      error: (error) => {
        Swal.fire({
          icon: 'error',
          title: 'Inscription impossible',
          text: this.getRegistrationErrorMessage(error),
          confirmButtonText: 'Réessayer'
        });
      }
    });
  }

  private passwordMatchValidator(control: AbstractControl) {
    const password = control.get('password');
    const confirmPassword = control.get('confirmPassword');

    if (password && confirmPassword && password.value !== confirmPassword.value) {
      confirmPassword.setErrors({ passwordMismatch: true });
      return { passwordMismatch: true };
    }

    // L'erreur posée ci-dessus doit partir aussi quand on corrige le premier champ.
    if (confirmPassword?.hasError('passwordMismatch')) {
      confirmPassword.setErrors(null);
    }

    return null;
  }

  private markFormAsTouched(): void {
    Object.keys(this.clientForm.controls).forEach(key => {
      this.clientForm.get(key)?.markAsTouched();
    });
  }

  private async buildRegistrationPayload(): Promise<{ email: string; password: string; [key: string]: any }> {
    const { confirmPassword, terms, locationConsent, ...clientData } = this.clientForm.value;
    const acceptedAt = new Date().toISOString();
    const location = await this.getOptionalBrowserLocation();

    return {
      ...clientData,
      ...(location || {}),
      termsAccepted: terms,
      privacyAccepted: terms,
      locationConsentAccepted: locationConsent,
      termsAcceptedAt: terms ? acceptedAt : null,
      privacyAcceptedAt: terms ? acceptedAt : null,
      locationConsentAt: locationConsent ? acceptedAt : null
    };
  }

  private getOptionalBrowserLocation(): Promise<RegistrationLocation | null> {
    if (!this.clientForm.get('locationConsent')?.value || !('geolocation' in navigator)) {
      return Promise.resolve(null);
    }

    return new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const latitude = Number(position.coords.latitude.toFixed(3));
          const longitude = Number(position.coords.longitude.toFixed(3));

          resolve({
            geolocalisation: `${latitude},${longitude}`,
            geolocationAccuracy: Number.isFinite(position.coords.accuracy)
              ? Math.round(position.coords.accuracy)
              : null
          });
        },
        () => resolve(null),
        {
          enableHighAccuracy: false,
          maximumAge: 5 * 60 * 1000,
          timeout: 6000
        }
      );
    });
  }

  private getRegistrationErrorMessage(error: any): string {
    const backendMessage = error.backendError?.message || error.backendError?.error || error.error?.message;

    switch (backendMessage) {
      case 'EMAIL_EXISTS':
      case 'L email est deja utilise':
        return 'Cette adresse email est déjà utilisée.';
      case 'USERNAME_EXISTS':
        return 'Ce pseudo est déjà pris.';
      case 'TERMS_AND_PRIVACY_REQUIRED':
        return 'Vous devez accepter les conditions générales et la politique de confidentialité.';
      case 'LOCATION_CONSENT_REQUIRED':
        return 'Vous devez accepter la vérification de localisation.';
      case 'COUNTRY_BLOCKED':
        return 'Votre pays n’est pas autorisé à accéder à cette plateforme.';
      case 'COUNTRY_UNKNOWN_BLOCKED':
        return 'Votre pays n’a pas pu être vérifié. L’accès à la plateforme est bloqué.';
      case 'IP_BLOCKED':
        return 'Cette connexion a été bloquée pour des raisons de sécurité.';
      default:
        return backendMessage || 'Une erreur est survenue lors de la création du compte.';
    }
  }
}
