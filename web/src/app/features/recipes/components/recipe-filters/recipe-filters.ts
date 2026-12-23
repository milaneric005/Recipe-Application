import { Component, OnInit, effect, inject, input, output, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { apiErrorMessage } from '../../../../shared/api-error';
import { PREPARATION_TYPES, PreparationType } from '../../../../shared/models/recipe';
import {
  RecipeSearchCriteria,
  RecipeSearchService,
  SearchLookups,
} from '../../services/recipe-search.service';

type TimeUnit = 'min' | 'h';
type IdFilter = 'dishTypeIds' | 'dietTypeIds' | 'mealTypeIds' | 'excludedAllergenIds';

// dropdown panel with all filters of the advanced search (6); the parent applies them
@Component({
  selector: 'app-recipe-filters',
  imports: [ReactiveFormsModule],
  templateUrl: './recipe-filters.html',
  styleUrl: './recipe-filters.css',
})
export class RecipeFilters implements OnInit {
  private readonly searchService = inject(RecipeSearchService);

  // filters that are applied right now
  readonly value = input.required<RecipeSearchCriteria>();

  readonly applied = output<RecipeSearchCriteria>();
  readonly closed = output<void>();

  readonly preparationTypes = PREPARATION_TYPES;

  readonly lookups = signal<SearchLookups | null>(null);
  readonly lookupError = signal<string | null>(null);
  readonly formError = signal<string | null>(null);

  // filters the user is choosing, applied with the Apply button
  readonly draft = signal<RecipeSearchCriteria | null>(null);

  readonly timeForm = new FormGroup({
    minValue: new FormControl<number | null>(null),
    minUnit: new FormControl<TimeUnit>('min', { nonNullable: true }),
    maxValue: new FormControl<number | null>(null),
    maxUnit: new FormControl<TimeUnit>('min', { nonNullable: true }),
  });

  constructor() {
    effect(() => {
      const value = this.value();
      this.draft.set(value);
      const min = this.fromMinutes(value.minTime);
      const max = this.fromMinutes(value.maxTime);
      this.timeForm.setValue({
        minValue: min.value,
        minUnit: min.unit,
        maxValue: max.value,
        maxUnit: max.unit,
      });
    });
  }

  ngOnInit(): void {
    this.searchService.getLookups().subscribe({
      next: (lookups) => this.lookups.set(lookups),
      error: (err) => this.lookupError.set(apiErrorMessage(err)),
    });
  }

  isSelected(filter: IdFilter, id: number): boolean {
    return this.draft()?.[filter].includes(id) ?? false;
  }

  toggle(filter: IdFilter, id: number): void {
    this.draft.update((d) =>
      d === null
        ? d
        : {
            ...d,
            [filter]: d[filter].includes(id) ? d[filter].filter((v) => v !== id) : [...d[filter], id],
          },
    );
  }

  isPreparationSelected(type: PreparationType): boolean {
    return this.draft()?.preparationTypes.includes(type) ?? false;
  }

  togglePreparation(type: PreparationType): void {
    this.draft.update((d) =>
      d === null
        ? d
        : {
            ...d,
            preparationTypes: d.preparationTypes.includes(type)
              ? d.preparationTypes.filter((t) => t !== type)
              : [...d.preparationTypes, type],
          },
    );
  }

  apply(): void {
    const draft = this.draft();
    if (draft === null) {
      return;
    }
    const time = this.timeForm.getRawValue();
    const minTime = this.toMinutes(time.minValue, time.minUnit);
    const maxTime = this.toMinutes(time.maxValue, time.maxUnit);

    if (Number.isNaN(minTime) || Number.isNaN(maxTime)) {
      this.formError.set('Preparation time must be a positive number.');
      return;
    }
    if (minTime !== null && maxTime !== null && minTime > maxTime) {
      this.formError.set('"From" time cannot be greater than "to" time.');
      return;
    }
    this.formError.set(null);
    this.applied.emit({ ...draft, minTime, maxTime });
  }

  reset(): void {
    this.formError.set(null);
    this.applied.emit({
      query: this.value().query,
      dishTypeIds: [],
      dietTypeIds: [],
      mealTypeIds: [],
      preparationTypes: [],
      excludedAllergenIds: [],
      minTime: null,
      maxTime: null,
    });
  }

  // null = no limit, NaN = invalid input
  private toMinutes(value: number | null, unit: TimeUnit): number | null {
    if (value === null || (value as unknown) === '') {
      return null;
    }
    const number = Number(value);
    if (!Number.isFinite(number) || number < 0) {
      return NaN;
    }
    return Math.round(unit === 'h' ? number * 60 : number);
  }

  private fromMinutes(minutes: number | null): { value: number | null; unit: TimeUnit } {
    if (minutes === null) {
      return { value: null, unit: 'min' };
    }
    return minutes >= 60 && minutes % 60 === 0
      ? { value: minutes / 60, unit: 'h' }
      : { value: minutes, unit: 'min' };
  }
} 