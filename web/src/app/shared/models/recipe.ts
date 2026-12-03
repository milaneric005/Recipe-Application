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