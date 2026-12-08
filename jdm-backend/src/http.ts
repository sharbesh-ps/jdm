import type { IncomingMessage, ServerResponse } from 'node:http'

const MAX_BODY_BYTES = 5 * 1024 * 1024 // 5 MB is plenty for a decision graph + request
const DRAIN_LIMIT_BYTES = 50 * 1024 * 1024

export class HttpError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

export function sendJson(res: ServerResponse, status: number, body: unknown) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json')
  res.end(JSON.stringify(body))
}

/**
 * Reads the request body as text. Bodies over MAX_BODY_BYTES are rejected with 413,
 * but only after the rest of the upload has been read and thrown away: replying
 * while unread data is still arriving makes the socket close with a reset, and the
 * client never sees the 413. Uploads past DRAIN_LIMIT_BYTES are cut off outright.
 */
export function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    let size = 0
    let tooLarge = Number(req.headers['content-length'] ?? 0) > MAX_BODY_BYTES
    const chunks: Buffer[] = []

    req.on('data', (chunk: Buffer) => {
      size += chunk.length
      if (size > DRAIN_LIMIT_BYTES) {
        req.destroy()
        return
      }
      if (size > MAX_BODY_BYTES) tooLarge = true
      if (!tooLarge) chunks.push(chunk)
    })
    req.on('end', () => {
      if (tooLarge) reject(new HttpError(413, 'Request body too large'))
      else resolve(Buffer.concat(chunks).toString('utf8'))
    })
    req.on('error', reject)
    req.on('close', () => {
      if (!req.complete) reject(new HttpError(413, 'Request body too large'))
    })
  })
}
