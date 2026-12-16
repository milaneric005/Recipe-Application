import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '../../../shared/api';
import { RatingSummary } from '../../../shared/models/rating';

@Injectable({ providedIn: 'root' })
export class RatingService {
  private readonly http = inject(HttpClient);

  get(recipeId: number): Observable<RatingSummary> {
    return this.http.get<RatingSummary>(`${API_URL}/recipes/${recipeId}/rating`);
  }

  rate(recipeId: number, score: number): Observable<RatingSummary> {
    return this.http.put<RatingSummary>(`${API_URL}/recipes/${recipeId}/rating`, { score });
  }
}