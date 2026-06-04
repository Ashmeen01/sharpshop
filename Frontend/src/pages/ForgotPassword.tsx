import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, ArrowLeft, Mail, Lock, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { apiCall } from '@/lib/api';
import { showToast } from '@/lib/toast';
import { MasterNavbar } from '@/components/layout/MasterNavbar';
import { TopHeader } from '@/components/layout/TopHeader';
import { Footer } from '@/components/layout/Footer';

export default function ForgotPassword() {
  const navigate = useNavigate();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // Form States
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Timer State
  const [timer, setTimer] = useState(600); // 10 minutes in seconds

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (step === 2 && timer > 0) {
      interval = setInterval(() => {
        setTimer((prev) => prev - 1);
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [step, timer]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Step 1: Send OTP to email
  const handleSendOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const response = await apiCall('/auth/forgot-password/', 'POST', { email });
      showToast.success('Code sent!', response.message || 'Check your inbox for the OTP.');
      setStep(2);
      setTimer(600); // Reset timer
    } catch (err: unknown) {
      const error = err as Error;
      showToast.error('Request failed', error.message || 'Ensure your email is correct and registered.');
    } finally {
      setIsLoading(false);
    }
  };

  // Step 2: Verify OTP
  const handleVerifyOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    if (timer <= 0) {
      showToast.error('Expired OTP', 'This verification code has expired. Please request a new one.');
      return;
    }

    setIsLoading(true);
    try {
      await apiCall('/auth/verify-reset-otp/', 'POST', { email, otp });
      showToast.success('Verified! 🙌', 'OTP verified successfully. Now, set your new password.');
      setStep(3);
    } catch (err: unknown) {
      const error = err as Error;
      showToast.error('Verification failed', error.message || 'Invalid or expired OTP.');
    } finally {
      setIsLoading(false);
    }
  };

  // Step 3: Reset Password
  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      showToast.error('Error', 'Passwords do not match.');
      return;
    }

    setIsLoading(true);
    try {
      await apiCall('/auth/reset-password/', 'POST', {
        email,
        otp,
        password: newPassword
      });
      showToast.success('Success! 🎉', 'Password reset successfully. Redirecting you to Sign In...');
      setTimeout(() => navigate('/signin'), 2500);
    } catch (err: unknown) {
      const error = err as Error;
      showToast.error('Reset failed', error.message || 'Invalid or expired OTP.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background font-outfit flex flex-col">
      <TopHeader />
      <MasterNavbar />
      
      <main className="flex-1 flex items-center justify-center bg-black/5 py-12 px-4 relative">
        <div className="absolute inset-0 bg-primary/5 pointer-events-none" />
        
        <Card className="w-full max-w-[480px] bg-card rounded-2xl shadow-2xl overflow-hidden border border-border/50 relative z-10 p-6 sm:p-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="space-y-2 mb-6">
            <Link to="/signin" className="inline-flex items-center gap-1.5 text-xs text-primary font-medium hover:underline">
              <ArrowLeft className="h-3.5 w-3.5" /> BACK TO SIGN IN
            </Link>
            <CardTitle className="text-2xl font-bold tracking-tight">
              {step === 1 && 'Recover Password'}
              {step === 2 && 'Verify OTP'}
              {step === 3 && 'Reset Password'}
            </CardTitle>
            <CardDescription className="text-xs font-medium">
              {step === 1 && 'Enter your email address to receive a 5-digit verification code.'}
              {step === 2 && `Enter the 5-digit verification code sent to ${email}`}
              {step === 3 && 'Set a new secure password for your account.'}
            </CardDescription>

            {/* Step Indicators */}
            <div className="flex gap-1.5 pt-3">
              <div className={`h-1.5 flex-1 rounded-full transition-all duration-300 ${step >= 1 ? 'bg-primary' : 'bg-muted'}`} />
              <div className={`h-1.5 flex-1 rounded-full transition-all duration-300 ${step >= 2 ? 'bg-primary' : 'bg-muted'}`} />
              <div className={`h-1.5 flex-1 rounded-full transition-all duration-300 ${step >= 3 ? 'bg-primary' : 'bg-muted'}`} />
            </div>
          </div>

          <CardContent className="p-0">
            {/* STEP 1: EMAIL ADDRESS INPUT */}
            {step === 1 && (
              <form onSubmit={handleSendOTP} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="email" className="text-[11px] font-semibold uppercase text-muted-foreground ml-1">Email Address</Label>
                  <div className="relative group">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground group-focus-within:text-primary transition-colors" />
                    <Input
                      id="email"
                      type="email"
                      placeholder="you@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="pl-9 h-10 border-muted-foreground/20 rounded-lg bg-background/50 focus-visible:ring-primary/20"
                      required
                    />
                  </div>
                </div>

                <Button type="submit" className="w-full h-10 font-bold bg-primary hover:bg-primary/90 transition-all rounded-lg mt-2" disabled={isLoading}>
                  {isLoading ? (
                    <div className="flex items-center gap-2">
                      <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                      Sending code...
                    </div>
                  ) : 'SEND RESET CODE'}
                </Button>
              </form>
            )}

            {/* STEP 2: OTP VERIFICATION */}
            {step === 2 && (
              <form onSubmit={handleVerifyOTP} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="otp" className="text-[11px] font-semibold uppercase text-muted-foreground ml-1">5-Digit Verification Code</Label>
                  <div className="relative">
                    <Input
                      id="otp"
                      type="text"
                      maxLength={5}
                      placeholder="• • • • •"
                      value={otp}
                      onChange={(e) => setOtp(e.target.value.replace(/[^0-9]/g, ''))}
                      className="h-12 text-center font-bold tracking-[0.75em] pl-[0.375em] text-xl border-muted-foreground/20 rounded-lg bg-background/50 focus-visible:ring-primary/20"
                      required
                    />
                  </div>
                  
                  <div className="flex justify-between items-center text-xs mt-2 px-1">
                    <span className={`font-semibold flex items-center gap-1 ${timer > 0 ? 'text-muted-foreground' : 'text-destructive font-bold'}`}>
                      {timer > 0 ? (
                        <>Expires in: <span className="font-mono text-primary">{formatTime(timer)}</span></>
                      ) : (
                        'Code has expired!'
                      )}
                    </span>
                    <button
                      type="button"
                      onClick={handleSendOTP}
                      className="text-primary hover:underline font-bold"
                      disabled={isLoading}
                    >
                      Resend Code
                    </button>
                  </div>
                </div>

                <div className="flex gap-2.5 mt-6">
                  <Button
                    type="button"
                    variant="outline"
                    className="h-10 rounded-lg"
                    onClick={() => setStep(1)}
                    disabled={isLoading}
                  >
                    Back
                  </Button>
                  <Button
                    type="submit"
                    className="flex-1 h-10 font-bold bg-primary hover:bg-primary/90 transition-all rounded-lg"
                    disabled={isLoading || timer <= 0}
                  >
                    {isLoading ? 'Verifying...' : 'VERIFY CODE'}
                  </Button>
                </div>
              </form>
            )}

            {/* STEP 3: RESET PASSWORD FORM */}
            {step === 3 && (
              <form onSubmit={handleResetPassword} className="space-y-4">
                <div className="bg-primary/5 border border-primary/20 rounded-xl p-4 flex gap-3 text-xs mb-4">
                  <ShieldCheck className="h-5 w-5 text-primary shrink-0 animate-bounce" />
                  <div>
                    <p className="font-bold text-primary">Identity Verified!</p>
                    <p className="text-muted-foreground mt-0.5">Please set your new secure password below.</p>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="newPassword" className="text-[11px] font-semibold uppercase text-muted-foreground ml-1">New Password</Label>
                  <div className="relative group">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground group-focus-within:text-primary transition-colors" />
                    <Input
                      id="newPassword"
                      type={showPassword ? 'text' : 'password'}
                      placeholder="Minimum 6 characters"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="pl-9 pr-9 h-10 border-muted-foreground/20 rounded-lg bg-background/50 focus-visible:ring-primary/20"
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
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="confirmPassword" className="text-[11px] font-semibold uppercase text-muted-foreground ml-1">Confirm New Password</Label>
                  <div className="relative group">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground group-focus-within:text-primary transition-colors" />
                    <Input
                      id="confirmPassword"
                      type={showPassword ? 'text' : 'password'}
                      placeholder="Repeat new password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="pl-9 pr-9 h-10 border-muted-foreground/20 rounded-lg bg-background/50 focus-visible:ring-primary/20"
                      required
                    />
                  </div>
                </div>

                <Button type="submit" className="w-full h-10 font-bold bg-primary hover:bg-primary/90 transition-all rounded-lg mt-4" disabled={isLoading}>
                  {isLoading ? (
                    <div className="flex items-center gap-2">
                      <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                      Updating password...
                    </div>
                  ) : 'UPDATE PASSWORD'}
                </Button>
              </form>
            )}
          </CardContent>
        </Card>
      </main>

      <Footer />
    </div>
  );
}
