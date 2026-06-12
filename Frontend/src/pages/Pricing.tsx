import { Link } from 'react-router-dom';
import { MasterNavbar } from '@/components/layout/MasterNavbar';
import { Footer } from '@/components/layout/Footer';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Check, X } from 'lucide-react';

const plans = [
  {
    name: 'Free',
    price: '₦0',
    period: 'forever',
    description: 'Start selling on your own sub-shop',
    features: [
      { text: 'Your own sub-domain shop', included: true },
      { text: 'Unlimited products', included: true },
      { text: 'WhatsApp checkout', included: true },
      { text: 'Basic analytics', included: true },
      { text: 'Sell on main SharpShop shop', included: false },
      { text: 'Online payment integration', included: false },
      { text: 'Priority support', included: false },
    ],
    cta: 'Get Started Free',
    popular: false,
  },
  {
    name: 'Standard',
    price: '₦9,000',
    period: 'per month',
    description: 'Sell everywhere and grow faster',
    features: [
      { text: 'Your own sub-domain shop', included: true },
      { text: 'Unlimited products', included: true },
      { text: 'WhatsApp checkout', included: true },
      { text: 'Advanced analytics', included: true },
      { text: 'Sell on main SharpShop shop', included: true },
      { text: 'Online payment integration', included: true },
      { text: 'Priority support', included: true },
    ],
    cta: 'Go Standard',
    popular: true,
  },
];

export default function Pricing() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <MasterNavbar />
      
      <main className="flex-1">
        <div className="container-main py-12">
          {/* Header */}
          <div className="text-center mb-12">
            <h1 className="text-3xl md:text-4xl font-medium mb-4">Simple, Clear Pricing</h1>
            <p className="text-muted-foreground max-w-xl mx-auto">
              Choose the plan that works for you. Start free and upgrade when you're ready.
            </p>
          </div>

          {/* Pricing Cards */}
          <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
            {plans.map((plan) => (
              <Card 
                key={plan.name} 
                className={`relative ${plan.popular ? 'border-primary shadow-lg' : ''}`}
              >
                {plan.popular && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                    <span className="bg-primary text-primary-foreground text-sm font-medium px-3 py-1 rounded-full">
                      Most Popular
                    </span>
                  </div>
                )}
                <CardHeader className="text-center">
                  <CardTitle className="text-2xl">{plan.name}</CardTitle>
                  <CardDescription>{plan.description}</CardDescription>
                  <div className="mt-4">
                    <span className="text-4xl font-medium">{plan.price}</span>
                    <span className="text-muted-foreground ml-2">/{plan.period}</span>
                  </div>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-3">
                    {plan.features.map((feature, idx) => (
                      <li key={idx} className="flex items-center gap-3">
                        {feature.included ? (
                          <Check className="h-5 w-5 text-green-500 shrink-0" />
                        ) : (
                          <X className="h-5 w-5 text-muted-foreground shrink-0" />
                        )}
                        <span className={feature.included ? '' : 'text-muted-foreground'}>
                          {feature.text}
                        </span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
                <CardFooter>
                  <Link to="/signup" className="w-full">
                    <Button 
                      className="w-full" 
                      variant={plan.popular ? 'default' : 'outline'}
                      size="lg"
                    >
                      {plan.cta}
                    </Button>
                  </Link>
                </CardFooter>
              </Card>
            ))}
          </div>

          {/* FAQ Link */}
          <div className="text-center mt-12">
            <p className="text-muted-foreground">
              Have questions? Visit our{' '}
              <Link to="/help" className="text-primary hover:underline">Help Center</Link>
            </p>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
