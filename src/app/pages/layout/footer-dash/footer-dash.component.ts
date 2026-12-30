import { Component, inject } from '@angular/core';
import { RouterModule } from '@angular/router';
import { CookieConsentService } from '../../../services/cookie-consent.service';

@Component({
  selector: 'app-footer-dash',
  standalone: true,
  imports: [RouterModule],
  templateUrl: './footer-dash.component.html',
  styleUrl: './footer-dash.component.css'
})
export class FooterDashComponent {
  readonly consent = inject(CookieConsentService);
}
