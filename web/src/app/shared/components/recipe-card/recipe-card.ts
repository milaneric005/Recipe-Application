import { Component, computed, inject, input, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../services/auth.service';
import { Recipe } from '../../models/recipe';
import { ReportDialog } from '../report-dialog/report-dialog';

@Component({
  selector: 'app-recipe-card',
  imports: [DecimalPipe, DatePipe, RouterLink, ReportDialog],
  templateUrl: './recipe-card.html',
  styleUrl: './recipe-card.css',
})
export class RecipeCard {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly recipe = input.required<Recipe>();

  readonly reporting = signal(false);
  readonly reported = signal(false);

  readonly canReport = computed(() => {
    const user = this.auth.currentUser();
    return user !== null && user.role !== 'ADMIN' && user.username !== this.recipe().author;
  });

  open(): void {
    this.router.navigate(['/recipes', this.recipe().id]);
  }

  // Enter on the card itself opens the recipe (Enter on the links or the Report button keeps its own action)
  onKeydown(event: Event): void {
    if (event.target === event.currentTarget) {
      this.open();
    }
  }

  onReported(): void {
    this.reporting.set(false);
    this.reported.set(true);
  }
}