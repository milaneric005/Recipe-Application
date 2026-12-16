import { Component, OnInit, computed, inject, input, output, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../../services/auth.service';
import { apiErrorMessage } from '../../../../shared/api-error';
import { RatingSummary } from '../../../../shared/models/rating';
import { RatingService } from '../../services/rating.service';

@Component({ 
  selector: 'app-recipe-rating',
  imports: [DecimalPipe, RouterLink],
  templateUrl: './recipe-rating.html',
  styleUrl: './recipe-rating.css',
})
export class RecipeRating implements OnInit {
  private readonly ratingService = inject(RatingService);
  private readonly auth = inject(AuthService);

  readonly recipeId = input.required<number>();
  readonly isAuthor = input(false);
  readonly changed = output<RatingSummary>();

  readonly stars = [1, 2, 3, 4, 5];

  readonly summary = signal<RatingSummary | null>(null);
  readonly hovered = signal(0);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);

  readonly loggedIn = computed(() => this.auth.currentUser() !== null);
  readonly canRate = computed(() => this.loggedIn() && !this.isAuthor());

  // stars to fill: the hovered one while the mouse is over the stars, otherwise the user's own score
  readonly filled = computed(() => this.hovered() || this.summary()?.myScore || 0);

  ngOnInit(): void {
    this.ratingService.get(this.recipeId()).subscribe({
      next: (summary) => this.summary.set(summary),
      error: (err) => this.error.set(apiErrorMessage(err)),
    });
  }

  rate(score: number): void {
    if (!this.canRate() || this.saving()) {
      return;
    }
    this.saving.set(true);
    this.error.set(null);
    this.ratingService.rate(this.recipeId(), score).subscribe({
      next: (summary) => {
        this.summary.set(summary);
        this.saving.set(false);
        this.changed.emit(summary);
      },
      error: (err) => {
        this.saving.set(false);
        this.error.set(apiErrorMessage(err));
      },
    });
  }
}