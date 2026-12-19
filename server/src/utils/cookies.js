export function getSessionCookieOptions() {
  const isProd = process.env.NODE_ENV === 'production';
  const crossOrigin = process.env.CROSS_ORIGIN_COOKIES === 'true';
  return {
    httpOnly: true,
    sameSite: isProd && crossOrigin ? 'none' : 'lax',
    secure: isProd,
    path: '/',
    maxAge: 1000 * 60 * 60 * 24 * 7,
  };
}

export const SESSION_COOKIE_NAME = 'internhub.sid';
