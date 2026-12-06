const dollars = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
})

export function formatMoney(cents: number): string {
  return dollars.format(cents / 100)
}

export function assetUrl(path: string): string {
  return `${import.meta.env.BASE_URL}${path}`
}
