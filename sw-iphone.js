// Notifications de l'appli iPhone de l'Assistant (Web Push : iPhone avec l'appli posée sur l'écran d'accueil, iOS 16.4
// et plus). Reçoit ce qu'envoie la fonction Supabase « notifier » : { titre, texte, lien } ; un toucher rouvre l'appli
// (et la pastille de l'icône suit le nombre de notifications non lues).
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()))

self.addEventListener('push', (e) => {
  let d = {}
  try {
    d = e.data ? e.data.json() : {}
  } catch {
    d = { titre: 'Assistant', texte: e.data ? e.data.text() : '' }
  }
  e.waitUntil(
    (async () => {
      await self.registration.showNotification(d.titre || 'Assistant', {
        body: d.texte || '',
        icon: './iphone/icone-192.png',
        // Android ne garde que la silhouette de la petite icône (barre d'état) : un « A » blanc sur fond transparent.
        badge: './iphone/icone-badge.png',
        tag: d.lien || undefined,
        data: { lien: d.lien || '' },
      })
      if (self.navigator && 'setAppBadge' in self.navigator) {
        const n = await self.registration.getNotifications()
        self.navigator.setAppBadge(n.length).catch(() => {})
      }
    })(),
  )
})

self.addEventListener('notificationclick', (e) => {
  e.notification.close()
  const lien = (e.notification.data && e.notification.data.lien) || ''
  // Adresse complète de la page d'accueil de l'appli (celle du manifeste), sans « # » : sur iPhone, une autre adresse
  // ouvrait une fenêtre blanche (Seb, 27/11/2026). Le lien voyage en « ?lien= ».
  const cible = new URL('mobile.html' + (lien ? '?lien=' + encodeURIComponent(lien) : ''), self.registration.scope).href
  e.waitUntil(
    (async () => {
      const fenetres = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
      const ouverte = fenetres.find((f) => f.url.startsWith(self.registration.scope))
      if (ouverte) {
        await ouverte.focus().catch(() => {})
        ouverte.postMessage({ lien })
        return
      }
      await self.clients.openWindow(cible)
    })(),
  )
})
