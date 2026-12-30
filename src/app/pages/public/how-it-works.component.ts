import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-how-it-works',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './how-it-works.component.html',
  styleUrls: ['./public-pages.css', './how-it-works.component.css'],
})
export class HowItWorksComponent {
  readonly isLoggedIn = inject(AuthService).isLoggedIn();
}
