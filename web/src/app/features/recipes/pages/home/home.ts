import { Component, computed, effect, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, ParamMap, Router } from '@angular/router';
import { Observable, map } from 'rxjs';
import { apiErrorMessage } from '../../../../shared/api-error';
import { RecipeCard } from '../../../../shared/components/recipe-card/recipe-card';
import { Page } from '../../../../shared/models/page';
import { PREPARATION_TYPES, PreparationType, Recipe } from '../../../../shared/models/recipe';
import { RecipeFilters } from '../../components/recipe-filters/recipe-filters';
import { RecipeSearchCriteria, RecipeSearchService } from '../../services/recipe-search.service';
import { RecipeService } from '../../services/recipe.service';

type HomeTab = 'popular' | 'newest';

const PAGE_SIZE = 6;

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

interface HomeState {
  tab: HomeTab;
  page: number;
  criteria: RecipeSearchCriteria;
}

// home page with popular/newest recipes, search by name and filters (6, 7);
// everything is kept in the url (/?tab=newest&q=soup&diet=2,3), so the back button works
@Component({
  selector: 'app-home',
  imports: [ReactiveFormsModule, RecipeCard, RecipeFilters],
  templateUrl: './home.html',
  styleUrl: './home.css',
})
export class Home {
  private readonly recipeService = inject(RecipeService);
  private readonly searchService = inject(RecipeSearchService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  private readonly state = toSignal(this.route.queryParamMap.pipe(map((p) => this.readParams(p))), {
    initialValue: { tab: 'popular' as HomeTab, page: 0, criteria: EMPTY_CRITERIA },
  });

  readonly tab = computed(() => this.state().tab);
  readonly page = computed(() => this.state().page);
  readonly criteria = computed(() => this.state().criteria);

  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly showFilters = signal(false);
  private readonly result = signal<Page<Recipe> | null>(null);

  readonly searchControl = new FormControl('', { nonNullable: true });

  readonly recipes = computed(() => this.result()?.content ?? []);
  readonly total = computed(() => this.result()?.totalElements ?? 0);
  readonly totalPages = computed(() => Math.max(this.result()?.totalPages ?? 1, 1));

  readonly filterCount = computed(() => {
    const c = this.criteria();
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

  readonly searching = computed(() => this.criteria().query !== '' || this.filterCount() > 0);

  constructor() {
    effect(() => {
      const state = this.state();
      this.searchControl.setValue(state.criteria.query, { emitEvent: false });
      this.load(state);
    });
  }

  selectTab(tab: HomeTab): void {
    this.navigate({ ...this.state(), tab, page: 0 });
  }

  // the search by name keeps the chosen filters
  search(): void {
    const query = this.searchControl.value.trim();
    this.navigate({ ...this.state(), page: 0, criteria: { ...this.criteria(), query } });
  }

  // the text in the search field is applied together with the filters
  applyFilters(criteria: RecipeSearchCriteria): void {
    this.showFilters.set(false);
    const query = this.searchControl.value.trim();
    this.navigate({ ...this.state(), page: 0, criteria: { ...criteria, query } });
  }

  clearSearch(): void {
    this.showFilters.set(false);
    this.navigate({ tab: this.tab(), page: 0, criteria: EMPTY_CRITERIA });
  }

  previousPage(): void {
    if (this.page() > 0 && !this.loading()) {
      this.navigate({ ...this.state(), page: this.page() - 1 });
    }
  }

  nextPage(): void {
    if (this.page() + 1 < this.totalPages() && !this.loading()) {
      this.navigate({ ...this.state(), page: this.page() + 1 });
    }
  }

  // without search and filters the classic lists are shown; otherwise the search sorted by the chosen tab
  private load(state: HomeState): void {
    const searching =
      state.criteria.query !== '' ||
      state.criteria.dishTypeIds.length > 0 ||
      state.criteria.dietTypeIds.length > 0 ||
      state.criteria.mealTypeIds.length > 0 ||
      state.criteria.preparationTypes.length > 0 ||
      state.criteria.excludedAllergenIds.length > 0 ||
      state.criteria.minTime !== null ||
      state.criteria.maxTime !== null;

    let request: Observable<Page<Recipe>>;
    if (searching) {
      request = this.searchService.search(state.criteria, state.tab, state.page, PAGE_SIZE);
    } else if (state.tab === 'popular') {
      request = this.recipeService.getPopular(state.page, PAGE_SIZE);
    } else {
      request = this.recipeService.getNewest(state.page, PAGE_SIZE);
    }

    this.loading.set(true);
    this.error.set(null);
    request.subscribe({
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

  private navigate(state: HomeState): void {
    const c = state.criteria;
    const list = (values: (number | string)[]) => (values.length > 0 ? values.join(',') : null);
    this.router.navigate(['/'], {
      queryParams: {
        tab: state.tab === 'newest' ? 'newest' : null,
        q: c.query || null,
        dish: list(c.dishTypeIds),
        diet: list(c.dietTypeIds),
        meal: list(c.mealTypeIds),
        prep: list(c.preparationTypes),
        noAllergen: list(c.excludedAllergenIds),
        minTime: c.minTime,
        maxTime: c.maxTime,
        page: state.page > 0 ? state.page + 1 : null,
      },
    });
  }

  private readParams(params: ParamMap): HomeState {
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
      tab: params.get('tab') === 'newest' ? 'newest' : 'popular',
      page: Math.max(Number(params.get('page') ?? '1') || 1, 1) - 1,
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
    };
  }
}