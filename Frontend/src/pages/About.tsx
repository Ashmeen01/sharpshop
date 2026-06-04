import { MasterNavbar } from '@/components/layout/MasterNavbar';
import { Footer } from '@/components/layout/Footer';
import { Button } from '@/components/ui/button';
import { ShieldCheck, Award, Zap, Users, ShoppingBag, Heart } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function About() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 transition-colors duration-300">
      <MasterNavbar />
      
      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative py-24 overflow-hidden bg-gradient-to-br from-primary/10 via-[#A2CFFC]/10 to-transparent">
          <div className="absolute inset-0 z-0 bg-[radial-gradient(ellipse_at_top_right,rgba(162,207,252,0.2),transparent_50%)]" />
          <div className="container-main relative z-10 text-center max-w-4xl space-y-6">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold uppercase tracking-wider bg-primary/10 text-primary animate-pulse">
              Our Journey
            </span>
            <h1 className="text-4xl sm:text-6xl font-black tracking-tight text-slate-900 dark:text-white leading-tight">
              Empowering local commerce through <span className="bg-gradient-to-r from-primary to-blue-600 bg-clip-text text-transparent">Verified Sellers</span>
            </h1>
            <p className="text-lg sm:text-xl text-slate-600 dark:text-slate-300 font-medium leading-relaxed max-w-2xl mx-auto">
              SharpShop is a secure, premium multi-vendor ecosystem that connects passionate merchants with valued customers, ensuring a seamless shopping experience for everyone.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-4 pt-4">
              <Link to="/signup">
                <Button size="lg" className="rounded-full font-bold px-8 shadow-lg hover:shadow-primary/25 transition-all">
                  Start Selling
                </Button>
              </Link>
              <Link to="/shops">
                <Button size="lg" variant="outline" className="rounded-full font-bold px-8 border-border bg-white/50 backdrop-blur-md">
                  Browse Shops
                </Button>
              </Link>
            </div>
          </div>
        </section>

        {/* Vision & Values */}
        <section className="py-20 bg-white dark:bg-slate-900 transition-colors duration-300">
          <div className="container-main">
            <div className="grid md:grid-cols-2 gap-12 items-center">
              <div className="space-y-6">
                <h2 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                  Our Mission & Vision
                </h2>
                <p className="text-slate-600 dark:text-slate-300 font-medium leading-relaxed">
                  At SharpShop, we believe that trust is the cornerstone of commerce. We aim to revolutionize local retail by giving independent vendors a premium space to brand themselves, reach wider audiences, and engage in modern digital payments.
                </p>
                <div className="space-y-4">
                  <div className="flex gap-4">
                    <div className="p-3 rounded-2xl bg-primary/10 text-primary h-fit">
                      <ShieldCheck className="h-6 w-6" />
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-800 dark:text-slate-100">100% Verified Sellers</h4>
                      <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">We meticulously vet every seller on our platform to prevent fraud and maintain product quality.</p>
                    </div>
                  </div>
                  <div className="flex gap-4">
                    <div className="p-3 rounded-2xl bg-primary/10 text-primary h-fit">
                      <Zap className="h-6 w-6" />
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-800 dark:text-slate-100">Instant Payments & Escrow</h4>
                      <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Transactions are secured via top payment gateways, providing fast checkouts and customer peace of mind.</p>
                    </div>
                  </div>
                </div>
              </div>
              <div className="relative">
                <div className="aspect-video w-full rounded-3xl bg-gradient-to-br from-primary to-[#A2CFFC] flex items-center justify-center p-8 shadow-2xl relative overflow-hidden group">
                  <div className="absolute inset-0 bg-black/10 group-hover:bg-transparent transition-all duration-300" />
                  <ShoppingBag className="h-24 w-24 text-white drop-shadow-lg" />
                  <div className="absolute bottom-6 left-6 text-white space-y-1">
                    <p className="text-xs uppercase tracking-widest font-semibold opacity-85">Created for Merchants</p>
                    <p className="text-lg font-bold">Secure Local Multi-Vendor Platform</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Stats / Why Us */}
        <section className="py-20 bg-slate-50 dark:bg-slate-950 transition-colors duration-300">
          <div className="container-main">
            <div className="text-center max-w-2xl mx-auto mb-16 space-y-2">
              <h2 className="text-3xl font-extrabold tracking-tight">Why Choose SharpShop?</h2>
              <p className="text-muted-foreground font-medium">Built with clean aesthetics, secure technology, and optimized seller support.</p>
            </div>
            
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-8">
              <div className="p-8 rounded-3xl border border-border/50 bg-white dark:bg-slate-900 shadow-sm hover:shadow-md transition-all space-y-4">
                <div className="p-3 rounded-xl bg-orange-100 dark:bg-orange-950/30 text-orange-600 dark:text-orange-400 w-fit">
                  <Award className="h-6 w-6" />
                </div>
                <h3 className="font-bold text-lg">Premium Experience</h3>
                <p className="text-sm text-slate-500 dark:text-slate-400 font-medium">Enjoy custom-branded sub-shops tailored specifically for each merchant, complete with direct support channels.</p>
              </div>

              <div className="p-8 rounded-3xl border border-border/50 bg-white dark:bg-slate-900 shadow-sm hover:shadow-md transition-all space-y-4">
                <div className="p-3 rounded-xl bg-green-100 dark:bg-green-950/30 text-green-600 dark:text-green-400 w-fit">
                  <Users className="h-6 w-6" />
                </div>
                <h3 className="font-bold text-lg">Interactive Community</h3>
                <p className="text-sm text-slate-500 dark:text-slate-400 font-medium">Reach customers via instant WhatsApp checkouts and direct links, bringing retail closer to social commerce.</p>
              </div>

              <div className="p-8 rounded-3xl border border-border/50 bg-white dark:bg-slate-900 shadow-sm hover:shadow-md transition-all space-y-4">
                <div className="p-3 rounded-xl bg-blue-100 dark:bg-blue-950/30 text-blue-600 dark:text-blue-400 w-fit">
                  <Heart className="h-6 w-6" />
                </div>
                <h3 className="font-bold text-lg">Dedicated Support</h3>
                <p className="text-sm text-slate-500 dark:text-slate-400 font-medium">We stand by our clients and vendors, offering robust help guides, swift dispute resolution, and clear policies.</p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
