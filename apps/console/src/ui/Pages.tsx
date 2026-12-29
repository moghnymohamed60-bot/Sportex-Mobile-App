'use client';
import { useInfiniteQuery } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Loaded } from './kit';

interface Page<T> {
  items: T[];
  next: string | null;
}
/** A list that comes in parts, with a button for the next part. */
export function Pages<T>({
  queryKey,
  load,
  empty,
  children,
}: {
  queryKey: readonly unknown[];
  load: (cursor?: string) => Promise<Page<T>>;
  empty: ReactNode;
  children: (items: T[]) => ReactNode;
}) {
  const { t } = useTranslation();
  const query = useInfiniteQuery({
    queryKey,
    queryFn: ({ pageParam }) => load(pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => page.next ?? undefined,
  });
  return (
    <Loaded query={query}>
      {({ pages }) => {
        const items = pages.flatMap((page) => page.items);
        if (!items.length) return empty;
        return (
          <>
            {children(items)}
            {query.hasNextPage ? (
              <Button
                variant="outline"
                className="full"
                busy={query.isFetchingNextPage}
                onClick={() => void query.fetchNextPage()}
              >
                {t('common.more')}
              </Button>
            ) : null}
          </>
        );
      }}
    </Loaded>
  );
}
