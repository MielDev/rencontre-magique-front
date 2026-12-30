import Swal from 'sweetalert2';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../services/auth.service';
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { AbstractControl, FormBuilder, FormGroup, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { jwtDecode } from 'jwt-decode';
import { HeartLoaderComponent } from "../heart-loader/heart-loader.component";

type LoginMode = 'login' | 'forgot' | 'reset';

@Component({
  selector: 'app-connexion',
  standalone: true,
  imports: [CommonModule, RouterModule, ReactiveFormsModule, HeartLoaderComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './connexion.component.html',
  styleUrl: './connexion.component.css'
})
export class ConnexionComponent implements OnInit {

  loginForm: FormGroup;
  forgotPasswordForm: FormGroup;
  resetPasswordForm: FormGroup;
  passwordVisible: boolean = false;
  newPasswordVisible: boolean = false;
  confirmPasswordVisible: boolean = false;
  isDarkMode: boolean = false;
  isLoading = false;
  mode: LoginMode = 'login';
  private resetToken: string | null = null;
  private Toast = Swal.mixin({
    toast: true,
    position: 'top-end',
    showConfirmButton: false,
    timer: 3000,
    timerProgressBar: true,
    didOpen: (toast) => {
      toast.onmouseenter = Swal.stopTimer;
      toast.onmouseleave = Swal.resumeTimer;
    }
  });

  private statut(icon: 'success' | 'error' | 'warning' | 'info', title: string) {
    this.Toast.fire({
      icon: icon,
      title: title
    });
  }

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router,
    private route: ActivatedRoute,
    private cdr: ChangeDetectorRef,
  ) {
    this.loginForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', Validators.required],
      rememberMe: [false]
    });

    this.forgotPasswordForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
    });

    this.resetPasswordForm = this.fb.group({
      password: ['', [Validators.required, Validators.minLength(6)]],
      confirmPassword: ['', Validators.required],
    }, {
      validators: this.passwordMatchValidator,
    });
  }

  ngOnInit(): void {
    this.route.queryParamMap.subscribe((params) => {
      const token = params.get('resetToken');
      if (token) {
        this.resetToken = token;
        this.mode = 'reset';
        this.resetPasswordForm.reset();
        this.cdr.markForCheck();
      }
    });
  }

  togglePasswordVisibility() {
    this.passwordVisible = !this.passwordVisible;
    this.cdr.markForCheck();
  }

  toggleNewPasswordVisibility() {
    this.newPasswordVisible = !this.newPasswordVisible;
    this.cdr.markForCheck();
  }

  toggleConfirmPasswordVisibility() {
    this.confirmPasswordVisible = !this.confirmPasswordVisible;
    this.cdr.markForCheck();
  }

  showForgotPassword(): void {
    this.mode = 'forgot';
    const currentEmail = this.loginForm.get('email')?.value;
    if (currentEmail) {
      this.forgotPasswordForm.patchValue({ email: currentEmail });
    }
    this.cdr.markForCheck();
  }

  showLogin(): void {
    this.mode = 'login';
    this.resetToken = null;
    this.router.navigate(['/connexion'], { replaceUrl: true });
    this.cdr.markForCheck();
  }

  onSubmit() {
    if (!this.loginForm.valid) {
      this.loginForm.markAllAsTouched();
      this.setLoading(false);
      this.statut('warning', 'Veuillez remplir tous les champs.');
      return;
    }

    this.setLoading(true);
    const { email, password, rememberMe } = this.loginForm.value;

    this.authService.loginClient({ email, password }).subscribe({
      next: (response) => {
        this.setLoading(false);

        const tokenString = typeof response?.token === 'string' ? response.token : response?.token?.token;

        if (!tokenString) {
          this.statut('error', 'Token manquant dans la réponse.');
          return;
        }

        if (rememberMe) {
          localStorage.setItem('token', tokenString);
        } else {
          sessionStorage.setItem('token', tokenString);
        }

        try {
          const decodedToken: any = jwtDecode(tokenString);

          if (!decodedToken.role) {
            this.statut('error', 'Role de l\'utilisateur non defini.');
            return;
          }

          switch (decodedToken.role) {
            case 'client':
              this.router.navigate(['/dashboard']);
              break;

            default:
              this.router.navigate(['/error']);
              break;
          }

          this.statut('success', 'Connexion réussie !');
        } catch (error) {
          console.error('Email ou mot de passe incorrect', error);
          this.statut('error', 'Email ou mot de passe incorrect.');
        }
      },
      error: (error) => {
        this.setLoading(false);
        this.statut('error', this.getLoginErrorMessage(error));
      }
    });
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

  onForgotPassword(): void {
    if (!this.forgotPasswordForm.valid) {
      this.forgotPasswordForm.markAllAsTouched();
      this.statut('warning', 'Veuillez saisir une adresse email valide.');
      return;
    }

    this.setLoading(true);
    const { email } = this.forgotPasswordForm.value;

    this.authService.requestClientPasswordReset(email).subscribe({
      next: () => {
        this.setLoading(false);
        this.statut('info', 'Si cette adresse existe, un lien de réinitialisation sera envoyé.');
        this.mode = 'login';
        this.cdr.markForCheck();
      },
      error: () => {
        this.setLoading(false);
        this.statut('error', 'Impossible de traiter la demande pour le moment.');
      }
    });
  }

  onResetPassword(): void {
    if (!this.resetToken) {
      this.statut('error', 'Lien de réinitialisation invalide.');
      return;
    }

    if (!this.resetPasswordForm.valid) {
      this.resetPasswordForm.markAllAsTouched();
      this.statut('warning', 'Veuillez saisir un nouveau mot de passe valide.');
      return;
    }

    this.setLoading(true);
    const { password } = this.resetPasswordForm.value;

    this.authService.resetClientPassword(this.resetToken, password).subscribe({
      next: () => {
        this.setLoading(false);
        this.statut('success', 'Mot de passe mis à jour. Vous pouvez vous connecter.');
        this.resetPasswordForm.reset();
        this.showLogin();
      },
      error: () => {
        this.setLoading(false);
        this.statut('error', 'Lien invalide ou expiré. Demandez un nouveau lien.');
      }
    });
  }

  passwordsDoNotMatch(): boolean {
    return !!this.resetPasswordForm.hasError('passwordMismatch')
      && !!this.resetPasswordForm.get('confirmPassword')?.touched;
  }

  private passwordMatchValidator(control: AbstractControl): ValidationErrors | null {
    const password = control.get('password')?.value;
    const confirmPassword = control.get('confirmPassword')?.value;

    if (!password || !confirmPassword) {
      return null;
    }

    return password === confirmPassword ? null : { passwordMismatch: true };
  }

  private setLoading(isLoading: boolean): void {
    this.isLoading = isLoading;
    this.cdr.markForCheck();
  }
}
