export const home = 'http://localhost:5173'
export const endpoint = 'http://localhost:4000/api/v1/extension/'
export async function call(token, path, method = 'GET', body) {
  let r = await fetch(endpoint + path, {
    method,
    credentials: 'omit',
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(8000),
  })
  if (!r.ok)
    throw Error(
      r.status === 401
        ? 'Key expired or revoked'
        : r.status === 400 || r.status === 404
          ? 'Plan unavailable'
          : 'Try again later',
    )
  return (await r.json()).data
}
export const origins = (d) => ['https://' + d + '/*', 'https://www.' + d + '/*']
