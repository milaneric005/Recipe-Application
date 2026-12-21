import { Component, Injector, afterNextRender, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { skip } from 'rxjs';
import { apiErrorMessage } from '../../../../shared/api-error';
import { ConfirmDialog } from '../../../../shared/components/confirm-dialog/confirm-dialog';
import {
  CategorySuggestion,
  CategorySuggestionStatus,
} from '../../../../shared/models/category-suggestion';
import {
  AdminCategorySuggestionFilter,
  AdminCategorySuggestionService,
} from '../../services/admin-category-suggestion.service';
import { LookupTypeService } from '../../services/lookup-type.service';
import { LookupType } from '../../models/lookup-type';

@Component({
  selector: 'app-admin-category-suggestions',
  imports: [DatePipe, ReactiveFormsModule, ConfirmDialog],
  templateUrl: './admin-category-suggestions.html',
  styleUrl: './admin-category-suggestions.css',
})
export class AdminCategorySuggestions {
  private readonly suggestionService = inject(AdminCategorySuggestionService);
  private readonly lookupTypeService = inject(LookupTypeService);
  private readonly route = inject(ActivatedRoute);
  private readonly injector = inject(Injector);

  readonly filters: { key: AdminCategorySuggestionFilter; label: string }[] = [
    { key: 'pending', label: 'Pending' },
    { key: 'handled', label: 'Handled' },
  ];

  readonly filter = signal<AdminCategorySuggestionFilter>('pending');
  readonly suggestions = signal<CategorySuggestion[]>([]);
  readonly loading = signal(false);
  readonly loadError = signal('');

  readonly expandedId = signal<number | null>(null);
  readonly focusedId = signal<number | null>(null);
  private focusTargetId: number | null = null;

  readonly maxNote = 1000;
  readonly notice = signal('');
  readonly actionError = signal('');
  readonly busy = signal(false);

  readonly accepting = signal<CategorySuggestion | null>(null);
  readonly rejecting = signal<CategorySuggestion | null>(null);
  readonly alternating = signal<CategorySuggestion | null>(null);

  readonly categories = signal<LookupType[]>([]);
  readonly categoriesLoading = signal(false);
  readonly categoriesError = signal('');

  readonly noteControl = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.maxLength(this.maxNote), Validators.pattern(/\S/)],
  });
  readonly categoryControl = new FormControl<number | null>(null, Validators.required);

  private readonly statusLabels: Record<CategorySuggestionStatus, string> = {
    PENDING: 'Pending',
    ACCEPTED: 'Accepted',
    REJECTED: 'Rejected',
    ALTERNATIVE: 'Other category',
  };

  constructor() {
    const id = Number(this.route.snapshot.queryParamMap.get('id'));
    this.focusTargetId = Number.isInteger(id) && id > 0 ? id : null;
    this.load();
    this.route.queryParamMap.pipe(skip(1), takeUntilDestroyed()).subscribe((params) => {
      const targetId = Number(params.get('id'));
      this.focusTargetId = Number.isInteger(targetId) && targetId > 0 ? targetId : null;
      this.focusedId.set(null);
      this.clearMessages();
      this.filter.set('pending');
      this.load();
    });
  }

  selectFilter(filter: AdminCategorySuggestionFilter): void {
    if (filter === this.filter()) {
      return;
    }
    this.filter.set(filter);
    this.clearMessages();
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.loadError.set('');
    this.expandedId.set(null);
    this.suggestionService.getAll(this.filter()).subscribe({
      next: (suggestions) => {
        this.suggestions.set(suggestions);
        this.loading.set(false);
        this.focusTarget();
      },
      error: (err) => {
        this.suggestions.set([]);
        this.loadError.set(apiErrorMessage(err));
        this.loading.set(false);
      },
    });
  }

  toggleDetails(suggestion: CategorySuggestion): void {
    this.expandedId.update((id) => (id === suggestion.id ? null : suggestion.id));
  }

  statusLabel(status: CategorySuggestionStatus): string {
    return this.statusLabels[status];
  }

  askAccept(suggestion: CategorySuggestion): void {
    this.clearMessages();
    this.accepting.set(suggestion);
  }

  confirmAccept(): void {
    const suggestion = this.accepting();
    if (!suggestion || this.busy()) {
      return;
    }
    this.busy.set(true);
    this.suggestionService.accept(suggestion.id).subscribe({
      next: () => this.decided(`Suggestion "${suggestion.suggestedName}" accepted.`),
      error: (err) => this.failed(err),
    });
  }

  askReject(suggestion: CategorySuggestion): void {
    this.clearMessages();
    this.noteControl.reset();
    this.rejecting.set(suggestion);
  }

  confirmReject(): void {
    const suggestion = this.rejecting();
    if (!suggestion || this.busy() || this.noteControl.invalid) {
      this.noteControl.markAsTouched();
      return;
    }
    this.busy.set(true);
    this.suggestionService.reject(suggestion.id, this.noteControl.value.trim()).subscribe({
      next: () => this.decided(`Suggestion "${suggestion.suggestedName}" rejected.`),
      error: (err) => this.failed(err),
    });
  }

  askAlternative(suggestion: CategorySuggestion): void {
    this.clearMessages();
    this.noteControl.reset();
    this.categoryControl.reset(null);
    this.alternating.set(suggestion);
    this.loadCategories();
  }

  alternativeInvalid(): boolean {
    return this.noteControl.invalid || this.categoryControl.invalid;
  }

  confirmAlternative(): void {
    const suggestion = this.alternating();
    const categoryId = this.categoryControl.value;
    if (!suggestion || this.busy() || this.alternativeInvalid() || categoryId === null) {
      this.noteControl.markAsTouched();
      this.categoryControl.markAsTouched();
      return;
    }
    const category = this.categories().find((c) => c.id === categoryId);
    this.busy.set(true);
    this.suggestionService
      .suggestAlternative(suggestion.id, categoryId, this.noteControl.value.trim())
      .subscribe({
        next: () =>
          this.decided(
            `Suggestion "${suggestion.suggestedName}" answered with the existing category "${category?.name ?? ''}".`,
          ),
        error: (err) => this.failed(err),
      });
  }

  closeDialogs(): void {
    this.accepting.set(null);
    this.rejecting.set(null);
    this.alternating.set(null);
  }

  private loadCategories(): void {
    this.categoriesLoading.set(true);
    this.categoriesError.set('');
    this.lookupTypeService.getAll('ingredient-categories').subscribe({
      next: (categories) => {
        this.categories.set(categories);
        this.categoriesLoading.set(false);
      },
      error: (err) => {
        this.categories.set([]);
        this.categoriesError.set(apiErrorMessage(err));
        this.categoriesLoading.set(false);
      },
    });
  }

  private decided(message: string): void {
    this.busy.set(false);
    this.closeDialogs();
    this.notice.set(message);
    this.load();
  }

  private failed(err: unknown): void {
    this.busy.set(false);
    this.closeDialogs();
    this.actionError.set(apiErrorMessage(err));
    this.load();
  }

  private clearMessages(): void {
    this.notice.set('');
    this.actionError.set('');
  }

  private focusTarget(): void {
    const id = this.focusTargetId;
    if (id === null) {
      return;
    }
    if (this.suggestions().some((s) => s.id === id)) {
      this.focusTargetId = null;
      this.expandedId.set(id);
      this.focusedId.set(id);
      afterNextRender(
        () => document.getElementById(`suggestion-${id}`)?.scrollIntoView({ block: 'center' }),
        { injector: this.injector },
      );
      return;
    }
    if (this.filter() === 'pending') {
      this.filter.set('handled');
      this.load();
      return;
    }
    this.focusTargetId = null;
    this.actionError.set('The suggestion from the notification was not found.');
  }
}
