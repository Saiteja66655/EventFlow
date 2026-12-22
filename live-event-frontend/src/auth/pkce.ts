function base64UrlEncode(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer)
  let binary = ''

  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte)
  })

  return btoa(binary)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '')
}

export function generateRandomString(length = 64): string {
  const characters =
    'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~'

  const randomValues = crypto.getRandomValues(
    new Uint8Array(length),
  )

  return Array.from(randomValues)
    .map((value) => characters[value % characters.length])
    .join('')
}

export async function generateCodeChallenge(
  verifier: string,
): Promise<string> {
  const encoder = new TextEncoder()
  const data = encoder.encode(verifier)

  const digest = await crypto.subtle.digest('SHA-256', data)

  return base64UrlEncode(digest)
}