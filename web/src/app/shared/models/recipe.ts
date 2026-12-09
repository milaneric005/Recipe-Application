export interface Recipe {
  id: number;
  title: string;
  dishType: string;
  author: string;
  servings: number;
  totalTimeMinutes: number;
  story: string | null;
  averageRating: number | null;
  mainPhotoUrl: string | null;
  createdAt: string;
}
export interface RecipeIngredientLine {
  ingredientId: number;
  name: string;
  quantity: number | null;
  unitId: number | null;
  unit: string | null;
}

export interface RecipeDetails extends Recipe {
  dishTypeId: number;
  ingredients: RecipeIngredientLine[];
}

export interface RecipeRequest {
  title: string;
  dishTypeId: number;
  servings: number;
  story: string;
  ingredients: { ingredientId: number; quantity: number | null; unitId: number | null }[];
}

export interface Ingredient {
  id: number;
  name: string;
}

export interface Unit {
  id: number;
  name: string;
  abbreviation: string;
}
