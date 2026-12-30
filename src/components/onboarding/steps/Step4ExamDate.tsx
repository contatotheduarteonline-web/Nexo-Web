import React from "react";
import { Calendar as CalendarIcon } from "lucide-react";
import { Chip, StepLabel, inputClass } from "../ui";

interface Step4ExamDateProps {
  knowsExamDate?: boolean;
  examDate?: string;
  onChangeExamDateKnown: (known: boolean) => void;
  onChangeExamDate: (date: string) => void;
}

export const Step4ExamDate: React.FC<Step4ExamDateProps> = ({
  knowsExamDate,
  examDate = "",
  onChangeExamDateKnown,
  onChangeExamDate,
}) => {
  const todayStr = new Date().toISOString().split("T")[0];

  return (
    <div id="step-4-exam-date" className="w-full">
      <StepLabel>Você já sabe a data da prova?</StepLabel>

      <div className="flex flex-wrap gap-2">
        <Chip
          id="btn-examdate-yes"
          selected={knowsExamDate === true}
          onClick={() => onChangeExamDateKnown(true)}
        >
          Sim, já sei
        </Chip>
        <Chip
          id="btn-examdate-no"
          selected={knowsExamDate === false}
          onClick={() => onChangeExamDateKnown(false)}
        >
          Ainda não
        </Chip>
      </div>

      {knowsExamDate === true && (
        <div className="mt-3">
          <label
            htmlFor="input-onboarding-exam-date"
            className="mb-1.5 block text-[10px] font-semibold uppercase tracking-wider text-muted"
          >
            Data prevista da prova
          </label>
          <div className="relative">
            <input
              id="input-onboarding-exam-date"
              type="date"
              min={todayStr}
              value={examDate}
              onChange={(e) => onChangeExamDate(e.target.value)}
              className={`${inputClass} pr-9`}
              autoFocus
            />
            <CalendarIcon className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
          </div>
        </div>
      )}
    </div>
  );
};
