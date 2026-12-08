import { Component, inject, input, output, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { ReportService } from '../../../services/report.service';
import { apiErrorMessage } from '../../api-error';
import { Report, ReportTargetType } from '../../models/report';
import { ConfirmDialog } from '../confirm-dialog/confirm-dialog';

@Component({
  selector: 'app-report-dialog',
  imports: [ConfirmDialog, ReactiveFormsModule],
  templateUrl: './report-dialog.html',
  styleUrl: './report-dialog.css',
})
export class ReportDialog {
  private readonly reportService = inject(ReportService);

  readonly targetType = input.required<ReportTargetType>();
  readonly targetId = input.required<number>();
  readonly targetTitle = input('');

  readonly reported = output<Report>();
  readonly closed = output<void>();

  readonly reasons = [
    'Spam',
    'Offensive or inappropriate',
    'Copyright violation',
    'Wrong or dangerous information',
    'Other',
  ];
  readonly maxDetails = 400;

  readonly reasonControl = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required],
  });
  readonly detailsControl = new FormControl('', {
    nonNullable: true,
    validators: [Validators.maxLength(this.maxDetails)],
  });

  readonly sending = signal(false);
  readonly error = signal<string | null>(null);

  canSend(): boolean {
    const reason = this.reasonControl.value;
    const details = this.detailsControl.value.trim();
    if (!reason || this.detailsControl.invalid) {
      return false;
    }
    return reason !== 'Other' || details.length > 0;
  }

  send(): void {
    if (!this.canSend() || this.sending()) {
      return;
    }
    const details = this.detailsControl.value.trim();
    const reason = details ? `${this.reasonControl.value}: ${details}` : this.reasonControl.value;

    this.sending.set(true);
    this.error.set(null);
    this.reportService
      .create({ targetType: this.targetType(), targetId: this.targetId(), reason })
      .subscribe({
        next: (report) => {
          this.sending.set(false);
          this.reported.emit(report);
        },
        error: (err) => {
          this.sending.set(false);
          this.error.set(apiErrorMessage(err));
        },
      });
  }
}