import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  AudioLines,
  CircleDot,
  Headphones,
  Mic,
  MicOff,
  Radio,
  ShieldCheck,
  Volume2,
  Waves,
} from "lucide-react";
import {
  Room,
  RoomEvent,
  Track,
} from "livekit-client";
import {
  createVoiceToken,
  getVoiceConfig,
  getVoiceState,
  leaveVoicePresence,
  updateVoicePresence,
} from "../services/api";

const MODE_STYLES = {
  whisper: {
    icon: Volume2,
    tone: "text-sky-300",
    active:
      "border-sky-400/35 bg-sky-400/10 text-sky-200",
  },
  normal: {
    icon: Radio,
    tone: "text-emerald-300",
    active:
      "border-emerald-400/35 bg-emerald-400/10 text-emerald-200",
  },
  shout: {
    icon: AudioLines,
    tone: "text-amber-300",
    active:
      "border-amber-400/35 bg-amber-400/10 text-amber-200",
  },
};

function formatDistance(value) {
  const distance = Number(value);

  if (!Number.isFinite(distance)) {
    return "—";
  }

  if (distance < 10) {
    return `${distance.toFixed(1)} m`;
  }

  return `${Math.round(distance)} m`;
}

export default function VoiceChat({ user }) {
  const [config, setConfig] = useState(null);
  const [connectionStatus, setConnectionStatus] =
    useState("idle");
  const [mode, setMode] = useState("normal");
  const [voiceState, setVoiceState] = useState(null);
  const [talking, setTalking] = useState(false);
  const [activeSpeakers, setActiveSpeakers] = useState(
    new Set(),
  );
  const [error, setError] = useState("");
  const roomRef = useRef(null);
  const audioHostRef = useRef(null);
  const remoteAudioRef = useRef(new Map());
  const talkingRef = useRef(false);
  const joinedRef = useRef(false);
  const leavingRef = useRef(false);

  const applyVoiceState = useCallback((nextState) => {
    setVoiceState(nextState);

    const gains = new Map(
      (nextState?.participants ?? []).map(
        (participant) => [
          String(participant.steamId),
          Number(participant.gain ?? 0),
        ],
      ),
    );

    for (const [identity, entry] of remoteAudioRef.current) {
      entry.element.volume = Math.max(
        0,
        Math.min(1, gains.get(identity) ?? 0),
      );
    }

    const room = roomRef.current;

    if (room) {
      const permissions = (
        nextState?.allowedSubscriberIds ?? []
      ).map((participantIdentity) => ({
        participantIdentity: String(participantIdentity),
        allowAll: true,
      }));

      room.localParticipant.setTrackSubscriptionPermissions(
        false,
        permissions,
      );
    }
  }, []);

  const stopTalking = useCallback(async () => {
    if (!talkingRef.current) {
      return;
    }

    talkingRef.current = false;
    setTalking(false);

    try {
      await roomRef.current?.localParticipant.setMicrophoneEnabled(
        false,
      );
    } catch {
      // Bağlantı kapanırken mikrofon zaten durmuş olabilir.
    }
  }, []);

  const leaveVoice = useCallback(async ({ silent = false } = {}) => {
    if (leavingRef.current) {
      return;
    }

    leavingRef.current = true;
    joinedRef.current = false;

    await stopTalking();

    const room = roomRef.current;
    roomRef.current = null;

    if (room) {
      room.disconnect();
    }

    for (const entry of remoteAudioRef.current.values()) {
      entry.track.detach();
      entry.element.remove();
    }

    remoteAudioRef.current.clear();
    setVoiceState(null);
    setActiveSpeakers(new Set());
    setConnectionStatus("idle");

    try {
      await leaveVoicePresence();
    } catch {
      if (!silent) {
        setError("Voice Chat oturumu tamamen kapatılamadı.");
      }
    } finally {
      leavingRef.current = false;
    }
  }, [stopTalking]);

  const startTalking = useCallback(async () => {
    if (
      !joinedRef.current ||
      talkingRef.current ||
      connectionStatus !== "connected"
    ) {
      return;
    }

    talkingRef.current = true;
    setTalking(true);

    try {
      await roomRef.current?.localParticipant.setMicrophoneEnabled(
        true,
        {
          autoGainControl: true,
          echoCancellation: true,
          noiseSuppression: true,
        },
      );
    } catch (microphoneError) {
      talkingRef.current = false;
      setTalking(false);
      setError(
        microphoneError?.message ||
          "Mikrofon açılamadı. Tarayıcı iznini kontrol et.",
      );
    }
  }, [connectionStatus]);

  useEffect(() => {
    let active = true;

    getVoiceConfig()
      .then((data) => {
        if (active) {
          setConfig(data);
        }
      })
      .catch((configError) => {
        if (active) {
          setError(configError.message);
        }
      });

    return () => {
      active = false;
      leaveVoice({ silent: true });
    };
  }, [leaveVoice]);

  useEffect(() => {
    if (connectionStatus !== "connected") {
      return undefined;
    }

    async function refreshState() {
      try {
        const data = await getVoiceState();
        applyVoiceState(data.state);
      } catch (stateError) {
        setError(stateError.message);
        await leaveVoice({ silent: true });
      }
    }

    async function heartbeat() {
      try {
        const data = await updateVoicePresence(mode);
        applyVoiceState(data.state);
      } catch (presenceError) {
        setError(presenceError.message);
        await leaveVoice({ silent: true });
      }
    }

    refreshState();
    heartbeat();

    const stateTimer = window.setInterval(refreshState, 1000);
    const heartbeatTimer = window.setInterval(heartbeat, 5000);

    return () => {
      window.clearInterval(stateTimer);
      window.clearInterval(heartbeatTimer);
    };
  }, [applyVoiceState, connectionStatus, leaveVoice, mode]);

  useEffect(() => {
    if (connectionStatus !== "connected") {
      return undefined;
    }

    function isTypingTarget(target) {
      const tagName = target?.tagName?.toLowerCase();
      return (
        target?.isContentEditable ||
        tagName === "input" ||
        tagName === "textarea" ||
        tagName === "select"
      );
    }

    function handleKeyDown(event) {
      if (
        event.code !== "KeyV" ||
        event.repeat ||
        isTypingTarget(event.target)
      ) {
        return;
      }

      event.preventDefault();
      startTalking();
    }

    function handleKeyUp(event) {
      if (event.code !== "KeyV") {
        return;
      }

      event.preventDefault();
      stopTalking();
    }

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    window.addEventListener("blur", stopTalking);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      window.removeEventListener("blur", stopTalking);
    };
  }, [connectionStatus, startTalking, stopTalking]);

  async function joinVoice() {
    if (!config?.enabled || connectionStatus !== "idle") {
      return;
    }

    setError("");
    setConnectionStatus("connecting");

    try {
      const connection = await createVoiceToken(mode);
      const room = new Room({
        adaptiveStream: true,
        dynacast: true,
        audioCaptureDefaults: {
          autoGainControl: true,
          echoCancellation: true,
          noiseSuppression: true,
        },
      });

      room.on(
        RoomEvent.TrackSubscribed,
        (track, _publication, participant) => {
          if (track.kind !== Track.Kind.Audio) {
            return;
          }

          const identity = String(participant.identity);
          const previous = remoteAudioRef.current.get(identity);

          if (previous) {
            previous.track.detach();
            previous.element.remove();
          }

          const element = track.attach();
          element.autoplay = true;
          element.dataset.voiceIdentity = identity;
          element.className = "hidden";
          audioHostRef.current?.appendChild(element);

          remoteAudioRef.current.set(identity, {
            track,
            element,
          });

          const participantState =
            connection.state?.participants?.find(
              (item) =>
                String(item.steamId) === identity,
            );
          element.volume = Math.max(
            0,
            Math.min(1, Number(participantState?.gain ?? 0)),
          );
        },
      );

      room.on(
        RoomEvent.TrackUnsubscribed,
        (track, _publication, participant) => {
          const identity = String(participant.identity);
          const entry = remoteAudioRef.current.get(identity);

          track.detach();
          entry?.element.remove();
          remoteAudioRef.current.delete(identity);
        },
      );

      room.on(RoomEvent.ActiveSpeakersChanged, (speakers) => {
        setActiveSpeakers(
          new Set(
            speakers.map((speaker) =>
              String(speaker.identity),
            ),
          ),
        );
      });

      room.on(RoomEvent.Disconnected, () => {
        if (joinedRef.current) {
          setError("Ses sunucusuyla bağlantı kesildi.");
          leaveVoice({ silent: true });
        }
      });

      roomRef.current = room;
      room.localParticipant.setTrackSubscriptionPermissions(
        false,
        [],
      );

      await room.connect(
        connection.serverUrl,
        connection.token,
        { autoSubscribe: true },
      );
      await room.startAudio();

      await room.localParticipant.setMicrophoneEnabled(
        true,
        {
          autoGainControl: true,
          echoCancellation: true,
          noiseSuppression: true,
        },
      );
      await room.localParticipant.setMicrophoneEnabled(false);

      joinedRef.current = true;
      applyVoiceState(connection.state);
      setConnectionStatus("connected");
    } catch (joinError) {
      roomRef.current?.disconnect();
      roomRef.current = null;
      joinedRef.current = false;
      setConnectionStatus("idle");
      setError(
        joinError?.message ||
          "Voice Chat bağlantısı kurulamadı.",
      );
    }
  }

  async function changeMode(nextMode) {
    setMode(nextMode);

    if (connectionStatus === "connected") {
      try {
        const data = await updateVoicePresence(nextMode);
        applyVoiceState(data.state);
      } catch (modeError) {
        setError(modeError.message);
      }
    }
  }

  const participants = voiceState?.participants ?? [];
  const nearbyParticipants = participants.filter(
    (participant) => !participant.self,
  );

  return (
    <div className="mx-auto w-full max-w-[1320px]">
      <header className="mb-5 flex flex-col gap-4 rounded-2xl border border-emerald-500/15 bg-[radial-gradient(circle_at_top_left,rgba(16,185,129,.12),transparent_42%),#0d1012] p-5 shadow-2xl shadow-black/20 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[.25em] text-emerald-400">
            <Waves size={15} /> 187 Gaming Voice
          </div>
          <h1 className="mt-2 text-2xl font-black text-white">
            Proximity Voice Chat
          </h1>
          <p className="mt-1 max-w-2xl text-xs leading-5 text-zinc-500">
            Ses yalnızca oyun içindeki gerçek mesafeye göre iletilir.
            Sayfayı oyun sırasında arka planda açık tut.
          </p>
        </div>

        <div className="flex items-center gap-3 rounded-xl border border-white/5 bg-black/20 px-4 py-3">
          <span
            className={`h-2.5 w-2.5 rounded-full ${
              connectionStatus === "connected"
                ? "bg-emerald-400 shadow-[0_0_16px_rgba(52,211,153,.8)]"
                : connectionStatus === "connecting"
                  ? "animate-pulse bg-amber-400"
                  : "bg-zinc-700"
            }`}
          />
          <div>
            <p className="text-[9px] font-black uppercase tracking-wider text-zinc-600">
              Bağlantı
            </p>
            <p className="text-xs font-black text-zinc-200">
              {connectionStatus === "connected"
                ? "Ses odasına bağlı"
                : connectionStatus === "connecting"
                  ? "Bağlanıyor..."
                  : "Bağlı değil"}
            </p>
          </div>
        </div>
      </header>

      {error && (
        <div className="mb-4 rounded-xl border border-red-500/20 bg-red-500/[.06] px-4 py-3 text-xs font-bold text-red-300">
          {error}
        </div>
      )}

      {config && !config.enabled && (
        <div className="mb-4 rounded-xl border border-amber-500/20 bg-amber-500/[.06] p-4">
          <p className="font-black text-amber-200">
            Ses sunucusu ayarları bekleniyor
          </p>
          <p className="mt-1 text-xs leading-5 text-amber-100/60">
            VDS kurulumundan sonra LIVEKIT_URL, LIVEKIT_API_KEY ve
            LIVEKIT_API_SECRET değerleri API .env dosyasına eklenecek.
          </p>
        </div>
      )}

      <section className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-4">
          <article className="rounded-2xl border border-white/5 bg-[#0d1012] p-5">
            <div className="flex items-center gap-2">
              <Radio size={17} className="text-emerald-400" />
              <h2 className="font-black text-white">Konuşma modu</h2>
            </div>

            <div className="mt-4 grid gap-2 md:grid-cols-3">
              {(config?.modes ?? [
                { id: "whisper", label: "Fısıltı", maxDistanceMeters: 30 },
                { id: "normal", label: "Normal", maxDistanceMeters: 80 },
                { id: "shout", label: "Bağırma", maxDistanceMeters: 150 },
              ]).map((item) => {
                const style = MODE_STYLES[item.id] ?? MODE_STYLES.normal;
                const Icon = style.icon;
                const active = mode === item.id;

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => changeMode(item.id)}
                    className={`rounded-xl border p-4 text-left transition ${
                      active
                        ? style.active
                        : "border-white/5 bg-black/20 text-zinc-500 hover:border-white/10 hover:text-zinc-300"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <Icon size={18} className={style.tone} />
                      <span className="text-[10px] font-black">
                        {item.maxDistanceMeters} M
                      </span>
                    </div>
                    <p className="mt-3 text-sm font-black">
                      {item.label}
                    </p>
                  </button>
                );
              })}
            </div>
          </article>

          <article className="rounded-2xl border border-white/5 bg-[#0d1012] p-6 text-center">
            {connectionStatus !== "connected" ? (
              <div className="py-6">
                <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full border border-emerald-500/20 bg-emerald-500/[.06] text-emerald-300">
                  <Headphones size={34} />
                </div>
                <h2 className="mt-5 text-xl font-black text-white">
                  Ses odasına katıl
                </h2>
                <p className="mx-auto mt-2 max-w-md text-xs leading-5 text-zinc-600">
                  Aynı Steam hesabıyla The Isle sunucusunda çevrimiçi
                  olmalısın. Tarayıcı mikrofon iznini bir kez soracak.
                </p>
                <button
                  type="button"
                  disabled={
                    !config?.enabled ||
                    connectionStatus === "connecting"
                  }
                  onClick={joinVoice}
                  className="mt-5 rounded-xl bg-emerald-400 px-6 py-3 text-sm font-black text-zinc-950 transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {connectionStatus === "connecting"
                    ? "Bağlanıyor..."
                    : "VOICE CHAT'E KATIL"}
                </button>
              </div>
            ) : (
              <div>
                <p className="text-[10px] font-black uppercase tracking-[.24em] text-zinc-600">
                  Basılı tut ve konuş
                </p>

                <button
                  type="button"
                  onPointerDown={startTalking}
                  onPointerUp={stopTalking}
                  onPointerCancel={stopTalking}
                  onPointerLeave={stopTalking}
                  onContextMenu={(event) => event.preventDefault()}
                  className={`mx-auto mt-5 flex h-36 w-36 touch-none select-none flex-col items-center justify-center rounded-full border-2 transition ${
                    talking
                      ? "scale-105 border-emerald-300 bg-emerald-400 text-zinc-950 shadow-[0_0_55px_rgba(52,211,153,.35)]"
                      : "border-emerald-500/25 bg-emerald-500/[.07] text-emerald-300 hover:border-emerald-400/50"
                  }`}
                >
                  {talking ? <Mic size={38} /> : <MicOff size={38} />}
                  <span className="mt-2 text-xs font-black">
                    {talking ? "KONUŞUYORSUN" : "V TUŞU"}
                  </span>
                </button>

                <div className="mt-5 flex justify-center gap-3">
                  <span className="rounded-full border border-white/5 bg-black/20 px-3 py-1.5 text-[10px] font-bold text-zinc-500">
                    {voiceState?.modeLabel ?? "Normal"} · {voiceState?.maxDistanceMeters ?? 80} m
                  </span>
                  <span className="rounded-full border border-white/5 bg-black/20 px-3 py-1.5 text-[10px] font-bold text-zinc-500">
                    {nearbyParticipants.filter((item) => item.audible).length} duyulabilir oyuncu
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => leaveVoice()}
                  className="mt-5 rounded-lg border border-red-500/20 bg-red-500/[.05] px-4 py-2 text-xs font-black text-red-300 transition hover:bg-red-500/10"
                >
                  Ses odasından ayrıl
                </button>
              </div>
            )}
          </article>

          <article className="flex items-start gap-3 rounded-xl border border-emerald-500/10 bg-emerald-500/[.035] p-4">
            <ShieldCheck size={20} className="mt-0.5 shrink-0 text-emerald-400" />
            <div>
              <p className="text-xs font-black text-emerald-200">
                Steam ve oyun konumu doğrulaması
              </p>
              <p className="mt-1 text-[10px] leading-5 text-zinc-600">
                Kimliğin {user?.steamId}. Oyun bağlantın kesilirse ses
                oturumu otomatik kapanır. Mikrofon yalnızca V tuşuna veya
                konuşma düğmesine basılı tuttuğunda açılır.
              </p>
            </div>
          </article>
        </div>

        <aside className="rounded-2xl border border-white/5 bg-[#0d1012] p-4">
          <div className="flex items-center gap-2 border-b border-white/5 pb-3">
            <CircleDot size={16} className="text-emerald-400" />
            <h2 className="text-sm font-black text-white">
              Voice oyuncuları
            </h2>
            <span className="ml-auto rounded-full bg-emerald-500/10 px-2 py-1 text-[9px] font-black text-emerald-300">
              {participants.length}
            </span>
          </div>

          <div className="mt-3 max-h-[620px] space-y-2 overflow-y-auto">
            {participants.map((participant) => {
              const speaking =
                activeSpeakers.has(String(participant.steamId)) ||
                (participant.self && talking);

              return (
                <div
                  key={participant.steamId}
                  className={`rounded-xl border p-3 transition ${
                    speaking
                      ? "border-emerald-400/35 bg-emerald-400/[.08]"
                      : participant.audible
                        ? "border-white/5 bg-black/20"
                        : "border-white/[.03] bg-black/10 opacity-55"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                        speaking
                          ? "bg-emerald-400 text-zinc-950"
                          : "bg-white/[.04] text-zinc-600"
                      }`}
                    >
                      {speaking ? <Mic size={16} /> : <Headphones size={16} />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-black text-zinc-200">
                        {participant.displayName}
                        {participant.self ? " (Sen)" : ""}
                      </p>
                      <p className="mt-0.5 truncate text-[9px] text-zinc-600">
                        {participant.dinosaur || "Dinozor bilinmiyor"}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] font-black text-zinc-300">
                        {formatDistance(participant.distanceMeters)}
                      </p>
                      <p className="mt-0.5 text-[8px] font-bold uppercase text-zinc-600">
                        {participant.modeLabel}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}

            {participants.length === 0 && (
              <div className="py-16 text-center">
                <Headphones size={30} className="mx-auto text-zinc-800" />
                <p className="mt-3 text-xs font-bold text-zinc-600">
                  Voice odasına katılan oyuncu yok
                </p>
              </div>
            )}
          </div>
        </aside>
      </section>

      <div ref={audioHostRef} aria-hidden="true" />
    </div>
  );
}
