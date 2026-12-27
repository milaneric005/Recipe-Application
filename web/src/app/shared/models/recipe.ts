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
  steps: Step[];
  originCountry: string | null;
  originRegion: string | null;
  originCity: string | null;
}

export interface RecipeRequest {
  title: string;
  dishTypeId: number;
  servings: number;
  story: string | null;
  ingredients: { ingredientId: number; quantity: number | null; unitId: number | null }[];
  steps: StepRequest[];
  originCountry: string;
  originRegion: string;
  originCity: string;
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

export type PreparationType =
  | 'BOILING' | 'BAKING' | 'FRYING' | 'STEWING' | 'GRILLING'
  | 'BREADING' | 'STEAMING' | 'NO_HEAT' | 'OTHER';

export interface PreparationTypeOption {
  value: PreparationType;
  label: string;
  needsDuration: boolean;
}

export const PREPARATION_TYPES: PreparationTypeOption[] = [
  { value: 'BOILING', label: 'Boiling', needsDuration: true },
  { value: 'BAKING', label: 'Baking', needsDuration: true },
  { value: 'FRYING', label: 'Frying', needsDuration: true },
  { value: 'STEWING', label: 'Stewing', needsDuration: true },
  { value: 'GRILLING', label: 'Grilling', needsDuration: true },
  { value: 'BREADING', label: 'Breading and frying', needsDuration: true },
  { value: 'STEAMING', label: 'Steaming', needsDuration: true },
  { value: 'NO_HEAT', label: 'No heat treatment', needsDuration: false },
  { value: 'OTHER', label: 'Other', needsDuration: false },
];

export interface Step {
  id: number;
  order: number;
  title: string | null;
  description: string;
  preparationType: PreparationType;
  durationMinutes: number | null;
}

export interface StepRequest {
  title: string;
  description: string;
  preparationType: PreparationType;
  durationMinutes: number | null;
}

export interface DishTypeOption {
  id: number;
  name: string;
}