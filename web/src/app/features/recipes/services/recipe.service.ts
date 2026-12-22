import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '../../../shared/api';
import { Page } from '../../../shared/models/page';
import {
  DishTypeOption,
  Ingredient,
  Recipe,
  RecipeDetails,
  RecipeRequest,
  Unit,
} from '../../../shared/models/recipe';

@Injectable({ providedIn: 'root' })
export class RecipeService {
  private readonly http = inject(HttpClient);
  private readonly url = `${API_URL}/recipes`;

  getPopular(page: number, size: number): Observable<Page<Recipe>> {
    return this.http.get<Page<Recipe>>(`${this.url}/popular`, { params: this.pageParams(page, size) });
  }

  getByAuthor(username: string): Observable<Recipe[]> {
    return this.http.get<Recipe[]>(`${this.url}/author/${encodeURIComponent(username)}`);
  }

  getNewest(page: number, size: number): Observable<Page<Recipe>> {
    return this.http.get<Page<Recipe>>(`${this.url}/newest`, { params: this.pageParams(page, size) });
  }

  getById(id: number): Observable<RecipeDetails> {
    return this.http.get<RecipeDetails>(`${this.url}/${id}`);
  }

  create(request: RecipeRequest): Observable<RecipeDetails> {
    return this.http.post<RecipeDetails>(this.url, request);
  }

  update(id: number, request: RecipeRequest): Observable<RecipeDetails> {
    return this.http.put<RecipeDetails>(`${this.url}/${id}`, request);
  }

  uploadPhoto(id: number, file: File): Observable<RecipeDetails> {
    const body = new FormData();
    body.append('file', file);
    return this.http.post<RecipeDetails>(`${this.url}/${id}/photo`, body);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }

  getIngredients(): Observable<Ingredient[]> {
    return this.http.get<Ingredient[]>(`${API_URL}/ingredients`);
  }

  getUnits(): Observable<Unit[]> {
    return this.http.get<Unit[]>(`${API_URL}/units`);
  }

  private pageParams(page: number, size: number): HttpParams {
    return new HttpParams().set('page', page).set('size', size);
  }

  getDishTypes(): Observable<DishTypeOption[]> {
    return this.http.get<DishTypeOption[]>(`${API_URL}/dish-types`);
  }
}