import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FilPageComponent } from '../../components/fil-page/fil-page.component';
import { AuthService } from '../../services/auth.service';
import { RevealDirective } from '../../directives/reveal.directive';

@Component({
  selector: 'app-how-it-works',
  standalone: true,
  imports: [RouterLink, FilPageComponent, RevealDirective],
  templateUrl: './how-it-works.component.html',
  styleUrls: ['./public-pages.css', './how-it-works.component.css'],
})
export class HowItWorksComponent {
  readonly isLoggedIn = inject(AuthService).isLoggedIn();
}
