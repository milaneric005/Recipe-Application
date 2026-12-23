import { Component, computed, effect, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, ParamMap, Router } from '@angular/router';
import { map } from 'rxjs';
import { apiErrorMessage } from '../../../../shared/api-error';
import { RecipeCard } from '../../../../shared/components/recipe-card/recipe-card';
import { Page } from '../../../../shared/models/page';
import { PREPARATION_TYPES, PreparationType, Recipe } from '../../../../shared/models/recipe';
import {
  RecipeSearchCriteria,
  RecipeSearchService,
  SearchLookups,
} from '../../services/recipe-search.service';

const PAGE_SIZE = 12;

type TimeUnit = 'min' | 'h';
type IdFilter = 'dishTypeIds' | 'dietTypeIds' | 'mealTypeIds' | 'excludedAllergenIds';

const EMPTY_CRITERIA: RecipeSearchCriteria = {
  query: '',
  dishTypeIds: [],
  dietTypeIds: [],
  mealTypeIds: [],
  preparationTypes: [],
  excludedAllergenIds: [],
  minTime: null,
  maxTime: null,
};

// the search and all filters live in the url (/search?q=soup&diet=2,3&maxTime=45),
// so results can be shared and the back button works
@Component({
  selector: 'app-search',
  imports: [ReactiveFormsModule, RecipeCard],
  templateUrl: './search.html',
  styleUrl: './search.css',
})
export class Search {
  private readonly searchService = inject(RecipeSearchService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly preparationTypes = PREPARATION_TYPES;

  private readonly params = toSignal(
    this.route.queryParamMap.pipe(map((params) => this.readParams(params))),
    { initialValue: { criteria: EMPTY_CRITERIA, page: 0 } },
  );

  readonly applied = computed(() => this.params().criteria);
  readonly page = computed(() => this.params().page);

  readonly lookups = signal<SearchLookups | null>(null);
  readonly lookupError = signal<string | null>(null);

  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly formError = signal<string | null>(null);
  readonly result = signal<Page<Recipe> | null>(null);
  readonly showFilters = signal(true);

  // filters the user is choosing, applied with the Search button
  readonly draft = signal<RecipeSearchCriteria>(EMPTY_CRITERIA);

  readonly form = new FormGroup({
    query: new FormControl('', { nonNullable: true }),
    minValue: new FormControl<number | null>(null),
    minUnit: new FormControl<TimeUnit>('min', { nonNullable: true }),
    maxValue: new FormControl<number | null>(null),
    maxUnit: new FormControl<TimeUnit>('min', { nonNullable: true }),
  });

  readonly recipes = computed(() => this.result()?.content ?? []);
  readonly total = computed(() => this.result()?.totalElements ?? 0);
  readonly totalPages = computed(() => Math.max(this.result()?.totalPages ?? 1, 1));

  readonly activeFilterCount = computed(() => {
    const c = this.applied();
    return (
      c.dishTypeIds.length +
      c.dietTypeIds.length +
      c.mealTypeIds.length +
      c.preparationTypes.length +
      c.excludedAllergenIds.length +
      (c.minTime !== null ? 1 : 0) +
      (c.maxTime !== null ? 1 : 0)
    );
  });

  readonly hasSearch = computed(() => this.applied().query !== '' || this.activeFilterCount() > 0);

  constructor() {
    this.searchService.getLookups().subscribe({
      next: (lookups) => this.lookups.set(lookups),
      error: (err) => this.lookupError.set(apiErrorMessage(err)),
    });

    effect(() => {
      const { criteria, page } = this.params();
      this.fillForm(criteria);
      this.load(criteria, page);
    });
  }

  isSelected(filter: IdFilter, id: number): boolean {
    return this.draft()[filter].includes(id);
  }

  toggle(filter: IdFilter, id: number): void {
    this.draft.update((d) => ({
      ...d,
      [filter]: d[filter].includes(id) ? d[filter].filter((v) => v !== id) : [...d[filter], id],
    }));
  }

  isPreparationSelected(type: PreparationType): boolean {
    return this.draft().preparationTypes.includes(type);
  }

  togglePreparation(type: PreparationType): void {
    this.draft.update((d) => ({
      ...d,
      preparationTypes: d.preparationTypes.includes(type)
        ? d.preparationTypes.filter((t) => t !== type)
        : [...d.preparationTypes, type],
    }));
  }

  submit(): void {
    const value = this.form.getRawValue();
    const minTime = this.toMinutes(value.minValue, value.minUnit);
    const maxTime = this.toMinutes(value.maxValue, value.maxUnit);

    if (Number.isNaN(minTime) || Number.isNaN(maxTime)) {
      this.formError.set('Preparation time must be a positive number.');
      return;
    }
    if (minTime !== null && maxTime !== null && minTime > maxTime) {
      this.formError.set('"From" time cannot be greater than "to" time.');
      return;
    }
    this.formError.set(null);
    this.navigate({ ...this.draft(), query: value.query.trim(), minTime, maxTime }, 0);
  }

  resetFilters(): void {
    this.formError.set(null);
    this.navigate({ ...EMPTY_CRITERIA, query: this.form.controls.query.value.trim() }, 0);
  }

  goToPage(page: number): void {
    if (page < 0 || page >= this.totalPages() || this.loading()) {
      return;
    }
    this.navigate(this.applied(), page);
  }

  private navigate(c: RecipeSearchCriteria, page: number): void {
    const list = (values: (number | string)[]) => (values.length > 0 ? values.join(',') : null);
    this.router.navigate(['/search'], {
      queryParams: {
        q: c.query || null,
        dish: list(c.dishTypeIds),
        diet: list(c.dietTypeIds),
        meal: list(c.mealTypeIds),
        prep: list(c.preparationTypes),
        noAllergen: list(c.excludedAllergenIds),
        minTime: c.minTime,
        maxTime: c.maxTime,
        page: page > 0 ? page + 1 : null,
      },
    });
  }

  private load(criteria: RecipeSearchCriteria, page: number): void {
    this.loading.set(true);
    this.error.set(null);
    this.searchService.search(criteria, page, PAGE_SIZE).subscribe({
      next: (result) => {
        this.result.set(result);
        this.loading.set(false);
      },
      error: (err) => {
        this.result.set(null);
        this.error.set(apiErrorMessage(err));
        this.loading.set(false);
      },
    });
  }

  private fillForm(c: RecipeSearchCriteria): void {
    this.draft.set(c);
    const min = this.fromMinutes(c.minTime);
    const max = this.fromMinutes(c.maxTime);
    this.form.setValue({
      query: c.query,
      minValue: min.value,
      minUnit: min.unit,
      maxValue: max.value,
      maxUnit: max.unit,
    });
  }

  private readParams(params: ParamMap): { criteria: RecipeSearchCriteria; page: number } {
    const ids = (name: string) =>
      (params.get(name) ?? '')
        .split(',')
        .map(Number)
        .filter((n) => Number.isInteger(n) && n > 0);
    const time = (name: string) => {
      const value = Number(params.get(name));
      return params.get(name) !== null && Number.isInteger(value) && value >= 0 ? value : null;
    };
    const validTypes = PREPARATION_TYPES.map((t) => t.value);

    return {
      criteria: {
        query: (params.get('q') ?? '').trim(),
        dishTypeIds: ids('dish'),
        dietTypeIds: ids('diet'),
        mealTypeIds: ids('meal'),
        preparationTypes: (params.get('prep') ?? '')
          .split(',')
          .filter((t): t is PreparationType => validTypes.includes(t as PreparationType)),
        excludedAllergenIds: ids('noAllergen'),
        minTime: time('minTime'),
        maxTime: time('maxTime'),
      },
      page: Math.max(Number(params.get('page') ?? '1') || 1, 1) - 1,
    };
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