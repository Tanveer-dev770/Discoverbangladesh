import { getSupabase } from './supabase.js';
import * as local from './local.js';

export async function dashboardStats() {
  const sb = getSupabase();
  if (!sb) {
    const divisions = local.listDivisions();
    const categories = local.listCategories();
    const districts = local.listDistricts();
    const { count: total } = local.listPlaces({ pageSize: 1 });
    const { count: published } = local.listPlaces({ pageSize: 1 });
    const drafts = total - published;
    const byDivision = divisions.map((d) => {
      const { count } = local.listPlaces({ divisionId: d.id, pageSize: 1 });
      return { label: d.name, value: count, slug: d.slug };
    });
    const byCategory = categories.map((c) => {
      const { count } = local.listPlaces({ categoryId: c.id, pageSize: 1 });
      return { label: c.name, value: count, slug: c.slug };
    });
    return {
      totalPlaces: total,
      published: published,
      drafts,
      districts: districts.length,
      divisions: divisions.length,
      categories: categories.length,
      users: 0,
      byDivision,
      byCategory,
      recent: [],
    };
  }
  const [placesCount, publishedCount, districtsCount, divisionsCount, categoriesCount, usersCount, recentRes] =
    await Promise.all([
      sb.from('places').select('*', { count: 'exact', head: true }),
      sb.from('places').select('*', { count: 'exact', head: true }).eq('published', true),
      sb.from('districts').select('*', { count: 'exact', head: true }),
      sb.from('divisions').select('*', { count: 'exact', head: true }),
      sb.from('categories').select('*', { count: 'exact', head: true }),
      sb.from('profiles').select('*', { count: 'exact', head: true }),
      sb
        .from('places')
        .select('id, name, slug, published, featured, cover_image, created_at')
        .order('created_at', { ascending: false })
        .limit(8),
    ]);
  const divisions = await sb.from('divisions').select('id, name, slug').order('sort_order');
  const divCounts = await Promise.all(
    (divisions.data || []).map(async (d) => {
      const { count } = await sb.from('places').select('*', { count: 'exact', head: true }).eq('division_id', d.id);
      return { label: d.name, value: count || 0, slug: d.slug };
    })
  );
  const categories = await sb.from('categories').select('id, name, slug').order('sort_order');
  const catCounts = await Promise.all(
    (categories.data || []).map(async (c) => {
      const { count } = await sb.from('places').select('*', { count: 'exact', head: true }).eq('category_id', c.id);
      return { label: c.name, value: count || 0, slug: c.slug };
    })
  );
  return {
    totalPlaces: placesCount.count || 0,
    published: publishedCount.count || 0,
    drafts: (placesCount.count || 0) - (publishedCount.count || 0),
    districts: districtsCount.count || 0,
    divisions: divisionsCount.count || 0,
    categories: categoriesCount.count || 0,
    users: usersCount.count || 0,
    byDivision: divCounts,
    byCategory: catCounts,
    recent: recentRes.data || [],
  };
}

export async function recentPlacesAdmin(limit = 8) {
  const sb = getSupabase();
  if (!sb) return local.listPlaces({ page: 1, pageSize: limit, sort: 'newest' }).data;
  const { data, error } = await sb
    .from('places')
    .select('id, name, slug, published, featured, cover_image, created_at, categories(name)')
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) throw error;
  return (data || []).map((r) => ({ ...r, category_name: r.categories?.name || '' }));
}