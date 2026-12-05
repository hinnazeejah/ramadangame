// Chapter registry. Each chapter is one full day in one city.
import dearborn from './01-dearborn.js';

const soon = (id, night, city, subtitle) => ({ id, night, city, subtitle, build: null });

export const CHAPTERS = [
  dearborn,
  soon('lahore', 'Night III', 'Lahore', 'Golden hour at the Badshahi Mosque, pakoras sizzling in the bazaar'),
  soon('istanbul', 'Night VI', 'Istanbul', 'Seagulls over the Bosphorus, simit carts and the Blue Mosque'),
  soon('cairo', 'Night IX', 'Cairo', 'Fanous lanterns strung across the old alleys'),
  soon('marrakech', 'Night XII', 'Marrakech', 'Terracotta walls, tiled fountains and mint tea'),
  soon('kualalumpur', 'Night XV', 'Kuala Lumpur', 'Kampung houses, pelita lamps and warm tropical rain'),
  soon('jakarta', 'Night XVIII', 'Jakarta', 'The bedug drum and a crowded iftar market'),
  soon('madinah', 'Night XXV', 'Madinah', 'Date palms, and umbrellas opening at dusk'),
  soon('qadr', 'Night XXVII', 'Laylatul Qadr', 'A night better than a thousand months'),
  soon('makkah', 'Night XXIX', 'Makkah', 'Calm, distant, and full of reverence'),
  soon('eid', 'Shawwal I', 'Eid Morning', 'Back home, new clothes, sweets, and sunrise prayer'),
];
