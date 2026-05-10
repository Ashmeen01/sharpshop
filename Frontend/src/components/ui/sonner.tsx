import { useTheme } from "next-themes";
import { Toaster as Sonner, toast } from "sonner";

type ToasterProps = React.ComponentProps<typeof Sonner>;

const Toaster = ({ ...props }: ToasterProps) => {
  const { theme = "system" } = useTheme();

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      position="top-right"
      expand={false}
      closeButton
      toastOptions={{
        duration: 4500,
        unstyled: false,
        classNames: {
          toast: [
            "!rounded-xl !shadow-xl !border !border-gray-200",
            "!bg-white dark:!bg-zinc-900",
            "!text-gray-800 dark:!text-gray-100",
            "!py-4 !px-5 !gap-3 !min-w-[320px]",
            "!font-sans",
          ].join(" "),
          title: "!font-medium !text-sm !text-gray-900 dark:!text-gray-50",
          description: "!text-xs !text-gray-500 dark:!text-gray-400 !mt-0.5",
          icon: "!mt-0.5",
          closeButton: [
            "!bg-gray-100 dark:!bg-zinc-800",
            "!border-gray-200 dark:!border-zinc-700",
            "hover:!bg-gray-200 dark:hover:!bg-zinc-700",
            "!rounded-full !text-gray-500",
          ].join(" "),
          // Per-type: colored left border + subtle background tint
          success: "!border-l-4 !border-l-green-500 !bg-white dark:!bg-zinc-900",
          error:   "!border-l-4 !border-l-red-500   !bg-white dark:!bg-zinc-900",
          warning: "!border-l-4 !border-l-yellow-400 !bg-white dark:!bg-zinc-900",
          info:    "!border-l-4 !border-l-blue-500  !bg-white dark:!bg-zinc-900",
          loading: "!border-l-4 !border-l-gray-400  !bg-white dark:!bg-zinc-900",
        },
      }}
      {...props}
    />
  );
};

export { Toaster, toast };
