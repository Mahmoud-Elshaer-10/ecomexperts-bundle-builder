import { validateCatalog, type Catalog } from './catalog'

/** Load the REST catalog during development and the canonical file in production. */
export async function loadCatalog(): Promise<Catalog> {
  if (import.meta.env.PROD) {
    const database = await import('../../data/db.json')
    return validateCatalog(database.catalog)
  }

  const response = await fetch(`${import.meta.env.BASE_URL}api/catalog`)
  if (!response.ok) {
    throw new Error(`Catalog request failed (${response.status})`)
  }
  return validateCatalog(await response.json())
}
