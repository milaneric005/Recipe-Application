import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '../../../shared/api';
import { Report } from '../../../shared/models/report';

export type AdminReportFilter = 'active' | 'handled';

@Injectable({ providedIn: 'root' })
export class AdminReportService {
  private readonly http = inject(HttpClient);
  private readonly url = `${API_URL}/admin/reports`;

  getAll(status: AdminReportFilter): Observable<Report[]> {
    return this.http.get<Report[]>(this.url, { params: new HttpParams().set('status', status) });
  }

  accept(id: number): Observable<Report> {
    return this.http.put<Report>(`${this.url}/${id}/accept`, {});
  }

  reject(id: number, rejectionReason: string): Observable<Report> {
    return this.http.put<Report>(`${this.url}/${id}/reject`, { rejectionReason });
  }
}