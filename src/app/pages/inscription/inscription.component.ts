import { Component } from '@angular/core';

import { RegistrationFormComponent } from '../../components/registration-form/registration-form.component';

@Component({
  selector: 'app-inscription',
  standalone: true,
  imports: [RegistrationFormComponent],
  templateUrl: './inscription.component.html',
  styleUrl: '../acces/formulaire.css',
  styles: 'app-registration-form { border-top: 1px solid var(--el-bord); padding-top: 24px; }'
})
export class InscriptionComponent {}
