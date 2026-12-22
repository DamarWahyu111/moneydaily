export async function ensureNotificationServiceWorker() {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) {
    return null;
  }
  try {
    await navigator.serviceWorker.register("/sw.js");
    return await navigator.serviceWorker.ready;
  } catch {
    return null;
  }
}

export async function showAppNotification(
  title: string,
  body: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (typeof Notification === "undefined") {
    return {
      ok: false,
      error:
        "Notifikasi belum didukung di browser ini. Di iPhone, pasang dulu ke Layar Utama.",
    };
  }
  if (Notification.permission !== "granted") {
    return {
      ok: false,
      error: "Izin notifikasi belum aktif.",
    };
  }

  try {
    const reg = await ensureNotificationServiceWorker();
    if (reg && "showNotification" in reg) {
      await reg.showNotification(title, {
        body,
        icon: "/icon-192.png",
        badge: "/icon-192.png",
        tag: "kas-harian-reminder",
      });
      return { ok: true };
    }
  } catch {
    // Fallback to Notification constructor below
  }

  try {
    new Notification(title, {
      body,
      icon: "/icon-192.png",
    });
    return { ok: true };
  } catch {
    return {
      ok: false,
      error: "Gagal menampilkan notifikasi. Cek izin notifikasi di pengaturan HP/browser.",
    };
  }
}
