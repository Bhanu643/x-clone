import mongoose from 'mongoose'
import Notification from '../models/Notification.js'
import AppError from '../utils/AppError.js'
import { getPagination } from '../utils/pagination.js'
import { presentUser } from '../utils/serializers.js'

export async function getNotifications(request, response) {
  const { page, limit, skip } = getPagination(request.query)
  const filter = { recipient: request.user._id }
  const [notifications, total, unreadCount] = await Promise.all([
    Notification.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('sender', 'username displayName avatarUrl')
      .populate('post', 'content imageUrl'),
    Notification.countDocuments(filter),
    Notification.countDocuments({ ...filter, readAt: null }),
  ])

  response.json({
    notifications: notifications.map((notification) => ({
      id: notification._id.toString(),
      type: notification.type,
      sender: presentUser(notification.sender),
      post: notification.post
        ? {
            id: notification.post._id.toString(),
            content: notification.post.content,
            imageUrl: notification.post.imageUrl,
          }
        : null,
      readAt: notification.readAt,
      createdAt: notification.createdAt,
    })),
    unreadCount,
    pagination: { page, limit, hasMore: skip + notifications.length < total },
  })
}

export async function markNotificationRead(request, response) {
  if (!mongoose.isValidObjectId(request.params.notificationId)) {
    throw new AppError(404, 'Notification not found.')
  }
  const notification = await Notification.findOneAndUpdate(
    { _id: request.params.notificationId, recipient: request.user._id },
    { $set: { readAt: new Date() } },
    { new: true },
  )
  if (!notification) throw new AppError(404, 'Notification not found.')
  response.json({ id: notification._id.toString(), readAt: notification.readAt })
}

export async function markAllNotificationsRead(request, response) {
  await Notification.updateMany(
    { recipient: request.user._id, readAt: null },
    { $set: { readAt: new Date() } },
  )
  response.json({ message: 'Notifications marked as read.' })
}
