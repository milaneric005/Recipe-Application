import { Component, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormArray, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { RecipeDetails, RecipeRequest } from '../../../../shared/models/recipe';
import { StepEditor } from '../../components/step-editor/step-editor';
import { StepGroup, createStepGroup } from '../../forms/step-form';
import { RecipeService } from '../../services/recipe.service';

@Component({
  selector: 'app-recipe-form',
  imports: [ReactiveFormsModule, RouterLink, StepEditor],
  template: `
    <h1>{{ recipeId ? 'Edit recipe' : 'New recipe' }}</h1>

    @if (error()) {
      <p class="err">{{ error() }}</p>
    }

    <form [formGroup]="form" (ngSubmit)="save()" class="form">
      <label>Title</label>
      <input formControlName="title" />
      @if (form.controls.title.touched && form.controls.title.invalid) {
        <p class="err">Title is required (max 200 characters).</p>
      }

      <div class="row">
        <div>
          <label>Dish type</label>
          <select formControlName="dishTypeId">
            <option [ngValue]="null" disabled>Choose…</option>
            @for (d of dishTypes(); track d.id) {
              <option [ngValue]="d.id">{{ d.name }}</option>
            }
          </select>
          @if (form.controls.dishTypeId.touched && form.controls.dishTypeId.invalid) {
            <p class="err">Choose a dish type.</p>
          }
        </div>
        <div>
          <label>Servings</label>
          <input type="number" min="1" max="100" formControlName="servings" />
        </div>
      </div>

      <label>Recipe story (optional)</label>
      <textarea rows="3" formControlName="story"></textarea>

      <h2>Preparation steps</h2>
      <app-step-editor [steps]="form.controls.steps" />

      <p class="total">Total time: <strong>{{ totalMinutes() }} min</strong> (sum of step durations)</p>

      <div class="actions">
        <button type="submit" [disabled]="saving()">{{ saving() ? 'Saving…' : 'Save recipe' }}</button>
        <a class="btn secondary" [routerLink]="recipeId ? ['/recipes', recipeId] : ['/']">Cancel</a>
      </div>
    </form>
  `,
  styles: [`
    .form { display: flex; flex-direction: column; gap: 6px; max-width: 720px; }
    .row { display: grid; grid-template-columns: 2fr 1fr; gap: 12px; }
    label { font-weight: 600; margin-top: 8px; }
    .actions { display: flex; gap: 8px; margin-top: 12px; }
    .secondary { background: var(--line); color: var(--ink); text-decoration: none; }
    .err { color: var(--tomato); margin: 0; font-size: 0.9rem; }
    .total { margin-top: 8px; }
  `],
})
export class RecipeForm {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly recipes = inject(RecipeService);

  readonly recipeId = Number(this.route.snapshot.paramMap.get('id')) || null;
  readonly dishTypes = toSignal(this.recipes.getDishTypes(), { initialValue: [] });
  readonly error = signal('');
  readonly saving = signal(false);

  readonly form = new FormGroup({
    title: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(200)],
    }),
    dishTypeId: new FormControl<number | null>(null, Validators.required),
    servings: new FormControl(4, {
      nonNullable: true,
      validators: [Validators.required, Validators.min(1), Validators.max(100)],
    }),
    story: new FormControl('', { nonNullable: true }),
    steps: new FormArray<StepGroup>([]),
  });

  constructor() {
    if (this.recipeId) {
      this.recipes.getById(this.recipeId).subscribe({
        next: (recipe) => this.fill(recipe),
        error: () => this.error.set('Recipe not found.'),
      });
    }
  }

  totalMinutes(): number {
    return this.form.controls.steps.controls.reduce(
      (sum, group) => sum + (group.controls.durationMinutes.value ?? 0),
      0,
    );
  }

  save(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) {
      return;
    }

    const v = this.form.getRawValue();
    const body: RecipeRequest = {
      title: v.title.trim(),
      dishTypeId: v.dishTypeId!,
      servings: v.servings,
      story: v.story.trim() || null,
      ingredients: [],
      // order on the server = position in this array
      steps: v.steps.map((s) => ({
        title: s.title.trim(),
        description: s.description.trim() || null,
        preparationType: s.preparationType,
        durationMinutes: s.durationMinutes,
      })),
    };

    this.saving.set(true);
    const request = this.recipeId
      ? this.recipes.update(this.recipeId, body)
      : this.recipes.create(body);

    request.subscribe({
      next: (saved) => this.router.navigate(['/recipes', saved.id]),
      error: (err) => {
        this.saving.set(false);
        this.error.set(err?.error?.message ?? 'Saving failed.');
      },
    });
  }

  private fill(recipe: RecipeDetails): void {
    this.form.patchValue({
      title: recipe.title,
      dishTypeId: recipe.dishTypeId,
      servings: recipe.servings,
      story: recipe.story ?? '',
    });
    recipe.steps.forEach((step) => this.form.controls.steps.push(createStepGroup(step)));
  }
}