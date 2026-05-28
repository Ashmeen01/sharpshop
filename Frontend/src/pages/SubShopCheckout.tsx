import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, MessageCircle, ShieldCheck, Search, Sun, Moon, ShoppingCart } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { useCart } from '@/contexts/CartContext';
import { useAuth } from '@/hooks/useAuth';
import { useTheme } from '@/contexts/ThemeContext';
import { toast } from 'sonner';
import { apiCall } from '@/lib/api';
import { PaymentMethodSelector } from '@/components/payment/PaymentMethodSelector';

interface Shop {
  id: number | string;
  name: string;
  slug: string;
  logo: string | null;
  whatsapp_number: string | null;
  phone: string;
}

export default function SubShopCheckout() {
  const { shopId } = useParams();
  const { items, removeItem } = useCart();
  const { user, loading: authLoading } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const [shop, setShop] = useState<Shop | null>(null);
  const [loading, setLoading] = useState(true);
  const [paymentMethod, setPaymentMethod] = useState('monnify');
  const [isProcessing, setIsProcessing] = useState(false);

  const [formData, setFormData] = useState({
    firstName: '', lastName: '', email: '', phone: '', address: '', city: '', state: '',
  });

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

  useEffect(() => {
    if (!authLoading && !user) {
      navigate(`/signin?returnTo=/shop/${shopId}/checkout`);
    } else if (user && !formData.firstName) {
      const names = user.full_name ? user.full_name.split(' ') : [];
      setFormData(prev => ({
        ...prev,
        firstName: names[0] || '',
        lastName: names.slice(1).join(' ') || '',
        email: user.email || ''
      }));
    }
  }, [user, authLoading, navigate, formData.firstName, shopId]);

  const shopItems = items.filter(item => String(item.vendorId) === String(shop?.id));
  const subShopTotalPrice = shopItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const subShopTotalItems = shopItems.reduce((sum, item) => sum + item.quantity, 0);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const clearShopItems = () => {
    shopItems.forEach(item => removeItem(item.cartItemId));
  };

  const handleWhatsAppCheckout = () => {
    const itemsList = shopItems.map(item => `• ${item.name} x${item.quantity} - ₦${(item.price * item.quantity).toLocaleString()}`).join('\n');
    const addressStr = [formData.address, formData.city, formData.state].filter(Boolean).join(', ') || 'No address provided';
    const customerInfo = `\nCustomer: ${formData.firstName} ${formData.lastName}\nPhone: ${formData.phone}\nEmail: ${formData.email}\nAddress: ${addressStr}`;
    const message = `Hi! I'd like to place an order:\n\n${itemsList}\n\nTotal: ₦${subShopTotalPrice.toLocaleString()}\n${customerInfo}`;
    const targetNumber = shop?.whatsapp_number || shop?.phone;
    if (targetNumber) {
        window.open(`https://wa.me/${targetNumber.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(message)}`, '_blank');
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.firstName || !formData.lastName || !formData.email || !formData.phone) {
      toast.error('Please fill in all required fields');
      return;
    }
    setIsProcessing(true);
    try {
      const orderData = {
        full_name: `${formData.firstName} ${formData.lastName}`.trim(),
        email: formData.email,
        phone: formData.phone,
        address: [formData.address, formData.city, formData.state].filter(Boolean).join(', ') || 'No address provided',
        items: shopItems.map(item => ({
          product: item.id,
          quantity: item.quantity,
          size: item.size || null,
          color: item.color || null
        }))
      };

      const createdOrders = await apiCall('/orders/create/', 'POST', orderData);
      
      if (paymentMethod === 'whatsapp') {
          handleWhatsAppCheckout();
          toast.success('Order placed! Proceeding to WhatsApp...');
          clearShopItems();
          navigate('/my-orders?review=true');
          return;
      }

      const firstOrder = createdOrders[0];
      const paymentData = await apiCall('/payments/order/initiate/', 'POST', {
          order_id: firstOrder.id,
          provider: paymentMethod
      });

      if (paymentData.checkout_url) {
          clearShopItems(); // Clear items before redirecting
          window.location.href = paymentData.checkout_url;
      } else {
          toast.success('Order placed successfully! Please complete manual payment.');
          clearShopItems();
          navigate(`/payment/verify/${paymentData.reference}`);
      }
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to process order. Please try again.';
      toast.error(message);
    } finally {
      setIsProcessing(false);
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

  if (shopItems.length === 0) {
    return (
      <div className="min-h-screen flex flex-col">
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
            </div>
          </div>
        </header>

        <main className="flex-1 flex items-center justify-center bg-secondary/20">
          <div className="text-center px-4 py-12 bg-card rounded-xl border border-border">
            <ShieldCheck className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
            <h1 className="text-2xl font-medium mb-2">No items to checkout</h1>
            <p className="text-muted-foreground mb-6">Add items to your shop cart first</p>
            <Link to={`/shop/${shopId}`}>
              <Button size="lg">Return to Shop</Button>
            </Link>
          </div>
        </main>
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
          <Link to={`/shop/${shopId}/cart`} className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors mb-6">
            <ArrowLeft className="h-4 w-4" />
            Back to Cart
          </Link>

          <h1 className="text-2xl font-medium mb-6">Checkout ({shop.name})</h1>

          <form onSubmit={handleSubmit}>
            <div className="grid lg:grid-cols-[1fr_400px] gap-8">
              <div className="space-y-6">
                <Card>
                  <CardHeader><CardTitle className="text-lg">Customer Information</CardTitle></CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid sm:grid-cols-2 gap-4">
                      <div className="space-y-2"><Label htmlFor="firstName">First Name *</Label><Input id="firstName" name="firstName" value={formData.firstName} onChange={handleInputChange} required /></div>
                      <div className="space-y-2"><Label htmlFor="lastName">Last Name *</Label><Input id="lastName" name="lastName" value={formData.lastName} onChange={handleInputChange} required /></div>
                    </div>
                    <div className="grid sm:grid-cols-2 gap-4">
                      <div className="space-y-2"><Label htmlFor="email">Email *</Label><Input id="email" name="email" type="email" value={formData.email} onChange={handleInputChange} required /></div>
                      <div className="space-y-2"><Label htmlFor="phone">Phone Number *</Label><Input id="phone" name="phone" type="tel" value={formData.phone} onChange={handleInputChange} required /></div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader><CardTitle className="text-lg">Delivery Address</CardTitle></CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2"><Label htmlFor="address">Street Address</Label><Input id="address" name="address" value={formData.address} onChange={handleInputChange} /></div>
                    <div className="grid sm:grid-cols-2 gap-4">
                      <div className="space-y-2"><Label htmlFor="city">City</Label><Input id="city" name="city" value={formData.city} onChange={handleInputChange} /></div>
                      <div className="space-y-2"><Label htmlFor="state">State</Label><Input id="state" name="state" value={formData.state} onChange={handleInputChange} /></div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader><CardTitle className="text-lg">Payment Method</CardTitle></CardHeader>
                  <CardContent className="space-y-4">
                    <PaymentMethodSelector 
                      value={paymentMethod} 
                      onChange={setPaymentMethod} 
                      showWhatsApp={true}
                    />
                  </CardContent>
                </Card>
              </div>

              <div className="lg:sticky lg:top-24 h-fit">
                <Card>
                  <CardHeader><CardTitle className="text-lg">Order Summary</CardTitle></CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-3">
                      {shopItems.map(item => (
                        <div key={item.id} className="flex gap-3">
                          <div className="w-16 h-16 rounded-lg overflow-hidden bg-secondary shrink-0">
                            <img src={typeof item.image === 'string' ? item.image : (item.image && typeof item.image === 'object' && 'image' in item.image) ? (item.image as { image: string }).image : '/placeholder.svg'} alt={item.name} className="w-full h-full object-cover" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-sm line-clamp-1">{item.name}</p>
                            <p className="text-xs text-muted-foreground">Qty: {item.quantity}</p>
                            <p className="text-sm font-medium">₦{(item.price * item.quantity).toLocaleString()}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                    <Separator />
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm"><span className="text-muted-foreground">Subtotal</span><span>₦{subShopTotalPrice.toLocaleString()}</span></div>
                      <div className="flex justify-between text-sm"><span className="text-muted-foreground">Delivery</span><span className="text-success">Calculated after</span></div>
                    </div>
                    <Separator />
                    <div className="flex justify-between font-medium text-lg"><span>Total</span><span>₦{subShopTotalPrice.toLocaleString()}</span></div>
                    {paymentMethod === 'whatsapp' ? (
                      <Button type="button" variant="whatsapp" className="w-full" size="lg" onClick={handleWhatsAppCheckout}>
                        <MessageCircle className="h-5 w-5 mr-2" />Complete via WhatsApp
                      </Button>
                    ) : (
                      <Button type="submit" className="w-full" size="lg" disabled={isProcessing}>
                        {isProcessing ? 'Processing...' : `Pay ₦${subShopTotalPrice.toLocaleString()}`}
                      </Button>
                    )}
                    <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
                      <ShieldCheck className="h-4 w-4" />Secure checkout
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </form>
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
