import { publicLayout } from '../components/layout.js';
import { crumb, pageHero } from './shared.js';
import { guideCard, experienceTile } from '../components/cards.js';
import { href } from '../config.js';
import { setMeta } from '../seo.js';

export async function guidePage() {
  setMeta({
    title: 'Bangladesh Travel Guide',
    description: 'Practical guides on the best time to visit, getting around, food and budget for Bangladesh.',
    routePath: '/guide',
  });

  const content = `
    ${pageHero({
      title: 'Bangladesh Travel Guide',
      lead: 'Everything you need to plan the perfect trip — seasons, transport, food, budget and local tips.',
      crumb: crumb([{ label: 'Travel Guide' }]),
    })}

    <section class="container" style="padding-top:24px;">
      <div class="guide-grid">
        ${guideCard({ title: 'Best Time to Visit', text: 'The dry season from November to March is ideal for most destinations — beaches, hills and heritage alike. April–June is hot; the monsoon (June–September) brings dramatic greenery and the haors at their fullest.', categorySlug: 'sun', path: href('/categories/nature') })}
        ${guideCard({ title: 'Getting Around', text: 'Bangladesh has an extensive bus network, convenient trains between major cities, internal flights to Cox’s Bazar, Sylhet and Rajshahi, and famous river launches on the southern routes.', categorySlug: 'adventure', path: href('/categories/adventure') })}
        ${guideCard({ title: 'Where to Eat', text: 'From Dhaka’s biryani and street food to Sylhet’s tea estates and the fresh seafood of Cox’s Bazar — Bangladeshi food is a highlight in itself.', categorySlug: 'cultural', path: href('/categories/cultural') })}
        ${guideCard({ title: 'Budget Planning', text: 'Bangladesh is one of Asia’s best-value destinations. Budget travellers can get by on under $30 a day; mid-range travellers enjoy comfort for $60–100.', categorySlug: 'eco-tourism', path: href('/categories/eco-tourism') })}
        ${guideCard({ title: 'Safety & Etiquette', text: 'Bangladesh is welcoming and safe for travellers. Dress modestly outside beach areas, remove shoes before entering temples and mosques, and carry small change.', categorySlug: 'nature', path: href('/categories/nature') })}
        ${guideCard({ title: 'Visas & Entry', text: 'Most nationalities can get a visa on arrival or apply online before travel. Always check the latest requirements with the Bangladeshi embassy in your country.', categorySlug: 'hills', path: href('/categories/hills') })}
      </div>

      <h2 class="place-section__title">Signature Experiences</h2>
      <div class="grid grid--experiences">
        ${experienceTile({ title: 'Sunset on Cox’s Bazar', subtitle: 'The world’s longest beach at golden hour', categorySlug: 'beaches', path: href('/places/cox-s-bazar-beach') })}
        ${experienceTile({ title: 'Tea Country Sreemangal', subtitle: 'Rolling green estates & tribal villages', categorySlug: 'tea-gardens', path: href('/places/sreemangal-tea-gardens') })}
        ${experienceTile({ title: 'Sundarbans Mangroves', subtitle: 'Home of the Royal Bengal Tiger', categorySlug: 'forests', path: href('/places/sundarbans') })}
        ${experienceTile({ title: 'Sajek Above the Clouds', subtitle: 'Hilltop cabins and a sea of mist', categorySlug: 'hills', path: href('/places/sajek-valley') })}
      </div>

      <div style="margin-top:48px;">
        <div class="cta-banner">
          <h2>Ready to start planning?</h2>
          <p>Browse all destinations and save your favorites to build the perfect itinerary.</p>
          <div class="cta-banner__actions">
            <a class="btn btn--surface" href="${href('/destinations')}">Browse destinations</a>
            <a class="btn btn--outline" href="${href('/districts')}">Explore by district</a>
          </div>
        </div>
      </div>
    </section>`;

  return publicLayout(content);
}