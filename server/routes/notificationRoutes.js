import { Router } from 'express'
import {
  getNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../controllers/notificationController.js'
import requireAuth from '../middleware/requireAuth.js'

const router = Router()

router.use(requireAuth)
router.get('/', getNotifications)
router.put('/read-all', markAllNotificationsRead)
router.put('/:notificationId/read', markNotificationRead)

export default router
