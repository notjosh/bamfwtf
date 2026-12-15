import { fillPlaceholders } from "../lib/template.ts";

/**
 * fills in favicon.svg with a short label (a day count, or ✓). the template is passed in because
 * the browser imports it with `?raw` while the build reads it from disk.
 * iOS rounds its own icons, so those want square corners
 */
export function faviconSvg(template: string, label: string, { rounded = true } = {}): string {
  return fillPlaceholders(template, {
    label,
    fontSize: label.length >= 3 ? "14" : "20",
    radius: rounded ? "7" : "0",
  });
}

export function faviconHref(template: string, label: string): string {
  return `data:image/svg+xml,${encodeURIComponent(faviconSvg(template, label))}`;
}
