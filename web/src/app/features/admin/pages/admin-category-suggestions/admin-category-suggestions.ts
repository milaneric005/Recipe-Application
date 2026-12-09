import { Component, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { apiErrorMessage } from '../../../../shared/api-error';
import {
  CategorySuggestion,
  CategorySuggestionStatus,
} from '../../../../shared/models/category-suggestion';
import {
  AdminCategorySuggestionFilter,
  AdminCategorySuggestionService,
} from '../../services/admin-category-suggestion.service';

@Component({
  selector: 'app-admin-category-suggestions',
  imports: [DatePipe],
  templateUrl: './admin-category-suggestions.html',
  styleUrl: './admin-category-suggestions.css',
})
export class AdminCategorySuggestions {
  private readonly suggestionService = inject(AdminCategorySuggestionService);

  readonly filters: { key: AdminCategorySuggestionFilter; label: string }[] = [
    { key: 'pending', label: 'Pending' },
    { key: 'handled', label: 'Handled' },
  ];

  readonly filter = signal<AdminCategorySuggestionFilter>('pending');
  readonly suggestions = signal<CategorySuggestion[]>([]);
  readonly loading = signal(false);
  readonly loadError = signal('');

  readonly expandedId = signal<number | null>(null);

  private readonly statusLabels: Record<CategorySuggestionStatus, string> = {
    PENDING: 'Pending',
    ACCEPTED: 'Accepted',
    REJECTED: 'Rejected',
    ALTERNATIVE: 'Other category',
  };

  constructor() {
    this.load();
  }

  selectFilter(filter: AdminCategorySuggestionFilter): void {
    if (filter === this.filter()) {
      return;
    }
    this.filter.set(filter);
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
}
