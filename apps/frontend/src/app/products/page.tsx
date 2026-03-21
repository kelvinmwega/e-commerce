import { Metadata } from 'next';
import { Suspense } from 'react';
import Link from 'next/link';
import ProductGrid from '@/components/products/product-grid';
import { getProducts, getCategories } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';

export const metadata: Metadata = {
  title: 'Products | Car Parts E-Commerce',
  description: 'Browse our complete catalog of quality automotive parts'
};

interface ProductsPageProps {
  searchParams: Promise<{
    category?: string;
    sortBy?: string;
  }>;
}

function ProductGridSkeleton() {
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {Array.from({ length: 8 }).map((_, i) => (
        <div key={i} className="space-y-4">
          <Skeleton className="h-48 w-full" />
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-4 w-1/2" />
        </div>
      ))}
    </div>
  );
}

export default async function ProductsPage({
  searchParams
}: ProductsPageProps) {
  // Next.js 15: searchParams is now async
  const params = await searchParams;

  // Server-side data fetching with error handling
  const [products, categories] = await Promise.all([
    getProducts({
      category: params.category,
      sortBy: params.sortBy
    }).catch(() => []),
    getCategories().catch(() => [])
  ]);

  const selectedCategory = params.category;

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Page Header */}
      <div className="mb-8">
        <h1 className="mb-2 text-3xl font-bold tracking-tight md:text-4xl">
          All Products
        </h1>
        <p className="text-muted-foreground">
          Browse our complete catalog of quality automotive parts
        </p>
      </div>

      {/* Filters Section */}
      <div className="mb-6 flex flex-wrap items-center gap-2">
        <span className="text-sm font-medium">Filter by category:</span>
        <Button
          variant={!selectedCategory ? 'default' : 'outline'}
          size="sm"
          asChild
        >
          <Link href="/products">All</Link>
        </Button>
        {categories.map(category => (
          <Button
            key={category._id}
            variant={selectedCategory === category._id ? 'default' : 'outline'}
            size="sm"
            asChild
          >
            <Link href={`/products?category=${category._id}`}>
              {category.name}
            </Link>
          </Button>
        ))}
      </div>

      {/* Results Count */}
      <div className="mb-4 text-sm text-muted-foreground">
        {products.length === 0
          ? 'No products found'
          : `Showing ${products.length} ${products.length === 1 ? 'product' : 'products'}`}
      </div>

      {/* Product Grid */}
      <Suspense fallback={<ProductGridSkeleton />}>
        <ProductGrid products={products} />
      </Suspense>
    </div>
  );
}
