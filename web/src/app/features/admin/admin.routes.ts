import { Routes } from '@angular/router';

export const adminRoutes: Routes = [
  { path: '', redirectTo: 'types', pathMatch: 'full' },
  {
    path: 'types',
    loadComponent: () => import('./pages/admin-types/admin-types').then((m) => m.AdminTypes),
  },
  {
    path: 'reports',
    loadComponent: () => import('./pages/admin-reports/admin-reports').then((m) => m.AdminReports),
  },
  {
    path: 'category-suggestions',
    loadComponent: () =>
      import('./pages/admin-category-suggestions/admin-category-suggestions').then(
        (m) => m.AdminCategorySuggestions,
      ),
  },
];