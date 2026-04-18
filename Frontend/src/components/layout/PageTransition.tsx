import { ReactNode, useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';

type TransitionStyle =
  | 'fade-up'
  | 'fade-scale'
  | 'slide-left'
  | 'slide-right'
  | 'fade-down'
  | 'zoom-in';

function getTransitionStyle(pathname: string): TransitionStyle {
  if (pathname.startsWith('/master-admin')) return 'slide-left';
  if (pathname.startsWith('/dashboard')) return 'slide-right';
  if (pathname === '/signin' || pathname === '/signup') return 'fade-scale';
  if (pathname.startsWith('/product'))   return 'zoom-in';
  if (pathname.startsWith('/cart') || pathname.startsWith('/checkout')) return 'fade-down';
  return 'fade-up'; // Default for all other public pages
}

const transitionClasses: Record<TransitionStyle, string> = {
  'fade-up':    'animate-in fade-in slide-in-from-bottom-4 duration-500 ease-out',
  'fade-scale': 'animate-in fade-in zoom-in-95 duration-400 ease-out',
  'slide-left': 'animate-in fade-in slide-in-from-right-8 duration-500 ease-out',
  'slide-right':'animate-in fade-in slide-in-from-left-8 duration-500 ease-out',
  'fade-down':  'animate-in fade-in slide-in-from-top-4 duration-400 ease-out',
  'zoom-in':    'animate-in fade-in zoom-in-90 duration-500 ease-out',
};

interface PageTransitionProps {
  children: ReactNode;
}

export function PageTransition({ children }: PageTransitionProps) {
  const location = useLocation();
  const [displayLocation, setDisplayLocation] = useState(location);
  const [isVisible, setIsVisible] = useState(true);
  const [currentStyle, setCurrentStyle] = useState<TransitionStyle>(
    getTransitionStyle(location.pathname)
  );

  const isDashboard = location.pathname.startsWith('/dashboard') || location.pathname.startsWith('/master-admin');

  useEffect(() => {
    if (isDashboard) {
      setDisplayLocation(location);
      return;
    }

    if (location.pathname !== displayLocation.pathname) {
      // Fade out briefly, then swap content and fade in
      setIsVisible(false);
      const timer = setTimeout(() => {
        setDisplayLocation(location);
        setCurrentStyle(getTransitionStyle(location.pathname));
        setIsVisible(true);
      }, 120);
      return () => clearTimeout(timer);
    }
  }, [location, displayLocation, isDashboard]);

  if (isDashboard) {
    return <>{children}</>;
  }

  return (
    <div
      key={displayLocation.key}
      className={`${transitionClasses[currentStyle]} fill-mode-both ${isVisible ? 'opacity-100' : 'opacity-0 transition-opacity duration-100'}`}
    >
      {children}
    </div>
  );
}
