import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, ShoppingCart, Menu, X, Sun, Moon, LogOut, LayoutDashboard, User, Package, ShieldCheck, Star, ChevronDown } from 'lucide-react';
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
import { 
  Sheet, 
  SheetContent, 
  SheetHeader, 
  SheetTitle, 
  SheetTrigger 
} from "@/components/ui/sheet";
import { useAuth } from '@/hooks/useAuth';
import { showToast } from '@/lib/toast';

interface UserInfo {
  full_name: string;
  is_vendor: boolean;
  is_staff: boolean;
  email: string;
}

export function MasterNavbar() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const { user, isStaff, signOut } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { totalItems } = useCart();
  const navigate = useNavigate();

  // Auth handled by useAuth hook now

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQuery)}`);
    }
  };

  const handleLogout = () => {
    signOut();
    showToast.success("Logged out", "You have been signed out.");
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
            <img src="/logo.png" alt="SharpShop Logo" className="w-8 h-8 object-contain" />
            <span className="font-medium text-xl hidden sm:block">SharpShop</span>
          </Link>

          {/* Expanded Search */}
          <form onSubmit={handleSearch} className="hidden md:flex flex-1 max-w-2xl px-2">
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
              onClick={() => setIsMobileSearchOpen(true)}
              className="flex md:hidden shrink-0 text-slate-800 hover:bg-white/10"
            >
              <Search className="h-5 w-5" />
            </Button>

            <Button
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              className="flex shrink-0"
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
                          {user.is_vendor && user.vendor_logo && (
                            <img 
                              src={user.vendor_logo} 
                              alt="Vendor Logo" 
                              className="w-full h-full object-cover"
                            />
                          )}
                          <AvatarFallback className="bg-primary text-primary-foreground font-medium text-sm">
                            {getUserInitials(user.full_name)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="hidden lg:flex flex-col items-start leading-tight">
                          <span className="text-[10px] font-medium text-slate-700 uppercase tracking-widest opacity-80">Account & Orders</span>
                          <div className="flex items-center gap-1">
                            <span className="text-xs font-medium text-slate-900 truncate max-w-[80px]">Hi, {user.full_name.split(' ')[0]}</span>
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
                        <p className="text-sm font-medium text-primary truncate">{user.full_name}</p>
                        <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-widest mt-0.5">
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
                      </div>

                      <DropdownMenuSeparator className="my-2" />
                      
                      <div className="space-y-0.5">
                        {user.is_staff && (
                          <DropdownMenuItem onClick={() => navigate('/master-admin')} className="rounded-lg py-2 cursor-pointer bg-primary/5 text-primary">
                            <ShieldCheck className="mr-3 h-4 w-4" />
                            <span className="font-medium">Admin Dashboard</span>
                          </DropdownMenuItem>
                        )}

                        {user.is_vendor && (
                          <DropdownMenuItem onClick={() => navigate('/dashboard')} className="rounded-lg py-2 cursor-pointer bg-primary/5 text-primary">
                            <LayoutDashboard className="mr-3 h-4 w-4" />
                            <span className="font-medium">Shop Dashboard</span>
                          </DropdownMenuItem>
                        )}

                        <DropdownMenuItem 
                          className="rounded-lg py-2 cursor-pointer text-destructive focus:text-destructive focus:bg-destructive/5" 
                          onClick={handleLogout}
                        >
                          <LogOut className="mr-3 h-4 w-4" />
                          <span className="font-medium">Sign out</span>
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
            <Sheet open={isMenuOpen} onOpenChange={setIsMenuOpen}>
              <SheetTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="lg:hidden"
                >
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-[300px] sm:w-[350px] p-0 border-none">
                <div className="flex flex-col h-full bg-white dark:bg-slate-950">
                  {user ? (
                    <>
                      <div className="p-6 bg-slate-50 dark:bg-slate-900/50 border-b border-border/50">
                        <div className="flex items-center gap-4 mb-4">
                          <Avatar className="h-14 w-14 border-2 border-white shadow-md">
                            {user.is_vendor && user.vendor_logo && (
                              <img 
                                src={user.vendor_logo} 
                                alt="Vendor Logo" 
                                className="w-full h-full object-cover"
                              />
                            )}
                            <AvatarFallback className="bg-primary text-primary-foreground font-medium text-xl">
                              {getUserInitials(user.full_name)}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex flex-col">
                            <p className="text-lg font-medium text-primary leading-tight">{user.full_name}</p>
                            <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-widest mt-1">
                              {isStaff ? 'System Administrator' : user.is_vendor ? 'Verified Vendor' : 'Valued Customer'}
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="flex-1 overflow-y-auto py-4 px-2 space-y-0.5">
                        <div className="px-4 py-2 text-[10px] font-medium text-muted-foreground uppercase tracking-widest">Navigation</div>
                        <button onClick={() => { navigate('/my-orders'); setIsMenuOpen(false); }} className="w-full flex items-center gap-4 px-4 py-3 rounded-xl hover:bg-slate-50 transition-colors">
                          <Package className="h-5 w-5 text-slate-500" />
                          <span className="font-medium text-slate-700">Your orders</span>
                        </button>
                        <button onClick={() => { navigate('/my-reviews'); setIsMenuOpen(false); }} className="w-full flex items-center gap-4 px-4 py-3 rounded-xl hover:bg-slate-50 transition-colors">
                          <Star className="h-5 w-5 text-slate-500" />
                          <span className="font-medium text-slate-700">Your reviews</span>
                        </button>
                        <button onClick={() => { navigate('/settings'); setIsMenuOpen(false); }} className="w-full flex items-center gap-4 px-4 py-3 rounded-xl hover:bg-slate-50 transition-colors">
                          <User className="h-5 w-5 text-slate-500" />
                          <span className="font-medium text-slate-700">Your profile</span>
                        </button>

                        <div className="pt-4 mt-4 border-t border-border/50">
                          {isStaff && (
                            <button onClick={() => { navigate('/master-admin'); setIsMenuOpen(false); }} className="w-full flex items-center gap-4 px-4 py-4 rounded-2xl bg-primary/5 text-primary mb-2 transition-all hover:bg-primary/10">
                              <ShieldCheck className="h-6 w-6" />
                              <span className="font-medium uppercase tracking-wider">Admin Dashboard</span>
                            </button>
                          )}
                          {user.is_vendor && (
                            <button onClick={() => { navigate('/dashboard'); setIsMenuOpen(false); }} className="w-full flex items-center gap-4 px-4 py-4 rounded-2xl bg-primary/5 text-primary mb-2 transition-all hover:bg-primary/10">
                              <LayoutDashboard className="h-6 w-6" />
                              <span className="font-medium uppercase tracking-wider">Shop Dashboard</span>
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="p-4 border-t border-border/50">
                        <Button 
                          variant="ghost" 
                          className="w-full justify-start text-destructive hover:bg-destructive/5 font-medium uppercase tracking-widest text-xs h-12 rounded-xl" 
                          onClick={handleLogout}
                        >
                          <LogOut className="mr-3 h-5 w-5" />
                          Sign Out
                        </Button>
                      </div>
                    </>
                  ) : (
                    <div className="p-6 space-y-4">
                      <div className="flex flex-col gap-3">
                        <Link to="/signin" className="w-full" onClick={() => setIsMenuOpen(false)}>
                          <Button className="w-full h-12 font-medium uppercase tracking-widest text-xs">Sign In</Button>
                        </Link>
                        <Link to="/signup" className="w-full" onClick={() => setIsMenuOpen(false)}>
                          <Button variant="outline" className="w-full h-12 font-medium uppercase tracking-widest text-xs">Create Account</Button>
                        </Link>
                      </div>
                    </div>
                  )}
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </div>
      {/* Mobile Search Sleek Header-Height Overlay */}
      {isMobileSearchOpen && (
        <div className="absolute inset-x-0 top-0 h-16 z-[100] bg-[#A2CFFC] dark:bg-slate-900 flex items-center justify-between px-4 animate-in slide-in-from-top duration-200 border-b border-border/50">
          <form 
            onSubmit={(e) => {
              handleSearch(e);
              setIsMobileSearchOpen(false);
            }} 
            className="flex items-center gap-3 w-[90%] mx-auto"
          >
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input
                type="search"
                placeholder="Search products, vendors..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 pr-10 bg-white dark:bg-slate-800 border-0 h-10 w-full rounded-xl text-sm text-slate-900 dark:text-white focus-visible:ring-1 focus-visible:ring-primary/30"
                autoFocus
              />
              <button 
                type="submit"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-primary transition-colors"
                title="Search"
              >
                <Search className="h-4 w-4" />
              </button>
            </div>
            <Button 
              type="button"
              variant="ghost" 
              size="icon" 
              onClick={() => setIsMobileSearchOpen(false)}
              className="rounded-full shrink-0 text-slate-700 dark:text-slate-200 hover:bg-white/10"
            >
              <X className="h-5 w-5" />
            </Button>
          </form>
        </div>
      )}
    </header>
  );
}
