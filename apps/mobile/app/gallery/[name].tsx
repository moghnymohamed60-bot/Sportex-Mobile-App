import { Redirect, useLocalSearchParams } from 'expo-router';
import { Gallery } from '../../src/gallery/Gallery';

/** Development only: shows one shared component at a time with the sample copy from Figma. */
export default function GalleryRoute() {
  const { name } = useLocalSearchParams<{ name: string }>();
  if (!__DEV__) return <Redirect href="/" />;
  return <Gallery name={name} />;
}
