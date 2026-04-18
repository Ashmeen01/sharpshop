import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, CreditCard, Building2, MessageCircle, ShieldCheck } from 'lucide-react';
import { MasterNavbar } from '@/components/layout/MasterNavbar';
import { Footer } from '@/components/layout/Footer';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Separator } from '@/components/ui/separator';
import { useCart } from '@/contexts/CartContext';
import { toast } from 'sonner';
import { apiCall } from '@/lib/api';

export default function Checkout() {
  const { items, totalPrice, clearCart } = useCart();
  const navigate = useNavigate();
  const [paymentMethod, setPaymentMethod] = useState('monnify');
  const [isProcessing, setIsProcessing] = useState(false);

  const [formData, setFormData] = useState({
    firstName: '', lastName: '', email: '', phone: '', address: '', city: '', state: '',
  });

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleWhatsAppCheckout = () => {
    const itemsList = items.map(item => `• ${item.name} x${item.quantity} - ₦${(item.price * item.quantity).toLocaleString()}`).join('\n');
    const customerInfo = `\nCustomer: ${formData.firstName} ${formData.lastName}\nPhone: ${formData.phone}\nEmail: ${formData.email}\nAddress: ${formData.address}, ${formData.city}, ${formData.state}`;
    const message = `Hi! I'd like to place an order:\n\n${itemsList}\n\nTotal: ₦${totalPrice.toLocaleString()}\n${customerInfo}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, '_blank');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.firstName || !formData.lastName || !formData.email || !formData.phone || !formData.address) {
      toast.error('Please fill in all required fields');
      return;
    }
    setIsProcessing(true);
    try {
      const orderData = {
        full_name: `${formData.firstName} ${formData.lastName}`.trim(),
        email: formData.email,
        phone: formData.phone,
        address: `${formData.address}, ${formData.city}, ${formData.state}`,
        items: items.map(item => ({
          product: item.id,
          quantity: item.quantity,
          size: item.size || null,
          color: item.color || null
        }))
      };

      await apiCall('/orders/create/', 'POST', orderData);
      
      toast.success('Order placed successfully!');
      clearCart();
      navigate('/my-orders');
    } catch (error: any) {
      toast.error(error.message || 'Failed to process order. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="min-h-screen flex flex-col">
        <MasterNavbar />
        <main className="flex-1 flex items-center justify-center bg-secondary/20">
          <div className="text-center px-4">
            <ShieldCheck className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
            <h1 className="text-2xl font-bold mb-2">No items to checkout</h1>
            <p className="text-muted-foreground mb-6">Add items to your cart first</p>
            <Link to="/"><Button size="lg">Continue Shopping</Button></Link>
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
          <Link to="/cart" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors mb-6">
            <ArrowLeft className="h-4 w-4" />
            Back to Cart
          </Link>

          <h1 className="text-2xl font-bold mb-6">Checkout</h1>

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
                    <div className="space-y-2"><Label htmlFor="address">Street Address *</Label><Input id="address" name="address" value={formData.address} onChange={handleInputChange} required /></div>
                    <div className="grid sm:grid-cols-2 gap-4">
                      <div className="space-y-2"><Label htmlFor="city">City *</Label><Input id="city" name="city" value={formData.city} onChange={handleInputChange} required /></div>
                      <div className="space-y-2"><Label htmlFor="state">State *</Label><Input id="state" name="state" value={formData.state} onChange={handleInputChange} required /></div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader><CardTitle className="text-lg">Payment Method</CardTitle></CardHeader>
                  <CardContent>
                    <RadioGroup value={paymentMethod} onValueChange={setPaymentMethod} className="space-y-3">
                      <div className={`flex items-center space-x-3 p-4 rounded-lg border ${paymentMethod === 'monnify' ? 'border-primary bg-primary/5' : 'border-border'} cursor-pointer`}>
                        <RadioGroupItem value="monnify" id="monnify" />
                        <Label htmlFor="monnify" className="flex items-center gap-3 cursor-pointer flex-1">
                          <CreditCard className="h-5 w-5 text-primary" />
                          <div>
                            <p className="font-medium">Pay with Monnify</p>
                            <p className="text-sm text-muted-foreground">Instant account generated for secure payment</p>
                          </div>
                        </Label>
                      </div>
                      <div className={`flex items-center space-x-3 p-4 rounded-lg border ${paymentMethod === 'bank' ? 'border-primary bg-primary/5' : 'border-border'} cursor-pointer`}>
                        <RadioGroupItem value="bank" id="bank" />
                        <Label htmlFor="bank" className="flex items-center gap-3 cursor-pointer flex-1">
                          <Building2 className="h-5 w-5 text-primary" />
                          <div>
                            <p className="font-medium">Bank Transfer</p>
                            <p className="text-sm text-muted-foreground">Direct bank transfer or OPay</p>
                          </div>
                        </Label>
                      </div>
                      <div className={`flex items-center space-x-3 p-4 rounded-lg border ${paymentMethod === 'whatsapp' ? 'border-primary bg-primary/5' : 'border-border'} cursor-pointer`}>
                        <RadioGroupItem value="whatsapp" id="whatsapp" />
                        <Label htmlFor="whatsapp" className="flex items-center gap-3 cursor-pointer flex-1">
                          <MessageCircle className="h-5 w-5 text-success" />
                          <div>
                            <p className="font-medium">WhatsApp Checkout</p>
                            <p className="text-sm text-muted-foreground">Complete order via WhatsApp</p>
                          </div>
                        </Label>
                      </div>
                    </RadioGroup>
                  </CardContent>
                </Card>
              </div>

              <div className="lg:sticky lg:top-24 h-fit">
                <Card>
                  <CardHeader><CardTitle className="text-lg">Order Summary</CardTitle></CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-3">
                      {items.map(item => (
                        <div key={item.id} className="flex gap-3">
                          <div className="w-16 h-16 rounded-lg overflow-hidden bg-secondary shrink-0">
                            <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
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
                      <div className="flex justify-between text-sm"><span className="text-muted-foreground">Subtotal</span><span>₦{totalPrice.toLocaleString()}</span></div>
                      <div className="flex justify-between text-sm"><span className="text-muted-foreground">Delivery</span><span className="text-success">Calculated after</span></div>
                    </div>
                    <Separator />
                    <div className="flex justify-between font-bold text-lg"><span>Total</span><span>₦{totalPrice.toLocaleString()}</span></div>
                    {paymentMethod === 'whatsapp' ? (
                      <Button type="button" variant="whatsapp" className="w-full" size="lg" onClick={handleWhatsAppCheckout}>
                        <MessageCircle className="h-5 w-5 mr-2" />Complete via WhatsApp
                      </Button>
                    ) : (
                      <Button type="submit" className="w-full" size="lg" disabled={isProcessing}>
                        {isProcessing ? 'Processing...' : `Pay ₦${totalPrice.toLocaleString()}`}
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
      <Footer />
    </div>
  );
}
