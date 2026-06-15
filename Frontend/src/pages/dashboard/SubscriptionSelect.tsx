import { useState, useEffect } from 'react';
import { apiCall } from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { CheckCircle2, ShieldCheck, Zap, LogOut, UploadCloud } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { useAuth } from '@/hooks/useAuth';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { PaymentMethodSelector } from '@/components/payment/PaymentMethodSelector';
import { Label } from '@/components/ui/label';

interface Settings {
  first_payment_amount: string;
  renewal_amount: string;
  trial_duration_days: number;
}

export default function SubscriptionSelect({ onUpdate }: { onUpdate: () => void }) {
    const [settings, setSettings] = useState<Settings | null>(null);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
    const [paymentMethod, setPaymentMethod] = useState('monnify');
    const [proofFile, setProofFile] = useState<File | null>(null);
    const { toast } = useToast();
    const { signOut, user } = useAuth();

    useEffect(() => {
        apiCall('/subscription/settings/', 'GET')
            .then(data => {
                setSettings(data);
            })
            .catch(console.error)
            .finally(() => setLoading(false));
    }, []);

    const handleSubscribeClick = () => {
        setIsPaymentModalOpen(true);
    };

    const handleSubscribe = async () => {
        if (paymentMethod === 'manual' && !proofFile) {
            toast({ variant: "destructive", title: "Required", description: "Please upload your payment proof." });
            return;
        }

        setSubmitting(true);
        try {
            let data;
            if (paymentMethod === 'manual') {
                const formData = new FormData();
                formData.append('provider', paymentMethod);
                formData.append('proof_attachment', proofFile as File);
                data = await apiCall('/payments/subscription/initiate/', 'POST', formData);
            } else {
                data = await apiCall('/payments/subscription/initiate/', 'POST', { provider: paymentMethod });
            }

            if (data.checkout_url) {
                toast({
                    title: "Redirecting...",
                    description: "Taking you to our secure payment gateway."
                });
                window.location.href = data.checkout_url;
            } else if (data.provider === 'manual' || paymentMethod === 'manual') {
                toast({
                    title: "Action Required",
                    description: "Your proof of payment has been submitted and is under review."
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

    // Use renewal amount if vendor has paid before, otherwise first payment amount
    const priceToPay = user?.has_completed_first_payment ? settings?.renewal_amount : settings?.first_payment_amount;

    if (loading) return (
        <div className="min-h-screen flex items-center justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        </div>
    );

    return (
        <div className="min-h-screen bg-[#F8FAFC] py-8 lg:py-16 px-4 flex flex-col items-center justify-center">
            <div className="max-w-5xl w-full grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-16 items-center animate-in fade-in slide-in-from-bottom-8 duration-700">
                {/* LEFT SIDE: Status & Description */}
                <div className="space-y-6 lg:space-y-8 text-center lg:text-left">
                    <div className="space-y-4">
                        <div className="inline-flex items-center gap-2 bg-red-50 text-red-600 px-4 py-2 rounded-full font-medium text-sm shadow-sm">
                            <ShieldCheck className="w-5 h-5" />
                            Trial Expired
                        </div>
                        <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl lg:text-5xl xl:text-6xl">
                            Subscription Required
                        </h1>
                        <p className="text-slate-600 text-base lg:text-lg leading-relaxed max-w-lg mx-auto lg:mx-0">
                            Your free trial has ended. Subscribe to continue managing your shop, uploading products, receiving orders, and selling through the Starnoor marketplace.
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
                    <CardHeader className="pb-6 pt-12 px-6 lg:px-8">
                        <CardTitle className="text-xl lg:text-2xl font-bold text-slate-900">Platform Subscription</CardTitle>
                        <CardDescription className="text-sm lg:text-base font-medium mt-2">Full platform access</CardDescription>
                        <div className="mt-6 lg:mt-8 flex flex-col gap-1">
                            <div className="flex items-baseline gap-1">
                                <span className="text-4xl lg:text-5xl font-bold tracking-tighter text-slate-900">
                                    ₦{parseFloat(priceToPay || '0').toLocaleString()}
                                </span>
                                <span className="text-slate-500 font-medium text-base lg:text-lg">/month</span>
                            </div>
                            <span className="text-xs lg:text-sm text-slate-500 font-medium">Just ₦{(parseFloat(priceToPay || '0') / 30).toFixed(0)} per day</span>
                        </div>
                    </CardHeader>
                    <CardContent className="space-y-6 lg:space-y-8 px-6 lg:px-8 pb-8 lg:pb-10">
                        <ul className="space-y-3 lg:space-y-4">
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
                                    <div className="bg-primary/10 p-1 rounded-full shrink-0">
                                        <CheckCircle2 className="text-primary w-3.5 h-3.5"/>
                                    </div>
                                    <span className="leading-snug">{feature}</span>
                                </li>
                            ))}
                        </ul>
                        <Button 
                            className="w-full h-12 lg:h-14 text-base lg:text-lg font-bold rounded-xl shadow-lg hover:shadow-primary/25 transition-all" 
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
                <DialogContent className="w-[calc(100vw-2rem)] sm:w-[95vw] max-w-[450px] max-h-[85vh] sm:max-h-[90vh] p-0 overflow-y-auto rounded-[1.25rem] sm:rounded-[1.5rem] lg:rounded-[2rem] border-none shadow-2xl mx-auto">
                    <DialogHeader className="p-5 sm:p-6 lg:p-8 bg-slate-50 pb-4 sm:pb-5 lg:pb-6 border-b border-border sticky top-0 z-10 shrink-0">
                        <DialogTitle className="text-lg sm:text-xl lg:text-2xl font-bold text-slate-900">Finalize Payment</DialogTitle>
                        <DialogDescription className="text-xs sm:text-sm font-medium text-slate-500 mt-1 sm:mt-2">
                            Platform Subscription
                        </DialogDescription>
                    </DialogHeader>
                    
                    <div className="p-4 sm:p-6 lg:p-8 pt-4 sm:pt-6 space-y-4 sm:space-y-5 lg:space-y-6 bg-white overflow-y-auto">
                        <PaymentMethodSelector value={paymentMethod} onChange={setPaymentMethod} />
                        
                        {paymentMethod === 'manual' && (
                            <div className="space-y-4 sm:space-y-5 animate-in fade-in slide-in-from-top-2 duration-300">
                                <div className="bg-amber-50 border border-amber-200 p-4 rounded-xl">
                                    <h4 className="text-sm font-bold text-amber-900 mb-2">Manual Bank Transfer Details</h4>
                                    <div className="text-xs sm:text-sm text-amber-800 space-y-1 font-medium">
                                        <p>Acc. Name: Kymetra Innovations LTD</p>
                                        <p>Acc. No: 0134157161</p>
                                        <p>Bank: Sterling Bank</p>
                                        <div className="border-t border-amber-200 my-2 pt-2" />
                                        <p>Acc. Name: Aminu Rabiu</p>
                                        <p>Acc. No: 8035932192</p>
                                        <p>Wallet: Opay</p>
                                    </div>
                                </div>
                                
                                <div className="space-y-2">
                                    <Label className="text-xs sm:text-sm font-semibold text-slate-700">Upload Proof of Payment</Label>
                                    <div className="border-2 border-dashed border-slate-300 rounded-xl p-3 sm:p-4 text-center hover:bg-slate-50 transition-colors">
                                        <input 
                                            type="file" 
                                            className="hidden" 
                                            id="proof-upload"
                                            onChange={(e) => setProofFile(e.target.files?.[0] || null)}
                                        />
                                        <label htmlFor="proof-upload" className="cursor-pointer flex flex-col items-center gap-2">
                                            <div className="bg-primary/10 p-2 sm:p-3 rounded-full text-primary">
                                                <UploadCloud className="w-5 h-5 sm:w-6 sm:h-6" />
                                            </div>
                                            <div className="text-xs sm:text-sm">
                                                {proofFile ? (
                                                    <span className="font-semibold text-slate-900 break-all">{proofFile.name}</span>
                                                ) : (
                                                    <>
                                                        <span className="text-primary font-semibold hover:underline">Click to upload</span> or drag and drop your receipt/screenshot
                                                    </>
                                                )}
                                            </div>
                                        </label>
                                    </div>
                                </div>
                            </div>
                        )}

                        <div className="bg-slate-50 p-4 sm:p-5 rounded-xl sm:rounded-2xl border border-border flex justify-between items-center mt-2">
                             <div>
                                <p className="text-[9px] sm:text-[10px] font-bold uppercase text-slate-500 tracking-widest mb-1">Total to Invest</p>
                                <p className="text-lg sm:text-xl lg:text-2xl font-bold text-slate-900">₦{parseFloat(priceToPay || '0').toLocaleString()}</p>
                             </div>
                             <ShieldCheck className="h-6 w-6 sm:h-8 sm:w-8 lg:h-10 lg:w-10 text-primary/40 shrink-0" />
                        </div>
                    </div>

                    <DialogFooter className="p-4 sm:p-6 lg:p-8 flex flex-col-reverse sm:flex-row gap-2 sm:gap-3 bg-white sticky bottom-0 z-10 border-t border-slate-100 shrink-0">
                        <Button 
                            variant="ghost" 
                            onClick={() => setIsPaymentModalOpen(false)}
                            className="font-medium rounded-xl h-11 sm:h-12 bg-slate-100 hover:bg-slate-200 w-full sm:w-auto text-sm sm:text-base mt-2 sm:mt-0"
                        >
                            Cancel
                        </Button>
                        <Button 
                            onClick={handleSubscribe} 
                            disabled={submitting}
                            className="flex-1 h-11 sm:h-12 text-sm sm:text-base font-bold rounded-xl shadow-md w-full"
                        >
                            {submitting ? 'Processing...' : 'Confirm & Pay'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
