import {
  Component,
  Injector,
  afterNextRender,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { DatePipe } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { skip } from 'rxjs';
import { apiErrorMessage } from '../../../../shared/api-error';
import { ConfirmDialog } from '../../../../shared/components/confirm-dialog/confirm-dialog';
import { Report, ReportStatus } from '../../../../shared/models/report';
import { AdminReportFilter, AdminReportService } from '../../services/admin-report.service';

@Component({
  selector: 'app-admin-reports',
  imports: [DatePipe, ReactiveFormsModule, ConfirmDialog],
  templateUrl: './admin-reports.html',
  styleUrl: './admin-reports.css',
})
export class AdminReports {
  private readonly reportService = inject(AdminReportService);
  private readonly route = inject(ActivatedRoute);
  private readonly injector = inject(Injector);

  readonly filters: { key: AdminReportFilter; label: string }[] = [
    { key: 'active', label: 'Active' },
    { key: 'handled', label: 'Handled' },
  ];
  readonly maxReason = 500;

  readonly filter = signal<AdminReportFilter>('active');
  readonly reports = signal<Report[]>([]);
  readonly loading = signal(false);
  readonly loadError = signal('');
  readonly notice = signal('');
  readonly actionError = signal('');

  readonly expandedId = signal<number | null>(null);
  readonly focusedId = signal<number | null>(null);
  private focusTargetId: number | null = null;

  readonly accepting = signal<Report | null>(null);
  readonly rejecting = signal<Report | null>(null);
  readonly busy = signal(false);

  readonly rejectControl = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.maxLength(this.maxReason), Validators.pattern(/\S/)],
  });

  private readonly statusLabels: Record<ReportStatus, string> = {
    NEW: 'New',
    ACCEPTED: 'Accepted',
    REJECTED: 'Rejected',
    WITHDRAWN: 'Withdrawn',
  };

  private readonly typeLabels = { RECIPE: 'Recipe', COMMENT: 'Comment', PHOTO: 'Photo' };

  constructor() {
    this.load();
    this.focusTargetId = this.routeTargetId();
    this.route.queryParamMap.pipe(skip(1), takeUntilDestroyed()).subscribe(() => {
      this.focusTargetId = this.routeTargetId();
      this.focusedId.set(null);
      this.clearMessages();
      this.filter.set('active');
      this.load();
    });
    effect(() => {
      const reports = this.reports();
      if (!this.loading() && !this.loadError()) {
        untracked(() => this.focusTarget(reports));
      }
    });
  }

  selectFilter(filter: AdminReportFilter): void {
    if (filter === this.filter()) {
      return;
    }
    this.filter.set(filter);
    this.notice.set('');
    this.actionError.set('');
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.loadError.set('');
    this.expandedId.set(null);
    this.reportService.getAll(this.filter()).subscribe({
      next: (reports) => {
        this.reports.set(reports);
        this.loading.set(false);
      },
      error: (err) => {
        this.reports.set([]);
        this.loadError.set(apiErrorMessage(err));
        this.loading.set(false);
      },
    });
  }

  toggleDetails(report: Report): void {
    this.expandedId.update((id) => (id === report.id ? null : report.id));
  }

  statusLabel(status: ReportStatus): string {
    return this.statusLabels[status];
  }

  typeLabel(report: Report): string {
    return this.typeLabels[report.targetType];
  }

  askAccept(report: Report): void {
    this.clearMessages();
    this.accepting.set(report);
  }

  confirmAccept(): void {
    const report = this.accepting();
    if (!report || this.busy()) {
      return;
    }
    this.busy.set(true);
    this.reportService.accept(report.id).subscribe({
      next: () => {
        this.busy.set(false);
        this.accepting.set(null);
        this.notice.set(`Report accepted. "${report.targetTitle}" has been removed.`);
        this.load();
      },
      error: (err) => {
        this.busy.set(false);
        this.accepting.set(null);
        this.actionError.set(apiErrorMessage(err));
        this.load();
      },
    });
  }

  askReject(report: Report): void {
    this.clearMessages();
    this.rejectControl.reset();
    this.rejecting.set(report);
  }

  rejectInvalid(): boolean {
    return this.rejectControl.invalid;
  }

  confirmReject(): void {
    const report = this.rejecting();
    if (!report || this.busy() || this.rejectInvalid()) {
      this.rejectControl.markAsTouched();
      return;
    }
    this.busy.set(true);
    this.reportService.reject(report.id, this.rejectControl.value.trim()).subscribe({
      next: () => {
        this.busy.set(false);
        this.rejecting.set(null);
        this.notice.set(`Report for "${report.targetTitle}" rejected.`);
        this.load();
      },
      error: (err) => {
        this.busy.set(false);
        this.rejecting.set(null);
        this.actionError.set(apiErrorMessage(err));
        this.load();
      },
    });
  }

  private clearMessages(): void {
    this.notice.set('');
    this.actionError.set('');
  }

  private routeTargetId(): number | null {
    const id = Number(this.route.snapshot.queryParamMap.get('id'));
    return Number.isInteger(id) && id > 0 ? id : null;
  }

  private focusTarget(reports: Report[]): void {
    const id = this.focusTargetId;
    if (id === null) {
      return;
    }
    if (reports.some((r) => r.id === id)) {
      this.focusTargetId = null;
      this.expandedId.set(id);
      this.focusedId.set(id);
      afterNextRender(
        () => document.getElementById(`report-${id}`)?.scrollIntoView({ block: 'center' }),
        { injector: this.injector },
      );
      return;
    }
    if (this.filter() === 'active') {
      this.filter.set('handled');
      this.load();
      return;
    }
    this.focusTargetId = null;
    this.actionError.set('The report from the notification was not found.');
  }
}