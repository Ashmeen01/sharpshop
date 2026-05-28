import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useTheme } from '@/contexts/ThemeContext';
import { useCart } from '@/contexts/CartContext';
import { MessageCircle, Sun, Moon, Search, Menu, X, ShoppingCart, ChevronDown, Heart } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { apiCall } from '@/lib/api';
import Product from './Product';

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
}

export default function SubShopProduct() {
  const { shopId } = useParams();
  const { theme, toggleTheme } = useTheme();
  const { items } = useCart();
  const navigate = useNavigate();
  
  const [shop, setShop] = useState<Shop | null>(null);
  const [loading, setLoading] = useState(true);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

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

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
  };

  const handleWhatsApp = () => {
    const targetNumber = shop?.whatsapp_number || shop?.phone;
    if (targetNumber) {
      window.open(`https://wa.me/${targetNumber.replace(/[^0-9]/g, '')}`, '_blank');
    }
  };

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
        <Button onClick={() => navigate('/')}>Back to Marketplace</Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* HEADER from SubShop */}
      <header className="sticky top-0 z-50 w-full bg-primary text-primary-foreground">
        <div className="container-main">
          <div className="flex h-14 items-center justify-between gap-3">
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

            <div className="flex items-center gap-1">
              <Button variant="ghost" size="icon" className="text-primary-foreground hover:bg-primary-foreground/10 h-9 w-9" onClick={toggleTheme}>
                {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
              </Button>
              <Link to={`/shop/${shopId}/cart`}>
                <Button variant="ghost" size="icon" className="text-primary-foreground hover:bg-primary-foreground/10 h-9 w-9 relative">
                  <ShoppingCart className="h-4 w-4" />
                  {subShopTotalItems > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 h-4 w-4 rounded-full bg-destructive text-[10px] flex items-center justify-center font-bold">{subShopTotalItems}</span>
                  )}
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* RENDER MAIN PRODUCT PAGE CONTENT WITHOUT GLOBAL NAVBAR/FOOTER */}
      <Product hideNavs={true} backLink={`/shop/${shopId}`} />

      {/* FOOTER from SubShop */}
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
    </div>
  );
}
