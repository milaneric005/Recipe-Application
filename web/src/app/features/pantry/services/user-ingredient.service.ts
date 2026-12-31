import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '../../../shared/api';
import { UserIngredient, UserIngredientRequest } from '../../../shared/models/user-ingredient';

@Injectable({ providedIn: 'root' })
export class UserIngredientService {
  private readonly http = inject(HttpClient);
  private readonly url = `${API_URL}/users/me/ingredients`;

  getAll(): Observable<UserIngredient[]> {
    return this.http.get<UserIngredient[]>(this.url);
  }

  create(request: UserIngredientRequest): Observable<UserIngredient> {
    return this.http.post<UserIngredient>(this.url, request);
  }

  update(id: number, request: UserIngredientRequest): Observable<UserIngredient> {
    return this.http.put<UserIngredient>(`${this.url}/${id}`, request);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}