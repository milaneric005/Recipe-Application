import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '../../../shared/api';
import { DishTypeOption, Recipe, RecipeDetail, RecipeRequest } from '../../../shared/models/recipe';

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

  getById(id: number): Observable<RecipeDetail> {
    return this.http.get<RecipeDetail>(`${this.url}/${id}`);
  }

  create(body: RecipeRequest): Observable<RecipeDetail> {
    return this.http.post<RecipeDetail>(this.url, body);
  }

  update(id: number, body: RecipeRequest): Observable<RecipeDetail> {
    return this.http.put<RecipeDetail>(`${this.url}/${id}`, body);
  }

  getDishTypes(): Observable<DishTypeOption[]> {
    return this.http.get<DishTypeOption[]>(`${API_URL}/dish-types`);
  }
}