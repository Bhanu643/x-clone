import AppError from '../utils/AppError.js'
import { uploadImage } from '../services/imageUploadService.js'

export async function uploadImageFile(request, response) {
  if (!request.file) throw new AppError(400, 'Choose an image to upload.')
  const imageUrl = await uploadImage(request.file.buffer)
  response.status(201).json({ imageUrl })
}
