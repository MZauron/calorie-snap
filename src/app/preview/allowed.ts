/** Where /preview may be seen: a development build, or a deployed site behind the SITE_PASSWORD curtain (staging). Never production. */
export function previewAllowed(source: { NODE_ENV: string; SITE_PASSWORD?: string }): boolean {
  return source.NODE_ENV !== "production" || !!source.SITE_PASSWORD;
}
