import Swal from 'sweetalert2';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../services/auth.service';
import { ChangeDetectionStrategy, Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ReactiveFormsModule } from '@angular/forms';
import { jwtDecode } from 'jwt-decode';

@Component({
  selector: 'app-connexion',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './connexion.component.html',
  styleUrl: './connexion.component.css'
})
export class ConnexionComponent {

  loginForm: FormGroup;
  passwordVisible: boolean = false;

  // Configuration du toast SweetAlert2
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

  onSubmit() {
    console.log('Formulaire soumis :', this.loginForm.value);

    if (this.loginForm.valid) {
      this.authService.loginClient(this.loginForm.value).subscribe({
        next: (response) => {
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
                this.statut('error', 'Rôle de l\'utilisateur non défini.');
              }
            } catch (error) {
              console.error('Email ou mot de passe incorrect', error);
              this.statut('error', 'Email ou mot de passe incorrect.');
            }
          } else {
            this.statut('error', 'Token manquant dans la réponse.');
          }
        },
        error: () => {
          this.statut('error', 'Une erreur est survenue lors de la connexion.');
        }
      });
    } else {
      this.statut('warning', 'Veuillez remplir tous les champs.');
    }
  }

}
