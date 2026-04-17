import { useState, useEffect } from 'react';
import { Phone, Mail, Download } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function TopHeader() {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [showInstall, setShowInstall] = useState(false);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setShowInstall(true);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstall = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setShowInstall(false);
      }
      setDeferredPrompt(null);
    }
  };

  return (
    <div className="w-full bg-primary text-primary-foreground">
      <div className="container-main flex items-center justify-between py-1.5 text-xs">
        <div className="flex items-center gap-4">
          <a
            href="tel:+2348035932192"
            className="flex items-center gap-1.5 hover:opacity-80 transition-opacity"
          >
            <Phone className="h-3 w-3" />
            <span className="hidden sm:inline">+234 803 593 2192</span>
            <span className="sm:hidden">Call</span>
          </a>
          <a
            href="mailto:alameenrabiu99@gmail.com"
            className="flex items-center gap-1.5 hover:opacity-80 transition-opacity"
          >
            <Mail className="h-3 w-3" />
            <span className="hidden sm:inline">alameenrabiu99@gmail.com</span>
            <span className="sm:hidden">Email</span>
          </a>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={handleInstall}
          className="h-6 px-2 text-xs text-primary-foreground hover:bg-primary-foreground/10 gap-1.5"
        >
          <Download className="h-3 w-3" />
          <span className="hidden sm:inline">Download App</span>
          <span className="sm:hidden">App</span>
        </Button>
      </div>
    </div>
  );
}
