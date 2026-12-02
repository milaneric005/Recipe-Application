import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

export interface Profile {
  username: string;
  profilePicture: string | null;
  region: string | null;
  bio: string | null;
  recipeCount: number;
}

export interface UpdateProfileRequest {
  profilePicture: string;
  region: string;
  bio: string;
}

@Injectable({ providedIn: 'root' })
export class UserService {
  private http = inject(HttpClient);
  private baseUrl = 'http://localhost:8080/api/users';

  getProfile(username: string): Observable<Profile> {
    return this.http.get<Profile>(`${this.baseUrl}/${username}`);
  }

  updateProfile(username: string, request: UpdateProfileRequest): Observable<Profile> {
    return this.http.put<Profile>(`${this.baseUrl}/${username}`, request);
  }
}