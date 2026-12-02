import { Component, ElementRef, afterNextRender, inject, input, output } from '@angular/core';

@Component({
  selector: 'app-confirm-dialog',
  templateUrl: './confirm-dialog.html',
  styleUrl: './confirm-dialog.css',
  host: {
    '(document:keydown.escape)': 'cancel()',
  },
})
export class ConfirmDialog {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly title = input.required<string>();
  readonly message = input('');
  readonly confirmLabel = input('Confirm');
  readonly cancelLabel = input('Cancel');
  readonly confirmDisabled = input(false);

  readonly confirmed = output<void>();
  readonly cancelled = output<void>();

  constructor() {
    afterNextRender(() => {
      const element = this.host.nativeElement;
      const target =
        element.querySelector<HTMLElement>('input, textarea, select') ??
        element.querySelector<HTMLElement>('.confirm');
      target?.focus();
    });
  }

  confirm(): void {
    if (!this.confirmDisabled()) {
      this.confirmed.emit();
    }
  }

  cancel(): void {
    this.cancelled.emit();
  }
}
