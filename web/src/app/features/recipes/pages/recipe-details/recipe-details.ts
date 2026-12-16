import { Component, computed, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { AuthService } from '../../../../services/auth.service';
import { apiErrorMessage } from '../../../../shared/api-error';
import { RecipeDetails as Details } from '../../../../shared/models/recipe';
import { ConfirmDialog } from '../../../../shared/components/confirm-dialog/confirm-dialog';
import { ReportDialog } from '../../../../shared/components/report-dialog/report-dialog';
import { RatingSummary } from '../../../../shared/models/rating';
import { RecipeService } from '../../services/recipe.service';
import { RecipeComments } from '../../components/recipe-comments/recipe-comments';
import { RecipeRating } from '../../components/recipe-rating/recipe-rating';

@Component({
  selector: 'app-recipe-details',
  imports: [DatePipe, DecimalPipe, RouterLink, ConfirmDialog, ReportDialog, RecipeRating, RecipeComments],
  templateUrl: './recipe-details.html',
  styleUrl: './recipe-details.css',
})
export class RecipeDetails {
  private readonly recipeService = inject(RecipeService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly recipe = signal<Details | null>(null);
  readonly error = signal<string | null>(null);
  readonly actionError = signal<string | null>(null);

  readonly reporting = signal(false);
  readonly reported = signal(false);
  readonly deleting = signal(false);
  readonly busy = signal(false);

  readonly isAuthor = computed(() => {
    const user = this.auth.currentUser();
    return user !== null && user.username === this.recipe()?.author;
  });

  readonly canReport = computed(() => {
    const user = this.auth.currentUser();
    return user !== null && user.role !== 'ADMIN' && !this.isAuthor();
  });

  constructor() {
    this.recipeService.getById(Number(this.route.snapshot.paramMap.get('id'))).subscribe({
      next: (recipe) => this.recipe.set(recipe),
      error: (err) =>
        this.error.set(
          err instanceof HttpErrorResponse && err.status === 404
            ? 'This recipe does not exist or has been removed.'
            : apiErrorMessage(err),
        ),
    });
  }

  // keep the average in the header in sync after the user rates
  onRated(summary: RatingSummary): void {
    this.recipe.update((r) => (r ? { ...r, averageRating: summary.averageRating } : r));
  }

  onReported(): void {
    this.reporting.set(false);
    this.reported.set(true);
  }

  confirmDelete(): void {
    const recipe = this.recipe();
    if (!recipe || this.busy()) {
      return;
    }
    this.busy.set(true);
    this.recipeService.delete(recipe.id).subscribe({
      next: () => this.router.navigate(['/profile', recipe.author]),
      error: (err) => {
        this.busy.set(false);
        this.deleting.set(false);
        this.actionError.set(apiErrorMessage(err));
      },
    });
  }
}