import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { X, ChevronLeft, ChevronRight } from "lucide-react";
import { TYPE_COLORS } from "./PokemonCard";

interface PokemonDetail {
  id: number;
  name: string;
  types: string[];
  sprite: string;
  artworkSprite: string;
  height: number;
  weight: number;
  abilities: string[];
  stats: { name: string; value: number }[];
  description: string;
}

interface Props {
  pokemonId: number | null;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
  hasPrev: boolean;
  hasNext: boolean;
}

const STAT_LABELS: Record<string, string> = {
  hp: "HP",
  attack: "ATK",
  defense: "DEF",
  "special-attack": "SP.ATK",
  "special-defense": "SP.DEF",
  speed: "SPD",
};

const STAT_MAX = 255;

export function PokemonModal({ pokemonId, onClose, onPrev, onNext, hasPrev, hasNext }: Props) {
  const [detail, setDetail] = useState<PokemonDetail | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!pokemonId) return;
    setLoading(true);
    setDetail(null);

    const fetchData = async () => {
      try {
        const pRes = await fetch(`https://pokeapi.co/api/v2/pokemon/${pokemonId}`);
        const p = await pRes.json();

        let description = "No description available.";
        try {
          const sRes = await fetch(p.species.url);
          const s = await sRes.json();
          const engDesc = s.flavor_text_entries.find((e: any) => e.language.name === "en");
          if (engDesc) description = engDesc.flavor_text.replace(/\f/g, " ");
        } catch { /* species fetch optional */ }

        setDetail({
          id: p.id,
          name: p.name,
          types: p.types.map((t: any) => t.type.name),
          sprite: p.sprites.front_default,
          artworkSprite: p.sprites.other?.["official-artwork"]?.front_default || p.sprites.front_default,
          height: p.height,
          weight: p.weight,
          abilities: p.abilities.map((a: any) => a.ability.name),
          stats: p.stats.map((s: any) => ({ name: s.stat.name, value: s.base_stat })),
          description,
        });
      } catch {
        // ignore
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [pokemonId]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft" && hasPrev) onPrev();
      if (e.key === "ArrowRight" && hasNext) onNext();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose, onPrev, onNext, hasPrev, hasNext]);

  const primaryType = detail?.types[0] || "normal";
  const typeColor = TYPE_COLORS[primaryType] || "#68A090";
  const bst = detail ? detail.stats.reduce((sum, s) => sum + s.value, 0) : 0;

  return (
    <AnimatePresence>
      {pokemonId !== null && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto"
          style={{ background: "rgba(0,0,0,0.75)", backdropFilter: "blur(8px)" }}
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.85, opacity: 0, y: 40 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.85, opacity: 0, y: 40 }}
            transition={{ type: "spring", stiffness: 280, damping: 24 }}
            className="relative w-full max-w-lg rounded-3xl overflow-hidden border border-white/10 my-auto"
            style={{ background: "#0f1b35", boxShadow: `0 32px 80px ${typeColor}44` }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* header */}
            <div
              className="relative h-52 flex items-center justify-center"
              style={{ background: `linear-gradient(135deg, ${typeColor}55 0%, #0f1b35 100%)` }}
            >
              <div className="absolute inset-0 opacity-20" style={{ backgroundImage: `radial-gradient(circle at 30% 50%, ${typeColor}, transparent 60%)` }} />
              {detail && (
                <motion.img
                  key={detail.id}
                  initial={{ scale: 0.6, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ type: "spring", stiffness: 260, damping: 20 }}
                  src={detail.artworkSprite}
                  alt={detail.name}
                  className="relative h-44 w-44 object-contain drop-shadow-2xl"
                />
              )}
              {loading && <div className="w-16 h-16 border-4 border-white/20 border-t-white rounded-full animate-spin" />}
              <button
                onClick={onClose}
                className="absolute top-4 right-4 w-8 h-8 rounded-full flex items-center justify-center"
                style={{ background: "rgba(0,0,0,0.4)" }}
              >
                <X size={16} className="text-white" />
              </button>
              {detail && (
                <span className="absolute top-4 left-4 text-sm font-mono text-white/50">
                  #{String(detail.id).padStart(4, "0")}
                </span>
              )}
            </div>

            {/* body */}
            <div className="p-6 space-y-5">
              {detail ? (
                <>
                  <div className="flex items-center justify-between">
                    <h2 className="capitalize text-white">{detail.name}</h2>
                    <div className="flex gap-2">
                      {detail.types.map((t) => (
                        <span key={t} className="px-3 py-1 rounded-full text-xs font-semibold capitalize text-white" style={{ background: TYPE_COLORS[t] || "#68A090" }}>
                          {t}
                        </span>
                      ))}
                    </div>
                  </div>

                  <p className="text-sm text-muted-foreground leading-relaxed">{detail.description}</p>

                  <div className="grid grid-cols-3 gap-3 text-center">
                    <div className="rounded-xl p-3" style={{ background: "rgba(255,255,255,0.05)" }}>
                      <p className="text-xs text-muted-foreground mb-1">Altura</p>
                      <p className="text-sm text-white font-semibold">{(detail.height / 10).toFixed(1)}m</p>
                    </div>
                    <div className="rounded-xl p-3" style={{ background: "rgba(255,255,255,0.05)" }}>
                      <p className="text-xs text-muted-foreground mb-1">Peso</p>
                      <p className="text-sm text-white font-semibold">{(detail.weight / 10).toFixed(1)}kg</p>
                    </div>
                    <div className="rounded-xl p-3" style={{ background: "rgba(255,255,255,0.05)" }}>
                      <p className="text-xs text-muted-foreground mb-1">Habilidade</p>
                      <p className="text-sm text-white font-semibold capitalize truncate">{detail.abilities[0]?.replace(/-/g, " ")}</p>
                    </div>
                  </div>

                  {/* Stats + BST */}
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-widest">Base Stats</h4>
                      <span className="text-xs font-mono px-2 py-0.5 rounded-full" style={{ background: `${typeColor}33`, color: typeColor }}>
                        BST {bst}
                      </span>
                    </div>
                    {detail.stats.map((stat) => (
                      <div key={stat.name} className="flex items-center gap-3">
                        <span className="w-16 text-xs font-mono text-muted-foreground text-right">{STAT_LABELS[stat.name] || stat.name}</span>
                        <span className="w-8 text-xs font-semibold text-white text-right">{stat.value}</span>
                        <div className="flex-1 h-2 rounded-full overflow-hidden" style={{ background: "rgba(255,255,255,0.1)" }}>
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${(stat.value / STAT_MAX) * 100}%` }}
                            transition={{ duration: 0.6, delay: 0.1 }}
                            className="h-full rounded-full"
                            style={{ background: typeColor }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* All abilities */}
                  {detail.abilities.length > 1 && (
                    <div>
                      <p className="text-xs text-muted-foreground uppercase tracking-widest mb-2">Todas as Habilidades</p>
                      <div className="flex flex-wrap gap-1.5">
                        {detail.abilities.map((a) => (
                          <span key={a} className="px-2.5 py-1 rounded-lg text-xs capitalize border border-white/10 text-muted-foreground" style={{ background: "rgba(255,255,255,0.05)" }}>
                            {a.replace(/-/g, " ")}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div className="h-48 flex items-center justify-center">
                  <p className="text-muted-foreground text-sm">Carregando...</p>
                </div>
              )}
            </div>

            {/* nav */}
            <div className="flex border-t border-white/10">
              <button onClick={onPrev} disabled={!hasPrev} className="flex-1 py-3 flex items-center justify-center gap-2 text-sm transition-colors hover:bg-white/5 disabled:opacity-30 disabled:cursor-not-allowed text-muted-foreground hover:text-white">
                <ChevronLeft size={16} /> Anterior
              </button>
              <div className="w-px bg-white/10" />
              <button onClick={onNext} disabled={!hasNext} className="flex-1 py-3 flex items-center justify-center gap-2 text-sm transition-colors hover:bg-white/5 disabled:opacity-30 disabled:cursor-not-allowed text-muted-foreground hover:text-white">
                Próximo <ChevronRight size={16} />
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
