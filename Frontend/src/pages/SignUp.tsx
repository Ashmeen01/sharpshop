import { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff, ArrowLeft, User, Briefcase, Mail, Phone, Lock, Home, MapPin, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { apiCall } from '@/lib/api';
import { showToast } from '@/lib/toast';
import { MasterNavbar } from '@/components/layout/MasterNavbar';
import { TopHeader } from '@/components/layout/TopHeader';
import { Footer } from '@/components/layout/Footer';

const authImages = [
  "https://images.unsplash.com/photo-1483985988355-763728e1935b?w=1000&h=1200&fit=crop",
  "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=1000&h=1200&fit=crop",
  "https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=1000&h=1200&fit=crop",
  "https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=1000&h=1200&fit=crop",
  "https://images.unsplash.com/photo-1607082349566-187342175e2f?w=1000&h=1200&fit=crop",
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

export default function SignUp() {
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState<'customer'|'vendor'>('customer');
  const [isLoading, setIsLoading] = useState(false);
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const returnTo = searchParams.get('returnTo');

  // Form states
  const [fullName, setFullName] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [state, setState] = useState('');
  const [lga, setLga] = useState('');
  const [address, setAddress] = useState('');

  const [statesList, setStatesList] = useState<string[]>([]);
  const [lgasList, setLgasList] = useState<string[]>([]);

  useEffect(() => {
    if (role === 'vendor') {
      apiCall('/vendors/states/', 'GET')
        .then((data) => setStatesList(data as string[]))
        .catch(console.error);
    }
  }, [role]);

  useEffect(() => {
    if (state) {
      apiCall(`/vendors/lgas/?state=${encodeURIComponent(state)}`, 'GET')
        .then((data) => setLgasList(data as string[]))
        .catch(console.error);
    } else {
      setLgasList([]);
    }
  }, [state]);

  const [adIndex, setAdIndex] = useState(0);
  const [imageIndex, setImageIndex] = useState(0);
  const adverts = [
    "Join 500+ Active Vendors today!",
    "Secure Payments & Global Delivery.",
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
    setFormError('');
    setFormSuccess('');

    try {
      let loginEmail = email;
      if (role === 'customer') {
          if (password !== confirmPassword) {
            throw new Error("Passwords do not match.");
          }
          const combinedFullName = `${firstName} ${lastName}`.trim();
          await apiCall('/auth/register/customer/', 'POST', {
            email: email,
            full_name: combinedFullName,
            phone_number: phone,
            password,
          });
          loginEmail = email;
      } else {
          await apiCall('/auth/register/vendor/', 'POST', {
            email,
            password,
            full_name: fullName,
            phone: phone,
            business_name: businessName,
            state: state,
            local_government: lga,
            address: address
          });
      }

      // Auto Login
      const loginResponse = await apiCall('/auth/login/', 'POST', {
        email: loginEmail,
        password
      });

      if (loginResponse.access) {
        sessionStorage.setItem('access_token', loginResponse.access);
        if (loginResponse.refresh) {
          sessionStorage.setItem('refresh_token', loginResponse.refresh);
        }
        if (loginResponse.user) {
          sessionStorage.setItem('user_info', JSON.stringify(loginResponse.user));
        }
      }

      setFormSuccess("Registration successful! Automatic login complete. Re-routing...");
      showToast.success('Account Created! 🎉', 'Welcome to Starnoor. Redirecting you now...');
      
      // Small delay so they can read the success message before redirect
      setTimeout(() => { 
        if (returnTo) {
          window.location.href = returnTo;
        } else if (loginResponse.user?.is_vendor) {
          if (loginResponse.user?.shop_slug) {
            window.location.href = `/shop/${loginResponse.user.shop_slug}`;
          } else {
            window.location.href = '/dashboard';
          }
        } else {
          window.location.href = '/'; 
        }
      }, 1500);
    } catch (err: unknown) {
      const error = err as Error;
      setFormError(error.message || "Registration failed. Please check your data.");
      showToast.error('Registration Failed', error.message || 'Please check your details and try again.');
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
          
          <div className="grid grid-cols-1 lg:grid-cols-2 w-full max-w-[1000px] bg-card rounded-2xl shadow-2xl overflow-hidden border border-border/50 relative z-10">
            
            {/* Left Panel: Full Image Slider */}
            <div className="hidden lg:flex flex-col items-center justify-center bg-black relative overflow-hidden">
              {authImages.map((imgSrc, i) => (
                <img 
                  key={i}
                  src={imgSrc}
                  alt={`Join Us ${i}`}
                  className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-1000 ${
                    i === imageIndex ? 'opacity-50' : 'opacity-0 z-[-1]'
                  }`}
                />
              ))}
              <div className="relative z-10 p-12 text-center text-white">
                <h1 className="text-5xl font-medium tracking-tight mb-4 drop-shadow-[0_4px_4px_rgba(0,0,0,0.8)]">Join Us</h1>
                <p className="text-lg text-white/90 font-medium drop-shadow-[0_2px_2px_rgba(0,0,0,0.8)] max-w-sm mx-auto">
                  Join Africa's fastest growing hub and start selling to millions daily.
                </p>
              </div>
            </div>

            {/* Right Panel: Compact Form */}
            <div className="flex flex-col p-8 lg:p-12 overflow-y-auto bg-card max-h-[85vh]">
              <div className="w-full max-w-[420px] mx-auto space-y-6 animate-in fade-in slide-in-from-right-6 duration-700">
                {/* Top-Level Alerts */}
                {formError && (
                  <div className="bg-red-500/10 border border-red-500/20 text-red-600 px-4 py-3 rounded-lg flex items-start gap-2 mb-2 animate-in fade-in slide-in-from-top-2">
                     <span className="text-sm font-medium">{formError}</span>
                  </div>
                )}
                {formSuccess && (
                  <div className="bg-green-500/15 border border-green-500/30 text-green-600 px-4 py-3 rounded-lg flex items-start gap-2 mb-2 animate-in fade-in slide-in-from-top-2">
                     <span className="text-sm font-medium">{formSuccess}</span>
                  </div>
                )}

                <div className="space-y-1 mt-0">
                  <Link to="/" className="inline-flex items-center gap-1.5 text-xs text-primary font-medium hover:underline mb-2">
                    <ArrowLeft className="h-3 w-3" /> Back to home
                  </Link>
                  <h2 className="text-2xl font-medium tracking-tight text-foreground">Create Account</h2>
                  <p className="text-muted-foreground text-xs font-medium">Join Africa's fastest growing hub.</p>
                </div>

                <div className="space-y-6">
                  <div className="space-y-2">
                    <Label className="text-[11px] font-medium text-muted-foreground ml-1">Register as a...</Label>
                    <RadioGroup value={role} onValueChange={(val: 'customer' | 'vendor') => setRole(val)} className="flex gap-3">
                      <div 
                        className={`flex items-center space-x-2 border rounded-lg p-2.5 flex-1 cursor-pointer transition-all duration-200 ${role === 'customer' ? 'border-primary bg-primary/5 ring-1 ring-primary' : 'border-muted-foreground/20 hover:bg-secondary/50'}`}
                        onClick={() => setRole('customer')}
                      >
                        <RadioGroupItem value="customer" id="role-customer" />
                        <div className="flex items-center gap-2">
                           <User className={`h-3 w-3 ${role === 'customer' ? 'text-primary' : 'text-muted-foreground'}`} />
                           <Label htmlFor="role-customer" className="cursor-pointer text-xs font-medium">Customer</Label>
                        </div>
                      </div>
                      <div 
                        className={`flex items-center space-x-2 border rounded-xl p-2.5 flex-1 cursor-pointer transition-all duration-200 ${role === 'vendor' ? 'border-primary bg-primary/5 ring-1 ring-primary' : 'border-muted-foreground/20 hover:bg-secondary/50'}`}
                        onClick={() => setRole('vendor')}
                      >
                        <RadioGroupItem value="vendor" id="role-vendor" />
                        <div className="flex items-center gap-2">
                           <Briefcase className={`h-3 w-3 ${role === 'vendor' ? 'text-primary' : 'text-muted-foreground'}`} />
                           <Label htmlFor="role-vendor" className="cursor-pointer text-xs font-medium">Vendor</Label>
                        </div>
                      </div>
                    </RadioGroup>
                  </div>

                  <Card className="border-0 shadow-none bg-transparent">
                    <CardContent className="p-0">
                      <form onSubmit={handleSubmit} className="space-y-4">
                        {/* Customer Information (First Name, Last Name, Email) */}
                        {role === 'customer' && (
                          <>
                            <div className="text-xs font-semibold text-muted-foreground ml-1 mb-1">Customer Information</div>
                            <div className="grid grid-cols-2 gap-3 animate-in fade-in duration-300">
                              <div className="space-y-1.5">
                                <Label htmlFor="firstName" className="text-[11px] font-medium text-muted-foreground ml-1">First Name *</Label>
                                <div className="relative group">
                                  <User className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground group-focus-within:text-primary transition-colors" />
                                  <Input 
                                    id="firstName" 
                                    type="text" 
                                    className="pl-9 h-10 text-sm border-muted-foreground/20 focus-visible:ring-primary/20 bg-background/50 rounded-lg"
                                    value={firstName} 
                                    onChange={(e) => setFirstName(e.target.value)} 
                                    required={role === 'customer'}
                                    placeholder="Enter First Name"
                                  />
                                </div>
                              </div>
                              <div className="space-y-1.5">
                                <Label htmlFor="lastName" className="text-[11px] font-medium text-muted-foreground ml-1">Last Name *</Label>
                                <div className="relative group">
                                  <User className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground group-focus-within:text-primary transition-colors" />
                                  <Input 
                                    id="lastName" 
                                    type="text" 
                                    className="pl-9 h-10 text-sm border-muted-foreground/20 focus-visible:ring-primary/20 bg-background/50 rounded-lg"
                                    value={lastName} 
                                    onChange={(e) => setLastName(e.target.value)} 
                                    required={role === 'customer'}
                                    placeholder="Enter Last Name"
                                  />
                                </div>
                              </div>
                            </div>
                            <div className="space-y-1.5 animate-in fade-in duration-300">
                              <Label htmlFor="customerEmail" className="text-[11px] font-medium text-muted-foreground ml-1">Email *</Label>
                              <div className="relative group">
                                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground group-focus-within:text-primary transition-colors" />
                                <Input 
                                  id="customerEmail" 
                                  type="email" 
                                  className="pl-9 h-10 text-sm border-muted-foreground/20 focus-visible:ring-primary/20 bg-background/50 rounded-lg"
                                  value={email} 
                                  onChange={(e) => setEmail(e.target.value)} 
                                  required={role === 'customer'}
                                  placeholder="email@example.com"
                                />
                              </div>
                            </div>
                          </>
                        )}

                        {/* Full Name - Vendor only */}
                        {role === 'vendor' && (
                          <div className="space-y-1.5 animate-in fade-in slide-in-from-top-2 duration-300">
                            <Label htmlFor="fullName" className="text-[11px] font-medium text-muted-foreground ml-1">Full Name</Label>
                            <div className="relative group">
                              <User className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground group-focus-within:text-primary transition-colors" />
                              <Input 
                                id="fullName" 
                                type="text" 
                                className="pl-9 h-10 text-sm border-muted-foreground/20 focus-visible:ring-primary/20 bg-background/50 rounded-lg"
                                value={fullName} 
                                onChange={(e) => setFullName(e.target.value)} 
                                required={role === 'vendor'}
                              />
                            </div>
                          </div>
                        )}

                        {/* Email - Vendor only */}
                        {role === 'vendor' && (
                          <div className="space-y-1.5 animate-in fade-in slide-in-from-top-2 duration-300">
                            <Label htmlFor="email" className="text-[11px] font-medium text-muted-foreground ml-1">Email Address</Label>
                            <div className="relative group">
                              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground group-focus-within:text-primary transition-colors" />
                              <Input 
                                id="email" 
                                type="email" 
                                className="pl-9 h-10 text-sm border-muted-foreground/20 focus-visible:ring-primary/20 bg-background/50 rounded-lg"
                                value={email} 
                                onChange={(e) => setEmail(e.target.value)} 
                                required={role === 'vendor'}
                              />
                            </div>
                          </div>
                        )}

                        {/* Phone - Always visible */}
                        <div className="space-y-1.5">
                          <Label htmlFor="phone" className="text-[11px] font-medium text-muted-foreground ml-1">Phone Number</Label>
                          <div className="relative group">
                            <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground group-focus-within:text-primary transition-colors" />
                            <Input 
                              id="phone" 
                              type="tel" 
                              className="pl-9 h-10 text-sm border-muted-foreground/20 focus-visible:ring-primary/20 bg-background/50 rounded-lg"
                              value={phone} 
                              onChange={(e) => setPhone(e.target.value)} 
                              required 
                            />
                          </div>
                        </div>

                        {role === 'vendor' && (
                          <div className="space-y-4 animate-in slide-in-from-top-4 duration-300">
                            <div className="space-y-1.5">
                              <Label htmlFor="businessName" className="text-[11px] font-medium text-muted-foreground ml-1">Business Name</Label>
                              <div className="relative group">
                                <Briefcase className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground group-focus-within:text-primary transition-colors" />
                                <Input 
                                  id="businessName" 
                                  type="text" 
                                  
                                  className="pl-9 h-10 text-sm border-muted-foreground/20 focus-visible:ring-primary/20 bg-background/50 rounded-lg"
                                  value={businessName} 
                                  onChange={(e) => setBusinessName(e.target.value)} 
                                  required 
                                />
                              </div>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              <div className="space-y-1.5">
                                <Label htmlFor="state" className="text-[11px] font-medium text-muted-foreground ml-1">State</Label>
                                <div className="relative group">
                                  <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground group-focus-within:text-primary transition-colors" />
                                  <select 
                                    id="state" 
                                    className="pl-9 w-full h-10 text-sm border border-muted-foreground/20 focus-visible:ring-1 focus-visible:ring-primary/20 bg-background/50 rounded-lg outline-none appearance-none"
                                    value={state} 
                                    onChange={(e) => { setState(e.target.value); setLga(''); }} 
                                    required
                                  >
                                    <option value="" disabled>Select State</option>
                                    {statesList.map(s => <option key={s} value={s}>{s}</option>)}
                                  </select>
                                </div>
                              </div>
                              <div className="space-y-1.5">
                                <Label htmlFor="lga" className="text-[11px] font-medium text-muted-foreground ml-1">Local Govt</Label>
                                <div className="relative group">
                                  <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground group-focus-within:text-primary transition-colors" />
                                  <select 
                                    id="lga" 
                                    className="pl-9 w-full h-10 text-sm border border-muted-foreground/20 focus-visible:ring-1 focus-visible:ring-primary/20 bg-background/50 rounded-lg outline-none appearance-none disabled:opacity-50"
                                    value={lga} 
                                    onChange={(e) => setLga(e.target.value)} 
                                    required 
                                    disabled={!state || lgasList.length === 0}
                                  >
                                    <option value="" disabled>Select Local Govt</option>
                                    {lgasList.map(l => <option key={l} value={l}>{l}</option>)}
                                  </select>
                                </div>
                              </div>
                            </div>
                            <div className="space-y-1.5">
                              <Label htmlFor="address" className="text-[11px] font-medium text-muted-foreground ml-1">Business Address</Label>
                              <div className="relative group">
                                <Home className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground group-focus-within:text-primary transition-colors" />
                                <Input 
                                  id="address" 
                                  type="text" 
                                  
                                  className="pl-9 h-10 text-sm border-muted-foreground/20 focus-visible:ring-primary/20 bg-background/50 rounded-lg"
                                  value={address} 
                                  onChange={(e) => setAddress(e.target.value)} 
                                  required 
                                />
                              </div>
                            </div>
                          </div>
                        )}

                        <div className="space-y-1.5">
                          <Label htmlFor="password" className="text-[11px] font-medium text-muted-foreground ml-1">Create Password</Label>
                          <div className="relative group">
                            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground group-focus-within:text-primary transition-colors" />
                            <Input 
                              id="password" 
                              type={showPassword ? 'text' : 'password'} 
                              className="pl-9 pr-9 h-10 text-sm border-muted-foreground/20 focus-visible:ring-primary/20 bg-background/50 rounded-lg"
                              value={password} 
                              onChange={(e) => setPassword(e.target.value)} 
                              required 
                              minLength={8} 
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
                        </div>

                        {role === 'customer' && (
                          <div className="space-y-1.5 animate-in fade-in duration-300">
                            <Label htmlFor="confirmPassword" className="text-[11px] font-medium text-muted-foreground ml-1">Confirm Password</Label>
                            <div className="relative group">
                              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground group-focus-within:text-primary transition-colors" />
                              <Input 
                                id="confirmPassword" 
                                type={showPassword ? 'text' : 'password'} 
                                className="pl-9 pr-9 h-10 text-sm border-muted-foreground/20 focus-visible:ring-primary/20 bg-background/50 rounded-lg"
                                value={confirmPassword} 
                                onChange={(e) => setConfirmPassword(e.target.value)} 
                                required={role === 'customer'} 
                                minLength={8} 
                              />
                            </div>
                          </div>
                        )}

                        <Button type="submit" className="w-full h-10 text-sm font-medium shadow-lg shadow-primary/20 bg-primary hover:bg-primary/90 transition-all rounded-lg mt-2" disabled={isLoading}>
                          {isLoading ? (
                            <div className="flex items-center gap-2">
                              <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
                              Processing...
                            </div>
                          ) : (role === 'vendor' ? 'Register business' : 'Create account')}
                        </Button>
                      </form>

                      <div className="mt-6 text-center border-t border-dashed border-muted-foreground/20 pt-4">
                        <p className="text-xs text-muted-foreground font-medium tracking-tighter">
                          Already registered?{' '}
                          <Link to={returnTo ? `/signin?returnTo=${encodeURIComponent(returnTo)}` : "/signin"} className="text-primary font-medium hover:underline ml-1">
                            Sign in here
                          </Link>
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>

      <Footer />
    </div>
  );
}




