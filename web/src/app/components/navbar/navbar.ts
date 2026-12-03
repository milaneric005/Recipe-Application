import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { ConfirmDialog } from '../../shared/components/confirm-dialog/confirm-dialog';

@Component({
  selector: 'app-navbar',
  imports: [RouterLink, RouterLinkActive, ConfirmDialog],
  templateUrl: './navbar.html',
  styleUrl: './navbar.css'
})
export class Navbar {
  readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly confirmingLogout = signal(false);

  logout(): void {
    this.confirmingLogout.set(true);
  }

  confirmLogout(): void {
    this.confirmingLogout.set(false);
    this.auth.logout();
    this.router.navigate(['/']);
  }
}