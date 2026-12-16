import { Component, input } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { Recipe } from '../../models/recipe';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-recipe-card',
  imports: [DecimalPipe, RouterLink],
  templateUrl: './recipe-card.html',
  styleUrl: './recipe-card.css',
})
export class RecipeCard {
  readonly recipe = input.required<Recipe>();
}