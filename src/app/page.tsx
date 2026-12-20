import { Suspense } from 'react';

import { cookies } from 'next/headers';

import {
  dehydrate,
  HydrationBoundary,
} from '@tanstack/react-query';

import { Skeleton } from '@/components/ui/skeleton';

import {
  authKeys,
  getCurrentUser,
} from '@/features/auth/auth.api';

import { SessionStatus } from '@/features/auth/session-status';

import { createQueryClient } from '@/lib/query/query-client';

import { getErrorMessage } from '@/lib/api/api-error';

async function AuthStatus() {
  const queryClient = createQueryClient();

  const cookieStore = await cookies();

  const apiOrigin = process.env.API_ORIGIN;
  const cookieName = process.env.AUTH_COOKIE_NAME;

  if (!apiOrigin || !cookieName) {
    throw new Error('Missing authentication configuration.');
  }

  const sessionCookie = cookieStore.get(cookieName);

  if (
    !sessionCookie ||
    !/^[a-f0-9]{64}$/.test(sessionCookie.value)
  ) {
    queryClient.setQueryData(authKeys.me(), null);
  } else {
    try {
      await queryClient.fetchQuery({
        queryKey: authKeys.me(),

        queryFn: () =>
          getCurrentUser({
            origin: apiOrigin,

            cookie: `${cookieName}=${sessionCookie.value}`,

            signal: AbortSignal.timeout(10_000),
          }),
      });
    } catch (error) {
      return (
        <p role="alert" className="text-destructive">
          {getErrorMessage(error)}
        </p>
      );
    }
  }

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <SessionStatus />
    </HydrationBoundary>
  );
}

export default function HomePage() {
  return (
    <main className="section-hero flex min-h-dvh items-center">
      <div className="app-container section-spacing">
        <section className="section-content items-center text-center">
          <header className="section-header items-center">
            <span className="heading-label">
              التسجيل الصوتي
            </span>

            <h1 className="heading-section text-white">
              أنشئ تسجيلك الصوتي
            </h1>

            <p className="description max-w-2xl text-white">
              حوّل النصوص العربية إلى تسجيلات صوتية،
              وراجع النطق وصحّح الكلمات بكل سهولة.
            </p>
          </header>

          <Suspense
            fallback={<Skeleton className="h-6 w-32" />}
          >
            <AuthStatus />
          </Suspense>
        </section>
      </div>
    </main>
  );
}