export function registerServiceWorker(): void {
  if (!import.meta.env.PROD || !window.isSecureContext || !('serviceWorker' in navigator)) return
  const register = () => {
    void navigator.serviceWorker
      .register('/sw.js', { scope: '/', updateViaCache: 'none' })
      .catch((error) =>
        console.warn('Smart Window: Service Worker konnte nicht registriert werden.', error),
      )
  }
  if (document.readyState === 'complete') register()
  else window.addEventListener('load', register, { once: true })
}
