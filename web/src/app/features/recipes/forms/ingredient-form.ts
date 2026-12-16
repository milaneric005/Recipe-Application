import { AbstractControl, FormControl, FormGroup, ValidationErrors, Validators } from '@angular/forms';
import { RecipeIngredientLine } from '../../../shared/models/recipe';

/** A quantity needs a unit (same rule as the database check). Empty quantity = "to taste". */
export function unitRequiredValidator(group: AbstractControl): ValidationErrors | null {
  const quantity = group.get('quantity')?.value;
  const unitId = group.get('unitId')?.value;
  const hasQuantity = quantity !== null && quantity !== undefined && quantity !== '';
  return hasQuantity && (unitId === null || unitId === undefined) ? { unitRequired: true } : null;
}

export function createIngredientGroup(line?: RecipeIngredientLine) {
  return new FormGroup(
    {
      ingredientId: new FormControl<number | null>(line?.ingredientId ?? null, Validators.required),
      quantity: new FormControl<number | null>(line?.quantity ?? null, Validators.min(0.001)),
      unitId: new FormControl<number | null>(line?.unitId ?? null),
    },
    { validators: unitRequiredValidator },
  );
}

export type IngredientGroup = ReturnType<typeof createIngredientGroup>;