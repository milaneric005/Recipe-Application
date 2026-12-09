import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '../shared/api';
import { CreateReportRequest, Report } from '../shared/models/report';

@Injectable({ providedIn: 'root' })
export class ReportService {
  private readonly http = inject(HttpClient);
  private readonly url = `${API_URL}/reports`;

  create(request: CreateReportRequest): Observable<Report> {
    return this.http.post<Report>(this.url, request);
  }

  getMine(): Observable<Report[]> {
    return this.http.get<Report[]>(`${this.url}/my`);
  }

  withdraw(id: number): Observable<Report> {
    return this.http.put<Report>(`${this.url}/${id}/withdraw`, {});
  }
}