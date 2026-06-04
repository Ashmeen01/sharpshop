import { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff, ArrowLeft, Mail, Lock, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { apiCall } from '@/lib/api';
import { showToast } from '@/lib/toast';
import { MasterNavbar } from '@/components/layout/MasterNavbar';
import { TopHeader } from '@/components/layout/TopHeader';
import { Footer } from '@/components/layout/Footer';

const authImages = [
  "https://images.unsplash.com/photo-1607082349566-187342175e2f?w=1000&h=1200&fit=crop",
  "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=1000&h=1200&fit=crop",
  "https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=1000&h=1200&fit=crop",
  "https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=1000&h=1200&fit=crop",
  "https://images.unsplash.com/photo-1483985988355-763728e1935b?w=1000&h=1200&fit=crop",
  "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=1000&h=1200&fit=crop",
  "https://images.unsplash.com/photo-1596462502278-27bf85033e5a?w=1000&h=1200&fit=crop",
  "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=1000&h=1200&fit=crop",
  "https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=1000&h=1200&fit=crop",
  "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=1000&h=1200&fit=crop",
  "https://images.unsplash.com/photo-1528701800487-ba01fea498c0?w=1000&h=1200&fit=crop",
  "https://images.unsplash.com/photo-1542838132-92c53300491e?w=1000&h=1200&fit=crop",
  "https://images.unsplash.com/photo-1546868871-af0de0ae72be?w=1000&h=1200&fit=crop",
  "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=1000&h=1200&fit=crop",
  "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=1000&h=1200&fit=crop"
];

export default function SignIn() {
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const returnTo = searchParams.get('returnTo');

  const [adIndex, setAdIndex] = useState(0);
  const [imageIndex, setImageIndex] = useState(0);
  const adverts = [
    "New: Standard & Premium plans now active!",
    "Vendors: Get 20% off your first month.",
    "African Hub: Scaling businesses globally."
  ];

  useEffect(() => {
    const timer = setInterval(() => {
      setAdIndex((prev) => (prev + 1) % adverts.length);
    }, 4000);
    const imgTimer = setInterval(() => {
      setImageIndex((prev) => (prev + 1) % authImages.length);
    }, 5000);
    return () => {
      clearInterval(timer);
      clearInterval(imgTimer);
    };
  }, [adverts.length]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const response = await apiCall('/auth/login/', 'POST', {
        email,
        password
      });

      if (response.access) {
        sessionStorage.setItem('access_token', response.access);
        if (response.refresh) {
          sessionStorage.setItem('refresh_token', response.refresh);
        }
        if (response.user) {
          sessionStorage.setItem('user_info', JSON.stringify(response.user));
        }
        showToast.success('Welcome back! 🙌', 'Login successful. Redirecting you now...');
        
        if (returnTo) {
          window.location.href = returnTo;
        } else if (response.user?.is_vendor) {
          if (response.user?.shop_slug) {
            window.location.href = `/shop/${response.user.shop_slug}`;
          } else {
            window.location.href = '/dashboard';
          }
        } else {
          window.location.href = '/';
        }
      } else {
        throw new Error('Invalid response from server');
      }
    } catch (err: unknown) {
      const error = err as Error;
      showToast.error('Login Failed', error.message || 'Invalid credentials. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background font-outfit">
      {/* Main Container */}
      <div className="min-h-screen flex flex-col">
        <TopHeader />
        <MasterNavbar />
        
        <main className="flex-1 flex items-center justify-center bg-black/5 py-12 px-4 relative">
          <div className="absolute inset-0 bg-primary/5 pointer-events-none" />
          
          <div className="grid grid-cols-1 lg:grid-cols-2 w-full max-w-[1000px] bg-card rounded-2xl shadow-2xl overflow-hidden border border-border/50 relative z-10 min-h-[600px]">
            
            {/* Left Panel: Full Image Slider */}
            <div className="hidden lg:flex flex-col items-center justify-center bg-black relative overflow-hidden">
              {authImages.map((imgSrc, i) => (
                <img 
                  key={i}
                  src={imgSrc}
                  alt={`Shopping Experience ${i}`}
                  className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-1000 ${
                    i === imageIndex ? 'opacity-50' : 'opacity-0 z-[-1]'
                  }`}
                />
              ))}
              <div className="relative z-10 p-12 text-center text-white">
                <h1 className="text-5xl font-medium tracking-tight mb-4 drop-shadow-[0_4px_4px_rgba(0,0,0,0.8)]">SharpShop</h1>
                <p className="text-lg text-white/90 font-medium drop-shadow-[0_2px_2px_rgba(0,0,0,0.8)] max-w-sm mx-auto">
                  The ultimate multi-vendor system to scale your business globally.
                </p>
              </div>
            </div>

            {/* Right Panel: Compact Form */}
            <div className="flex items-center justify-center p-8 lg:p-12 bg-card">
              <div className="w-full max-w-[360px] space-y-8 animate-in fade-in slide-in-from-right-4 duration-700">
                <div className="space-y-1">
                  <Link to="/" className="inline-flex items-center gap-1.5 text-xs text-primary font-medium hover:underline mb-2">
                    <ArrowLeft className="h-3 w-3" /> BACK TO HOME
                  </Link>
                  <h2 className="text-2xl font-medium tracking-tight text-foreground">Sign In</h2>
                  <p className="text-muted-foreground text-xs font-medium">Please enter your credentials.</p>
                </div>

                <Card className="border-0 shadow-none bg-transparent">
                  <CardContent className="p-0">
                    <form onSubmit={handleSubmit} className="space-y-4">
                      <div className="space-y-1.5">
                        <Label htmlFor="email" className="text-[11px] font-medium uppercase text-muted-foreground ml-1">Email Address</Label>
                        <div className="relative group">
                          <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground group-focus-within:text-primary transition-colors" />
                          <Input 
                            id="email" 
                            type="email" 
                            className="pl-9 h-10 text-sm border-muted-foreground/20 focus-visible:ring-primary/20 bg-background/50 rounded-lg"
                            value={email} 
                            onChange={(e) => setEmail(e.target.value)} 
                            required 
                          />
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <Label htmlFor="password" className="text-[11px] font-medium uppercase text-muted-foreground ml-1">Password</Label>
                        <div className="relative group">
                          <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground group-focus-within:text-primary transition-colors" />
                          <Input 
                            id="password" 
                            type={showPassword ? 'text' : 'password'} 
                            className="pl-9 pr-9 h-10 text-sm border-muted-foreground/20 focus-visible:ring-primary/20 bg-background/50 rounded-lg"
                            value={password} 
                            onChange={(e) => setPassword(e.target.value)} 
                            required 
                          />
                          <Button 
                            type="button" 
                            variant="ghost" 
                            size="icon" 
                            className="absolute right-0 top-0 h-full px-2 text-muted-foreground hover:bg-transparent" 
                            onClick={() => setShowPassword(!showPassword)}
                          >
                            {showPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                          </Button>
                        </div>
                        <div className="flex justify-end pr-1 pt-0.5">
                          <Link to="/forgot-password" className="text-[11px] font-medium text-primary hover:text-primary/70 transition-colors uppercase">
                            Forgot Password? / Recovery
                          </Link>
                        </div>
                      </div>

                      <Button type="submit" className="w-full h-10 text-sm font-medium shadow-lg shadow-primary/20 bg-primary hover:bg-primary/90 transition-all rounded-lg mt-2" disabled={isLoading}>
                        {isLoading ? (
                          <div className="flex items-center gap-2">
                            <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
                            Verifying...
                          </div>
                        ) : 'ACCESS ACCOUNT'}
                      </Button>
                    </form>

                    <div className="mt-6 text-center border-t border-dashed border-muted-foreground/20 pt-4">
                      <p className="text-xs text-muted-foreground font-medium">
                        NO ACCOUNT?{' '}
                        <Link to={returnTo ? `/signup?returnTo=${encodeURIComponent(returnTo)}` : "/signup"} className="text-primary font-medium hover:underline ml-1 uppercase tracking-tighter">
                          Create one now
                        </Link>
                      </p>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
        </main>
      </div>

      <Footer />
    </div>
  );
}



