import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, forkJoin } from 'rxjs';
import { API_URL } from '../../../shared/api';
import { Page } from '../../../shared/models/page';
import { PreparationType, Recipe } from '../../../shared/models/recipe';

export interface LookupOption {
  id: number;
  name: string;
}

export interface SearchLookups {
  dishTypes: LookupOption[];
  dietTypes: LookupOption[];
  mealTypes: LookupOption[];
  allergens: LookupOption[];
}

// every filter is optional; time is in minutes
export interface RecipeSearchCriteria {
  query: string;
  dishTypeIds: number[];
  dietTypeIds: number[];
  mealTypeIds: number[];
  preparationTypes: PreparationType[];
  excludedAllergenIds: number[];
  minTime: number | null;
  maxTime: number | null;
}

export type RecipeSort = 'popular' | 'newest' | 'name';

@Injectable({ providedIn: 'root' })
export class RecipeSearchService {
  private readonly http = inject(HttpClient);

  search(criteria: RecipeSearchCriteria, sort: RecipeSort, page: number, size: number): Observable<Page<Recipe>> {
    let params = new HttpParams()
      .set('q', criteria.query)
      .set('sort', sort)
      .set('page', page)
      .set('size', size);
    params = this.setList(params, 'dishTypeIds', criteria.dishTypeIds);
    params = this.setList(params, 'dietTypeIds', criteria.dietTypeIds);
    params = this.setList(params, 'mealTypeIds', criteria.mealTypeIds);
    params = this.setList(params, 'preparationTypes', criteria.preparationTypes);
    params = this.setList(params, 'excludedAllergenIds', criteria.excludedAllergenIds);
    if (criteria.minTime !== null) {
      params = params.set('minTime', criteria.minTime);
    }
    if (criteria.maxTime !== null) {
      params = params.set('maxTime', criteria.maxTime);
    }
    return this.http.get<Page<Recipe>>(`${API_URL}/recipes/search`, { params });
  }

  // predefined lists for the filters
  getLookups(): Observable<SearchLookups> {
    return forkJoin({
      dishTypes: this.http.get<LookupOption[]>(`${API_URL}/dish-types`),
      dietTypes: this.http.get<LookupOption[]>(`${API_URL}/diet-types`),
      mealTypes: this.http.get<LookupOption[]>(`${API_URL}/meal-types`),
      allergens: this.http.get<LookupOption[]>(`${API_URL}/allergens`),
    });
  }

  private setList(params: HttpParams, name: string, values: (number | string)[]): HttpParams {
    return values.length > 0 ? params.set(name, values.join(',')) : params;
  }
}