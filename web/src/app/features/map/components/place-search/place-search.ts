import { Component, inject, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { EMPTY, Subject, catchError, of, switchMap, timer } from 'rxjs';
import { apiErrorMessage } from '../../../../shared/api-error';
import { GeoLocation } from '../../../../shared/models/map';
import { MapService } from '../../services/map.service';

const MIN_QUERY_LENGTH = 2;
const SUGGESTION_DELAY_MS = 250;

@Component({
  selector: 'app-place-search',
  imports: [ReactiveFormsModule],
  templateUrl: './place-search.html',
  styleUrl: './place-search.css',
})
export class PlaceSearch {
  private readonly mapService = inject(MapService);

  readonly located = output<GeoLocation>();

  readonly searchControl = new FormControl('', { nonNullable: true });
  readonly suggestions = signal<string[]>([]);
  readonly activeIndex = signal(-1);
  readonly searching = signal(false);
  readonly error = signal('');
  readonly foundName = signal('');

  private readonly suggestionQueries = new Subject<string>();
  private readonly locationQueries = new Subject<string>();

  constructor() {
    this.suggestionQueries
      .pipe(
        switchMap((query) =>
          query.length < MIN_QUERY_LENGTH
            ? of([])
            : timer(SUGGESTION_DELAY_MS).pipe(
                switchMap(() => this.mapService.getPlaces(query)),
                catchError(() => of([])),
              ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((places) => {
        this.suggestions.set(places);
        this.activeIndex.set(-1);
      });

    this.locationQueries
      .pipe(
        switchMap((query) =>
          this.mapService.getLocation(query).pipe(
            catchError((err) => {
              this.searching.set(false);
              this.error.set(apiErrorMessage(err));
              return EMPTY;
            }),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((location) => {
        this.searching.set(false);
        this.foundName.set(location.name);
        this.located.emit(location);
      });
  }

  onInput(): void {
    this.error.set('');
    this.suggestionQueries.next(this.searchControl.value.trim());
  }

  moveActive(event: Event, step: number): void {
    const count = this.suggestions().length;
    if (count === 0) {
      return;
    }
    event.preventDefault();
    this.activeIndex.update((index) =>
      index < 0 ? (step > 0 ? 0 : count - 1) : (index + step + count) % count,
    );
  }

  closeSuggestions(): void {
    this.suggestionQueries.next('');
  }

  choose(place: string): void {
    this.searchControl.setValue(place);
    this.search(place);
  }

  submit(): void {
    const active = this.suggestions()[this.activeIndex()];
    if (active) {
      this.choose(active);
    } else {
      this.search(this.searchControl.value.trim());
    }
  }

  private search(place: string): void {
    this.closeSuggestions();
    if (!place) {
      return;
    }
    this.error.set('');
    this.foundName.set('');
    this.searching.set(true);
    this.locationQueries.next(place);
  }
}
