import { Link, useNavigate } from 'react-router-dom';
import { Trash2, Minus, Plus, ShoppingBag, MessageCircle, ArrowLeft } from 'lucide-react';
import { MasterNavbar } from '@/components/layout/MasterNavbar';
import { Footer } from '@/components/layout/Footer';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useCart } from '@/contexts/CartContext';
import { normaliseColorName, colorNameToHex } from '@/lib/colorNames';
import { useAuth } from '@/hooks/useAuth';

export default function Cart() {
  const { items, removeItem, updateQuantity, totalPrice, clearCart } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();

  const handleWhatsAppCheckout = () => {
    if (!user) {
      navigate('/signin');
      return;
    }
    const itemsList = items.map(item =>
      `• ${item.name} x${item.quantity} - ₦${(item.price * item.quantity).toLocaleString()}`
    ).join('\n');
    const message = `Hi! I'd like to order:\n\n${itemsList}\n\nTotal: ₦${totalPrice.toLocaleString()}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, '_blank');
  };

  if (items.length === 0) {
    return (
      <div className="min-h-screen flex flex-col">
        <MasterNavbar />
        <main className="flex-1 flex items-center justify-center bg-secondary/20">
          <div className="text-center px-4">
            <ShoppingBag className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
            <h1 className="text-2xl font-medium mb-2">Your cart is empty</h1>
            <p className="text-muted-foreground mb-6">Start shopping to add items to your cart</p>
            <Link to="/">
              <Button size="lg">Continue Shopping</Button>
            </Link>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <MasterNavbar />
      <main className="flex-1 bg-secondary/20">
        <div className="container-main py-8">
          <Link to="/" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors mb-6">
            <ArrowLeft className="h-4 w-4" />
            Continue Shopping
          </Link>

          <div className="flex items-center justify-between mb-6">
            <h1 className="text-2xl font-medium">
              Shopping Cart{' '}
              <span className="text-muted-foreground text-lg font-normal">
                ({items.length} {items.length === 1 ? 'item' : 'items'})
              </span>
            </h1>
            <Button
              variant="ghost"
              size="sm"
              className="text-destructive hover:text-destructive text-xs"
              onClick={clearCart}
            >
              Clear Cart
            </Button>
          </div>

          <div className="grid lg:grid-cols-[1fr_380px] gap-8">
            {/* Cart Items */}
            <div className="space-y-4">
              {items.map(item => (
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
                              to={`/product/${item.id}`}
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

                        {/* Variant Badges – always convert hex to color name */}
                        {(item.size || item.color) && (
                          <div className="flex flex-wrap gap-1.5 mt-2">
                            {item.size && (
                              <span className="inline-flex items-center gap-1 text-xs bg-slate-100 text-slate-700 border border-slate-200 px-2 py-0.5 rounded-md font-medium">
                                Size: <strong>{item.size}</strong>
                              </span>
                            )}
                            {item.color && (
                              <span className="inline-flex items-center gap-1.5 text-xs bg-slate-100 text-slate-700 border border-slate-200 px-2 py-0.5 rounded-md font-medium">
                                {/* Colour swatch dot */}
                                <span
                                  className="h-3 w-3 rounded-full border border-slate-300 shrink-0 inline-block"
                                  style={{ backgroundColor: colorNameToHex(normaliseColorName(item.color)) }}
                                />
                                {/* Always show a human-readable name, converting hex if needed */}
                                <strong>{normaliseColorName(item.color)}</strong>
                              </span>
                            )}
                          </div>
                        )}

                        <div className="flex items-center justify-between mt-3">
                          {/* Quantity Controls with editable input */}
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
                        Subtotal ({items.reduce((s, i) => s + i.quantity, 0)} items)
                      </span>
                      <span>₦{totalPrice.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Deleteivery</span>
                      <span className="text-green-600 font-medium">Calculated at checkout</span>
                    </div>
                    <div className="border-t border-border pt-3">
                      <div className="flex justify-between font-medium text-lg">
                        <span>Total</span>
                        <span>₦{totalPrice.toLocaleString()}</span>
                      </div>
                    </div>
                  </div>
                  <div className="space-y-3">
                    <Link to={user ? "/checkout" : "/signin"} className="block">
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
        </div>
      </main>
      <Footer />
    </div>
  );
}
