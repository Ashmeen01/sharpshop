import { useState, useEffect } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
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
  Search,
  Maximize2,
  RefreshCw,
  AlertCircle,
  Receipt,
  List,
  PlusCircle,
  Tag,
  Layers,
  Hammer,
  TrendingUp,
  FileText,
  CreditCard,
  UserCheck,
  UserPlus,
  UserMinus,
  Building2,
  ShoppingBag,
  History,
  FileCheck,
  Activity,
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
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Input } from '@/components/ui/input';
import { apiCall } from '@/lib/api';

// Vendor Locking Components
import SubscriptionSelect from './SubscriptionSelect';
import PendingVerification from './PendingVerification';
import ShopSetupForm from './ShopSetupForm';

interface MenuItem {
  icon: React.ElementType;
  label: string;
  path: string;
  roles: string[];
  children?: { label: string; path: string; roles: string[]; icon: React.ElementType }[];
}

interface MenuGroup {
  title: string;
  items: MenuItem[];
}

const menuGroups: MenuGroup[] = [
  {
    title: 'E-SHOP',
    items: [
      { icon: LayoutDashboard, label: 'Dashboard', path: '/dashboard', roles: ['admin', 'vendor'] },
      { icon: ShoppingCart, label: 'Orders', path: '/dashboard/orders', roles: ['admin', 'vendor'] },
      { 
        icon: Package, 
        label: 'Products', 
        path: '/dashboard/products', 
        roles: ['admin', 'vendor'],
        children: [
          { label: 'Product List', path: '/dashboard/products', roles: ['admin', 'vendor'], icon: List },
          { label: 'Categories', path: '/dashboard/categories', roles: ['admin'], icon: Tag }
        ]
      },
    ]
  },
  {
    title: 'INVENTORY & SHOP',
    items: [
      { 
        icon: Store, 
        label: 'Inventory', 
        path: '/dashboard/items', 
        roles: ['vendor'],
        children: [
          { label: 'Items', path: '/dashboard/items', roles: ['vendor'], icon: List },
          { label: 'Categories', path: '/dashboard/inventory-categories', roles: ['vendor'], icon: Tag },
          { label: 'Shelves', path: '/dashboard/shelves', roles: ['vendor'], icon: Layers },
          { label: 'Production', path: '/dashboard/production', roles: ['vendor'], icon: Hammer },
          { label: 'Profit', path: '/dashboard/profit', roles: ['vendor'], icon: TrendingUp },
          { label: 'Most Sold Items', path: '/dashboard/most-sold-items', roles: ['vendor'], icon: ShoppingBag }
        ]
      },
      { 
        icon: Users, 
        label: 'Customer', 
        path: '/dashboard/shop-customers', 
        roles: ['vendor'],
        children: [
          { label: 'Customers', path: '/dashboard/shop-customers', roles: ['vendor'], icon: Users },
          { label: 'Payments', path: '/dashboard/shop-payments', roles: ['vendor'], icon: CreditCard },
          { label: 'Account Type', path: '/dashboard/shop-account-type', roles: ['vendor'], icon: Building2 },
          { label: 'Debtors', path: '/dashboard/shop-debtors', roles: ['vendor'], icon: UserMinus }
        ]
      },
      { 
        icon: UserPlus, 
        label: 'Supplier', 
        path: '/dashboard/suppliers', 
        roles: ['vendor'],
        children: [
          { label: 'Purchase', path: '/dashboard/purchases', roles: ['vendor'], icon: FileText },
          { label: 'Suppliers', path: '/dashboard/suppliers', roles: ['vendor'], icon: Users },
          { label: 'Payments', path: '/dashboard/supplier-payments', roles: ['vendor'], icon: CreditCard },
          { label: 'Creditors', path: '/dashboard/supplier-creditors', roles: ['vendor'], icon: UserPlus }
        ]
      },
      { icon: Receipt, label: 'Billing', path: '/dashboard/billing', roles: ['vendor'] },
    ]
  },
  {
    title: 'MANAGEMENT',
    items: [
      { 
        icon: DollarSign, 
        label: 'Expenses', 
        path: '/dashboard/expenses', 
        roles: ['vendor'],
        children: [
          { label: 'Expenses', path: '/dashboard/expenses', roles: ['vendor'], icon: List },
          { label: 'Categories', path: '/dashboard/expense-categories', roles: ['vendor'], icon: Tag }
        ]
      },
      { icon: BarChart3, label: 'Reports', path: '/dashboard/reports', roles: ['admin', 'vendor'] },
      { icon: Activity, label: 'Analytics', path: '/dashboard/vendor-analytics', roles: ['vendor'] },
      { icon: ShieldCheck, label: 'Subscriptions', path: '/dashboard/subscriptions', roles: ['admin'] },
      { icon: SettingsIcon, label: 'Settings', path: '/dashboard/settings', roles: ['vendor'] },
      { 
        icon: Users, 
        label: 'Admin Controls', 
        path: '/dashboard/vendors', 
        roles: ['admin'],
        children: [
          { label: 'All Vendors', path: '/dashboard/vendors', roles: ['admin'], icon: Users },
          { label: 'Shops', path: '/dashboard/shops', roles: ['admin'], icon: Store },
          { label: 'Users', path: '/dashboard/users', roles: ['admin'], icon: UserCheck }
        ]
      },
    ]
  }
];

export default function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [openMenus, setOpenMenus] = useState<string[]>([]);
  const location = useLocation();
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const { user, signOut } = useAuth();

  interface VendorStatus {
    is_setup_complete: boolean;
    is_verified: boolean;
    subscription_plan: string | null;
    shop_name?: string;
    is_staff?: boolean;
    // New subscription fields
    is_shop_active?: boolean;
    subscription_status?: string;
    has_completed_first_payment?: boolean;
    // Legacy compat fields
    has_subscription?: boolean;
    payment_status?: string;
    can_setup_shop?: boolean;
    shop_exists?: boolean;
    trial_info?: { is_blocked: boolean; claimed?: boolean; on_trial?: boolean };
    shop_slug?: string;
  }

  // Status Check States
  const [vendorStatus, setVendorStatus] = useState<VendorStatus | null>(null);
  const [loadingStatus, setLoadingStatus] = useState(true);
  const [errorStatus, setErrorStatus] = useState<string | null>(null);

  const fetchStatus = () => {
    setLoadingStatus(true);
    setErrorStatus(null);
    apiCall('/vendors/dashboard/', 'GET')
      .then(data => setVendorStatus(data))
      .catch(err => {
        console.error("Failed to load vendor status:", err);
        setErrorStatus(err.message || "An error occurred while loading your profile.");
      })
      .finally(() => setLoadingStatus(false));
  };

  useEffect(() => {
    fetchStatus();
  }, []);

  // Safeguard: Redirect admin away from vendor-only pages if accessed via URL
  useEffect(() => {
    const vendorOnlyPaths = [
      '/dashboard/shop-customers',
      '/dashboard/shop-payments',
      '/dashboard/shop-debtors',
      '/dashboard/shop-account-type',
      '/dashboard/expenses',
      '/dashboard/new-sale',
      '/dashboard/items',
      '/dashboard/shelves'
    ];
    const isAdmin = user?.role === 'admin' || vendorStatus?.is_staff;
    const isVendorPath = vendorOnlyPaths.some(p => location.pathname.startsWith(p));
    
    if (isAdmin && isVendorPath) {
      navigate('/dashboard', { replace: true });
    }
  }, [location.pathname, user, vendorStatus, navigate]);

  const toggleMenu = (label: string) => {
    setOpenMenus(prev => 
      prev.includes(label) ? prev.filter(m => m !== label) : [...prev, label]
    );
  };

  const toggleFullScreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen();
    } else if (document.exitFullscreen) {
      document.exitFullscreen();
    }
  };

  if (loadingStatus) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50/50">
        <div className="flex flex-col items-center gap-4">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          <p className="text-sm font-medium text-primary tracking-widest uppercase animate-pulse">Initializing Portal...</p>
        </div>
      </div>
    );
  }

  if (errorStatus || !vendorStatus) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background p-6">
        <div className="max-w-md w-full bg-white p-10 rounded-3xl shadow-2xl shadow-primary/5 border border-border text-center space-y-6">
          <div className="w-20 h-20 bg-destructive/10 rounded-full flex items-center justify-center mx-auto">
            <AlertCircle className="w-10 h-10 text-destructive" />
          </div>
          <div className="space-y-2">
            <h2 className="text-2xl font-medium text-primary tracking-tight">Access Restricted</h2>
            <p className="text-muted-foreground text-sm font-medium">
              {errorStatus || "You are not authorized to view the vendor dashboard. Please contact support if you believe this is an error."}
            </p>
          </div>
          <div className="pt-4 flex flex-col gap-2">
            <Button className="w-full h-12 font-medium text-lg" onClick={fetchStatus}>
              Retry Connection
            </Button>
            <Button variant="ghost" className="w-full font-medium" onClick={signOut}>
              Sign Out & Logout
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // ── Access Control Logic ──────────────────────────────────────────────────
  // A vendor with no subscription and no trial yet → show subscription page
  const isExpired = vendorStatus.subscription_status === 'Expired' || vendorStatus.trial_info?.is_blocked;
  const hasNoAccess = !vendorStatus.is_shop_active && vendorStatus.payment_status === 'none' && !vendorStatus.is_staff;
  const isPendingVerification = vendorStatus.payment_status === 'pending' || vendorStatus.payment_status === 'rejected';

  if (hasNoAccess && !vendorStatus.is_staff) {
    return <SubscriptionSelect onUpdate={fetchStatus} />;
  }

  if (isPendingVerification && !vendorStatus.is_staff) {
    return <PendingVerification onUpdate={fetchStatus} />;
  }

  if (vendorStatus.can_setup_shop && !vendorStatus.shop_exists && !vendorStatus.is_staff) {
    return <ShopSetupForm onUpdate={fetchStatus} />;
  }

  // If subscription is expired: show subscription gate
  if (isExpired && !vendorStatus.is_staff) {
    return <SubscriptionSelect onUpdate={fetchStatus} />;
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] selection:bg-primary selection:text-primary-foreground font-outfit">
      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/50 z-40 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      <div className="flex">
        {/* Sidebar */}
        <aside
          className={`fixed lg:sticky top-0 left-0 z-50 h-screen bg-primary text-white transition-all duration-300 ease-in-out ${
            sidebarOpen ? 'translate-x-0 w-64' : '-translate-x-full lg:translate-x-0 w-64'
          } ${isSidebarCollapsed ? 'lg:w-20' : 'lg:w-64'}`}
        >
          <div className="flex flex-col h-full">
            {/* Sidebar Logo Section */}
            <div className="flex items-center gap-3 px-6 h-16 border-b border-white/10 shrink-0">
              <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center shrink-0 overflow-hidden">
                <img src="/starnoor.webp" alt="Logo" className="w-8 h-8 object-contain" />
              </div>
              {!isSidebarCollapsed && (
                <div className="flex flex-col leading-tight">
                  <span className="font-medium text-lg tracking-tight uppercase">Starnoor</span>
                  <span className="text-[10px] text-white/50 font-medium">QUALITY MARKETPLACE</span>
                </div>
              )}
            </div>

            {/* Navigation Groups */}
            <nav className="flex-1 overflow-y-auto py-4 px-4 space-y-5 scrollbar-hide">
              {menuGroups.map((group) => {
                const isAdmin = user?.is_staff || user?.role === 'admin';
                const isEshopEnabled = user?.ecommerce_enabled !== false;
                const isInventoryEnabled = user?.inventory_enabled !== false;

                const filteredItems = group.items.filter(item => {
                  if (!item.roles.includes(isAdmin ? 'admin' : 'vendor')) return false;
                  
                  if (!isAdmin) {
                    const eshopPaths = ['/dashboard/orders', '/dashboard/products'];
                    if (!isEshopEnabled && eshopPaths.some(p => item.path.startsWith(p))) return false;
                    
                    const inventoryPaths = ['/dashboard/items', '/dashboard/suppliers', '/dashboard/expenses', '/dashboard/billing'];
                    if (!isInventoryEnabled && inventoryPaths.some(p => item.path.startsWith(p))) return false;
                  }
                  
                  return true;
                }).map(item => {
                  if (!item.children) return item;
                  
                  const filteredChildren = item.children.filter(child => {
                    if (!child.roles.includes(isAdmin ? 'admin' : 'vendor')) return false;
                    if (!isAdmin) {
                      const eshopPaths = ['/dashboard/orders', '/dashboard/products', '/dashboard/categories'];
                      if (!isEshopEnabled && eshopPaths.some(p => child.path.startsWith(p))) return false;
                      
                      const inventoryPaths = ['/dashboard/items', '/dashboard/purchases', '/dashboard/suppliers', '/dashboard/expenses', '/dashboard/billing', '/dashboard/shelves', '/dashboard/production', '/dashboard/profit', '/dashboard/most-sold-items', '/dashboard/inventory-categories', '/dashboard/supplier-payments', '/dashboard/supplier-creditors'];
                      if (!isInventoryEnabled && inventoryPaths.some(p => child.path.startsWith(p))) return false;
                    }
                    return true;
                  });
                  return { ...item, children: filteredChildren };
                });

                if (filteredItems.length === 0) return null;

                return (
                  <div key={group.title} className="space-y-1.5">
                    {!isSidebarCollapsed && (
                      <h4 className="px-4 text-[10px] font-bold text-white/30 tracking-[0.15em] uppercase">
                        {group.title}
                      </h4>
                    )}
                    <div className="space-y-1">
                      {filteredItems.map(item => {
                        const hasChildren = item.children && item.children.length > 0;
                        const isOpen = openMenus.includes(item.label);
                        const isActive = location.pathname === item.path || (hasChildren && item.children?.some(c => location.pathname === c.path));

                        return (
                          <div key={item.path}>
                            {hasChildren ? (
                              <button
                                onClick={() => {
                                  if (isSidebarCollapsed) setIsSidebarCollapsed(false);
                                  toggleMenu(item.label);
                                }}
                                className={`w-full flex items-center justify-between px-4 py-2 rounded-xl text-xs font-medium transition-all duration-200 group ${
                                  isActive
                                    ? 'bg-white/10 text-white shadow-lg border-l-4 border-white'
                                    : 'text-white/60 hover:bg-white/5 hover:text-white'
                                }`}
                              >
                                <div className="flex items-center gap-3">
                                  <item.icon className={`h-4.5 w-4.5 shrink-0 ${isActive ? 'text-white' : 'text-white/40 group-hover:text-white'}`} />
                                  {!isSidebarCollapsed && <span>{item.label}</span>}
                                </div>
                                {!isSidebarCollapsed && (
                                  <ChevronDown className={`h-3.5 w-3.5 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                                )}
                              </button>
                            ) : (
                              <Link
                                to={item.path}
                                onClick={() => setSidebarOpen(false)}
                                className={`flex items-center gap-3 px-4 py-2 rounded-xl text-xs font-medium transition-all duration-200 group ${
                                  location.pathname === item.path
                                    ? 'bg-white/10 text-white shadow-lg border-l-4 border-white'
                                    : 'text-white/60 hover:bg-white/5 hover:text-white'
                                }`}
                              >
                                <item.icon className={`h-4.5 w-4.5 shrink-0 ${location.pathname === item.path ? 'text-white' : 'text-white/40 group-hover:text-white'}`} />
                                {!isSidebarCollapsed && <span>{item.label}</span>}
                              </Link>
                            )}

                            {/* Submenu */}
                            {hasChildren && isOpen && !isSidebarCollapsed && (
                              <div className="mx-2 mt-2 p-2 bg-white rounded-2xl shadow-xl border border-white/10 space-y-1 animate-in slide-in-from-top-2 duration-200">
                                {item.children?.filter(c => c.roles.includes(isAdmin ? 'admin' : 'vendor')).map(child => (
                                  <Link
                                    key={child.path}
                                    to={child.path}
                                    onClick={() => setSidebarOpen(false)}
                                    className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs transition-all duration-200 ${
                                      location.pathname === child.path
                                        ? 'text-primary bg-primary/5 font-semibold shadow-sm'
                                        : 'text-slate-600 hover:text-primary hover:bg-slate-50'
                                    }`}
                                  >
                                    <child.icon className={`h-4 w-4 ${location.pathname === child.path ? 'text-primary' : 'text-slate-400'}`} />
                                    <span>{child.label}</span>
                                  </Link>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </nav>

            {/* Sidebar Footer */}
            <div className="p-4 border-t border-white/10 bg-black/10">
               <Button 
                 variant="ghost" 
                 className="w-full justify-start text-white/60 hover:text-white hover:bg-white/5 gap-3" 
                 onClick={signOut}
               >
                 <LogOut className="h-5 w-5" />
                 {!isSidebarCollapsed && <span>Sign Out</span>}
               </Button>
            </div>
          </div>
        </aside>

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Header */}
          <header className="h-16 bg-white border-b border-border flex items-center justify-between px-4 lg:px-8 sticky top-0 z-30 shadow-sm">
            <div className="flex items-center gap-4">
              <Button variant="ghost" size="icon" onClick={() => setSidebarOpen(true)} className="lg:hidden">
                <Menu className="h-5 w-5" />
              </Button>
              <Button 
                variant="ghost" 
                size="icon" 
                onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)} 
                className="hidden lg:flex"
              >
                <Menu className="h-5 w-5" />
              </Button>
              
              {/* Search Bar */}
              <div className="hidden md:flex relative w-64 lg:w-96">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input 
                  placeholder="Search..." 
                  className="pl-10 h-10 bg-[#F1F5F9] border-none focus-visible:ring-1 focus-visible:ring-primary/20"
                />
              </div>
            </div>

            <div className="flex items-center gap-2 lg:gap-6">
              {/* Utility Icons */}
              <div className="hidden sm:flex items-center gap-1">
                <Button variant="ghost" size="icon" onClick={toggleFullScreen} title="Fullscreen">
                  <Maximize2 className="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="icon" onClick={() => window.location.reload()} title="Refresh">
                  <RefreshCw className="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="icon" onClick={toggleTheme}>
                  {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
                </Button>
              </div>

              {/* User Profile Section */}
              <div className="flex items-center gap-3 pl-4 border-l border-border">
                <div className="hidden lg:flex flex-col items-end leading-tight">
                  <span className="font-medium text-sm text-foreground">{user?.full_name || 'User'}</span>
                  <span className="text-[11px] text-muted-foreground font-medium uppercase tracking-wider">
                    {user?.is_staff ? 'ADMIN' : 'VENDOR'}
                  </span>
                </div>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" className="p-0 hover:bg-transparent h-auto">
                      <Avatar className="h-10 w-10 border-2 border-primary/10 shadow-sm transition-transform hover:scale-105">
                        {user?.is_vendor && user?.vendor_logo && (
                          <img 
                            src={user.vendor_logo} 
                            alt="Vendor Logo" 
                            className="w-full h-full object-cover"
                          />
                        )}
                        <AvatarFallback className="bg-primary/5 text-primary font-medium">
                          {user?.full_name?.split(' ')?.map(n => n[0]).join('') || 'U'}
                        </AvatarFallback>
                      </Avatar>
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-56 mt-2">
                    <div className="flex items-center gap-2 p-3 border-b border-border lg:hidden">
                       <div className="flex flex-col leading-tight">
                         <span className="font-medium text-sm">{user?.full_name}</span>
                         <span className="text-[10px] text-muted-foreground font-medium uppercase">{user?.is_staff ? 'ADMIN' : 'VENDOR'}</span>
                       </div>
                    </div>
                    <DropdownMenuItem asChild>
                      <Link to="/dashboard/settings" className="cursor-pointer py-2">Account Settings</Link>
                    </DropdownMenuItem>
                    {(vendorStatus?.shop_exists && !user?.is_staff) && (
                      <DropdownMenuItem asChild>
                        <Link to="/dashboard/loans" className="cursor-pointer py-2 text-primary font-medium">Business Loans</Link>
                      </DropdownMenuItem>
                    )}
                    {user?.is_vendor && (
                      <DropdownMenuItem asChild>
                        <Link to={`/shop/${vendorStatus.shop_slug || '#'}`} className="cursor-pointer py-2">View Public Shop</Link>
                      </DropdownMenuItem>
                    )}
                    <DropdownMenuItem className="text-destructive focus:text-destructive cursor-pointer py-2" onClick={signOut}>
                      <LogOut className="h-4 w-4 mr-2" />
                      Sign Out
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>
          </header>

          {/* Main Content Scroller */}
          <main className="flex-1 overflow-y-auto p-4 lg:p-8 space-y-8 animate-in fade-in duration-500">
             <Outlet />
          </main>

          {/* Footer */}
          <footer className="py-4 px-8 border-t border-border bg-white text-center text-xs text-muted-foreground">
            <p>© {new Date().getFullYear()} Starnoor. Developed by: <a href="https://kyminnivations.vercel.app" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline font-medium">Kymetra Innovations</a></p>
          </footer>
        </div>
      </div>
    </div>
  );
}
