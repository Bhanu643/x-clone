import { Router } from 'express'
import {
  createComment,
  createPost,
  deletePost,
  getComments,
  getPost,
  getPosts,
  toggleLike,
  toggleRepost,
} from '../controllers/postController.js'
import requireAuth from '../middleware/requireAuth.js'
import validate from '../middleware/validate.js'
import { commentSchema, createPostSchema } from '../validation/schemas.js'

const router = Router()

router.use(requireAuth)
router.get('/', getPosts)
router.post('/', validate(createPostSchema), createPost)
router.get('/:postId', getPost)
router.delete('/:postId', deletePost)
router.post('/:postId/like', toggleLike)
router.post('/:postId/repost', toggleRepost)
router.get('/:postId/comments', getComments)
router.post('/:postId/comments', validate(commentSchema), createComment)

export default router
