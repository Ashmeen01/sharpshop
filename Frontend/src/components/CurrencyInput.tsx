import * as React from "react";
import { Input } from "@/components/ui/input";

interface CurrencyInputProps extends Omit<React.ComponentProps<typeof Input>, "onChange" | "value"> {
  value: string | number;
  onValueChange: (value: string) => void;
}

export function CurrencyInput({ value, onValueChange, ...props }: CurrencyInputProps) {
  const formatValue = (val: string | number) => {
    if (!val && val !== 0) return "";
    const numericValue = val.toString().replace(/[^0-9.]/g, "");
    if (!numericValue) return "";
    
    const parts = numericValue.split(".");
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    return parts.join(".");
  };

  const [displayValue, setDisplayValue] = React.useState(formatValue(value));

  React.useEffect(() => {
    setDisplayValue(formatValue(value));
  }, [value]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawValue = e.target.value.replace(/,/g, "");
    // Allow only numbers and one decimal point
    if (/^[0-9]*\.?[0-9]*$/.test(rawValue)) {
      onValueChange(rawValue);
      setDisplayValue(formatValue(rawValue));
    }
  };

  return (
    <Input
      {...props}
      type="text"
      value={displayValue}
      onChange={handleChange}
    />
  );
}
