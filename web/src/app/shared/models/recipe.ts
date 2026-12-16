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
  { value: 'BREADING', label: 'Breading & deep frying', needsDuration: true },
  { value: 'STEAMING', label: 'Steaming', needsDuration: true },
  { value: 'NO_HEAT', label: 'No heat treatment', needsDuration: false },
  { value: 'OTHER', label: 'Other', needsDuration: false },
];

export interface Step {
  id?: number;
  order: number;
  title: string;
  description: string | null;
  preparationType: PreparationType;
  durationMinutes: number | null;
}

export interface RecipeDetail extends Recipe {
  dishTypeId: number;
  steps: Step[];
}

export interface StepRequest {
  title: string;
  description: string | null;
  preparationType: PreparationType;
  durationMinutes: number | null;
}

export interface RecipeRequest {
  title: string;
  dishTypeId: number;
  servings: number;
  story: string | null;
  steps: StepRequest[];
}

export interface DishTypeOption {
  id: number;
  name: string;
}