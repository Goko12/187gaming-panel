import { useEffect, useMemo, useRef, useState } from "react";
import {
  Crosshair,
  Focus,
  LocateFixed,
  MapPin,
  MapPinned,
  Maximize2,
  Minus,
  MousePointer2,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Save,
  Trash2,
  Users,
} from "lucide-react";
import {
  getLivePlayers,
  getMapCalibration,
  saveMapCalibration,
} from "../services/api";

const DEFAULT_MAP_BOUNDS = {
  minX: -680000,
  maxX: 610000,
  minY: -410000,
  maxY: 300000,
};

const CALIBRATION_STORAGE_KEY = "187gaming.gateway.calibration.v4";

const WAYPOINT_STORAGE_KEY = "187gaming.gateway.waypoint.v2";

const GATEWAY_REGIONS = [
  { name: "NORTHERN JUNGLE", x: 64.5, y: 9.5 },
  { name: "NORTH PLAINS", x: 79.5, y: 8.2 },
  { name: "PORT", x: 95.8, y: 15.2 },
  { name: "NW RIDGE", x: 40.5, y: 20.5 },
  { name: "WATER ACCESS", x: 59.5, y: 26.8 },
  { name: "EASTERN LAKE", x: 84.5, y: 37.5 },
  { name: "EAST COAST", x: 96.5, y: 43.2 },
  { name: "FORKS PLAINS", x: 72.5, y: 40.2 },
  { name: "JUNGLE I SECTOR", x: 64.5, y: 43.5 },
  { name: "HIGHLAND", x: 47.5, y: 48.5 },
  { name: "TIDE POOL", x: 88.5, y: 52.2 },
  { name: "WEST COAST", x: 21.5, y: 54.2 },
  { name: "WEST RAIL", x: 34.5, y: 56.5 },
  { name: "DELTA", x: 66.8, y: 61.7 },
  { name: "SANDBANK BAY", x: 84.8, y: 67.5 },
  { name: "MUDFLATS", x: 27.5, y: 72.5 },
  { name: "SOUTH PLAINS", x: 40, y: 83.2 },
  { name: "DELTA BAY", x: 79.5, y: 86.7 },
  { name: "SWAMPS", x: 58.5, y: 96.5 },
];

function readCoordinate(player, axis) {
  const lower = axis.toLowerCase();

  if (Number.isFinite(Number(player?.location?.[lower]))) {
    return Number(player.location[lower]);
  }

  if (Number.isFinite(Number(player?.location?.[axis]))) {
    return Number(player.location[axis]);
  }

  if (Number.isFinite(Number(player?.[lower]))) {
    return Number(player[lower]);
  }

  if (typeof player?.location === "string") {
    const match = player.location.match(
      new RegExp(`${axis}=(-?\\d+(?:\\.\\d+)?)`, "i"),
    );

    if (match) {
      return Number(match[1]);
    }
  }

  return null;
}

function normalizePlayers(players) {
  return players
    .map((player) => ({
      ...player,
      x: readCoordinate(player, "X"),
      y: readCoordinate(player, "Y"),
      z: readCoordinate(player, "Z"),
    }))
    .filter(
      (player) =>
        Number.isFinite(player.x) && Number.isFinite(player.y),
    );
}

function solve3x3(matrix, values) {
  const m = matrix.map((row, index) => [...row, values[index]]);

  for (let pivot = 0; pivot < 3; pivot += 1) {
    let maxRow = pivot;

    for (let row = pivot + 1; row < 3; row += 1) {
      if (Math.abs(m[row][pivot]) > Math.abs(m[maxRow][pivot])) {
        maxRow = row;
      }
    }

    [m[pivot], m[maxRow]] = [m[maxRow], m[pivot]];

    const divisor = m[pivot][pivot];

    if (Math.abs(divisor) < 1e-9) {
      return null;
    }

    for (let column = pivot; column < 4; column += 1) {
      m[pivot][column] /= divisor;
    }

    for (let row = 0; row < 3; row += 1) {
      if (row === pivot) {
        continue;
      }

      const factor = m[row][pivot];

      for (let column = pivot; column < 4; column += 1) {
        m[row][column] -= factor * m[pivot][column];
      }
    }
  }

  return [m[0][3], m[1][3], m[2][3]];
}

function createAffineTransform(points) {
  const width = DEFAULT_MAP_BOUNDS.maxX - DEFAULT_MAP_BOUNDS.minX;
  const height = DEFAULT_MAP_BOUNDS.maxY - DEFAULT_MAP_BOUNDS.minY;
  const fallback = {
    a: 1 / width,
    b: 0,
    c: -DEFAULT_MAP_BOUNDS.minX / width,
    d: 0,
    e: 1 / height,
    f: -DEFAULT_MAP_BOUNDS.minY / height,
  };

  if (!Array.isArray(points) || points.length === 0) {
    return fallback;
  }

  if (points.length < 3) {
    const offsets = points.map((point) => ({
      x:
        point.mapX -
        (fallback.a * point.worldX +
          fallback.b * point.worldY +
          fallback.c),
      y:
        point.mapY -
        (fallback.d * point.worldX +
          fallback.e * point.worldY +
          fallback.f),
    }));

    return {
      ...fallback,
      c:
        fallback.c +
        offsets.reduce((sum, point) => sum + point.x, 0) /
          offsets.length,
      f:
        fallback.f +
        offsets.reduce((sum, point) => sum + point.y, 0) /
          offsets.length,
    };
  }

  const selected = points.slice(-3);
  const matrix = selected.map((point) => [
    point.worldX,
    point.worldY,
    1,
  ]);

  const leftValues = selected.map((point) => point.mapX);
  const topValues = selected.map((point) => point.mapY);

  const left = solve3x3(matrix, leftValues);
  const top = solve3x3(matrix, topValues);

  if (!left || !top) {
    return null;
  }

  return {
    a: left[0],
    b: left[1],
    c: left[2],
    d: top[0],
    e: top[1],
    f: top[2],
  };
}

function getFallbackMarkerPosition(player) {
  const width = DEFAULT_MAP_BOUNDS.maxX - DEFAULT_MAP_BOUNDS.minX;
  const height = DEFAULT_MAP_BOUNDS.maxY - DEFAULT_MAP_BOUNDS.minY;

  const normalizedX =
    (player.x - DEFAULT_MAP_BOUNDS.minX) / width;
  const normalizedY =
    (player.y - DEFAULT_MAP_BOUNDS.minY) / height;

  return {
    x: Math.max(0, Math.min(1, normalizedX)),
    y: Math.max(0, Math.min(1, normalizedY)),
  };
}

function getMarkerPosition(player, affineTransform) {
  if (affineTransform) {
    const x =
      affineTransform.a * player.x +
      affineTransform.b * player.y +
      affineTransform.c;

    const y =
      affineTransform.d * player.x +
      affineTransform.e * player.y +
      affineTransform.f;

    return {
      x: Math.max(0, Math.min(1, x)),
      y: Math.max(0, Math.min(1, y)),
    };
  }

  return getFallbackMarkerPosition(player);
}

function percentValue(value) {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    return 0;
  }

  return Math.max(
    0,
    Math.min(
      100,
      Math.round(number <= 1 ? number * 100 : number),
    ),
  );
}

function PlayerMetric({ label, value, icon, color }) {
  const percent = percentValue(value);

  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between text-[10px]">
        <span className="flex items-center gap-1.5 text-zinc-500">
          <span style={{ color }}>{icon}</span>
          {label}
        </span>
        <span className="font-black text-zinc-300">%{percent}</span>
      </div>

      <div className="h-1.5 overflow-hidden rounded-full bg-white/5">
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{
            width: `${percent}%`,
            backgroundColor: color,
          }}
        />
      </div>
    </div>
  );
}

function formatCoordinate(value) {
  if (!Number.isFinite(value)) {
    return "—";
  }

  return Math.round(value).toLocaleString("tr-TR");
}

export default function Map() {
  const [players, setPlayers] = useState([]);
  const [selectedSteamId, setSelectedSteamId] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [updatedAt, setUpdatedAt] = useState(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [dragState, setDragState] = useState(null);
  const [followSelected, setFollowSelected] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [calibrationMode, setCalibrationMode] = useState(false);
  const [waypoint, setWaypoint] = useState(() => {
    try {
      const stored = window.localStorage.getItem(
        WAYPOINT_STORAGE_KEY,
      );

      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });
  const [calibrationPoints, setCalibrationPoints] = useState(() => {
    try {
      const stored = window.localStorage.getItem(
        CALIBRATION_STORAGE_KEY,
      );

      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  const mapViewportRef = useRef(null);
  const mapSceneRef = useRef(null);
  const initialCalibrationPointsRef = useRef(calibrationPoints);

  function applySharedCalibration(points) {
    if (!Array.isArray(points) || points.length === 0) {
      return;
    }

    const normalizedPoints = points.slice(-3);

    setCalibrationPoints((current) => {
      if (
        JSON.stringify(current) === JSON.stringify(normalizedPoints)
      ) {
        return current;
      }

      try {
        window.localStorage.setItem(
          CALIBRATION_STORAGE_KEY,
          JSON.stringify(normalizedPoints),
        );
      } catch {
        // Sunucu kalibrasyonu bellekte çalışmaya devam eder.
      }

      return normalizedPoints;
    });
  }

  useEffect(() => {
    let active = true;

    async function synchronizeCalibration() {
      try {
        const data = await getMapCalibration();
        const sharedPoints = data.calibration?.points ?? [];

        if (!active) {
          return;
        }

        if (sharedPoints.length > 0) {
          applySharedCalibration(sharedPoints);
          return;
        }

        const localPoints = initialCalibrationPointsRef.current;

        if (localPoints.length > 0) {
          try {
            const saved = await saveMapCalibration(localPoints);

            if (active) {
              applySharedCalibration(saved.calibration?.points ?? []);
            }
          } catch {
            // Yalnızca owner/admin ortak kalibrasyon yazabilir.
          }
        }
      } catch (error) {
        console.error("Ortak harita kalibrasyonu alınamadı:", error);
      }
    }

    synchronizeCalibration();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const viewport = mapViewportRef.current;

    if (!viewport) {
      return undefined;
    }

    function lockWheelToMap(event) {
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();
      setZoom((current) => {
        const nextZoom = Math.min(
          4,
          Math.max(
            1,
            current + (event.deltaY > 0 ? -0.2 : 0.2),
          ),
        );

        setPan((currentPan) =>
          clampPan(currentPan, nextZoom),
        );

        return nextZoom;
      });
    }

    viewport.addEventListener(
      "wheel",
      lockWheelToMap,
      { passive: false, capture: true },
    );

    return () => {
      viewport.removeEventListener(
        "wheel",
        lockWheelToMap,
        { capture: true },
      );
    };
  }, []);

  async function loadPlayers({ silent = false } = {}) {
    try {
      if (silent) {
        setRefreshing(true);
      }

      const data = await getLivePlayers();
      setPlayers(data.players ?? []);
      applySharedCalibration(data.mapCalibration?.points ?? []);
      setUpdatedAt(new Date());
      setErrorMessage("");
    } catch (error) {
      console.error("Harita oyuncuları alınamadı:", error);
      setErrorMessage(error.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    loadPlayers();
  }, []);

  useEffect(() => {
    if (!autoRefresh) {
      return undefined;
    }

    let active = true;
    let timeoutId;

    async function poll() {
      await loadPlayers({ silent: true });

      if (active) {
        timeoutId = window.setTimeout(poll, 1200);
      }
    }

    timeoutId = window.setTimeout(poll, 1200);

    return () => {
      active = false;
      window.clearTimeout(timeoutId);
    };
  }, [autoRefresh]);

  const locatedPlayers = useMemo(
    () => normalizePlayers(players),
    [players],
  );

  const selectedPlayer =
    locatedPlayers.find(
      (player) => player.steamId === selectedSteamId,
    ) ??
    locatedPlayers[0] ??
    null;

  const affineTransform = useMemo(
    () => createAffineTransform(calibrationPoints),
    [calibrationPoints],
  );

  const markerScale = Math.max(
    0.25,
    Math.min(1.4, 1 / zoom),
  );

  const labelScale = Math.max(
    0.42,
    Math.min(0.8, 0.8 / Math.sqrt(zoom)),
  );

  function clampZoom(value) {
    return Math.min(4, Math.max(1, value));
  }

  function clampPan(nextPan, nextZoom = zoom) {
    const viewport = mapViewportRef.current;
    const scene = mapSceneRef.current;

    if (!viewport || !scene) {
      return nextPan;
    }

    const maxX = Math.max(
      0,
      (scene.offsetWidth * nextZoom - viewport.clientWidth) / 2,
    );
    const maxY = Math.max(
      0,
      (scene.offsetHeight * nextZoom - viewport.clientHeight) / 2,
    );

    return {
      x: Math.max(-maxX, Math.min(maxX, nextPan.x)),
      y: Math.max(-maxY, Math.min(maxY, nextPan.y)),
    };
  }

  function changeZoom(delta) {
    setZoom((current) => {
      const nextZoom = clampZoom(current + delta);
      setPan((currentPan) =>
        clampPan(currentPan, nextZoom),
      );
      return nextZoom;
    });
  }

  function resetView() {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setFollowSelected(false);
  }

  function focusPlayer(player = selectedPlayer) {
    if (!player) {
      return;
    }

    const position = getMarkerPosition(
      player,
      affineTransform,
    );

    const targetZoom = Math.max(1.8, zoom);
    const scene = mapSceneRef.current;

    if (!scene) {
      return;
    }

    const sceneWidth = scene.offsetWidth || 1;
    const sceneHeight = scene.offsetHeight || 1;

    setZoom(targetZoom);
    setPan(
      clampPan(
        {
          x: -((position.x - 0.5) * sceneWidth * targetZoom),
          y: -((position.y - 0.5) * sceneHeight * targetZoom),
        },
        targetZoom,
      ),
    );
  }

  function focusAllPlayers() {
    if (locatedPlayers.length === 0) {
      resetView();
      return;
    }

    const positions = locatedPlayers.map((player) =>
      getMarkerPosition(player, affineTransform),
    );

    const minX = Math.min(...positions.map((item) => item.x));
    const maxX = Math.max(...positions.map((item) => item.x));
    const minY = Math.min(...positions.map((item) => item.y));
    const maxY = Math.max(...positions.map((item) => item.y));
    const centerX = (minX + maxX) / 2;
    const centerY = (minY + maxY) / 2;
    const spread = Math.max(
      maxX - minX,
      maxY - minY,
      0.2,
    );

    const targetZoom = clampZoom(0.9 / spread);
    const scene = mapSceneRef.current;
    const sceneWidth = scene?.offsetWidth || 1;
    const sceneHeight = scene?.offsetHeight || 1;

    setZoom(targetZoom);
    setPan(
      clampPan(
        {
          x: -((centerX - 0.5) * sceneWidth * targetZoom),
          y: -((centerY - 0.5) * sceneHeight * targetZoom),
        },
        targetZoom,
      ),
    );
    setFollowSelected(false);
  }

  function startDrag(event) {
    if (calibrationMode || event.button !== 0) {
      return;
    }

    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.focus({ preventScroll: true });
    event.currentTarget.setPointerCapture(event.pointerId);
    setDragState({
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originX: pan.x,
      originY: pan.y,
    });
    setFollowSelected(false);
  }

  function moveDrag(event) {
    if (
      !dragState ||
      dragState.pointerId !== event.pointerId
    ) {
      return;
    }

    event.preventDefault();
    event.stopPropagation();
    setPan(
      clampPan({
        x:
          dragState.originX +
          (event.clientX - dragState.startX),
        y:
          dragState.originY +
          (event.clientY - dragState.startY),
      }),
    );
  }

  function endDrag(event) {
    event.preventDefault();
    event.stopPropagation();

    if (dragState?.pointerId === event.pointerId) {
      setDragState(null);
    }
  }

  function handleMapKeyDown(event) {
    const movement = 48;
    const directions = {
      ArrowUp: { x: 0, y: movement },
      ArrowDown: { x: 0, y: -movement },
      ArrowLeft: { x: movement, y: 0 },
      ArrowRight: { x: -movement, y: 0 },
    };
    const direction = directions[event.key];

    if (!direction) {
      return;
    }

    event.preventDefault();
    event.stopPropagation();
    setPan((current) =>
      clampPan({
        x: current.x + direction.x,
        y: current.y + direction.y,
      }),
    );
    setFollowSelected(false);
  }

  function handleCalibrationClick(event) {
    if (!mapSceneRef.current) {
      return;
    }

    const rect =
      mapSceneRef.current.getBoundingClientRect();

    const mapX = (event.clientX - rect.left) / rect.width;
    const mapY = (event.clientY - rect.top) / rect.height;

    if (!calibrationMode) {
      if (!event.shiftKey) {
        return;
      }

      const nextWaypoint = {
        x: Math.max(0, Math.min(1, mapX)),
        y: Math.max(0, Math.min(1, mapY)),
        createdAt: new Date().toISOString(),
      };

      setWaypoint(nextWaypoint);

      try {
        window.localStorage.setItem(
          WAYPOINT_STORAGE_KEY,
          JSON.stringify(nextWaypoint),
        );
      } catch {
        // localStorage kullanılamıyorsa yalnızca bellekte tut.
      }

      return;
    }

    if (!selectedPlayer) {
      return;
    }

    const nextPoints = [
      ...calibrationPoints,
      {
        worldX: selectedPlayer.x,
        worldY: selectedPlayer.y,
        mapX,
        mapY,
        playerName: selectedPlayer.name,
      },
    ].slice(-3);

    setCalibrationPoints(nextPoints);

    try {
      window.localStorage.setItem(
        CALIBRATION_STORAGE_KEY,
        JSON.stringify(nextPoints),
      );
    } catch {
      // localStorage erişimi başarısızsa sadece bellekte tut.
    }

    saveMapCalibration(nextPoints)
      .then((data) =>
        applySharedCalibration(data.calibration?.points ?? nextPoints),
      )
      .catch((error) => {
        console.error("Ortak harita kalibrasyonu kaydedilemedi:", error);
      });

    setCalibrationMode(false);
  }

  function clearWaypoint() {
    setWaypoint(null);

    try {
      window.localStorage.removeItem(
        WAYPOINT_STORAGE_KEY,
      );
    } catch {
      // Sessizce geç.
    }
  }

  function clearCalibration() {
    setCalibrationPoints([]);
    setCalibrationMode(false);

    try {
      window.localStorage.removeItem(
        CALIBRATION_STORAGE_KEY,
      );
    } catch {
      // Sessizce geç.
    }

    saveMapCalibration([]).catch((error) => {
      console.error("Ortak harita kalibrasyonu sıfırlanamadı:", error);
    });
  }

  useEffect(() => {
    if (followSelected && selectedPlayer) {
      focusPlayer(selectedPlayer);
    }
  }, [
    followSelected,
    selectedPlayer?.steamId,
    selectedPlayer?.x,
    selectedPlayer?.y,
    affineTransform,
  ]);

  return (
    <div>
      <header className="mb-5 flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.28em] text-emerald-400">
            Canlı takip
          </p>

          <h1 className="mt-1.5 text-3xl font-black text-white md:text-4xl">
            Gateway Haritası
          </h1>

          <p className="mt-1.5 max-w-2xl text-sm text-zinc-500">
            Oyuncuların güncel konumlarını gerçek Gateway haritası üzerinde takip et.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-900/70 px-3 py-2 text-xs text-zinc-400">
            <Users size={15} className="text-emerald-400" />
            <span>{locatedPlayers.length} konumlu oyuncu</span>
          </div>

          <button
            type="button"
            onClick={() =>
              setAutoRefresh((current) => !current)
            }
            className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
              autoRefresh
                ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-300"
                : "border-zinc-700 bg-zinc-900 text-zinc-400"
            }`}
          >
            {autoRefresh ? (
              <Play size={14} />
            ) : (
              <Pause size={14} />
            )}

            {autoRefresh
              ? "Canlı takip açık"
              : "Canlı takip kapalı"}
          </button>

          <button
            type="button"
            onClick={() => loadPlayers({ silent: true })}
            disabled={refreshing}
            className="flex items-center gap-2 rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 text-xs font-semibold text-zinc-300 transition hover:border-emerald-500/40 hover:text-white disabled:opacity-50"
          >
            <RefreshCw
              size={15}
              className={refreshing ? "animate-spin" : ""}
            />
            Yenile
          </button>
        </div>
      </header>

      {errorMessage && (
        <div className="mb-4 rounded-xl border border-red-500/20 bg-red-500/5 px-4 py-3 text-sm text-red-300">
          {errorMessage}
        </div>
      )}

      <section className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_280px]">
        <div className="self-start overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900/70">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 px-4 py-3">
            <div className="flex items-center gap-2">
              <MapPinned
                size={17}
                className="text-emerald-400"
              />
              <p className="text-sm font-bold text-white">
                Gateway Canlı Harita
              </p>
            </div>

            <div className="flex items-center gap-2">
              <span
                className={`rounded-full border px-2.5 py-1 text-[10px] font-bold ${
                  calibrationPoints.length > 0
                    ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-300"
                    : "border-amber-500/25 bg-amber-500/10 text-amber-300"
                }`}
              >
                {calibrationPoints.length > 0
                  ? `${calibrationPoints.length}/3 kalibrasyon aktif`
                  : `${calibrationPoints.length}/3 kalibrasyon`}
              </span>

              <p className="text-[11px] text-zinc-500">
                {updatedAt
                  ? `Son güncelleme ${updatedAt.toLocaleTimeString("tr-TR")}`
                  : "Yükleniyor..."}
              </p>
            </div>
          </div>

          <div
            ref={mapViewportRef}
            tabIndex={0}
            aria-label="Etkileşimli Gateway haritası"
            className={`relative min-h-[680px] overflow-hidden overscroll-contain bg-[#061522] touch-none select-none outline-none focus:ring-1 focus:ring-inset focus:ring-emerald-500/30 shadow-[inset_0_0_80px_rgba(0,0,0,.55)] ${
              calibrationMode
                ? "cursor-crosshair"
                : dragState
                  ? "cursor-grabbing"
                  : "cursor-grab"
            }`}
            onPointerDown={startDrag}
            onPointerMove={moveDrag}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            onPointerLeave={endDrag}
            onKeyDown={handleMapKeyDown}
            style={{
              touchAction: "none",
              overscrollBehavior: "contain",
            }}
          >
            <div className="absolute inset-0 flex items-center justify-center">
              <div
                ref={mapSceneRef}
                onClick={handleCalibrationClick}
                className={`relative h-full aspect-square origin-center ${
                  dragState
                    ? ""
                    : "transition-transform duration-150 ease-out"
                }`}
                style={{
                  transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
                }}
              >
                <img
                  src="/maps/gateway-v57.webp"
                  alt="Gateway haritası"
                  className="pointer-events-none absolute inset-0 h-full w-full select-none object-fill"
                  draggable="false"
                />

                <div className="pointer-events-none absolute inset-0 bg-black/10" />

                <div className="pointer-events-none absolute inset-0">
                  {GATEWAY_REGIONS.map((region) => (
                    <span
                      key={region.name}
                      className="absolute -translate-x-1/2 -translate-y-1/2 rounded-sm border border-emerald-500/35 bg-[#061511]/90 px-2.5 py-1 text-[7px] font-black tracking-[0.18em] text-zinc-200 shadow-[0_5px_16px_rgba(0,0,0,.5)] backdrop-blur-sm"
                      style={{
                        left: `${region.x}%`,
                        top: `${region.y}%`,
                        transform: `translate(-50%, -50%) scale(${Math.max(
                          0.5,
                          Math.min(1, 1 / Math.sqrt(zoom)),
                        )})`,
                        transformOrigin: "center",
                      }}
                    >
                      <span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,.8)]" />
                      {region.name}
                    </span>
                  ))}
                </div>

                {waypoint && (
                  <button
                    type="button"
                    onPointerDown={(event) =>
                      event.stopPropagation()
                    }
                    onClick={(event) => {
                      event.stopPropagation();
                      clearWaypoint();
                    }}
                    title="Waypoint'i kaldır"
                    className="absolute z-20 -translate-x-1/2 -translate-y-full"
                    style={{
                      left: `${waypoint.x * 100}%`,
                      top: `${waypoint.y * 100}%`,
                    }}
                  >
                    <span
                      className="flex flex-col items-center"
                      style={{
                        transform: `scale(${Math.max(
                          0.45,
                          Math.min(0.85, 0.85 / Math.sqrt(zoom)),
                        )})`,
                        transformOrigin: "bottom center",
                      }}
                    >
                      <span className="rounded-full border border-emerald-200/70 bg-emerald-500 p-2 text-zinc-950 shadow-[0_0_24px_rgba(52,211,153,.85)]">
                        <MapPin size={18} fill="currentColor" />
                      </span>
                      <span className="mt-1 rounded border border-emerald-500/30 bg-zinc-950/95 px-2 py-1 text-[9px] font-black text-emerald-300">
                        WAYPOINT
                      </span>
                    </span>
                  </button>
                )}

                {loading && (
                  <div className="absolute inset-0 z-20 flex items-center justify-center">
                    <div className="rounded-xl border border-zinc-800 bg-zinc-950/90 px-4 py-3 text-sm text-zinc-400">
                      Harita verileri yükleniyor...
                    </div>
                  </div>
                )}

                {!loading &&
                  locatedPlayers.length === 0 && (
                    <div className="absolute inset-0 z-20 flex items-center justify-center p-6 text-center">
                      <div className="rounded-2xl border border-zinc-800 bg-zinc-950/85 p-5 backdrop-blur">
                        <Crosshair
                          size={32}
                          className="mx-auto text-zinc-600"
                        />
                        <h2 className="mt-3 font-bold text-zinc-200">
                          Konum verisi bulunamadı
                        </h2>
                      </div>
                    </div>
                  )}

                {locatedPlayers.map((player) => {
                  const position = getMarkerPosition(
                    player,
                    affineTransform,
                  );

                  const selected =
                    selectedPlayer?.steamId ===
                    player.steamId;

                  return (
                    <button
                      key={player.steamId}
                      type="button"
                      onPointerDown={(event) =>
                        event.stopPropagation()
                      }
                      onClick={(event) => {
                        event.stopPropagation();
                        setSelectedSteamId(
                          player.steamId,
                        );

                        if (followSelected) {
                          focusPlayer(player);
                        }
                      }}
                      className="group absolute z-10 -translate-x-1/2 -translate-y-1/2 transition-[left,top] duration-1000 ease-linear"
                      style={{
                        left: `${position.x * 100}%`,
                        top: `${position.y * 100}%`,
                      }}
                    >
                      <span
                        className="relative flex h-5 w-5 items-center justify-center"
                        style={{
                          transform: `scale(${markerScale})`,
                          transformOrigin: "center",
                        }}
                      >
                        <span
                          aria-hidden="true"
                          className="map-player-scan pointer-events-none absolute left-1/2 top-1/2 h-8 w-8 rounded-full border border-red-400/90 shadow-[0_0_8px_rgba(248,113,113,.9)]"
                        />

                        <span
                          aria-hidden="true"
                          className={`map-player-dot relative z-10 flex h-[18px] w-[18px] items-center justify-center rounded-full border-2 bg-red-600 transition ${
                            selected
                              ? "border-white"
                              : "border-red-200 group-hover:border-white"
                          }`}
                        >
                          <span className="h-1.5 w-1.5 rounded-full bg-white shadow-[0_0_4px_rgba(255,255,255,.95)]" />
                        </span>
                      </span>

                      <span
                        className={`absolute left-1/2 top-5 -translate-x-1/2 whitespace-nowrap rounded-md border border-red-500/35 bg-zinc-950/95 px-2 py-1 text-[10px] font-bold text-white shadow-xl transition-opacity ${
                          selected
                            ? "opacity-100"
                            : "opacity-0 group-hover:opacity-100"
                        }`}
                        style={{
                          transform: `translateX(-50%) scale(${labelScale})`,
                          transformOrigin: "top center",
                        }}
                      >
                        {player.name}
                      </span>
                    </button>
                  );
                })}

                {calibrationPoints.map(
                  (point, index) => (
                    <span
                      key={`${point.worldX}-${point.worldY}-${index}`}
                      className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-1/2 rounded-full border border-emerald-200 bg-emerald-500 px-2 py-1 text-[9px] font-black text-zinc-950"
                      style={{
                        left: `${point.mapX * 100}%`,
                        top: `${point.mapY * 100}%`,
                      }}
                    >
                      {index + 1}
                    </span>
                  ),
                )}
              </div>
            </div>

            <div className="absolute left-3 top-3 z-30 flex flex-col gap-2">
              <button
                type="button"
                onPointerDown={(event) =>
                  event.stopPropagation()
                }
                onClick={() => changeZoom(0.25)}
                title="Yaklaştır"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-zinc-700 bg-zinc-950/90 text-zinc-200 shadow-xl transition hover:border-emerald-500/50 hover:text-emerald-300"
              >
                <Plus size={17} />
              </button>

              <button
                type="button"
                onPointerDown={(event) =>
                  event.stopPropagation()
                }
                onClick={() => changeZoom(-0.25)}
                title="Uzaklaştır"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-zinc-700 bg-zinc-950/90 text-zinc-200 shadow-xl transition hover:border-emerald-500/50 hover:text-emerald-300"
              >
                <Minus size={17} />
              </button>

              <button
                type="button"
                onPointerDown={(event) =>
                  event.stopPropagation()
                }
                onClick={resetView}
                title="Haritayı sıfırla"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-zinc-700 bg-zinc-950/90 text-zinc-200 shadow-xl transition hover:border-emerald-500/50 hover:text-emerald-300"
              >
                <Maximize2 size={16} />
              </button>

              <button
                type="button"
                onPointerDown={(event) =>
                  event.stopPropagation()
                }
                onClick={focusAllPlayers}
                title="Tüm oyunculara odaklan"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-zinc-700 bg-zinc-950/90 text-zinc-200 shadow-xl transition hover:border-emerald-500/50 hover:text-emerald-300"
              >
                <Focus size={16} />
              </button>
            </div>

            {calibrationMode && (
              <div className="pointer-events-none absolute left-1/2 top-4 z-40 -translate-x-1/2 rounded-xl border border-emerald-300/70 bg-emerald-500 px-4 py-2 text-center text-xs font-black text-zinc-950 shadow-[0_0_28px_rgba(16,185,129,.45)]">
                HARİTADA GERÇEK BULUNDUĞUN NOKTAYA BİR KEZ TIKLA
              </div>
            )}

            <div className="absolute bottom-3 left-3 z-30 flex items-center gap-2 rounded-xl border border-zinc-700 bg-zinc-950/90 px-3 py-2 text-[10px] font-semibold text-zinc-400 shadow-xl">
              <MousePointer2 size={13} />
              {calibrationMode
                ? "Seçili oyuncunun gerçek konumuna haritada tıkla"
                : `Sürükle · Tekerlekle yakınlaştır · Shift+tıkla waypoint · Canlı 1.2 sn · %${Math.round(
                    zoom * 100,
                  )}`}
            </div>
          </div>
        </div>

        <aside className="space-y-4">
          <div className="rounded-2xl border border-emerald-500/15 bg-[#0b1110] p-4">
            <div className="flex items-center gap-2">
              <MapPin size={16} className="text-emerald-400" />
              <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-zinc-500">
                Waypoint
              </p>
            </div>

            <p className="mt-2 text-xs leading-5 text-zinc-500">
              Haritada istediğin noktaya <span className="font-black text-zinc-300">Shift + tıkla</span>.
              İşarete tekrar tıklayarak kaldırabilirsin.
            </p>

            <div className="mt-3 flex items-center justify-between rounded-xl border border-white/5 bg-black/20 px-3 py-2.5">
              <span className={`text-xs font-bold ${waypoint ? "text-emerald-300" : "text-zinc-600"}`}>
                {waypoint ? "Waypoint aktif" : "Waypoint ayarlanmadı"}
              </span>

              <button
                type="button"
                onClick={clearWaypoint}
                disabled={!waypoint}
                className="rounded-lg border border-red-500/20 bg-red-500/5 px-2.5 py-1.5 text-[10px] font-black text-red-300 transition hover:border-red-500/40 disabled:opacity-30"
              >
                Kaldır
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4">
            <div className="flex items-center justify-between gap-3">
              <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-zinc-500">
                Harita kalibrasyonu
              </p>

              <span className="text-[10px] font-bold text-zinc-600">
                {calibrationPoints.length}/3
              </span>
            </div>

            <p className="mt-2 text-xs leading-5 text-zinc-500">
              Seçili oyuncu için "Konumu düzelt"e bas ve haritada gerçek bulunduğun noktaya bir kez tıkla. İlk tıklamada marker hemen hizalanır.
            </p>

            <div className="mt-3 grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={!selectedPlayer}
                onClick={() =>
                  setCalibrationMode(
                    (current) => !current,
                  )
                }
                className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold transition disabled:opacity-40 ${
                  calibrationMode
                    ? "border-emerald-400 bg-emerald-500 text-zinc-950"
                    : "border-emerald-500/25 bg-emerald-500/10 text-emerald-300 hover:border-emerald-400/60"
                }`}
              >
                <Save size={14} />
                {calibrationMode
                  ? "Haritada tıkla"
                  : "Konumu düzelt"}
              </button>

              <button
                type="button"
                onClick={clearCalibration}
                disabled={
                  calibrationPoints.length === 0
                }
                className="flex items-center justify-center gap-2 rounded-xl border border-red-500/20 bg-red-500/5 px-3 py-2 text-xs font-bold text-red-300 transition hover:border-red-500/45 disabled:opacity-40"
              >
                <Trash2 size={14} />
                Sıfırla
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4">
            <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-zinc-500">
              Seçili oyuncu
            </p>

            {selectedPlayer ? (
              <div className="mt-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="truncate text-lg font-black text-white">
                      {selectedPlayer.name}
                    </h2>

                    <p className="mt-1 truncate font-mono text-[10px] text-zinc-500">
                      {selectedPlayer.steamId}
                    </p>
                  </div>

                  <span className="rounded-full border border-red-500/20 bg-red-500/10 px-2 py-1 text-[10px] font-bold text-red-400">
                    ONLINE
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2">
                  <CoordinateCard
                    label="X"
                    value={selectedPlayer.x}
                  />
                  <CoordinateCard
                    label="Y"
                    value={selectedPlayer.y}
                  />
                  <CoordinateCard
                    label="Z"
                    value={selectedPlayer.z}
                  />
                  <CoordinateCard
                    label="Growth"
                    value={
                      Number.isFinite(
                        Number(
                          selectedPlayer.growthPercent,
                        ),
                      )
                        ? `%${Math.round(
                            selectedPlayer.growthPercent,
                          )}`
                        : "—"
                    }
                    formatted
                  />
                </div>

                <div className="mt-3 rounded-xl border border-white/5 bg-black/20 p-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[9px] font-bold uppercase tracking-wider text-zinc-700">
                        Dinozor
                      </p>
                      <p className="mt-1 text-sm font-black text-zinc-200">
                        {selectedPlayer.dinosaur ||
                          "Bilinmiyor"}
                      </p>
                    </div>

                    <div className="text-right">
                      <p className="text-[9px] font-bold uppercase tracking-wider text-zinc-700">
                        Cinsiyet
                      </p>
                      <p className="mt-1 text-xs font-bold text-zinc-300">
                        {selectedPlayer.gender === "Male"
                          ? "Erkek"
                          : selectedPlayer.gender ===
                              "Female"
                            ? "Dişi"
                            : selectedPlayer.gender ||
                              "Bilinmiyor"}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-3 space-y-3 rounded-xl border border-white/5 bg-black/20 p-3">
                  <PlayerMetric
                    label="Health"
                    value={selectedPlayer.health}
                    icon="♥"
                    color="#ef4444"
                  />
                  <PlayerMetric
                    label="Stamina"
                    value={selectedPlayer.stamina}
                    icon="ϟ"
                    color="#eab308"
                  />
                  <PlayerMetric
                    label="Hunger"
                    value={selectedPlayer.hunger}
                    icon="◔"
                    color="#f97316"
                  />
                  <PlayerMetric
                    label="Thirst"
                    value={selectedPlayer.thirst}
                    icon="●"
                    color="#3b82f6"
                  />
                </div>

                <div className="mt-3 grid grid-cols-5 gap-1.5">
                  <button
                    type="button"
                    title="Oyuncuya odaklan"
                    onClick={() =>
                      focusPlayer(selectedPlayer)
                    }
                    className="flex h-8 items-center justify-center rounded-full border border-white/10 bg-white/[.03] text-zinc-400 transition hover:border-red-500/30 hover:bg-red-500/10 hover:text-red-300"
                  >
                    <LocateFixed size={14} />
                  </button>

                  <button
                    type="button"
                    title={
                      followSelected
                        ? "Canlı takibi durdur"
                        : "Canlı takip et"
                    }
                    onClick={() => {
                      const next = !followSelected;
                      setFollowSelected(next);

                      if (next) {
                        focusPlayer(selectedPlayer);
                      }
                    }}
                    className={`flex h-8 items-center justify-center rounded-full border transition ${
                      followSelected
                        ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                        : "border-white/10 bg-white/[.03] text-zinc-400 hover:border-emerald-500/30 hover:text-emerald-300"
                    }`}
                  >
                    <Crosshair size={14} />
                  </button>

                  {[
                    ["✉", "Mesaj"],
                    ["↪", "Kick"],
                    ["⊘", "Ban"],
                  ].map(([icon, label]) => (
                    <button
                      key={label}
                      type="button"
                      title={label}
                      className="flex h-8 items-center justify-center rounded-full border border-white/10 bg-white/[.03] text-[11px] font-black text-zinc-400 transition hover:border-red-500/30 hover:bg-red-500/10 hover:text-red-300"
                    >
                      {icon}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <p className="mt-4 text-sm text-zinc-600">
                Haritadan bir oyuncu seç.
              </p>
            )}
          </div>

          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4">
            <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-zinc-500">
              Canlı oyuncular
            </p>

            <div className="mt-3 max-h-[380px] space-y-2 overflow-y-auto pr-1">
              {locatedPlayers.map((player) => (
                <button
                  key={player.steamId}
                  type="button"
                  onClick={() => {
                    setSelectedSteamId(player.steamId);
                    focusPlayer(player);
                  }}
                  className={`flex w-full items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-left transition ${
                    selectedPlayer?.steamId ===
                    player.steamId
                      ? "border-red-500/30 bg-red-500/10"
                      : "border-zinc-800 bg-zinc-950/45 hover:border-zinc-700"
                  }`}
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-zinc-200">
                      {player.name}
                    </p>
                    <p className="mt-0.5 truncate text-[10px] text-zinc-600">
                      {player.dinosaur || "Bilinmiyor"}
                    </p>
                  </div>

                  <span className="h-2 w-2 shrink-0 rounded-full bg-red-500" />
                </button>
              ))}

              {!loading &&
                locatedPlayers.length === 0 && (
                  <p className="py-4 text-center text-xs text-zinc-600">
                    Konumlu oyuncu yok.
                  </p>
                )}
            </div>
          </div>
        </aside>
      </section>
    </div>
  );
}

function CoordinateCard({
  label,
  value,
  formatted = false,
}) {
  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-3">
      <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-600">
        {label}
      </p>

      <p className="mt-1 truncate font-mono text-xs font-bold text-zinc-300">
        {formatted ? value : formatCoordinate(value)}
      </p>
    </div>
  );
}
