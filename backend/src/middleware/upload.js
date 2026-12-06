import crypto from 'node:crypto'
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import multer from 'multer'
import { ApiError } from '../utils/ApiError.js'

export const UPLOAD_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../uploads')
const PRODUCT_DIR = path.join(UPLOAD_ROOT, 'products')

const MAX_FILE_SIZE = 5 * 1024 * 1024 // 5 MB
const MAX_FILES = 8

/** Real file signatures — the client-declared MIME type is never trusted on its own. */
const SIGNATURES = [
  { ext: 'jpg', mime: 'image/jpeg', test: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  { ext: 'png', mime: 'image/png', test: (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) },
  { ext: 'webp', mime: 'image/webp', test: (b) => b.subarray(0, 4).toString('ascii') === 'RIFF' && b.subarray(8, 12).toString('ascii') === 'WEBP' },
  { ext: 'avif', mime: 'image/avif', test: (b) => b.subarray(4, 8).toString('ascii') === 'ftyp' && /avi[fs]/.test(b.subarray(8, 12).toString('ascii')) },
]

/** Multer keeps files in memory so we can inspect their bytes before anything touches disk. */
export const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE, files: MAX_FILES },
  fileFilter: (_req, file, cb) => {
    if (SIGNATURES.some((s) => s.mime === file.mimetype)) return cb(null, true)
    cb(ApiError.badRequest(`"${file.originalname}" is not a supported image (JPEG, PNG, WebP or AVIF)`))
  },
}).array('images', MAX_FILES)

/** Translates multer's errors into friendly 400s. */
export const handleUpload = (req, res, next) =>
  imageUpload(req, res, (err) => {
    if (!err) return next()
    if (err instanceof multer.MulterError) {
      const messages = {
        LIMIT_FILE_SIZE: 'Each image must be 5 MB or smaller',
        LIMIT_FILE_COUNT: `Upload up to ${MAX_FILES} images at a time`,
        LIMIT_UNEXPECTED_FILE: 'Images must be sent in the "images" field',
      }
      return next(ApiError.badRequest(messages[err.code] ?? 'Upload failed'))
    }
    next(err)
  })

/** Verifies signatures and writes files with random names. Returns public paths. */
export const saveProductImages = async (files) => {
  await fs.mkdir(PRODUCT_DIR, { recursive: true })
  const saved = []
  for (const file of files) {
    const type = SIGNATURES.find((s) => s.test(file.buffer))
    if (!type || type.mime !== file.mimetype) {
      throw ApiError.badRequest(`"${file.originalname}" is not a valid image file`)
    }
    const name = `${crypto.randomUUID()}.${type.ext}`
    await fs.writeFile(path.join(PRODUCT_DIR, name), file.buffer, { flag: 'wx' })
    saved.push({ path: `/uploads/products/${name}`, size: file.size, type: type.mime })
  }
  return saved
}
