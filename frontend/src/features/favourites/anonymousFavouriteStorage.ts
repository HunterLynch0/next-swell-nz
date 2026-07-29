export const ANONYMOUS_FAVOURITES_STORAGE_KEY =
  'breakline-nz:starred-spots'

function readStoredValues(): unknown[] {
  try {
    const storedValue = localStorage.getItem(ANONYMOUS_FAVOURITES_STORAGE_KEY)

    if (storedValue === null) {
      return []
    }

    const parsedValue: unknown = JSON.parse(storedValue)
    return Array.isArray(parsedValue) ? parsedValue : []
  } catch {
    return []
  }
}

export function readAnonymousFavouriteIds(
  validSpotIds: ReadonlySet<number>,
): Set<number> {
  return new Set(
    readStoredValues().filter(
      (value): value is number =>
        typeof value === 'number' &&
        Number.isSafeInteger(value) &&
        validSpotIds.has(value),
    ),
  )
}

export function persistAnonymousFavouriteIds(
  favouriteIds: ReadonlySet<number>,
): void {
  try {
    localStorage.setItem(
      ANONYMOUS_FAVOURITES_STORAGE_KEY,
      JSON.stringify([...favouriteIds]),
    )
  } catch {
    // Favourites remain available in memory when storage is unavailable.
  }
}

export function removeMigratedAnonymousFavouriteIds(
  migratedIds: ReadonlySet<number>,
): void {
  const remainingValues = readStoredValues().filter(
    (value) => typeof value !== 'number' || !migratedIds.has(value),
  )

  try {
    localStorage.setItem(
      ANONYMOUS_FAVOURITES_STORAGE_KEY,
      JSON.stringify(remainingValues),
    )
  } catch {
    // Successful server favourites remain intact if local cleanup fails.
  }
}
