/** Share URLs. Kept separate from links.ts so pages that only share don't load every result's content. */

export function shareUrl(
  origin: string,
  params: URLSearchParams,
  basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "",
): string {
  return `${origin}${basePath}/share/?${params.toString()}`;
}

/** WhatsApp's own share link: opens the app (or WhatsApp Web) with the message filled in. */
export function whatsappShareUrl(message: string): string {
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}

export function facebookShareUrl(url: string): string {
  return `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`;
}
