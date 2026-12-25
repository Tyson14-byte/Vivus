import { Check } from "lucide-react";
import { CASE_COPY } from "@/lib/case/copy";
import { progressIndex } from "@/lib/case/rules";
import type { CaseStep } from "@/lib/case/types";
import type { Lang } from "@/lib/i18n";

export function CaseStepper({ step, lang = "hi" }: { step: CaseStep; lang?: Lang }) {
  const copy = CASE_COPY[lang].stepper;
  const current = progressIndex(step);
  return (
    <nav className="case-stepper-wrap" aria-label={copy.aria}>
      <ol className="case-stepper">
        {copy.steps.map((s, index) => {
          const state = index < current ? "done" : index === current ? "current" : "upcoming";
          return (
            <li
              key={s.label}
              className={`case-stepper-item is-${state}`}
              aria-current={state === "current" ? "step" : undefined}
            >
              <span className="case-stepper-dot" aria-hidden="true">
                {state === "done" ? <Check size={16} strokeWidth={3} /> : index + 1}
              </span>
              <span className="case-stepper-label">{s.label}</span>
              {state === "done" ? <span className="sr-only">{copy.done}</span> : null}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
