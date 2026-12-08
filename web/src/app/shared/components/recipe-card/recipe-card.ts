import { Component, computed, inject, input, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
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

  readonly recipe = input.required<Recipe>();

  readonly reporting = signal(false);
  readonly reported = signal(false);

  readonly canReport = computed(() => {
    const user = this.auth.currentUser();
    return user !== null && user.role !== 'ADMIN' && user.username !== this.recipe().author;
  });

  onReported(): void {
    this.reporting.set(false);
    this.reported.set(true);
  }
}