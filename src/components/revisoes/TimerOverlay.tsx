import React, { useEffect, useState } from "react";
import { useStudy } from "../../context/StudyContext";
import { Logo } from "../brand/Logo";
import { Pause, Play, ClipboardCheck, Minus, Maximize2, RotateCcw, X } from "lucide-react";

/**
 * Tela flutuante do cronômetro (estilo "estudei"): disciplina, assunto, tempo
 * planejado, contagem e os três controles (zerar, iniciar/pausar, salvar).
 * A contagem é real e verdadeira, baseada em startedAt (Date.now) — continua
 * mesmo com a aba em segundo plano. Só encerra no "Salvar", que devolve o
 * tempo decorrido.
 */

const pad = (n: number) => String(n).padStart(2, "0");

const formatClock = (sec: number) =>
  `${pad(Math.floor(sec / 3600))}:${pad(Math.floor((sec % 3600) / 60))}:${pad(sec % 60)}`;

const formatHoursMinutes = (sec: number) =>
  `${pad(Math.floor(sec / 3600))}h${pad(Math.floor((sec % 3600) / 60))}min`;

const WEEK_DAYS = ["dom", "seg", "ter", "qua", "qui", "sex", "sab"] as const;

interface TimerOverlayProps {
  open: boolean;
  disciplineName?: string;
  /** Chamado ao "Salvar" com o tempo decorrido; o overlay se fecha. */
  onStop: (elapsedSeconds: number) => void;
  /** Zera a contagem (também no formulário do registro). */
  onReset?: () => void;
  /** Fecha a tela flutuante sem parar a contagem (continua em segundo plano). */
  onClose: () => void;
}

export const TimerOverlay: React.FC<TimerOverlayProps> = ({
  open,
  disciplineName,
  onStop,
  onReset,
  onClose,
}) => {
  const { timer, startTimer, pauseTimer, resetTimer, activePlan, activeEdital } = useStudy();
  const [minimized, setMinimized] = useState(false);

  // Ao abrir: uma sessão já iniciada é retomada; uma sessão nova espera o INICIAR
  // ("pronto para começar", como na referência).
  useEffect(() => {
    if (open && !timer.isRunning && timer.elapsedSeconds > 0) startTimer();
    if (!open) setMinimized(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  if (!open) return null;

  const sec = timer.elapsedSeconds;

  // Tempo planejado: o alvo explícito do cronômetro ou os blocos do plano para hoje.
  const todayKey = WEEK_DAYS[new Date().getDay()];
  const plannedMinutes =
    activePlan?.weeklySchedule
      ?.filter((block) => block.day === todayKey && (!timer.disciplineId || block.disciplineId === timer.disciplineId))
      .reduce((acc, block) => acc + (block.targetMinutes || 0), 0) || 0;
  const targetSeconds = (timer.targetMinutes || plannedMinutes) * 60;

  const remaining = Math.max(0, targetSeconds - sec);
  const progress = targetSeconds > 0 ? Math.min(100, (sec / targetSeconds) * 100) : 0;

  const disciplineColor =
    activeEdital?.disciplines.find((discipline) => discipline.id === timer.disciplineId)?.color || "#F4B544";
  const topicName = activeEdital?.topics.find((topic) => topic.id === timer.topicId)?.name;

  const status = !timer.isRunning && sec === 0 ? "Pronto para começar" : timer.isRunning ? "Em andamento" : "Pausado";
  const statusColor = !timer.isRunning && sec > 0 ? "#F4B544" : "#2BBF8A";

  const handleStop = () => {
    const elapsed = timer.elapsedSeconds;
    pauseTimer();
    onStop(elapsed);
  };

  const handleReset = () => {
    resetTimer();
    onReset?.();
  };

  // Minimizada: pílula flutuante no canto, continuando a contar em segundo plano.
  if (minimized) {
    return (
      <div className="fixed bottom-4 right-4 z-[70] flex items-center gap-3 rounded-full border border-[#263447] bg-[#111B2D]/95 px-4 py-2.5 shadow-2xl">
        <span className="h-2 w-2 animate-pulse rounded-full bg-[#2BBF8A]" />
        <span className="min-w-[4.5rem] text-center text-sm font-bold tabular-nums text-[#F2F5FA]">{formatClock(sec)}</span>
        <button
          type="button"
          onClick={() => setMinimized(false)}
          title="Expandir cronômetro"
          className="flex h-7 w-7 items-center justify-center rounded-full bg-[#1D2B40] text-[#93A2B7] hover:text-[#F2F5FA]"
        >
          <Maximize2 className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={handleStop}
          title="Salvar"
          className="flex items-center gap-1.5 rounded-full bg-[#2BBF8A] px-3 py-1.5 text-[11px] font-bold uppercase tracking-wide text-[#0B1120] hover:brightness-110"
        >
          <ClipboardCheck className="h-3 w-3" />
          Salvar
        </button>
      </div>
    );
  }

  // Tela cheia flutuante sobre o app.
  return (
    <div className="nx-timer-overlay fixed inset-0 z-[70] overflow-y-auto bg-[#0B1120]/[0.7] backdrop-blur-sm backdrop-brightness-[0.45]">
      <div className="flex justify-end gap-3 p-5">
        <button
          type="button"
          onClick={() => setMinimized(true)}
          title="Minimizar (continua contando)"
          className="flex h-9 w-9 items-center justify-center rounded-full bg-[#111B2D] text-[#93A2B7] hover:bg-[#223149] hover:text-[#F2F5FA]"
        >
          <Minus className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={onClose}
          title="Fechar (continua contando)"
          className="flex h-9 w-9 items-center justify-center rounded-full bg-[#111B2D] text-[#93A2B7] hover:bg-[#223149] hover:text-[#F2F5FA]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="mx-auto flex w-full max-w-2xl flex-col px-6 pb-16">
        <div className="flex justify-center">
          <Logo variant="full" size="md" />
        </div>

        <p className="mt-6 text-center text-[13px] font-medium text-[#AEBACB]">Você está estudando</p>

        {/* Disciplina + assunto + tempo planejado */}
        <div className="mt-7">
          <div className="flex items-end justify-between gap-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: disciplineColor }} />
                <span className="truncate text-[15px] font-bold text-[#F2F5FA]">{disciplineName || "—"}</span>
              </div>
              {topicName && <p className="mt-1 truncate text-[12px] text-[#AEBACB]">{topicName}</p>}
            </div>
            <span className="shrink-0 text-[12px] font-semibold text-[#C4CEDB]">
              {targetSeconds > 0 ? (
                <>
                  {formatHoursMinutes(sec)} <span className="text-[#AEBACB]">de {formatHoursMinutes(targetSeconds)}</span>
                </>
              ) : (
                formatHoursMinutes(sec)
              )}
            </span>
          </div>

          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-[#2BBF8A] transition-all"
              style={{ width: `${targetSeconds > 0 ? progress : 0}%` }}
            />
          </div>
        </div>

        {/* Status */}
        <div className="mt-10 flex items-center justify-center gap-2">
          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: statusColor }} />
          <span
            className="text-[11px] font-bold uppercase tracking-[0.18em]"
            style={{ color: statusColor }}
          >
            {status}
          </span>
        </div>

        {/* Contagem */}
        <p className="num-condensed mt-2 text-center text-[80px] font-black tabular-nums leading-none text-[#F2F5FA] sm:text-[120px]">
          {formatClock(targetSeconds > 0 ? remaining : sec)}
        </p>

        <div className="mx-auto mt-8 w-full max-w-xl border-t border-dashed border-white/20" />

        {/* Controles: zerar / iniciar-pausar / salvar */}
        <div className="mt-8 flex items-start justify-center gap-10">
          <div className="flex flex-col items-center gap-2">
            <button
              type="button"
              onClick={handleReset}
              title="Zerar contagem"
              className="flex h-14 w-14 items-center justify-center rounded-full border border-white/20 bg-white/10 text-[#E6ECF5] transition hover:bg-white/20 hover:text-[#FFFFFF]"
            >
              <RotateCcw className="h-5 w-5" />
            </button>
            <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#C4CEDB]">Zerar</span>
          </div>

          <div className="flex flex-col items-center gap-2">
            <button
              type="button"
              onClick={() => (timer.isRunning ? pauseTimer() : startTimer())}
              title={timer.isRunning ? "Pausar contagem" : "Iniciar contagem"}
              className="flex h-20 w-20 items-center justify-center rounded-full bg-[#2BBF8A] text-[#0B1120] shadow-[0_12px_30px_-10px_rgba(43,191,138,0.7)] transition hover:brightness-110"
            >
              {timer.isRunning ? (
                <Pause className="h-7 w-7 fill-current" />
              ) : (
                <Play className="h-7 w-7 fill-current" />
              )}
            </button>
            <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#C4CEDB]">
              {timer.isRunning ? "Pausar" : "Iniciar"}
            </span>
          </div>

          <div className="flex flex-col items-center gap-2">
            <button
              type="button"
              onClick={handleStop}
              title="Salvar"
              className="flex h-14 w-14 items-center justify-center rounded-full border border-white/20 bg-white/10 text-[#E6ECF5] transition hover:bg-white/20 hover:text-[#FFFFFF]"
            >
              <ClipboardCheck className="h-5 w-5" />
            </button>
            <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#C4CEDB]">Salvar</span>
          </div>
        </div>
      </div>
    </div>
  );
};
