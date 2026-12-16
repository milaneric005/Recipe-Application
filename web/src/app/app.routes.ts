import { Routes } from '@angular/router';
import { LoginComponent } from './components/login/login.component';
import { RegisterComponent } from './components/register/register.component';
import { ProfileComponent } from './components/profile/profile.component';
import { authGuard } from './guards/auth.guard';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./features/recipes/pages/home/home').then((m) => m.Home),
  },
  { path: 'login', component: LoginComponent },
  { path: 'register', component: RegisterComponent },
  { path: 'profile/:username', component: ProfileComponent, canActivate: [authGuard] },
  { path: 'admin', loadChildren: () => import('./features/admin/admin.routes').then((m) => m.adminRoutes) },
  {
    path: 'recipes/new',
    loadComponent: () =>
      import('./features/recipes/pages/recipe-form/recipe-form').then((m) => m.RecipeForm),
    canActivate: [authGuard],
  },
  {
    path: 'recipes/:id/edit',
    loadComponent: () =>
      import('./features/recipes/pages/recipe-form/recipe-form').then((m) => m.RecipeForm),
    canActivate: [authGuard],
  },
  {
    path: 'recipes/:id',
    loadComponent: () =>
      import('./features/recipes/pages/recipe-detail/recipe-detail').then((m) => m.RecipeDetailPage),
  },
  { path: '**', redirectTo: '' },
];