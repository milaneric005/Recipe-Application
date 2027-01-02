import { Component, OnInit, computed, effect, inject, input, output, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { EMPTY, catchError, switchMap, tap } from 'rxjs';
import { apiErrorMessage } from '../../../../shared/api-error';
import {
  EMPTY_MAP_FILTER,
  MAX_FILTER_TIME,
  MapArea,
  MapFilter,
  MapMode,
} from '../../../../shared/models/map';
import {
  RecipeSearchService,
  SearchLookups,
} from '../../../recipes/services/recipe-search.service';
import { MapService } from '../../services/map.service';

type IdFilter = 'dishTypeIds' | 'mealTypeIds';

@Component({
  selector: 'app-map-filters',
  imports: [ReactiveFormsModule],
  templateUrl: './map-filters.html',
  styleUrls: ['../../../recipes/components/recipe-filters/recipe-filters.css', './map-filters.css'],
})
export class MapFilters implements OnInit {
  private readonly mapService = inject(MapService);
  private readonly searchService = inject(RecipeSearchService);

  readonly value = input.required<MapFilter>();
  readonly mode = input.required<MapMode>();

  readonly applied = output<MapFilter>();
  readonly closed = output<void>();

  readonly ratings = [1, 2, 3, 4, 5];
  readonly maxTime = MAX_FILTER_TIME;

  readonly lookups = signal<SearchLookups | null>(null);
  readonly lookupError = signal('');
  readonly areas = signal<MapArea[]>([]);
  readonly areaError = signal('');
  readonly formError = signal('');

  readonly draft = signal<MapFilter>(EMPTY_MAP_FILTER);

  readonly countries = computed(() =>
    this.options(
      this.areas().map((area) => area.country),
      this.draft().country,
    ),
  );
  readonly regions = computed(() =>
    this.options(
      this.areas()
        .filter((area) => this.isInCountry(area, this.draft().country))
        .map((area) => area.region),
      this.draft().region,
    ),
  );

  readonly form = new FormGroup({
    minTime: new FormControl<number | null>(null),
    maxTime: new FormControl<number | null>(null),
    minRating: new FormControl<number | null>(null),
  });

  constructor() {
    effect(() => {
      const value = this.value();
      this.draft.set(value);
      this.formError.set('');
      this.form.setValue({
        minTime: value.minTime,
        maxTime: value.maxTime,
        minRating: value.minRating,
      });
    });

    toObservable(this.mode)
      .pipe(
        tap(() => {
          this.areas.set([]);
          this.areaError.set('');
        }),
        switchMap((mode) =>
          this.mapService.getAreas(mode).pipe(
            catchError((err) => {
              this.areaError.set(apiErrorMessage(err));
              return EMPTY;
            }),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((areas) => this.areas.set(areas));
  }

  ngOnInit(): void {
    this.searchService.getLookups().subscribe({
      next: (lookups) => this.lookups.set(lookups),
      error: (err) => this.lookupError.set(apiErrorMessage(err)),
    });
  }

  isSelected(filter: IdFilter, id: number): boolean {
    return this.draft()[filter].includes(id);
  }

  toggle(filter: IdFilter, id: number): void {
    this.draft.update((draft) => ({
      ...draft,
      [filter]: draft[filter].includes(id)
        ? draft[filter].filter((value) => value !== id)
        : [...draft[filter], id],
    }));
  }

  chooseCountry(country: string): void {
    this.draft.update((draft) => ({
      ...draft,
      country,
      region: this.areas().some(
        (area) => this.isInCountry(area, country) && this.isSameName(area.region, draft.region),
      )
        ? draft.region
        : '',
    }));
  }

  chooseRegion(region: string): void {
    this.draft.update((draft) => ({ ...draft, region }));
  }

  isSameName(first: string | null, second: string): boolean {
    return first !== null && this.searchText(first) === this.searchText(second);
  }

  apply(): void {
    const { minTime, maxTime, minRating } = this.form.getRawValue();
    if (!this.isValidTime(minTime) || !this.isValidTime(maxTime)) {
      this.formError.set(
        `Preparation time must be a whole number of minutes between 0 and ${MAX_FILTER_TIME}.`,
      );
      return;
    }
    if (minTime !== null && maxTime !== null && minTime > maxTime) {
      this.formError.set('"From" time cannot be greater than "to" time.');
      return;
    }
    this.formError.set('');
    this.applied.emit({ ...this.draft(), minTime, maxTime, minRating });
  }

  reset(): void {
    this.applied.emit(EMPTY_MAP_FILTER);
  }

  private searchText(name: string): string {
    return name.normalize('NFD').replace(/\p{M}/gu, '').replaceAll('\u2019', "'").toLowerCase();
  }

  private isValidTime(time: number | null): boolean {
    return time === null || (Number.isInteger(time) && time >= 0 && time <= MAX_FILTER_TIME);
  }

  private isInCountry(area: MapArea, country: string): boolean {
    return !country || this.isSameName(area.country, country);
  }

  private options(names: (string | null)[], chosen: string): string[] {
    const unique = [...new Set(names.filter((name) => name !== null))].sort((first, second) =>
      first.localeCompare(second, 'en'),
    );
    return !chosen || unique.some((name) => this.isSameName(name, chosen))
      ? unique
      : [chosen, ...unique];
  }
}
