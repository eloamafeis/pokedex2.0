import { motion } from "motion/react";

const TYPE_COLORS: Record<string, string> = {
  normal: "#A8A878",
  fire: "#F08030",
  water: "#6890F0",
  electric: "#F8D030",
  grass: "#78C850",
  ice: "#98D8D8",
  fighting: "#C03028",
  poison: "#A040A0",
  ground: "#E0C068",
  flying: "#A890F0",
  psychic: "#F85888",
  bug: "#A8B820",
  rock: "#B8A038",
  ghost: "#705898",
  dragon: "#7038F8",
  dark: "#705848",
  steel: "#B8B8D0",
  fairy: "#EE99AC",
};

interface PokemonCardProps {
  id: number;
  name: string;
  types: string[];
  sprite: string;
  onClick: () => void;
}

export function PokemonCard({ id, name, types, sprite, onClick }: PokemonCardProps) {
  const primaryType = types[0];
  const typeColor = TYPE_COLORS[primaryType] || "#68A090";

  return (
    <motion.div
      whileHover={{ scale: 1.04, y: -4 }}
      whileTap={{ scale: 0.97 }}
      transition={{ type: "spring", stiffness: 300, damping: 20 }}
      onClick={onClick}
      className="relative cursor-pointer rounded-2xl overflow-hidden border border-white/10 bg-card"
      style={{ boxShadow: `0 4px 24px ${typeColor}22` }}
    >
      <div
        className="absolute inset-0 opacity-10"
        style={{ background: `radial-gradient(circle at 70% 30%, ${typeColor}, transparent 70%)` }}
      />
      <div className="relative p-4 flex flex-col items-center gap-2">
        <span className="self-start text-xs text-muted-foreground font-mono">
          #{String(id).padStart(3, "0")}
        </span>
        <div className="relative w-24 h-24">
          <div
            className="absolute inset-0 rounded-full opacity-20 blur-xl"
            style={{ background: typeColor }}
          />
          <img
            src={sprite}
            alt={name}
            className="relative w-full h-full object-contain drop-shadow-lg"
            loading="lazy"
          />
        </div>
        <h3 className="capitalize mt-1 text-card-foreground tracking-wide">
          {name}
        </h3>
        <div className="flex gap-1.5 flex-wrap justify-center">
          {types.map((type) => (
            <span
              key={type}
              className="px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize text-white"
              style={{ background: TYPE_COLORS[type] || "#68A090" }}
            >
              {type}
            </span>
          ))}
        </div>
      </div>
    </motion.div>
  );
}

export { TYPE_COLORS };
