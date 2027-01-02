import { Recipe } from './recipe';

export type MapMode = 'ORIGIN' | 'AUTHOR';

export interface MapRecipe {
  recipe: Recipe;
  origin: string | null;
  authorRegion: string | null;
  latitude: number;
  longitude: number;
}

export interface MapFilter {
  dishTypeIds: number[];
  mealTypeIds: number[];
  country: string;
  region: string;
  minTime: number | null;
  maxTime: number | null;
  minRating: number | null;
}

export interface MapArea {
  country: string | null;
  region: string | null;
}

export const EMPTY_MAP_FILTER: MapFilter = {
  dishTypeIds: [],
  mealTypeIds: [],
  country: '',
  region: '',
  minTime: null,
  maxTime: null,
  minRating: null,
};

export const MAX_FILTER_TIME = 100000;

export interface GeoLocation {
  name: string;
  latitude: number;
  longitude: number;
  south: number;
  north: number;
  west: number;
  east: number;
}
