import { CommonModule, isPlatformBrowser } from '@angular/common'; 
import { Component, inject, Inject, OnInit, PLATFORM_ID } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { PwaInstallPromptComponent } from './components/pwa-install-prompt/pwa-install-prompt.component';
import { CookieBannerComponent } from './components/cookie-banner/cookie-banner.component';
import { CookieConsentService } from './services/cookie-consent.service';
import { SettingsService } from './services/settings.service';
import { environment } from './environments/environment';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, CommonModule, FormsModule, PwaInstallPromptComponent, CookieBannerComponent],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css'
})
export class AppComponent implements OnInit {
  title = 'rencontre_magique';
  readonly consent = inject(CookieConsentService);
  private readonly settings = inject(SettingsService);

  constructor(@Inject(PLATFORM_ID) private readonly platformId: object) {}

  ngOnInit(): void {
    this.settings.load().catch(error => console.error('Paramètres indisponibles:', error));

    if (!this.canRegisterServiceWorker()) {
      return;
    }

    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/service-worker.js')
        .catch((error) => console.error('Service worker non disponible:', error));
    });
  }

  private canRegisterServiceWorker(): boolean {
    return environment.production &&
      isPlatformBrowser(this.platformId) &&
      'serviceWorker' in navigator &&
      window.location.port !== '9876';
  }
}
