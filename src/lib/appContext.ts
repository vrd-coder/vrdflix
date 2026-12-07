export function isInstalledAppContext() {
  if (typeof window === 'undefined') return false
  const standalone = window.matchMedia?.('(display-mode: standalone)').matches
  const iosStandalone = (navigator as Navigator & { standalone?: boolean }).standalone === true
  const twaReferrer = document.referrer.startsWith('android-app://com.vrdflix.app')
  return Boolean(standalone || iosStandalone || twaReferrer)
}
