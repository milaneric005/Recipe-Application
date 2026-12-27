import { Recipe } from './recipe';

export type MapMode = 'ORIGIN' | 'AUTHOR';

export interface MapRecipe {
  recipe: Recipe;
  origin: string | null;
  authorRegion: string | null;
  latitude: number;
  longitude: number;
}

export interface GeoLocation {
  name: string;
  latitude: number;
  longitude: number;
  south: number;
  north: number;
  west: number;
  east: number;
}
