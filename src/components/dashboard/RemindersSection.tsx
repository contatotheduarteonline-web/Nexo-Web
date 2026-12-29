import React, { useState } from "react";
import { Plus } from "lucide-react";
import { Reminder } from "../../types";

interface RemindersSectionProps {
  reminders: Reminder[];
  onToggleReminder: (id: string) => void;
  onAddReminder: (data: { title: string; category: "INSCRICOES" | "PROVAS" | "PAGAMENTOS"; date: string }) => void;
}

export const RemindersSection: React.FC<RemindersSectionProps> = ({
  reminders,
  onToggleReminder,
  onAddReminder,
}) => {
  const [isAddingReminder, setIsAddingReminder] = useState(false);
  const [newReminderTitle, setNewReminderTitle] = useState("");
  const [newReminderCategory, setNewReminderCategory] = useState<"INSCRICOES" | "PROVAS" | "PAGAMENTOS">("PROVAS");
  const [newReminderDate, setNewReminderDate] = useState(new Date().toISOString().split("T")[0]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newReminderTitle.trim()) return;
    onAddReminder({
      title: newReminderTitle.trim(),
      category: newReminderCategory,
      date: newReminderDate,
    });
    setNewReminderTitle("");
    setIsAddingReminder(false);
  };

  return (
    <section
      id="section-lembretes"
      className="nx-card p-5 sm:p-6 flex flex-col justify-between"
    >
      <div>
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-line">
          <div className="flex items-center gap-2.5">
            <span className="h-4 w-1 rounded-full bg-warning" />
            <h3 className="font-condensed text-[15px] font-bold text-white">
              LEMBRETES
            </h3>
          </div>

          <button
            type="button"
            id="btn-adicionar-lembrete-toggle"
            onClick={() => setIsAddingReminder(!isAddingReminder)}
            className="inline-flex items-center gap-1 rounded-full border border-line px-3 py-1.5 text-[12px] font-semibold text-warning transition-colors duration-200 hover:border-warning/50 hover:bg-warning/10 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Adicionar</span>
          </button>
        </div>

        {isAddingReminder && (
          <form
            onSubmit={handleSubmit}
            className="mt-4 rounded-xl border border-line bg-surface-input p-3 text-[12px]"
          >
            <input
              type="text"
              required
              placeholder="Título do lembrete..."
              value={newReminderTitle}
              onChange={(e) => setNewReminderTitle(e.target.value)}
              className="mb-2 w-full rounded-lg border border-line bg-surface p-2 text-[12px] text-body placeholder:text-muted outline-hidden transition-colors duration-200 focus:border-brand"
            />
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <input
                  type="date"
                  value={newReminderDate}
                  onChange={(e) => setNewReminderDate(e.target.value)}
                  className="rounded-lg border border-line bg-surface p-1.5 text-[11px] text-body transition-colors duration-200 focus:border-brand"
                />
                <select
                  value={newReminderCategory}
                  onChange={(e) => setNewReminderCategory(e.target.value as "INSCRICOES" | "PROVAS" | "PAGAMENTOS")}
                  className="rounded-lg border border-line bg-surface p-1.5 text-[11px] text-body transition-colors duration-200 focus:border-brand cursor-pointer"
                >
                  <option value="INSCRICOES">Inscrições</option>
                  <option value="PROVAS">Provas</option>
                  <option value="PAGAMENTOS">Pagamentos</option>
                </select>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setIsAddingReminder(false)}
                  className="rounded-lg px-2.5 py-1 text-[11px] font-medium text-muted transition-colors duration-200 hover:bg-surface-hover hover:text-body cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="nx-btn-primary px-3 py-1 text-[11px] cursor-pointer"
                >
                  Salvar
                </button>
              </div>
            </div>
          </form>
        )}

        <div className="mt-4">
          {reminders.length === 0 ? (
            <div className="rounded-xl border border-dashed border-line bg-surface-input py-8 text-center">
              <p className="text-[13px] text-muted">
                Nenhum lembrete cadastrado.
              </p>
            </div>
          ) : (
            <div className="space-y-2 max-h-48 overflow-y-auto pr-1 scrollbar-thin">
              {reminders.slice(0, 4).map((rem) => (
                <div
                  key={rem.id}
                  id={`reminder-item-${rem.id}`}
                  onClick={() => onToggleReminder(rem.id)}
                  className="flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-line bg-surface-input p-3 text-[12px] transition-colors duration-200 hover:border-warning/40 hover:bg-surface-hover/40"
                >
                  <div className="flex min-w-0 items-center gap-2.5 pr-2">
                    <input
                      type="checkbox"
                      checked={rem.completed}
                      onChange={() => onToggleReminder(rem.id)}
                      className="h-4 w-4 shrink-0 cursor-pointer rounded accent-warning focus:ring-brand"
                    />
                    <span
                      className={`truncate text-[12px] ${
                        rem.completed
                          ? "text-muted line-through"
                          : "font-semibold text-body"
                      }`}
                    >
                      {rem.title}
                    </span>
                  </div>
                  <span className="num-condensed shrink-0 rounded-full border border-line bg-surface px-2 py-0.5 text-[11px] font-semibold text-muted">
                    {rem.date}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
