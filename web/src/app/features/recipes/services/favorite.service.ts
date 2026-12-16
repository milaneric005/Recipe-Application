import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { API_URL } from '../../../shared/api';
import { Recipe } from '../../../shared/models/recipe';

@Injectable({ providedIn: 'root' })
export class FavoriteService {
  private readonly http = inject(HttpClient);

  getMine(): Observable<Recipe[]> {
    return this.http.get<Recipe[]>(`${API_URL}/users/me/favorites`);
  }

  isFavorite(recipeId: number): Observable<boolean> {
    return this.http.get<{ favorite: boolean }>(this.url(recipeId)).pipe(map((status) => status.favorite));
  }

  add(recipeId: number): Observable<void> {
    return this.http.put<void>(this.url(recipeId), null);
  }

  remove(recipeId: number): Observable<void> {
    return this.http.delete<void>(this.url(recipeId));
  }

  private url(recipeId: number): string {
    return `${API_URL}/recipes/${recipeId}/favorite`;
  }
}
