import { redirect } from 'next/navigation';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import Link from 'next/link';
import { OrdersTable } from '@/components/admin/OrdersTable';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';

export default async function AdminOrdersPage() {
  const session = await getServerSession(authOptions);

  if (!session || session.user.role !== 1) {
    redirect('/');
  }

  // TODO: Fetch orders when API is available
  // const orders = await getOrders();

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-6">
        <Button variant="ghost" size="sm" asChild className="mb-4">
          <Link href="/admin">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Dashboard
          </Link>
        </Button>
        <h1 className="text-3xl font-bold">Order Management</h1>
        <p className="text-muted-foreground">View and track customer orders</p>
      </div>

      <OrdersTable />
    </div>
  );
}
