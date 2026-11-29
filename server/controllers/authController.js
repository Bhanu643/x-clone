import bcrypt from 'bcryptjs'
import crypto from 'node:crypto'
import { OAuth2Client } from 'google-auth-library'
import User from '../models/User.js'
import AppError from '../utils/AppError.js'
import { presentUserWithStats } from '../services/userPresentation.js'
import { authCookieName, createAuthToken, getCookieOptions } from '../utils/authToken.js'

const passwordRounds = 12

function setSession(response, userId) {
  response.cookie(authCookieName, createAuthToken(userId), getCookieOptions())
}

export async function register(request, response) {
  const { username, email, password, displayName } = request.body
  const passwordHash = await bcrypt.hash(password, passwordRounds)
  const user = await User.create({
    username,
    email,
    displayName: displayName || username,
    passwordHash,
  })

  setSession(response, user._id)
  response.status(201).json({ user: await presentUserWithStats(user, user._id) })
}

export async function login(request, response) {
  const { email, password } = request.body
  const user = await User.findOne({ email }).select('+passwordHash')
  const passwordMatches =
    user?.passwordHash && (await bcrypt.compare(password, user.passwordHash))

  if (!passwordMatches) {
    throw new AppError(401, 'Email or password is incorrect.')
  }

  setSession(response, user._id)
  response.json({ user: await presentUserWithStats(user, user._id) })
}

export function logout(_request, response) {
  const { maxAge: _maxAge, ...clearOptions } = getCookieOptions()
  response.clearCookie(authCookieName, clearOptions)
  response.status(200).json({ message: 'You are signed out.' })
}

export async function getCurrentUser(request, response) {
  response.json({
    user: await presentUserWithStats(request.user, request.user._id),
  })
}

export function getAuthProviders(_request, response) {
  response.json({
    google: Boolean(
      process.env.GOOGLE_CLIENT_ID &&
        process.env.GOOGLE_CLIENT_SECRET &&
        process.env.GOOGLE_CALLBACK_URL,
    ),
  })
}

function getGoogleOAuthClient() {
  const { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_CALLBACK_URL } = process.env
  if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET || !GOOGLE_CALLBACK_URL) {
    throw new AppError(503, 'Google sign-in is not configured.')
  }

  return new OAuth2Client(GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_CALLBACK_URL)
}

export function startGoogleAuth(_request, response) {
  const client = getGoogleOAuthClient()
  const state = crypto.randomBytes(32).toString('hex')

  response.cookie('xclone_oauth_state', state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/api/auth/google/callback',
    maxAge: 10 * 60 * 1000,
  })

  response.redirect(
    client.generateAuthUrl({
      access_type: 'online',
      prompt: 'select_account',
      scope: ['openid', 'email', 'profile'],
      state,
    }),
  )
}

function makeUsernameBase(email) {
  const localPart = email.split('@')[0].toLowerCase().replace(/[^a-z0-9_]/g, '_')
  return localPart.replace(/^_+|_+$/g, '').slice(0, 14) || 'member'
}

async function findOrCreateGoogleUser(payload) {
  if (!payload.email || payload.email_verified !== true || !payload.sub) {
    throw new AppError(401, 'Google could not verify this account.')
  }

  let user = await User.findOne({ googleId: payload.sub })
  if (user) return user

  user = await User.findOne({ email: payload.email.toLowerCase() })
  if (user) {
    user.googleId = payload.sub
    if (!user.avatarUrl && payload.picture) user.avatarUrl = payload.picture
    await user.save()
    return user
  }

  const base = makeUsernameBase(payload.email)
  let username = base
  while (await User.exists({ username })) {
    username = `${base.slice(0, 14)}_${crypto.randomBytes(2).toString('hex')}`
  }

  return User.create({
    username,
    email: payload.email.toLowerCase(),
    displayName: String(payload.name || base).slice(0, 50),
    googleId: payload.sub,
    avatarUrl: payload.picture || '',
  })
}

export async function finishGoogleAuth(request, response) {
  const frontendUrl = (process.env.CLIENT_URL || 'http://localhost:5173')
    .split(',')[0]
    .trim()
  const clearStateCookie = () =>
    response.clearCookie('xclone_oauth_state', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/api/auth/google/callback',
    })

  const { code, state } = request.query
  const expectedState = request.cookies?.xclone_oauth_state
  clearStateCookie()

  if (
    typeof code !== 'string' ||
    typeof state !== 'string' ||
    !expectedState ||
    state.length !== expectedState.length ||
    !crypto.timingSafeEqual(Buffer.from(state), Buffer.from(expectedState))
  ) {
    return response.redirect(`${frontendUrl}/login?error=google_auth_failed`)
  }

  try {
    const client = getGoogleOAuthClient()
    const { tokens } = await client.getToken(code)
    if (!tokens.id_token) throw new AppError(401, 'Google sign-in could not be completed.')

    const ticket = await client.verifyIdToken({
      idToken: tokens.id_token,
      audience: process.env.GOOGLE_CLIENT_ID,
    })
    const payload = ticket.getPayload()
    if (!payload) throw new AppError(401, 'Google sign-in could not be completed.')

    const user = await findOrCreateGoogleUser(payload)
    setSession(response, user._id)
    return response.redirect(`${frontendUrl}/home`)
  } catch (error) {
    console.error(`Google OAuth callback failed: ${error.name}`)
    return response.redirect(`${frontendUrl}/login?error=google_auth_failed`)
  }
}
