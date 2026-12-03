import { Component, computed, inject, signal } from '@angular/core';
import { RecipeCard } from '../../../../shared/components/recipe-card/recipe-card';
import { Page } from '../../../../shared/models/page';
import { Recipe } from '../../../../shared/models/recipe';
import { RecipeService } from '../../services/recipe.service';

type HomeTab = 'popular' | 'newest';

const PAGE_SIZE = 6;

@Component({
  selector: 'app-home',
  imports: [RecipeCard],
  templateUrl: './home.html',
  styleUrl: './home.css',
})
export class Home {
  private readonly recipeService = inject(RecipeService);

  readonly tab = signal<HomeTab>('popular');
  readonly page = signal(0);
  readonly search = signal('');
  readonly loading = signal(false);
  private readonly result = signal<Page<Recipe> | null>(null);

  readonly totalPages = computed(() => Math.max(this.result()?.totalPages ?? 1, 1));

  readonly filteredRecipes = computed(() => {
    const recipes = this.result()?.content ?? [];
    const term = this.search().trim().toLowerCase();
    return recipes.filter((recipe) => recipe.title.toLowerCase().includes(term));
  });

  constructor() {
    this.load();
  }

  selectTab(tab: HomeTab) {
    this.tab.set(tab);
    this.page.set(0);
    this.load();
  }

  previousPage() {
    if (this.page() > 0) {
      this.page.update((page) => page - 1);
      this.load();
    }
  }

  nextPage() {
    if (this.page() + 1 < this.totalPages()) {
      this.page.update((page) => page + 1);
      this.load();
    }
  }

  onSearch(event: Event) {
    this.search.set((event.target as HTMLInputElement).value);
  }

  private load() {
    this.loading.set(true);
    const request =
      this.tab() === 'popular'
        ? this.recipeService.getPopular(this.page(), PAGE_SIZE)
        : this.recipeService.getNewest(this.page(), PAGE_SIZE);

    request.subscribe({
      next: (result) => {
        this.result.set(result);
        this.loading.set(false);
      },
      error: () => {
        this.result.set(null);
        this.loading.set(false);
      },
    });
  }
}