import {
  MoreVertical,
  Pin,
  Send,
  Smile,
  Users,
} from "lucide-react";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  getChatMessages,
  getLivePlayers,
  sendChatMessage,
} from "../services/api";

const CHAT_EMOJIS = [
  "😀", "😄", "😂", "😊", "😍", "😎",
  "🤔", "😮", "😢", "😡", "👍", "👎",
  "👏", "🙏", "💪", "🔥", "❤️", "💚",
  "🎉", "🏆", "🎮", "🦖", "🦕", "🥩",
  "💧", "🌿", "☠️", "⚠️", "✅", "❌",
];


function formatTime(value) {
  const date =
    new Date(value);

  if (
    Number.isNaN(
      date.getTime(),
    )
  ) {
    return "--:--";
  }

  return date.toLocaleTimeString(
    "tr-TR",
    {
      hour: "2-digit",
      minute: "2-digit",
    },
  );
}

function roleLabel(role) {
  switch (
    String(role ?? "")
      .toLowerCase()
  ) {
    case "owner":
      return "OWNER";
    case "headadmin":
    case "head-admin":
      return "HEAD ADMIN";
    case "admin":
      return "ADMIN";
    case "moderator":
      return "MODERATOR";
    case "support":
      return "SUPPORT";
    case "member":
    default:
      return "MEMBER";
  }
}

function roleColor(role) {
  switch (
    String(role ?? "")
      .toLowerCase()
  ) {
    case "owner":
      return "text-emerald-300";
    case "headadmin":
    case "head-admin":
      return "text-amber-300";
    case "admin":
      return "text-orange-300";
    case "moderator":
      return "text-sky-300";
    case "support":
      return "text-violet-300";
    case "member":
    default:
      return "text-zinc-200";
  }
}

function roleBadgeClass(role) {
  switch (
    String(role ?? "member")
      .toLowerCase()
  ) {
    case "owner":
      return "border-emerald-500/25 bg-emerald-500/10 text-emerald-300";
    case "headadmin":
    case "head-admin":
      return "border-amber-500/25 bg-amber-500/10 text-amber-300";
    case "admin":
      return "border-orange-500/25 bg-orange-500/10 text-orange-300";
    case "moderator":
      return "border-sky-500/25 bg-sky-500/10 text-sky-300";
    case "support":
      return "border-violet-500/25 bg-violet-500/10 text-violet-300";
    case "member":
    default:
      return "border-zinc-500/20 bg-zinc-500/10 text-zinc-400";
  }
}

export default function LiveChat({
  user,
}) {
  const [messages, setMessages] =
    useState([]);
  const [onlineCount, setOnlineCount] =
    useState(0);
  const [draft, setDraft] =
    useState("");
  const [sending, setSending] =
    useState(false);
  const [error, setError] =
    useState("");
  const [emojiOpen, setEmojiOpen] =
    useState(false);
  const listRef =
    useRef(null);
  const inputRef =
    useRef(null);

  const websocketUrl =
    useMemo(() => {
      const protocol =
        window.location.protocol ===
        "https:"
          ? "wss:"
          : "ws:";

      return `${protocol}//${window.location.host}/ws`;
    }, []);

  function mergeMessage(item) {
    if (!item?.id) {
      return;
    }

    setMessages(
      (current) => {
        if (
          current.some(
            (message) =>
              message.id === item.id,
          )
        ) {
          return current;
        }

        return [
          ...current,
          item,
        ].slice(-100);
      },
    );
  }

  useEffect(() => {
    let active = true;

    async function loadChat() {
      try {
        const result =
          await getChatMessages();

        if (active) {
          setMessages(
            result.messages ?? [],
          );
          setError("");
        }
      } catch (loadError) {
        if (active) {
          setError(
            loadError.message,
          );
        }
      }
    }

    async function loadOnline() {
      try {
        const result =
          await getLivePlayers();

        if (active) {
          setOnlineCount(
            Number(
              result.count ?? 0,
            ),
          );
        }
      } catch {
        if (active) {
          setOnlineCount(0);
        }
      }
    }

    loadChat();
    loadOnline();

    const chatTimer =
      window.setInterval(
        loadChat,
        15000,
      );

    const onlineTimer =
      window.setInterval(
        loadOnline,
        10000,
      );

    return () => {
      active = false;
      window.clearInterval(
        chatTimer,
      );
      window.clearInterval(
        onlineTimer,
      );
    };
  }, []);

  useEffect(() => {
    const socket =
      new WebSocket(
        websocketUrl,
      );

    socket.addEventListener(
      "open",
      () => {
        socket.send(
          JSON.stringify({
            type: "subscribe",
            channel:
              "chat:global",
          }),
        );
      },
    );

    socket.addEventListener(
      "message",
      (event) => {
        try {
          const packet =
            JSON.parse(
              event.data,
            );

          if (
            packet.event ===
            "chat:message"
          ) {
            mergeMessage(
              packet.data,
            );
          }
        } catch {
          // REST fallback continues.
        }
      },
    );

    return () => {
      socket.close();
    };
  }, [websocketUrl]);

  useEffect(() => {
    const element =
      listRef.current;

    if (!element) {
      return;
    }

    element.scrollTop =
      element.scrollHeight;
  }, [messages]);

  async function submitMessage() {
    const message =
      draft.trim();

    if (
      !message ||
      sending
    ) {
      return;
    }

    setSending(true);
    setError("");

    try {
      const result =
        await sendChatMessage(
          message,
        );

      mergeMessage(
        result.message,
      );

      setDraft("");
      setEmojiOpen(false);
    } catch (sendError) {
      setError(
        sendError.message,
      );
    } finally {
      setSending(false);
    }
  }

  function insertEmoji(emoji) {
    const input =
      inputRef.current;

    if (!input) {
      setDraft(
        (current) =>
          `${current}${emoji}`,
      );
      setEmojiOpen(false);
      return;
    }

    const start =
      input.selectionStart ??
      draft.length;

    const end =
      input.selectionEnd ??
      draft.length;

    const nextDraft =
      `${draft.slice(0, start)}${emoji}${draft.slice(end)}`;

    setDraft(
      nextDraft.slice(0, 350),
    );

    setEmojiOpen(false);

    window.requestAnimationFrame(
      () => {
        input.focus();

        const position =
          Math.min(
            start + emoji.length,
            350,
          );

        input.setSelectionRange(
          position,
          position,
        );
      },
    );
  }

  function handleKeyDown(event) {
    if (
      event.key === "Enter" &&
      !event.shiftKey
    ) {
      event.preventDefault();
      submitMessage();
    }
  }

  return (
    <aside className="hidden h-[calc(100vh-4rem)] w-[340px] shrink-0 border-l border-emerald-500/10 bg-[#090d0c] xl:flex xl:flex-col">
      <div className="flex items-start justify-between border-b border-white/5 px-5 py-4">
        <div>
          <div className="flex items-center gap-2">
            <Users
              size={16}
              className="text-emerald-400"
            />

            <h2 className="text-sm font-black uppercase tracking-wide text-zinc-100">
              Canlı Sohbet
            </h2>
          </div>

          <div className="mt-1.5 flex items-center gap-2 text-[10px] text-zinc-600">
            <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,.75)]" />
            {onlineCount} çevrimiçi
          </div>
        </div>

        <div className="flex items-center gap-1 text-zinc-600">
          <button
            type="button"
            className="rounded-lg p-2 transition hover:bg-white/5 hover:text-zinc-300"
            aria-label="Sohbeti sabitle"
          >
            <Pin size={15} />
          </button>

          <button
            type="button"
            className="rounded-lg p-2 transition hover:bg-white/5 hover:text-zinc-300"
            aria-label="Sohbet seçenekleri"
          >
            <MoreVertical
              size={16}
            />
          </button>
        </div>
      </div>

      <div
        ref={listRef}
        className="min-h-0 flex-1 overflow-y-auto"
      >
        {messages.length === 0 && (
          <div className="flex h-full items-center justify-center px-8 text-center text-xs leading-5 text-zinc-700">
            Henüz mesaj yok.
            İlk mesajı sen gönder.
          </div>
        )}

        {messages.map(
          (message) => {
            const own =
              String(
                message.steamId,
              ) ===
              String(
                user?.steamId,
              );

            const badge =
              roleLabel(
                message.role,
              );

            return (
              <article
                key={message.id}
                className={`border-b border-white/[.045] px-5 py-4 transition hover:bg-white/[.018] ${
                  own
                    ? "bg-emerald-500/[.025]"
                    : ""
                }`}
              >
                <div className="flex gap-3">
                  {message.avatar ? (
                    <img
                      src={
                        message.avatar
                      }
                      alt=""
                      className="h-10 w-10 shrink-0 rounded-full border border-emerald-500/25 object-cover"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/10 bg-zinc-900 text-xs font-black text-zinc-500">
                      {String(
                        message.displayName ??
                          "?",
                      )
                        .slice(0, 2)
                        .toUpperCase()}
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p
                        className={`truncate text-xs font-black ${roleColor(
                          message.role,
                        )}`}
                      >
                        {message.displayName}
                      </p>

                      {badge && (
                        <span
                          title="Aktif site rolü"
                          className={`shrink-0 rounded-full border px-1.5 py-0.5 text-[7px] font-black ${roleBadgeClass(
                          message.role,
                        )}`}
                        >
                          AKTİF · {badge}
                        </span>
                      )}

                      <time className="ml-auto shrink-0 text-[9px] text-zinc-700">
                        {formatTime(
                          message.createdAt,
                        )}
                      </time>
                    </div>

                    <p className="mt-1 break-words text-xs leading-5 text-zinc-400">
                      {message.message}
                    </p>
                  </div>
                </div>
              </article>
            );
          },
        )}
      </div>

      <div className="border-t border-white/5 p-4">
        {error && (
          <p className="mb-2 rounded-lg border border-red-500/20 bg-red-500/[.06] px-3 py-2 text-[10px] text-red-300">
            {error}
          </p>
        )}

        <div className="flex items-end gap-2 rounded-xl border border-white/10 bg-black/30 p-2 focus-within:border-emerald-500/30">
          <textarea
            ref={inputRef}
            value={draft}
            onChange={(event) =>
              setDraft(
                event.target.value,
              )
            }
            onKeyDown={
              handleKeyDown
            }
            maxLength={350}
            rows={1}
            placeholder="Mesajınızı yazın..."
            className="max-h-24 min-h-9 flex-1 resize-none bg-transparent px-2 py-2 text-xs text-zinc-200 outline-none placeholder:text-zinc-700"
          />

          <div className="relative">
            <button
              type="button"
              onClick={() =>
                setEmojiOpen(
                  (value) => !value,
                )
              }
              className={`rounded-lg p-2 transition ${
                emojiOpen
                  ? "bg-emerald-500/10 text-emerald-300"
                  : "text-zinc-600 hover:bg-white/5 hover:text-zinc-300"
              }`}
              aria-label="Emoji"
              aria-expanded={emojiOpen}
            >
              <Smile size={17} />
            </button>

            {emojiOpen && (
              <div className="absolute bottom-[calc(100%+.65rem)] right-0 z-[160] w-64 rounded-xl border border-emerald-500/20 bg-[#07100d] p-3 shadow-2xl">
                <p className="mb-2 text-[9px] font-black uppercase tracking-[0.18em] text-zinc-600">
                  Emoji seç
                </p>

                <div className="grid grid-cols-6 gap-1">
                  {CHAT_EMOJIS.map(
                    (emoji) => (
                      <button
                        key={emoji}
                        type="button"
                        onClick={() =>
                          insertEmoji(
                            emoji,
                          )
                        }
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-lg transition hover:bg-emerald-500/15 hover:scale-110"
                      >
                        {emoji}
                      </button>
                    ),
                  )}
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={
              submitMessage
            }
            disabled={
              sending ||
              !draft.trim()
            }
            className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-500 text-zinc-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-40"
            aria-label="Mesaj gönder"
          >
            <Send size={16} />
          </button>
        </div>

        <p className="mt-3 text-[9px] text-zinc-700">
          Kurallara uymayı unutmayın.
        </p>
      </div>
    </aside>
  );
}
