import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { MessageCircle, Sun, Moon, Star, Search, Menu, X, ShoppingCart, ChevronDown, Laptop, Shirt, Home, Dumbbell, Sparkles, ArrowRight, Grid3X3, Heart } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { useTheme } from '@/contexts/ThemeContext';
import { useCart } from '@/contexts/CartContext';
import { ProductCard } from '@/components/products/ProductCard';
import { apiCall } from '@/lib/api';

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
}

const defaultCategories = [
  { name: 'All', slug: 'all', icon: Grid3X3, count: 100 },
  { name: 'New', slug: 'new', icon: Sparkles, count: 25 },
  { name: 'Sale', slug: 'sale', icon: Laptop, count: 15 },
];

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

  const filteredProducts = (shop?.products || []).filter((p: ProductType) => {
    const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          (p.description && p.description.toLowerCase().includes(searchQuery.toLowerCase()));
    
    const matchesCategory = activeCategory === 'all' || p.category_name?.toLowerCase().includes(activeCategory.toLowerCase());
    
    return matchesSearch && matchesCategory;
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
              {isVendor && (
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
              {defaultCategories.map(cat => (
                <button
                  key={cat.slug}
                  onClick={() => setActiveCategory(cat.slug)}
                  className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-medium transition-all ${
                    activeCategory === cat.slug
                      ? 'bg-primary-foreground text-primary'
                      : 'text-primary-foreground/80 hover:bg-primary-foreground/10'
                  }`}
                >
                  {cat.name}
                </button>
              ))}
              <button className="shrink-0 px-3 py-1.5 rounded-full text-xs font-medium text-primary-foreground/80 hover:bg-primary-foreground/10 flex items-center gap-1">
                More <ChevronDown className="h-3 w-3" />
              </button>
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

        {/* Products Grid */}
        <section className="py-6">
          <div className="container-main">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold">{activeCategory === 'all' ? 'All Products' : defaultCategories.find(c => c.slug === activeCategory)?.name || 'Products'}</h2>
              <span className="text-sm text-muted-foreground">{filteredProducts.length} items</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 md:gap-4">
              {filteredProducts.length > 0 ? (
                filteredProducts.slice(0, visibleCount).map((product: ProductType) => (
                  <ProductCard
                    key={product.id}
                    {...product}
                    price={parseFloat(product.price)}
                    image={typeof product.images[0] === 'string' ? product.images[0] : product.images[0]?.image}
                    vendorId={shop.id.toString()}
                    vendorName={shop.name}
                    shopSlug={shopId}
                    showCart={true}
                  />
                ))
              ) : (
                <div className="col-span-full py-20 text-center text-muted-foreground italic">
                  No products found matching your search.
                </div>
              )}
            </div>
            {visibleCount < filteredProducts.length && (
              <div className="mt-8 flex justify-center">
                <button 
                  onClick={() => setVisibleCount(prev => prev + 15)}
                  className="inline-flex items-center justify-center rounded-full text-sm font-bold transition-all border-2 border-primary text-primary hover:bg-primary hover:text-white h-10 px-8"
                >
                  Show More
                </button>
              </div>
            )}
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

      {/* Compact Footer */}
      <footer className="border-t border-border py-6 bg-secondary/20">
        <div className="container-main">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-md bg-primary flex items-center justify-center overflow-hidden">
                {shop.logo ? (
                  <img src={shop.logo} alt={shop.name} className="w-full h-full object-cover" />
                ) : (
                  <span className="text-primary-foreground font-bold text-sm">{shop.name[0]}</span>
                )}
              </div>
              <span className="font-bold">{shop.name}</span>
            </div>
            <p className="text-xs text-muted-foreground">
              Powered by <Link to="/" className="text-primary hover:underline">SharpShop</Link>
            </p>
          </div>
        </div>
      </footer>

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
