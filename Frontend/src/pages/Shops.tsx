import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Star, ExternalLink, Search } from 'lucide-react';
import { MasterNavbar } from '@/components/layout/MasterNavbar';
import { Footer } from '@/components/layout/Footer';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { apiCall } from '@/lib/api';
import { SEO } from '@/components/seo/SEO';

interface Vendor {
  id: string | number;
  name: string;
  slug: string;
  description: string;
  logo: string | null;
  rating: number;
  products_count: number;
  is_premium: boolean;
  category?: string;
}

export default function Shops() {
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const fetchVendors = async () => {
      try {
        const data = await apiCall('/vendors/shops/public/', 'GET');
        setVendors(data);
      } catch (err) {
        console.error("Failed to fetch shops:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchVendors();
  }, []);

  const filteredVendors = vendors.filter(vendor =>
    vendor.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    vendor.description?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="min-h-screen flex flex-col">
      <SEO 
        title="Verified Shops & Brands | Starnoor"
        description="Discover top-rated and verified shops on Starnoor. Browse through thousands of products from reliable sellers and top brands."
        canonicalUrl="/shops"
      />
      <MasterNavbar />
      <main className="flex-1 bg-secondary/20">
        <div className="container-main py-4">
          <div className="text-center mb-6">
            <h1 className="text-3xl font-bold mb-1">Browse Shops</h1>
          </div>

          <div className="max-w-md mx-auto mb-8">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Search shops..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 h-10 shadow-sm"
              />
            </div>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-20">
               <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
            </div>
          ) : (
            <>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {filteredVendors.map(vendor => (
                  <Link
                    key={vendor.id}
                    to={`/shop/${vendor.slug}`}
                    className="group block rounded-xl overflow-hidden bg-card border border-border hover:border-primary/50 transition-all hover:shadow-lg"
                  >
                    <div className="relative h-36 overflow-hidden bg-muted">
                      {vendor.logo ? (
                        <img
                          src={vendor.logo}
                          alt={vendor.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-primary/5">
                           <span className="text-primary/20 font-black text-5xl italic">{vendor.name[0]}</span>
                        </div>
                      )}
                      <Badge className="absolute top-2 right-2 bg-primary">Verified</Badge>
                      {vendor.category && (
                        <div className="absolute top-2 left-2">
                          <Badge variant="secondary">{vendor.category}</Badge>
                        </div>
                      )}
                    </div>
                    <div className="p-4">
                      <div className="flex items-start justify-between mb-2">
                        <h3 className="font-semibold group-hover:text-primary transition-colors line-clamp-1">
                          {vendor.name}
                        </h3>
                        <ExternalLink className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                      </div>
                      <p className="text-sm text-muted-foreground mb-3 line-clamp-2 min-h-[40px]">
                        {vendor.description || 'No description available'}
                      </p>
                      <div className="flex items-center justify-between text-sm">
                        <div className="flex items-center gap-1">
                          <Star className="h-4 w-4 fill-warning text-warning" />
                          <span className="font-medium">{vendor.rating}</span>
                        </div>
                        <span className="text-muted-foreground">{vendor.products_count} products</span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>

              {filteredVendors.length === 0 && (
                <div className="text-center py-12">
                  <p className="text-muted-foreground">No shops found matching your search.</p>
                </div>
              )}
            </>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}
