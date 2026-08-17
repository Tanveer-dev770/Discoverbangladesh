import { seedDivisions } from './divisions.js';
import { seedDistricts } from './districts.js';
import { seedCategories } from './categories.js';
import { seedPlacesPart1 } from './places-part1.js';
import { seedPlacesPart2 } from './places-part2.js';
import { seedPlacesPart3 } from './places-part3.js';

export const seedDivisionsList = seedDivisions;
export const seedDistrictsList = seedDistricts;
export const seedCategoriesList = seedCategories;
export const seedPlacesList = [...seedPlacesPart1, ...seedPlacesPart2, ...seedPlacesPart3];

export const seedSettings = [
  { key: 'site_name', value: 'Discover Bangladesh' },
  { key: 'hero_title', value: 'Discover Bangladesh, One Journey at a Time' },
  {
    key: 'hero_subtitle',
    value: 'Explore beaches, hills, forests, rivers, heritage sites and unforgettable local experiences.',
  },
  { key: 'hero_image', value: '' },
  {
    key: 'footer_text',
    value: 'Discover Bangladesh is a travel guide built with love for the beautiful country of Bangladesh.',
  },
  { key: 'contact_email', value: 'hello@discoverbangladesh.dev' },
  {
    key: 'social',
    value: { facebook: '', instagram: '', twitter: '', youtube: '' },
  },
  { key: 'featured_places', value: [] },
  {
    key: 'homepage_sections',
    value: {
      featured: true,
      divisions: true,
      districts: true,
      experiences: true,
      nature: true,
      historical: true,
      beaches: true,
      hills: true,
      weekend: true,
      inspiration: true,
      guide: true,
    },
  },
];

// Stats helper
export function seedStats() {
  return {
    divisions: seedDivisionsList.length,
    districts: seedDistrictsList.length,
    categories: seedCategoriesList.length,
    places: seedPlacesList.length,
  };
}

export default {
  divisions: seedDivisionsList,
  districts: seedDistrictsList,
  categories: seedCategoriesList,
  places: seedPlacesList,
  settings: seedSettings,
};