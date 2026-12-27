import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '../../../shared/api';
import { GeoLocation, MapMode, MapRecipe } from '../../../shared/models/map';

@Injectable({ providedIn: 'root' })
export class MapService {
  private readonly http = inject(HttpClient);

  getRecipes(mode: MapMode): Observable<MapRecipe[]> {
    return this.http.get<MapRecipe[]>(`${API_URL}/map/recipes`, { params: { mode } });
  }

  getPlaces(query: string): Observable<string[]> {
    return this.http.get<string[]>(`${API_URL}/map/places`, { params: { q: query } });
  }

  getLocation(query: string): Observable<GeoLocation> {
    return this.http.get<GeoLocation>(`${API_URL}/map/location`, { params: { q: query } });
  }
}
