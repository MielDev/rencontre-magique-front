import { Component } from '@angular/core';
import { AuthService } from '../../../services/auth.service';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';

@Component({
  selector: 'app-header-dash',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './header-dash.component.html',
  styleUrl: './header-dash.component.css'
})
export class HeaderDashComponent {
  isMobileMenuOpen = false;

  constructor(private authService: AuthService) {}

  onLogout(): void {
    this.authService.logout();
  }

  toggleMobileMenu() {
    this.isMobileMenuOpen = !this.isMobileMenuOpen;
  }

}
