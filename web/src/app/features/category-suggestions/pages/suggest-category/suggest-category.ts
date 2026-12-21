import { Component, Injector, afterNextRender, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { skip } from 'rxjs';
import { apiErrorMessage } from '../../../../shared/api-error';
import {
  CategorySuggestion,
  CategorySuggestionStatus,
} from '../../../../shared/models/category-suggestion';
import { CategorySuggestionService } from '../../services/category-suggestion.service';

@Component({
  selector: 'app-suggest-category',
  imports: [DatePipe, ReactiveFormsModule],
  templateUrl: './suggest-category.html',
  styleUrl: './suggest-category.css',
})
export class SuggestCategory {
  private readonly fb = inject(FormBuilder);
  private readonly suggestionService = inject(CategorySuggestionService);
  private readonly route = inject(ActivatedRoute);
  private readonly injector = inject(Injector);

  readonly maxItem = 150;
  readonly maxName = 100;
  readonly maxExplanation = 1000;

  readonly form = this.fb.nonNullable.group({
    itemName: [
      '',
      [Validators.required, Validators.maxLength(this.maxItem), Validators.pattern(/\S/)],
    ],
    suggestedName: [
      '',
      [Validators.required, Validators.maxLength(this.maxName), Validators.pattern(/\S/)],
    ],
    explanation: ['', [Validators.maxLength(this.maxExplanation)]],
  });

  readonly sending = signal(false);
  readonly submitError = signal('');
  readonly success = signal('');

  readonly suggestions = signal<CategorySuggestion[]>([]);
  readonly loading = signal(true);
  readonly loadError = signal('');
  readonly focusedId = signal<number | null>(null);

  private readonly statusLabels: Record<CategorySuggestionStatus, string> = {
    PENDING: 'Pending',
    ACCEPTED: 'Accepted',
    REJECTED: 'Rejected',
    ALTERNATIVE: 'Other category',
  };

  constructor() {
    this.load();
    this.route.queryParamMap.pipe(skip(1), takeUntilDestroyed()).subscribe(() => {
      this.focusedId.set(null);
      this.load();
    });
  }

  load(): void {
    this.loading.set(true);
    this.loadError.set('');
    this.suggestionService.getMine().subscribe({
      next: (suggestions) => {
        this.suggestions.set(suggestions);
        this.loading.set(false);
        this.focusTarget();
      },
      error: (err) => {
        this.loadError.set(apiErrorMessage(err));
        this.loading.set(false);
      },
    });
  }

  submit(): void {
    this.success.set('');
    this.submitError.set('');
    if (this.form.invalid || this.sending()) {
      this.form.markAllAsTouched();
      return;
    }
    const { itemName, suggestedName, explanation } = this.form.getRawValue();
    this.sending.set(true);
    this.suggestionService
      .create({
        itemName: itemName.trim(),
        suggestedName: suggestedName.trim(),
        explanation: explanation.trim() || null,
      })
      .subscribe({
        next: (created) => {
          this.sending.set(false);
          this.suggestions.update((list) => [created, ...list]);
          this.success.set(
            `Suggestion "${created.suggestedName}" sent. An administrator will review it.`,
          );
          this.form.reset();
        },
        error: (err) => {
          this.sending.set(false);
          this.submitError.set(apiErrorMessage(err));
        },
      });
  }

  statusLabel(status: CategorySuggestionStatus): string {
    return this.statusLabels[status];
  }

  private focusTarget(): void {
    const id = Number(this.route.snapshot.queryParamMap.get('id'));
    if (!this.suggestions().some((s) => s.id === id)) {
      return;
    }
    this.focusedId.set(id);
    afterNextRender(
      () => document.getElementById(`suggestion-${id}`)?.scrollIntoView({ block: 'center' }),
      { injector: this.injector },
    );
  }
}
