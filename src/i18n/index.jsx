import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";

export const LANGUAGES = [
  { code: "tr", short: "TR", label: "Türkçe", locale: "tr-TR" },
  { code: "en", short: "EN", label: "English", locale: "en-US" },
  { code: "de", short: "DE", label: "Deutsch", locale: "de-DE" },
  { code: "fr", short: "FR", label: "Français", locale: "fr-FR" },
  { code: "es", short: "ES", label: "Español", locale: "es-ES" },
  { code: "ru", short: "RU", label: "Русский", locale: "ru-RU" },
  { code: "pl", short: "PL", label: "Polski", locale: "pl-PL" },
  { code: "pt", short: "PT", label: "Português", locale: "pt-BR" },
  { code: "zh", short: "ZH", label: "简体中文", locale: "zh-CN" },
];

const dictionaries = {
  en: {
    "Genel Bakış": "Overview",
    "Dashboard": "Dashboard",
    "Gateway": "Gateway",
    "Dinozorlar": "Dinosaurs",
    "Oyunlar": "Games",
    "Mağazalar": "Shops",
    "Yönetim": "Management",
    "Canlı Harita": "Live Map",
    "Canlı Oyuncular": "Live Players",
    "Dinozor Envanteri": "Dinosaur Inventory",
    "Dino Market": "Dino Market",
    "Mutasyonlar": "Mutations",
    "Yakında": "Coming Soon",
    "Bakiye Yönetimi": "Balance Management",
    "Adminler": "Admins",
    "Sunucu Yönetimi": "Server Management",
    "Loglar": "Logs",
    "RCON Konsolu": "RCON Console",
    "Ayarlar": "Settings",
    "Bakiye": "Balance",
    "Hesap Yönetimi": "Account Management",
    "Envanterim": "My Inventory",
    "İşlem & Bahis Geçmişi": "Transactions & Bet History",
    "Çıkış Yap": "Sign Out",
    "Oyuncular": "Players",
    "Harita": "Map",
    "Genel": "General",
    "Sistem": "System",
    "Kontrol Merkezi": "Control Center",
    "Sunucu": "Server",
    "Online": "Online",
    "Offline": "Offline",
    "Canlı bağlantı": "Live connection",
    "Anlık işlemci yükü": "Current CPU load",
    "Sunucu Kaynakları": "Server Resources",
    "Sistem Durumu": "System Status",
    "Canlı Loglar": "Live Logs",
    "API BAĞLI": "API CONNECTED",
    "API BAĞLANTISI YOK": "API DISCONNECTED",
    "KONTROL EDİLİYOR": "CHECKING",
    "Dil": "Language",
    "Steam oturumu kontrol ediliyor...": "Checking Steam session...",
    "Bahis Yap": "Place Bet",
    "Bahis Alındı": "Bet Accepted",
    "Anlık Kazanç": "Live Payout",
    "Son Atış": "Last Roll",
    "Son 10 Sonuç": "Last 10 Results",
    "Park Et": "Store",
    "Oyuna Çağır": "Restore",
    "Yenile": "Refresh",
    "Sil": "Delete",
    "Aktif": "Active",
  },
  de: {
    "Genel Bakış": "Übersicht",
    "Dinozorlar": "Dinosaurier",
    "Oyunlar": "Spiele",
    "Mağazalar": "Shops",
    "Yönetim": "Verwaltung",
    "Oyuncular": "Spieler",
    "Bakiye": "Guthaben",
    "Hesap Yönetimi": "Kontoverwaltung",
    "Ayarlar": "Einstellungen",
    "Çıkış Yap": "Abmelden",
    "Dil": "Sprache",
  },
  fr: {
    "Genel Bakış": "Vue d’ensemble",
    "Dinozorlar": "Dinosaures",
    "Oyunlar": "Jeux",
    "Mağazalar": "Boutiques",
    "Yönetim": "Gestion",
    "Oyuncular": "Joueurs",
    "Bakiye": "Solde",
    "Hesap Yönetimi": "Gestion du compte",
    "Ayarlar": "Paramètres",
    "Çıkış Yap": "Se déconnecter",
    "Dil": "Langue",
  },
  es: {
    "Genel Bakış": "Resumen",
    "Dinozorlar": "Dinosaurios",
    "Oyunlar": "Juegos",
    "Mağazalar": "Tiendas",
    "Yönetim": "Administración",
    "Oyuncular": "Jugadores",
    "Bakiye": "Saldo",
    "Hesap Yönetimi": "Gestión de cuenta",
    "Ayarlar": "Ajustes",
    "Çıkış Yap": "Cerrar sesión",
    "Dil": "Idioma",
  },
  ru: {
    "Genel Bakış": "Обзор",
    "Dinozorlar": "Динозавры",
    "Oyunlar": "Игры",
    "Mağazalar": "Магазины",
    "Yönetim": "Управление",
    "Oyuncular": "Игроки",
    "Bakiye": "Баланс",
    "Hesap Yönetimi": "Управление аккаунтом",
    "Ayarlar": "Настройки",
    "Çıkış Yap": "Выйти",
    "Dil": "Язык",
  },
  pl: {
    "Genel Bakış": "Przegląd",
    "Dinozorlar": "Dinozaury",
    "Oyunlar": "Gry",
    "Mağazalar": "Sklepy",
    "Yönetim": "Zarządzanie",
    "Oyuncular": "Gracze",
    "Bakiye": "Saldo",
    "Hesap Yönetimi": "Zarządzanie kontem",
    "Ayarlar": "Ustawienia",
    "Çıkış Yap": "Wyloguj",
    "Dil": "Język",
  },
  pt: {
    "Genel Bakış": "Visão geral",
    "Dinozorlar": "Dinossauros",
    "Oyunlar": "Jogos",
    "Mağazalar": "Lojas",
    "Yönetim": "Gestão",
    "Oyuncular": "Jogadores",
    "Bakiye": "Saldo",
    "Hesap Yönetimi": "Gestão da conta",
    "Ayarlar": "Definições",
    "Çıkış Yap": "Sair",
    "Dil": "Idioma",
  },
  zh: {
    "Genel Bakış": "概览",
    "Dinozorlar": "恐龙",
    "Oyunlar": "游戏",
    "Mağazalar": "商店",
    "Yönetim": "管理",
    "Oyuncular": "玩家",
    "Bakiye": "余额",
    "Hesap Yönetimi": "账户管理",
    "Ayarlar": "设置",
    "Çıkış Yap": "退出登录",
    "Dil": "语言",
  },
};

const LanguageContext = createContext(null);

function translateText(text, language) {
  if (language === "tr") {
    return text;
  }

  return (
    dictionaries[language]?.[text] ??
    dictionaries.en?.[text] ??
    text
  );
}

export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState(
    () =>
      window.localStorage.getItem(
        "187gaming.language",
      ) || "tr",
  );

  const setLanguage = useCallback(
    (nextLanguage) => {
      const supported =
        LANGUAGES.some(
          (item) =>
            item.code === nextLanguage,
        );

      const normalized =
        supported ? nextLanguage : "tr";

      window.localStorage.setItem(
        "187gaming.language",
        normalized,
      );

      document.documentElement.lang =
        normalized;

      setLanguageState(normalized);
    },
    [],
  );

  const value = useMemo(() => {
    const selected =
      LANGUAGES.find(
        (item) =>
          item.code === language,
      ) ?? LANGUAGES[0];

    return {
      language,
      locale: selected.locale,
      languages: LANGUAGES,
      setLanguage,
      t: (text) =>
        translateText(
          text,
          language,
        ),
    };
  }, [language, setLanguage]);

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context =
    useContext(LanguageContext);

  if (!context) {
    throw new Error(
      "useLanguage must be used inside LanguageProvider.",
    );
  }

  return context;
}
