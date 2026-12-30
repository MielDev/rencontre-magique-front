import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [RouterLink, RouterLinkActive,],
  templateUrl: './header.component.html',
  styleUrl: './header.component.css'
})
export class HeaderComponent {
  closeMobileNav(): void {
    if (typeof document === 'undefined') {
      return;
    }

    const body = document.querySelector('body');
    const toggle = document.querySelector('.mobile-nav-toggle');

    body?.classList.remove('mobile-nav-active');
    toggle?.classList.add('bi-list');
    toggle?.classList.remove('bi-x');
  }
}
