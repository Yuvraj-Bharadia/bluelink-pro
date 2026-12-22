// Well-known UAE areas with a centre point, used for the area filter, the guest
// booking form and the search assistant. Coordinates are approximate area centres.
export type UaeArea = { slug: string; name: string; emirate: string; lat: number; lng: number };

export const UAE_AREAS: UaeArea[] = [
  { slug: "dubai-marina", name: "Dubai Marina", emirate: "Dubai", lat: 25.0805, lng: 55.1403 },
  { slug: "jbr", name: "JBR", emirate: "Dubai", lat: 25.0782, lng: 55.1335 },
  { slug: "jlt", name: "JLT", emirate: "Dubai", lat: 25.0693, lng: 55.1417 },
  { slug: "palm-jumeirah", name: "Palm Jumeirah", emirate: "Dubai", lat: 25.1124, lng: 55.139 },
  { slug: "downtown-dubai", name: "Downtown Dubai", emirate: "Dubai", lat: 25.1972, lng: 55.2744 },
  { slug: "business-bay", name: "Business Bay", emirate: "Dubai", lat: 25.1857, lng: 55.2727 },
  { slug: "difc", name: "DIFC", emirate: "Dubai", lat: 25.2122, lng: 55.2817 },
  { slug: "jumeirah", name: "Jumeirah", emirate: "Dubai", lat: 25.2048, lng: 55.2437 },
  { slug: "al-barsha", name: "Al Barsha", emirate: "Dubai", lat: 25.1107, lng: 55.2005 },
  { slug: "jvc", name: "Jumeirah Village Circle", emirate: "Dubai", lat: 25.0602, lng: 55.2094 },
  { slug: "arabian-ranches", name: "Arabian Ranches", emirate: "Dubai", lat: 25.0522, lng: 55.2661 },
  { slug: "dubai-hills", name: "Dubai Hills", emirate: "Dubai", lat: 25.1016, lng: 55.2459 },
  { slug: "al-quoz", name: "Al Quoz", emirate: "Dubai", lat: 25.1353, lng: 55.2353 },
  { slug: "deira", name: "Deira", emirate: "Dubai", lat: 25.2719, lng: 55.3095 },
  { slug: "bur-dubai", name: "Bur Dubai", emirate: "Dubai", lat: 25.2532, lng: 55.2972 },
  { slug: "karama", name: "Al Karama", emirate: "Dubai", lat: 25.2486, lng: 55.3023 },
  { slug: "al-nahda-dubai", name: "Al Nahda", emirate: "Dubai", lat: 25.2936, lng: 55.3714 },
  { slug: "mirdif", name: "Mirdif", emirate: "Dubai", lat: 25.2203, lng: 55.4215 },
  { slug: "silicon-oasis", name: "Dubai Silicon Oasis", emirate: "Dubai", lat: 25.1212, lng: 55.3773 },
  { slug: "international-city", name: "International City", emirate: "Dubai", lat: 25.1648, lng: 55.4084 },
  { slug: "discovery-gardens", name: "Discovery Gardens", emirate: "Dubai", lat: 25.0389, lng: 55.1447 },
  { slug: "dubai-south", name: "Dubai South", emirate: "Dubai", lat: 24.9, lng: 55.1614 },
  { slug: "sharjah", name: "Sharjah", emirate: "Sharjah", lat: 25.3463, lng: 55.4209 },
  { slug: "ajman", name: "Ajman", emirate: "Ajman", lat: 25.4052, lng: 55.5136 },
  { slug: "abu-dhabi", name: "Abu Dhabi", emirate: "Abu Dhabi", lat: 24.4539, lng: 54.3773 },
  { slug: "al-reem-island", name: "Al Reem Island", emirate: "Abu Dhabi", lat: 24.4955, lng: 54.4069 },
  { slug: "khalifa-city", name: "Khalifa City", emirate: "Abu Dhabi", lat: 24.4196, lng: 54.5774 },
  { slug: "al-ain", name: "Al Ain", emirate: "Abu Dhabi", lat: 24.2075, lng: 55.7447 },
  { slug: "ras-al-khaimah", name: "Ras Al Khaimah", emirate: "Ras Al Khaimah", lat: 25.8007, lng: 55.9762 },
  { slug: "fujairah", name: "Fujairah", emirate: "Fujairah", lat: 25.1288, lng: 56.3265 },
  { slug: "umm-al-quwain", name: "Umm Al Quwain", emirate: "Umm Al Quwain", lat: 25.5647, lng: 55.5552 },
];

export function findArea(slug: string | null | undefined): UaeArea | null {
  if (!slug) return null;
  return UAE_AREAS.find((a) => a.slug === slug) ?? null;
}
