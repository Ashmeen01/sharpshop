import { Link } from 'react-router-dom';
import { ArrowRight, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';

const benefits = [
  'Create your shop in 2 minutes',
  'No technical skills needed',
  'Free plan available',
  'WhatsApp checkout built-in',
];

export function CTASection() {
  return (
    <section className="py-16 bg-[#A2CFFC] text-slate-900 dark:text-slate-900">
      <div className="container-main">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          <div>
            <h2 className="text-3xl md:text-4xl font-medium mb-6">
              Ready to start selling?
            </h2>
            <p className="text-lg opacity-90 mb-8">
              Join thousands of successful sellers on SharpShop. Create your online shop today and reach customers across Nigeria.
            </p>
            <ul className="space-y-3 mb-8">
              {benefits.map((benefit, index) => (
                <li key={index} className="flex items-center gap-3">
                  <div className="w-5 h-5 rounded-full bg-primary-foreground/20 flex items-center justify-center">
                    <Check className="h-3 w-3" />
                  </div>
                  <span>{benefit}</span>
                </li>
              ))}
            </ul>
            <Link to="/signup">
              <Button size="lg" className="bg-slate-900 text-white hover:bg-slate-800 border-0">
                Get Started Free
                <ArrowRight className="h-5 w-5" />
              </Button>
            </Link>
          </div>
          <div className="hidden lg:flex justify-center">
            <div className="relative">
              <div className="bg-primary-foreground/10 backdrop-blur rounded-2xl p-8 border border-primary-foreground/20">
                <div className="space-y-4">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full bg-primary-foreground/20"></div>
                    <div>
                      <p className="font-medium">Your Shop Name</p>
                      <p className="text-sm opacity-75">yourshop.sharpshop.com</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    {[1, 2, 3, 4].map(i => (
                      <div key={i} className="aspect-square rounded-lg bg-primary-foreground/10"></div>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <div className="flex-1 h-10 rounded-lg bg-success/80"></div>
                    <div className="w-10 h-10 rounded-lg bg-primary-foreground/20"></div>
                  </div>
                </div>
              </div>
              <div className="absolute -top-4 -right-4 w-48 h-48 bg-primary-foreground/10 rounded-full blur-3xl"></div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
