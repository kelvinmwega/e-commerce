'use client';

import { useRouter } from 'next/navigation';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { signUpSchema, SignUpInput } from '@/lib/validations';
import { signUp as apiSignUp } from '@/lib/api';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { LoadingButton } from '@/components/ui/loading-button';
import { useToast } from '@/hooks/use-toast';
import { useApiLoader } from '@/hooks/use-api-loader';
import { ValidationError, ClientError } from '@/types/errors';

export default function SignUpForm() {
  const router = useRouter();
  const { toast } = useToast();
  const { isLoading, isColdStart, run } = useApiLoader();

  const form = useForm<SignUpInput>({
    resolver: zodResolver(signUpSchema),
    defaultValues: { name: '', email: '', password: '', about: '' }
  });

  async function onSubmit(values: SignUpInput) {
    await run(async () => {
      await apiSignUp(values);
      toast({
        title: 'Success!',
        description: 'Account created successfully. Please sign in.'
      });
      router.push('/signin');
    }).catch(error => {
      let errorMessage = 'Failed to create account';
      let errorDetails: string | undefined;

      if (error instanceof ValidationError) {
        errorMessage = error.message;
        if (error.validationErrors) {
          errorDetails = Object.entries(error.validationErrors)
            .map(([field, errors]) => `${field}: ${errors.join(', ')}`)
            .join('; ');
        }
      } else if (error instanceof ClientError) {
        errorMessage = error.message;
        if (error.details) errorDetails = JSON.stringify(error.details);
      } else if (error instanceof Error) {
        errorMessage = error.message;
      }

      toast({
        title: 'Error',
        description: errorDetails || errorMessage,
        variant: 'destructive'
      });
    });
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Name</FormLabel>
              <FormControl>
                <Input placeholder="John Doe" {...field} disabled={isLoading} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Email</FormLabel>
              <FormControl>
                <Input
                  placeholder="you@example.com"
                  type="email"
                  {...field}
                  disabled={isLoading}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="password"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Password</FormLabel>
              <FormControl>
                <Input
                  type="password"
                  placeholder="••••••••"
                  {...field}
                  disabled={isLoading}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="about"
          render={({ field }) => (
            <FormItem>
              <FormLabel>About (Optional)</FormLabel>
              <FormControl>
                <Textarea
                  placeholder="Tell us about yourself..."
                  {...field}
                  disabled={isLoading}
                  className="min-h-20"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <LoadingButton
          type="submit"
          className="w-full"
          isLoading={isLoading}
          isColdStart={isColdStart}
          loadingText="Creating account…"
          coldStartText="Warming up…"
        >
          Create Account
        </LoadingButton>
      </form>
    </Form>
  );
}
