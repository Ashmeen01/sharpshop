import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Star, ExternalLink } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { apiCall } from '@/lib/api';

interface Vendor {
  id: string | number;
  name: string;
  slug: string;
  description: string;
  logo: string | null;
  rating: number;
  products_count: number;
  is_premium: boolean;
}

export function FeaturedVendors() {
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchVendors = async () => {
      try {
        const data = await apiCall('/vendors/shops/public/', 'GET');
        setVendors(data);
      } catch (err) {
        console.error("Failed to fetch featured vendors:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchVendors();
  }, []);

  if (loading) {
    return (
      <section className="py-12">
        <div className="container-main">
          <div className="h-48 flex items-center justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          </div>
        </div>
      </section>
    );
  }

  if (vendors.length === 0) {
    return null; // Or show a friendly "No shops yet" message
  }

  return (
    <section className="py-12">
      <div className="container-main">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-2xl font-medium mb-1">Featured Shops</h2>
          </div>
          <Link to="/shops" className="text-primary hover:underline text-sm font-medium">
            View All Shops →
          </Link>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-6">
          {[...vendors].sort((a, b) => b.rating - a.rating).slice(0, 5).map(vendor => (
            <Link
              key={vendor.id}
              to={`/shop/${vendor.slug}`}
              className="group block rounded-xl overflow-hidden bg-card border border-border hover:border-primary/50 transition-all hover:shadow-lg"
            >
              <div className="relative h-32 overflow-hidden bg-muted">
                {vendor.logo ? (
                  <img
                    src={vendor.logo}
                    alt={vendor.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-primary/5">
                     <span className="text-primary/20 font-medium text-4xl italic">{vendor.name[0]}</span>
                  </div>
                )}
                {vendor.is_premium && (
                  <Badge className="absolute top-2 right-2 bg-primary">Premium</Badge>
                )}
              </div>
              <div className="p-4">
                <div className="flex items-start justify-between mb-2">
                  <h3 className="font-medium group-hover:text-primary transition-colors line-clamp-1">
                    {vendor.name}
                  </h3>
                  <ExternalLink className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
                <p className="text-sm text-muted-foreground mb-3 line-clamp-1">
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
        <div className="mt-8 flex justify-center">
          <Link to="/shops" className="inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 border border-input bg-transparent shadow-sm hover:bg-accent hover:text-accent-foreground h-9 px-8 py-2">
            View More
          </Link>
        </div>
      </div>
    </section>
  );
}
