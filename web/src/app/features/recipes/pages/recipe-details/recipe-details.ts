import { Component, computed, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { AuthService } from '../../../../services/auth.service';
import { apiErrorMessage } from '../../../../shared/api-error';
import { PREPARATION_TYPES, PreparationType, RecipeDetails as Details } from '../../../../shared/models/recipe';
import { ConfirmDialog } from '../../../../shared/components/confirm-dialog/confirm-dialog';
import { ReportDialog } from '../../../../shared/components/report-dialog/report-dialog';
import { RatingSummary } from '../../../../shared/models/rating';
import { FavoriteService } from '../../services/favorite.service';
import { RecipeService } from '../../services/recipe.service';
import { RecipeComments } from '../../components/recipe-comments/recipe-comments';
import { RecipeRating } from '../../components/recipe-rating/recipe-rating';

const MIN_SERVINGS = 1;
const MAX_SERVINGS = 100;

@Component({
  selector: 'app-recipe-details',
  imports: [DatePipe, DecimalPipe, RouterLink, ConfirmDialog, ReportDialog, RecipeRating, RecipeComments],
  templateUrl: './recipe-details.html',
  styleUrl: './recipe-details.css',
})
export class RecipeDetails {
  private readonly recipeService = inject(RecipeService);
  private readonly favoriteService = inject(FavoriteService);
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

  // null until the status is loaded; stays null for guests, so the button is not shown
  readonly favorite = signal<boolean | null>(null);
  readonly favoriteBusy = signal(false);

  // number of servings chosen by the viewer; null = the recipe's original servings
  private readonly chosenServings = signal<number | null>(null);
  readonly servings = computed(() => this.chosenServings() ?? this.recipe()?.servings ?? 1);
  readonly isScaled = computed(() => this.servings() !== this.recipe()?.servings);

  readonly isAuthor = computed(() => {
    const user = this.auth.currentUser();
    return user !== null && user.username === this.recipe()?.author;
  });

  readonly origin = computed(() => {
    const recipe = this.recipe();
    return [recipe?.originCity, recipe?.originRegion, recipe?.originCountry]
      .filter(Boolean)
      .join(', ');
  });

  readonly canReport = computed(() => {
    const user = this.auth.currentUser();
    return user !== null && user.role !== 'ADMIN' && !this.isAuthor();
  });

  constructor() {
    this.recipeService.getById(Number(this.route.snapshot.paramMap.get('id'))).subscribe({
      next: (recipe) => {
        this.recipe.set(recipe);
        this.loadFavorite(recipe.id);
      },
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

  // the original quantities are never changed, the scaled ones are calculated from them
  scaled(quantity: number): number {
    const original = this.recipe()?.servings ?? 1;
    return (quantity * this.servings()) / original;
  }

  changeServings(delta: number): void {
    this.chosenServings.set(this.clampServings(this.servings() + delta));
  }

  setServings(input: HTMLInputElement): void {
    const value = Number.parseInt(input.value, 10);
    const next = Number.isNaN(value) ? this.servings() : this.clampServings(value);
    this.chosenServings.set(next);
    input.value = String(next);
  }

  resetServings(): void {
    this.chosenServings.set(null);
  }

  private clampServings(value: number): number {
    return Math.min(MAX_SERVINGS, Math.max(MIN_SERVINGS, value));
  }

  preparationLabel(type: PreparationType): string {
    const option = PREPARATION_TYPES.find((t) => t.value === type);
    return option ? option.label : type;
  }

  toggleFavorite(): void {
    const recipe = this.recipe();
    if (!recipe || this.favoriteBusy()) {
      return;
    }
    const wasFavorite = this.favorite() === true;
    const request = wasFavorite
      ? this.favoriteService.remove(recipe.id)
      : this.favoriteService.add(recipe.id);

    this.favoriteBusy.set(true);
    this.actionError.set(null);
    request.subscribe({
      next: () => {
        this.favorite.set(!wasFavorite);
        this.favoriteBusy.set(false);
      },
      error: (err) => {
        this.favoriteBusy.set(false);
        this.actionError.set(apiErrorMessage(err));
      },
    });
  }

  private loadFavorite(recipeId: number): void {
    if (!this.auth.isLoggedIn()) {
      return;
    }
    this.favoriteService.isFavorite(recipeId).subscribe({
      next: (favorite) => this.favorite.set(favorite),
      error: (err) => this.actionError.set(apiErrorMessage(err)),
    });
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