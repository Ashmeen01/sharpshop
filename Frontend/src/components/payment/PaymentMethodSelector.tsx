import { CreditCard, Building2 } from "lucide-react";

interface PaymentMethodSelectorProps {
  value: string;
  onChange: (value: string) => void;
  showWhatsApp?: boolean;
}

export function PaymentMethodSelector({ value, onChange, showWhatsApp }: PaymentMethodSelectorProps) {
  return (
    <div className="space-y-3" role="radiogroup" aria-label="Payment Method Selector">
      <button
        type="button"
        className={`w-full flex items-center space-x-3 p-4 rounded-xl border-2 text-left transition-all ${
          value === 'monnify' 
            ? 'border-primary bg-primary/5 shadow-sm' 
            : 'border-border hover:border-primary/20 bg-card hover:bg-slate-50/50'
        }`}
        onClick={() => onChange('monnify')}
        role="radio"
        aria-checked={value === 'monnify'}
      >
        <div className="bg-primary/10 p-2 rounded-lg text-primary shrink-0">
          <CreditCard className="h-5 w-5" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-sm text-slate-800 dark:text-slate-200">Online Payment (Instant)</p>
          <p className="text-xs text-muted-foreground truncate">Pay with Card, Bank Transfer or USSD via Monnify</p>
        </div>
        {value === 'monnify' && <div className="h-2.5 w-2.5 rounded-full bg-primary shrink-0" />}
      </button>

      <button
        type="button"
        className={`w-full flex items-center space-x-3 p-4 rounded-xl border-2 text-left transition-all ${
          value === 'manual' 
            ? 'border-primary bg-primary/5 shadow-sm' 
            : 'border-border hover:border-primary/20 bg-card hover:bg-slate-50/50'
        }`}
        onClick={() => onChange('manual')}
        role="radio"
        aria-checked={value === 'manual'}
      >
        <div className="bg-primary/10 p-2 rounded-lg text-primary shrink-0">
          <Building2 className="h-5 w-5" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-sm text-slate-800 dark:text-slate-200">Manual Bank Transfer</p>
          <p className="text-xs text-muted-foreground truncate">Direct transfer – details shared after selection</p>
        </div>
        {value === 'manual' && <div className="h-2.5 w-2.5 rounded-full bg-primary shrink-0" />}
      </button>

      {showWhatsApp && (
        <>
          <div className="flex items-center gap-2 my-3">
            <div className="h-[1px] flex-1 bg-border/80" />
            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest shrink-0">Or checkout via</span>
            <div className="h-[1px] flex-1 bg-border/80" />
          </div>
          
          <button
            type="button"
            className={`w-full flex items-center space-x-3 p-4 rounded-xl border-2 text-left transition-all ${
              value === 'whatsapp' 
                ? 'border-success/60 bg-success/5 shadow-sm' 
                : 'border-border hover:border-success/20 bg-card hover:bg-slate-50/50'
            }`}
            onClick={() => onChange('whatsapp')}
            role="radio"
            aria-checked={value === 'whatsapp'}
          >
            <div className="bg-success/10 p-2 rounded-lg text-success shrink-0">
              <svg className="h-5 w-5 fill-current" viewBox="0 0 24 24">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/>
              </svg>
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-sm text-slate-800 dark:text-slate-200">WhatsApp Checkout</p>
              <p className="text-xs text-muted-foreground truncate">Complete your order via chat</p>
            </div>
            {value === 'whatsapp' && <div className="h-2.5 w-2.5 rounded-full bg-success shrink-0" />}
          </button>
        </>
      )}
    </div>
  );
}

