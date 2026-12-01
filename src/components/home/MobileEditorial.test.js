/* eslint-env node */
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { CommunitySection } from './CommunitySection';
import { CategoriesSection } from './CategoriesSection';
import { HeroSection } from './HeroSection';
import { StorytellingSection } from './StorytellingSection';
import { BrandsSection } from './BrandsSection';
import { CtaSection } from './CtaSection';
import { HomeEditorialPhoto } from './HomeEditorialPhoto';
import { HOME_PHOTOS, HOME_CATEGORY_PHOTOS, HOME_BRAND_PHOTOS } from '@/lib/homeEditorialPhotos';
import BrandDetail from '@/pages/BrandDetail';
import CategoryPage from '@/pages/CategoryPage';
import { categoryEditorialImage, EDITORIAL_IMAGES, editorialImageProps } from '@/lib/editorialImages';
import { Categories, Brands, Products } from '@/lib/api';
import { responsiveImageProps } from '@/lib/image';
import fr from '@/lib/locales/fr.json';
import en from '@/lib/locales/en.json';
import fs from 'fs';
import path from 'path';

jest.mock('@/lib/api', () => ({ Categories: { list: jest.fn(), get: jest.fn() }, Brands: { get: jest.fn(), list: jest.fn() }, Products: { list: jest.fn() } }));
jest.mock('react-router-dom', () => ({ useParams: () => ({ slug: 'technology' }), Link: ({ to, ...props }) => <a href={to} {...props} /> }), { virtual: true });
jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key, options = {}) => {
  const value = key.split('.').reduce((item, part) => item?.[part], require('@/lib/locales/fr.json')) ?? key;
  return typeof value === 'string' ? value.replace(/{{(\w+)}}/g, (_, name) => options[name] ?? '') : value;
} }) }));
jest.mock('@/components/shared/Reveal', () => ({ Reveal: ({ children }) => children }));
jest.mock('@/components/shared/ProductCard', () => ({ ProductCard: () => null }));
let root, host, originalMedia, originalObserver;
beforeEach(() => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  host = document.createElement('div'); root = createRoot(host);
  originalMedia = window.matchMedia; originalObserver = window.IntersectionObserver;
  window.matchMedia = jest.fn(() => ({ matches: true, addEventListener: jest.fn(), removeEventListener: jest.fn() }));
  delete window.IntersectionObserver;
  Products.list.mockResolvedValue({ items: [] });
});
afterEach(() => { act(() => root.unmount()); window.matchMedia = originalMedia; window.IntersectionObserver = originalObserver; jest.clearAllMocks(); });

test('all category aliases use relevant editorial photos, not product images', () => {
  expect(categoryEditorialImage('exterior')).toBe(EDITORIAL_IMAGES.performance);
  expect(categoryEditorialImage('multimedia-technology')).toBe(EDITORIAL_IMAGES.technology);
  expect(categoryEditorialImage('interior')).toBe(EDITORIAL_IMAGES.interior);
  expect(categoryEditorialImage('unknown')).toBeNull();
  const props = editorialImageProps(EDITORIAL_IMAGES.detail, '50vw');
  expect(props.srcSet).toContain('1400w'); expect(props.sizes).toBe('50vw');
  expect(new URL(props.src).searchParams.get('w')).toBe('960');
});
test('home categories retain backend routes but replace the unrelated category photos', async () => {
  Categories.list.mockResolvedValue(['exterior', 'interior', 'multimedia-technology'].map(slug => ({ slug, image: '/unrelated-car.jpg' })));
  await act(async () => root.render(<CategoriesSection />));
  expect(host.querySelectorAll('img')).toHaveLength(3);
  expect(host.textContent).toContain('Performance. Intérieur. Technologie.');
  expect([...host.querySelectorAll('[data-testid="category-card"]')].map(link => link.getAttribute('href'))).toEqual(['/category/performance', '/category/interior', '/category/technology']);
  expect([...host.querySelectorAll('img')].map(image => image.getAttribute('src'))).toEqual(Object.values(HOME_CATEGORY_PHOTOS).map(photo => photo.src));
  expect([...host.querySelectorAll('[data-testid="category-card"]')].map(card => card.dataset.category)).toEqual(['performance', 'interior', 'technology']);
  expect(host.querySelector('.home-photo-note')).toBeNull();
  expect(host.querySelector('.home-photo-credits')).toBeNull();
});
test('only category photos fill their square frames with subject-specific cropping', () => {
  const css = fs.readFileSync(path.join(__dirname, 'HomeEditorial.css'), 'utf8');
  expect(css).toMatch(/\.home-category-photo\s*\{[^}]*aspect-ratio:\s*1\s*;/);
  expect(css).toContain('.home-category-photo .home-editorial-photo img { object-fit: cover; object-position: 50% 50%; }');
  expect(css).toContain('.home-category-card[data-category="performance"] .home-category-photo img { object-position: 50% 75%; }');
  expect(css).toContain('.home-category-card[data-category="technology"] .home-category-photo img { object-position: 65% 50%; }');
  expect(css).toMatch(/\.home-editorial-photo img\s*\{[^}]*object-fit:\s*contain\s*;/);
});

test('Hero keeps the selected photo, original animations and catalogue CTA', () => {
  act(() => root.render(<HeroSection />));
  expect(host.querySelector('img').src).toContain('photo-1762314907955-b7c1e11a8782');
  expect(host.querySelector('.hero-photo-frame')).not.toBeNull();
  expect(host.querySelector('.ty-hero-rise')).not.toBeNull();
  expect(host.querySelector('a').getAttribute('href')).toBe('/shop');
  expect(host.querySelector('a').textContent).toBe('Explorer la collection');
  expect(host.querySelector('a').className).toBe('hero-primary-cta');
  expect(host.querySelector('a svg').getAttribute('aria-hidden')).toBe('true');
});

test('storytelling has phone-only portrait sources and leaves the introduction outside the scene', () => {
  act(() => root.render(<StorytellingSection />));
  const viewport = host.querySelector('.storytelling-viewport');
  expect(viewport.querySelector('.storytelling-header')).toBeNull();
  expect(host.querySelectorAll('.storytelling-card img')).toHaveLength(6);
  const sources = [...host.querySelectorAll('picture source')];
  expect(sources).toHaveLength(2);
  expect(sources.every(source => source.media === '(max-width: 767px)' && source.sizes === '100vw')).toBe(true);
  expect(sources[0].srcset).toContain('/11836461/');
  expect(sources[1].srcset).toContain('/12170112/');
  expect(host.querySelector('.storytelling-image-2 img').src).toContain('photo-1773709766452-8f96b950bf8f');
  expect(host.querySelector('.storytelling-image-6 img').src).toContain('photo-1747595558629-6a73f97b62d6');
});

test('Hero photo space is mobile-only and Pexels is narrowly permitted as an image host', () => {
  const css = fs.readFileSync(path.join(__dirname, 'HeroSection.css'), 'utf8');
  expect(css).toContain('@media (max-width: 767px)');
  expect(css).toContain('object-position: 50% 76%');
  expect(css).toContain('.hero-mobile-photo');
  expect(css).toContain('min-height: 100svh');
  expect(css).toContain('--hero-photo-height: min(50vw, 24svh)');
  const config = JSON.parse(fs.readFileSync(path.join(__dirname, '../../../vercel.json'), 'utf8'));
  const csp = config.headers[0].headers.find(header => header.key === 'Content-Security-Policy').value;
  expect(csp).toContain("img-src 'self' data: https://images.unsplash.com https://res.cloudinary.com https://images.pexels.com;");
  expect(csp).toContain("script-src 'self';");
  expect(csp).not.toContain('img-src *');
});

test('phone Hero uses available height without clipping enlarged text or altering desktop motion', () => {
  act(() => root.render(<HeroSection />));
  const content = host.querySelector('.hero-content');
  expect(content.className).toContain('pt-32 pb-20 min-h-[100svh]');
  expect(content.querySelector('.hero-description').textContent).toBe(fr.hero.sub);
  expect(content.querySelector('.hero-actions a').textContent).toContain(fr.hero.cta_primary);
  expect(content.querySelectorAll('[data-testid="hero-spec-strip"] p')).toHaveLength(3);
  expect(content.querySelector('.hero-mobile-photo img').src).toContain('photo-1762314907955-b7c1e11a8782');
  const css = fs.readFileSync(path.join(__dirname, 'HeroSection.css'), 'utf8');
  expect(css).toContain('(max-height: 700px)');
  expect(css).toContain('env(safe-area-inset-bottom, 0px)');
  expect(css).not.toMatch(/(?:^|[;{]\s*)height:\s*100(?:s|d)?vh/m);
  expect(css).not.toContain('text-overflow: ellipsis');
  expect(host.querySelectorAll('.ty-hero-rise')).toHaveLength(4);
});

test('phone Hero aligns its intro under navigation and spends spare height around the photo, not above it', () => {
  const css = fs.readFileSync(path.join(__dirname, 'HeroSection.css'), 'utf8');
  expect(css).toContain('justify-content: flex-start');
  expect(css.match(/\.hero-content\s*\{[^}]*\}/g).every(rule => !rule.includes('justify-content: center'))).toBe(true);
  expect(css).toContain('padding-top: 5rem');
  expect(css).toContain('flex: 1 0 auto');
  expect(css.match(/height: var\(--hero-photo-height\)/g)).toHaveLength(2);
  act(() => root.render(<HeroSection />));
  const strip = host.querySelector('[data-testid="hero-spec-strip"]');
  expect(strip.className).not.toContain('absolute');
  expect(strip.previousElementSibling.className).toBe('hero-mobile-photo');
  expect(host.querySelectorAll('.hero-corner-accent[aria-hidden="true"]')).toHaveLength(2);
});

test('phone Hero keeps desktop glow layers hidden without changing photo sources, geometry rules or motion', () => {
  act(() => root.render(<HeroSection />));
  const expected = responsiveImageProps('https://images.unsplash.com/photo-1762314907955-b7c1e11a8782?auto=format&fit=crop&w=2200&q=88', [640, 960, 1440], '100vw', 76);
  const images = [...host.querySelectorAll('.hero-photo-frame img, .hero-mobile-photo img')];
  expect(images).toHaveLength(2);
  images.forEach(image => Object.entries(expected).forEach(([key, value]) => expect(image.getAttribute(key)).toBe(value)));
  expect(host.querySelector('.hero-mobile-photo').className).toBe('hero-mobile-photo');
  expect(host.querySelector('.hero-photo-frame').className).toBe('hero-photo-frame absolute inset-0 scale-[1.04]');
  expect(host.querySelector('.hero-side-glow').getAttribute('aria-hidden')).toBe('true');
  const css = fs.readFileSync(path.join(__dirname, 'HeroSection.css'), 'utf8');
  const phoneRules = css.slice(css.indexOf('@media (max-width: 767px) {'), css.indexOf('@media (max-width: 767px) and'));
  expect(phoneRules).toMatch(/\.hero-side-glow,[\s\S]*?\.hero-side-scrim,[\s\S]*?\.hero-floor-scrim\s*\{\s*display:\s*none/);
  expect(phoneRules).not.toMatch(/background:\s*linear-gradient|filter:|transform:|opacity:/);
  expect(css).toMatch(/\.hero-primary-cta\s*\{[^}]*box-shadow:\s*none;/);
  expect(host.querySelector('a').classList.contains('ty-btn-primary')).toBe(false);
  expect(phoneRules).toContain('object-position: 50% 76%');
  expect(phoneRules).toContain('mask-image: linear-gradient(transparent, #000 12%, #000 85%, transparent)');
  expect(phoneRules.match(/height: var\(--hero-photo-height\)/g)).toHaveLength(2);
  expect(host.querySelectorAll('.ty-hero-rise')).toHaveLength(4);
});

test('phone Hero has only one faint theme gradient on its background, never on the photo', () => {
  const css = fs.readFileSync(path.join(__dirname, 'HeroSection.css'), 'utf8');
  const phoneRules = css.slice(css.indexOf('@media (max-width: 767px) {'), css.indexOf('@media (max-width: 767px) and'));
  const background = phoneRules.match(/\[data-testid="hero-section"\]\s*\{([^}]+)\}/)?.[1];
  expect(background).toBeDefined();
  expect(background).toContain('background-image: radial-gradient(');
  expect(background.match(/(?:radial|linear)-gradient\(/g)).toHaveLength(1);
  expect(background).toContain('ellipse 115% 58% at 100% 18%');
  expect(background).toContain('rgba(225, 6, 0, 0.12) 0%');
  expect(background).toContain('rgba(118, 18, 24, 0.06) 42%');
  expect(background).toContain('rgba(5, 6, 8, 0) 72%');
  expect(background).toContain('background-repeat: no-repeat');
  expect(background).not.toMatch(/(?:^|[;{]\s*)(?:position|display|height|width|margin|padding|transform|filter|opacity|border)\s*:/m);
  expect(phoneRules.match(/background-image:\s*(?:radial|linear)-gradient/g)).toHaveLength(1);
  const photoRules = phoneRules.match(/\.hero-mobile-photo > img\s*\{([^}]+)\}/)?.[1];
  expect(photoRules).not.toMatch(/background|filter|opacity|transform/);
});
test('inspiration keeps its three cards and links without the redundant closing CTA or inline credit blocks', () => {
  act(() => root.render(<CommunitySection />));
  expect(host.querySelectorAll('[data-testid="community-card"]')).toHaveLength(3);
  expect(host.querySelector('.universe-disclaimer')).toBeNull();
  expect(host.querySelector('.home-photo-credits')).toBeNull();
  expect(host.querySelector('[data-testid="community-customize-cta"]')).toBeNull();
  expect(host.querySelector('.universe-footer')).toBeNull();
  expect(host.textContent).not.toContain('À VOUS D\'ÉCRIRE LA SUITE');
  expect(host.textContent).not.toContain('La prochaine transformation ? La vôtre.');
  expect([...host.querySelectorAll('.universe-card-link')].map(link => link.getAttribute('href'))).toEqual(['/customize', '/category/performance', '/customize']);
  expect(host.querySelectorAll('a')).toHaveLength(3);
  expect(host.querySelectorAll('img[loading="lazy"]')).toHaveLength(3);
  expect(host.querySelectorAll('a[rel="noopener noreferrer"]')).toHaveLength(0);
  expect([...host.querySelectorAll('img')].every(image => image.getAttribute('src').startsWith('/images/home/'))).toBe(true);
});
test('a failed inspiration image has a readable fallback instead of a broken image', () => {
  act(() => root.render(<CommunitySection />));
  act(() => host.querySelector('img').dispatchEvent(new Event('error')));
  expect(host.querySelector('[role="status"]').textContent).toContain(fr.home_photos.alts.culture);
  expect(host.querySelectorAll('img')).toHaveLength(2);
});
test('reduced motion disconnects the observer, leaves content visible, and cleans up on unmount', () => {
  let callback;
  const disconnect = jest.fn();
  window.IntersectionObserver = class { constructor(fn) { callback = fn; } observe() {} disconnect() { disconnect(); } };
  act(() => root.render(<CommunitySection />));
  act(() => callback([{ isIntersecting: true }]));
  expect(window.matchMedia).toHaveBeenCalledWith('(prefers-reduced-motion: reduce)');
  expect(disconnect).toHaveBeenCalledTimes(1);
  expect(host.querySelector('.universe-card').style.opacity).toBe('');
});
test.each([['brand', BrandDetail], ['category', CategoryPage]])('%s banner content stays in document flow on phones, absolute only on desktop', async (kind, Component) => {
  const item = { name: 'Multimédia et technologie', image: '/old.jpg', description: 'Une description suffisamment longue pour passer sur plusieurs lignes.' };
  Brands.get.mockResolvedValue(item); Categories.get.mockResolvedValue(item);
  await act(async () => root.render(<Component />));
  const content = host.querySelector('[data-testid="catalog-hero-content"]');
  expect(content.className).toContain('relative lg:absolute');
  expect(host.querySelector('main').className).toContain('pt-16 lg:pt-20');
  expect(host.querySelector('[data-testid="catalog-hero"]').className).not.toContain('aspect-[16/');
});
test('French and English new editorial copy have matching complete keys', () => {
  const keys = (value, prefix = '') => Object.entries(value).flatMap(([key, item]) => typeof item === 'object' ? keys(item, `${prefix}${key}.`) : [`${prefix}${key}`]);
  expect(keys(fr.community)).toEqual(keys(en.community));
  expect(keys(fr.home_photos)).toEqual(keys(en.home_photos));
  expect(fr.categories.title).toBe('Performance. Intérieur. Technologie.');
});

test('home brand cards keep their photographic design and backend routes, but use the selected local photos', async () => {
  const brands = ['bmw', 'mercedes-benz', 'audi', 'porsche', 'volkswagen', 'toyota'].map(slug => ({ slug, name: slug === 'volkswagen' ? 'Volkswagen' : slug, tagline: 'Équipements compatibles', image: `https://images.unsplash.com/photo-${slug}` }));
  Brands.list.mockResolvedValue(brands);
  await act(async () => root.render(<BrandsSection />));
  expect(host.querySelectorAll('img')).toHaveLength(6);
  expect([...host.querySelectorAll('img')].map(image => image.getAttribute('src'))).toEqual(brands.map(brand => HOME_BRAND_PHOTOS[brand.slug].src));
  expect(host.querySelector('.home-photo-credits')).toBeNull();
  expect([...host.querySelectorAll('img')].every(image => image.getAttribute('loading') === 'lazy' && image.className.includes('object-cover'))).toBe(true);
  expect([...host.querySelectorAll('[data-testid="brand-card"]')].map(link => link.getAttribute('href'))).toEqual(brands.map(brand => `/brands/${brand.slug}`));
  expect(host.textContent).toContain('Volkswagen');
  const css = fs.readFileSync(path.join(__dirname, 'HomeEditorial.css'), 'utf8');
  expect(css).not.toContain('.home-brand-card::before');
  expect(css).toContain('.home-brand-grid > * { min-width: 0; }');
  expect(css).toContain('box-sizing: border-box; padding: .75rem;');
});

test('a missing or failed brand image leaves its real name and navigation accessible', async () => {
  Brands.list.mockResolvedValue([{ slug: 'bmw', name: 'BMW', image: '/broken.jpg' }, { slug: 'other', name: 'Other' }]);
  await act(async () => root.render(<BrandsSection />));
  expect(host.querySelectorAll('img')).toHaveLength(1);
  act(() => host.querySelector('img').dispatchEvent(new Event('error')));
  expect(host.querySelector('img').hidden).toBe(true);
  expect(host.querySelector('h3').textContent).toBe('BMW');
  expect(host.querySelector('[data-testid="brand-card"]').getAttribute('href')).toBe('/brands/bmw');
});

test('final CTA is graphic-only and still opens the catalogue with its premium button', () => {
  act(() => root.render(<CtaSection />));
  expect(host.querySelectorAll('img')).toHaveLength(0);
  const cta = host.querySelector('[data-testid="prefooter-cta-button"]');
  expect(cta.getAttribute('href')).toBe('/shop');
  expect(cta.className).toContain('ty-btn-primary');
  expect(host.querySelector('.home-collection-cta-art').getAttribute('aria-hidden')).toBe('true');
});

test('editorial photo errors never prevent navigation and a changed source resets the error', () => {
  act(() => root.render(<HomeEditorialPhoto photo={HOME_PHOTOS.bmw} />));
  act(() => host.querySelector('img').dispatchEvent(new Event('error')));
  expect(host.querySelector('img')).toBeNull();
  expect(host.querySelector('[role="status"]').textContent).toContain(fr.home_photos.unavailable);
  act(() => root.render(<HomeEditorialPhoto photo={HOME_PHOTOS.cockpit} />));
  expect(host.querySelector('[role="status"]')).toBeNull();
  expect(host.querySelector('img').getAttribute('src')).toBe(HOME_PHOTOS.cockpit.src);
});

test('published homepage photos exist locally and have a provenance record, without changing the shared storytelling map', () => {
  for (const photo of Object.values(HOME_PHOTOS)) {
    expect(fs.existsSync(path.join(__dirname, '../../../public', photo.src))).toBe(true);
    expect(photo.width).toBeGreaterThanOrEqual(1023);
    expect(photo.height).toBeGreaterThan(0);
    expect(photo.source).toMatch(/^https:\/\/(?:www\.flickr\.com\/photos\/|www\.motor\.es\/|commons\.wikimedia\.org\/wiki\/File:|www\.reddit\.com\/r\/|www\.garaget\.org\/\?car=)/);
    expect(photo.source).not.toMatch(/unsplash|pexels/i);
    if (photo.rightsStatus === 'unverified') {
      expect(photo.licence).toBeNull();
      expect(photo.licenceUrl).toBeNull();
    } else {
      expect(photo.licenceUrl).toMatch(/^https:\/\/creativecommons\.org\//);
    }
  }
  const credits = fs.readFileSync(path.join(__dirname, '../../../public/images/home/CREDITS.md'), 'utf8');
  expect(credits).toContain('CC BY-SA 2.0');
  expect(credits).toContain('CC BY-SA 3.0');
  expect(credits).toContain('CC BY-SA 4.0');
  for (const photo of Object.values(HOME_PHOTOS)) {
    expect(credits).toContain(photo.src.split('/').pop());
    expect(credits).toContain(require('crypto').createHash('sha256').update(fs.readFileSync(path.join(__dirname, '../../../public', photo.src))).digest('hex'));
  }
});

test('selected three-quarter Mercedes remains confined to the brand card', async () => {
  const photo = HOME_BRAND_PHOTOS['mercedes-benz'];
  expect(photo).toBe(HOME_PHOTOS.mercedesBrand);
  expect(photo.src).toBe('/images/home/mercedes-s63-three-quarter-reddit.jpg');
  expect([photo.width, photo.height]).toEqual([6790, 3809]);
  expect(photo.author).toBe('u/V1p3rlucky');
  expect(photo.rightsStatus).toBe('unverified');
  expect(photo.licence).toBeNull();
  const bytes = fs.readFileSync(path.join(__dirname, '../../../public', photo.src));
  expect(require('crypto').createHash('sha256').update(bytes).digest('hex')).toBe('d8285ad94c124b6862b64a6efdfdb663192af36ddedf1d6c04460b41297c4c5f');
  Brands.list.mockResolvedValue([{ slug: 'mercedes-benz', name: 'Mercedes-Benz' }]);
  await act(async () => root.render(<><BrandsSection /><CommunitySection /></>));
  expect(host.querySelector('[data-testid="brand-card"]').getAttribute('href')).toBe('/brands/mercedes-benz');
  expect(host.querySelector('[data-testid="brand-card"] img').getAttribute('src')).toBe(photo.src);
  expect(host.querySelector('.universe-card img').getAttribute('src')).not.toBe(photo.src);
});

test('approved Universe replacements preserve the wheel, brand photos and shopping links', () => {
  act(() => root.render(<CommunitySection />));
  expect([...host.querySelectorAll('.universe-card img')].map(img => img.getAttribute('src'))).toEqual([
    HOME_PHOTOS.culture.src, HOME_PHOTOS.detail.src, HOME_PHOTOS.sport.src,
  ]);
  expect([...host.querySelectorAll('.universe-card-link')].map(link => link.getAttribute('href'))).toEqual(['/customize', '/category/performance', '/customize']);
  expect(HOME_BRAND_PHOTOS.bmw).toBe(HOME_PHOTOS.bmw);
  expect(HOME_BRAND_PHOTOS.porsche).toBe(HOME_PHOTOS.porscheBrand);
  expect(HOME_CATEGORY_PHOTOS.performance).toBe(HOME_PHOTOS.bmw);
  expect(HOME_PHOTOS.culture.src).not.toBe(HOME_PHOTOS.bmw.src);
  expect(HOME_PHOTOS.sport.src).not.toBe(HOME_PHOTOS.porsche.src);
  expect(fr.home_photos.alts.culture).toContain('BMW M4');
  expect(fr.home_photos.alts.sport).toContain('arrière de nuit');
});

test('silver GT3 Touring is used only for Porsche branding, keeping the night Universe photo', () => {
  const photo = HOME_BRAND_PHOTOS.porsche;
  expect(photo).toBe(HOME_PHOTOS.porscheBrand);
  expect(photo.src).toBe('/images/home/porsche-gt3-touring-silver-reddit.jpg');
  expect([photo.width, photo.height]).toEqual([1080, 1080]);
  expect(photo.rightsStatus).toBe('unverified');
  expect(photo.licence).toBeNull();
  const bytes = fs.readFileSync(path.join(__dirname, '../../../public', photo.src));
  expect(require('crypto').createHash('sha256').update(bytes).digest('hex')).toBe('19c40cd70b00f3e5c40df0c27dc499d8c88c36578a8e3878935b4f01abba1976');
  act(() => root.render(<CommunitySection />));
  expect(host.querySelectorAll('.universe-card img')[2].getAttribute('src')).toBe(HOME_PHOTOS.sport.src);
});

test('approved photos exclude CONCAVO, retain Porsche and use the existing HD cockpit and technology assets', () => {
  const replacements = {
    bmw: 'bmw-430i-black-reddit', mercedes: 'mercedes-amg-gtr-grey', audi: 'audi-s5-black-reddit',
    volkswagen: 'volkswagen-golf-r-anthracite-reddit', toyota: 'toyota-supra-levella-night',
    cockpit: 'technology-bmw-g81-hd', technology: 'technology-android-auto-hd', detail: 'detail-amg-red-caliper-reddit',
  };
  for (const [key, file] of Object.entries(replacements)) {
    expect(HOME_PHOTOS[key].src).toBe(`/images/home/${file}.jpg`);
    expect(JSON.stringify(HOME_PHOTOS[key])).not.toMatch(/concavo|unsplash|pexels/i);
    expect(fr.home_photos.alts[key]).not.toMatch(/concavo/i);
    expect(en.home_photos.alts[key]).not.toMatch(/concavo/i);
  }
  const preserved = {
    porsche: ['porsche-manthey', '1d32bd08e5eea412833f424f219aca5b687bd3740f6918a4142708e5b9e8ad62'],
    cockpit: ['technology-bmw-g81-hd', 'dc25facb7ba14e1ec1b12adfd3dfb24af64e98f5da82f003cc775427337ae71e'],
    technology: ['technology-android-auto-hd', 'b9646b8937a84b9726baed45a69db82eb80ffecef96150afb5cf06119c17300a'],
  };
  for (const [key, [file, hash]] of Object.entries(preserved)) {
    expect(HOME_PHOTOS[key].src).toBe(`/images/home/${file}.jpg`);
    expect(require('crypto').createHash('sha256').update(fs.readFileSync(path.join(__dirname, '../../../public', HOME_PHOTOS[key].src))).digest('hex')).toBe(hash);
  }
  expect(HOME_CATEGORY_PHOTOS.interior).toBe(HOME_PHOTOS.cockpit);
  expect(HOME_CATEGORY_PHOTOS.technology).toBe(HOME_PHOTOS.technology);
  expect(HOME_PHOTOS.cockpit.src).not.toBe(HOME_PHOTOS.technology.src);
  expect(HOME_PHOTOS.technology.author).toBe('Mavila2');
  expect(fr.home_photos.alts.technology).toContain('Android Auto');
  expect(en.home_photos.alts.technology).toContain('Android Auto');
  expect(fr.home_photos.alts.technology).not.toMatch(/CarPlay|sans fil/i);
});

test('approved Audi and Volkswagen use the Reddit originals while Toyota uses the earlier night proposal', async () => {
  const selected = {
    audi: ['audi-s5-black-reddit', 3264, 4928, '59d41113039214713e15b81e78cefa74f0f63ccac0f86ac87191e51b7b0a76ab'],
    volkswagen: ['volkswagen-golf-r-anthracite-reddit', 4000, 6000, 'f822257360b6edbd6373a791e2f3c8bba41952611a65f17e42ad11cddf12d762'],
    toyota: ['toyota-supra-levella-night', 1280, 854, '65465e60e1e3a6d4cef3d784f6ac282cce738f783b070ea5aaf345e5dc50f519'],
  };
  Brands.list.mockResolvedValue(Object.keys(selected).map(slug => ({ slug, name: slug })));
  await act(async () => root.render(<BrandsSection />));
  for (const [slug, [file, width, height, hash]] of Object.entries(selected)) {
    const photo = HOME_BRAND_PHOTOS[slug];
    expect(photo).toBe(HOME_PHOTOS[slug]);
    expect(photo.src).toBe(`/images/home/${file}.jpg`);
    expect([photo.width, photo.height]).toEqual([width, height]);
    expect(photo.rightsStatus).toBe('unverified');
    expect(photo.licence).toBeNull();
    expect(photo.licenceUrl).toBeNull();
    const bytes = fs.readFileSync(path.join(__dirname, '../../../public', photo.src));
    expect(require('crypto').createHash('sha256').update(bytes).digest('hex')).toBe(hash);
    const card = host.querySelector(`a[href="/brands/${slug}"]`);
    expect(card.querySelector('img').getAttribute('src')).toBe(photo.src);
    expect(card.querySelector('img').alt).toBe(fr.home_photos.alts[slug]);
  }
  expect(HOME_PHOTOS.toyota.source).toBe('https://www.garaget.org/?car=426889&image=4015280');
  expect(HOME_PHOTOS.toyota.src).not.toContain('reddit-toyota');
  expect(fr.home_photos.alts.audi).toContain('S5 Sportback');
  expect(fr.home_photos.alts.volkswagen).toContain('Golf VII R anthracite');
  expect(fr.home_photos.alts.toyota).toContain('de nuit');
});

test('removed photo credits have no footer link or public page, and the old URL redirects home', async () => {
  const app = fs.readFileSync(path.join(__dirname, '../../App.js'), 'utf8');
  expect(app).toContain('<Route path="/legal/photo-credits" element={<Navigate to="/" replace />} />');
  expect(app).not.toContain("import('@/pages/PhotoCredits')");
  expect(fs.existsSync(path.join(__dirname, '../../pages/PhotoCredits.jsx'))).toBe(false);
  const footer = fs.readFileSync(path.join(__dirname, '../layout/Footer.jsx'), 'utf8');
  expect(footer).not.toContain('photo-credits');
  expect(footer).not.toContain('home_photos.footer_link');
  const photos = fs.readFileSync(path.join(__dirname, 'HomeEditorialPhoto.jsx'), 'utf8');
  expect(photos).not.toContain('HomePhotoCredits');
  expect(photos).not.toContain('photo.source');
  expect(photos).not.toContain('licenceUrl');
  Brands.list.mockResolvedValue(['bmw', 'mercedes-benz', 'audi', 'porsche', 'volkswagen', 'toyota'].map(slug => ({ slug, name: slug })));
  Categories.list.mockResolvedValue(['exterior', 'interior', 'multimedia-technology'].map(slug => ({ slug })));
  await act(async () => root.render(<><BrandsSection /><CategoriesSection /><CommunitySection /></>));
  expect(host.querySelectorAll('img')).toHaveLength(12);
  expect(host.querySelector('details, .home-photo-credits, .home-photo-note, .universe-disclaimer, .universe-credits')).toBeNull();
  expect(host.querySelector('a[href^="http"]')).toBeNull();
  for (const photo of Object.values(HOME_PHOTOS)) {
    expect(host.textContent).not.toContain(photo.title);
    expect(host.querySelector(`a[href="${photo.source}"]`)).toBeNull();
  }
});

test('approved Reddit originals replace only the shared BMW/Performance and AMG detail photos without inventing reuse rights', () => {
  const selected = {
    bmw: [2591, 3317, '5766d6d410e9168d20395b91f95317618ab0187dcd8523b643ec584fe3e848cc'],
    detail: [2541, 2737, 'bfb1252aad9cb7a151a53d0c5d3616cd33735c4a47fd995defec0bb6620712ea'],
  };
  for (const [key, [width, height, hash]] of Object.entries(selected)) {
    const photo = HOME_PHOTOS[key];
    const bytes = fs.readFileSync(path.join(__dirname, '../../../public', photo.src));
    expect(require('crypto').createHash('sha256').update(bytes).digest('hex')).toBe(hash);
    expect(photo.width).toBe(width);
    expect(photo.height).toBe(height);
    expect(bytes.length).toBeLessThan(1000000);
    expect(photo.rightsStatus).toBe('unverified');
    expect(photo.licence).toBeNull();
    expect(photo.licenceUrl).toBeNull();
  }
  expect(HOME_BRAND_PHOTOS.bmw).toBe(HOME_PHOTOS.bmw);
  expect(HOME_CATEGORY_PHOTOS.performance).toBe(HOME_PHOTOS.bmw);
  expect(HOME_PHOTOS.bmw.author).toBe('u/knrdv');
  expect(HOME_PHOTOS.detail.author).toBeNull();
  expect(fr.home_photos.alts.bmw).toContain('430i noire');
  expect(fr.home_photos.alts.detail).toContain('étrier AMG rouge');
});

test('mobile inspiration selection enlarges only one card, toggles off, and never changes CTA destinations', () => {
  act(() => root.render(<CommunitySection />));
  const cards = [...host.querySelectorAll('[data-testid="community-card"]')];
  expect(host.querySelector('.universe-grid').hasAttribute('data-lenis-prevent')).toBe(true);
  expect(host.querySelector('.universe-grid').tabIndex).toBe(0);
  const buttons = [...host.querySelectorAll('.universe-select')];
  cards.forEach(card => { card.scrollIntoView = jest.fn(); });
  const destinations = cards.map(card => card.querySelector('a').getAttribute('href'));
  expect(buttons.every(button => button.type === 'button' && button.getAttribute('aria-pressed') === 'false')).toBe(true);
  act(() => buttons[0].click());
  expect(cards[0].classList.contains('is-selected')).toBe(true);
  expect(buttons[0].getAttribute('aria-pressed')).toBe('true');
  expect(buttons[0].getAttribute('aria-label')).toContain('Réduire');
  expect(cards[0].scrollIntoView).toHaveBeenCalledWith({ block: 'nearest', inline: 'center', behavior: 'auto' });
  window.matchMedia = jest.fn(() => ({ matches: false }));
  act(() => buttons[1].click());
  expect(cards[1].scrollIntoView).toHaveBeenCalledWith({ block: 'nearest', inline: 'center', behavior: 'smooth' });
  expect(host.querySelectorAll('.is-selected')).toHaveLength(1);
  expect(cards[1].classList.contains('is-selected')).toBe(true);
  act(() => buttons[1].click());
  expect(host.querySelectorAll('.is-selected')).toHaveLength(0);
  expect(cards.map(card => card.querySelector('a').getAttribute('href'))).toEqual(destinations);
});

test('mobile inspiration has a native horizontal rail, compact cards, focus and reduced-motion support; desktop keeps its grid', () => {
  const css = fs.readFileSync(path.join(__dirname, 'CommunitySection.css'), 'utf8');
  const mobile = css.slice(css.indexOf('@media (max-width: 767px)'));
  expect(css).toContain('grid-template-columns: repeat(2, minmax(0, 1fr))');
  expect(mobile).toContain('overflow-x: auto');
  expect(mobile).toContain('scroll-snap-type: x proximity');
  expect(mobile).toContain('flex: 0 0 min(78vw, 19rem)');
  expect(mobile).toContain('transform: scale(1.035)');
  expect(mobile).toContain('.universe-select:focus-visible');
  expect(css).toContain('@media (prefers-reduced-motion: reduce)');
  expect(css).toContain('.universe-card { transition: none; }');
});

test('inspiration fills desktop and mobile frames while retaining compact mobile cards', () => {
  const css = fs.readFileSync(path.join(__dirname, 'CommunitySection.css'), 'utf8');
  const mobile = css.slice(css.indexOf('@media (max-width: 767px)'), css.indexOf('@media (prefers-reduced-motion'));
  const desktop = css.slice(0, css.indexOf('@media (max-width: 767px)'));
  expect(mobile).toContain('align-items: flex-start');
  expect(mobile).toContain('flex: 0 0 auto');
  expect(mobile).toContain('.universe-card-link { margin-top: .65rem; padding-top: 0; }');
  expect(mobile).not.toContain('margin-top: auto');
  expect(mobile).toContain('.universe-image-frame .universe-photo img { object-fit: cover; object-position: 50% 50%; }');
  expect(mobile).toContain('object-position: 50% 70%');
  expect(desktop).not.toContain('object-fit: contain');
  expect(desktop).toContain('.universe-image-frame .universe-photo img { width: 100%; height: 100%; object-fit: cover; object-position: 50% 50%; }');
  expect(desktop).toContain('.universe-card[data-project="gathering"] .universe-photo img { object-position: 50% 70%; }');
  act(() => root.render(<CommunitySection />));
  expect([...host.querySelectorAll('[data-testid="community-card"]')].map(card => card.dataset.project)).toEqual(['gathering', 'detail', 'silhouette']);
});
