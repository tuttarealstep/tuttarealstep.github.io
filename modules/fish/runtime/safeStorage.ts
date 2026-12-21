// Storage can be unavailable (private browsing, blocked cookies), so every call tolerates it.

export function readStorage(key: string) {
  try {
    return localStorage.getItem(key)
  }
  catch {
    return null
  }
}

export function writeStorage(key: string, value: string) {
  try {
    localStorage.setItem(key, value)
  }
  catch {
    // Nothing to do: the value is simply not persisted.
  }
}

export function removeStorage(key: string) {
  try {
    localStorage.removeItem(key)
  }
  catch {
    // Nothing to do: there is nothing persisted to remove.
  }
}
