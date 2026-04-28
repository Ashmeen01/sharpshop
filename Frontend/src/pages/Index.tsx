import { MasterNavbar } from '@/components/layout/MasterNavbar';
import { TopHeader } from '@/components/layout/TopHeader';
import { Footer } from '@/components/layout/Footer';
import { HeroSection } from '@/components/home/HeroSection';
import { FeaturedProducts } from '@/components/products/FeaturedProducts';
import { FeaturedVendors } from '@/components/home/FeaturedVendors';
import { CTASection } from '@/components/home/CTASection';

const Index = () => {
  return (
    <div className="min-h-screen flex flex-col">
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
