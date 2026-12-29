// Your advertisers. Edit this list, and put image/video files in public/ads/.
//   image: '/ads/shop.jpg'                      a poster (2:1 works best, e.g. 1024x512)
//   video: ['/ads/shop.mp4']                    a muted, looping clip (2:1)
//   url:   'https://...'                        website or affiliate link
//   maps:  'Shop name, area, Patna'             opens Google Maps instead of url
//   affiliate: true                             shows the commission notice
// The entries below are samples with made-up names and placeholder links.
export const ADS = [
  { title: 'Sharma Sweets (sample)', offer: 'Show this screen, get 10% off', image: '/ads/sample-poster.png', maps: 'sweet shop near Boring Road, Patna' },
  { title: 'Your video ad (sample)', offer: 'This board plays video', video: ['/ads/sample-video.mp4', '/ads/sample-video.webm'], url: 'https://example.com' },
  { title: 'Partner deal (sample)', offer: 'Tap to see the offer', url: 'https://example.com/?ref=your-id', affiliate: true },
];

// Only https links are opened.
export function adLink(ad) {
  if (ad.maps) return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(ad.maps)}`;
  try { return new URL(ad.url).protocol === 'https:' ? ad.url : null; } catch { return null; }
}
