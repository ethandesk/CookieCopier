function pickCookie(existing, candidate) {
  const existingPath = existing.path || '/';
  const candidatePath = candidate.path || '/';
  if (candidatePath.length !== existingPath.length) {
    return candidatePath.length > existingPath.length ? candidate : existing;
  }
  if (candidate.secure && !existing.secure) {
    return candidate;
  }
  if (existing.secure && !candidate.secure) {
    return existing;
  }
  return candidate;
}

function dedupeCookies(cookies) {
  const byName = new Map();
  for (const cookie of cookies) {
    const existing = byName.get(cookie.name);
    byName.set(cookie.name, existing ? pickCookie(existing, cookie) : cookie);
  }
  return [...byName.values()];
}

export async function getCookieString(url) {
  const cookies = dedupeCookies(await chrome.cookies.getAll({ url }));
  return {
    text: cookies.map((c) => `${c.name}=${c.value}`).join('; '),
    count: cookies.length,
  };
}
