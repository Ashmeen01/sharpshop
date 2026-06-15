import { toast } from 'sonner';

/**
 * Global toast helper — replaces all native browser alert() calls.
 * Uses Sonner under the hood (already installed & wired in App.tsx).
 */

const stripEmojis = (str?: string) => {
  if (!str) return str;
  // This regex matches most emojis and extended pictographics
  return str.replace(/[\p{Emoji_Presentation}\p{Extended_Pictographic}]/gu, '').trim();
};

export const showToast = {
  success: (title: string, description?: string) =>
    toast.success(stripEmojis(title), {
      description: stripEmojis(description),
      duration: 1500,
    }),

  error: (title: string, description?: string) =>
    toast.error(stripEmojis(title), {
      description: stripEmojis(description),
      duration: 1500,
    }),

  warning: (title: string, description?: string) =>
    toast.warning(stripEmojis(title), {
      description: stripEmojis(description),
      duration: 1500,
    }),

  info: (title: string, description?: string) =>
    toast.info(stripEmojis(title), {
      description: stripEmojis(description),
      duration: 1500,
    }),

  loading: (title: string, description?: string) =>
    toast.loading(stripEmojis(title), {
      description: stripEmojis(description),
    }),

  promise: toast.promise,
};

export { toast };
