import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '../../../shared/api';
import { Recipe } from '../../../shared/models/recipe';

@Injectable({ providedIn: 'root' })
export class RecipeService {
  private readonly http = inject(HttpClient);
  private readonly url = `${API_URL}/recipes`;

  getPopular(): Observable<Recipe[]> {
    return this.http.get<Recipe[]>(`${this.url}/popular`);
  }

  getNewest(): Observable<Recipe[]> {
    return this.http.get<Recipe[]>(`${this.url}/newest`);
  }
}