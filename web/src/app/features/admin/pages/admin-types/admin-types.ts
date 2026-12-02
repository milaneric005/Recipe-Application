import { Component, computed, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { Observable, catchError, finalize, of, switchMap, tap } from 'rxjs';
import { apiErrorMessage } from '../../../../shared/api-error';
import { ConfirmDialog } from '../../../../shared/components/confirm-dialog/confirm-dialog';
import { LookupGroup, LookupGroupOption, LookupType } from '../../models/lookup-type';
import { LookupTypeService } from '../../services/lookup-type.service';

type SortField = 'id' | 'name';
type SortDirection = 'asc' | 'desc';

@Component({
  selector: 'app-admin-types',
  imports: [ReactiveFormsModule, ConfirmDialog],
  templateUrl: './admin-types.html',
  styleUrl: './admin-types.css',
})
export class AdminTypes {
  private readonly lookupTypeService = inject(LookupTypeService);

  readonly groups: LookupGroupOption[] = [
    { key: 'dish-types', label: 'Dish types' },
    { key: 'meal-types', label: 'Meal types' },
    { key: 'diet-types', label: 'Diet types' },
    { key: 'ingredient-categories', label: 'Ingredient categories' },
    { key: 'allergens', label: 'Allergens' },
  ];
  readonly pageSize = 5;

  readonly selectedGroup = signal<LookupGroup>('dish-types');
  readonly search = signal('');
  readonly sortField = signal<SortField>('id');
  readonly sortDirection = signal<SortDirection>('asc');
  readonly page = signal(1);

  readonly loading = signal(false);
  readonly loadError = signal('');
  readonly notice = signal('');
  readonly actionError = signal('');
  readonly formOpen = signal(false);
  readonly editedItem = signal<LookupType | null>(null);
  readonly formError = signal('');
  readonly saving = signal(false);
  readonly deletedItem = signal<LookupType | null>(null);
  readonly deleting = signal(false);
  readonly nameControl = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.maxLength(100), Validators.pattern(/\S/)],
  });

  private readonly reload = signal(0);

  private readonly itemsQuery = computed(() => ({
    group: this.selectedGroup(),
    reload: this.reload(),
  }));

  private readonly items = toSignal(
    toObservable(this.itemsQuery).pipe(
      tap(() => this.loading.set(true)),
      switchMap(({ group }) =>
        this.lookupTypeService.getAll(group).pipe(
          tap(() => this.loadError.set('')),
          catchError((error) => {
            this.loadError.set(apiErrorMessage(error));
            return of([] as LookupType[]);
          }),
          finalize(() => this.loading.set(false)),
        ),
      ),
    ),
    { initialValue: [] as LookupType[] },
  );

  constructor() {
    effect(() => {
      if (this.page() > this.totalPages()) {
        this.page.set(this.totalPages());
      }
    });
    this.nameControl.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.formError.set(''));
  }

  readonly filteredItems = computed(() => {
    const term = this.search().trim().toLowerCase();
    const field = this.sortField();
    const direction = this.sortDirection() === 'asc' ? 1 : -1;
    return this.items()
      .filter((item) => item.name.toLowerCase().includes(term))
      .sort((a, b) =>
        field === 'id' ? (a.id - b.id) * direction : a.name.localeCompare(b.name) * direction,
      );
  });

  readonly totalPages = computed(() =>
    Math.max(1, Math.ceil(this.filteredItems().length / this.pageSize)),
  );

  readonly pagedItems = computed(() => {
    const start = (this.page() - 1) * this.pageSize;
    return this.filteredItems().slice(start, start + this.pageSize);
  });

  readonly selectedLabel = computed(
    () => this.groups.find((group) => group.key === this.selectedGroup())?.label ?? '',
  );

  selectGroup(group: LookupGroup): void {
    this.selectedGroup.set(group);
    this.search.set('');
    this.page.set(1);
    this.clearMessages();
  }

  onSearch(value: string): void {
    this.search.set(value);
    this.page.set(1);
  }

  sortBy(field: SortField): void {
    if (this.sortField() === field) {
      this.sortDirection.update((direction) => (direction === 'asc' ? 'desc' : 'asc'));
    } else {
      this.sortField.set(field);
      this.sortDirection.set('asc');
    }
    this.page.set(1);
  }

  sortIndicator(field: SortField): string {
    if (this.sortField() !== field) {
      return '';
    }
    return this.sortDirection() === 'asc' ? '▲' : '▼';
  }

  previousPage(): void {
    this.page.update((page) => Math.max(1, page - 1));
  }

  nextPage(): void {
    this.page.update((page) => Math.min(this.totalPages(), page + 1));
  }

  openCreate(): void {
    this.openForm(null);
  }

  openEdit(item: LookupType): void {
    this.openForm(item);
  }

  closeForm(): void {
    this.formOpen.set(false);
    this.editedItem.set(null);
    this.formError.set('');
  }

  save(): void {
    if (this.nameControl.invalid || this.saving()) {
      this.nameControl.markAsTouched();
      return;
    }
    const group = this.selectedGroup();
    const name = this.nameControl.value.trim();
    const edited = this.editedItem();
    const request: Observable<LookupType> = edited
      ? this.lookupTypeService.update(group, edited.id, name)
      : this.lookupTypeService.create(group, name);
    this.saving.set(true);
    request.pipe(finalize(() => this.saving.set(false))).subscribe({
      next: (saved) => {
        this.closeForm();
        this.notice.set(`"${saved.name}" ${edited ? 'updated' : 'created'}.`);
        this.refresh();
      },
      error: (error) => this.formError.set(apiErrorMessage(error)),
    });
  }

  askDelete(item: LookupType): void {
    this.clearMessages();
    this.deletedItem.set(item);
  }

  cancelDelete(): void {
    this.deletedItem.set(null);
  }

  confirmDelete(): void {
    const item = this.deletedItem();
    if (!item || this.deleting()) {
      return;
    }
    this.deleting.set(true);
    this.lookupTypeService
      .delete(this.selectedGroup(), item.id)
      .pipe(finalize(() => this.deleting.set(false)))
      .subscribe({
        next: () => {
          this.deletedItem.set(null);
          this.notice.set(`"${item.name}" deleted.`);
          this.refresh();
        },
        error: (error) => {
          this.deletedItem.set(null);
          this.actionError.set(apiErrorMessage(error));
        },
      });
  }

  isInvalid(): boolean {
    return this.nameControl.invalid && this.nameControl.touched;
  }

  private openForm(item: LookupType | null): void {
    this.clearMessages();
    this.editedItem.set(item);
    this.nameControl.reset(item?.name ?? '');
    this.formError.set('');
    this.formOpen.set(true);
  }

  private refresh(): void {
    this.reload.update((value) => value + 1);
  }

  private clearMessages(): void {
    this.notice.set('');
    this.actionError.set('');
  }
}
