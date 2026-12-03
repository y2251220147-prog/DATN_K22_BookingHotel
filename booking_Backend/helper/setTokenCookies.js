const secureCookies = process.env.COOKIE_SECURE !== "false";

export const authCookieOptions = {
  httpOnly: true,
  secure: secureCookies,
  sameSite: secureCookies ? "none" : "lax",
  path: "/",
};

export function setTokenCookies(res, accessToken, refreshToken, remember) {
  const maxAgeAccess = remember ? 20 * 60 * 1000 : 15 * 60 * 1000;
  res.cookie("token", accessToken, {
    ...authCookieOptions,
    maxAge: maxAgeAccess,
  });
  res.cookie("refreshToken", refreshToken, {
    ...authCookieOptions,
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}
