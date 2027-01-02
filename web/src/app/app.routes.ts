import { Routes } from '@angular/router';
import { LoginComponent } from './components/login/login.component';
import { RegisterComponent } from './components/register/register.component';
import { ProfileComponent } from './components/profile/profile.component';
import { authGuard } from './guards/auth.guard';
import { adminGuard } from './guards/admin.guard';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./features/recipes/pages/home/home').then((m) => m.Home),
  },
  {
    path: 'recipes/new',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/recipes/pages/recipe-form/recipe-form').then((m) => m.RecipeForm),
  },
  {
    path: 'recipes/:id/edit',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/recipes/pages/recipe-form/recipe-form').then((m) => m.RecipeForm),
  },
  {
    path: 'recipes/:id',
    loadComponent: () =>
      import('./features/recipes/pages/recipe-details/recipe-details').then((m) => m.RecipeDetails),
  },
  {
    path: 'map',
    loadComponent: () =>
      import('./features/map/pages/recipe-map/recipe-map').then((m) => m.RecipeMap),
  },
  { path: 'login', component: LoginComponent },
  { path: 'register', component: RegisterComponent },
  { path: 'profile/:username', component: ProfileComponent, canActivate: [authGuard] },
  {
    path: 'my-reports',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/reports/pages/my-reports/my-reports').then((m) => m.MyReports),
  },
  {
    path: 'category-suggestions',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/category-suggestions/pages/suggest-category/suggest-category').then(
        (m) => m.SuggestCategory,
      ),
  },
  {
    path: 'my-ingredients',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/pantry/pages/my-ingredients/my-ingredients').then((m) => m.MyIngredients),
  },
  {
    path: 'notifications',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/notifications/pages/notifications/notifications').then(
        (m) => m.Notifications,
      ),
  },
  {
    path: 'admin',
    canMatch: [adminGuard],
    loadChildren: () => import('./features/admin/admin.routes').then((m) => m.adminRoutes),
  },
  { path: '**', redirectTo: '' },
];