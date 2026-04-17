import { useState, useEffect } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  DollarSign,
  BarChart3,
  Settings,
  Menu,
  X,
  Sun,
  Moon,
  LogOut,
  ChevronDown,
  Store,
  Users,
  Settings as SettingsIcon,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { useTheme } from '@/contexts/ThemeContext';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { apiCall } from '@/lib/api';

// Vendor Locking Components
import SubscriptionSelect from './SubscriptionSelect';
import PendingVerification from './PendingVerification';
import ShopSetupForm from './ShopSetupForm';

const menuItems = [
  { icon: LayoutDashboard, label: 'Overview', path: '/dashboard', roles: ['admin', 'vendor'] },
  { icon: Package, label: 'Products', path: '/dashboard/products', roles: ['vendor'] },
  { icon: ShoppingCart, label: 'Orders', path: '/dashboard/orders', roles: ['admin', 'vendor'] },
  { icon: Users, label: 'Vendors', path: '/dashboard/vendors', roles: ['admin'] },
  { icon: DollarSign, label: 'Expenses', path: '/dashboard/expenses', roles: ['vendor'] },
  { icon: BarChart3, label: 'Reports', path: '/dashboard/reports', roles: ['admin', 'vendor'] },
  { icon: ShieldCheck, label: 'Subscriptions', path: '/dashboard/subscriptions', roles: ['admin'] },
  { icon: SettingsIcon, label: 'Settings', path: '/dashboard/settings', roles: ['admin', 'vendor'] },
];

export default function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const { theme, toggleTheme } = useTheme();
  const { user, signOut } = useAuth();

  // Status Check States
  const [vendorStatus, setVendorStatus] = useState<any>(null);
  const [loadingStatus, setLoadingStatus] = useState(true);

  const fetchStatus = () => {
    setLoadingStatus(true);
    apiCall('/vendors/dashboard/', 'GET')
      .then(data => setVendorStatus(data))
      .catch(err => {
        console.error("Failed to load vendor status:", err);
      })
      .finally(() => setLoadingStatus(false));
  };

  useEffect(() => {
    fetchStatus();
  }, []);

  // Strict Routing Interceptions based on Vendor Rules
  if (loadingStatus) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-secondary/30">
        <div className="flex flex-col items-center gap-4">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          <p className="text-sm font-bold text-muted-foreground tracking-widest uppercase">Securing Connection...</p>
        </div>
      </div>
    );
  }

  // If vendorStatus is not available, maybe not a vendor or failed API
  if (!vendorStatus) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-destructive/10">
        <p className="text-destructive font-bold">Access Denied: You are not authorized to view the vendor dashboard.</p>
      </div>
    );
  }

  // Logic Rule #3: Subscription Selection
  if (!vendorStatus.has_subscription && vendorStatus.payment_status === 'none' && !vendorStatus.is_staff) {
    return <SubscriptionSelect onUpdate={fetchStatus} />;
  }

  // Logic Rule #4: Verification Pending
  if (vendorStatus.payment_status === 'pending' || vendorStatus.payment_status === 'rejected') {
    return <PendingVerification onUpdate={fetchStatus} />;
  }

  // Logic Rule #6: Shop Setup Form Execution
  if (vendorStatus.can_setup_shop && !vendorStatus.shop_exists && !vendorStatus.is_staff) {
    return <ShopSetupForm onUpdate={fetchStatus} />;
  }

  // Logic Rule #7: Blocked Trial
  if (vendorStatus.trial_info?.is_blocked) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-6">
        <div className="max-w-md w-full bg-card p-10 rounded-2xl shadow-xl border border-border text-center space-y-6 animate-in zoom-in-95 duration-300">
          <div className="w-20 h-20 bg-destructive/10 rounded-full flex items-center justify-center mx-auto">
            <X className="w-10 h-10 text-destructive" />
          </div>
          <div className="space-y-2">
            <h2 className="text-2xl font-bold tracking-tight">Access Restricted</h2>
            <p className="text-muted-foreground text-sm">
              Welcome back! Your 30-day free trial has reached its limit. To continue accessing your dashboard and fulfilling sales, please select a subscription plan.
            </p>
          </div>
          <SubscriptionSelect onUpdate={fetchStatus} />
          <Button variant="ghost" className="w-full" onClick={signOut}>Sign Out</Button>
        </div>
      </div>
    );
  }

  const filteredMenu = menuItems.filter(item => 
    item.roles.includes(user?.is_staff ? 'admin' : 'vendor')
  );

  return (
    <div className="min-h-screen bg-secondary/30 selection:bg-primary selection:text-primary-foreground">
      {/* Mobile Header */}
      <header className="lg:hidden sticky top-0 z-50 border-b border-border bg-background">
        <div className="flex h-16 items-center justify-between px-4">
          <Button variant="ghost" size="icon" onClick={() => setSidebarOpen(true)}>
            <Menu className="h-5 w-5" />
          </Button>
          <Link to="/dashboard" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
               <span className="text-primary-foreground font-bold">S</span>
            </div>
            <span className="font-bold">Dashboard</span>
          </Link>
          <Button variant="ghost" size="icon" onClick={toggleTheme}>
            {theme === 'light' ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
          </Button>
        </div>
      </header>

      <div className="flex">
        {/* Sidebar Overlay */}
        {sidebarOpen && (
          <div
            className="fixed inset-0 bg-black/50 z-40 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        {/* Sidebar */}
        <aside
          className={`fixed lg:sticky top-0 left-0 z-50 lg:z-0 h-screen w-64 bg-card border-r border-border transform transition-transform duration-200 ${
            sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
          }`}
        >
          <div className="flex flex-col h-full">
            {/* Logo */}
            <div className="flex items-center justify-between h-16 px-4 border-b border-border">
              <Link to="/dashboard" className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
                  <span className="text-primary-foreground font-bold">S</span>
                </div>
                <span className="font-bold">SharpShop</span>
              </Link>
              <Button
                variant="ghost"
                size="icon"
                className="lg:hidden"
                onClick={() => setSidebarOpen(false)}
              >
                <X className="h-5 w-5" />
              </Button>
            </div>

            {/* Navigation */}
            <nav className="flex-1 p-4 space-y-1">
              {filteredMenu.map(item => (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setSidebarOpen(false)}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${
                    location.pathname === item.path
                      ? 'bg-primary text-primary-foreground shadow-md shadow-primary/20 scale-[1.02]'
                      : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
                  }`}
                >
                  <item.icon className="h-5 w-5" />
                  {item.label}
                </Link>
              ))}
            </nav>

            {/* Footer */}
            <div className="p-4 border-t border-border space-y-2">
              <Link to="/shop/johnshop" className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium bg-primary/10 text-primary hover:bg-primary/20 transition-colors">
                <Store className="h-5 w-5" />
                My Shop Home
              </Link>
              <Link to="/" className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors">
                <Store className="h-5 w-5" />
                Master Shop
              </Link>
              <Button
                variant="ghost"
                className="w-full justify-start text-muted-foreground hover:text-foreground"
                onClick={toggleTheme}
              >
                {theme === 'light' ? <Moon className="h-5 w-5 mr-3" /> : <Sun className="h-5 w-5 mr-3" />}
                {theme === 'light' ? 'Dark Mode' : 'Light Mode'}
              </Button>
            </div>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 min-h-screen">
          {/* Desktop Header */}
          <header className="hidden lg:flex h-16 items-center justify-between px-8 border-b border-border bg-background">
            <h1 className="text-lg font-semibold">
              {menuItems.find(item => item.path === location.pathname)?.label || 'Dashboard'}
            </h1>
            <div className="flex items-center gap-4">
              {vendorStatus.trial_info?.on_trial && (
                <div className="hidden md:flex items-center gap-2 px-3 py-1 bg-primary/10 text-primary border border-primary/20 rounded-full text-xs font-bold animate-pulse">
                  <BarChart3 className="w-3 h-3" />
                  {vendorStatus.trial_info.days_left} Days Trial Left
                </div>
              )}
              <Button variant="ghost" size="icon" onClick={toggleTheme} className="hover:bg-primary/10">
                {theme === 'light' ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="gap-2 hover:bg-primary/10 transition-colors">
                    <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center">
                      <span className="text-primary-foreground text-sm font-medium">
                        {user?.full_name?.split(' ')?.map(n => n[0]).join('') || 'U'}
                      </span>
                    </div>
                    <span className="font-semibold">{user?.full_name || 'User'}</span>
                    <ChevronDown className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  <DropdownMenuItem asChild>
                    <Link to="/dashboard/settings">Settings</Link>
                  </DropdownMenuItem>
                  {user?.is_vendor && (
                    <DropdownMenuItem asChild>
                      <Link to={`/shop/${vendorStatus.shop_slug || '#'}`}>View Shop</Link>
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={signOut}>
                    <LogOut className="h-4 w-4 mr-2" />
                    Sign Out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </header>

          <div className="p-4 lg:p-8">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
