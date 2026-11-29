import { Router } from 'express'
import { getTrending, search } from '../controllers/searchController.js'
import requireAuth from '../middleware/requireAuth.js'

const router = Router()

router.use(requireAuth)
router.get('/', search)
router.get('/trending', getTrending)

export default router
