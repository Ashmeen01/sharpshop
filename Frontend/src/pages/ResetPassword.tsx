import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { MasterNavbar } from '@/components/layout/MasterNavbar';
import { TopHeader } from '@/components/layout/TopHeader';
import { Footer } from '@/components/layout/Footer';

export default function ResetPassword() {
  const navigate = useNavigate();

  useEffect(() => {
    // Redirect immediately to forgot-password page since we use the modern OTP flow
    const timer = setTimeout(() => {
      navigate('/forgot-password', { replace: true });
    }, 1500);
    return () => clearTimeout(timer);
  }, [navigate]);

  return (
    <div className="min-h-screen bg-background font-outfit flex flex-col">
      <TopHeader />
      <MasterNavbar />
      
      <main className="flex-1 flex items-center justify-center bg-black/5 py-12 px-4 relative">
        <div className="absolute inset-0 bg-primary/5 pointer-events-none" />
        
        <Card className="w-full max-w-[440px] bg-card rounded-2xl shadow-2xl overflow-hidden border border-border/50 relative z-10 p-6 sm:p-8 text-center animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="space-y-4">
            <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary border-t-transparent mx-auto" />
            <CardHeader className="p-0">
              <CardTitle className="text-xl font-bold tracking-tight">Redirecting...</CardTitle>
              <CardDescription className="text-xs font-medium mt-1">
                We have upgraded to a secure OTP-based recovery system. We are redirecting you to the recovery page...
              </CardDescription>
            </CardHeader>
          </div>
        </Card>
      </main>

      <Footer />
    </div>
  );
}
