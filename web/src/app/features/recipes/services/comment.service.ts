import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '../../../shared/api';
import {
  CommentPhoto,
  CommentRequest,
  CommentSort,
  RecipeComment,
} from '../../../shared/models/comment';

@Injectable({ providedIn: 'root' })
export class CommentService {
  private readonly http = inject(HttpClient);

  getForRecipe(recipeId: number, sort: CommentSort): Observable<RecipeComment[]> {
    return this.http.get<RecipeComment[]>(`${API_URL}/recipes/${recipeId}/comments`, {
      params: new HttpParams().set('sort', sort),
    });
  }

  create(recipeId: number, request: CommentRequest): Observable<RecipeComment> {
    return this.http.post<RecipeComment>(`${API_URL}/recipes/${recipeId}/comments`, request);
  }

  update(id: number, body: string): Observable<RecipeComment> {
    return this.http.put<RecipeComment>(`${API_URL}/comments/${id}`, { body, parentId: null });
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${API_URL}/comments/${id}`);
  }

  // photos of the prepared dish are sent as multipart/form-data, every file under the name "files"
  uploadPhotos(commentId: number, files: File[]): Observable<CommentPhoto[]> {
    const form = new FormData();
    files.forEach((file) => form.append('files', file, file.name));
    return this.http.post<CommentPhoto[]>(`${API_URL}/comments/${commentId}/photos`, form);
  }
}