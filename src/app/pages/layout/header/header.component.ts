import { DOCUMENT } from '@angular/common';
import { Component, OnDestroy, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../../services/auth.service';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './header.component.html',
  styleUrl: './header.component.css'
})
export class HeaderComponent implements OnDestroy {
  private readonly document = inject(DOCUMENT);

  readonly isLoggedIn = inject(AuthService).isLoggedIn();
  mobileNavOpen = false;

  toggleMobileNav(): void {
    this.setMobileNav(!this.mobileNavOpen);
  }

  closeMobileNav(): void {
    this.setMobileNav(false);
  }

  ngOnDestroy(): void {
    this.closeMobileNav();
  }

  private setMobileNav(open: boolean): void {
    this.mobileNavOpen = open;
    this.document.body.classList.toggle('mobile-nav-active', open);
  }
}
