import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { MasterNavbar } from '@/components/layout/MasterNavbar';
import { Footer } from '@/components/layout/Footer';
import { ProductCard } from '@/components/products/ProductCard';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Search as SearchIcon, Loader2 } from 'lucide-react';
import { apiCall } from '@/lib/api';

interface Product {
  id: number;
  name: string;
  price: string;
  image: string;
  vendor_id: string;
  vendor_name: string;
}

export default function Search() {
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get('q') || '';
  const [searchValue, setSearchValue] = useState(query);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const [visibleCount, setVisibleCount] = useState(15);

  useEffect(() => {
    setVisibleCount(15);
  }, [query]);

  useEffect(() => {
    const fetchResults = async () => {
      if (!query) {
        setProducts([]);
        return;
      }
      setLoading(true);
      try {
        const data = await apiCall(`/marketplace/products/public/?search=${encodeURIComponent(query)}`, 'GET');
        setProducts(data);
      } catch (error) {
        console.error('Search failed:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchResults();
  }, [query]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchParams({ q: searchValue });
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <MasterNavbar />
      
      <main className="flex-1">
        <div className="container-main py-8">
          {/* Search Header */}
          <div className="mb-8">
            <h1 className="text-2xl md:text-3xl font-black tracking-tight text-primary uppercase italic mb-4">
              {query ? `Search results for "${query}"` : 'Search Products'}
            </h1>
            
            <form onSubmit={handleSearch} className="flex gap-2 max-w-xl">
              <div className="relative flex-1">
                <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  type="search"
                  placeholder="Search products, shops..."
                  value={searchValue}
                  onChange={(e) => setSearchValue(e.target.value)}
                  className="pl-10 h-11 bg-white border-border/50"
                />
              </div>
              <Button type="submit" className="h-11 px-8 font-bold">Search</Button>
            </form>
          </div>

          {/* Results */}
          {loading ? (
            <div className="flex flex-col items-center justify-center py-20 gap-4">
              <Loader2 className="h-10 w-10 text-primary animate-spin" />
              <p className="text-sm font-bold text-muted-foreground uppercase tracking-widest animate-pulse">Searching Marketplace...</p>
            </div>
          ) : (
            <>
              {query && (
                <p className="text-sm font-bold text-muted-foreground mb-6 uppercase tracking-widest">
                  Found {products.length} result{products.length !== 1 ? 's' : ''}
                </p>
              )}

              {products.length > 0 ? (
                <>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 md:gap-6">
                    {products.slice(0, visibleCount).map((product) => (
                      <ProductCard
                        key={product.id}
                        id={product.id.toString()}
                        name={product.name}
                        price={parseFloat(product.price)}
                        image={product.image}
                        slug={product.slug}
                        vendorId={product.vendor_id}
                        vendorName={product.vendor_name}
                      />
                    ))}
                  </div>
                  {visibleCount < products.length && (
                    <div className="mt-8 flex justify-center">
                      <Button 
                        onClick={() => setVisibleCount(prev => prev + 15)}
                        className="font-bold rounded-full px-8 border-2 border-primary text-primary hover:bg-primary hover:text-white"
                        variant="outline"
                      >
                        Show More
                      </Button>
                    </div>
                  )}
                </>
              ) : query ? (
                <div className="text-center py-12 bg-slate-50 rounded-2xl border-2 border-dashed border-slate-200">
                  <p className="text-lg font-bold text-slate-400 mb-2">No products found for "{query}"</p>
                  <p className="text-xs font-black uppercase tracking-widest text-slate-400">Try different keywords or browse our categories</p>
                </div>
              ) : (
                <div className="text-center py-12 bg-slate-50 rounded-2xl border-2 border-dashed border-slate-200">
                  <p className="text-sm font-black uppercase tracking-widest text-slate-400">Enter a search term to find products</p>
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
