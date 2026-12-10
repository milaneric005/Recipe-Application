export type CategorySuggestionStatus = 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'ALTERNATIVE';

export interface CategorySuggestion {
  id: number;
  itemName: string;
  suggestedName: string;
  explanation: string | null;
  status: CategorySuggestionStatus;
  author: string;
  assignedCategoryId: number | null;
  assignedCategoryName: string | null;
  adminNote: string | null;
  handledBy: string | null;
  createdAt: string;
  handledAt: string | null;
}

export interface CreateCategorySuggestionRequest {
  itemName: string;
  suggestedName: string;
  explanation: string | null;
}
