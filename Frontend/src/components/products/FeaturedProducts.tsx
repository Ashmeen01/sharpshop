import { useState, useEffect } from 'react';
import { ProductCard } from './ProductCard';
import { apiCall } from '@/lib/api';
import { Skeleton } from '@/components/ui/skeleton';

interface Product {
  id: number;
  name: string;
  price: string;
  image: string;
  images: (string | { image: string })[];
  vendor_id: string;
  vendor_name: string;
  quantity?: number;
  discount?: number;
  rating?: number;
  reviews_count?: number;
  slug?: string;
}

export function FeaturedProducts() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [visibleCount, setVisibleCount] = useState(15);

  const fetchProducts = async () => {
    setLoading(true);
    setError(false);
    try {
      const data = await apiCall('/marketplace/products/public/', 'GET');
      setProducts(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Failed to fetch featured products:', error);
      setError(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  if (loading) {
    return (
      <section className="py-6">
        <div className="container-main">
          <h2 className="text-2xl font-bold mb-8">Featured Products</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 md:gap-6">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="space-y-3">
                <Skeleton className="aspect-square w-full rounded-xl" />
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section className="py-6">
        <div className="container-main">
          <div className="text-center py-12 rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50">
            <p className="text-sm font-bold text-slate-400 mb-3">Could not load products</p>
            <button
              onClick={fetchProducts}
              className="text-xs font-black uppercase tracking-widest text-primary border border-primary/30 rounded-full px-6 py-2 hover:bg-primary hover:text-white transition-all"
            >
              Retry
            </button>
          </div>
        </div>
      </section>
    );
  }

  if (products.length === 0) {
    return null; // No products in marketplace yet
  }

  return (
    <section className="py-6">
      <div className="container-main">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-2xl font-bold mb-1">Featured Products</h2>
            <p className="text-xs text-muted-foreground uppercase font-black tracking-widest">Handpicked from our premium vendors</p>
          </div>
          <a href="/category/all" className="text-primary hover:underline text-sm font-bold">
            View All →
          </a>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 md:gap-6">
          {products.slice(0, visibleCount).map(product => (
            <ProductCard 
              key={product.id} 
              id={product.id.toString()}
              slug={product.slug}
              name={product.name}
              price={parseFloat(product.price)}
              image={product.image}
              previewImages={product.images ? product.images.map(img => typeof img === 'string' ? img : img.image) : []}
              vendorId={product.vendor_id.toString()}
              vendorName={product.vendor_name}
              isPremium={true} 
              quantity={product.quantity}
              discount={product.discount}
              rating={product.rating}
              reviewsCount={product.reviews_count}
            />
          ))}
        </div>
        <div className="mt-8 flex justify-center">
          {visibleCount < products.length ? (
            <button 
              onClick={() => setVisibleCount(prev => prev + 15)}
              className="inline-flex items-center justify-center rounded-full text-sm font-bold transition-all border-2 border-primary text-primary hover:bg-primary hover:text-white h-10 px-8"
            >
              Show More
            </button>
          ) : (
            <a href="/category/all" className="inline-flex items-center justify-center rounded-full text-sm font-bold transition-all border-2 border-primary text-primary hover:bg-primary hover:text-white h-10 px-8">
              Explore Marketplace
            </a>
          )}
        </div>
      </div>
    </section>
  );
}
