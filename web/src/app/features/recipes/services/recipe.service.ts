import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '../../../shared/api';
import { Page } from '../../../shared/models/page';
import { Recipe } from '../../../shared/models/recipe';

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

  private pageParams(page: number, size: number): HttpParams {
    return new HttpParams().set('page', page).set('size', size);
  }
}