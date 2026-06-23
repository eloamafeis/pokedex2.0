import { useState, useEffect, useRef, useMemo } from "react";
import { Search, X, Loader2, Zap, ChevronDown, ChevronUp, Hash } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { PokemonCard, TYPE_COLORS } from "./components/PokemonCard";
import { PokemonModal } from "./components/PokemonModal";

interface StatBlock {
  hp: number;
  attack: number;
  defense: number;
  specialAttack: number;
  specialDefense: number;
  speed: number;
}

interface PokemonListItem {
  id: number;
  name: string;
  types: string[];
  sprite: string;
  generation: number; // 0 = special form (id > 1025)
  isLegendary: boolean;
  isMythical: boolean;
  isBaby: boolean;
  formType: "mega" | "gmax" | "alolan" | "galarian" | "hisuian" | "paldean" | "base";
  abilities: string[];
  stats: StatBlock;
  bst: number;
}

const TYPE_LIST = Object.keys(TYPE_COLORS);
const BATCH_SIZE = 30;
const SPECIAL_FORM_THRESHOLD = 1025;

const GENERATIONS = [1, 2, 3, 4, 5, 6, 7, 8, 9];
const GEN_LABELS: Record<number, string> = {
  1: "Gen I", 2: "Gen II", 3: "Gen III", 4: "Gen IV",
  5: "Gen V", 6: "Gen VI", 7: "Gen VII", 8: "Gen VIII", 9: "Gen IX",
};

type CategoryFilter = "legendary" | "mythical" | "baby" | "mega" | "gmax" | "alolan" | "galarian" | "hisuian" | "paldean" | "special";
const CATEGORIES: { key: CategoryFilter; label: string; color: string }[] = [
  { key: "legendary", label: "Lendário",    color: "#F8D030" },
  { key: "mythical",  label: "Mítico",      color: "#F85888" },
  { key: "baby",      label: "Baby",        color: "#98D8D8" },
  { key: "mega",      label: "Mega",        color: "#7038F8" },
  { key: "gmax",      label: "Gigantamax",  color: "#F08030" },
  { key: "alolan",    label: "Alolan",      color: "#6890F0" },
  { key: "galarian",  label: "Galarian",    color: "#78C850" },
  { key: "hisuian",   label: "Hisuian",     color: "#B8A038" },
  { key: "paldean",   label: "Paldean",     color: "#C03028" },
  { key: "special",   label: "Formas Esp.", color: "#A8A878" },
];

const STAT_KEYS: { key: keyof StatBlock; label: string; color: string }[] = [
  { key: "hp",             label: "HP",     color: "#e63946" },
  { key: "attack",         label: "ATK",    color: "#F08030" },
  { key: "defense",        label: "DEF",    color: "#6890F0" },
  { key: "specialAttack",  label: "SP.ATK", color: "#F85888" },
  { key: "specialDefense", label: "SP.DEF", color: "#78C850" },
  { key: "speed",          label: "SPD",    color: "#F8D030" },
];

function detectFormType(name: string): PokemonListItem["formType"] {
  if (/-mega/.test(name))  return "mega";
  if (/-gmax/.test(name))  return "gmax";
  if (/-alola/.test(name)) return "alolan";
  if (/-galar/.test(name)) return "galarian";
  if (/-hisui/.test(name)) return "hisuian";
  if (/-paldea/.test(name)) return "paldean";
  return "base";
}

function genFromId(id: number): number {
  if (id > SPECIAL_FORM_THRESHOLD) return 0; // special forms
  if (id <= 151)  return 1;
  if (id <= 251)  return 2;
  if (id <= 386)  return 3;
  if (id <= 493)  return 4;
  if (id <= 649)  return 5;
  if (id <= 721)  return 6;
  if (id <= 809)  return 7;
  if (id <= 905)  return 8;
  return 9;
}

function FilterChip({ active, label, color, onClick, disabled = false }: {
  active: boolean; label: string; color: string; onClick: () => void; disabled?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className="px-3 py-1 rounded-full text-xs font-semibold border transition-all"
      style={{
        background: active ? color : "rgba(255,255,255,0.06)",
        borderColor: active ? color : "rgba(255,255,255,0.1)",
        color: "#fff",
        opacity: disabled ? 0.3 : 1,
        cursor: disabled ? "not-allowed" : "pointer",
        outline: active ? `2px solid ${color}` : "none",
        outlineOffset: "2px",
      }}
    >
      {label}
    </button>
  );
}

function StatCard({ label, value, onChange, color }: {
  label: string; value: number; onChange: (v: number) => void; color: string;
}) {
  return (
    <div
      className="rounded-xl p-3 flex flex-col gap-2 border border-white/5"
      style={{ background: "rgba(255,255,255,0.04)" }}
    >
      <div className="flex items-center justify-between">
        <span className="text-xs font-mono font-semibold" style={{ color }}>{label}</span>
        <input
          type="number"
          min={0}
          max={500}
          value={value}
          onChange={(e) => onChange(Math.min(500, Math.max(0, Number(e.target.value))))}
          className="w-14 text-xs text-center rounded-lg border border-white/10 text-white outline-none focus:border-white/30 transition-colors"
          style={{ background: "rgba(255,255,255,0.06)" }}
        />
      </div>
      <div className="relative h-1.5 rounded-full overflow-hidden" style={{ background: "rgba(255,255,255,0.1)" }}>
        <div
          className="absolute left-0 top-0 h-full rounded-full transition-all"
          style={{ width: `${(value / 500) * 100}%`, background: color }}
        />
      </div>
      <input
        type="range"
        min={0}
        max={500}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full h-1 appearance-none cursor-pointer rounded-full"
        style={{ accentColor: color }}
      />
    </div>
  );
}

// Searchable ability combobox
function AbilitySelect({ abilities, value, onChange }: {
  abilities: string[]; value: string; onChange: (v: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const ref = useRef<HTMLDivElement>(null);

  const filtered = useMemo(() =>
    abilities.filter((a) => a.replace(/-/g, " ").includes(query.toLowerCase())).slice(0, 80),
    [abilities, query]
  );

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between px-3 py-2 rounded-xl border border-white/10 text-sm transition-colors hover:border-white/30"
        style={{ background: "rgba(255,255,255,0.06)", color: value ? "#fff" : "#717182" }}
      >
        <span className="capitalize truncate">{value ? value.replace(/-/g, " ") : "Selecionar habilidade…"}</span>
        <div className="flex items-center gap-1 flex-shrink-0">
          {value && (
            <span
              onClick={(e) => { e.stopPropagation(); onChange(""); }}
              className="hover:text-white text-muted-foreground"
            >
              <X size={12} />
            </span>
          )}
          {open ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </div>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.12 }}
            className="absolute left-0 right-0 top-full mt-1 z-50 rounded-xl border border-white/10 overflow-hidden shadow-2xl"
            style={{ background: "#0f1b35" }}
          >
            <div className="p-2 border-b border-white/10">
              <div className="relative">
                <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
                <input
                  autoFocus
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Pesquisar habilidade..."
                  className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-white/10 text-xs text-white placeholder:text-muted-foreground outline-none focus:border-primary/60"
                  style={{ background: "rgba(255,255,255,0.06)" }}
                />
              </div>
            </div>
            <div className="max-h-52 overflow-y-auto">
              {filtered.length === 0 ? (
                <p className="text-xs text-muted-foreground text-center py-4">Nenhuma habilidade encontrada</p>
              ) : (
                filtered.map((a) => (
                  <button
                    key={a}
                    onClick={() => { onChange(a); setOpen(false); setQuery(""); }}
                    className="w-full text-left px-3 py-2 text-sm capitalize transition-colors hover:bg-white/10"
                    style={{ color: value === a ? "#e63946" : "#f0f0f5" }}
                  >
                    {a.replace(/-/g, " ")}
                  </button>
                ))
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

const DEFAULT_STAT_FILTER: StatBlock = { hp: 0, attack: 0, defense: 0, specialAttack: 0, specialDefense: 0, speed: 0 };

export default function App() {
  const [allPokemon, setAllPokemon] = useState<PokemonListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadedCount, setLoadedCount] = useState(0);
  const [total, setTotal] = useState(0);

  // filters
  const [nameSearch, setNameSearch] = useState("");
  const [numberSearch, setNumberSearch] = useState("");
  const [selectedAbility, setSelectedAbility] = useState("");
  const [selectedTypes, setSelectedTypes] = useState<string[]>([]);
  const [selectedGens, setSelectedGens] = useState<number[]>([]);
  const [selectedCategories, setSelectedCategories] = useState<CategoryFilter[]>([]);
  const [statMin, setStatMin] = useState<StatBlock>({ ...DEFAULT_STAT_FILTER });
  const [filtersOpen, setFiltersOpen] = useState(false);

  const [selectedId, setSelectedId] = useState<number | null>(null);

  // accumulated ability list from loaded pokemon
  const allAbilities = useMemo(() => {
    const set = new Set<string>();
    allPokemon.forEach((p) => p.abilities.forEach((a) => set.add(a)));
    return Array.from(set).sort();
  }, [allPokemon]);

  useEffect(() => {
    let cancelled = false;

    const fetchAll = async () => {
      setLoading(true);
      const listRes = await fetch("https://pokeapi.co/api/v2/pokemon?limit=100000&offset=0");
      const listData = await listRes.json();
      const entries: { name: string; url: string }[] = listData.results;
      if (!cancelled) setTotal(entries.length);

      const results: PokemonListItem[] = [];

      for (let i = 0; i < entries.length; i += BATCH_SIZE) {
        if (cancelled) return;
        const batch = entries.slice(i, i + BATCH_SIZE);

        const batchResults = await Promise.allSettled(
          batch.map(async (entry) => {
            const r = await fetch(entry.url);
            const d = await r.json();

            const formType = detectFormType(d.name);
            const isSpecialForm = d.id > SPECIAL_FORM_THRESHOLD;

            let isLegendary = false;
            let isMythical = false;
            let isBaby = false;
            let generation = isSpecialForm ? 0 : genFromId(d.id);

            // Only fetch species for non-special-forms to save calls
            if (!isSpecialForm && d.species?.url) {
              try {
                const sr = await fetch(d.species.url);
                const sd = await sr.json();
                isLegendary = sd.is_legendary ?? false;
                isMythical  = sd.is_mythical  ?? false;
                isBaby      = sd.is_baby       ?? false;
                const genName: string = sd.generation?.name ?? "";
                const genNum = parseInt(genName.replace("generation-", ""), 10);
                if (!isNaN(genNum)) generation = genNum;
              } catch { /* keep defaults */ }
            }

            const rawStats: Record<string, number> = {};
            for (const s of d.stats) rawStats[s.stat.name] = s.base_stat;

            const stats: StatBlock = {
              hp:             rawStats["hp"] ?? 0,
              attack:         rawStats["attack"] ?? 0,
              defense:        rawStats["defense"] ?? 0,
              specialAttack:  rawStats["special-attack"] ?? 0,
              specialDefense: rawStats["special-defense"] ?? 0,
              speed:          rawStats["speed"] ?? 0,
            };

            return {
              id: d.id,
              name: d.name,
              types: d.types.map((t: any) => t.type.name),
              sprite: d.sprites.other?.["official-artwork"]?.front_default || d.sprites.front_default,
              generation,
              isLegendary,
              isMythical,
              isBaby,
              formType,
              abilities: d.abilities.map((a: any) => a.ability.name as string),
              stats,
              bst: Object.values(stats).reduce((s, v) => s + v, 0),
            } as PokemonListItem;
          })
        );

        const successful = batchResults
          .filter((r): r is PromiseFulfilledResult<PokemonListItem> => r.status === "fulfilled")
          .map((r) => r.value);

        results.push(...successful);
        if (!cancelled) {
          const sorted = [...results].sort((a, b) => a.id - b.id);
          setAllPokemon(sorted);
          setLoadedCount(sorted.length);
        }
      }
      if (!cancelled) setLoading(false);
    };

    fetchAll();
    return () => { cancelled = true; };
  }, []);

  const toggleType = (type: string) =>
    setSelectedTypes((prev) => {
      if (prev.includes(type)) return prev.filter((t) => t !== type);
      if (prev.length >= 2) return [prev[1], type];
      return [...prev, type];
    });

  const toggleGen = (gen: number) =>
    setSelectedGens((prev) => prev.includes(gen) ? prev.filter((g) => g !== gen) : [...prev, gen]);

  const toggleCategory = (cat: CategoryFilter) =>
    setSelectedCategories((prev) => prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]);

  const statFilterActive = Object.values(statMin).some((v) => v > 0);

  const clearAll = () => {
    setNameSearch(""); setNumberSearch(""); setSelectedAbility("");
    setSelectedTypes([]); setSelectedGens([]); setSelectedCategories([]);
    setStatMin({ ...DEFAULT_STAT_FILTER });
  };

  const hasActiveFilters = nameSearch || numberSearch || selectedAbility ||
    selectedTypes.length > 0 || selectedGens.length > 0 || selectedCategories.length > 0 || statFilterActive;

  const activeFilterCount = [
    selectedTypes.length > 0, selectedGens.length > 0,
    selectedCategories.length > 0, !!selectedAbility, statFilterActive,
  ].filter(Boolean).length;

  const filtered = useMemo(() => allPokemon.filter((p) => {
    if (nameSearch && !p.name.includes(nameSearch.toLowerCase().trim())) return false;
    if (numberSearch) {
      const n = parseInt(numberSearch, 10);
      if (!isNaN(n) && p.id !== n) return false;
    }
    if (selectedAbility && !p.abilities.includes(selectedAbility)) return false;
    if (selectedTypes.length > 0 && !selectedTypes.every((t) => p.types.includes(t))) return false;
    if (selectedGens.length > 0 && !selectedGens.includes(p.generation)) return false;
    if (selectedCategories.length > 0) {
      const passes = selectedCategories.every((cat) => {
        if (cat === "legendary") return p.isLegendary;
        if (cat === "mythical")  return p.isMythical;
        if (cat === "baby")      return p.isBaby;
        if (cat === "special")   return p.id > SPECIAL_FORM_THRESHOLD;
        return p.formType === cat;
      });
      if (!passes) return false;
    }
    if (statFilterActive) {
      for (const key of Object.keys(statMin) as (keyof StatBlock)[]) {
        if (p.stats[key] < statMin[key]) return false;
      }
    }
    return true;
  }), [allPokemon, nameSearch, numberSearch, selectedAbility, selectedTypes, selectedGens, selectedCategories, statMin, statFilterActive]);

  const currentIndex = filtered.findIndex((p) => p.id === selectedId);

  return (
    <div className="min-h-screen bg-background text-foreground" style={{ fontFamily: "'Inter', system-ui, sans-serif" }}>
      {/* MARKER-MAKE-KIT-INVOKED */}

      <header
        className="sticky top-0 z-40 border-b border-white/10"
        style={{ background: "rgba(26,26,46,0.92)", backdropFilter: "blur(16px)" }}
      >
        <div className="max-w-7xl mx-auto px-4 py-4 space-y-3">

          {/* Top row */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
            <div className="flex items-center gap-3 flex-shrink-0">
              <div className="w-9 h-9 rounded-full border-[3px] border-white flex items-center justify-center shadow-lg" style={{ background: "#e63946" }}>
                <div className="w-2.5 h-2.5 rounded-full bg-white" />
              </div>
              <div>
                <h1 className="text-white tracking-tight leading-none">Pokédex</h1>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {loading ? `Carregando ${loadedCount}${total ? `/${total}` : ""}…` : `${total} Pokémon`}
                </p>
              </div>
            </div>

            {/* Name search */}
            <div className="relative flex-1 w-full min-w-0">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
              <input
                value={nameSearch}
                onChange={(e) => setNameSearch(e.target.value)}
                placeholder="Buscar por nome…"
                className="w-full pl-9 pr-9 py-2.5 rounded-xl border border-white/10 text-sm text-white placeholder:text-muted-foreground outline-none focus:border-primary/60 transition-colors"
                style={{ background: "rgba(255,255,255,0.06)" }}
              />
              {nameSearch && (
                <button onClick={() => setNameSearch("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-white">
                  <X size={14} />
                </button>
              )}
            </div>

            {/* Number search */}
            <div className="relative w-36 flex-shrink-0">
              <Hash size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
              <input
                type="number"
                min={1}
                value={numberSearch}
                onChange={(e) => setNumberSearch(e.target.value)}
                placeholder="Nº do Pokémon"
                className="w-full pl-8 pr-3 py-2.5 rounded-xl border border-white/10 text-sm text-white placeholder:text-muted-foreground outline-none focus:border-primary/60 transition-colors"
                style={{ background: "rgba(255,255,255,0.06)" }}
              />
            </div>

            {/* Filters toggle */}
            <button
              onClick={() => setFiltersOpen((v) => !v)}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-white/10 text-sm text-white transition-colors hover:bg-white/10 flex-shrink-0"
              style={{ background: filtersOpen ? "rgba(255,255,255,0.1)" : "rgba(255,255,255,0.06)" }}
            >
              Filtros
              {activeFilterCount > 0 && (
                <span className="w-4 h-4 rounded-full text-xs flex items-center justify-center font-bold" style={{ background: "#e63946" }}>
                  {activeFilterCount}
                </span>
              )}
              {filtersOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </button>
          </div>

          {/* Filter panels */}
          <AnimatePresence>
            {filtersOpen && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden"
              >
                <div
                  className="rounded-2xl border border-white/10 overflow-hidden mb-2"
                  style={{ background: "rgba(15,27,53,0.8)" }}
                >
                  {/* Row 1: Habilidade + Tipos side by side */}
                  <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-white/10">

                    {/* Habilidade */}
                    <div className="p-4 space-y-2">
                      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-widest">Habilidade</p>
                      <AbilitySelect abilities={allAbilities} value={selectedAbility} onChange={setSelectedAbility} />
                    </div>

                    {/* Tipos */}
                    <div className="p-4 space-y-2">
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-widest">
                          Tipos {selectedTypes.length > 0 && <span className="text-primary normal-case">({selectedTypes.length}/2)</span>}
                        </p>
                        {selectedTypes.length > 0 && (
                          <button onClick={() => setSelectedTypes([])} className="flex items-center gap-1 text-xs text-muted-foreground hover:text-white">
                            <X size={10} /> Limpar
                          </button>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {TYPE_LIST.map((type) => {
                          const active = selectedTypes.includes(type);
                          const disabled = !active && selectedTypes.length >= 2;
                          return <FilterChip key={type} active={active} label={type} color={TYPE_COLORS[type]} onClick={() => toggleType(type)} disabled={disabled} />;
                        })}
                      </div>
                    </div>
                  </div>

                  <div className="h-px bg-white/10" />

                  {/* Row 2: Geração + Categoria side by side */}
                  <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-white/10">

                    {/* Geração */}
                    <div className="p-4 space-y-2">
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-widest">Geração</p>
                        {selectedGens.length > 0 && (
                          <button onClick={() => setSelectedGens([])} className="flex items-center gap-1 text-xs text-muted-foreground hover:text-white">
                            <X size={10} /> Limpar
                          </button>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {GENERATIONS.map((gen) => (
                          <FilterChip key={gen} active={selectedGens.includes(gen)} label={GEN_LABELS[gen]} color="#6890F0" onClick={() => toggleGen(gen)} />
                        ))}
                      </div>
                    </div>

                    {/* Categoria */}
                    <div className="p-4 space-y-2">
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-widest">Categoria</p>
                        {selectedCategories.length > 0 && (
                          <button onClick={() => setSelectedCategories([])} className="flex items-center gap-1 text-xs text-muted-foreground hover:text-white">
                            <X size={10} /> Limpar
                          </button>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {CATEGORIES.map((cat) => (
                          <FilterChip key={cat.key} active={selectedCategories.includes(cat.key)} label={cat.label} color={cat.color} onClick={() => toggleCategory(cat.key)} />
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="h-px bg-white/10" />

                  {/* Row 3: Stats mínimas em grid 3×2 */}
                  <div className="p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-widest">Stats Mínimas</p>
                      {statFilterActive && (
                        <button onClick={() => setStatMin({ ...DEFAULT_STAT_FILTER })} className="flex items-center gap-1 text-xs text-muted-foreground hover:text-white">
                          <X size={10} /> Limpar
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                      {STAT_KEYS.map(({ key, label, color }) => (
                        <StatCard
                          key={key}
                          label={label}
                          color={color}
                          value={statMin[key]}
                          onChange={(v) => setStatMin((prev) => ({ ...prev, [key]: v }))}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Footer */}
                  {hasActiveFilters && (
                    <div className="px-4 pb-3 border-t border-white/10 pt-3">
                      <button onClick={clearAll} className="text-xs text-primary hover:text-red-400 transition-colors flex items-center gap-1">
                        <X size={11} /> Limpar todos os filtros
                      </button>
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        {loading && allPokemon.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-40 gap-4">
            <Loader2 size={40} className="animate-spin text-primary" />
            <p className="text-muted-foreground text-sm">Carregando Pokédex...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-40 gap-3">
            <Zap size={40} className="text-muted-foreground" />
            <p className="text-muted-foreground">Nenhum Pokémon encontrado com esses filtros.</p>
            <button onClick={clearAll} className="text-sm text-primary hover:underline">Limpar filtros</button>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between mb-5">
              <p className="text-xs text-muted-foreground">
                {filtered.length} Pokémon encontrado{filtered.length !== 1 ? "s" : ""}
              </p>
              {loading && (
                <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Loader2 size={12} className="animate-spin" />
                  {loadedCount}{total ? `/${total}` : ""}
                </span>
              )}
            </div>

            <motion.div layout className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
              <AnimatePresence>
                {filtered.map((p) => (
                  <motion.div
                    key={p.id}
                    layout
                    initial={{ opacity: 0, scale: 0.88 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.88 }}
                    transition={{ duration: 0.18 }}
                  >
                    <PokemonCard id={p.id} name={p.name} types={p.types} sprite={p.sprite} onClick={() => setSelectedId(p.id)} />
                  </motion.div>
                ))}
              </AnimatePresence>
            </motion.div>
          </>
        )}
      </main>

      <PokemonModal
        pokemonId={selectedId}
        onClose={() => setSelectedId(null)}
        onPrev={() => currentIndex > 0 && setSelectedId(filtered[currentIndex - 1].id)}
        onNext={() => currentIndex < filtered.length - 1 && setSelectedId(filtered[currentIndex + 1].id)}
        hasPrev={currentIndex > 0}
        hasNext={currentIndex < filtered.length - 1}
      />
    </div>
  );
}
