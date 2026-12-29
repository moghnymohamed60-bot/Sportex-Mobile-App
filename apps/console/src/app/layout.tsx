import '@fontsource-variable/cairo';
import '@fontsource-variable/space-grotesk';
import { colors } from '@sportex/ui/src/tokens';
import type { Metadata, Viewport } from 'next';
import { headers } from 'next/headers';
import type { ReactNode } from 'react';
import './globals.css';
import { Providers } from './providers';

export const metadata: Metadata = {
  title: 'Sportex Staff Console',
  robots: { index: false, follow: false },
};
export const viewport: Viewport = { themeColor: colors.navy };

const kebab = (name: string) => name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
const variables = Object.entries(colors)
  .map(([name, value]) => `--${kebab(name)}:${value}`)
  .join(';');

export default async function RootLayout({ children }: { children: ReactNode }) {
  // Reading the nonce also makes every page dynamic, which the security policy needs.
  const nonce = (await headers()).get('x-nonce') ?? undefined;
  return (
    <html lang="en" dir="ltr">
      <head>
        {/* Browsers hide the nonce from scripts, so it looks different after the page has loaded. */}
        <style nonce={nonce} suppressHydrationWarning>{`:root{${variables}}`}</style>
      </head>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
