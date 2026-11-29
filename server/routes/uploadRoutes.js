import { Router } from 'express'
import multer from 'multer'
import { uploadImageFile } from '../controllers/uploadController.js'
import requireAuth from '../middleware/requireAuth.js'

const router = Router()
const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (_request, file, callback) => {
    if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.mimetype)) {
      const error = new Error('Use a JPG, PNG, WebP, or GIF image.')
      error.statusCode = 400
      return callback(error)
    }
    callback(null, true)
  },
})

router.post('/images', requireAuth, imageUpload.single('image'), uploadImageFile)

export default router
