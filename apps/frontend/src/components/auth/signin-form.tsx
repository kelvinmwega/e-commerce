'use client';

import { useRouter } from 'next/navigation';
import { signIn } from 'next-auth/react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { signInSchema, SignInInput } from '@/lib/validations';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { LoadingButton } from '@/components/ui/loading-button';
import { useToast } from '@/hooks/use-toast';
import { useApiLoader } from '@/hooks/use-api-loader';
import { ValidationError, ClientError } from '@/types/errors';

export default function SignInForm() {
  const router = useRouter();
  const { toast } = useToast();

  const credentials = useApiLoader();
  const google = useApiLoader();

  const form = useForm<SignInInput>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: '', password: '' }
  });

  const isAnyLoading = credentials.isLoading || google.isLoading;

  async function handleGoogleSignIn() {
    await google
      .run(async () => {
        await signIn('google', { callbackUrl: '/' });
      })
      .catch(() => {
        toast({
          title: 'Error',
          description: 'Failed to sign in with Google. Please try again.',
          variant: 'destructive'
        });
      });
  }

  async function onSubmit(values: SignInInput) {
    await credentials
      .run(async () => {
        const result = await signIn('credentials', {
          email: values.email,
          password: values.password,
          redirect: false
        });

        if (result?.error) {
          toast({
            title: 'Error',
            description:
              typeof result.error === 'string'
                ? result.error
                : 'Invalid email or password',
            variant: 'destructive'
          });
        } else if (result?.ok) {
          toast({ title: 'Success', description: 'Signed in successfully!' });
          router.push('/');
          router.refresh();
        }
      })
      .catch(error => {
        let errorMessage = 'Something went wrong. Please try again.';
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
    <div className="space-y-6">
      {/* Google Sign-In */}
      <LoadingButton
        type="button"
        variant="outline"
        className="w-full"
        onClick={handleGoogleSignIn}
        isLoading={google.isLoading}
        isColdStart={google.isColdStart}
        loadingText="Connecting…"
        coldStartText="Warming up…"
        disabled={isAnyLoading}
      >
        <svg viewBox="0 0 24 24" className="mr-2 h-4 w-4">
          <path
            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            fill="#4285F4"
          />
          <path
            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            fill="#34A853"
          />
          <path
            d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
            fill="#FBBC05"
          />
          <path
            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
            fill="#EA4335"
          />
        </svg>
        Continue with Google
      </LoadingButton>

      {/* Divider */}
      <div className="relative">
        <div className="absolute inset-0 flex items-center">
          <span className="w-full border-t" />
        </div>
        <div className="relative flex justify-center text-xs uppercase">
          <span className="bg-background px-2 text-muted-foreground">or</span>
        </div>
      </div>

      {/* Email/Password Form */}
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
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
                    disabled={isAnyLoading}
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
                    disabled={isAnyLoading}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <LoadingButton
            type="submit"
            className="w-full"
            isLoading={credentials.isLoading}
            isColdStart={credentials.isColdStart}
            loadingText="Signing in…"
            coldStartText="Warming up…"
            disabled={isAnyLoading}
          >
            Sign In
          </LoadingButton>
        </form>
      </Form>
    </div>
  );
}
