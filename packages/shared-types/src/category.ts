/**
 * Category domain types
 */

export interface Category {
  _id: string;
  name: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateCategoryData {
  name: string;
}

export interface UpdateCategoryData {
  name: string;
}
