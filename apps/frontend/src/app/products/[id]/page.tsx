import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { getProduct } from '@/lib/api';
import { formatCurrency } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import ProductImage from '@/components/products/product-image';
import {
  Package,
  Truck,
  ArrowLeft,
  Tag,
  Ruler,
  Weight,
  CheckCircle2,
  XCircle
} from 'lucide-react';

interface ProductPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({
  params
}: ProductPageProps): Promise<Metadata> {
  const { id } = await params;
  try {
    const product = await getProduct(id);
    return {
      title: `${product.name} | Car Parts Store`,
      description: product.description
    };
  } catch {
    return { title: 'Product Not Found | Car Parts Store' };
  }
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { id } = await params;

  let product;
  try {
    product = await getProduct(id);
  } catch {
    notFound();
  }

  const inStock = product.quantity > 0;
  const hasDimensions =
    product.dimensions &&
    Object.values(product.dimensions).some(v => v !== undefined);
  const hasSpecs =
    product.specifications && Object.keys(product.specifications).length > 0;

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Back link */}
      <div className="mb-6">
        <Button variant="ghost" asChild className="-ml-2">
          <Link href="/products">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Products
          </Link>
        </Button>
      </div>

      <div className="grid gap-8 lg:grid-cols-2">
        {/* Image */}
        <div className="relative aspect-square overflow-hidden rounded-lg border bg-muted">
          <ProductImage src={product.imageUrl} alt={product.name} />
          {!inStock && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/60">
              <Badge variant="destructive" className="text-lg px-4 py-2">
                Out of Stock
              </Badge>
            </div>
          )}
        </div>

        {/* Info */}
        <div className="flex flex-col gap-6">
          {/* Header */}
          <div>
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <Badge variant="secondary">
                {product.category?.name ?? 'Uncategorised'}
              </Badge>
              {product.brand && (
                <Badge variant="outline">{product.brand}</Badge>
              )}
            </div>
            <h1 className="text-3xl font-bold tracking-tight">
              {product.name}
            </h1>
            {product.sku && (
              <p className="mt-1 text-sm text-muted-foreground">
                SKU: <span className="font-mono">{product.sku}</span>
              </p>
            )}
          </div>

          {/* Price + stock */}
          <div className="flex items-center justify-between">
            <p className="text-4xl font-bold">
              {formatCurrency(product.price)}
            </p>
            <div className="flex items-center gap-1.5 text-sm">
              {inStock ? (
                <>
                  <CheckCircle2 className="h-4 w-4 text-green-500" />
                  <span className="text-green-600 font-medium">
                    {product.quantity} in stock
                  </span>
                </>
              ) : (
                <>
                  <XCircle className="h-4 w-4 text-destructive" />
                  <span className="text-destructive font-medium">
                    Out of stock
                  </span>
                </>
              )}
            </div>
          </div>

          <Separator />

          {/* Description */}
          <div>
            <h2 className="mb-2 font-semibold">Description</h2>
            <p className="text-muted-foreground leading-relaxed">
              {product.description}
            </p>
          </div>

          {/* Shipping + sold */}
          <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
            <div className="flex items-center gap-1.5">
              <Truck className="h-4 w-4" />
              {product.shipping ? 'Shipping available' : 'Pickup only'}
            </div>
            {product.sold !== undefined && product.sold > 0 && (
              <div className="flex items-center gap-1.5">
                <Package className="h-4 w-4" />
                {product.sold} sold
              </div>
            )}
            {product.sku && (
              <div className="flex items-center gap-1.5">
                <Tag className="h-4 w-4" />
                {product.sku}
              </div>
            )}
          </div>

          <Button size="lg" disabled={!inStock} className="w-full sm:w-auto">
            {inStock ? 'Add to Cart' : 'Out of Stock'}
          </Button>
        </div>
      </div>

      {/* Dimensions + Specifications — only shown if data exists */}
      {(hasDimensions || hasSpecs) && (
        <div className="mt-12 grid gap-8 md:grid-cols-2">
          {hasDimensions && product.dimensions && (
            <div>
              <h2 className="mb-4 text-xl font-semibold flex items-center gap-2">
                <Ruler className="h-5 w-5" />
                Dimensions
              </h2>
              <div className="rounded-lg border divide-y">
                {product.dimensions.length !== undefined && (
                  <div className="flex justify-between px-4 py-3 text-sm">
                    <span className="text-muted-foreground">Length</span>
                    <span className="font-medium">
                      {product.dimensions.length} mm
                    </span>
                  </div>
                )}
                {product.dimensions.width !== undefined && (
                  <div className="flex justify-between px-4 py-3 text-sm">
                    <span className="text-muted-foreground">Width</span>
                    <span className="font-medium">
                      {product.dimensions.width} mm
                    </span>
                  </div>
                )}
                {product.dimensions.height !== undefined && (
                  <div className="flex justify-between px-4 py-3 text-sm">
                    <span className="text-muted-foreground">Height</span>
                    <span className="font-medium">
                      {product.dimensions.height} mm
                    </span>
                  </div>
                )}
                {product.dimensions.weight !== undefined && (
                  <div className="flex justify-between px-4 py-3 text-sm">
                    <span className="text-muted-foreground flex items-center gap-1">
                      <Weight className="h-3.5 w-3.5" />
                      Weight
                    </span>
                    <span className="font-medium">
                      {product.dimensions.weight} kg
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}

          {hasSpecs && product.specifications && (
            <div>
              <h2 className="mb-4 text-xl font-semibold">Specifications</h2>
              <div className="rounded-lg border divide-y">
                {Object.entries(product.specifications).map(([key, value]) => (
                  <div
                    key={key}
                    className="flex justify-between px-4 py-3 text-sm"
                  >
                    <span className="text-muted-foreground">{key}</span>
                    <span className="font-medium text-right max-w-[60%]">
                      {value}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
