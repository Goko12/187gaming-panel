export async function getLivePlayers() {
  const response = await fetch(
    `/api/live-players?_=${Date.now()}`,
    {
      cache: "no-store",
      headers: {
        "Cache-Control": "no-cache",
      },
    },
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.error || "Canlı oyuncu listesi alınamadı.",
    );
  }

  return data;
}

export async function getVoiceConfig() {
  const response = await fetch(
    `/api/voice/config?_=${Date.now()}`,
    {
      cache: "no-store",
      credentials: "same-origin",
    },
  );

  return readJsonResponse(
    response,
    "Voice Chat ayarları alınamadı.",
  );
}

export async function createVoiceToken(mode = "normal") {
  const response = await fetch("/api/voice/token", {
    method: "POST",
    credentials: "same-origin",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ mode }),
  });

  return readJsonResponse(
    response,
    "Voice Chat bağlantısı oluşturulamadı.",
  );
}

export async function updateVoicePresence(mode = "normal") {
  const response = await fetch("/api/voice/presence", {
    method: "POST",
    credentials: "same-origin",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ mode }),
  });

  return readJsonResponse(
    response,
    "Voice Chat konumu güncellenemedi.",
  );
}

export async function getVoiceState() {
  const response = await fetch(
    `/api/voice/state?_=${Date.now()}`,
    {
      cache: "no-store",
      credentials: "same-origin",
    },
  );

  return readJsonResponse(
    response,
    "Voice Chat yakınlık bilgisi alınamadı.",
  );
}

export async function leaveVoicePresence() {
  const response = await fetch("/api/voice/presence", {
    method: "DELETE",
    credentials: "same-origin",
  });

  return readJsonResponse(
    response,
    "Voice Chat oturumu kapatılamadı.",
  );
}

export async function getMapCalibration() {
  const response = await fetch(
    `/api/map-calibration?_=${Date.now()}`,
    {
      cache: "no-store",
      credentials: "same-origin",
    },
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || "Harita kalibrasyonu alınamadı.");
  }

  return data;
}

export async function saveMapCalibration(points) {
  const response = await fetch("/api/map-calibration", {
    method: "PUT",
    credentials: "same-origin",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ points }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || "Harita kalibrasyonu kaydedilemedi.");
  }

  return data;
}

export async function getServerStatus() {
  const response = await fetch("/api/status");

  if (!response.ok) {
    throw new Error("Sunucu durumu alınamadı.");
  }

  return response.json();
}

export async function getPlayers() {
  const response = await fetch("/api/players");

  if (!response.ok) {
    throw new Error("Oyuncu listesi alınamadı.");
  }

  return response.json();
}

export async function getAdmins() {
  const response = await fetch("/api/admins");

  if (!response.ok) {
    throw new Error("Admin listesi alınamadı.");
  }

  return response.json();
}

export async function addAdmin(steamId) {
  const response = await fetch("/api/admins", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ steamId }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || "Admin eklenemedi.");
  }

  return data;
}

export async function removeAdmin(steamId) {
  const response = await fetch(
    `/api/admins/${encodeURIComponent(steamId)}`,
    {
      method: "DELETE",
    },
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || "Admin kaldırılamadı.");
  }

  return data;
}
export async function getCurrentUser() {
  const response = await fetch("/api/auth/me", {
    cache: "no-store",
    credentials: "same-origin",
  });

  if (response.status === 401) {
    return null;
  }

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || "Oturum bilgisi alınamadı.");
  }

  return data.user;
}

export async function logout() {
  const response = await fetch("/api/auth/logout", {
    method: "POST",
    credentials: "same-origin",
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || "Çıkış yapılamadı.");
  }

  return data;
}

async function readJsonResponse(response, fallbackMessage) {
  let data;

  try {
    data = await response.json();
  } catch {
    throw new Error(fallbackMessage);
  }

  if (!response.ok) {
    throw new Error(data.error || fallbackMessage);
  }

  return data;
}

export async function getDinoInventory() {
  const response = await fetch(
    `/api/dino-inventory?_=${Date.now()}`,
    {
      cache: "no-store",
      credentials: "same-origin",
    },
  );

  return readJsonResponse(
    response,
    "Dinozor envanteri alınamadı.",
  );
}

export async function parkCurrentDinosaur() {
  const response = await fetch("/api/dino-inventory/park", {
    method: "POST",
    credentials: "same-origin",
  });

  return readJsonResponse(
    response,
    "Dinozor envantere park edilemedi.",
  );
}

export async function deleteDinoInventoryItem(itemId) {
  const response = await fetch(
    `/api/dino-inventory/${encodeURIComponent(itemId)}`,
    {
      method: "DELETE",
      credentials: "same-origin",
    },
  );

  return readJsonResponse(
    response,
    "Dinozor envanterden silinemedi.",
  );
}

export async function requestDinoRestore(itemId) {
  const response = await fetch(
    `/api/dino-inventory/${encodeURIComponent(itemId)}/restore`,
    {
      method: "POST",
      credentials: "same-origin",
    },
  );

  return readJsonResponse(
    response,
    "Dinozor oyuna aktarılamadı.",
  );
}

export async function getRollWheel() {
  const response = await fetch(
    `/api/games/roll/wheel?_=${Date.now()}`,
    {
      cache: "no-store",
      credentials: "same-origin",
    },
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.error ||
        "Roll çarkı alınamadı.",
    );
  }

  return data;
}

export async function getRollState() {
  const response = await fetch(
    `/api/games/roll/state?_=${Date.now()}`,
    {
      cache: "no-store",
      credentials: "same-origin",
    },
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.error || "Roll durumu alınamadı.",
    );
  }

  return data;
}

export async function getRollHistory() {
  const response = await fetch(
    `/api/games/roll/history?_=${Date.now()}`,
    {
      cache: "no-store",
      credentials: "same-origin",
    },
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.error || "Roll geçmişi alınamadı.",
    );
  }

  return data;
}

export async function playRoll({
  amount,
  mode,
  target,
  clientSeed,
}) {
  const response = await fetch(
    "/api/games/roll/play",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      credentials: "same-origin",
      body: JSON.stringify({
        amount,
        mode,
        target,
        clientSeed,
      }),
    },
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.error || "Roll tamamlanamadı.",
    );
  }

  return data;
}

export async function getBlackjackState() {
  const response = await fetch(
    `/api/games/blackjack/state?_=${Date.now()}`,
    {
      cache: "no-store",
      credentials: "same-origin",
    },
  );

  return readJsonResponse(
    response,
    "Blackjack durumu alınamadı.",
  );
}

export async function startBlackjack(amount) {
  const response = await fetch(
    "/api/games/blackjack/start",
    {
      method: "POST",
      credentials: "same-origin",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ amount }),
    },
  );

  return readJsonResponse(
    response,
    "Blackjack eli başlatılamadı.",
  );
}

export async function playBlackjackAction(action) {
  const response = await fetch(
    "/api/games/blackjack/action",
    {
      method: "POST",
      credentials: "same-origin",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ action }),
    },
  );

  return readJsonResponse(
    response,
    "Blackjack işlemi tamamlanamadı.",
  );
}

export async function getCrashState() {
  const response = await fetch(
    `/api/games/crash/state?_=${Date.now()}`,
    {
      cache: "no-store",
      credentials: "same-origin",
    },
  );
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || "Crash durumu alınamadı.");
  }
  return data;
}

export async function placeCrashBet({ amount, autoCashout }) {
  const response = await fetch("/api/games/crash/bet", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "same-origin",
    body: JSON.stringify({ amount, autoCashout }),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || "Crash bahsi yapılamadı.");
  }
  return data;
}

export async function cashoutCrash() {
  const response = await fetch("/api/games/crash/cashout", {
    method: "POST",
    credentials: "same-origin",
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || "Cash out yapılamadı.");
  }
  return data;
}

async function readEconomyJson(
  response,
  fallbackMessage,
) {
  let data;

  try {
    data = await response.json();
  } catch {
    throw new Error(fallbackMessage);
  }

  if (!response.ok) {
    throw new Error(
      data.error || fallbackMessage,
    );
  }

  return data;
}

export async function getMyWallet() {
  const response = await fetch(
    `/api/wallet/me?_=${Date.now()}`,
    {
      cache: "no-store",
      credentials: "same-origin",
    },
  );

  return readEconomyJson(
    response,
    "Cüzdan bilgisi alınamadı.",
  );
}

export async function getEconomyWallets(
  query = "",
) {
  const response = await fetch(
    `/api/admin/economy/wallets?q=${encodeURIComponent(
      query,
    )}&_=${Date.now()}`,
    {
      cache: "no-store",
      credentials: "same-origin",
    },
  );

  return readEconomyJson(
    response,
    "Cüzdanlar alınamadı.",
  );
}

export async function getEconomyTransactions() {
  const response = await fetch(
    `/api/admin/economy/transactions?_=${Date.now()}`,
    {
      cache: "no-store",
      credentials: "same-origin",
    },
  );

  return readEconomyJson(
    response,
    "İşlem geçmişi alınamadı.",
  );
}

export async function adjustWallet(payload) {
  const response = await fetch(
    "/api/admin/economy/adjust",
    {
      method: "POST",
      headers: {
        "Content-Type":
          "application/json",
      },
      credentials: "same-origin",
      body: JSON.stringify(payload),
    },
  );

  return readEconomyJson(
    response,
    "Bakiye düzenlenemedi.",
  );
}

export async function setWalletBalance(payload) {
  const response = await fetch(
    "/api/admin/economy/set-balance",
    {
      method: "POST",
      headers: {
        "Content-Type":
          "application/json",
      },
      credentials: "same-origin",
      body: JSON.stringify(payload),
    },
  );

  return readEconomyJson(
    response,
    "Bakiye ayarlanamadı.",
  );
}


export async function getAccountHub() {
  const response = await fetch(`/api/account-hub?_=${Date.now()}`, {
    cache: "no-store",
    credentials: "same-origin",
  });
  return readEconomyJson(response, "Hesap Yönetimi verileri alınamadı.");
}

export async function getLiveStatistics() {
  const response = await fetch(`/api/live-statistics?_=${Date.now()}`, { cache: "no-store", credentials: "same-origin" });
  return readJsonResponse(response, "Canlı istatistikler alınamadı.");
}

export async function getMyLiveStatistics() {
  const response = await fetch(`/api/live-statistics/me?_=${Date.now()}`, { cache: "no-store", credentials: "same-origin" });
  return readJsonResponse(response, "Oyuncu istatistikleri alınamadı.");
}

export async function getChatMessages() {
  const response = await fetch(
    `/api/chat/messages?_=${Date.now()}`,
    {
      cache: "no-store",
      credentials: "same-origin",
    },
  );

  return readJsonResponse(
    response,
    "Sohbet mesajları alınamadı.",
  );
}

export async function sendChatMessage(message) {
  const response = await fetch(
    "/api/chat/messages",
    {
      method: "POST",
      credentials: "same-origin",
      headers: {
        "Content-Type":
          "application/json",
      },
      body: JSON.stringify({
        message,
      }),
    },
  );

  return readJsonResponse(
    response,
    "Mesaj gönderilemedi.",
  );
}

export async function getAccessUsers() {
  const response = await fetch(
    `/api/admin/access/users?_=${Date.now()}`,
    {
      cache: "no-store",
      credentials: "same-origin",
    },
  );

  return readJsonResponse(
    response,
    "Kullanıcı ve yetkiler alınamadı.",
  );
}

export async function getAccessRoles() {
  const response = await fetch(
    `/api/admin/access/roles?_=${Date.now()}`,
    {
      cache: "no-store",
      credentials: "same-origin",
    },
  );

  return readJsonResponse(
    response,
    "Rol izinleri alınamadı.",
  );
}

export async function saveAccessUser(payload) {
  const response = await fetch(
    "/api/admin/access/users",
    {
      method: "POST",
      credentials: "same-origin",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    },
  );

  return readJsonResponse(
    response,
    "Kullanıcı yetkisi kaydedilemedi.",
  );
}

export async function getAuditLogs(filters = {}) {
  const query = new URLSearchParams();

  if (filters.category) {
    query.set("category", filters.category);
  }

  if (filters.actorSteamId) {
    query.set("actorSteamId", filters.actorSteamId);
  }

  if (filters.action) {
    query.set("action", filters.action);
  }

  query.set("limit", String(filters.limit ?? 300));
  query.set("_", String(Date.now()));

  const response = await fetch(
    `/api/admin/audit-logs?${query.toString()}`,
    {
      cache: "no-store",
      credentials: "same-origin",
    },
  );

  return readJsonResponse(
    response,
    "İşlem logları alınamadı.",
  );
}
