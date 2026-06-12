import { Link } from 'react-router-dom';
import { MasterNavbar } from '@/components/layout/MasterNavbar';
import { Footer } from '@/components/layout/Footer';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Button } from '@/components/ui/button';
import { ShoppingBag, Store, CreditCard, MessageCircle, Shield, HelpCircle } from 'lucide-react';

const categories = [
  { icon: ShoppingBag, title: 'Buying', description: 'How to shop and checkout' },
  { icon: Store, title: 'Selling', description: 'Set up and manage your shop' },
  { icon: CreditCard, title: 'Payments', description: 'Payment methods and issues' },
  { icon: MessageCircle, title: 'Orders', description: 'Track and manage orders' },
  { icon: Shield, title: 'Account', description: 'Security and settings' },
  { icon: HelpCircle, title: 'General', description: 'Other questions' },
];

const faqs = [
  {
    question: 'How do I create my own shop?',
    answer: 'Sign up for a free account and your shop will be created automatically. You can start adding products right away from your dashboard.',
  },
  {
    question: 'What is the difference between Free and Standard plans?',
    answer: 'Free plan lets you sell on your own sub-domain shop with WhatsApp checkout. Standard plan adds the ability to sell on the main SharpShop shop and accept online payments.',
  },
  {
    question: 'How do payments work?',
    answer: 'Free sellers use manual payment (bank transfer or OPay). Standard sellers can also accept online payments directly through the platform.',
  },
  {
    question: 'How do I contact a seller?',
    answer: 'Click the WhatsApp button on any product or shop page to message the seller directly.',
  },
  {
    question: 'Can I upgrade from Free to Standard?',
    answer: 'Yes! You can upgrade anytime from your dashboard settings. Your shop and products will remain the same.',
  },
  {
    question: 'How long does delivery take?',
    answer: 'delivery times depend on the seller and your location. Check with the seller via WhatsApp for specific delivery information.',
  },
];

export default function Help() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <MasterNavbar />
      
      <main className="flex-1">
        <div className="container-main py-12">
          {/* Header */}
          <div className="text-center mb-12">
            <h1 className="text-3xl md:text-4xl font-medium mb-4">Help Center</h1>
            <p className="text-muted-foreground max-w-xl mx-auto">
              Find answers to common questions or reach out to our support team.
            </p>
          </div>

          {/* Categories */}
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-12">
            {categories.map((cat) => (
              <Card key={cat.title} className="hover:border-primary transition-colors cursor-pointer">
                <CardHeader className="pb-2">
                  <cat.icon className="h-8 w-8 text-primary mb-2" />
                  <CardTitle className="text-lg">{cat.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription>{cat.description}</CardDescription>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* FAQs */}
          <div className="max-w-3xl mx-auto">
            <h2 className="text-2xl font-medium mb-6">Frequently Asked Questions</h2>
            <Accordion type="single" collapsible className="mb-8">
              {faqs.map((faq, idx) => (
                <AccordionItem key={idx} value={`item-${idx}`}>
                  <AccordionTrigger className="text-left">{faq.question}</AccordionTrigger>
                  <AccordionContent className="text-muted-foreground">
                    {faq.answer}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>

            {/* Contact */}
            <Card>
              <CardHeader>
                <CardTitle>Still need help?</CardTitle>
                <CardDescription>Our support team is ready to assist you</CardDescription>
              </CardHeader>
              <CardContent>
                <Link to="/contact">
                  <Button>Contact Support</Button>
                </Link>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
