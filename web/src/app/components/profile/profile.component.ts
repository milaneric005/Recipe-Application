import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { Profile, UserService } from '../../services/user.service';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <div class="profile-container">
      @if (error()) {
        <p class="error">{{ error() }}</p>
      } @else if (profile(); as p) {
        <div class="header">
          @if (p.profilePicture) {
            <img [src]="p.profilePicture" alt="Profile picture" />
          } @else {
            <div class="placeholder">{{ p.username.charAt(0).toUpperCase() }}</div>
          }
          <div>
            <h2>{{ p.username }}</h2>
            <p class="meta">Region: {{ p.region || 'Not set' }}</p>
            <p class="meta">Published recipes: {{ p.recipeCount }}</p>
          </div>
        </div>

        <h3>Biography</h3>
        <p>{{ p.bio || 'No biography yet.' }}</p>

        @if (isOwnProfile()) {
          @if (!editing()) {
            <div class="actions">
              <button type="button" (click)="editing.set(true)">Edit profile</button>
              <button type="button" class="secondary" (click)="logout()">Log out</button>
            </div>
          } @else {
            <form [formGroup]="form" (ngSubmit)="save()">
              <label for="profilePicture">Profile picture URL</label>
              <input id="profilePicture" formControlName="profilePicture" />

              <label for="region">Region</label>
              <input id="region" formControlName="region" />

              <label for="bio">Biography</label>
              <textarea id="bio" rows="4" formControlName="bio"></textarea>

              <div class="actions">
                <button type="submit">Save</button>
                <button type="button" class="secondary" (click)="cancel()">Cancel</button>
              </div>
            </form>
          }
        } @else {
          <a [routerLink]="['/profile', auth.currentUser()?.username]">Back to my profile</a>
        }

        @if (message()) {
          <p class="success">{{ message() }}</p>
        }
      }
    </div>
  `,
  styles: [`
    .profile-container { max-width: 560px; margin: 40px auto; padding: 24px; border: 1px solid #ddd; border-radius: 8px; }
    .header { display: flex; gap: 20px; align-items: center; margin-bottom: 16px; }
    img, .placeholder { width: 96px; height: 96px; border-radius: 50%; object-fit: cover; }
    .placeholder { display: flex; align-items: center; justify-content: center; background: #2e7d32; color: #fff; font-size: 40px; }
    .meta { margin: 2px 0; color: #555; }
    form { display: flex; flex-direction: column; gap: 6px; margin-top: 16px; }
    label { margin-top: 8px; font-weight: 600; }
    input, textarea { padding: 8px; border: 1px solid #bbb; border-radius: 4px; font-family: inherit; }
    button { margin-top: 12px; padding: 10px 16px; border: none; border-radius: 4px; background: #2e7d32; color: #fff; cursor: pointer; }
    button.secondary { background: #9e9e9e; }
    .actions { display: flex; gap: 8px; }
    .error { color: #c62828; }
    .success { color: #2e7d32; }
  `],
})
export class ProfileComponent {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private fb = inject(FormBuilder);
  private userService = inject(UserService);
  auth = inject(AuthService);

  profile = signal<Profile | null>(null);
  error = signal('');
  message = signal('');
  editing = signal(false);

  private username = this.route.snapshot.paramMap.get('username') ?? '';

  isOwnProfile = computed(() => this.auth.currentUser()?.username === this.username);

  form = this.fb.nonNullable.group({
    profilePicture: [''],
    region: [''],
    bio: [''],
  });

  constructor() {
    this.userService.getProfile(this.username).subscribe({
      next: (p) => this.setProfile(p),
      error: () => this.error.set('User not found.'),
    });
  }

  save(): void {
    this.userService.updateMyProfile(this.form.getRawValue()).subscribe({
      next: (p) => {
        this.setProfile(p);
        this.editing.set(false);
        this.message.set('Profile updated.');
      },
      error: () => this.message.set('Update failed.'),
    });
  }

  cancel(): void {
    const p = this.profile();
    if (p) {
      this.setProfile(p);
    }
    this.editing.set(false);
  }

  logout(): void {
    this.auth.logout();
    this.router.navigate(['/login']);
  }

  private setProfile(p: Profile): void {
    this.profile.set(p);
    this.form.patchValue({
      profilePicture: p.profilePicture ?? '',
      region: p.region ?? '',
      bio: p.bio ?? '',
    });
  }
}