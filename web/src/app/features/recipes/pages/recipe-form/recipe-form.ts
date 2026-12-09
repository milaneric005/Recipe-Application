import { Component, inject, signal } from '@angular/core';
import { FormArray, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { AuthService } from '../../../../services/auth.service';
import { apiErrorMessage } from '../../../../shared/api-error';
import { Ingredient, RecipeDetails, RecipeRequest, Unit } from '../../../../shared/models/recipe';
import { LookupType } from '../../../admin/models/lookup-type';
import { LookupTypeService } from '../../../admin/services/lookup-type.service';
import { RecipeService } from '../../services/recipe.service';

@Component({
  selector: 'app-recipe-form',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './recipe-form.html',
  styleUrl: './recipe-form.css',
})
export class RecipeForm {
  private readonly fb = inject(FormBuilder);
  private readonly recipeService = inject(RecipeService);
  private readonly lookupService = inject(LookupTypeService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly recipeId = Number(inject(ActivatedRoute).snapshot.paramMap.get('id')) || null;

  readonly dishTypes = signal<LookupType[]>([]);
  readonly ingredients = signal<Ingredient[]>([]);
  readonly units = signal<Unit[]>([]);

  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);

  readonly form = this.fb.group({
    title: this.fb.nonNullable.control('', [Validators.required, Validators.maxLength(200)]),
    dishTypeId: this.fb.control<number | null>(null, Validators.required),
    servings: this.fb.control<number | null>(4, [Validators.required, Validators.min(1), Validators.max(100)]),
    story: this.fb.nonNullable.control('', Validators.maxLength(5000)),
    ingredients: this.fb.array([this.line()]),
  });

  get lines(): FormArray {
    return this.form.controls.ingredients;
  }

  constructor() {
    forkJoin({
      dishTypes: this.lookupService.getAll('dish-types'),
      ingredients: this.recipeService.getIngredients(),
      units: this.recipeService.getUnits(),
    }).subscribe({
      next: ({ dishTypes, ingredients, units }) => {
        this.dishTypes.set(dishTypes);
        this.ingredients.set(ingredients);
        this.units.set(units);
        if (this.recipeId) {
          this.loadRecipe(this.recipeId);
        } else {
          this.loading.set(false);
        }
      },
      error: (err) => {
        this.error.set(apiErrorMessage(err));
        this.loading.set(false);
      },
    });
  }

  addLine(): void {
    this.lines.push(this.line());
  }

  removeLine(index: number): void {
    this.lines.removeAt(index);
  }

  save(): void {
    this.error.set(null);
    if (this.form.invalid || this.lines.length === 0) {
      this.form.markAllAsTouched();
      this.error.set('Please fill in all required fields and add at least one ingredient.');
      return;
    }
    const value = this.form.getRawValue();
    const ingredients = value.ingredients.map((l) => ({
      ingredientId: l.ingredientId!,
      quantity: l.quantity ?? null,
      unitId: l.unitId ?? null,
    }));
    if (ingredients.some((l) => l.quantity !== null && l.unitId === null)) {
      this.error.set('Choose a unit for every ingredient that has a quantity.');
      return;
    }
    const request: RecipeRequest = {
      title: value.title.trim(),
      dishTypeId: value.dishTypeId!,
      servings: value.servings!,
      story: value.story,
      ingredients,
    };

    this.saving.set(true);
    const call = this.recipeId
      ? this.recipeService.update(this.recipeId, request)
      : this.recipeService.create(request);
    call.subscribe({
      next: (recipe) => this.router.navigate(['/recipes', recipe.id]),
      error: (err) => {
        this.saving.set(false);
        this.error.set(apiErrorMessage(err));
      },
    });
  }

  private loadRecipe(id: number): void {
    this.recipeService.getById(id).subscribe({
      next: (recipe) => {
        if (recipe.author !== this.auth.currentUser()?.username) {
          this.error.set('Only the author can edit this recipe.');
        } else {
          this.fill(recipe);
        }
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(apiErrorMessage(err));
        this.loading.set(false);
      },
    });
  }

  private fill(recipe: RecipeDetails): void {
    this.lines.clear();
    recipe.ingredients.forEach((l) =>
      this.lines.push(this.line(l.ingredientId, l.quantity, l.unitId)),
    );
    this.form.patchValue({
      title: recipe.title,
      dishTypeId: recipe.dishTypeId,
      servings: recipe.servings,
      story: recipe.story ?? '',
    });
  }

  private line(ingredientId: number | null = null, quantity: number | null = null, unitId: number | null = null) {
    return this.fb.group({
      ingredientId: this.fb.control<number | null>(ingredientId, Validators.required),
      quantity: this.fb.control<number | null>(quantity, Validators.min(0.001)),
      unitId: this.fb.control<number | null>(unitId),
    });
  }
}
