import { useState, useEffect } from 'react';
import { apiCall } from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { CheckCircle2, ShieldCheck, Zap } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';

export default function SubscriptionSelect({ onUpdate }: { onUpdate: () => void }) {
    const [plans, setPlans] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [claiming, setClaiming] = useState(false);
    const [submitting, setSubmitting] = useState<number | null>(null);
    const { toast } = useToast();

    useEffect(() => {
        apiCall('/subscription/plans/', 'GET')
            .then(data => setPlans(data))
            .catch(console.error)
            .finally(() => setLoading(false));
    }, []);

    const handleSubscribe = async (planId: number) => {
        setSubmitting(planId);
        try {
            await apiCall('/subscription/subscribe/', 'POST', { plan_id: planId });
            toast({
                title: "Plan Selected",
                description: "You have successfully locked in your plan. Redirecting to payment..."
            });
            setTimeout(() => onUpdate(), 1000);
        } catch (err: any) {
            toast({ variant: "destructive", title: "Error", description: err.message });
        } finally {
            setSubmitting(null);
        }
    };

    const handleClaimTrial = async () => {
        setClaiming(true);
        try {
            await apiCall('/vendors/claim-trial/', 'POST');
            toast({
                title: "Welcome to the Tribe!",
                description: "Your 30-day free trial has been activated. Redirecting to dashboard..."
            });
            setTimeout(() => onUpdate(), 1500);
        } catch (err: any) {
            toast({ variant: "destructive", title: "Trial Error", description: err.message });
        } finally {
            setClaiming(false);
        }
    };

    if (loading) return (
        <div className="min-h-screen flex items-center justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        </div>
    );

    return (
        <div className="min-h-screen bg-secondary/30 py-16 px-4 flex flex-col items-center">
            <div className="max-w-4xl w-full space-y-12 animate-in fade-in slide-in-from-bottom-8 duration-700">
                <div className="text-center space-y-4">
                     <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent italic">
                        Accelerate Your Sales
                     </h1>
                     <p className="text-muted-foreground text-lg max-w-2xl mx-auto font-medium">
                        Choose the partner that fits your ambition. From local setup to global dominance, we've got you covered.
                     </p>
                </div>

                <div className="grid md:grid-cols-2 gap-8">
                    {plans.map((plan) => (
                        <Card key={plan.id} className={`relative overflow-hidden group hover:shadow-2xl transition-all duration-300 border-2 ${
                            plan.is_premium ? 'border-primary shadow-primary/10' : 'border-transparent'
                        }`}>
                            {plan.is_premium && (
                                <div className="absolute top-0 right-0 bg-primary text-primary-foreground px-4 py-1.5 rounded-bl-xl text-[10px] font-black uppercase tracking-widest flex items-center gap-1 shadow-lg">
                                    <Zap className="w-3 h-3 fill-current" /> Most Popular
                                </div>
                            )}
                            <CardHeader className="pb-8">
                                <CardTitle className="text-3xl font-bold">{plan.name}</CardTitle>
                                <CardDescription className="text-base font-medium">{plan.description}</CardDescription>
                                <div className="mt-6 flex items-baseline gap-1">
                                    <span className="text-5xl font-black tracking-tighter italic">₦{parseInt(plan.price).toLocaleString()}</span>
                                    <span className="text-muted-foreground font-bold">/mo</span>
                                </div>
                            </CardHeader>
                            <CardContent className="space-y-8">
                                <ul className="space-y-4">
                                    <li className="flex items-center gap-3 text-sm font-semibold">
                                        <div className="bg-primary/10 p-1 rounded-full"><CheckCircle2 className="text-primary w-4 h-4"/></div>
                                        Verified Business Status
                                    </li>
                                    <li className="flex items-center gap-3 text-sm font-semibold">
                                        <div className="bg-primary/10 p-1 rounded-full"><CheckCircle2 className="text-primary w-4 h-4"/></div>
                                        Unlimited Inventory Access
                                    </li>
                                    {plan.is_premium && (
                                        <li className="flex items-center gap-3 text-sm font-bold text-primary">
                                            <div className="bg-primary/20 p-1 rounded-full"><ShieldCheck className="text-primary w-4 h-4"/></div>
                                            Priority Global Spotlight
                                        </li>
                                    )}
                                </ul>
                                <Button 
                                    className="w-full h-12 text-base font-bold rounded-xl shadow-lg transition-transform active:scale-95" 
                                    variant={plan.is_premium ? 'default' : 'outline'}
                                    disabled={submitting !== null || claiming}
                                    onClick={() => handleSubscribe(plan.id)}
                                >
                                    {submitting === plan.id ? (
                                        <div className="flex items-center gap-2">
                                            <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                                            Processing...
                                        </div>
                                    ) : 'Get Started Now'}
                                </Button>
                            </CardContent>
                        </Card>
                    ))}
                </div>

                <div className="pt-8 border-t border-border flex flex-col items-center gap-6">
                    <div className="flex flex-col items-center gap-2">
                        <p className="text-muted-foreground font-bold text-sm tracking-wide">NOT READY TO COMMIT?</p>
                        <Button 
                            variant="link" 
                            className="text-primary font-black text-lg h-auto p-0 hover:no-underline group"
                            onClick={handleClaimTrial}
                            disabled={claiming || submitting !== null}
                        >
                            <span className="relative">
                                Claim 30 days free trial
                                <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-primary transition-all duration-300 group-hover:w-full" />
                            </span>
                        </Button>
                    </div>
                    <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-[0.2em]">
                        One-time offer for new partners only. Terms apply.
                    </p>
                </div>
            </div>
        </div>
    );
}
