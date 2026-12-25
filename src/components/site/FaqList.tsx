import { Plus } from "lucide-react";
import type { FaqItem } from "@/lib/faq";

/** Native <details>/<summary> accordion: keyboard + screen-reader friendly with no JS. */
export function FaqList({ items }: { items: FaqItem[] }) {
  return (
    <div className="faq-list">
      {items.map((item) => (
        <details className="faq-item" key={item.q}>
          <summary>
            <span>{item.q}</span>
            <span className="faq-icon" aria-hidden="true">
              <Plus size={22} />
            </span>
          </summary>
          <div className="faq-answer">
            <p>{item.a}</p>
          </div>
        </details>
      ))}
    </div>
  );
}
