import { Component, computed, inject, input, output, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../../../../services/auth.service';
import { apiErrorMessage } from '../../../../shared/api-error';
import { CommentPhoto, RecipeComment } from '../../../../shared/models/comment';
import { ConfirmDialog } from '../../../../shared/components/confirm-dialog/confirm-dialog';
import { ReportDialog } from '../../../../shared/components/report-dialog/report-dialog';
import { CommentService } from '../../services/comment.service';

export const MAX_COMMENT_LENGTH = 2000;

@Component({
  selector: 'app-comment-item',
  imports: [DatePipe, ReactiveFormsModule, ConfirmDialog, ReportDialog],
  templateUrl: './comment-item.html',
  styleUrl: './comment-item.css',
})
export class CommentItem {
  private readonly commentService = inject(CommentService);
  private readonly auth = inject(AuthService);

  readonly comment = input.required<RecipeComment>();
  readonly recipeId = input.required<number>();
  readonly depth = input(0);

  // the list reloads after any change, so the tree is always the same as in the database
  readonly changed = output<void>();

  readonly maxLength = MAX_COMMENT_LENGTH;

  readonly replying = signal(false);
  readonly editing = signal(false);
  readonly deleting = signal(false);
  readonly reporting = signal(false);
  readonly reported = signal(false);
  readonly reportingPhoto = signal<CommentPhoto | null>(null);
  readonly reportedPhotoIds = signal<ReadonlySet<number>>(new Set());
  readonly busy = signal(false);
  readonly error = signal<string | null>(null);

  readonly replyControl = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.maxLength(MAX_COMMENT_LENGTH), Validators.pattern(/\S/)],
  });
  readonly editControl = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.maxLength(MAX_COMMENT_LENGTH), Validators.pattern(/\S/)],
  });

  readonly isOwn = computed(() => {
    const user = this.auth.currentUser();
    return user !== null && user.username === this.comment().author;
  });
  readonly canReply = computed(() => this.auth.currentUser() !== null && !this.comment().removed);
  readonly canReport = computed(() => {
    const user = this.auth.currentUser();
    return user !== null && user.role !== 'ADMIN' && !this.isOwn() && !this.comment().removed;
  });

  startReply(): void {
    this.closeForms();
    this.replyControl.reset();
    this.replying.set(true);
  }

  startEdit(): void {
    this.closeForms();
    this.editControl.setValue(this.comment().body ?? '');
    this.editing.set(true);
  }

  closeForms(): void {
    this.replying.set(false);
    this.editing.set(false);
    this.error.set(null);
  }

  sendReply(): void {
    if (this.replyControl.invalid || this.busy()) {
      this.replyControl.markAsTouched();
      return;
    }
    this.busy.set(true);
    this.commentService
      .create(this.recipeId(), { body: this.replyControl.value.trim(), parentId: this.comment().id })
      .subscribe({
        next: () => this.done(),
        error: (err) => this.fail(err),
      });
  }

  saveEdit(): void {
    if (this.editControl.invalid || this.busy()) {
      this.editControl.markAsTouched();
      return;
    }
    this.busy.set(true);
    this.commentService.update(this.comment().id, this.editControl.value.trim()).subscribe({
      next: () => this.done(),
      error: (err) => this.fail(err),
    });
  }

  confirmDelete(): void {
    if (this.busy()) {
      return;
    }
    this.busy.set(true);
    this.commentService.delete(this.comment().id).subscribe({
      next: () => {
        this.deleting.set(false);
        this.done();
      },
      error: (err) => {
        this.deleting.set(false);
        this.fail(err);
      },
    });
  }

  onReported(): void {
    this.reporting.set(false);
    this.reported.set(true);
  }

  onPhotoReported(photo: CommentPhoto): void {
    this.reportingPhoto.set(null);
    this.reportedPhotoIds.update((ids) => new Set(ids).add(photo.id));
  }

  private done(): void {
    this.busy.set(false);
    this.closeForms();
    this.changed.emit();
  }

  private fail(err: unknown): void {
    this.busy.set(false);
    this.error.set(apiErrorMessage(err));
  }
}