import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RecipeCard } from '../../../../shared/components/recipe-card/recipe-card';
import { Recipe } from '../../../../shared/models/recipe';
import { RecipeService } from '../../services/recipe.service';

type HomeTab = 'popular' | 'newest';

@Component({
  selector: 'app-home',
  imports: [RecipeCard],
  templateUrl: './home.html',
  styleUrl: './home.css',
})
export class Home {
  private readonly recipeService = inject(RecipeService);

  private readonly popular = toSignal(this.recipeService.getPopular(), {
    initialValue: [] as Recipe[],
  });
  private readonly newest = toSignal(this.recipeService.getNewest(), {
    initialValue: [] as Recipe[],
  });

  readonly tab = signal<HomeTab>('popular');
  readonly search = signal('');

  readonly filteredRecipes = computed(() => {
    const recipes = this.tab() === 'popular' ? this.popular() : this.newest();
    const term = this.search().trim().toLowerCase();
    return recipes.filter((recipe) => recipe.title.toLowerCase().includes(term));
  });

  selectTab(tab: HomeTab) {
    this.tab.set(tab);
  }

  onSearch(event: Event) {
    this.search.set((event.target as HTMLInputElement).value);
  }
}