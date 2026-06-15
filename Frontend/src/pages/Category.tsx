import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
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
import { SEO } from '@/components/seo/SEO';

interface CategoryType {
  id: number;
  name: string;
  slug: string;
}

interface VendorType {
  id: number;
  vendor_id: number;
  name: string;
  slug: string;
}

interface FilterProps {
  categories: CategoryType[];
  vendors: VendorType[];
  selectedCategory: string;
  setSelectedCategory: (val: string) => void;
  selectedVendor: string;
  setSelectedVendor: (val: string) => void;
  priceRange: string;
  setPriceRange: (val: string) => void;
  onApply: () => void;
}

function FilterSidebar({ 
  categories, 
  vendors, 
  selectedCategory, 
  setSelectedCategory, 
  selectedVendor, 
  setSelectedVendor, 
  priceRange, 
  setPriceRange,
  onApply 
}: FilterProps) {
  return (
    <div className="space-y-6">
      {/* Category Filter */}
      <div>
        <h3 className="font-semibold mb-3">Categories</h3>
        <Select value={selectedCategory} onValueChange={setSelectedCategory}>
          <SelectTrigger className="w-full bg-white border-border/50">
            <SelectValue placeholder="All Categories" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            {categories.map(cat => (
              <SelectItem key={cat.id} value={cat.slug}>{cat.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Vendor Filter */}
      <div>
        <h3 className="font-semibold mb-3">Vendors</h3>
        <Select value={selectedVendor} onValueChange={setSelectedVendor}>
          <SelectTrigger className="w-full bg-white border-border/50">
            <SelectValue placeholder="All Vendors" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Vendors</SelectItem>
            {vendors.map(v => (
              <SelectItem key={v.id} value={v.vendor_id.toString()}>{v.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Price Range Filter */}
      <div>
        <h3 className="font-semibold mb-3">Price Range</h3>
        <div className="space-y-2">
          {['all', 'under-10k', '10k-25k', '25k-50k', 'above-50k'].map(range => (
            <div key={range} className="flex items-center space-x-2">
              <Checkbox 
                id={range} 
                checked={priceRange === range}
                onCheckedChange={() => setPriceRange(range)}
              />
              <Label htmlFor={range} className="text-sm font-normal cursor-pointer capitalize">
                {range === 'all' 
                  ? 'Any Price' 
                  : range.split('-').map(part => part.replace('k', ',000')).join(' - ')}
              </Label>
            </div>
          ))}
        </div>
      </div>
      <Button className="w-full font-bold" onClick={onApply}>Apply Filters</Button>
    </div>
  );
}

interface Product {
  id: number;
  name: string;
  price: string;
  image: string;
  images: (string | { image: string })[];
  vendor_id: string;
  vendor_name: string;
  discount?: number;
  quantity?: number;
  rating?: number;
  reviews_count?: number;
}

export default function Category() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<CategoryType[]>([]);
  const [vendors, setVendors] = useState<VendorType[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Filter States
  const [selectedCategory, setSelectedCategory] = useState(slug || 'all');
  const [selectedVendor, setSelectedVendor] = useState('all');
  const [priceRange, setPriceRange] = useState('all');
  const [sortBy, setSortBy] = useState('rating');
  const [visibleCount, setVisibleCount] = useState(12);

  useEffect(() => {
    setVisibleCount(12);
  }, [selectedCategory, selectedVendor, priceRange, sortBy]);

  useEffect(() => {
    const fetchInitialData = async () => {
      try {
        const [cats, vends] = await Promise.all([
          apiCall('/marketplace/categories/', 'GET'),
          apiCall('/vendors/shops/public/', 'GET')
        ]);
        setCategories(cats);
        setVendors(vends);
      } catch (error) {
        console.error('Failed to fetch filter data:', error);
      }
    };
    fetchInitialData();
  }, []);

  useEffect(() => {
    setSelectedCategory(slug || 'all');
  }, [slug]);

  useEffect(() => {
    if (selectedCategory !== (slug || 'all')) {
      navigate(`/category/${selectedCategory}`);
    }
  }, [selectedCategory, navigate, slug]);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      let endpoint = selectedCategory === 'all'
        ? '/marketplace/products/public/' 
        : `/marketplace/products/public/?category=${selectedCategory}`;

      const params = new URLSearchParams();
      if (selectedVendor !== 'all') params.append('vendor_id', selectedVendor);
      params.append('sort_by', sortBy);
      
      if (priceRange === 'under-10k') {
        params.append('max_price', '10000');
      } else if (priceRange === '10k-25k') {
        params.append('min_price', '10000');
        params.append('max_price', '25000');
      } else if (priceRange === '25k-50k') {
        params.append('min_price', '25000');
        params.append('max_price', '50000');
      } else if (priceRange === 'above-50k') {
        params.append('min_price', '50000');
      }

      const queryString = params.toString();
      if (queryString) {
        endpoint += (endpoint.includes('?') ? '&' : '?') + queryString;
      }

      const data = await apiCall(endpoint, 'GET');
      setProducts(data);
    } catch (error) {
      console.error('Failed to fetch products:', error);
    } finally {
      setLoading(false);
    }
  }, [selectedCategory, selectedVendor, priceRange, sortBy]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const categoryName = categories.find(c => c.slug === selectedCategory)?.name || 'All Products';

  return (
    <div className="min-h-screen flex flex-col">
      <SEO 
        title={`${categoryName} | Starnoor`}
        description={`Explore our collection of ${categoryName.toLowerCase()} on Starnoor. Find the best products from verified sellers.`}
        canonicalUrl={`/category/${selectedCategory}`}
      />
      <MasterNavbar />
      <main className="flex-1 bg-secondary/10">
        <div className="container-main py-8">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-2xl font-black text-primary tracking-tight">{categoryName}</h1>
              <p className="text-sm text-muted-foreground font-medium">
                {products.length} {products.length === 1 ? 'product' : 'products'} available
              </p>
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
                    <FilterSidebar 
                      categories={categories}
                      vendors={vendors}
                      selectedCategory={selectedCategory}
                      setSelectedCategory={setSelectedCategory}
                      selectedVendor={selectedVendor}
                      setSelectedVendor={setSelectedVendor}
                      priceRange={priceRange}
                      setPriceRange={setPriceRange}
                      onApply={fetchProducts}
                    />
                  </div>
                </SheetContent>
              </Sheet>
              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger className="w-[160px] border-border/50 bg-white">
                  <SelectValue placeholder="Sort by" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="rating">Best Rating</SelectItem>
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
                <FilterSidebar 
                  categories={categories}
                  vendors={vendors}
                  selectedCategory={selectedCategory}
                  setSelectedCategory={setSelectedCategory}
                  selectedVendor={selectedVendor}
                  setSelectedVendor={setSelectedVendor}
                  priceRange={priceRange}
                  setPriceRange={setPriceRange}
                  onApply={fetchProducts}
                />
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
                <>
                  <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-6">
                    {products.slice(0, visibleCount).map(product => (
                      <ProductCard 
                        key={product.id} 
                        {...product} 
                        vendorId={product.vendor_id}
                        vendorName={product.vendor_name}
                        price={parseFloat(product.price)}
                        previewImages={typeof product.images === 'object' ? product.images : []}
                        rating={product.rating}
                        reviewsCount={product.reviews_count}
                      />
                    ))}
                  </div>
                  {visibleCount < products.length && (
                    <div className="mt-8 flex justify-center">
                      <Button 
                        onClick={() => setVisibleCount(prev => prev + 12)}
                        className="font-bold rounded-full px-8 border-2 border-primary text-primary hover:bg-primary hover:text-white"
                        variant="outline"
                      >
                        Show More
                      </Button>
                    </div>
                  )}
                </>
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
