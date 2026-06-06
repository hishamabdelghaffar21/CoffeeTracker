const VIDEO_EXTENSIONS = new Set(['mp4', 'mov', 'webm', 'ogg', 'mkv', 'avi'])

export function isVideo(url: string): boolean {
  const ext = url.split('?')[0].split('.').pop()?.toLowerCase() ?? ''
  return VIDEO_EXTENSIONS.has(ext)
}
