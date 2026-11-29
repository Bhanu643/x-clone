import mongoose from 'mongoose'

const postSchema = new mongoose.Schema(
  {
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    content: { type: String, default: '', trim: true, maxlength: 280 },
    imageUrl: { type: String, default: '' },
    commentCount: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true },
)

postSchema.index({ createdAt: -1, _id: -1 })
postSchema.index({ author: 1, createdAt: -1 })

export default mongoose.model('Post', postSchema)
