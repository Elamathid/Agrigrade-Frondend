/**
 * AgriGrade AI — Crop Fallback & Default Image Catalog
 * Provides high-definition curated imagery and inline SVG fallbacks for all supported crops.
 */

const CROP_PHOTOS: Record<string, string> = {
  banana: 'https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?auto=format&fit=crop&w=800&q=80',
  mango: 'https://images.unsplash.com/photo-1553279768-865429fa0078?auto=format&fit=crop&w=800&q=80',
  tomato: 'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?auto=format&fit=crop&w=800&q=80',
  onion: 'https://images.unsplash.com/photo-1618512496248-a07fe83aa8cb?auto=format&fit=crop&w=800&q=80',
  'small onion': 'https://images.unsplash.com/photo-1618512496248-a07fe83aa8cb?auto=format&fit=crop&w=800&q=80',
  brinjal: 'https://images.unsplash.com/photo-1628773822503-930a8451871f?auto=format&fit=crop&w=800&q=80',
  eggplant: 'https://images.unsplash.com/photo-1628773822503-930a8451871f?auto=format&fit=crop&w=800&q=80',
  bhendi: 'https://images.unsplash.com/photo-1525607551316-4a8e16d1f9ba?auto=format&fit=crop&w=800&q=80',
  okra: 'https://images.unsplash.com/photo-1525607551316-4a8e16d1f9ba?auto=format&fit=crop&w=800&q=80',
  'green chilli': 'https://images.unsplash.com/photo-1588252303782-cb80119abd6d?auto=format&fit=crop&w=800&q=80',
  chilli: 'https://images.unsplash.com/photo-1588252303782-cb80119abd6d?auto=format&fit=crop&w=800&q=80',
  drumstick: 'https://images.unsplash.com/photo-1598170845058-32b9d6a5da37?auto=format&fit=crop&w=800&q=80',
  moringa: 'https://images.unsplash.com/photo-1598170845058-32b9d6a5da37?auto=format&fit=crop&w=800&q=80',
  'bottle gourd': 'https://images.unsplash.com/photo-1597362925123-77861d3fbac7?auto=format&fit=crop&w=800&q=80',
  'bitter gourd': 'https://images.unsplash.com/photo-1597362925123-77861d3fbac7?auto=format&fit=crop&w=800&q=80',
  'snake gourd': 'https://images.unsplash.com/photo-1597362925123-77861d3fbac7?auto=format&fit=crop&w=800&q=80',
  potato: 'https://images.unsplash.com/photo-1518977676601-b53f82aba655?auto=format&fit=crop&w=800&q=80',
  tapioca: 'https://images.unsplash.com/photo-1518977676601-b53f82aba655?auto=format&fit=crop&w=800&q=80',
};

const BACKEND_BASE = import.meta.env.VITE_API_URL
  ? (import.meta.env.VITE_API_URL as string).replace('/api/v1', '')
  : 'http://localhost:8085';

export function getInlineNeutralSvg(label: string = 'IMAGE UNAVAILABLE'): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400" viewBox="0 0 600 400"><defs><linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#2E3B32"/><stop offset="100%" stop-color="#1D2721"/></linearGradient></defs><rect width="600" height="400" fill="url(#g)"/><circle cx="300" cy="170" r="50" fill="#FFFFFF" opacity="0.08"/><path d="M280 150 L320 150 L320 190 L280 190 Z" fill="none" stroke="#81C784" stroke-width="3"/><text x="300" y="250" font-family="system-ui, sans-serif" font-weight="700" font-size="16" fill="#A5D6A7" text-anchor="middle" letter-spacing="1.5">${label}</text><text x="300" y="280" font-family="system-ui, sans-serif" font-weight="500" font-size="12" fill="#66BB6A" text-anchor="middle">AGRIGRADE AI DATABASE RECORD</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function getCropFallbackImage(cropName?: string): string {
  return getInlineNeutralSvg(cropName ? `${cropName.toUpperCase()} — NO IMAGE` : 'IMAGE UNAVAILABLE');
}

export function resolveImageUrl(url?: string | null, cropName?: string): string {
  if (!url || url === 'null' || url.trim() === '') {
    return getInlineNeutralSvg(cropName ? `${cropName.toUpperCase()} — NO IMAGE` : 'IMAGE UNAVAILABLE');
  }
  if (url.startsWith('data:') || url.startsWith('http://') || url.startsWith('https://') || url.startsWith('blob:')) {
    return url;
  }
  if (url.startsWith('/')) {
    return `${BACKEND_BASE}${url}`;
  }
  return `${BACKEND_BASE}/${url}`;
}

export function handleImageError(
  e: React.SyntheticEvent<HTMLImageElement, Event>,
  cropName?: string,
  context?: { listingId?: number | string; listingCode?: string; batchId?: number | string; imageId?: number | string }
) {
  const target = e.currentTarget;
  const neutralFallback = getInlineNeutralSvg(cropName ? `${cropName.toUpperCase()} — IMAGE UNAVAILABLE` : 'IMAGE UNAVAILABLE');

  if (context) {
    console.error(
      `[AgriGrade Image Error] Marketplace image failed to load:\n` +
      `listingId=${context.listingId ?? 'N/A'}\n` +
      `listingCode=${context.listingCode ?? 'N/A'}\n` +
      `batchId=${context.batchId ?? 'N/A'}\n` +
      `imageId=${context.imageId ?? 'N/A'}\n` +
      `resolvedUrl=${target.src}`
    );
  } else {
    console.error(`[AgriGrade Image Error] Image failed to load from URL: ${target.src}`);
  }

  if (target.src !== neutralFallback) {
    target.src = neutralFallback;
  }
}

