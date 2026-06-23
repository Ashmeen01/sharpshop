import { MasterNavbar } from '@/components/layout/MasterNavbar';
import { TopHeader } from '@/components/layout/TopHeader';
import { Footer } from '@/components/layout/Footer';
import { HeroSection } from '@/components/home/HeroSection';
import { FeaturedProducts } from '@/components/products/FeaturedProducts';
import { FeaturedVendors } from '@/components/home/FeaturedVendors';
import { CTASection } from '@/components/home/CTASection';
import { SEO } from '@/components/seo/SEO';

const Index = () => {
  return (
    <div className="min-h-screen flex flex-col">
      <SEO 
        title="Starnoor | Sell Online, Buy Smart" 
        canonicalUrl="/"
      description='Starnoor - Your trusted marketplace for quality products from verified sellers. Create your shop and start selling today.'
      />
      <TopHeader />
      <MasterNavbar />
      <main className="flex-1">
        <HeroSection />
        <FeaturedProducts />
        <FeaturedVendors />
        <CTASection />
      </main>
      <Footer />
    </div>
  );
};

export default Index;
