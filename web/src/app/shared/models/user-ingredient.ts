export interface UserIngredient {
  id: number;
  ingredientId: number;
  ingredientName: string;
  brand: string | null;
  quantity: number | null;
  unitId: number | null;
  unitAbbreviation: string | null;
  expiryDate: string | null; // yyyy-MM-dd
}

export interface UserIngredientRequest {
  ingredientId: number;
  brand: string | null;
  quantity: number | null;
  unitId: number | null;
  expiryDate: string | null;
}