import { Component, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormArray, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../../services/auth.service';
import { apiErrorMessage } from '../../../../shared/api-error';
import { RecipeDetails, RecipeRequest } from '../../../../shared/models/recipe';
import { StepEditor } from '../../components/step-editor/step-editor';
import { IngredientGroup, createIngredientGroup } from '../../forms/ingredient-form';
import { StepGroup, createStepGroup, notBlankValidator } from '../../forms/step-form';
import { RecipeService } from '../../services/recipe.service';

@Component({
  selector: 'app-recipe-form',
  imports: [ReactiveFormsModule, RouterLink, StepEditor],
  templateUrl: './recipe-form.html',
  styleUrl: './recipe-form.css',
})
export class RecipeForm {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly recipes = inject(RecipeService);
  private readonly auth = inject(AuthService);

  readonly recipeId = Number(this.route.snapshot.paramMap.get('id')) || null;
  readonly dishTypes = toSignal(this.recipes.getDishTypes(), { initialValue: [] });
  readonly ingredients = toSignal(this.recipes.getIngredients(), { initialValue: [] });
  readonly units = toSignal(this.recipes.getUnits(), { initialValue: [] });
  // the form is shown only after an existing recipe is loaded, so it cannot be overwritten with empty data
  readonly loading = signal(this.recipeId !== null);
  readonly loadError = signal('');
  readonly error = signal('');
  readonly submitted = signal(false);
  readonly saving = signal(false);

  readonly form = new FormGroup({
    title: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, notBlankValidator, Validators.maxLength(200)],
    }),
    dishTypeId: new FormControl<number | null>(null, Validators.required),
    servings: new FormControl(4, {
      nonNullable: true,
      validators: [Validators.required, Validators.min(1), Validators.max(100)],
    }),
    story: new FormControl('', { nonNullable: true, validators: Validators.maxLength(5000) }),
    ingredients: new FormArray<IngredientGroup>([createIngredientGroup()]),
    steps: new FormArray<StepGroup>([]),
  });

  constructor() {
    if (this.recipeId) {
      this.recipes.getById(this.recipeId).subscribe({
        next: (recipe) => {
          if (recipe.author !== this.auth.currentUser()?.username) {
            this.loadError.set('Only the author can change this recipe.');
            return;
          }
          this.fill(recipe);
          this.loading.set(false);
        },
        error: (err) => this.loadError.set(apiErrorMessage(err)),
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
    this.error.set('');
    if (this.form.invalid) {
      this.submitted.set(true);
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
        description: s.description.trim(),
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
        this.error.set(apiErrorMessage(err));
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