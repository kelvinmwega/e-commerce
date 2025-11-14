/**
 * Product domain types
 */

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
