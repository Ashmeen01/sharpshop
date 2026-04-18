import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { Filter, SlidersHorizontal, PackageSearch } from 'lucide-react';
import { MasterNavbar } from '@/components/layout/MasterNavbar';
import { Footer } from '@/components/layout/Footer';
import { ProductCard } from '@/components/products/ProductCard';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { apiCall } from '@/lib/api';
import { Skeleton } from '@/components/ui/skeleton';
import { useCart } from '@/contexts/CartContext';

const categoryNames: Record<string, string> = {
  'electronics': 'Electronics',
  'fashion': 'Fashion',
  'home-garden': 'Home & Garden',
  'sports': 'Sports',
  'beauty': 'Beauty',
  'all': 'All Products',
};

function FilterSidebar() {
  return (
    <div className="space-y-6">
      <div>
        <h3 className="font-semibold mb-3">Price Range</h3>
        <div className="space-y-2">
          {['Under ₦10,000', '₦10,000 - ₦25,000', '₦25,000 - ₦50,000', 'Above ₦50,000'].map(range => (
            <div key={range} className="flex items-center space-x-2">
              <Checkbox id={range} />
              <Label htmlFor={range} className="text-sm font-normal cursor-pointer">{range}</Label>
            </div>
          ))}
        </div>
      </div>
      <Button className="w-full font-bold">Apply Filters</Button>
    </div>
  );
}

export default function Category() {
  const { slug } = useParams();
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const categoryName = categoryNames[slug || 'all'] || 'Products';

  useEffect(() => {
    const fetchProducts = async () => {
      setLoading(true);
      try {
        const endpoint = slug === 'all' || !slug 
          ? '/marketplace/products/public/' 
          : `/marketplace/products/public/?category=${slug}`;

        const data = await apiCall(endpoint, 'GET');
        setProducts(data);
      } catch (error) {
        console.error('Failed to fetch category products:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchProducts();
  }, [slug]);

  return (
    <div className="min-h-screen flex flex-col">
      <MasterNavbar />
      <main className="flex-1 bg-secondary/10">
        <div className="container-main py-8">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-2xl font-black text-primary tracking-tight">{categoryName}</h1>
              <p className="text-sm text-muted-foreground font-medium">{products.length} products available</p>
            </div>
            <div className="flex items-center gap-3">
              <Sheet>
                <SheetTrigger asChild>
                  <Button variant="outline" className="lg:hidden border-border/50">
                    <SlidersHorizontal className="h-4 w-4 mr-2" />
                    Filters
                  </Button>
                </SheetTrigger>
                <SheetContent side="left">
                  <SheetHeader>
                    <SheetTitle>Filters</SheetTitle>
                  </SheetHeader>
                  <div className="mt-6">
                    <FilterSidebar />
                  </div>
                </SheetContent>
              </Sheet>
              <Select defaultValue="newest">
                <SelectTrigger className="w-[160px] border-border/50 bg-white">
                  <SelectValue placeholder="Sort by" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="newest">Newest First</SelectItem>
                  <SelectItem value="price-low">Price: Low to High</SelectItem>
                  <SelectItem value="price-high">Price: High to Low</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid lg:grid-cols-[240px_1fr] gap-8">
            {/* Desktop Filters */}
            <aside className="hidden lg:block">
              <div className="sticky top-24 bg-white rounded-2xl border border-border/50 p-6 shadow-sm">
                <div className="flex items-center gap-2 mb-6">
                  <Filter className="h-4 w-4 text-primary" />
                  <h2 className="font-bold text-sm uppercase tracking-widest">Filters</h2>
                </div>
                <FilterSidebar />
              </div>
            </aside>

            {/* Product Grid */}
            <div>
              {loading ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-6">
                  {[...Array(8)].map((_, i) => (
                    <div key={i} className="space-y-3">
                      <Skeleton className="aspect-square w-full rounded-xl" />
                      <Skeleton className="h-4 w-3/4" />
                      <Skeleton className="h-4 w-1/2" />
                    </div>
                  ))}
                </div>
              ) : products.length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-6">
                  {products.map(product => (
                    <ProductCard 
                      key={product.id} 
                      {...product} 
                      price={parseFloat(product.price)}
                      previewImages={product.images}
                    />
                  ))}
                </div>
              ) : (
                <div className="bg-white rounded-2xl border border-dashed border-border/50 py-20 text-center flex flex-col items-center gap-4">
                  <PackageSearch className="h-12 w-12 text-muted-foreground/30" />
                  <div className="space-y-1">
                    <p className="font-bold text-lg text-slate-400">No products found</p>
                    <p className="text-sm text-muted-foreground">Try adjusting your filters or category</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
