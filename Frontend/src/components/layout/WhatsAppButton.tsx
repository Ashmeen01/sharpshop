import { useState } from 'react';
import { useLocation } from 'react-router-dom';

const WHATSAPP_NUMBER = '2348035932192'; // without leading +
const MESSAGE = encodeURIComponent('Hello! I have a question about Starnoor.');

/**
 * Opens the native WhatsApp app on mobile (whatsapp:// deep link).
 * Falls back to https://wa.me/ for desktop, which launches WhatsApp Desktop
 * if installed — and only falls back to web.whatsapp.com as a last resort
 * (browser-controlled, not forced by us).
 */
function openWhatsApp() {
  const isMobile = /Android|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
    navigator.userAgent
  );

  if (isMobile) {
    // Deep-link directly into the native WhatsApp app
    window.location.href = `whatsapp://send?phone=${WHATSAPP_NUMBER}&text=${MESSAGE}`;
  } else {
    // wa.me opens WhatsApp Desktop if installed, otherwise WhatsApp Web
    window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${MESSAGE}`, '_blank');
  }
}

// Pages where the button should be hidden (dashboard & admin areas)
const HIDDEN_PATH_PREFIXES = ['/dashboard', '/master-admin'];

export function WhatsAppButton() {
  const location = useLocation();
  const [hovered, setHovered] = useState(false);

  // Hide on dashboard / admin pages
  const isHidden = HIDDEN_PATH_PREFIXES.some((prefix) =>
    location.pathname.startsWith(prefix)
  );
  if (isHidden) return null;

  return (
    <button
      onClick={openWhatsApp}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      aria-label="Chat with us on WhatsApp"
      style={{
        position: 'fixed',
        bottom: '24px',
        right: '24px',
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        gap: '10px',
        background: '#25D366',
        color: '#fff',
        border: 'none',
        borderRadius: hovered ? '50px' : '50%',
        width: hovered ? 'auto' : '56px',
        height: '56px',
        padding: hovered ? '0 20px 0 16px' : '0',
        cursor: 'pointer',
        boxShadow: '0 4px 20px rgba(37,211,102,0.45)',
        transition: 'all 0.3s cubic-bezier(0.34,1.56,0.64,1)',
        overflow: 'hidden',
        whiteSpace: 'nowrap',
        justifyContent: 'center',
      }}
    >
      {/* WhatsApp SVG icon */}
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 32 32"
        fill="white"
        style={{ width: '28px', height: '28px', flexShrink: 0 }}
      >
        <path d="M16.002 2.4C8.48 2.4 2.4 8.48 2.4 16.002c0 2.37.62 4.69 1.8 6.72L2.4 29.6l7.08-1.78a13.56 13.56 0 0 0 6.522 1.66C23.524 29.48 29.6 23.4 29.6 16a13.598 13.598 0 0 0-13.598-13.6zm0 24.64a11.16 11.16 0 0 1-5.7-1.56l-.4-.24-4.2 1.06 1.1-4.08-.26-.42a11.2 11.2 0 1 1 9.46 5.24zm6.16-8.38c-.34-.17-2-.98-2.3-1.1-.3-.1-.52-.16-.74.18-.22.34-.84 1.08-1.04 1.3-.2.22-.38.24-.72.08a9.14 9.14 0 0 1-2.68-1.66 10.04 10.04 0 0 1-1.86-2.32c-.18-.34-.02-.52.16-.7.16-.16.34-.42.52-.62.18-.2.24-.34.36-.56.12-.22.06-.42-.02-.58-.08-.16-.74-1.78-1-2.44-.26-.64-.54-.56-.74-.56h-.62c-.22 0-.58.08-.88.42-.3.34-1.14 1.12-1.14 2.72 0 1.6 1.16 3.16 1.32 3.38.18.22 2.28 3.5 5.54 4.9.78.34 1.38.54 1.86.7.78.24 1.5.2 2.06.12.62-.1 1.92-.78 2.2-1.54.28-.76.28-1.42.2-1.56-.08-.12-.3-.2-.64-.36z" />
      </svg>

      {/* Label — only visible on hover */}
      {hovered && (
        <span
          style={{
            fontSize: '13px',
            fontWeight: 600,
            letterSpacing: '0.02em',
            animation: 'fadeIn 0.2s ease',
          }}
        >
          Chat on WhatsApp
        </span>
      )}

      {/* Pulse ring */}
      <span
        style={{
          position: 'absolute',
          inset: 0,
          borderRadius: '50%',
          border: '2px solid rgba(37,211,102,0.5)',
          animation: 'whatsapp-pulse 2s ease-out infinite',
          pointerEvents: 'none',
        }}
      />

      <style>{`
        @keyframes whatsapp-pulse {
          0%   { transform: scale(1);   opacity: 0.8; }
          70%  { transform: scale(1.5); opacity: 0; }
          100% { transform: scale(1.5); opacity: 0; }
        }
        @keyframes fadeIn {
          from { opacity: 0; transform: translateX(-6px); }
          to   { opacity: 1; transform: translateX(0); }
        }
      `}</style>
    </button>
  );
}
