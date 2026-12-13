/** Cloudinary rasmiga avtomatik format, sifat va oʻlcham qoʻshadi */
export function cld(url: string | undefined, width = 800) {
  if (!url) return '';
  if (!url.includes('res.cloudinary.com') || !url.includes('/upload/')) return url;
  return url.replace('/upload/', `/upload/f_auto,q_auto,c_limit,w_${width}/`);
}
