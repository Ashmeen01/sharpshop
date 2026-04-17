import { useSearchParams } from 'react-router-dom';
import { MasterNavbar } from '@/components/layout/MasterNavbar';
import { Footer } from '@/components/layout/Footer';
import { ProductCard } from '@/components/products/ProductCard';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Search as SearchIcon } from 'lucide-react';
import { useState } from 'react';

const allProducts = [
  { id: '1', name: 'Wireless Headphones Pro', price: 129.99, image: '/placeholder.svg', vendorId: 'techzone', vendorName: 'TechZone' },
  { id: '2', name: 'Smart Watch Series 5', price: 299.99, image: '/placeholder.svg', vendorId: 'gadgethub', vendorName: 'GadgetHub' },
  { id: '3', name: 'Premium Leather Bag', price: 89.99, image: '/placeholder.svg', vendorId: 'stylecraft', vendorName: 'StyleCraft' },
  { id: '4', name: 'Running Shoes Elite', price: 159.99, image: '/placeholder.svg', vendorId: 'sportmax', vendorName: 'SportMax' },
  { id: '5', name: 'Organic Face Cream', price: 45.99, image: '/placeholder.svg', vendorId: 'beautyglow', vendorName: 'BeautyGlow' },
  { id: '6', name: 'Bluetooth Speaker Mini', price: 49.99, image: '/placeholder.svg', vendorId: 'soundwave', vendorName: 'SoundWave' },
  { id: '7', name: 'Fitness Tracker Band', price: 69.99, image: '/placeholder.svg', vendorId: 'fitgear', vendorName: 'FitGear' },
  { id: '8', name: 'Portable Charger 20000mAh', price: 59.99, image: '/placeholder.svg', vendorId: 'powerup', vendorName: 'PowerUp' },
];

export default function Search() {
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get('q') || '';
  const [searchValue, setSearchValue] = useState(query);

  const filteredProducts = allProducts.filter(product =>
    product.name.toLowerCase().includes(query.toLowerCase()) ||
    product.vendorName.toLowerCase().includes(query.toLowerCase())
  );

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
            <h1 className="text-2xl md:text-3xl font-bold mb-4">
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
                  className="pl-10"
                />
              </div>
              <Button type="submit">Search</Button>
            </form>
          </div>

          {/* Results */}
          {query && (
            <p className="text-muted-foreground mb-6">
              Found {filteredProducts.length} result{filteredProducts.length !== 1 ? 's' : ''}
            </p>
          )}

          {filteredProducts.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {filteredProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  id={product.id}
                  name={product.name}
                  price={product.price}
                  image={product.image}
                  vendorId={product.vendorId}
                  vendorName={product.vendorName}
                />
              ))}
            </div>
          ) : query ? (
            <div className="text-center py-12">
              <p className="text-muted-foreground mb-4">No products found for "{query}"</p>
              <p className="text-sm text-muted-foreground">Try different keywords or browse our categories</p>
            </div>
          ) : (
            <div className="text-center py-12">
              <p className="text-muted-foreground">Enter a search term to find products</p>
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
