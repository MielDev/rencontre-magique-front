import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { RegistrationFormComponent } from '../../components/registration-form/registration-form.component';

@Component({
  selector: 'app-accueil',
  standalone: true,
  imports: [RouterLink, RegistrationFormComponent],
  templateUrl: './acceuil.component.html',
  styleUrls: ['./acceuil.component.css']
})
export class AcceuilComponent {}
