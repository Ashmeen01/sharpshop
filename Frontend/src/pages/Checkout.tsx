import { useState, useEffect } from 'react';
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
import { useAuth } from '@/hooks/useAuth';
import { toast } from 'sonner';
import { apiCall } from '@/lib/api';
import { PaymentMethodSelector } from '@/components/payment/PaymentMethodSelector';

export default function Checkout() {
  const { items, totalPrice, clearCart } = useCart();
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [paymentMethod, setPaymentMethod] = useState('monnify');
  const [isProcessing, setIsProcessing] = useState(false);

  const [formData, setFormData] = useState({
    firstName: '', lastName: '', email: '', phone: '', address: '', city: '', state: '',
  });

  useEffect(() => {
    if (!loading && !user) {
      navigate('/signin');
    } else if (user && !formData.firstName) {
      const names = user.full_name ? user.full_name.split(' ') : [];
      setFormData(prev => ({
        ...prev,
        firstName: names[0] || '',
        lastName: names.slice(1).join(' ') || '',
        email: user.email || '',
        phone: user.phone_number || ''
      }));
    }
  }, [user, loading, navigate, formData.firstName]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleWhatsAppCheckout = () => {
    const itemsList = items.map(item => `• ${item.name} x${item.quantity} - ₦${(item.price * item.quantity).toLocaleString()}`).join('\n');
    const addressStr = [formData.address, formData.city, formData.state].filter(Boolean).join(', ') || 'No address provided';
    const customerInfo = `\nCustomer: ${formData.firstName} ${formData.lastName}\nPhone: ${formData.phone}\nEmail: ${formData.email}\nAddress: ${addressStr}`;
    const message = `Hi! I'd like to place an order:\n\n${itemsList}\n\nTotal: ₦${totalPrice.toLocaleString()}\n${customerInfo}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, '_blank');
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
        items: items.map(item => ({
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
          clearCart();
          navigate('/my-orders?review=true');
          return;
      }

      // Handle Automatic/Manual Payment for the first created order
      const firstOrder = createdOrders[0];
      
      let paymentData;
      if (paymentMethod === 'manual') {
          if (!(formData as any).proofFile) {
              toast.error('Please upload your payment proof for the manual transfer.');
              setIsProcessing(false);
              return;
          }
          const fd = new FormData();
          fd.append('order_id', firstOrder.id);
          fd.append('provider', paymentMethod);
          fd.append('proof_attachment', (formData as any).proofFile);
          paymentData = await apiCall('/payments/order/initiate/', 'POST', fd);
      } else {
          paymentData = await apiCall('/payments/order/initiate/', 'POST', {
              order_id: firstOrder.id,
              provider: paymentMethod
          });
      }

      if (paymentData.checkout_url) {
          window.location.href = paymentData.checkout_url;
      } else {
          toast.success('Order placed successfully! Please complete manual payment.');
          clearCart();
          navigate(`/payment/verify/${paymentData.reference}`);
      }
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to process order. Please try again.';
      toast.error(message);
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
            <h1 className="text-2xl font-medium mb-2">No items to checkout</h1>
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

          <h1 className="text-2xl font-medium mb-6">Checkout</h1>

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

                    {paymentMethod === 'manual' && (
                        <div className="space-y-4 mt-4 p-4 bg-amber-50 border border-amber-200 rounded-xl animate-in fade-in slide-in-from-top-2 duration-300">
                            <h4 className="text-sm font-bold text-amber-900 mb-2">Manual Bank Transfer Details</h4>
                            <div className="text-xs sm:text-sm text-amber-800 space-y-1 font-medium mb-4">
                                <p>Acc. Name: Kymetra Innovations LTD</p>
                                <p>Acc. No: 0134157161</p>
                                <p>Bank: Sterling Bank</p>
                                <div className="border-t border-amber-200 my-2 pt-2" />
                                <p>Acc. Name: Aminu Rabiu</p>
                                <p>Acc. No: 8035932192</p>
                                <p>Wallet: Opay</p>
                            </div>
                            
                            <div className="space-y-2">
                                <Label className="text-xs sm:text-sm font-semibold text-slate-700">Upload Proof of Payment</Label>
                                <div className="border-2 border-dashed border-slate-300 bg-white rounded-xl p-3 sm:p-4 text-center hover:bg-slate-50 transition-colors">
                                    <input 
                                        type="file" 
                                        className="hidden" 
                                        id="order-proof-upload"
                                        onChange={(e) => {
                                            const file = e.target.files?.[0];
                                            if (file) {
                                                setFormData(prev => ({ ...prev, proofFile: file }));
                                            }
                                        }}
                                    />
                                    <label htmlFor="order-proof-upload" className="cursor-pointer flex flex-col items-center gap-2">
                                        <div className="text-xs sm:text-sm">
                                            {(formData as any).proofFile ? (
                                                <span className="font-semibold text-slate-900 break-all">{(formData as any).proofFile.name}</span>
                                            ) : (
                                                <>
                                                    <span className="text-primary font-semibold hover:underline">Click to upload</span> your receipt/screenshot
                                                </>
                                            )}
                                        </div>
                                    </label>
                                </div>
                            </div>
                        </div>
                    )}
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
                            <img src={typeof item.image === 'string' ? item.image : (item.image as { image: string }).image} alt={item.name} className="w-full h-full object-cover" />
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
                    <div className="flex justify-between font-medium text-lg"><span>Total</span><span>₦{totalPrice.toLocaleString()}</span></div>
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
