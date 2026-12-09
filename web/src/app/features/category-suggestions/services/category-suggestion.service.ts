import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '../../../shared/api';
import {
  CategorySuggestion,
  CreateCategorySuggestionRequest,
} from '../../../shared/models/category-suggestion';

@Injectable({ providedIn: 'root' })
export class CategorySuggestionService {
  private readonly http = inject(HttpClient);
  private readonly url = `${API_URL}/category-suggestions`;

  create(request: CreateCategorySuggestionRequest): Observable<CategorySuggestion> {
    return this.http.post<CategorySuggestion>(this.url, request);
  }

  getMine(): Observable<CategorySuggestion[]> {
    return this.http.get<CategorySuggestion[]>(`${this.url}/my`);
  }
}
