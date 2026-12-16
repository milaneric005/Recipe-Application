import { Component, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormArray, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { RecipeDetails, RecipeRequest } from '../../../../shared/models/recipe';
import { StepEditor } from '../../components/step-editor/step-editor';
import { IngredientGroup, createIngredientGroup } from '../../forms/ingredient-form';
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
      <label for="recipe-title">Title</label>
      <input id="recipe-title" formControlName="title" />
      @if (form.controls.title.touched && form.controls.title.invalid) {
        <p class="err">Title is required (max 200 characters).</p>
      }

      <div class="row">
        <div>
          <label for="recipe-dish-type">Dish type</label>
          <select id="recipe-dish-type" formControlName="dishTypeId">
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
          <label for="recipe-servings">Servings</label>
          <input id="recipe-servings" type="number" min="1" max="100" formControlName="servings" />
        </div>
      </div>

      <label for="recipe-story">Recipe story (optional)</label>
      <textarea id="recipe-story" rows="3" formControlName="story"></textarea>

      <h2>Ingredients</h2>
      @if (ingredients().length === 0) {
        <p class="muted">No ingredients are available yet. Run the test data script or ask an administrator.</p>
      }
      <div class="lines">
        @for (line of form.controls.ingredients.controls; track line; let i = $index) {
          <div class="line" [formGroup]="line">
            <select formControlName="ingredientId" [attr.aria-label]="'Ingredient ' + (i + 1)">
              <option [ngValue]="null" disabled>Ingredient…</option>
              @for (ingredient of ingredients(); track ingredient.id) {
                <option [ngValue]="ingredient.id">{{ ingredient.name }}</option>
              }
            </select>
            <input
              type="number"
              min="0"
              step="any"
              placeholder="Qty (empty = to taste)"
              formControlName="quantity"
              [attr.aria-label]="'Quantity ' + (i + 1)"
            />
            <select formControlName="unitId" [attr.aria-label]="'Unit ' + (i + 1)">
              <option [ngValue]="null">No unit</option>
              @for (unit of units(); track unit.id) {
                <option [ngValue]="unit.id">{{ unit.abbreviation }}</option>
              }
            </select>
            <button
              type="button"
              class="ghost danger"
              [disabled]="form.controls.ingredients.length === 1"
              (click)="removeIngredient(i)"
              [attr.aria-label]="'Remove ingredient ' + (i + 1)"
            >
              ✕
            </button>
          </div>
          @if (line.touched && line.controls.ingredientId.invalid) {
            <p class="err">Choose an ingredient.</p>
          }
          @if (line.hasError('unitRequired')) {
            <p class="err">Choose a unit for this quantity (or leave the quantity empty for "to taste").</p>
          }
        }
      </div>
      <button type="button" class="add" (click)="addIngredient()">+ Add ingredient</button>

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
    .lines { display: flex; flex-direction: column; gap: 8px; }
    .line { display: grid; grid-template-columns: 2fr 1fr 1fr auto; gap: 8px; align-items: center; }
    .ghost { background: transparent; color: var(--ink); border: 1px solid var(--line); padding: 4px 10px; }
    .ghost:disabled { opacity: 0.4; cursor: default; }
    .danger { color: var(--tomato); }
    .add { align-self: flex-start; background: transparent; color: var(--muted); padding-left: 0; }
    .add:hover { background: transparent; color: var(--tomato); }
    .muted { color: var(--muted); }
    @media (max-width: 600px) {
      .row { grid-template-columns: 1fr; }
      .line { grid-template-columns: 1fr 1fr; }
    }
  `],
})
export class RecipeForm {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly recipes = inject(RecipeService);

  readonly recipeId = Number(this.route.snapshot.paramMap.get('id')) || null;
  readonly dishTypes = toSignal(this.recipes.getDishTypes(), { initialValue: [] });
  readonly ingredients = toSignal(this.recipes.getIngredients(), { initialValue: [] });
  readonly units = toSignal(this.recipes.getUnits(), { initialValue: [] });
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
    ingredients: new FormArray<IngredientGroup>([createIngredientGroup()]),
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

  addIngredient(): void {
    this.form.controls.ingredients.push(createIngredientGroup());
  }

  removeIngredient(index: number): void {
    if (this.form.controls.ingredients.length > 1) {
      this.form.controls.ingredients.removeAt(index);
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
      ingredients: v.ingredients.map((line) => ({
        ingredientId: line.ingredientId!,
        quantity: line.quantity ?? null,
        unitId: line.unitId ?? null,
      })),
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
    this.form.controls.ingredients.clear();
    recipe.ingredients.forEach((line) => this.form.controls.ingredients.push(createIngredientGroup(line)));
    if (recipe.ingredients.length === 0) {
      this.form.controls.ingredients.push(createIngredientGroup());
    }
    recipe.steps.forEach((step) => this.form.controls.steps.push(createStepGroup(step)));
  }
}