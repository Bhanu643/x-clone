import { v2 as cloudinary } from 'cloudinary'
import { Readable } from 'node:stream'
import AppError from '../utils/AppError.js'

function configureCloudinary() {
  const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } =
    process.env
  if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
    throw new AppError(503, 'Image uploads are not configured.')
  }

  cloudinary.config({
    cloud_name: CLOUDINARY_CLOUD_NAME,
    api_key: CLOUDINARY_API_KEY,
    api_secret: CLOUDINARY_API_SECRET,
    secure: true,
  })
}

export function uploadImage(buffer) {
  configureCloudinary()

  return new Promise((resolve, reject) => {
    const upload = cloudinary.uploader.upload_stream(
      {
        folder: 'x-clone',
        resource_type: 'image',
        transformation: [
          { width: 1600, height: 1600, crop: 'limit' },
          { quality: 'auto', fetch_format: 'auto' },
        ],
      },
      (error, result) => {
        if (error) {
          console.error(`Cloudinary upload failed: ${error.name}`)
          return reject(new AppError(502, 'Image upload failed.'))
        }
        if (!result?.secure_url) return reject(new AppError(502, 'Image upload failed.'))
        resolve(result.secure_url)
      },
    )
    Readable.from(buffer).pipe(upload)
  })
}
