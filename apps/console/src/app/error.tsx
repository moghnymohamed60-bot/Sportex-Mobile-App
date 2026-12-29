'use client';
import { LoadError } from '@/ui/kit';

/** Something in the page itself broke. */
export default function PageError({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <main className="wide">
      <LoadError error={error} retry={reset} />
    </main>
  );
}
