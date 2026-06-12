import { useState, useEffect } from 'react';
import { apiCall } from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { CheckCircle2, ShieldCheck, Zap, LogOut } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { useAuth } from '@/hooks/useAuth';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { PaymentMethodSelector } from '@/components/payment/PaymentMethodSelector';

interface Plan {
  id: number;
  name: string;
  description: string;
  price: string;
  is_premium: boolean;
}

export default function SubscriptionSelect({ onUpdate }: { onUpdate: () => void }) {
    const [plan, setPlan] = useState<Plan | null>(null);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
    const [paymentMethod, setPaymentMethod] = useState('monnify');
    const { toast } = useToast();
    const { signOut } = useAuth();

    useEffect(() => {
        apiCall('/subscription/plans/', 'GET')
            .then(data => {
                const standardPlan = data.find((p: Plan) => p.name.toLowerCase() === 'standard') || data[0];
                setPlan(standardPlan);
            })
            .catch(console.error)
            .finally(() => setLoading(false));
    }, []);

    const handleSubscribeClick = () => {
        setIsPaymentModalOpen(true);
    };

    const handleSubscribe = async () => {
        if (!plan) return;
        setSubmitting(true);
        try {
            const data = await apiCall('/payments/subscription/initiate/', 'POST', { 
                plan_id: plan.id,
                provider: paymentMethod
            });

            if (data.checkout_url) {
                toast({
                    title: "Redirecting...",
                    description: "Taking you to our secure payment gateway."
                });
                window.location.href = data.checkout_url;
            } else if (data.provider === 'manual' || paymentMethod === 'manual') {
                toast({
                    title: "Action Required",
                    description: "Please complete the bank transfer and contact support with your reference."
                });
                setIsPaymentModalOpen(false);
                window.location.href = `/payment/verify/${data.reference}`;
            }
        } catch (err: any) {
            toast({ variant: "destructive", title: "Error", description: err.message || "Payment initiation failed." });
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) return (
        <div className="min-h-screen flex items-center justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        </div>
    );

    return (
        <div className="min-h-screen bg-[#F8FAFC] py-16 px-4 flex flex-col items-center justify-center">
            <div className="max-w-5xl w-full grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-16 items-center animate-in fade-in slide-in-from-bottom-8 duration-700">
                {/* LEFT SIDE: Status & Description */}
                <div className="space-y-8">
                    <div className="space-y-4">
                        <div className="inline-flex items-center gap-2 bg-red-50 text-red-600 px-4 py-2 rounded-full font-medium text-sm shadow-sm">
                            <ShieldCheck className="w-5 h-5" />
                            Trial Expired
                        </div>
                        <h1 className="text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl lg:text-6xl">
                            Subscription Required
                        </h1>
                        <p className="text-slate-600 text-lg leading-relaxed max-w-lg">
                            Your free trial has ended. Subscribe to continue managing your shop, uploading products, receiving orders, and selling through the SharpShop marketplace.
                        </p>
                    </div>

                    <div className="space-y-4">
                        <Button variant="ghost" className="text-slate-500 hover:text-slate-800" onClick={signOut}>
                            <LogOut className="w-4 h-4 mr-2" /> Sign Out
                        </Button>
                    </div>
                </div>

                {/* RIGHT SIDE: Standard Plan Card */}
                <Card className="relative overflow-hidden border-2 border-primary shadow-2xl shadow-primary/10 bg-white rounded-[2rem]">
                    <div className="absolute top-0 right-0 bg-primary text-white px-5 py-2 rounded-bl-2xl text-[10px] font-bold uppercase tracking-widest flex items-center gap-1 shadow-md">
                        <Zap className="w-3 h-3 fill-current" /> All Access
                    </div>
                    <CardHeader className="pb-6 pt-12 px-8">
                        <CardTitle className="text-2xl font-bold text-slate-900">Standard Vendor Subscription</CardTitle>
                        <CardDescription className="text-base font-medium mt-2">Full platform access</CardDescription>
                        <div className="mt-8 flex flex-col gap-1">
                            <div className="flex items-baseline gap-1">
                                <span className="text-5xl font-bold tracking-tighter text-slate-900">₦9,000</span>
                                <span className="text-slate-500 font-medium text-lg">/month</span>
                            </div>
                            <span className="text-sm text-slate-500 font-medium">Just ₦300 per day (₦300 × 30 days)</span>
                        </div>
                    </CardHeader>
                    <CardContent className="space-y-8 px-8 pb-10">
                        <ul className="space-y-4">
                            {[
                                "Verified Vendor Status",
                                "Personal Online Shop",
                                "Unlimited Product Uploads",
                                "Marketplace Visibility",
                                "Order Management",
                                "Customer Management",
                                "Inventory Access (when enabled)",
                                "Future WhatsApp Commerce Integration"
                            ].map((feature, idx) => (
                                <li key={idx} className="flex items-center gap-3 text-sm font-medium text-slate-700">
                                    <div className="bg-primary/10 p-1.5 rounded-full shrink-0">
                                        <CheckCircle2 className="text-primary w-4 h-4"/>
                                    </div>
                                    {feature}
                                </li>
                            ))}
                        </ul>
                        <Button 
                            className="w-full h-14 text-lg font-bold rounded-xl shadow-lg hover:shadow-primary/25 transition-all" 
                            disabled={submitting}
                            onClick={handleSubscribeClick}
                        >
                            {submitting ? 'Processing...' : 'Subscribe Now'}
                        </Button>
                    </CardContent>
                </Card>
            </div>

            {/* Payment Modal */}
            <Dialog open={isPaymentModalOpen} onOpenChange={setIsPaymentModalOpen}>
                <DialogContent className="sm:max-w-[450px] p-0 overflow-hidden rounded-[2rem] border-none shadow-2xl">
                    <DialogHeader className="p-8 bg-slate-50 pb-6 border-b border-border">
                        <DialogTitle className="text-2xl font-bold text-slate-900">Finalize Payment</DialogTitle>
                        <DialogDescription className="text-sm font-medium text-slate-500 mt-2">
                            Standard Vendor Subscription
                        </DialogDescription>
                    </DialogHeader>
                    
                    <div className="p-8 pt-6 space-y-6 bg-white">
                        <PaymentMethodSelector value={paymentMethod} onChange={setPaymentMethod} />
                        
                        <div className="bg-slate-50 p-5 rounded-2xl border border-border flex justify-between items-center">
                             <div>
                                <p className="text-[10px] font-bold uppercase text-slate-500 tracking-widest mb-1">Total to Invest</p>
                                <p className="text-2xl font-bold text-slate-900">₦9,000</p>
                             </div>
                             <ShieldCheck className="h-10 w-10 text-primary/40" />
                        </div>
                    </div>

                    <DialogFooter className="p-8 pt-0 flex-col sm:flex-row gap-3 bg-white">
                        <Button 
                            variant="ghost" 
                            onClick={() => setIsPaymentModalOpen(false)}
                            className="font-medium rounded-xl h-12 bg-slate-100 hover:bg-slate-200"
                        >
                            Cancel
                        </Button>
                        <Button 
                            onClick={handleSubscribe} 
                            disabled={submitting}
                            className="flex-1 h-12 text-base font-bold rounded-xl shadow-md"
                        >
                            {submitting ? 'Processing...' : 'Confirm & Pay'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
