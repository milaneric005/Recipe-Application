import { Component, Injector, afterNextRender, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { apiErrorMessage } from '../../../../shared/api-error';
import { ConfirmDialog } from '../../../../shared/components/confirm-dialog/confirm-dialog';
import { Ingredient } from '../../../../shared/models/recipe';
import { UserIngredient, UserIngredientRequest } from '../../../../shared/models/user-ingredient';
import { RecipeService } from '../../../recipes/services/recipe.service';
import { UserIngredientService } from '../../services/user-ingredient.service';

type ExpiryState = 'expired' | 'soon' | 'ok' | 'none';

@Component({
  selector: 'app-my-ingredients',
  imports: [DatePipe, DecimalPipe, ConfirmDialog, ReactiveFormsModule],
  templateUrl: './my-ingredients.html',
  styleUrl: './my-ingredients.css',
})
export class MyIngredients {
  private readonly service = inject(UserIngredientService);
  private readonly recipes = inject(RecipeService);
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly injector = inject(Injector);

  readonly maxBrand = 100;

  // Catalog for choosing an ingredient (typing filters the list) and the units
  readonly ingredients = toSignal(this.recipes.getIngredients(), { initialValue: [] });
  readonly units = toSignal(this.recipes.getUnits(), { initialValue: [] });

  readonly form = this.fb.group({
    ingredientName: this.fb.nonNullable.control('', [Validators.required]),
    brand: this.fb.nonNullable.control('', [Validators.maxLength(this.maxBrand)]),
    quantity: this.fb.control<number | null>(null, [Validators.min(0.001)]),
    unitId: this.fb.control<number | null>(null),
    expiryDate: this.fb.nonNullable.control(''),
  });

  readonly items = signal<UserIngredient[]>([]);
  readonly loading = signal(true);
  readonly loadError = signal('');
  readonly actionError = signal('');
  readonly focusedId = signal<number | null>(null);

  readonly editingId = signal<number | null>(null);
  readonly saving = signal(false);
  readonly formError = signal('');
  readonly success = signal('');

  readonly deleting = signal<UserIngredient | null>(null);
  readonly busy = signal(false);

  constructor() {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.loadError.set('');
    this.service.getAll().subscribe({
      next: (items) => {
        this.items.set(items);
        this.loading.set(false);
        this.focusTarget();
      },
      error: (err) => {
        this.loadError.set(apiErrorMessage(err));
        this.loading.set(false);
      },
    });
  }

  startEdit(item: UserIngredient): void {
    this.editingId.set(item.id);
    this.formError.set('');
    this.success.set('');
    this.form.setValue({
      ingredientName: item.ingredientName,
      brand: item.brand ?? '',
      quantity: item.quantity,
      unitId: item.unitId,
      expiryDate: item.expiryDate ?? '',
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  cancelEdit(): void {
    this.editingId.set(null);
    this.formError.set('');
    this.form.reset();
  }

  save(): void {
    this.formError.set('');
    this.success.set('');
    if (this.form.invalid || this.saving()) {
      this.form.markAllAsTouched();
      return;
    }

    const value = this.form.getRawValue();
    const ingredient = this.findIngredient(value.ingredientName);
    if (!ingredient) {
      this.formError.set('Choose an ingredient from the list.');
      return;
    }
    const quantity = value.quantity === null || String(value.quantity) === '' ? null : Number(value.quantity);
    if (quantity !== null && value.unitId === null) {
      this.formError.set('Choose a unit for the quantity.');
      return;
    }

    const request: UserIngredientRequest = {
      ingredientId: ingredient.id,
      brand: value.brand.trim() || null,
      quantity,
      unitId: quantity !== null ? Number(value.unitId) : null,
      expiryDate: value.expiryDate || null,
    };

    const id = this.editingId();
    const call = id === null ? this.service.create(request) : this.service.update(id, request);
    this.saving.set(true);
    call.subscribe({
      next: (saved) => {
        this.saving.set(false);
        this.items.update((list) =>
          [...list.filter((i) => i.id !== saved.id), saved].sort((a, b) =>
            a.ingredientName.localeCompare(b.ingredientName),
          ),
        );
        this.success.set(
          id === null ? `${saved.ingredientName} added.` : `${saved.ingredientName} saved.`,
        );
        this.editingId.set(null);
        this.form.reset();
      },
      error: (err) => {
        this.saving.set(false);
        this.formError.set(apiErrorMessage(err));
      },
    });
  }

  confirmDelete(): void {
    const item = this.deleting();
    if (!item || this.busy()) {
      return;
    }
    this.busy.set(true);
    this.actionError.set('');
    this.service.delete(item.id).subscribe({
      next: () => {
        this.items.update((list) => list.filter((i) => i.id !== item.id));
        if (this.editingId() === item.id) {
          this.cancelEdit();
        }
        this.busy.set(false);
        this.deleting.set(null);
      },
      error: (err) => {
        this.actionError.set(apiErrorMessage(err));
        this.busy.set(false);
        this.deleting.set(null);
      },
    });
  }

  // Expired, expires in the next 7 days, or later
  expiryState(item: UserIngredient): ExpiryState {
    if (!item.expiryDate) {
      return 'none';
    }
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const expiry = new Date(item.expiryDate + 'T00:00:00');
    const days = Math.round((expiry.getTime() - today.getTime()) / 86_400_000);
    if (days < 0) {
      return 'expired';
    }
    return days <= 7 ? 'soon' : 'ok';
  }

  private findIngredient(name: string): Ingredient | undefined {
    const wanted = name.trim().toLowerCase();
    return this.ingredients().find((i) => i.name.toLowerCase() === wanted);
  }

  // Opened from an expiry notification: scroll to that item
  private focusTarget(): void {
    const id = Number(this.route.snapshot.queryParamMap.get('id'));
    if (!this.items().some((i) => i.id === id)) {
      return;
    }
    this.focusedId.set(id);
    afterNextRender(
      () => document.getElementById(`ingredient-${id}`)?.scrollIntoView({ block: 'center' }),
      { injector: this.injector },
    );
  }
}