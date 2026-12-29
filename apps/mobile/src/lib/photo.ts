import type { Announcement, Court } from '@sportex/shared';

type Pictured = Pick<Court, 'photoUrl' | 'photoAlt' | 'photoHash'>;

/** The photo of a trip, court or sport, as the `Photo` component wants it. */
export const photoOf = ({ photoUrl, photoAlt, photoHash }: Pictured) => ({
  url: photoUrl,
  alt: photoAlt,
  blurhash: photoHash,
});

/** The picture of a news item. Null for news without one. */
export const imageOf = ({
  imageUrl,
  imageAlt,
  imageHash,
}: Pick<Announcement, 'imageUrl' | 'imageAlt' | 'imageHash'>) =>
  imageUrl ? { url: imageUrl, alt: imageAlt, blurhash: imageHash } : null;
