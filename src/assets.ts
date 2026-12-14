// Vite supplies the site root, including the repository path on GitHub Pages.
export function assetUrl(filename: string): string {
  return import.meta.env.BASE_URL + filename
}
