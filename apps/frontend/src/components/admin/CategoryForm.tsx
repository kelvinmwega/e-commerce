'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { categorySchema, CategoryInput } from '@/lib/validations';
import { createCategory, updateCategory } from '@/lib/api';
import { Category } from '@/types/product';
import { useToast } from '@/hooks/use-toast';
import { useApiLoader } from '@/hooks/use-api-loader';
import { Button } from '@/components/ui/button';
import { LoadingButton } from '@/components/ui/loading-button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';

interface CategoryFormProps {
  category?: Category;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

export function CategoryForm({
  category,
  open,
  onOpenChange,
  onSuccess
}: CategoryFormProps) {
  const { isLoading, isColdStart, run } = useApiLoader();
  const { data: session } = useSession();
  const { toast } = useToast();
  const router = useRouter();

  const isEditMode = !!category;

  const form = useForm<CategoryInput>({
    resolver: zodResolver(categorySchema),
    defaultValues: {
      name: category?.name || ''
    }
  });

  // Reset form when category changes
  useEffect(() => {
    if (open) {
      form.reset({
        name: category?.name || ''
      });
    }
  }, [category, open, form]);

  async function onSubmit(values: CategoryInput) {
    if (!session?.accessToken) {
      toast({
        title: 'Error',
        description: 'You must be logged in to perform this action',
        variant: 'destructive'
      });
      return;
    }

    await run(async () => {
      if (isEditMode && category) {
        await updateCategory(category._id, values.name, session.accessToken);
        toast({
          title: 'Success',
          description: 'Category updated successfully'
        });
      } else {
        await createCategory(values.name, session.accessToken);
        toast({
          title: 'Success',
          description: 'Category created successfully'
        });
      }
      onOpenChange(false);
      form.reset();
      onSuccess();
      router.refresh();
    }).catch(error => {
      toast({
        title: 'Error',
        description:
          error instanceof Error ? error.message : 'Something went wrong',
        variant: 'destructive'
      });
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[400px]">
        <DialogHeader>
          <DialogTitle>
            {isEditMode ? 'Edit Category' : 'Add New Category'}
          </DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Name</FormLabel>
                  <FormControl>
                    <Input placeholder="Category name" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={isLoading}
              >
                Cancel
              </Button>
              <LoadingButton
                type="submit"
                isLoading={isLoading}
                isColdStart={isColdStart}
                coldStartText="Warming up…"
              >
                {isEditMode ? 'Update Category' : 'Create Category'}
              </LoadingButton>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
