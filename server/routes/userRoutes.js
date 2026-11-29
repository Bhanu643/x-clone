import { Router } from 'express'
import {
  getFollowers,
  getFollowing,
  getSuggestions,
  getUserProfile,
  toggleFollow,
  updateProfile,
} from '../controllers/userController.js'
import requireAuth from '../middleware/requireAuth.js'
import validate from '../middleware/validate.js'
import { updateProfileSchema } from '../validation/schemas.js'

const router = Router()

router.use(requireAuth)
router.get('/suggestions', getSuggestions)
router.put('/profile', validate(updateProfileSchema), updateProfile)
router.post('/:userId/follow', toggleFollow)
router.get('/:username/followers', getFollowers)
router.get('/:username/following', getFollowing)
router.get('/:username', getUserProfile)

export default router
