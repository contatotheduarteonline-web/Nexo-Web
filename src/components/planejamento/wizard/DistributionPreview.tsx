import React from "react";
import { PASTEL_COLORS, formatDurationRef } from "../planShared";

export interface DistributionRow {
  disciplineId: string;
  name: string;
  index: number;
  minutes: number;
  percentage: number;
}

interface DistributionPreviewProps {
  rows: DistributionRow[];
  weeklyMinutes: number;
  /** Texto de apoio no rodapé da caixa. */
  note?: string;
}

/**
 * Caixa "Divisão do seu tempo": barra empilhada + tempo e percentual por
 * disciplina, exatamente como no modelo de referência.
 */
export const DistributionPreview: React.FC<DistributionPreviewProps> = ({
  rows,
  weeklyMinutes,
  note = "Atualiza enquanto você ajusta. Dá para mudar tudo depois.",
}) => {
  const sorted = [...rows].filter((row) => row.minutes > 0).sort((a, b) => b.minutes - a.minutes);
  const total = sorted.reduce((acc, row) => acc + row.minutes, 0);

  return (
    <div className="rounded-2xl border border-line bg-surface p-4">
      <div className="flex items-center justify-between">
        <h4 className="text-xs font-bold text-heading">Divisão do seu tempo</h4>
        <span className="num-condensed text-xs font-semibold text-muted">
          {formatDurationRef(weeklyMinutes)}/sem
        </span>
      </div>

      {total === 0 ? (
        <p className="mt-3 text-xs text-muted">
          Defina as horas da sua semana na etapa Rotina para ver a divisão do tempo.
        </p>
      ) : (
        <>
          <div className="mt-3 flex h-2.5 w-full overflow-hidden rounded-full bg-surface-input">
            {sorted.map((row) => (
              <span
                key={row.disciplineId}
                style={{
                  width: `${(row.minutes / total) * 100}%`,
                  backgroundColor: PASTEL_COLORS[row.index % PASTEL_COLORS.length],
                }}
                className="h-full"
                title={`${row.name} · ${formatDurationRef(row.minutes)}`}
              />
            ))}
          </div>

          <div className="mt-3 space-y-1.5">
            {sorted.map((row) => (
              <div key={row.disciplineId} className="flex items-center gap-2">
                <span
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{ backgroundColor: PASTEL_COLORS[row.index % PASTEL_COLORS.length] }}
                />
                <span className="min-w-0 flex-1 truncate text-xs text-body">{row.name}</span>
                <span className="num-condensed shrink-0 text-xs font-semibold text-muted">
                  {formatDurationRef(row.minutes)}
                </span>
                <span className="num-condensed w-9 shrink-0 text-right text-xs font-bold text-heading">
                  {Math.round((row.minutes / total) * 100)}%
                </span>
              </div>
            ))}
          </div>
        </>
      )}

      <p className="mt-3 text-[11px] text-muted">{note}</p>
    </div>
  );
};
