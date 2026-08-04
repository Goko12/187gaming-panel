import {
  CircleDollarSign,
  Coins,
  Dices,
  Gem,
  PackageOpen,
  Rocket,
  Sparkles,
  Spade,
  Trophy,
  Zap,
} from "lucide-react";

const modules = {
  "game-roll": {
    eyebrow: "187 Games",
    title: "Roll",
    description:
      "Rulet tabanlı şans oyunu için hazırlanan oyun alanı.",
    icon: Dices,
  },
  "game-crash": {
    eyebrow: "187 Games",
    title: "Crash",
    description:
      "Çarpan yükselirken doğru anda çıkış yapacağın oyun alanı.",
    icon: Zap,
  },
  "game-blackjack": {
    eyebrow: "187 Games",
    title: "Blackjack",
    description:
      "Krupiyeye karşı oynanan klasik kart oyunu.",
    icon: Spade,
  },
  "game-crates": {
    eyebrow: "187 Games",
    title: "Crates",
    description:
      "Kasaları aç ve nadir dijital ödüller kazan.",
    icon: PackageOpen,
  },
  "shop-coins": {
    eyebrow: "187 Shop",
    title: "187 Coin",
    description:
      "Bakiye, işlem geçmişi ve mağaza kredileri.",
    icon: Coins,
  },
  "shop-crates": {
    eyebrow: "187 Shop",
    title: "Kasa Mağazası",
    description:
      "Satın alınabilir özel kasa koleksiyonları.",
    icon: Gem,
  },
  "shop-premium": {
    eyebrow: "187 Shop",
    title: "Premium",
    description:
      "Premium avantajlar ve üyelik paketleri.",
    icon: Trophy,
  },
  "shop-market": {
    eyebrow: "187 Shop",
    title: "Topluluk Pazarı",
    description:
      "Oyuncular arası ilan ve takas altyapısı.",
    icon: CircleDollarSign,
  },
  "dino-market": {
    eyebrow: "Dinozorlar",
    title: "Dino Market",
    description:
      "Dinozor paketleri ve sunucu içi özel teklifler.",
    icon: Rocket,
  },
  mutations: {
    eyebrow: "Dinozorlar",
    title: "Mutasyonlar",
    description:
      "Mutasyon koleksiyonu ve karakter geliştirme ekranı.",
    icon: Sparkles,
  },
};

export default function PortalModule({ moduleId }) {
  const module = modules[moduleId] ?? {
    eyebrow: "187 Gaming",
    title: "Yeni Modül",
    description: "Bu modül geliştirme aşamasında.",
    icon: Rocket,
  };

  const Icon = module.icon;

  return (
    <div>
      <header className="mb-6">
        <p className="text-xs font-bold uppercase tracking-[0.28em] text-emerald-400">
          {module.eyebrow}
        </p>

        <h1 className="mt-1.5 text-3xl font-black text-white md:text-4xl">
          {module.title}
        </h1>

        <p className="mt-2 max-w-2xl text-sm text-zinc-500">
          {module.description}
        </p>
      </header>

      <section className="rounded-2xl border border-emerald-500/10 bg-[#0b110f] p-8 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-emerald-500/20 bg-emerald-500/10 text-emerald-300">
          <Icon size={30} />
        </div>

        <h2 className="mt-5 text-xl font-black text-white">
          Modül hazırlanıyor
        </h2>

        <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-zinc-500">
          Menü ve sayfa altyapısı hazır. Oyun motoru,
          bakiye sistemi ve mağaza işlemleri sonraki
          sürümlerde bağlanacak.
        </p>

        <span className="mt-5 inline-flex rounded-full border border-amber-500/20 bg-amber-500/10 px-3 py-1.5 text-[10px] font-black uppercase tracking-wider text-amber-300">
          Yakında
        </span>
      </section>
    </div>
  );
}
