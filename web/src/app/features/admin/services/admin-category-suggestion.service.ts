import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '../../../shared/api';
import { CategorySuggestion } from '../../../shared/models/category-suggestion';

export type AdminCategorySuggestionFilter = 'pending' | 'handled';

@Injectable({ providedIn: 'root' })
export class AdminCategorySuggestionService {
  private readonly http = inject(HttpClient);
  private readonly url = `${API_URL}/admin/category-suggestions`;

  getAll(status: AdminCategorySuggestionFilter): Observable<CategorySuggestion[]> {
    return this.http.get<CategorySuggestion[]>(this.url, {
      params: new HttpParams().set('status', status),
    });
  }
}
