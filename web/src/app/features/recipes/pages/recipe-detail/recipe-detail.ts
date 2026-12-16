import { DecimalPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AuthService } from '../../../../services/auth.service';
import { PREPARATION_TYPES, PreparationType, RecipeDetail } from '../../../../shared/models/recipe';
import { RecipeService } from '../../services/recipe.service';

@Component({
  selector: 'app-recipe-detail',
  imports: [RouterLink, DecimalPipe],
  template: `
    @if (error()) {
      <p class="err">{{ error() }}</p>
    } @else if (recipe(); as r) {
      <article class="recipe">
        <span class="tag">{{ r.dishType }}</span>
        <h1>{{ r.title }}</h1>
        <p class="meta">
          by <a [routerLink]="['/profile', r.author]">{{ r.author }}</a> ·
          {{ formatMinutes(r.totalTimeMinutes) }} · {{ r.servings }} servings ·
          @if (r.averageRating !== null) { ★ {{ r.averageRating | number: '1.1-1' }} } @else { No ratings }
        </p>

        <div class="actions">
          @if (isAuthor()) {
            <a class="btn secondary" [routerLink]="['/recipes', r.id, 'edit']">Edit</a>
          }
        </div>

        @if (r.story) {
          <h2>Story</h2>
          <p>{{ r.story }}</p>
        }

        <h2>Preparation</h2>
        @if (r.steps.length === 0) {
          <p class="muted">This recipe has no preparation steps yet.</p>
        } @else {
          <ol class="steps">
            @for (s of r.steps; track s.id) {
              <li class="card">
                <div class="step-head">
                  <h3>{{ s.title }}</h3>
                  <span class="badge">
                    {{ typeLabel(s.preparationType) }}@if (s.durationMinutes) { · {{ formatMinutes(s.durationMinutes) }} }
                  </span>
                </div>
                @if (s.description) {
                  <p>{{ s.description }}</p>
                }
              </li>
            }
          </ol>
          <p class="total">Total time: <strong>{{ formatMinutes(r.totalTimeMinutes) }}</strong></p>
        }
      </article>
    }
  `,
  styles: [`
    .recipe { max-width: 720px; }
    .meta, .muted { color: var(--muted); }
    .actions { display: flex; gap: 8px; margin: 12px 0; }
    .secondary { background: var(--line); color: var(--ink); text-decoration: none; }
    .steps { list-style: decimal; padding-left: 24px; display: flex; flex-direction: column; gap: 12px; }
    .steps li { padding: 12px 16px; }
    .step-head { display: flex; justify-content: space-between; gap: 12px; align-items: baseline; flex-wrap: wrap; }
    .step-head h3 { margin: 0; }
    .badge { color: var(--olive); font-weight: 600; font-size: 0.9rem; }
    .err { color: var(--tomato); }
  `],
})
export class RecipeDetailPage {
  private readonly route = inject(ActivatedRoute);
  private readonly recipes = inject(RecipeService);
  readonly auth = inject(AuthService);

  readonly recipe = signal<RecipeDetail | null>(null);
  readonly error = signal('');

  readonly isAuthor = computed(
    () => this.auth.currentUser()?.username === this.recipe()?.author,
  );

  constructor() {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.recipes.getById(id).subscribe({
      next: (r) => this.recipe.set(r),
      error: () => this.error.set('Recipe not found.'),
    });
  }

  typeLabel(type: PreparationType): string {
    return PREPARATION_TYPES.find((t) => t.value === type)?.label ?? type;
  }

  formatMinutes(total: number): string {
    const h = Math.floor(total / 60);
    const m = total % 60;
    if (h === 0) return `${m} min`;
    return m === 0 ? `${h} h` : `${h} h ${m} min`;
  }
}