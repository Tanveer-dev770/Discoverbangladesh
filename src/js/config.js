export const config = {
  appName: 'Discover Bangladesh',
  tagline: 'One journey at a time',
  supabaseUrl: import.meta.env.VITE_SUPABASE_URL || '',
  supabaseAnonKey: import.meta.env.VITE_SUPABASE_ANON_KEY || '',
  baseUrl: (import.meta.env.VITE_BASE_URL || '/').replace(/\/?$/, '/') + '',
  pageSize: 12,
  adminPageSize: 25,
  siteUrl: import.meta.env.VITE_SITE_URL || 'https://www.discoverbangladesh.dev',
  defaultLocale: 'en',
  defaultSettings: {
    site_name: 'Discover Bangladesh',
    hero_title: 'Discover Bangladesh, One Journey at a Time',
    hero_subtitle:
      'Explore beaches, hills, forests, rivers, heritage sites and unforgettable local experiences.',
    hero_image: '',
    footer_text:
      'Discover Bangladesh is a travel guide built with love for the beautiful country of Bangladesh.',
    contact_email: 'hello@discoverbangladesh.dev',
    social: { facebook: '', instagram: '', twitter: '', youtube: '' },
    featured_places: [],
    homepage_sections: {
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
};

export function isSupabaseConfigured() {
  return Boolean(config.supabaseUrl && config.supabaseAnonKey);
}

export function asset(path) {
  return config.baseUrl.replace(/\/$/, '') + '/' + String(path).replace(/^\//, '');
}

export function href(path) {
  const clean = path.startsWith('/') ? path : '/' + path;
  return config.baseUrl.replace(/\/$/, '') + clean;
}