import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ShoppingBag, Store } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { apiCall } from '@/lib/api';
import { formatDistanceToNow } from 'date-fns';

const slides = [
  {
    badge: 'Trending Now',
    title: 'Shop the Latest',
    highlight: 'Fashion & Wears',
    description: 'Discover premium clothing, designer wears, and fashion accessories at unbeatable prices. Quality guaranteed.',
    image: 'https://images.unsplash.com/photo-1441984904996-e0b6ba687e04?w=1920&h=1080&fit=crop',
    imageAlt: 'Fashion wears and boutique',
  },
  {
    badge: 'Best Sellers',
    title: 'Upgrade Your',
    highlight: 'Style & Wardrobe',
    description: 'Explore our curated collection of fashion items, elegant dresses, shoes, and lifestyle accessories.',
    image: 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=1920&h=1080&fit=crop',
    imageAlt: 'Stylish wardrobe',
  },
  {
    badge: 'New Arrivals',
    title: 'Standard',
    highlight: 'Men\'s Wear',
    description: 'Transform your look with our bespoke suits, casual wears, and exclusive sneakers collections.',
    image: 'https://images.unsplash.com/photo-1483985988355-763728e1935b?w=1920&h=1080&fit=crop',
    imageAlt: 'Men fashion styling',
  },
  {
    badge: 'Daily Essentials',
    title: 'Fresh from the',
    highlight: 'Supermarket',
    description: 'Get your daily groceries, household items, and provisions delivered directly to your doorstep.',
    image: 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=1920&h=1080&fit=crop',
    imageAlt: 'Supermarket aisle',
  },
  {
    badge: 'Farm Fresh',
    title: 'Quality Organic',
    highlight: 'Produce',
    description: 'Shop for fresh fruits, vegetables, and organic farm produce directly from verified sellers.',
    image: 'https://images.unsplash.com/photo-1578916171728-46686eac8d58?w=1920&h=1080&fit=crop',
    imageAlt: 'Fresh produce',
  },
  {
    badge: 'Luxury Items',
    title: 'Premium Quality',
    highlight: 'Leather Bags',
    description: 'Elevate your style with genuine leather handbags, wallets, and travel accessories.',
    image: 'https://images.unsplash.com/photo-1590874103328-eac38a683ce7?w=1920&h=1080&fit=crop',
    imageAlt: 'Leather bags',
  },
  {
    badge: 'Footwear',
    title: 'Exclusive Designer',
    highlight: 'Sneakers & Shoes',
    description: 'Step out in style with our wide selection of sneakers, formal shoes, and casual footwear.',
    image: 'https://images.unsplash.com/photo-1549298916-b41d501d3772?w=1920&h=1080&fit=crop',
    imageAlt: 'Shoes and sneakers',
  },
  {
    badge: 'Tech & Gadgets',
    title: 'Latest Smart',
    highlight: 'Electronics',
    description: 'Discover the newest smartphones, laptops, audio gear, and smart home devices.',
    image: 'https://images.unsplash.com/photo-1498049794561-7780e7231661?w=1920&h=1080&fit=crop',
    imageAlt: 'Electronics and tech',
  },
  {
    badge: 'Living Space',
    title: 'Modern Home',
    highlight: 'Furniture',
    description: 'Furnish your home with elegant living room sets, bedroom furniture, and decor items.',
    image: 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=1920&h=1080&fit=crop',
    imageAlt: 'Home furniture',
  },
  {
    badge: 'Self Care',
    title: 'Beauty &',
    highlight: 'Cosmetics',
    description: 'Enhance your natural beauty with top-tier makeup, skincare, and fragrance products.',
    image: 'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?w=1920&h=1080&fit=crop',
    imageAlt: 'Beauty cosmetics',
  }
];

interface RecentOrder {
  amount: string;
  vendor_name: string;
  checkout_type: string;
  created_at: string | null;
}

export function HeroSection() {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [stats, setStats] = useState({
    active_sellers: 0,
    products_listed: 0,
    satisfaction: 0
  });
  const [recentOrder, setRecentOrder] = useState<RecentOrder | null>(null);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide(prev => (prev + 1) % slides.length);
    }, 4000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const statsData = await apiCall('/marketplace/stats/', 'GET');
        setStats(statsData);
      } catch (err) {
        console.error("Failed to fetch marketplace stats:", err);
      }
    };

    const fetchRecentOrder = async () => {
      try {
        const orderData = await apiCall('/marketplace/recent-order/', 'GET');
        setRecentOrder(orderData);
      } catch (err) {
        // Will fail naturally with 404 if db has no orders
        console.error("Failed to fetch recent order:", err);
      }
    };

    fetchStats();
    fetchRecentOrder();
  }, []);

  const slide = slides[currentSlide];

  const formatNumber = (num: number) => {
    return new Intl.NumberFormat('en-US').format(num);
  };

  const getTimeAgo = () => {
    if (!recentOrder || !recentOrder.created_at) return "just now";
    try {
      return formatDistanceToNow(new Date(recentOrder.created_at), { addSuffix: true });
    } catch {
      return "recently";
    }
  };

  return (
    <section className="relative w-full h-[600px] flex items-center overflow-hidden">
      {/* Background Image Slide */}
      {slides.map((slideItem, index) => (
        <div
          key={index}
          className={`absolute inset-0 transition-opacity duration-1000 ${
            index === currentSlide ? 'opacity-100' : 'opacity-0 z-[-1]'
          }`}
        >
          <div className="absolute inset-0 bg-black/60 z-10"></div>
          <img
            src={slideItem.image}
            alt={slideItem.imageAlt}
            className="w-full h-full object-cover object-top md:object-center"
          />
        </div>
      ))}

      <div className="container-main relative z-20 py-10">
        <div className="grid lg:grid-cols-2 gap-8 items-center">
          <div key={currentSlide} className="animate-fade-in text-white">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/20 backdrop-blur-sm text-white text-xs font-medium mb-4">
              <Store className="h-3.5 w-3.5" />
              {slide.badge}
            </div>
            <h1 className="text-3xl md:text-5xl lg:text-6xl font-medium leading-tight mb-4 text-white">
              {slide.title}{' '}
              <span className="text-primary-foreground underline decoration-primary decoration-4 underline-offset-8">
                {slide.highlight}
              </span>
            </h1>
            <p className="text-base md:text-lg text-white/90 mb-8 max-w-lg">
              {slide.description}
            </p>
            <div className="flex flex-col sm:flex-row gap-4">
              <Link to="/search">
                <Button size="lg" className="bg-primary hover:bg-primary/90 text-primary-foreground border-0 w-full sm:w-auto h-12 px-8 text-base shadow-xl">
                  Shop Now
                  <ArrowRight className="h-5 w-5 ml-2" />
                </Button>
              </Link>
              <Link to="/signup">
                <Button size="lg" className="bg-white/10 hover:bg-white/20 text-white border-white w-full sm:w-auto h-12 px-8 text-base backdrop-blur-md">
                  <ShoppingBag className="h-5 w-5 mr-2" />
                  Start Selling
                </Button>
              </Link>
            </div>
            <div className="mt-10 flex items-center gap-8">
              <div>
                <p className="text-2xl md:text-3xl font-medium text-white">{formatNumber(stats.active_sellers)}</p>
                <p className="text-xs md:text-sm text-white/70">Active Sellers</p>
              </div>
              <div className="h-10 w-px bg-white/30"></div>
              <div>
                <p className="text-2xl md:text-3xl font-medium text-white">{formatNumber(stats.products_listed)}</p>
                <p className="text-xs md:text-sm text-white/70">Products Listed</p>
              </div>
              <div className="h-10 w-px bg-white/30 hidden sm:block"></div>
              <div className="hidden sm:block">
                <p className="text-2xl md:text-3xl font-medium text-white">{stats.satisfaction}%</p>
                <p className="text-xs md:text-sm text-white/70">Satisfaction</p>
              </div>
            </div>
          </div>

          <div className="hidden lg:flex flex-col justify-end items-end h-full">
             {recentOrder && (
               <div className="bg-white/10 backdrop-blur-md p-4 rounded-xl border border-white/20 shadow-2xl relative animate-slide-up mb-8">
                 <div className="flex items-center gap-3">
                   <div className="w-10 h-10 rounded-full bg-success/20 flex items-center justify-center">
                     <ShoppingBag className="h-5 w-5 text-green-400" />
                   </div>
                   <div>
                     <p className="font-medium text-sm text-white">New Order Processed!</p>
                     <p className="text-xs text-white/80">
                       ₦{formatNumber(Number(recentOrder.amount))} via {recentOrder.vendor_name} {getTimeAgo()}
                     </p>
                   </div>
                 </div>
               </div>
             )}
          </div>
        </div>

        {/* Slide indicators */}
        <div className="absolute bottom-6 left-0 right-0 flex justify-center gap-2 z-20 overflow-x-auto px-4 py-2 custom-scrollbar">
          {slides.map((_, index) => (
            <button
              key={index}
              onClick={() => setCurrentSlide(index)}
              className={`h-2.5 rounded-full transition-all duration-300 flex-shrink-0 mx-1 ${
                index === currentSlide ? 'w-8 bg-primary' : 'w-2.5 bg-white/50 hover:bg-white/80'
              }`}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
