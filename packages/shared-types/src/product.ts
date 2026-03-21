/**
 * Product domain types
 */

/**
 * Physical dimensions of a part (all values in mm/kg unless noted).
 * Optional — not all parts have meaningful dimensional data.
 */
export interface ProductDimensions {
  length?: number; // mm
  width?: number; // mm
  height?: number; // mm
  weight?: number; // kg
}

/**
 * Free-form key-value specs (e.g. "Material": "Steel", "Thread pitch": "M12x1.5").
 * Allows per-part-type attributes without forcing a rigid schema.
 */
export type ProductSpecifications = Record<string, string>;

export interface Product {
  _id: string;
  name: string;
  description: string;
  price: number;
  category: string; // Category ID
  quantity: number;
  sold: number;
  photo?: {
    data: Buffer;
    contentType: string;
  };
  shipping: boolean;
  dimensions?: ProductDimensions;
  specifications?: ProductSpecifications;
  sku?: string;
  brand?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateProductData {
  name: string;
  description: string;
  price: number;
  category: string;
  quantity: number;
  shipping: boolean;
  photo?: File | Buffer;
}

export interface UpdateProductData extends Partial<CreateProductData> {
  sold?: number;
}

export interface GetProductsParams {
  limit?: number;
  skip?: number;
  sortBy?: 'createdAt' | 'price' | 'sold' | 'name';
  order?: 'asc' | 'desc';
  category?: string;
  minPrice?: number;
  maxPrice?: number;
  inStock?: boolean;
}
