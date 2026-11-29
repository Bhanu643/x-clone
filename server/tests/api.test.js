import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import mongoose from 'mongoose'
import { MongoMemoryServer } from 'mongodb-memory-server'
import request from 'supertest'

let app
let mongoServer
let userCookie
let otherUserCookie
let userId
let otherUserId
let postId
let followNotificationId

before(async () => {
  process.env.NODE_ENV = 'test'
  process.env.JWT_SECRET = 'test-only-secret-that-is-long-enough'
  process.env.CLIENT_URL = 'http://localhost:5173'
  process.env.GOOGLE_CLIENT_ID = ''
  process.env.GOOGLE_CLIENT_SECRET = ''
  process.env.GOOGLE_CALLBACK_URL = ''

  mongoServer = await MongoMemoryServer.create()
  process.env.MONGODB_URI = mongoServer.getUri('xclone_test')
  const { connectDatabase } = await import('../config/database.js')
  await connectDatabase()
  app = (await import('../app.js')).default
})

after(async () => {
  await mongoose.disconnect()
  await mongoServer?.stop()
})

function getSessionCookie(response) {
  const cookie = response.headers['set-cookie']?.find((value) =>
    value.startsWith('xclone_session='),
  )
  assert.ok(cookie, 'login or registration should set an auth cookie')
  return cookie.split(';')[0]
}

test('health endpoint reports the connected test database', async () => {
  const response = await request(app).get('/api/health')
  assert.equal(response.status, 200)
  assert.deepEqual(response.body, { status: 'ok', database: 'connected' })

  const providers = await request(app).get('/api/auth/providers')
  assert.deepEqual(providers.body, { google: false })
})

test('registration, login, protected session, and core social actions work', async (t) => {
  await t.test('registers users and rejects duplicate email or username', async () => {
    const response = await request(app).post('/api/auth/register').send({
      username: 'alice',
      email: 'alice@example.com',
      password: 'a-strong-password',
    })

    assert.equal(response.status, 201)
    assert.equal(response.body.user.username, 'alice')
    assert.equal('passwordHash' in response.body.user, false)
    userCookie = getSessionCookie(response)
    assert.match(response.headers['set-cookie'][0], /HttpOnly/i)
    userId = response.body.user.id

    const duplicate = await request(app).post('/api/auth/register').send({
      username: 'otheralice',
      email: 'alice@example.com',
      password: 'a-strong-password',
    })
    assert.equal(duplicate.status, 409)
  })

  await t.test('logs in and protects the current-user endpoint', async () => {
    const rejected = await request(app).get('/api/auth/me')
    assert.equal(rejected.status, 401)

    const invalidLogin = await request(app).post('/api/auth/login').send({
      email: 'alice@example.com',
      password: 'incorrect-password',
    })
    assert.equal(invalidLogin.status, 401)

    const login = await request(app).post('/api/auth/login').send({
      email: 'alice@example.com',
      password: 'a-strong-password',
    })
    assert.equal(login.status, 200)
    userCookie = getSessionCookie(login)

    const currentUser = await request(app)
      .get('/api/auth/me')
      .set('Cookie', userCookie)
    assert.equal(currentUser.status, 200)
    assert.equal(currentUser.body.user.id, userId)

    const updatedProfile = await request(app)
      .put('/api/users/profile')
      .set('Cookie', userCookie)
      .send({ displayName: 'Alice Example', bio: 'Building things.' })
    assert.equal(updatedProfile.status, 200)
    assert.equal(updatedProfile.body.user.bio, 'Building things.')
  })

  await t.test('creates posts and toggles like and repost state', async () => {
    const created = await request(app)
      .post('/api/posts')
      .set('Cookie', userCookie)
      .send({ content: 'Hello #MERN from the test suite' })
    assert.equal(created.status, 201)
    postId = created.body.post.id
    assert.equal(created.body.post.content, 'Hello #MERN from the test suite')
    assert.equal(created.body.post.commentCount, 0)

    const liked = await request(app)
      .post(`/api/posts/${postId}/like`)
      .set('Cookie', userCookie)
    assert.equal(liked.body.post.isLiked, true)
    assert.equal(liked.body.post.likesCount, 1)

    const unliked = await request(app)
      .post(`/api/posts/${postId}/like`)
      .set('Cookie', userCookie)
    assert.equal(unliked.body.post.isLiked, false)
    assert.equal(unliked.body.post.likesCount, 0)

    const reposted = await request(app)
      .post(`/api/posts/${postId}/repost`)
      .set('Cookie', userCookie)
    assert.equal(reposted.body.post.isReposted, true)

    const undone = await request(app)
      .post(`/api/posts/${postId}/repost`)
      .set('Cookie', userCookie)
    assert.equal(undone.body.post.isReposted, false)
  })

  await t.test('follows and unfollows, creates a comment, and reads notifications', async () => {
    const createdUser = await request(app).post('/api/auth/register').send({
      username: 'bob',
      email: 'bob@example.com',
      password: 'another-strong-password',
    })
    assert.equal(createdUser.status, 201)
    otherUserId = createdUser.body.user.id
    otherUserCookie = getSessionCookie(createdUser)

    const selfFollow = await request(app)
      .post(`/api/users/${userId.toUpperCase()}/follow`)
      .set('Cookie', userCookie)
    assert.equal(selfFollow.status, 400)

    const followed = await request(app)
      .post(`/api/users/${otherUserId}/follow`)
      .set('Cookie', userCookie)
    assert.equal(followed.status, 200)
    assert.equal(followed.body.following, true)
    assert.equal(followed.body.user.followersCount, 1)

    const followers = await request(app)
      .get('/api/users/bob/followers')
      .set('Cookie', userCookie)
    assert.equal(followers.body.users[0].username, 'alice')

    const following = await request(app)
      .get('/api/users/alice/following')
      .set('Cookie', userCookie)
    assert.equal(following.body.users[0].username, 'bob')

    const likedByOtherUser = await request(app)
      .post(`/api/posts/${postId}/like`)
      .set('Cookie', otherUserCookie)
    assert.equal(likedByOtherUser.body.post.likesCount, 1)

    const comment = await request(app)
      .post(`/api/posts/${postId}/comments`)
      .set('Cookie', otherUserCookie)
      .send({ content: 'A helpful reply' })
    assert.equal(comment.status, 201)
    assert.equal(comment.body.comment.content, 'A helpful reply')

    const comments = await request(app)
      .get(`/api/posts/${postId}/comments`)
      .set('Cookie', userCookie)
    assert.equal(comments.status, 200)
    assert.equal(comments.body.total, 1)

    const postWithComment = await request(app)
      .get(`/api/posts/${postId}`)
      .set('Cookie', userCookie)
    assert.equal(postWithComment.body.post.commentCount, 1)

    const notifications = await request(app)
      .get('/api/notifications')
      .set('Cookie', userCookie)
    assert.equal(notifications.status, 200)
    assert.ok(notifications.body.notifications.some((item) => item.type === 'comment'))
    assert.ok(notifications.body.notifications.some((item) => item.type === 'like'))

    const targetNotifications = await request(app)
      .get('/api/notifications')
      .set('Cookie', otherUserCookie)
    followNotificationId = targetNotifications.body.notifications.find(
      (item) => item.type === 'follow',
    )?.id
    assert.ok(followNotificationId)

    const unfollowed = await request(app)
      .post(`/api/users/${otherUserId}/follow`)
      .set('Cookie', userCookie)
    assert.equal(unfollowed.status, 200)
    assert.equal(unfollowed.body.following, false)

    const read = await request(app)
      .put(`/api/notifications/${followNotificationId}/read`)
      .set('Cookie', otherUserCookie)
    assert.equal(read.status, 200)
    assert.ok(read.body.readAt)

    const readAll = await request(app)
      .put('/api/notifications/read-all')
      .set('Cookie', userCookie)
    assert.equal(readAll.status, 200)

    const uploaded = await request(app)
      .post('/api/uploads/images')
      .set('Cookie', userCookie)
      .attach('image', Buffer.from('image bytes'), {
        filename: 'test.png',
        contentType: 'image/png',
      })
    assert.equal(uploaded.status, 503)
  })

  await t.test('searches posts, rejects an invalid post, and logs out', async () => {
    const search = await request(app)
      .get('/api/search')
      .query({ q: '#MERN', type: 'hashtags' })
      .set('Cookie', userCookie)
    assert.equal(search.status, 200)
    assert.equal(search.body.posts.length, 1)

    const invalid = await request(app)
      .post('/api/posts')
      .set('Cookie', userCookie)
      .send({ content: '' })
    assert.equal(invalid.status, 400)

    const forbiddenDelete = await request(app)
      .delete(`/api/posts/${postId}`)
      .set('Cookie', otherUserCookie)
    assert.equal(forbiddenDelete.status, 404)

    const logout = await request(app)
      .post('/api/auth/logout')
      .set('Cookie', userCookie)
    assert.equal(logout.status, 200)
  })
})
