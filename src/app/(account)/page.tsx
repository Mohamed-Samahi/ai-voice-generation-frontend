'use client';

import { useEffect } from 'react';

import { useRouter } from 'next/navigation';

import { useSettings } from '@/hooks/settings/use-settings';

import { getErrorMessage } from '@/lib/api/api-error';

export default function AccountEntryPage() {
  const router = useRouter();

  const {
    data: settings,
    error,
  } = useSettings();

  const ready =
    settings?.onboarding.readyForGeneration;

  useEffect(() => {
    if (ready === undefined) {
      return;
    }

    router.replace(
      ready ? '/studio' : '/setup',
    );
  }, [ready, router]);

  if (error) {
    return (
      <main className="app-container section-spacing">
        <p role="alert">
          {getErrorMessage(error)}
        </p>
      </main>
    );
  }

  return (
    <main
      className="section-mint flex min-h-dvh items-center justify-center"
      role="status"
    >
      جارٍ فتح الاستوديو...
    </main>
  );
}