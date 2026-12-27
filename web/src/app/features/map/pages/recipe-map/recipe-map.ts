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
import { GeoLocation, MapMode, MapRecipe } from '../../../../shared/models/map';
import { PlaceSearch } from '../../components/place-search/place-search';
import { MapService } from '../../services/map.service';

interface PlaceGroup {
  key: string;
  name: string;
  latitude: number;
  longitude: number;
  recipes: MapRecipe[];
}

const WORLD_CENTER: L.LatLngTuple = [25, 10];
const WORLD_ZOOM = 2;
const COUNTRY_ZOOM = 4;
const MARKERS_MAX_ZOOM = 8;
const LOCATION_MAX_ZOOM = 13;

@Component({
  selector: 'app-recipe-map',
  imports: [PlaceSearch, RecipeCard],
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

  readonly modes: { key: MapMode; label: string }[] = [
    { key: 'ORIGIN', label: 'Recipe origin' },
    { key: 'AUTHOR', label: 'Author region' },
  ];

  readonly mode = signal<MapMode>(this.readMode(this.route.snapshot.queryParamMap));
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
        map((params) => this.readMode(params)),
        distinctUntilChanged(),
        tap((mode) => this.reset(mode)),
        switchMap((mode) =>
          this.mapService.getRecipes(mode).pipe(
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
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { mode: mode === 'AUTHOR' ? mode : null },
    });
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

  private reset(mode: MapMode): void {
    this.mode.set(mode);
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
      this.map?.setView(WORLD_CENTER, WORLD_ZOOM);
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

  private readMode(params: ParamMap): MapMode {
    return params.get('mode')?.toUpperCase() === 'AUTHOR' ? 'AUTHOR' : 'ORIGIN';
  }
}
