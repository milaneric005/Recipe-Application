import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '../../../shared/api';
import { LookupGroup, LookupType } from '../models/lookup-type';

@Injectable({ providedIn: 'root' })
export class LookupTypeService {
  private readonly http = inject(HttpClient);

  getAll(group: LookupGroup): Observable<LookupType[]> {
    return this.http.get<LookupType[]>(this.url(group));
  }

  create(group: LookupGroup, name: string): Observable<LookupType> {
    return this.http.post<LookupType>(this.url(group), { name });
  }

  update(group: LookupGroup, id: number, name: string): Observable<LookupType> {
    return this.http.put<LookupType>(this.url(group, id), { name });
  }

  delete(group: LookupGroup, id: number): Observable<void> {
    return this.http.delete<void>(this.url(group, id));
  }

  private url(group: LookupGroup, id?: number): string {
    return id === undefined ? `${API_URL}/${group}` : `${API_URL}/${group}/${id}`;
  }
}
