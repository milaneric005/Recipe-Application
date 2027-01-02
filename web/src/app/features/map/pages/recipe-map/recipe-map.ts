import {
  AfterViewInit,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  OnDestroy,
  afterNextRender,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, ParamMap, Router } from '@angular/router';
import * as L from 'leaflet';
import { EMPTY, catchError, distinctUntilChanged, map, switchMap, tap } from 'rxjs';
import { apiErrorMessage } from '../../../../shared/api-error';
import { RecipeCard } from '../../../../shared/components/recipe-card/recipe-card';
import {
  EMPTY_MAP_FILTER,
  GeoLocation,
  MAX_FILTER_TIME,
  MapFilter,
  MapMode,
  MapRecipe,
} from '../../../../shared/models/map';
import { MapFilters } from '../../components/map-filters/map-filters';
import { PlaceSearch } from '../../components/place-search/place-search';
import { MapService } from '../../services/map.service';

interface PlaceGroup {
  key: string;
  name: string;
  latitude: number;
  longitude: number;
  recipes: MapRecipe[];
}

interface MapState {
  mode: MapMode;
  filter: MapFilter;
}

const WORLD_CENTER: L.LatLngTuple = [25, 10];
const WORLD_ZOOM = 2;
const COUNTRY_ZOOM = 4;
const MARKERS_MAX_ZOOM = 8;
const LOCATION_MAX_ZOOM = 13;

@Component({
  selector: 'app-recipe-map',
  imports: [MapFilters, PlaceSearch, RecipeCard],
  templateUrl: './recipe-map.html',
  styleUrl: './recipe-map.css',
})
export class RecipeMap implements AfterViewInit, OnDestroy {
  private readonly mapService = inject(MapService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly injector = inject(Injector);

  private readonly mapElement = viewChild.required<ElementRef<HTMLElement>>('mapElement');
  private readonly panelTitle = viewChild<ElementRef<HTMLElement>>('panelTitle');
  private readonly filtersToggle = viewChild.required<ElementRef<HTMLElement>>('filtersToggle');

  readonly modes: { key: MapMode; label: string }[] = [
    { key: 'ORIGIN', label: 'Recipe origin' },
    { key: 'AUTHOR', label: 'Author region' },
  ];

  readonly mode = signal<MapMode>(this.readMode(this.route.snapshot.queryParamMap));
  readonly filter = signal<MapFilter>(EMPTY_MAP_FILTER);
  readonly showFilters = signal(false);
  readonly filterCount = computed(() => {
    const filter = this.filter();
    return (
      filter.dishTypeIds.length +
      filter.mealTypeIds.length +
      (filter.country ? 1 : 0) +
      (filter.region ? 1 : 0) +
      (filter.minTime !== null ? 1 : 0) +
      (filter.maxTime !== null ? 1 : 0) +
      (filter.minRating !== null ? 1 : 0)
    );
  });
  readonly loading = signal(true);
  readonly error = signal('');
  readonly groups = signal<PlaceGroup[]>([]);
  readonly recipeCount = computed(() =>
    this.groups().reduce((sum, group) => sum + group.recipes.length, 0),
  );
  readonly selected = signal<PlaceGroup | null>(null);

  private map?: L.Map;
  private resizeObserver?: ResizeObserver;
  private readonly markerLayer = L.layerGroup();
  private readonly markers = new Map<string, L.Marker>();

  ngAfterViewInit(): void {
    this.createMap();
    this.route.queryParamMap
      .pipe(
        map((params) => this.readState(params)),
        distinctUntilChanged((previous, next) => JSON.stringify(previous) === JSON.stringify(next)),
        tap((state) => this.reset(state)),
        switchMap(({ mode, filter }) =>
          this.mapService.getRecipes(mode, filter).pipe(
            catchError((err) => {
              this.loading.set(false);
              this.error.set(apiErrorMessage(err));
              return EMPTY;
            }),
          ),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((recipes) => {
        this.groups.set(this.groupByPlace(recipes));
        this.loading.set(false);
        this.showMarkers();
      });
  }

  ngOnDestroy(): void {
    this.resizeObserver?.disconnect();
    this.map?.remove();
  }

  selectMode(mode: MapMode): void {
    const filter = this.filter();
    this.navigate({
      mode,
      filter: mode === this.mode() ? filter : { ...filter, country: '', region: '' },
    });
  }

  applyFilter(filter: MapFilter): void {
    this.closeFilters();
    this.navigate({ mode: this.mode(), filter });
  }

  clearFilter(): void {
    this.applyFilter(EMPTY_MAP_FILTER);
  }

  closeFilters(): void {
    this.showFilters.set(false);
    this.filtersToggle().nativeElement.focus();
  }

  showLocation(location: GeoLocation): void {
    if (location.east - location.west > 180) {
      this.map?.setView([location.latitude, location.longitude], COUNTRY_ZOOM);
      return;
    }
    this.map?.fitBounds(
      [
        [location.south, location.west],
        [location.north, location.east],
      ],
      { maxZoom: LOCATION_MAX_ZOOM },
    );
  }

  closePanel(): void {
    const group = this.selected();
    this.select(null);
    if (group) {
      this.markers.get(group.key)?.getElement()?.focus();
    }
  }

  private createMap(): void {
    const element = this.mapElement().nativeElement;
    this.map = L.map(element, { minZoom: WORLD_ZOOM, worldCopyJump: true });
    this.map.setView(WORLD_CENTER, WORLD_ZOOM);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(this.map);
    this.markerLayer.addTo(this.map);

    this.resizeObserver = new ResizeObserver(() => {
      this.map?.invalidateSize();
      const group = this.selected();
      if (group) {
        this.map?.panInside([group.latitude, group.longitude], { padding: [50, 50] });
      }
    });
    this.resizeObserver.observe(element);
  }

  private reset({ mode, filter }: MapState): void {
    this.mode.set(mode);
    this.filter.set(filter);
    this.loading.set(true);
    this.error.set('');
    this.selected.set(null);
    this.groups.set([]);
    this.markers.clear();
    this.markerLayer.clearLayers();
  }

  private showMarkers(): void {
    for (const group of this.groups()) {
      const label = `${group.name}: ${group.recipes.length} ${group.recipes.length === 1 ? 'recipe' : 'recipes'}`;
      const marker = L.marker([group.latitude, group.longitude], {
        title: label,
        riseOnHover: true,
        icon: L.divIcon({
          className: 'recipe-marker',
          html: String(group.recipes.length),
          iconSize: [32, 32],
          iconAnchor: [16, 40],
        }),
      });
      marker.on('click', () => this.select(group));
      marker.on('keydown', ({ originalEvent }: L.LeafletKeyboardEvent) => {
        if (originalEvent.key === 'Enter' || originalEvent.key === ' ') {
          originalEvent.preventDefault();
          this.select(group);
        }
      });
      marker.addTo(this.markerLayer);
      marker.getElement()?.setAttribute('aria-label', label);
      this.markers.set(group.key, marker);
    }

    if (this.groups().length === 0) {
      if (this.filterCount() === 0) {
        this.map?.setView(WORLD_CENTER, WORLD_ZOOM);
      }
    } else {
      this.map?.fitBounds(
        this.groups().map((group): L.LatLngTuple => [group.latitude, group.longitude]),
        { padding: [50, 50], maxZoom: MARKERS_MAX_ZOOM },
      );
    }
  }

  private select(group: PlaceGroup | null): void {
    this.selected.set(group);
    this.markers.forEach((marker, key) =>
      marker.getElement()?.classList.toggle('selected', key === group?.key),
    );
    if (group) {
      afterNextRender(() => this.panelTitle()?.nativeElement.focus(), { injector: this.injector });
    }
  }

  private groupByPlace(recipes: MapRecipe[]): PlaceGroup[] {
    const groups = new Map<string, PlaceGroup>();
    for (const item of recipes) {
      const key = `${item.latitude},${item.longitude}`;
      const group = groups.get(key);
      if (group) {
        group.recipes.push(item);
      } else {
        groups.set(key, {
          key,
          name: (this.mode() === 'ORIGIN' ? item.origin : item.authorRegion) ?? 'Unknown place',
          latitude: item.latitude,
          longitude: item.longitude,
          recipes: [item],
        });
      }
    }
    return [...groups.values()];
  }

  private navigate({ mode, filter }: MapState): void {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {
        mode: mode === 'AUTHOR' ? mode : null,
        dish: filter.dishTypeIds.join(',') || null,
        meal: filter.mealTypeIds.join(',') || null,
        country: filter.country || null,
        region: filter.region || null,
        minTime: filter.minTime,
        maxTime: filter.maxTime,
        minRating: filter.minRating,
      },
    });
  }

  private readState(params: ParamMap): MapState {
    const mode = this.readMode(params);
    const ids = (name: string) => [
      ...new Set(
        (params.get(name) ?? '')
          .split(',')
          .map(Number)
          .filter((id) => Number.isSafeInteger(id) && id > 0),
      ),
    ];
    const text = (name: string, maxLength: number) => {
      const value = (params.get(name) ?? '').trim();
      return value.length <= maxLength ? value : '';
    };
    const number = (name: string, min: number, max: number) => {
      const value = params.get(name)?.trim() ? Number(params.get(name)) : NaN;
      return Number.isInteger(value) && value >= min && value <= max ? value : null;
    };
    const minTime = number('minTime', 0, MAX_FILTER_TIME);
    const maxTime = number('maxTime', 0, MAX_FILTER_TIME);
    const validRange = minTime === null || maxTime === null || minTime <= maxTime;

    return {
      mode,
      filter: {
        dishTypeIds: ids('dish'),
        mealTypeIds: ids('meal'),
        country: mode === 'ORIGIN' ? text('country', 100) : '',
        region: text('region', 150),
        minTime: validRange ? minTime : null,
        maxTime: validRange ? maxTime : null,
        minRating: number('minRating', 1, 5),
      },
    };
  }

  private readMode(params: ParamMap): MapMode {
    return params.get('mode')?.toUpperCase() === 'AUTHOR' ? 'AUTHOR' : 'ORIGIN';
  }
}
