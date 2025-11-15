import * as z from 'zod';

export const signInSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters')
});

export const signUpSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Invalid email address'),
  password: z
    .string()
    .min(6, 'Password must be at least 6 characters')
    .max(100, 'Password must not exceed 100 characters'),
  about: z.string().optional(),
  role: z.number().int().min(0).max(1).optional()
});

export const categorySchema = z.object({
  name: z.string().min(2, 'Category name must be at least 2 characters')
});

export const productSchema = z.object({
  name: z.string().min(2, 'Product name must be at least 2 characters'),
  description: z.string().min(10, 'Description must be at least 10 characters'),
  price: z.coerce
    .number()
    .min(0.01, 'Price must be greater than 0')
    .max(999999, 'Price is too high'),
  category: z.string().min(1, 'Please select a category'),
  quantity: z.coerce.number().int().min(0, 'Quantity must be 0 or greater'),
  shipping: z.boolean().default(false)
});

export type SignInInput = z.infer<typeof signInSchema>;
export type SignUpInput = z.infer<typeof signUpSchema>;
export type CategoryInput = z.infer<typeof categorySchema>;
export type ProductInput = z.infer<typeof productSchema>;
