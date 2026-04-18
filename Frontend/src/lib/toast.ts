import { toast } from 'sonner';

/**
 * Global toast helper — replaces all native browser alert() calls.
 * Uses Sonner under the hood (already installed & wired in App.tsx).
 */

export const showToast = {
  success: (title: string, description?: string) =>
    toast.success(title, {
      description,
      duration: 4000,
    }),

  error: (title: string, description?: string) =>
    toast.error(title, {
      description,
      duration: 5000,
    }),

  warning: (title: string, description?: string) =>
    toast.warning(title, {
      description,
      duration: 4500,
    }),

  info: (title: string, description?: string) =>
    toast.info(title, {
      description,
      duration: 4000,
    }),

  loading: (title: string, description?: string) =>
    toast.loading(title, {
      description,
    }),

  promise: toast.promise,
};

export { toast };
