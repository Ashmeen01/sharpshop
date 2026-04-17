import { MasterNavbar } from '@/components/layout/MasterNavbar';
import { Footer } from '@/components/layout/Footer';

export default function Terms() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <MasterNavbar />
      
      <main className="flex-1">
        <div className="container-main py-12">
          <div className="max-w-3xl mx-auto prose prose-slate dark:prose-invert">
            <h1 className="text-3xl font-bold mb-8">Terms of Service</h1>
            
            <p className="text-muted-foreground mb-6">
              Last updated: January 2024
            </p>

            <section className="mb-8">
              <h2 className="text-xl font-semibold mb-4">1. Acceptance of Terms</h2>
              <p className="text-muted-foreground">
                By accessing and using SharpShop, you agree to be bound by these Terms of Service. If you do not agree with any part of these terms, you may not use our platform.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold mb-4">2. Use of Platform</h2>
              <p className="text-muted-foreground mb-4">
                You may use SharpShop for lawful purposes only. You agree not to:
              </p>
              <ul className="list-disc list-inside text-muted-foreground space-y-2">
                <li>Sell illegal or prohibited items</li>
                <li>Misrepresent products or services</li>
                <li>Violate any applicable laws</li>
                <li>Attempt to harm the platform or other users</li>
              </ul>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold mb-4">3. Seller Responsibilities</h2>
              <p className="text-muted-foreground">
                Sellers are responsible for their products, pricing, and customer service. SharpShop is a platform that connects buyers and sellers but does not guarantee any transactions.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold mb-4">4. Payments</h2>
              <p className="text-muted-foreground">
                Payment processing is handled through WhatsApp and manual bank transfers for free accounts. Premium accounts may use integrated online payments. SharpShop is not responsible for payment disputes between buyers and sellers.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold mb-4">5. Account Termination</h2>
              <p className="text-muted-foreground">
                We reserve the right to suspend or terminate accounts that violate these terms or engage in fraudulent activity.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold mb-4">6. Changes to Terms</h2>
              <p className="text-muted-foreground">
                We may update these terms from time to time. Continued use of the platform constitutes acceptance of any changes.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold mb-4">7. Contact</h2>
              <p className="text-muted-foreground">
                For questions about these terms, contact us at legal@sharpshop-sales.com
              </p>
            </section>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
