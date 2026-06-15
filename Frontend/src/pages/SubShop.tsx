import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { MessageCircle, Sun, Moon, Star, Search, Menu, X, ShoppingCart, ChevronDown, Laptop, Shirt, Home, Dumbbell, Sparkles, ArrowRight, Grid3X3, Heart, SlidersHorizontal, Filter } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { SEO } from '@/components/seo/SEO';
import { useTheme } from '@/contexts/ThemeContext';
import { useCart } from '@/contexts/CartContext';
import { ProductCard } from '@/components/products/ProductCard';
import { Footer } from '@/components/layout/Footer';
import { apiCall } from '@/lib/api';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';

interface Shop {
  id: number | string;
  name: string;
  slug: string;
  description: string;
  logo: string | null;
  phone: string;
  whatsapp_number: string | null;
  email: string;
  address: string;
  rating: number;
  review_count: number;
  is_premium: boolean;
  products: ProductType[];
}

interface ProductType {
  id: number;
  name: string;
  price: string;
  images: (string | { image: string })[];
  description?: string;
  category_name?: string;
  rating?: number;
  reviews_count?: number;
}

interface FilterProps {
  categories: string[];
  activeCategory: string;
  setActiveCategory: (val: string) => void;
  minPrice: string;
  setMinPrice: (val: string) => void;
  maxPrice: string;
  setMaxPrice: (val: string) => void;
  sortBy: string;
  setSortBy: (val: string) => void;
}

function ShopFilterSidebar({
  categories,
  activeCategory,
  setActiveCategory,
  minPrice,
  setMinPrice,
  maxPrice,
  setMaxPrice,
  sortBy,
  setSortBy,
}: FilterProps) {
  return (
    <div className="space-y-6">
      {/* Category Selection */}
      <div>
        <h3 className="font-semibold text-xs mb-3 uppercase tracking-wider text-slate-500">Shop Categories</h3>
        <div className="space-y-1 max-h-[220px] overflow-y-auto pr-1">
          <button
            onClick={() => setActiveCategory('all')}
            className={`w-full text-left px-3 py-2 rounded-xl text-xs font-semibold transition-all ${
              activeCategory === 'all'
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            All Products
          </button>
          {categories.map(cat => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`w-full text-left px-3 py-2 rounded-xl text-xs font-semibold capitalize transition-all ${
                activeCategory.toLowerCase() === cat.toLowerCase()
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Price filter */}
      <div>
        <h3 className="font-semibold text-xs mb-3 uppercase tracking-wider text-slate-500">Price Range</h3>
        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1">
            <Label htmlFor="minPrice" className="text-[9px] font-bold text-muted-foreground uppercase">Min (₦)</Label>
            <Input
              id="minPrice"
              type="number"
              placeholder="0"
              value={minPrice}
              onChange={(e) => setMinPrice(e.target.value)}
              className="h-9 text-xs rounded-xl"
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="maxPrice" className="text-[9px] font-bold text-muted-foreground uppercase">Max (₦)</Label>
            <Input
              id="maxPrice"
              type="number"
              placeholder="Any"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              className="h-9 text-xs rounded-xl"
            />
          </div>
        </div>
      </div>

      {/* Sort options */}
      <div>
        <h3 className="font-semibold text-xs mb-3 uppercase tracking-wider text-slate-500">Sort By</h3>
        <Select value={sortBy} onValueChange={setSortBy}>
          <SelectTrigger className="w-full bg-white dark:bg-slate-900 border-border text-xs rounded-xl h-10">
            <SelectValue placeholder="Sort Products" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="newest">Newest First</SelectItem>
            <SelectItem value="rating">Best Rating</SelectItem>
            <SelectItem value="price-low">Price: Low to High</SelectItem>
            <SelectItem value="price-high">Price: High to Low</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Clear Filters */}
      {(activeCategory !== 'all' || minPrice || maxPrice || sortBy !== 'newest') && (
        <Button
          variant="outline"
          size="sm"
          className="w-full font-bold text-xs h-9 rounded-xl border-dashed border-destructive text-destructive hover:bg-destructive/5 hover:text-destructive transition-all"
          onClick={() => {
            setActiveCategory('all');
            setMinPrice('');
            setMaxPrice('');
            setSortBy('newest');
          }}
        >
          Reset Filters
        </Button>
      )}
    </div>
  );
}

export default function SubShop() {
  const { shopId } = useParams(); // This is the slug
  const { theme, toggleTheme } = useTheme();
  const { items } = useCart();
  const navigate = useNavigate();
  
  const [shop, setShop] = useState<Shop | null>(null);
  const [loading, setLoading] = useState(true);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [sortBy, setSortBy] = useState('newest');
  const [visibleCount, setVisibleCount] = useState(15);
  
  const userInfoStr = sessionStorage.getItem('user_info');
  const userInfo = userInfoStr ? JSON.parse(userInfoStr) : null;
  const isVendor = userInfo?.is_vendor;

  useEffect(() => {
    const fetchShop = async () => {
      try {
        const data = await apiCall(`/vendors/shop/public/${shopId}/`, 'GET');
        setShop(data);
      } catch (err) {
        console.error("Failed to fetch shop details:", err);
      } finally {
        setLoading(false);
      }
    };
    if (shopId) fetchShop();
  }, [shopId]);

  const subShopTotalItems = items.filter(item => String(item.vendorId) === String(shop?.id)).reduce((sum, item) => sum + item.quantity, 0);

  const handleWhatsApp = () => {
    const targetNumber = shop?.whatsapp_number || shop?.phone;
    if (targetNumber) {
      window.open(`https://wa.me/${targetNumber.replace(/[^0-9]/g, '')}`, '_blank');
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
  };

  const shopCategories = Array.from(new Set(
    (shop?.products || [])
      .map(p => p.category_name)
      .filter(Boolean)
  )) as string[];

  const filteredProducts = (shop?.products || [])
    .filter((p: ProductType) => {
      const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                            (p.description && p.description.toLowerCase().includes(searchQuery.toLowerCase()));
      
      const matchesCategory = activeCategory === 'all' || 
                            p.category_name?.toLowerCase() === activeCategory.toLowerCase();
      
      const priceNum = parseFloat(p.price);
      const min = minPrice ? parseFloat(minPrice) : 0;
      const max = maxPrice ? parseFloat(maxPrice) : Infinity;
      const matchesPrice = !isNaN(priceNum) && priceNum >= min && priceNum <= max;
      
      return matchesSearch && matchesCategory && matchesPrice;
    })
    .sort((a, b) => {
      if (sortBy === 'rating') {
        return (b.rating || 0) - (a.rating || 0);
      }
      if (sortBy === 'price-low') {
        return parseFloat(a.price) - parseFloat(b.price);
      }
      if (sortBy === 'price-high') {
        return parseFloat(b.price) - parseFloat(a.price);
      }
      if (sortBy === 'newest') {
        return b.id - a.id;
      }
      return 0;
    });

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (!shop) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background p-4 text-center">
        <h1 className="text-4xl font-bold mb-4 italic">Shop Not Found</h1>
        <p className="text-muted-foreground mb-8">The shop you are looking for does not exist or has been removed.</p>
        <Button onClick={() => navigate('/')}>Back to Marketplace</Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <SEO 
        title={`${shop.name} | Starnoor`}
        description={shop.description || `Shop the latest products from ${shop.name} on Starnoor.`}
        canonicalUrl={`/shop/${shop.slug || shopId}`}
        ogImage={shop.logo || undefined}
        ogType="profile"
      />
      {/* Temu-style Compact Header */}
      <header className="sticky top-0 z-50 w-full bg-primary text-primary-foreground">
        {/* Top bar */}
        <div className="container-main">
          <div className="flex h-14 items-center justify-between gap-3">
            {/* Logo */}
            <Link to={`/shop/${shopId}`} className="flex items-center gap-2 shrink-0">
              <div className="w-8 h-8 rounded-md bg-primary-foreground/20 flex items-center justify-center overflow-hidden">
                {shop.logo ? (
                  <img src={shop.logo} alt={shop.name} className="w-full h-full object-cover" />
                ) : (
                  <span className="font-bold text-sm">{shop.name[0]}</span>
                )}
              </div>
              <span className="font-bold text-lg hidden sm:block">{shop.name}</span>
            </Link>

            {/* Search bar - center */}
            <form onSubmit={handleSearch} className="flex-1 max-w-xl">
              <div className="relative">
                <Input
                  type="search"
                  placeholder="Search in this shop..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full h-9 pl-4 pr-10 rounded-full bg-primary-foreground text-foreground border-0 text-sm placeholder:text-muted-foreground"
                />
                <button type="submit" className="absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7 rounded-full bg-primary flex items-center justify-center">
                  <Search className="h-3.5 w-3.5 text-primary-foreground" />
                </button>
              </div>
            </form>

            {/* Actions */}
            <div className="flex items-center gap-1">
              {/* Main Marketplace Link */}
              <Link to="/">
                <Button variant="ghost" size="sm" className="hidden md:flex text-primary-foreground hover:bg-primary-foreground/10 h-9 font-medium text-xs">
                  <Home className="h-3.5 w-3.5 mr-1" /> Marketplace
                </Button>
              </Link>
              
              {/* Dashboard Link (Vendors Only) */}
              {isVendor && userInfo?.shop_slug === shop?.slug && (
                <Link to="/dashboard">
                  <Button variant="ghost" size="sm" className="hidden md:flex text-primary-foreground hover:bg-primary-foreground/10 h-9 font-medium text-xs">
                    <Laptop className="h-3.5 w-3.5 mr-1" /> Dashboard
                  </Button>
                </Link>
              )}

              <Button
                variant="ghost"
                size="icon"
                className="text-primary-foreground hover:bg-primary-foreground/10 h-9 w-9"
                onClick={toggleTheme}
              >
                {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
              </Button>

              <Button
                variant="ghost"
                size="icon"
                className="text-primary-foreground hover:bg-primary-foreground/10 h-9 w-9 hidden sm:flex"
              >
                <Heart className="h-4 w-4" />
              </Button>

              <Link to={`/shop/${shopId}/cart`}>
                <Button variant="ghost" size="icon" className="text-primary-foreground hover:bg-primary-foreground/10 h-9 w-9 relative">
                  <ShoppingCart className="h-4 w-4" />
                  {subShopTotalItems > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 h-4 w-4 rounded-full bg-destructive text-[10px] flex items-center justify-center font-bold">
                      {subShopTotalItems}
                    </span>
                  )}
                </Button>
              </Link>

              <Button
                variant="ghost"
                size="icon"
                className="text-primary-foreground hover:bg-primary-foreground/10 h-9 w-9 lg:hidden"
                onClick={() => setIsMenuOpen(!isMenuOpen)}
              >
                {isMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
              </Button>
            </div>
          </div>
        </div>

        {/* Category navigation bar */}
        <div className="border-t border-primary-foreground/10 bg-primary/90">
          <div className="container-main">
            <div className="flex items-center gap-1 overflow-x-auto scrollbar-hide py-2">
              <button
                onClick={() => setActiveCategory('all')}
                className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-medium transition-all ${
                  activeCategory === 'all'
                    ? 'bg-primary-foreground text-primary shadow-sm'
                    : 'text-primary-foreground/80 hover:bg-primary-foreground/10'
                }`}
              >
                All Products
              </button>
              {shopCategories.map(cat => (
                <button
                  key={cat}
                  onClick={() => setActiveCategory(cat)}
                  className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-medium capitalize transition-all ${
                    activeCategory.toLowerCase() === cat.toLowerCase()
                      ? 'bg-primary-foreground text-primary shadow-sm'
                      : 'text-primary-foreground/80 hover:bg-primary-foreground/10'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Mobile Menu */}
        {isMenuOpen && (
          <div className="lg:hidden border-t border-primary-foreground/10 bg-primary animate-fade-in">
            <div className="container-main py-4">
              <nav className="flex flex-col gap-2">
                <Link to="/" className="py-2 text-sm font-medium hover:text-primary-foreground/80 flex items-center gap-2" onClick={() => setIsMenuOpen(false)}>
                  <Home className="h-4 w-4" /> Main Marketplace
                </Link>
                {isVendor && (
                  <Link to="/dashboard" className="py-2 text-sm font-medium hover:text-primary-foreground/80 flex items-center gap-2" onClick={() => setIsMenuOpen(false)}>
                    <Laptop className="h-4 w-4" /> Vendor Dashboard
                  </Link>
                )}
                <Link to={`/shop/${shopId}`} className="py-2 text-sm font-medium hover:text-primary-foreground/80" onClick={() => setIsMenuOpen(false)}>Shop Home</Link>
                <Link to={`/shop/${shopId}`} className="py-2 text-sm font-medium hover:text-primary-foreground/80" onClick={() => setIsMenuOpen(false)}>Products</Link>
                <Link to={`/shop/${shopId}`} className="py-2 text-sm font-medium hover:text-primary-foreground/80" onClick={() => setIsMenuOpen(false)}>About</Link>
                <Button variant="whatsapp" className="mt-2" onClick={handleWhatsApp}>
                  <MessageCircle className="h-4 w-4 mr-2" />
                  Contact on WhatsApp
                </Button>
              </nav>
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {/* Quick info bar */}
        <div className="bg-accent/50 border-b border-border">
          <div className="container-main py-2 flex items-center justify-between text-xs">
            <div className="flex items-center gap-4">
              <span className="flex items-center gap-1">
                <Star className="h-3 w-3 fill-warning text-warning" />
                <span className="font-medium">{shop.rating || '0.0'}</span>
                <span className="text-muted-foreground">({shop.review_count || 0} reviews)</span>
              </span>
              <span className="text-muted-foreground hidden sm:block">•</span>
              <span className="text-muted-foreground hidden sm:block">{(shop.products || []).length}+ products</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-muted-foreground">Location: {shop.address || 'N/A'}</span>
            </div>
          </div>
        </div>

        {/* Products Grid & Filters Layout */}
        <section className="py-8 bg-slate-50/30 dark:bg-slate-900/10">
          <div className="container-main">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
              <div>
                <h2 className="text-2xl font-black tracking-tight text-slate-800 dark:text-white capitalize">
                  {activeCategory === 'all' ? 'All Products' : activeCategory}
                </h2>
                <p className="text-xs font-semibold text-slate-400 mt-1">
                  Showing {filteredProducts.length} {filteredProducts.length === 1 ? 'product' : 'products'}
                </p>
              </div>

              {/* Filtering Controls */}
              <div className="flex items-center gap-3">
                <Sheet>
                  <SheetTrigger asChild>
                    <Button variant="outline" className="lg:hidden border-border/60 rounded-xl h-10 px-4 font-bold text-xs">
                      <SlidersHorizontal className="h-3.5 w-3.5 mr-2 text-primary animate-pulse" />
                      Filters & Sort
                    </Button>
                  </SheetTrigger>
                  <SheetContent side="left" className="w-[280px] rounded-r-3xl overflow-y-auto">
                    <SheetHeader className="mb-6">
                      <SheetTitle className="text-sm font-black uppercase tracking-wider flex items-center gap-2 text-primary">
                        <Filter className="h-4 w-4" /> Filter & Sort
                      </SheetTitle>
                    </SheetHeader>
                    <ShopFilterSidebar
                      categories={shopCategories}
                      activeCategory={activeCategory}
                      setActiveCategory={setActiveCategory}
                      minPrice={minPrice}
                      setMinPrice={setMinPrice}
                      maxPrice={maxPrice}
                      setMaxPrice={setMaxPrice}
                      sortBy={sortBy}
                      setSortBy={setSortBy}
                    />
                  </SheetContent>
                </Sheet>

                <Select value={sortBy} onValueChange={setSortBy}>
                  <SelectTrigger className="w-[160px] border-border/60 bg-white dark:bg-slate-900 text-xs rounded-xl h-10 shadow-sm">
                    <SelectValue placeholder="Sort Products" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="newest">Newest First</SelectItem>
                    <SelectItem value="rating">Best Rating</SelectItem>
                    <SelectItem value="price-low">Price: Low to High</SelectItem>
                    <SelectItem value="price-high">Price: High to Low</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid lg:grid-cols-[220px_1fr] gap-8">
              {/* Desktop Sticky Filter Sidebar */}
              <aside className="hidden lg:block">
                <div className="sticky top-24 bg-white dark:bg-slate-900 border border-border/50 rounded-3xl p-5 shadow-sm space-y-6">
                  <div className="flex items-center gap-2 pb-3 border-b border-border/80">
                    <Filter className="h-4 w-4 text-primary" />
                    <h3 className="font-extrabold text-xs uppercase tracking-widest text-slate-800 dark:text-slate-100">Filters</h3>
                  </div>
                  <ShopFilterSidebar
                    categories={shopCategories}
                    activeCategory={activeCategory}
                    setActiveCategory={setActiveCategory}
                    minPrice={minPrice}
                    setMinPrice={setMinPrice}
                    maxPrice={maxPrice}
                    setMaxPrice={setMaxPrice}
                    sortBy={sortBy}
                    setSortBy={setSortBy}
                  />
                </div>
              </aside>

              {/* Product Grid Column */}
              <div>
                <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3 md:gap-4">
                  {filteredProducts.length > 0 ? (
                    filteredProducts.slice(0, visibleCount).map((product: ProductType) => (
                      <ProductCard
                        key={product.id}
                        {...product}
                        slug={product.slug}
                        price={parseFloat(product.price)}
                        image={typeof product.images[0] === 'string' ? product.images[0] : product.images[0]?.image}
                        vendorId={shop.id.toString()}
                        vendorName={shop.name}
                        shopSlug={shopId}
                        showCart={true}
                        rating={product.rating}
                        reviewsCount={product.reviews_count}
                      />
                    ))
                  ) : (
                    <div className="col-span-full py-24 text-center rounded-3xl border-2 border-dashed border-border/60 bg-white/40 dark:bg-slate-900/10 flex flex-col items-center justify-center p-8 gap-3 shadow-inner">
                      <SlidersHorizontal className="h-12 w-12 text-slate-300 dark:text-slate-700" />
                      <p className="font-black text-slate-400 text-lg">No matching products</p>
                      <p className="text-xs text-muted-foreground max-w-xs leading-relaxed">Try choosing another category, adjusting your price range, or clearing current filters.</p>
                      <Button 
                        variant="link" 
                        size="sm" 
                        className="font-bold text-xs" 
                        onClick={() => {
                          setActiveCategory('all');
                          setMinPrice('');
                          setMaxPrice('');
                          setSortBy('newest');
                        }}
                      >
                        Reset All Filters
                      </Button>
                    </div>
                  )}
                </div>
                {visibleCount < filteredProducts.length && (
                  <div className="mt-8 flex justify-center">
                    <Button 
                      onClick={() => setVisibleCount(prev => prev + 12)}
                      className="font-bold rounded-full px-8 border-2 border-primary text-primary hover:bg-primary hover:text-white h-11"
                      variant="outline"
                    >
                      Show More
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* WhatsApp CTA */}
        <section className="py-8 bg-primary/5">
          <div className="container-main text-center">
            <h2 className="text-xl font-bold mb-2">Need Help?</h2>
            <p className="text-muted-foreground text-sm mb-4">Chat with us on WhatsApp for quick support</p>
            <Button variant="whatsapp" size="lg" onClick={handleWhatsApp}>
              <MessageCircle className="h-5 w-5 mr-2" />
              Chat on WhatsApp
            </Button>
          </div>
        </section>
      </main>

      <Footer />

      {/* Floating WhatsApp */}
      <button
        onClick={handleWhatsApp}
        className="fixed bottom-6 right-6 z-50 w-14 h-14 rounded-full bg-[#25D366] text-white shadow-lg hover:shadow-xl transition-all hover:scale-110 flex items-center justify-center"
      >
        <MessageCircle className="h-6 w-6" />
      </button>
    </div>
  );
}
