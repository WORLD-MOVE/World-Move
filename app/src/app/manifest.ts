import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'World Move',
    short_name: 'World Move',
    description: 'Compare levadas e trilhas de várias agências.',
    lang: 'pt',
    start_url: '/',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#fd4621',
    icons: [{ src: '/icon.svg', sizes: 'any', type: 'image/svg+xml' }],
  };
}
