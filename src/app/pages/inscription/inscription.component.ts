import { Component, OnInit } from '@angular/core';
import { HeaderComponent } from "../layout/header/header.component";
import { FooterComponent } from "../layout/footer/footer.component";
import { FormBuilder, FormGroup, Validators, AbstractControl } from '@angular/forms';
import { ClientService } from '../../services/client.service'; // Chemin vers le service
import { Router, RouterModule } from '@angular/router';
import { ReactiveFormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';

import Swal from 'sweetalert2';
@Component({
  selector: 'app-inscription',
  standalone: true,
  imports: [CommonModule, RouterModule, ReactiveFormsModule],
  templateUrl: './inscription.component.html',
  styleUrl: './inscription.component.css'
})
export class InscriptionComponent implements OnInit {

  showPassword: boolean = false; // Propriété pour gérer la visibilité du mot de passe
  showConfirmPassword: boolean = false;
  console = console;
  // Génération dynamique de la liste des âges
  ageOptions = Array.from({ length: 82 }, (_, i) => i + 18); // De 18 à 99 ans

  clientForm: FormGroup;

  constructor(
    private fb: FormBuilder,
    private clientService: ClientService,
    private router: Router
  ) {
    // Initialisation du formulaire avec des validations
    this.clientForm = this.fb.group({
      
      username: ['', [Validators.required, Validators.minLength(3)]],

      nom: ['', [ Validators.minLength(3)]],
      prenom: ['', [ Validators.minLength(3)]],
      password: ['', [Validators.required, Validators.minLength(6)]],
      confirmPassword: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]],
      age: ['', Validators.required],
      sexe: ['', Validators.required],
      interresser_par: ['', Validators.required],
      terms: [false, Validators.requiredTrue], // Checkbox obligatoire
    }, {
      validators: this.passwordMatchValidator
    });
  }
  ngOnInit(): void {
    throw new Error('Method not implemented.');
  }

  passwordMatchValidator(control: AbstractControl) {
    const password = control.get('password');
    const confirmPassword = control.get('confirmPassword');

    if (password && confirmPassword && password.value !== confirmPassword.value) {
      return { passwordMismatch: true };
    }

    return null;
  }

  // Soumission du formulaire
  onSubmit(): void {
    console.log('onSubmit called');
    console.log('Form valid:', this.clientForm.valid);
    console.log('Form values:', this.clientForm.value);
    console.log('Form errors:', this.clientForm.errors);

    console.log('Début de soumission du formulaire', this.clientForm.value);

    if (this.clientForm.valid) {
      const formData = this.clientForm.value;
      console.log('Données du formulaire valides:', formData);

      // Afficher une alerte de chargement
      Swal.fire({
        title: 'Création du compte en cours...',
        allowOutsideClick: false,
        didOpen: () => {
          Swal.showLoading();
        }
      });

      this.clientService.createClient(formData).subscribe({
        next: (response) => {
          console.log('Réponse du serveur:', response);
          Swal.fire({
            icon: 'success',
            title: 'Compte créé avec succès!',
            text: 'Vous allez être redirigé...',
            timer: 2000,
            showConfirmButton: false
          }).then(() => {
            this.router.navigate(['/connexion']);
          });
        },
        error: (error) => {
          console.error('Détails de l\'erreur:', error);
          Swal.fire({
            icon: 'error',
            title: 'Erreur!',
            text: 'Une erreur est survenue lors de la création du compte.',
            confirmButtonText: 'OK'
          });
        },
      });
    } else {
      console.log('Erreurs de validation:', this.getFormValidationErrors());
      Swal.fire({
        icon: 'warning',
        title: 'Formulaire invalide',
        text: 'Veuillez remplir correctement tous les champs requis.',
        confirmButtonText: 'Compris'
      });
    }
  }

  // Ajouter cette nouvelle méthode pour le débogage des erreurs de validation
  private getFormValidationErrors(): string[] {
    const errors: string[] = [];
    Object.keys(this.clientForm.controls).forEach(key => {
      const control = this.clientForm.get(key);
      if (control?.errors) {
        console.log(`Erreur dans le champ ${key}:`, control.errors);
        if (control.errors['required']) errors.push(`${key} est requis`);
        if (control.errors['minlength']) errors.push(`${key} est trop court`);
        if (control.errors['email']) errors.push(`${key} n'est pas une adresse email valide`);
      }
    });
    return errors;
  }

}
