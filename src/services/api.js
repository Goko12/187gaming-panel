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