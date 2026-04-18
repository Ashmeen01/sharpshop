import { useState, useEffect } from 'react';
import { ProductCard } from './ProductCard';
import { apiCall } from '@/lib/api';
import { Skeleton } from '@/components/ui/skeleton';

export function FeaturedProducts() {
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const data = await apiCall('/marketplace/products/public/', 'GET');
        setProducts(data);
      } catch (error) {
        console.error('Failed to fetch featured products:', error);
      } finally {
        setLoading(false);
      }
    };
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

  if (products.length === 0) {
    return null; // Don't show section if empty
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
          {products.slice(0, 10).map(product => (
            <ProductCard 
              key={product.id} 
              id={product.id}
              name={product.name}
              price={parseFloat(product.price)}
              image={product.image}
              previewImages={product.images}
              vendorId={product.vendor_id}
              vendorName={product.vendor_name}
              isPremium={true} // Since it's on Master Shop
            />
          ))}
        </div>
        <div className="mt-8 flex justify-center">
          <a href="/category/all" className="inline-flex items-center justify-center rounded-full text-sm font-bold transition-all border-2 border-primary text-primary hover:bg-primary hover:text-white h-10 px-8">
            Explore Marketplace
          </a>
        </div>
      </div>
    </section>
  );
}
