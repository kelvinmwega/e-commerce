export interface Category {
  _id: string;
  name: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface ProductDimensions {
  length?: number; // mm
  width?: number; // mm
  height?: number; // mm
  weight?: number; // kg
}

export type ProductSpecifications = Record<string, string>;

export interface Product {
  _id: string;
  name: string;
  description: string;
  price: number;
  category: Category;
  quantity: number;
  sold?: number;
  photo?: string;
  imageUrl?: string;
  shipping?: boolean;
  dimensions?: ProductDimensions;
  specifications?: ProductSpecifications;
  sku?: string;
  brand?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProductFormData {
  name: string;
  description: string;
  price: number;
  category: string;
  quantity: number;
  shipping: boolean;
  photo?: File;
}

export interface GetProductsParams {
  limit?: number;
  sortBy?: string;
  category?: string;
}
