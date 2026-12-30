import React, { useState, useEffect, useMemo } from "react";
import { ArrowRight, Check, Search, PencilLine } from "lucide-react";
import { useStudy } from "../../../context/StudyContext";
import {
  fetchPublishedEditaisFromServer,
  PublishedEditalSnapshot,
} from "../../../lib/serverCatalogService";
import { ChoiceCard, Panel, StepHeading, inputClass } from "../ui";

interface Step3SpecificGoalProps {
  knowsSpecificGoal?: boolean;
  organ?: string;
  cargo?: string;
  banca?: string;
  selectedEditalId?: string;
  selectedCargoId?: string;
  onChangeGoalKnown: (known: boolean) => void;
  onChangeOrgan: (organ: string) => void;
  onChangeCargo: (cargo: string) => void;
  onChangeBanca: (banca: string) => void;
  onChangeCatalogSelection: (editalId: string | undefined, cargoId: string | undefined) => void;
  onNext: () => void;
}

interface CatalogGroup {
  key: string;
  institution: string;
  logoUrl?: string | null;
  entries: { edital: PublishedEditalSnapshot; cargoId?: string; cargoName: string; meta: string }[];
}

const normalize = (v: string) =>
  (v || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

export const Step3SpecificGoal: React.FC<Step3SpecificGoalProps> = ({
  knowsSpecificGoal,
  organ = "",
  cargo = "",
  banca = "",
  selectedEditalId,
  selectedCargoId,
  onChangeGoalKnown,
  onChangeOrgan,
  onChangeCargo,
  onChangeBanca,
  onChangeCatalogSelection,
  onNext,
}) => {
  const { catalogEditais, isLoadingCatalog } = useStudy();
  const [serverEditais, setServerEditais] = useState<PublishedEditalSnapshot[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [showManual, setShowManual] = useState(false);

  // Snapshot completa (cargos + disciplinas) do banco do servidor
  useEffect(() => {
    let isMounted = true;
    fetchPublishedEditaisFromServer().then((list) => {
      if (isMounted) setServerEditais(list);
    });
    return () => {
      isMounted = false;
    };
  }, []);

  // Agrupa por órgão: um card por instituição, com todos os cargos listados
  const catalogGroups = useMemo<CatalogGroup[]>(() => {
    // Fonte preferencial: snapshot do servidor (tem cargos embutidos).
    // Editais que só existem no catálogo Firestore entram como fallback.
    const seenIds = new Set(serverEditais.map((e) => e.id));
    const fallback = catalogEditais
      .filter((e) => !seenIds.has(e.id))
      .map((e) => ({ ...e }) as PublishedEditalSnapshot);

    const all = [...serverEditais, ...fallback].filter(
      (e) => (e.status || "published") === "published"
    );

    const groups = new Map<string, CatalogGroup>();
    for (const ed of all) {
      const institution = ed.institution || ed.title;
      const key = normalize(institution);
      if (!key) continue;
      if (!groups.has(key)) {
        groups.set(key, {
          key,
          institution,
          logoUrl: ed.logoDataUrl || ed.logoUrl || null,
          entries: [],
        });
      }
      const group = groups.get(key)!;
      if (!group.logoUrl && (ed.logoDataUrl || ed.logoUrl)) {
        group.logoUrl = ed.logoDataUrl || ed.logoUrl;
      }

      const meta = `Ed. ${ed.editalNumber || "01"}/${ed.year} • ${ed.board || "Banca a definir"}`;
      if (ed.cargos && ed.cargos.length > 0) {
        for (const c of ed.cargos) {
          group.entries.push({ edital: ed, cargoId: c.id, cargoName: c.name, meta });
        }
      } else {
        group.entries.push({
          edital: ed,
          cargoName: ed.cargoPretendido || "Edital completo",
          meta,
        });
      }
    }

    return Array.from(groups.values()).sort((a, b) =>
      a.institution.localeCompare(b.institution)
    );
  }, [serverEditais, catalogEditais]);

  const filteredGroups = useMemo<CatalogGroup[]>(() => {
    const q = normalize(searchQuery.trim());
    if (!q) return catalogGroups;
    return catalogGroups
      .map((g) => {
        const instMatch = normalize(g.institution).includes(q);
        const entries = instMatch
          ? g.entries
          : g.entries.filter((e) => normalize(e.cargoName).includes(q));
        return entries.length > 0 ? { ...g, entries } : null;
      })
      .filter(Boolean) as CatalogGroup[];
  }, [catalogGroups, searchQuery]);

  const handleSelectCargo = (
    group: CatalogGroup,
    entry: { edital: PublishedEditalSnapshot; cargoId?: string; cargoName: string }
  ) => {
    onChangeOrgan(group.institution);
    onChangeCargo(entry.cargoName);
    if (entry.edital.board) onChangeBanca(entry.edital.board);
    onChangeCatalogSelection(entry.edital.id, entry.cargoId);
    onNext();
  };

  return (
    <div id="step-3-specific-goal" className="w-full">
      <StepHeading
        title="Qual concurso e cargo?"
        subtitle="Com o edital, já trazemos todas as disciplinas cobradas para o seu cargo."
      />

      {/* Escolha: já sei / ainda estou decidindo */}
      <div className="grid grid-cols-2 gap-2.5">
        <ChoiceCard
          id="btn-goal-yes"
          selected={knowsSpecificGoal === true}
          onClick={() => onChangeGoalKnown(true)}
          label="Sim, já sei"
        />
        <ChoiceCard
          id="btn-goal-deciding"
          selected={knowsSpecificGoal === false}
          onClick={() => onChangeGoalKnown(false)}
          label="Ainda estou decidindo"
        />
      </div>

      {/* Catálogo — somente quando o concurso já é conhecido */}
      {knowsSpecificGoal === true && (
        <div className="mt-3 space-y-2.5">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
            <input
              id="input-catalog-search"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Busque pelo órgão, sigla ou cargo"
              className={`${inputClass} pl-9`}
            />
          </div>

          {/* Atalhos para quem não encontra o edital */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-onb-strong-border bg-onb-strong px-3.5 py-2.5">
            <span className="text-[11px] text-onb-strong-fg/60">Não sei por onde começar?</span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                id="btn-manual-disciplines"
                onClick={() => setShowManual((v) => !v)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#101828] transition-opacity hover:opacity-90"
              >
                <PencilLine className="h-3 w-3" />
                <span>Montar com as minhas disciplinas</span>
              </button>
              <button
                type="button"
                id="btn-manual-plan"
                onClick={() => setShowManual(true)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-brand px-2.5 py-1.5 text-[11px] font-semibold text-brand transition-colors hover:bg-brand/10"
              >
                <span>Criar planejamento personalizado</span>
              </button>
            </div>
          </div>

          {/* Dados manuais (órgão, cargo e banca) */}
          {showManual && (
            <Panel className="space-y-3 p-3.5">
              <div>
                <label
                  htmlFor="input-onboarding-organ"
                  className="mb-1.5 block text-[10px] font-semibold uppercase tracking-wider text-muted"
                >
                  Órgão / Concurso
                </label>
                <input
                  id="input-onboarding-organ"
                  type="text"
                  value={organ}
                  onChange={(e) => {
                    onChangeOrgan(e.target.value);
                    if (e.target.value) onChangeCatalogSelection(undefined, undefined);
                  }}
                  placeholder="Ex: Órgão ou instituição desejada..."
                  className={inputClass}
                  autoFocus
                />
              </div>

              <div>
                <label
                  htmlFor="input-onboarding-cargo"
                  className="mb-1.5 block text-[10px] font-semibold uppercase tracking-wider text-muted"
                >
                  Cargo
                </label>
                <input
                  id="input-onboarding-cargo"
                  type="text"
                  value={cargo}
                  onChange={(e) => onChangeCargo(e.target.value)}
                  placeholder="Ex: Cargo ou função pretendida..."
                  className={inputClass}
                />
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label
                    htmlFor="input-onboarding-banca"
                    className="text-[10px] font-semibold uppercase tracking-wider text-muted"
                  >
                    Banca
                  </label>
                  <span className="text-[10px] text-muted">Opcional</span>
                </div>
                <input
                  id="input-onboarding-banca"
                  type="text"
                  value={banca}
                  onChange={(e) => onChangeBanca(e.target.value)}
                  placeholder="Ex: Cebraspe, FGV, FCC, Vunesp, etc."
                  className={inputClass}
                />
              </div>
            </Panel>
          )}

          {/* Lista de concursos do catálogo */}
          <div className="max-h-[360px] space-y-2.5 overflow-y-auto pr-1">
            {isLoadingCatalog && serverEditais.length === 0 && catalogEditais.length === 0 ? (
              <Panel className="p-5 text-center text-xs text-muted">
                Carregando catálogo de editais...
              </Panel>
            ) : filteredGroups.length === 0 ? (
              <Panel className="p-5 text-center">
                <p className="text-xs font-semibold text-body">
                  Nenhum edital encontrado{searchQuery ? ` para "${searchQuery}"` : ""}.
                </p>
                <p className="mt-1 text-[11px] text-muted">
                  Você pode montar o plano com as suas disciplinas.
                </p>
              </Panel>
            ) : (
              filteredGroups.map((group) => (
                <Panel key={group.key} className="p-3.5">
                  {/* Órgão: logo + nome */}
                  <div className="flex items-center gap-2.5">
                    {group.logoUrl ? (
                      <img
                        src={group.logoUrl}
                        alt={group.institution}
                        className="h-7 w-7 shrink-0 rounded-md border border-line object-contain bg-surface-input"
                        draggable={false}
                      />
                    ) : (
                      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-brand bg-brand-soft">
                        <span className="text-[11px] font-black text-brand">
                          {group.institution.charAt(0).toUpperCase()}
                        </span>
                      </div>
                    )}
                    <div className="min-w-0">
                      <h3 className="truncate text-xs font-bold text-body">{group.institution}</h3>
                      <p className="text-[10px] text-muted">
                        {group.entries.length}{" "}
                        {group.entries.length === 1 ? "cargo disponível" : "cargos disponíveis"}
                      </p>
                    </div>
                  </div>

                  {/* Cargos */}
                  <div className="mt-1.5 divide-y divide-divider">
                    {group.entries.map((entry, idx) => {
                      const isSelected =
                        entry.edital.id === selectedEditalId &&
                        (entry.cargoId ? entry.cargoId === selectedCargoId : true);
                      return (
                        <button
                          key={`${entry.edital.id}-${idx}`}
                          type="button"
                          aria-pressed={isSelected}
                          onClick={() => handleSelectCargo(group, entry)}
                          className="group flex w-full cursor-pointer items-center justify-between gap-2 py-2 text-left transition-colors"
                        >
                          <span className="min-w-0">
                            <span className="block truncate text-xs font-semibold text-body group-hover:text-brand">
                              {entry.cargoName}
                            </span>
                            <span className="block truncate text-[10px] text-muted">
                              {entry.meta}
                            </span>
                          </span>
                          {isSelected ? (
                            <Check className="h-3.5 w-3.5 shrink-0 text-brand" />
                          ) : (
                            <ArrowRight className="h-3.5 w-3.5 shrink-0 text-muted transition-colors group-hover:text-brand" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </Panel>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
