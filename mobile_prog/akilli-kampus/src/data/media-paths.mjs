const mediaPattern = /^(media-v2\/[a-z0-9-]+\.jpg|bildirimler\/[a-zA-Z0-9_-]+\.[a-zA-Z0-9]{1,12})$/;

export function isMediaPath(path) {
  return typeof path === 'string' && mediaPattern.test(path);
}

export function oldMediaPath(uri) {
  if (typeof uri !== 'string' || !uri.startsWith('file:///') || /[\\?#\n\r]/.test(uri)) return null;
  const match = uri.match(/(?:^|\/)(bildirimler\/[^/]+)$/);
  return match && isMediaPath(match[1]) ? match[1] : null;
}
