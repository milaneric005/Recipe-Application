import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '../../../shared/api';
import { GeoLocation, MapArea, MapFilter, MapMode, MapRecipe } from '../../../shared/models/map';

@Injectable({ providedIn: 'root' })
export class MapService {
  private readonly http = inject(HttpClient);

  getRecipes(mode: MapMode, filter: MapFilter): Observable<MapRecipe[]> {
    let params = new HttpParams().set('mode', mode);
    for (const [name, value] of Object.entries(filter)) {
      const text = value === null ? '' : String(value);
      if (text) {
        params = params.set(name, text);
      }
    }
    return this.http.get<MapRecipe[]>(`${API_URL}/map/recipes`, { params });
  }

  getAreas(mode: MapMode): Observable<MapArea[]> {
    return this.http.get<MapArea[]>(`${API_URL}/map/areas`, { params: { mode } });
  }

  getPlaces(query: string): Observable<string[]> {
    return this.http.get<string[]>(`${API_URL}/map/places`, { params: { q: query } });
  }

  getLocation(query: string): Observable<GeoLocation> {
    return this.http.get<GeoLocation>(`${API_URL}/map/location`, { params: { q: query } });
  }
}
