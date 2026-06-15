import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { apiCall } from '@/lib/api';
import { MasterNavbar } from '@/components/layout/MasterNavbar';
import { Footer } from '@/components/layout/Footer';
import { Button } from '@/components/ui/button';
import { CheckCircle2, XCircle, Loader2, Clock } from 'lucide-react';
import { toast } from 'sonner';

export default function PaymentVerify() {
    const { reference } = useParams();
    const [status, setStatus] = useState<'verifying' | 'success' | 'failed' | 'pending'>('verifying');
    const [message, setMessage] = useState('Verifying your payment...');
    const navigate = useNavigate();

    useEffect(() => {
        if (!reference) return;

        const verify = async () => {
            try {
                const data = await apiCall(`/payments/verify/`, 'POST', { reference });
                if (data.verified || data.status === 'paid') {
                    setStatus('success');
                    setMessage('Payment successful! Your order/subscription is now active.');
                    toast.success('Payment verified successfully');
                } else if (data.status === 'pending') {
                    setStatus('pending');
                    setMessage('Your manual payment is awaiting verification from the admin.');
                } else {
                    setStatus('failed');
                    setMessage('We couldn\'t verify your payment. Please contact support.');
                }
            } catch (err) {
                setStatus('failed');
                setMessage('An error occurred during verification.');
            }
        };

        verify();
    }, [reference]);

    return (
        <div className="min-h-screen flex flex-col">
            <MasterNavbar />
            <main className="flex-1 flex items-center justify-center bg-secondary/20">
                <div className="max-w-md w-full mx-auto p-8 bg-white rounded-2xl shadow-xl text-center space-y-6">
                    {status === 'verifying' && <Loader2 className="h-16 w-16 mx-auto text-primary animate-spin" />}
                    {status === 'success' && <CheckCircle2 className="h-16 w-16 mx-auto text-success animate-bounce" />}
                    {status === 'failed' && <XCircle className="h-16 w-16 mx-auto text-destructive" />}
                    {status === 'pending' && <Clock className="h-16 w-16 mx-auto text-yellow-500 animate-pulse" />}

                    <h1 className="text-2xl font-medium uppercase tracking-tighter italic">
                        {status === 'verifying' ? 'Verifying Payment' : 
                         status === 'success' ? 'Payment Confirmed' : 
                         status === 'pending' ? 'Verification Pending' : 'Payment Failed'}
                    </h1>
                    <p className="text-muted-foreground font-medium">
                        {status === 'pending' ? (
                            <>
                                Your manual payment is awaiting verification from the admin.<br/><br/>
                                If you have any complaints, contact our support: <br/>
                                <span className="font-bold text-slate-900">+2348035932192</span> | <span className="font-bold text-slate-900">alameenrabiu99@gmail.com</span>
                            </>
                        ) : message}
                    </p>
                    
                    <div className="pt-4">
                        <Button onClick={() => navigate(status === 'success' || status === 'pending' ? '/my-orders?review=true' : '/')} className="w-full">
                            {status === 'success' || status === 'pending' ? 'Go to My Orders' : 'Back to Home'}
                        </Button>
                    </div>
                </div>
            </main>
            <Footer />
        </div>
    );
}
