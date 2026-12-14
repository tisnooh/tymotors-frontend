import React from 'react';
import '@/App.css';
import '@/lib/i18n';
import { BrowserRouter, Link, Navigate, Outlet, Routes, Route } from 'react-router-dom';
import { Toaster } from 'sonner';
import { AppProvider } from '@/contexts/AppContext';
import { AuthProvider } from '@/contexts/AuthContext';
import { SmoothScrollProvider } from '@/components/layout/SmoothScrollProvider';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { MobileMenu } from '@/components/layout/MobileMenu';
import { SearchOverlay } from '@/components/layout/SearchOverlay';
import { Loader } from '@/components/layout/Loader';
import { SeoManager } from '@/components/layout/SeoManager';
import CookieConsent from '@/components/layout/CookieConsent';
import ComingSoon from '@/pages/ComingSoon';

// Set to false when the storefront is ready to reopen.
const STOREFRONT_COMING_SOON = true;
const Home = React.lazy(() => import('@/pages/Home'));
const Shop = React.lazy(() => import('@/pages/Shop'));
const CategoryPage = React.lazy(() => import('@/pages/CategoryPage'));
const ProductDetail = React.lazy(() => import('@/pages/ProductDetail'));
const BrandsIndex = React.lazy(() => import('@/pages/BrandsIndex'));
const BrandDetail = React.lazy(() => import('@/pages/BrandDetail'));
const Customize = React.lazy(() => import('@/pages/Customize'));
const Cart = React.lazy(() => import('@/pages/Cart'));
const Wishlist = React.lazy(() => import('@/pages/Wishlist'));
const OrderSuccess = React.lazy(() => import('@/pages/OrderSuccess'));
const NotFound = React.lazy(() => import('@/pages/NotFound'));
const AuthPage = React.lazy(() => import('@/pages/AuthPage'));
const ResetPassword = React.lazy(() => import('@/pages/ResetPassword'));
const AuthConfirm = React.lazy(() => import('@/pages/AuthConfirm'));
const NewsletterAction = React.lazy(() => import('@/pages/NewsletterAction'));
const Account = React.lazy(() => import('@/pages/Account'));
const AdminApp = React.lazy(() => import('@/admin/AdminApp'));
const supportPage = (name) => React.lazy(() => import('@/pages/SupportPages').then((module) => ({ default: module[name] })));
const ContactPage = supportPage('ContactPage');
const ShippingPage = supportPage('ShippingPage');
const legalPage = name => React.lazy(() => import('@/pages/LegalPages').then(module => ({ default: module[name] })));
const ReturnsPage = legalPage('WithdrawalPage');
const FAQPage = supportPage('FAQPage');
const TrackPage = supportPage('TrackPage');
const PrivacyPage = legalPage('PrivacyPage');
const TermsPage = legalPage('TermsPage');
const MentionsPage = legalPage('MentionsPage');
const CookiesPage = React.lazy(() => import('@/pages/CookiePolicy'));

const TOASTER_STYLE = {
  background: 'rgba(10,11,14,0.95)',
  color: '#F2F4F7',
  border: '1px solid #232B3A',
  fontFamily: 'Inter, ui-sans-serif',
};

const TOAST_OPTIONS = { style: TOASTER_STYLE };

// Account/security and email actions remain available while purchases are closed.
// Do not mount the store provider or its navigation for these utility pages.
function MaintenanceLayout() {
  React.useEffect(() => {
    document.title = 'TYMotors — Espace client';
    let robots = document.querySelector('meta[name="robots"]');
    if (!robots) {
      robots = document.createElement('meta');
      robots.name = 'robots';
      document.head.appendChild(robots);
    }
    robots.content = 'noindex, nofollow';
  }, []);
  return <div className="App relative min-h-screen bg-[#050608]">
    <header className="absolute inset-x-0 top-0 border-b border-[#232B3A]">
      <div className="ty-container flex h-24 items-center justify-between gap-5">
        <Link to="/" aria-label="TYMotors — accueil"><img src="/tymotors-logo.png" alt="TYMotors" width="193" height="31" /></Link>
        <Link to="/" className="text-sm text-ty-textMid hover:text-white">Accueil</Link>
      </div>
    </header>
    <Outlet />
  </div>;
}

function MaintenanceRoutes() {
  return <React.Suspense fallback={<div className="min-h-screen bg-[#050608]" aria-label="Chargement" />}>
    <Routes>
      <Route element={<MaintenanceLayout />}>
        <Route path="/auth" element={<AuthPage />} />
        <Route path="/forgot-password" element={<Navigate to="/auth?mode=forgot" replace />} />
        <Route path="/auth/confirm" element={<AuthConfirm />} />
        <Route path="/auth/reset" element={<ResetPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/newsletter/confirm" element={<NewsletterAction action="confirm" />} />
        <Route path="/newsletter/unsubscribe" element={<NewsletterAction action="unsubscribe" />} />
        <Route path="/account" element={<Account />} />
        <Route path="/account/orders/:orderId" element={<Account />} />
        <Route path="/support/track" element={<TrackPage />} />
        <Route path="/support/contact" element={<ContactPage />} />
        <Route path="/support/returns" element={<ReturnsPage />} />
        <Route path="/legal/withdrawal" element={<ReturnsPage />} />
        <Route path="/legal/privacy" element={<PrivacyPage />} />
        <Route path="/legal/terms" element={<TermsPage />} />
        <Route path="/legal/mentions" element={<MentionsPage />} />
        <Route path="/legal/cookies" element={<CookiesPage />} />
      </Route>
      <Route path="*" element={<ComingSoon />} />
    </Routes>
  </React.Suspense>;
}

function Shell() {
  const [ready, setReady] = React.useState(() => {
    try {
      return sessionStorage.getItem('ty_intro_logo_v2') === '1';
    } catch {
      return false;
    }
  });
  const handleDone = React.useCallback(() => {
    try {
      sessionStorage.setItem('ty_intro_logo_v2', '1');
    } catch {
      // Keep the intro dismissible when private browsers deny session storage.
    }
    setReady(true);
  }, []);
  const showLoader = !ready;

  return (
    <div className="App relative">
      <SeoManager />
      {showLoader && <Loader onDone={handleDone} />}
      <React.Suspense fallback={<div className="min-h-screen bg-[#050608]" aria-label="Chargement" />}>
        <Routes>
        {/* Routes publiques */}
        <Route path="*" element={
          <>
            <Navbar />
            <MobileMenu />
            <SearchOverlay />
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/shop" element={<Shop />} />
              <Route path="/category/:slug" element={<CategoryPage />} />
              <Route path="/product/:slug" element={<ProductDetail />} />
              <Route path="/brands" element={<BrandsIndex />} />
              <Route path="/brands/:slug" element={<BrandDetail />} />
              <Route path="/customize" element={<Customize />} />
              <Route path="/cart" element={<Cart />} />
              <Route path="/wishlist" element={<Wishlist />} />
              <Route path="/order-success" element={<OrderSuccess />} />
              <Route path="/auth" element={<AuthPage />} />
              <Route path="/forgot-password" element={<Navigate to="/auth?mode=forgot" replace />} />
              <Route path="/auth/reset" element={<ResetPassword />} />
              <Route path="/reset-password" element={<ResetPassword />} />
              <Route path="/auth/confirm" element={<AuthConfirm />} />
              <Route path="/newsletter/confirm" element={<NewsletterAction action="confirm" />} />
              <Route path="/newsletter/unsubscribe" element={<NewsletterAction action="unsubscribe" />} />
              <Route path="/account" element={<Account />} />
              <Route path="/account/orders/:orderId" element={<Account />} />
              {/* Support */}
              <Route path="/support/contact" element={<ContactPage />} />
              <Route path="/support/shipping" element={<ShippingPage />} />
              <Route path="/support/returns" element={<ReturnsPage />} />
              <Route path="/support/faq" element={<FAQPage />} />
              <Route path="/support/track" element={<TrackPage />} />
              {/* Légal */}
              <Route path="/legal/privacy" element={<PrivacyPage />} />
              <Route path="/legal/terms" element={<TermsPage />} />
              <Route path="/legal/cookies" element={<CookiesPage />} />
              <Route path="/legal/photo-credits" element={<Navigate to="/" replace />} />
              <Route path="/legal/mentions" element={<MentionsPage />} />
              <Route path="/legal/withdrawal" element={<ReturnsPage />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
            <Footer />
            <CookieConsent />
          </>
        } />
        </Routes>
      </React.Suspense>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <React.Suspense fallback={<div className="min-h-screen bg-[#050608]" aria-label="Chargement" />}>
        <Routes>
        <Route path="/admin/*" element={<AdminApp />} />
        <Route path="*" element={STOREFRONT_COMING_SOON ? <MaintenanceRoutes /> : <AppProvider>
          <SmoothScrollProvider>
            <Shell />
          </SmoothScrollProvider>
        </AppProvider>} />
        </Routes>
        </React.Suspense>
        <Toaster theme="dark" position="bottom-right" toastOptions={TOAST_OPTIONS} />
      </AuthProvider>
    </BrowserRouter>
  );
}
