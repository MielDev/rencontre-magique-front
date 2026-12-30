import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

import { RegistrationFormComponent } from '../../components/registration-form/registration-form.component';

@Component({
  selector: 'app-inscription',
  standalone: true,
  imports: [RouterLink, RegistrationFormComponent],
  templateUrl: './inscription.component.html',
  styleUrl: './inscription.component.css'
})
export class InscriptionComponent {}
