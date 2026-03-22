import { Metadata } from 'next';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import ProductGrid from '@/components/products/product-grid';
import { getProducts } from '@/lib/api';
import { ArrowRight } from 'lucide-react';
import Image from 'next/image';

export const metadata: Metadata = {
  title: 'Home | Car Parts E-Commerce',
  description: 'Browse quality auto parts for your vehicle'
};

export default async function HomePage() {
  // Server-side data fetching - no loading state needed!
  const products = await getProducts({ limit: 8 }).catch(() => []);

  return (
    <div className="flex flex-col">
      {/* Hero Section */}
      <section className="border-b bg-gradient-to-b from-muted/50 to-background py-16 md:py-24">
        <div className="container mx-auto px-4 text-center">
          <h1 className="mb-4 text-4xl font-bold tracking-tight md:text-5xl lg:text-6xl">
            Welcome to Car Parts Store
          </h1>
          <p className="mx-auto mb-8 max-w-2xl text-lg text-muted-foreground md:text-xl">
            Quality auto parts for your vehicle. Browse our extensive collection
            of parts for all makes and models.
          </p>
          <div className="flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Button size="lg" asChild>
              <Link href="/products">
                Browse All Parts
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <Link href="/signup">Get Started</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="border-b py-16">
        <div className="container mx-auto px-4">
          <div className="grid gap-8 md:grid-cols-3">
            <div className="flex flex-col items-center text-center">
              <div className="mb-4">
                <Image
                  src="/illustrations/quality-parts.svg"
                  alt="Precision engineered quality parts — Victorian gear illustration"
                  width={96}
                  height={96}
                  className="rounded-lg"
                />
              </div>
              <h3 className="mb-2 text-xl font-semibold">Quality Parts</h3>
              <p className="text-muted-foreground">
                We source only the highest quality parts from trusted
                manufacturers
              </p>
            </div>
            <div className="flex flex-col items-center text-center">
              <div className="mb-4">
                <Image
                  src="/illustrations/warranty.svg"
                  alt="Warranty included — Victorian certificate and wax seal illustration"
                  width={96}
                  height={96}
                  className="rounded-lg"
                />
              </div>
              <h3 className="mb-2 text-xl font-semibold">Warranty Included</h3>
              <p className="text-muted-foreground">
                All parts come with comprehensive warranty coverage
              </p>
            </div>
            <div className="flex flex-col items-center text-center">
              <div className="mb-4">
                <Image
                  src="/illustrations/fast-shipping.svg"
                  alt="Fast shipping — Victorian steam locomotive illustration"
                  width={96}
                  height={96}
                  className="rounded-lg"
                />
              </div>
              <h3 className="mb-2 text-xl font-semibold">Fast Shipping</h3>
              <p className="text-muted-foreground">
                Get your parts quickly with our expedited shipping options
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Products Section */}
      <section className="py-16">
        <div className="container mx-auto px-4">
          <div className="mb-8 flex items-center justify-between">
            <div>
              <h2 className="text-3xl font-bold tracking-tight">
                Featured Products
              </h2>
              <p className="text-muted-foreground">
                Browse our most popular car parts
              </p>
            </div>
            <Button variant="outline" asChild>
              <Link href="/products">View All</Link>
            </Button>
          </div>
          <ProductGrid products={products} />
        </div>
      </section>
    </div>
  );
}
