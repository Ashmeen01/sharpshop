import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { apiCall } from '@/lib/api';
import { showToast } from '@/lib/toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

interface CategoryType {
  id: number;
  name: string;
  slug: string;
}

export function Footer() {
  const [categories, setCategories] = useState<CategoryType[]>([]);
  const [email, setEmail] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubscribed, setIsSubscribed] = useState(false);

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const data = await apiCall('/marketplace/categories/', 'GET');
        if (Array.isArray(data)) {
          setCategories(data.slice(0, 5));
        }
      } catch (err) {
        console.error("Failed to fetch categories for footer:", err);
      }
    };
    fetchCategories();

    // Check if user is already registered for newsletter in localStorage
    const subStatus = localStorage.getItem('newsletter_subscribed');
    if (subStatus === 'true') {
      setIsSubscribed(true);
    }
  }, []);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;

    setIsSubmitting(true);
    try {
      await apiCall('/auth/subscribe-newsletter/', 'POST', { email });
      showToast.success('Subscribed! 🎉', 'You have successfully subscribed to our newsletter.');
      setIsSubscribed(true);
      setEmail('');
      localStorage.setItem('newsletter_subscribed', 'true');
    } catch (err: unknown) {
      const error = err as Error;
      showToast.error('Subscription failed', error.message || 'Something went wrong.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <footer className="border-t border-primary-foreground/20 bg-primary text-primary-foreground">
      <div className="container-main py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-8">
          {/* Logo & Description */}
          <div className="col-span-1 sm:col-span-2 md:col-span-1">
            <Link to="/" className="flex items-center gap-2 mb-4 shrink-0">
              <div className="w-8 h-8 rounded-lg bg-white p-1 flex items-center justify-center overflow-hidden">
                <img src="/logo.png" alt="SharpShop Logo" className="w-full h-full object-contain" />
              </div>
              <span className="font-medium text-xl text-white">SharpShop</span>
            </Link>
            <p className="text-sm text-primary-foreground/80">
              Your trusted marketplace for quality products from verified sellers.
            </p>
          </div>

          {/* Shop links */}
          <div>
            <h4 className="font-semibold text-sm uppercase tracking-wider mb-4 text-white">Shop</h4>
            <ul className="space-y-2 text-sm text-primary-foreground/80">
              {categories.length > 0 ? (
                categories.map(cat => (
                  <li key={cat.id}>
                    <Link to={`/category/${cat.slug}`} className="hover:text-white transition-colors capitalize">
                      {cat.name}
                    </Link>
                  </li>
                ))
              ) : (
                <>
                  <li><Link to="/category/electronics" className="hover:text-white transition-colors">Electronics</Link></li>
                  <li><Link to="/category/fashion" className="hover:text-white transition-colors">Fashion</Link></li>
                  <li><Link to="/category/home-garden" className="hover:text-white transition-colors">Home & Garden</Link></li>
                </>
              )}
              <li><Link to="/deals" className="hover:text-white transition-colors">Deals</Link></li>
            </ul>
          </div>

          {/* Sellers links */}
          <div>
            <h4 className="font-semibold text-sm uppercase tracking-wider mb-4 text-white">Sellers</h4>
            <ul className="space-y-2 text-sm text-primary-foreground/80">
              <li><Link to="/signup" className="hover:text-white transition-colors">Start Selling</Link></li>
              <li><Link to="/pricing" className="hover:text-white transition-colors">Pricing</Link></li>
              <li><Link to="/shops" className="hover:text-white transition-colors">Browse Shops</Link></li>
            </ul>
          </div>

          {/* Support links */}
          <div>
            <h4 className="font-semibold text-sm uppercase tracking-wider mb-4 text-white">Support</h4>
            <ul className="space-y-2 text-sm text-primary-foreground/80">
              <li><Link to="/about" className="hover:text-white transition-colors">About Us</Link></li>
              <li><Link to="/help" className="hover:text-white transition-colors">Help Center</Link></li>
              <li><Link to="/contact" className="hover:text-white transition-colors">Contact Us</Link></li>
              <li><Link to="/terms" className="hover:text-white transition-colors">Terms of Service</Link></li>
              <li><Link to="/privacy" className="hover:text-white transition-colors">Privacy Policy</Link></li>
            </ul>
          </div>

          {/* Newsletter Subscription */}
          <div>
            <h4 className="font-semibold text-sm uppercase tracking-wider mb-4 text-white">Newsletter</h4>
            {isSubscribed ? (
              <div className="bg-white/10 rounded-xl p-4 border border-white/10">
                <p className="text-xs font-semibold text-white">✓ Registered Subscriber</p>
                <p className="text-[11px] text-primary-foreground/70 mt-1">Thank you for subscribing to SharpShop updates.</p>
              </div>
            ) : (
              <form onSubmit={handleSubscribe} className="space-y-2">
                <p className="text-xs text-primary-foreground/80 mb-3">
                  Subscribe to receive notifications about new features and products.
                </p>
                <div className="space-y-1">
                  <Input
                    type="email"
                    placeholder="Enter email address"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="h-9 text-xs bg-white text-slate-900 border-none rounded-lg focus-visible:ring-offset-0 focus-visible:ring-1 focus-visible:ring-white/50 placeholder:text-slate-400"
                    required
                  />
                  <Button
                    type="submit"
                    variant="secondary"
                    className="w-full h-9 text-xs font-bold bg-white text-primary hover:bg-slate-100 rounded-lg transition-all"
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? 'SUBSCRIBING...' : 'SUBSCRIBE'}
                  </Button>
                </div>
              </form>
            )}
          </div>
        </div>

        <div className="mt-12 pt-8 border-t border-primary-foreground/20 flex flex-col sm:flex-row justify-between items-center gap-4">
          <p className="text-sm text-primary-foreground/80">
            © {new Date().getFullYear()} SharpShop. All rights reserved.
          </p>
          <div className="flex items-center gap-4">
            <span className="text-sm text-primary-foreground/80">Powered by</span>
            <span className="font-medium text-white flex items-center gap-1.5">
              <img src="/logo.png" alt="Logo" className="w-5 h-5 object-contain inline-block bg-white p-0.5 rounded" />
              SharpShop
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
