// Service worker dos avisos de alagamento. Não guarda nada em cache.
self.addEventListener("push", (event) => {
  const { title, body } = event.data ? event.data.json() : { title: "Alagamento", body: "" };
  event.waitUntil(
    self.registration.showNotification(title, { body, icon: "/apple-icon.png", tag: "alagamento" }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: "window" }).then((windows) => {
      const open = windows.find((w) => new URL(w.url).pathname === "/alagamentos");
      return open ? open.focus() : self.clients.openWindow("/alagamentos");
    }),
  );
});
