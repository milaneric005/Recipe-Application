export type CommentSort = 'newest' | 'oldest';

export interface CommentPhoto {
  id: number;
  url: string;
}

export interface RecipeComment {
  id: number;
  parentId: number | null;
  author: string | null;
  body: string | null;
  edited: boolean;
  removed: boolean;
  createdAt: string;
  updatedAt: string;
  photos: CommentPhoto[];
  replies: RecipeComment[];
}

export interface CommentRequest {
  body: string;
  parentId: number | null;
}