import { Component, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ReportService } from '../../../../services/report.service';
import { apiErrorMessage } from '../../../../shared/api-error';
import { Report, ReportStatus } from '../../../../shared/models/report';
import { ConfirmDialog } from '../../../../shared/components/confirm-dialog/confirm-dialog';

type Filter = 'ALL' | 'ACTIVE' | 'HANDLED';

@Component({
  selector: 'app-my-reports',
  imports: [DatePipe, ConfirmDialog],
  templateUrl: './my-reports.html',
  styleUrl: './my-reports.css',
})
export class MyReports {
  private readonly reportService = inject(ReportService);

  readonly reports = signal<Report[]>([]);
  readonly loading = signal(true);
  readonly loadError = signal<string | null>(null);
  readonly actionError = signal<string | null>(null);

  readonly filter = signal<Filter>('ALL');
  readonly filters: { key: Filter; label: string }[] = [
    { key: 'ALL', label: 'All' },
    { key: 'ACTIVE', label: 'Pending' },
    { key: 'HANDLED', label: 'Closed' },
  ];

  readonly visibleReports = computed(() => {
    const list = this.reports();
    switch (this.filter()) {
      case 'ACTIVE':
        return list.filter((r) => r.status === 'NEW');
      case 'HANDLED':
        return list.filter((r) => r.status !== 'NEW');
      default:
        return list;
    }
  });

  readonly withdrawing = signal<Report | null>(null);
  readonly busy = signal(false);

  private readonly statusLabels: Record<ReportStatus, string> = {
    NEW: 'Pending',
    ACCEPTED: 'Accepted',
    REJECTED: 'Rejected',
    WITHDRAWN: 'Withdrawn',
  };

  private readonly typeLabels = { RECIPE: 'Recipe', COMMENT: 'Comment', PHOTO: 'Photo' };

  constructor() {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.loadError.set(null);
    this.reportService.getMine().subscribe({
      next: (reports) => {
        this.reports.set(reports);
        this.loading.set(false);
      },
      error: (err) => {
        this.loadError.set(apiErrorMessage(err));
        this.loading.set(false);
      },
    });
  }

  statusLabel(status: ReportStatus): string {
    return this.statusLabels[status];
  }

  typeLabel(report: Report): string {
    return this.typeLabels[report.targetType];
  }

  askWithdraw(report: Report): void {
    this.actionError.set(null);
    this.withdrawing.set(report);
  }

  confirmWithdraw(): void {
    const report = this.withdrawing();
    if (!report || this.busy()) {
      return;
    }
    this.busy.set(true);
    this.reportService.withdraw(report.id).subscribe({
      next: (updated) => {
        this.reports.update((list) => list.map((r) => (r.id === updated.id ? updated : r)));
        this.busy.set(false);
        this.withdrawing.set(null);
      },
      error: (err) => {
        this.actionError.set(apiErrorMessage(err));
        this.busy.set(false);
        this.withdrawing.set(null);
      },
    });
  }
}