import { CommonModule } from '@angular/common';
import { AfterViewInit, ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AbstractControl, FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { jwtDecode } from 'jwt-decode';
import { merge } from 'rxjs';

import { AuthService } from '../../services/auth.service';
import { FilService } from '../acces/fil.service';

type LoginMode = 'login' | 'forgot' | 'reset';

const ERRORS: Record<string, Record<string, string>> = {
  email: {
    required: 'Adresse email requise.',
    email: 'Adresse email invalide.'
  },
  password: {
    required: 'Mot de passe requis.',
    minlength: 'Le mot de passe doit contenir au moins 6 caractères.'
  },
  confirmPassword: {
    required: 'Confirmation requise.'
  }
};

@Component({
  selector: 'app-connexion',
  standalone: true,
  imports: [CommonModule, RouterModule, ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './connexion.component.html',
  styleUrls: ['../acces/formulaire.css', './connexion.component.css']
})
export class ConnexionComponent implements OnInit, AfterViewInit {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;
  private readonly fil = inject(FilService, { optional: true });
  private resetToken: string | null = null;

  readonly loginForm = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
    rememberMe: [false]
  });
  readonly forgotPasswordForm = this.fb.group({
    email: ['', [Validators.required, Validators.email]]
  });
  readonly resetPasswordForm = this.fb.group({
    password: ['', [Validators.required, Validators.minLength(6)]],
    confirmPassword: ['', Validators.required]
  }, {
    validators: (form: AbstractControl) => {
      const { password, confirmPassword } = form.value;
      return password && confirmPassword && password !== confirmPassword ? { passwordMismatch: true } : null;
    }
  });

  mode: LoginMode = 'login';
  passwordVisible = false;
  isLoading = false;
  /** Erreur de la demande entière, sous les champs. */
  failure = '';
  /** Bonne nouvelle après un passage par « mot de passe oublié ». */
  notice = '';

  constructor() {
    merge(this.loginForm.valueChanges, this.forgotPasswordForm.valueChanges, this.resetPasswordForm.valueChanges)
      .pipe(takeUntilDestroyed())
      .subscribe(() => {
        this.failure = '';
        this.showProgress();
      });
  }

  ngOnInit(): void {
    this.route.queryParamMap.subscribe((params) => {
      const token = params.get('resetToken');
      if (token) {
        this.resetToken = token;
        this.setMode('reset');
      }
    });
  }

  ngAfterViewInit(): void {
    this.showProgress();
    this.fil?.hold(this.host.querySelector<HTMLElement>('.control'));
  }

  holdField(event: FocusEvent): void {
    this.fil?.hold((event.target as HTMLElement).closest<HTMLElement>('.control'));
  }

  getError(form: FormGroup, name: string): string {
    const control = form.get(name);
    if (!control?.touched) {
      return '';
    }
    if (name === 'confirmPassword' && control.valid && form.hasError('passwordMismatch')) {
      return 'Les mots de passe ne correspondent pas.';
    }
    const [error] = Object.keys(control.errors ?? {});
    return error ? ERRORS[name][error] : '';
  }

  showForgotPassword(): void {
    const email = this.loginForm.value.email;
    if (email) {
      this.forgotPasswordForm.patchValue({ email });
    }
    this.setMode('forgot');
  }

  showLogin(notice = ''): void {
    this.resetToken = null;
    this.setMode('login');
    this.notice = notice;
    this.router.navigate(['/connexion'], { replaceUrl: true });
  }

  onSubmit(): void {
    if (!this.canSend(this.loginForm)) {
      return;
    }
    const { email, password, rememberMe } = this.loginForm.getRawValue();

    this.authService.loginClient({ email: email!, password: password! }).subscribe({
      next: async (response) => {
        const token = typeof response?.token === 'string' ? response.token : response?.token?.token;
        const role = this.getRole(token);
        if (!role) {
          this.fail('Une erreur est survenue lors de la connexion.');
          return;
        }

        (rememberMe ? localStorage : sessionStorage).setItem('token', token);
        this.fil?.wait(false);
        await this.fil?.complete();
        this.router.navigate([role === 'client' ? '/dashboard' : '/error']);
      },
      error: (error) => this.fail(this.getLoginErrorMessage(error))
    });
  }

  onForgotPassword(): void {
    if (!this.canSend(this.forgotPasswordForm)) {
      return;
    }
    this.authService.requestClientPasswordReset(this.forgotPasswordForm.value.email!).subscribe({
      next: () => {
        this.setLoading(false);
        this.showLogin('Si cette adresse existe, un lien de réinitialisation sera envoyé.');
      },
      error: () => this.fail('Impossible de traiter la demande pour le moment.')
    });
  }

  onResetPassword(): void {
    if (!this.canSend(this.resetPasswordForm)) {
      return;
    }
    this.authService.resetClientPassword(this.resetToken!, this.resetPasswordForm.value.password!).subscribe({
      next: () => {
        this.setLoading(false);
        this.resetPasswordForm.reset();
        this.showLogin('Mot de passe mis à jour. Vous pouvez vous connecter.');
      },
      error: () => this.fail('Lien invalide ou expiré. Demandez un nouveau lien.')
    });
  }

  private setMode(mode: LoginMode): void {
    this.mode = mode;
    this.failure = '';
    this.notice = '';
    this.passwordVisible = false;
    this.cdr.detectChanges();
    this.showProgress();
    const control = this.host.querySelector<HTMLElement>('.control');
    this.fil?.hold(control);
    control?.querySelector('input')?.focus({ preventScroll: true });
  }

  /** Chaque champ juste dessine une part du cœur ; la connexion réussie le ferme. */
  private showProgress(): void {
    const form = { login: this.loginForm, forgot: this.forgotPasswordForm, reset: this.resetPasswordForm }[this.mode];
    const fields = Object.entries(form.controls).filter(([name]) => name !== 'rememberMe');
    const valid = fields.filter(([, control]) => control.valid).length;
    this.fil?.progress((valid / fields.length) * 0.88);
  }

  private canSend(form: FormGroup): boolean {
    if (this.isLoading) {
      return false;
    }
    if (form.invalid) {
      form.markAllAsTouched();
      this.cdr.detectChanges();
      this.host.querySelector<HTMLInputElement>('.invalid input')?.focus();
      this.fil?.refuse();
      return false;
    }
    this.failure = '';
    this.setLoading(true);
    return true;
  }

  private fail(message: string): void {
    this.failure = message;
    this.setLoading(false);
    this.fil?.refuse();
  }

  private setLoading(isLoading: boolean): void {
    this.isLoading = isLoading;
    this.fil?.wait(isLoading);
    this.cdr.markForCheck();
  }

  private getRole(token: unknown): string | null {
    try {
      return jwtDecode<{ role?: string }>(token as string).role ?? null;
    } catch {
      return null;
    }
  }

  private getLoginErrorMessage(error: any): string {
    const backendMessage = error?.backendError?.message || error?.backendError?.error || error?.message;

    switch (backendMessage) {
      case 'COUNTRY_BLOCKED':
        return 'Votre pays n’est pas autorisé à accéder à cette plateforme.';
      case 'COUNTRY_UNKNOWN_BLOCKED':
        return 'Votre pays n’a pas pu être vérifié. L’accès est bloqué.';
      case 'IP_BLOCKED':
        return 'Cette connexion a été bloquée pour des raisons de sécurité.';
      default:
        if (error?.status === 401) {
          return 'Email ou mot de passe incorrect.';
        }
        if (error?.status === 429) {
          return backendMessage;
        }
        return 'Une erreur est survenue lors de la connexion.';
    }
  }
}
