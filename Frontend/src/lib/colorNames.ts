/**
 * Converts a hex color code to the nearest human-readable color name.
 * Also provides a reverse lookup (color name → display hex for swatches).
 * Used so that orders and cart items display "Navy Blue" instead of "#1a237e".
 */

const COLOR_MAP: [number, number, number, string][] = [
  [255, 255, 255, 'White'],
  [0, 0, 0, 'Black'],
  [128, 128, 128, 'Gray'],
  [192, 192, 192, 'Silver'],
  [255, 0, 0, 'Red'],
  [139, 0, 0, 'Dark Red'],
  [255, 99, 71, 'Tomato Red'],
  [255, 165, 0, 'Orange'],
  [255, 200, 0, 'Amber'],
  [255, 255, 0, 'Yellow'],
  [154, 205, 50, 'Yellow Green'],
  [0, 128, 0, 'Green'],
  [0, 255, 0, 'Lime Green'],
  [0, 100, 0, 'Dark Green'],
  [34, 139, 34, 'Forest Green'],
  [0, 255, 127, 'Spring Green'],
  [0, 0, 255, 'Blue'],
  [0, 0, 139, 'Dark Blue'],
  [0, 0, 128, 'Navy Blue'],
  [30, 144, 255, 'Dodger Blue'],
  [135, 206, 235, 'Sky Blue'],
  [173, 216, 230, 'Light Blue'],
  [0, 128, 128, 'Teal'],
  [0, 139, 139, 'Dark Cyan'],
  [0, 255, 255, 'Cyan'],
  [128, 0, 128, 'Purple'],
  [75, 0, 130, 'Indigo'],
  [238, 130, 238, 'Violet'],
  [255, 20, 147, 'Deep Pink'],
  [255, 105, 180, 'Hot Pink'],
  [255, 182, 193, 'Light Pink'],
  [255, 192, 203, 'Pink'],
  [139, 69, 19, 'Saddle Brown'],
  [160, 82, 45, 'Sienna'],
  [210, 105, 30, 'Chocolate Brown'],
  [205, 133, 63, 'Peru'],
  [245, 222, 179, 'Wheat'],
  [255, 228, 196, 'Bisque'],
  [245, 245, 220, 'Beige'],
  [255, 250, 240, 'Floral White'],
  [64, 224, 208, 'Turquoise'],
  [72, 61, 139, 'Dark Slate Blue'],
  [100, 149, 237, 'Cornflower Blue'],
  [147, 112, 219, 'Medium Purple'],
  [199, 21, 133, 'Medium Violet Red'],
  [220, 20, 60, 'Crimson'],
  [255, 127, 80, 'Coral'],
  [250, 128, 114, 'Salmon'],
  [255, 160, 122, 'Light Salmon'],
  [240, 230, 140, 'Khaki'],
  [107, 142, 35, 'Olive Green'],
  [128, 128, 0, 'Olive'],
  [60, 179, 113, 'Medium Sea Green'],
  [46, 139, 87, 'Sea Green'],
  [144, 238, 144, 'Light Green'],
  [152, 251, 152, 'Pale Green'],
  [0, 250, 154, 'Medium Spring Green'],
  [32, 178, 170, 'Light Sea Green'],
  [95, 158, 160, 'Cadet Blue'],
  [70, 130, 180, 'Steel Blue'],
  [119, 136, 153, 'Light Slate Gray'],
  [112, 128, 144, 'Slate Gray'],
  [47, 79, 79, 'Dark Slate Gray'],
  [176, 196, 222, 'Light Steel Blue'],
  [65, 105, 225, 'Royal Blue'],
  [106, 90, 205, 'Slate Blue'],
  [123, 104, 238, 'Medium Slate Blue'],
  [153, 50, 204, 'Dark Orchid'],
  [148, 0, 211, 'Dark Violet'],
  [139, 0, 139, 'Dark Magenta'],
  [128, 0, 0, 'Maroon'],
  [165, 42, 42, 'Brown'],
  [188, 143, 143, 'Rosy Brown'],
  [255, 250, 205, 'Lemon Chiffon'],
  [255, 215, 0, 'Gold'],
];

function hexToRgb(hex: string): [number, number, number] | null {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return null;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  if (isNaN(r) || isNaN(g) || isNaN(b)) return null;
  return [r, g, b];
}

function colorDistance(a: [number, number, number], b: [number, number, number]): number {
  return Math.sqrt(
    Math.pow(a[0] - b[0], 2) +
    Math.pow(a[1] - b[1], 2) +
    Math.pow(a[2] - b[2], 2)
  );
}

export function hexToColorName(hex: string): string {
  if (!hex || !hex.startsWith('#')) return hex;
  const rgb = hexToRgb(hex);
  if (!rgb) return hex;

  let closest = COLOR_MAP[0];
  let minDist = Infinity;

  for (const entry of COLOR_MAP) {
    const dist = colorDistance(rgb, [entry[0], entry[1], entry[2]]);
    if (dist < minDist) {
      minDist = dist;
      closest = entry;
    }
  }

  return closest[3];
}

/** 
 * Reverse lookup: given a color name like "Navy Blue", return the 
 * hex string "#000080" so we can render a swatch background-color.
 * Falls back to the input itself (handles CSS color names like "red").
 */
export function colorNameToHex(name: string): string {
  if (!name) return '#cccccc';
  // Already a hex?
  if (name.startsWith('#')) return name;
  const found = COLOR_MAP.find(e => e[3].toLowerCase() === name.toLowerCase());
  if (found) {
    const [r, g, b] = found;
    return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
  }
  // Fall back – browser may understand the name as a valid CSS color
  return name;
}

/** Returns true if the value looks like a hex color code (#rrggbb / #rgb). */
export function isHexColor(value: string): boolean {
  return /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(value);
}

/**
 * Normalise a color value that might be a hex OR an existing name.
 * Always returns a human-readable name.
 */
export function normaliseColorName(value: string): string {
  if (!value) return '';
  if (isHexColor(value)) return hexToColorName(value);
  return value; // already a name
}
