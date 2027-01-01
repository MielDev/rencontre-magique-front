import { CommonModule } from '@angular/common';
import { AfterViewInit, ChangeDetectorRef, Component, ElementRef, ViewChild, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AbstractControl, FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { FilService } from '../../pages/acces/fil.service';
import { AuthService } from '../../services/auth.service';

interface RegistrationLocation {
  geolocalisation: string;
  geolocationAccuracy: number | null;
}

const STEPS = [
  { title: 'Vous', fields: ['sexe', 'interresser_par'] },
  { title: 'Votre profil', fields: ['username', 'age'] },
  { title: 'Votre compte', fields: ['email', 'password', 'confirmPassword', 'terms', 'locationConsent'] }
];

const ERRORS: Record<string, Record<string, string>> = {
  username: {
    required: 'Le pseudo est obligatoire',
    taken: 'Ce pseudo est déjà pris.',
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
    taken: 'Cette adresse email est déjà utilisée.',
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

@Component({
  selector: 'app-registration-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './registration-form.component.html',
  styleUrls: ['../../pages/acces/formulaire.css', './registration-form.component.css']
})
export class RegistrationFormComponent implements AfterViewInit {
  @ViewChild('stepTitle') private stepTitle!: ElementRef<HTMLElement>;

  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;
  /** Absent sur l'accueil, où le formulaire s'affiche sans la photo ni le fil. */
  private readonly fil = inject(FilService, { optional: true });

  readonly steps = STEPS;
  readonly ageOptions = Array.from({ length: 82 }, (_, i) => i + 18);
  readonly clientForm: FormGroup = inject(FormBuilder).group({
    username: ['', [Validators.required, Validators.minLength(3)]],
    password: ['', [Validators.required, Validators.minLength(6)]],
    confirmPassword: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    age: ['', Validators.required],
    sexe: ['', Validators.required],
    interresser_par: ['', Validators.required],
    terms: [false, Validators.requiredTrue],
    locationConsent: [false, Validators.requiredTrue]
  }, {
    validators: this.passwordMatchValidator
  });

  step = 0;
  showPassword = false;
  isSending = false;
  failure = '';

  constructor() {
    this.clientForm.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => {
      this.failure = '';
      this.showProgress();
    });
  }

  ngAfterViewInit(): void {
    this.showProgress();
    this.holdFirstField();
  }

  get submitLabel(): string {
    if (this.isSending) {
      return 'Création du compte…';
    }
    return this.step < STEPS.length - 1 ? 'Continuer' : 'Créer mon compte';
  }

  getError(name: string): string {
    const control = this.clientForm.get(name);
    const [error] = control?.touched ? Object.keys(control.errors ?? {}) : [];
    return error ? ERRORS[name][error] : '';
  }

  holdField(event: FocusEvent): void {
    this.fil?.hold((event.target as HTMLElement).closest<HTMLElement>('.control, .choices, .consent'));
  }

  goTo(step: number): void {
    this.step = step;
    this.failure = '';
    this.cdr.detectChanges();
    this.holdFirstField();
    // Le titre de l'étape est lu et reste visible, même si le bouton était tout en bas.
    const title = this.stepTitle.nativeElement;
    title.focus({ preventScroll: true });
    if (title.getBoundingClientRect().top < 90) {
      title.scrollIntoView({ block: 'center' });
    }
  }

  async onSubmit(): Promise<void> {
    if (this.isSending || !this.checkStep()) {
      return;
    }
    if (this.step < STEPS.length - 1) {
      this.goTo(this.step + 1);
      return;
    }

    this.setSending(true);
    this.authService.registerClient(await this.buildRegistrationPayload()).subscribe({
      next: async ({ token }) => {
        // Le nouveau membre entre directement, sans ressaisir ses identifiants.
        sessionStorage.setItem('token', token);
        this.fil?.wait(false);
        await this.fil?.complete();
        this.router.navigate(['/dashboard']);
      },
      error: (error) => {
        this.setSending(false);
        this.showServerError(error);
      }
    });
  }

  private checkStep(): boolean {
    const controls = STEPS[this.step].fields.map(name => this.clientForm.get(name)!);
    if (controls.every(control => control.valid)) {
      return true;
    }
    controls.forEach(control => control.markAsTouched());
    this.focusError();
    return false;
  }

  private focusError(): void {
    this.cdr.detectChanges();
    this.host.querySelector<HTMLElement>('.invalid :is(input, select)')?.focus();
    this.fil?.refuse();
  }

  private holdFirstField(): void {
    this.fil?.hold(this.host.querySelector<HTMLElement>('.control, .choices'));
  }

  /** Chaque réponse juste dessine une part du cœur ; la création du compte le ferme. */
  private showProgress(): void {
    const controls = Object.values(this.clientForm.controls);
    this.fil?.progress((controls.filter(control => control.valid).length / controls.length) * 0.9);
  }

  private setSending(isSending: boolean): void {
    this.isSending = isSending;
    this.fil?.wait(isSending);
  }

  /** Une adresse ou un pseudo déjà pris : on ramène la personne au champ à corriger. */
  private showServerError(error: any): void {
    const code = error.backendError?.message || error.backendError?.error || error.error?.message;
    const taken = code === 'USERNAME_EXISTS' ? 'username' : ['EMAIL_EXISTS', 'L email est deja utilise'].includes(code) ? 'email' : null;
    if (taken) {
      this.goTo(STEPS.findIndex(({ fields }) => fields.includes(taken)));
      const control = this.clientForm.get(taken)!;
      control.setErrors({ taken: true });
      control.markAsTouched();
      this.focusError();
      return;
    }
    this.failure = this.getRegistrationErrorMessage(code);
    this.fil?.refuse();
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

  private async buildRegistrationPayload(): Promise<{ email: string; password: string; [key: string]: any }> {
    const { confirmPassword, terms, locationConsent, ...clientData } = this.clientForm.getRawValue();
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

  private getRegistrationErrorMessage(code?: string): string {
    switch (code) {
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
        return code || 'Une erreur est survenue lors de la création du compte.';
    }
  }
}
