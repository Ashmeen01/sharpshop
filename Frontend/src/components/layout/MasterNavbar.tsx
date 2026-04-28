import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, ShoppingCart, Menu, X, Sun, Moon, LogOut, LayoutDashboard, User, Package, Settings, ShieldCheck, Star, Ticket, Wallet, Store, History, MapPin, Key, Bell, Users, ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuLabel, 
  DropdownMenuSeparator, 
  DropdownMenuTrigger 
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useTheme } from '@/contexts/ThemeContext';
import { useCart } from '@/contexts/CartContext';
import { useToast } from '@/components/ui/use-toast';

interface UserInfo {
  full_name: string;
  is_vendor: boolean;
  is_staff: boolean;
  email: string;
}

export function MasterNavbar() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [user, setUser] = useState<UserInfo | null>(null);
  const { theme, toggleTheme } = useTheme();
  const { totalItems } = useCart();
  const { toast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    const rawUser = sessionStorage.getItem('user_info');
    if (rawUser) {
      setUser(JSON.parse(rawUser));
    } else {
      setUser(null);
    }
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQuery)}`);
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem('access_token');
    sessionStorage.removeItem('refresh_token');
    sessionStorage.removeItem('user_info');
    setUser(null);
    toast({
      title: "Logged out",
      description: "You have been signed out.",
    });
    navigate('/');
    setIsMenuOpen(false);
  };

  const getUserInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2);
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border bg-[#A2CFFC] dark:bg-[#A2CFFC]/90 text-slate-900">
      <div className="container-main">
        <div className="flex h-16 items-center justify-between gap-4">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2 shrink-0">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
              <span className="text-primary-foreground font-bold text-lg">S</span>
            </div>
            <span className="font-bold text-xl hidden sm:block">SharpShop</span>
          </Link>

          {/* Expanded Search */}
          <form onSubmit={handleSearch} className="hidden md:flex flex-1 max-w-2xl">
            <div className="relative w-full">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Search products, vendors..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 bg-secondary border-0 h-11"
              />
            </div>
          </form>

          {/* Actions */}
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              className="hidden sm:flex"
            >
              {theme === 'light' ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
            </Button>

            <Link to="/cart">
              <Button variant="ghost" size="icon" className="relative">
                <ShoppingCart className="h-5 w-5" />
                {totalItems > 0 && (
                  <span className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-primary text-primary-foreground text-xs flex items-center justify-center">
                    {totalItems}
                  </span>
                )}
              </Button>
            </Link>

            <div className="hidden sm:flex items-center gap-2">
              {user ? (
                <div 
                  onMouseEnter={() => setIsDropdownOpen(true)}
                  onMouseLeave={() => setIsDropdownOpen(false)}
                  className="relative"
                >
                  <DropdownMenu open={isDropdownOpen} onOpenChange={setIsDropdownOpen}>
                    <DropdownMenuTrigger asChild>
                      <div className="flex items-center gap-2 cursor-pointer group px-2 py-1 rounded-full hover:bg-white/10 transition-all">
                        <Avatar className="h-9 w-9 border border-white/20 shadow-sm transition-transform group-hover:scale-105">
                          <AvatarFallback className="bg-primary text-primary-foreground font-black text-sm">
                            {getUserInitials(user.full_name)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="hidden lg:flex flex-col items-start leading-tight">
                          <span className="text-[10px] font-black text-slate-700 uppercase tracking-widest opacity-80">Account & Orders</span>
                          <div className="flex items-center gap-1">
                            <span className="text-xs font-bold text-slate-900 truncate max-w-[80px]">Hi, {user.full_name.split(' ')[0]}</span>
                            <ChevronDown className={`h-3 w-3 text-slate-700 transition-transform duration-200 ${isDropdownOpen ? 'rotate-180' : ''}`} />
                          </div>
                        </div>
                      </div>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent 
                      className="w-64 p-2 rounded-2xl shadow-2xl border-border/50 bg-white" 
                      align="end" 
                      sideOffset={8}
                      onMouseEnter={() => setIsDropdownOpen(true)}
                      onMouseLeave={() => setIsDropdownOpen(false)}
                    >
                      <div className="px-3 py-3 mb-2 bg-slate-50 rounded-xl">
                        <p className="text-sm font-black text-primary truncate">{user.full_name}</p>
                        <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mt-0.5">
                          {user.is_staff ? 'System Administrator' : user.is_vendor ? 'Verified Vendor' : 'Valued Customer'}
                        </p>
                      </div>

                      <div className="space-y-0.5">
                        <DropdownMenuItem onClick={() => navigate('/my-orders')} className="rounded-lg py-2 cursor-pointer">
                          <Package className="mr-3 h-4 w-4 text-slate-500" />
                          <span className="font-medium">Your orders</span>
                        </DropdownMenuItem>
                        
                        <DropdownMenuItem onClick={() => navigate('/my-reviews')} className="rounded-lg py-2 cursor-pointer">
                          <Star className="mr-3 h-4 w-4 text-slate-500" />
                          <span className="font-medium">Your reviews</span>
                        </DropdownMenuItem>

                        <DropdownMenuItem onClick={() => navigate('/settings')} className="rounded-lg py-2 cursor-pointer">
                          <User className="mr-3 h-4 w-4 text-slate-500" />
                          <span className="font-medium">Your profile</span>
                        </DropdownMenuItem>

                        <DropdownMenuItem className="rounded-lg py-2 cursor-pointer">
                          <Ticket className="mr-3 h-4 w-4 text-slate-500" />
                          <span className="font-medium">Coupons & offers</span>
                        </DropdownMenuItem>

                        <DropdownMenuItem className="rounded-lg py-2 cursor-pointer">
                          <Wallet className="mr-3 h-4 w-4 text-slate-500" />
                          <span className="font-medium">Credit balance</span>
                        </DropdownMenuItem>

                        <DropdownMenuItem className="rounded-lg py-2 cursor-pointer">
                          <Store className="mr-3 h-4 w-4 text-slate-500" />
                          <span className="font-medium">Followed stores</span>
                        </DropdownMenuItem>

                        <DropdownMenuItem className="rounded-lg py-2 cursor-pointer">
                          <History className="mr-3 h-4 w-4 text-slate-500" />
                          <span className="font-medium">Browsing history</span>
                        </DropdownMenuItem>

                        <DropdownMenuItem className="rounded-lg py-2 cursor-pointer">
                          <MapPin className="mr-3 h-4 w-4 text-slate-500" />
                          <span className="font-medium">Addresses</span>
                        </DropdownMenuItem>

                        <DropdownMenuItem className="rounded-lg py-2 cursor-pointer">
                          <ShieldCheck className="mr-3 h-4 w-4 text-slate-500" />
                          <span className="font-medium">Account security</span>
                        </DropdownMenuItem>

                        <DropdownMenuItem className="rounded-lg py-2 cursor-pointer">
                          <Key className="mr-3 h-4 w-4 text-slate-500" />
                          <span className="font-medium">Permissions</span>
                        </DropdownMenuItem>

                        <DropdownMenuItem className="rounded-lg py-2 cursor-pointer">
                          <Bell className="mr-3 h-4 w-4 text-slate-500" />
                          <span className="font-medium">Notifications</span>
                        </DropdownMenuItem>
                      </div>

                      <DropdownMenuSeparator className="my-2" />
                      
                      <div className="space-y-0.5">
                        {user.is_staff && (
                          <DropdownMenuItem onClick={() => navigate('/master-admin')} className="rounded-lg py-2 cursor-pointer bg-primary/5 text-primary">
                            <ShieldCheck className="mr-3 h-4 w-4" />
                            <span className="font-bold">Admin Dashboard</span>
                          </DropdownMenuItem>
                        )}

                        {user.is_vendor && (
                          <DropdownMenuItem onClick={() => navigate('/dashboard')} className="rounded-lg py-2 cursor-pointer bg-primary/5 text-primary">
                            <LayoutDashboard className="mr-3 h-4 w-4" />
                            <span className="font-bold">Shop Dashboard</span>
                          </DropdownMenuItem>
                        )}

                        <DropdownMenuItem className="rounded-lg py-2 cursor-pointer">
                          <Users className="mr-3 h-4 w-4 text-slate-500" />
                          <span className="font-medium">Switch accounts</span>
                        </DropdownMenuItem>

                        <DropdownMenuItem 
                          className="rounded-lg py-2 cursor-pointer text-destructive focus:text-destructive focus:bg-destructive/5" 
                          onClick={handleLogout}
                        >
                          <LogOut className="mr-3 h-4 w-4" />
                          <span className="font-bold">Sign out</span>
                        </DropdownMenuItem>
                      </div>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              ) : (
                <>
                  <Link to="/signin">
                    <Button variant="ghost" size="sm">Sign In</Button>
                  </Link>
                  <Link to="/signup">
                    <Button size="sm">Create Account</Button>
                  </Link>
                </>
              )}
            </div>

            {/* Mobile menu button */}
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              onClick={() => setIsMenuOpen(!isMenuOpen)}
            >
              {isMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </Button>
          </div>
        </div>

        {/* Mobile Menu */}
        {isMenuOpen && (
          <div className="lg:hidden py-4 border-t border-border animate-fade-in">
            <form onSubmit={handleSearch} className="mb-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  type="search"
                  placeholder="Search products..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 bg-secondary border-0"
                />
              </div>
            </form>
            <nav className="flex flex-col gap-2">
              {user ? (
                <>
                  <div className="flex items-center gap-3 px-1 py-3 border-b border-border mb-2">
                    <Avatar className="h-10 w-10 border border-muted">
                      <AvatarFallback className="bg-primary/10 text-primary font-medium">
                        {getUserInitials(user.full_name)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex flex-col">
                      <p className="text-sm font-semibold">{user.full_name}</p>
                      <p className="text-xs text-muted-foreground italic">
                        {user.is_staff ? 'Administrator' : user.is_vendor ? 'Vendor' : 'Customer'}
                      </p>
                    </div>
                  </div>
                  
                  {user.is_staff && (
                    <Link to="/master-admin" className="flex items-center gap-2 py-2 text-sm font-medium" onClick={() => setIsMenuOpen(false)}>
                      <ShieldCheck className="h-4 w-4" /> Admin Dashboard
                    </Link>
                  )}
                  {user.is_vendor && (
                    <Link to="/dashboard" className="flex items-center gap-2 py-2 text-sm font-medium" onClick={() => setIsMenuOpen(false)}>
                      <LayoutDashboard className="h-4 w-4" /> Shop Dashboard
                    </Link>
                  )}
                  {!user.is_staff && (
                    <Link to="/my-orders" className="flex items-center gap-2 py-2 text-sm font-medium" onClick={() => setIsMenuOpen(false)}>
                      <Package className="h-4 w-4" /> My Orders
                    </Link>
                  )}
                  <Link to="/settings" className="flex items-center gap-2 py-2 text-sm font-medium" onClick={() => setIsMenuOpen(false)}>
                    <Settings className="h-4 w-4" /> Account Settings
                  </Link>

                  <div className="pt-2 border-t border-border mt-2">
                    <Button variant="ghost" className="w-full justify-start text-destructive gap-2 pl-0" onClick={handleLogout}>
                      <LogOut className="h-4 w-4" />
                      Sign Out
                    </Button>
                  </div>
                </>
              ) : (
                <>
                  <Link
                    to="/help"
                    className="py-2 text-sm font-medium hover:text-primary transition-colors"
                    onClick={() => setIsMenuOpen(false)}
                  >
                    Help Center
                  </Link>
                  <Link
                    to="/contact"
                    className="py-2 text-sm font-medium hover:text-primary transition-colors"
                    onClick={() => setIsMenuOpen(false)}
                  >
                    Contact Us
                  </Link>
                  <div className="flex gap-2 pt-4 border-t border-border mt-2">
                    <Link to="/signin" className="flex-1">
                      <Button variant="outline" className="w-full" onClick={() => setIsMenuOpen(false)}>
                        Sign In
                      </Button>
                    </Link>
                    <Link to="/signup" className="flex-1">
                      <Button className="w-full" onClick={() => setIsMenuOpen(false)}>
                        Create Account
                      </Button>
                    </Link>
                  </div>
                </>
              )}
              
              <Button
                variant="ghost"
                size="sm"
                onClick={toggleTheme}
                className="justify-start mt-2"
              >
                {theme === 'light' ? <Moon className="h-4 w-4 mr-2" /> : <Sun className="h-4 w-4 mr-2" />}
                {theme === 'light' ? 'Dark Mode' : 'Light Mode'}
              </Button>
            </nav>
          </div>
        )}
      </div>
    </header>
  );
}
