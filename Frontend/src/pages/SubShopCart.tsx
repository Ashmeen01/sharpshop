import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { Trash2, Minus, Plus, ShoppingBag, MessageCircle, ArrowLeft, Sun, Moon, Search, ShoppingCart } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useCart } from '@/contexts/CartContext';
import { normaliseColorName, colorNameToHex } from '@/lib/colorNames';
import { useAuth } from '@/hooks/useAuth';
import { useTheme } from '@/contexts/ThemeContext';
import { apiCall } from '@/lib/api';
import { Input } from '@/components/ui/input';

interface Shop {
  id: number | string;
  name: string;
  slug: string;
  logo: string | null;
  whatsapp_number: string | null;
  phone: string;
}

export default function SubShopCart() {
  const { shopId } = useParams();
  const { items, removeItem, updateQuantity } = useCart();
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const [shop, setShop] = useState<Shop | null>(null);
  const [loading, setLoading] = useState(true);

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

  const shopItems = items.filter(item => String(item.vendorId) === String(shop?.id));
  const subShopTotalPrice = shopItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const subShopTotalItems = shopItems.reduce((sum, item) => sum + item.quantity, 0);

  const clearShopCart = () => {
    shopItems.forEach(item => removeItem(item.cartItemId));
  };

  const handleWhatsAppCheckout = () => {
    if (!user) {
      navigate(`/signin?returnTo=/shop/${shopId}/cart`);
      return;
    }
    const itemsList = shopItems.map(item =>
      `• ${item.name} x${item.quantity} - ₦${(item.price * item.quantity).toLocaleString()}`
    ).join('\n');
    const message = `Hi! I'd like to order:\n\n${itemsList}\n\nTotal: ₦${subShopTotalPrice.toLocaleString()}`;
    const targetNumber = shop?.whatsapp_number || shop?.phone;
    if (targetNumber) {
        window.open(`https://wa.me/${targetNumber.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(message)}`, '_blank');
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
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
      {/* HEADER */}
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

      {/* MAIN CONTENT */}
      <main className="flex-1 bg-secondary/20">
        <div className="container-main py-8">
          <Link to={`/shop/${shopId}`} className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors mb-6">
            <ArrowLeft className="h-4 w-4" />
            Continue Shopping
          </Link>

          {shopItems.length === 0 ? (
            <div className="text-center px-4 py-12 bg-card rounded-xl border border-border">
              <ShoppingBag className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
              <h1 className="text-2xl font-medium mb-2">Your shop cart is empty</h1>
              <p className="text-muted-foreground mb-6">Start shopping from {shop.name} to add items to your cart</p>
              <Link to={`/shop/${shopId}`}>
                <Button size="lg">Return to Shop</Button>
              </Link>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between mb-6">
                <h1 className="text-2xl font-medium">
                  {shop.name} Cart{' '}
                  <span className="text-muted-foreground text-lg font-normal">
                    ({shopItems.length} {shopItems.length === 1 ? 'item' : 'items'})
                  </span>
                </h1>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-destructive hover:text-destructive text-xs"
                  onClick={clearShopCart}
                >
                  Clear Cart
                </Button>
              </div>

              <div className="grid lg:grid-cols-[1fr_380px] gap-8">
                {/* Cart Items */}
                <div className="space-y-4">
                  {shopItems.map(item => (
                    <Card key={item.cartItemId} className="overflow-hidden border border-border/50 shadow-sm">
                      <CardContent className="p-4">
                        <div className="flex gap-4">
                          <div className="w-24 h-24 rounded-xl overflow-hidden bg-secondary shrink-0 border border-border/40">
                            <img 
                              src={
                                typeof item.image === 'string' 
                                  ? item.image 
                                  : (item.image && typeof item.image === 'object' && 'image' in item.image) 
                                    ? (item.image as { image: string }).image 
                                    : '/placeholder.svg'
                              } 
                              alt={item.name} 
                              className="w-full h-full object-cover" 
                            />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex-1 min-w-0">
                                <Link
                                  to={`/shop/${shopId}/product/${item.id}`}
                                  className="font-medium hover:text-primary transition-colors line-clamp-2 text-sm leading-snug"
                                >
                                  {item.name}
                                </Link>
                                <p className="text-xs text-muted-foreground mt-0.5">{item.vendorName}</p>
                              </div>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7 text-destructive hover:text-destructive hover:bg-destructive/10 shrink-0"
                                onClick={() => removeItem(item.cartItemId)}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </div>

                            {/* Variant Badges */}
                            {(item.size || item.color) && (
                              <div className="flex flex-wrap gap-1.5 mt-2">
                                {item.size && (
                                  <span className="inline-flex items-center gap-1 text-xs bg-slate-100 text-slate-700 border border-slate-200 px-2 py-0.5 rounded-md font-medium">
                                    Size: <strong>{item.size}</strong>
                                  </span>
                                )}
                                {item.color && (
                                  <span className="inline-flex items-center gap-1.5 text-xs bg-slate-100 text-slate-700 border border-slate-200 px-2 py-0.5 rounded-md font-medium">
                                    <span
                                      className="h-3 w-3 rounded-full border border-slate-300 shrink-0 inline-block"
                                      style={{ backgroundColor: colorNameToHex(normaliseColorName(item.color)) }}
                                    />
                                    <strong>{normaliseColorName(item.color)}</strong>
                                  </span>
                                )}
                              </div>
                            )}

                            <div className="flex items-center justify-between mt-3">
                              {/* Quantity Controls */}
                              <div className="flex items-center border border-border rounded-lg overflow-hidden h-8">
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8 rounded-none border-r border-border"
                                  onClick={() => updateQuantity(item.cartItemId, item.quantity - 1)}
                                >
                                  <Minus className="h-3 w-3" />
                                </Button>
                                <input
                                  type="number"
                                  min={1}
                                  value={item.quantity}
                                  onChange={(e) => {
                                    const val = parseInt(e.target.value);
                                    if (!isNaN(val) && val > 0) updateQuantity(item.cartItemId, val);
                                  }}
                                  className="w-10 text-center text-sm font-medium bg-transparent border-none outline-none"
                                />
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8 rounded-none border-l border-border"
                                  onClick={() => updateQuantity(item.cartItemId, item.quantity + 1)}
                                >
                                  <Plus className="h-3 w-3" />
                                </Button>
                              </div>

                              <div className="text-right">
                                <p className="font-medium text-sm">₦{(item.price * item.quantity).toLocaleString()}</p>
                                {item.quantity > 1 && (
                                  <p className="text-[10px] text-muted-foreground">₦{item.price.toLocaleString()} each</p>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>

                {/* Order Summary */}
                <div className="lg:sticky lg:top-24 h-fit">
                  <Card className="border border-border/50 shadow-sm">
                    <CardContent className="p-6">
                      <h2 className="font-medium text-lg mb-4">Order Summary</h2>
                      <div className="space-y-3 mb-6">
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">
                            Subtotal ({subShopTotalItems} items)
                          </span>
                          <span>₦{subShopTotalPrice.toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">Delivery</span>
                          <span className="text-green-600 font-medium">Calculated at checkout</span>
                        </div>
                        <div className="border-t border-border pt-3">
                          <div className="flex justify-between font-medium text-lg">
                            <span>Total</span>
                            <span>₦{subShopTotalPrice.toLocaleString()}</span>
                          </div>
                        </div>
                      </div>
                      <div className="space-y-3">
                        <Link to={user ? `/shop/${shopId}/checkout` : `/signin?returnTo=/shop/${shopId}/checkout`} className="block">
                          <Button className="w-full" size="lg">
                            Proceed to Checkout
                          </Button>
                        </Link>
                        <Button
                          variant="whatsapp"
                          className="w-full"
                          size="lg"
                          onClick={handleWhatsAppCheckout}
                        >
                          <MessageCircle className="h-5 w-5 mr-2" />
                          Checkout via WhatsApp
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </div>
            </>
          )}
        </div>
      </main>

      {/* FOOTER */}
      <footer className="border-t border-border py-6 bg-secondary/20 mt-auto">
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
