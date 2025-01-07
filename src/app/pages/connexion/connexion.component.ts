import Swal from 'sweetalert2';
import { Router, RouterModule } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../services/auth.service';
import { ChangeDetectionStrategy, Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ReactiveFormsModule } from '@angular/forms';
import { jwtDecode } from 'jwt-decode';
import { HeartLoaderComponent } from "../heart-loader/heart-loader.component";

@Component({
  selector: 'app-connexion',
  standalone: true,
  imports: [CommonModule, RouterModule , ReactiveFormsModule, HeartLoaderComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './connexion.component.html',
  styleUrl: './connexion.component.css'
})
export class ConnexionComponent {

  loginForm: FormGroup;
  passwordVisible: boolean = false;
  isDarkMode: boolean = false;
  isLoading = false;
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
  ) {
    this.loginForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', Validators.required],
      rememberMe: [false]
    });
  }
  // Dans votre composant TypeScript

  togglePasswordVisibility() {
    this.passwordVisible = !this.passwordVisible;
  }

  onSubmit() {
    
    console.log('Formulaire soumis :', this.loginForm.value);

    if (this.loginForm.valid) {
      // this.isLoading = true;
      this.authService.loginClient(this.loginForm.value).subscribe({
        next: (response) => {
          this.isLoading = false;
          if (response && response.token) {
            const tokenString = typeof response.token === 'string' ? response.token : response.token.token;

            if (this.loginForm.get('rememberMe')?.value) {
              localStorage.setItem('token', tokenString);
            } else {
              sessionStorage.setItem('token', tokenString);
            }

            try {
              const decodedToken: any = jwtDecode(tokenString);
              if (decodedToken.role) {
                this.isLoading = false;
                switch (decodedToken.role) {
                  case 'client':
                    this.router.navigate(['/dashboard']);
                    break;
                  
                  default:
                    this.router.navigate(['/error']);
                    break;
                }
                this.statut('success', 'Connexion réussie !');
              } else {
                this.isLoading = false;
                this.statut('error', 'Rôle de l\'utilisateur non défini.');
              }
            } catch (error) {
              this.isLoading = false;
              console.error('Email ou mot de passe incorrect', error);
              this.statut('error', 'Email ou mot de passe incorrect.');
            }
          } else {
            this.isLoading = false;
            this.statut('error', 'Token manquant dans la réponse.');
          }
        },
        error: () => {
          this.isLoading = false;
          this.statut('error', 'Une erreur est survenue lors de la connexion.');
        }
      });
    } else {
      this.isLoading = false;
      this.statut('warning', 'Veuillez remplir tous les champs.');
    }
  }

}
