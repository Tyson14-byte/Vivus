"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BadgeCheck, HeartHandshake, MessageSquareQuote, ShieldCheck } from "lucide-react";
import { localePath, type Lang } from "@/lib/i18n";

interface PublicTestimonial {
  id: string;
  name: string;
  role: string;
  quote: string;
  publishedAt: number;
}

const COPY = {
  hi: {
    eyebrow: "पायलट की बातें",
    title: "जो लोगों ने कहा, वही यहाँ लिखा है",
    lead: "कोई ख़रीदी हुई, बदली हुई या मनगढ़ंत समीक्षा नहीं। प्रतिक्रिया तभी दिखती है जब व्यक्ति की सहमति दर्ज हो और टीम ने उसे सत्यापित किया हो।",
    verified: "सहमति सहित सत्यापित",
    emptyLoaded: "पहला पायलट अभी चल रहा है",
    emptyLoading: "पायलट की बातें देखी जा रही हैं…",
    emptyBody:
      "जब तक सच में किसी व्यक्ति की सहमति से प्रतिक्रिया दर्ज नहीं होती, हम यहाँ कोई तारीफ़ नहीं लिखेंगे। आपने केस इस्तेमाल किया हो और अपनी बात कहना चाहें, तो हमें लिखिए — हम सहमति के बाद ही उसे दिखाएँगे।",
    link: "अपनी बात भेजिए",
  },
  en: {
    eyebrow: "From the pilot",
    title: "What people told us is what you see here",
    lead: "No bought, edited or made-up reviews. Feedback appears only when the person’s consent is on record and the team has verified it.",
    verified: "Verified with consent",
    emptyLoaded: "The first pilot is under way",
    emptyLoading: "Checking pilot feedback…",
    emptyBody:
      "Until real feedback is recorded with someone’s consent, we will not write any praise here. If you have used the case tool and want to share your experience, write to us — we will publish it only after your consent.",
    link: "Send your feedback",
  },
} as const;

/**
 * Authentic social proof only: entries come from the admin dashboard, where an
 * attestation of consent + truthfulness is mandatory. If none exist, we say so
 * plainly instead of inventing reviews.
 */
export function TestimonialsSection({ lang = "hi" }: { lang?: Lang }) {
  const t = COPY[lang];
  const [items, setItems] = useState<PublicTestimonial[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let alive = true;
    fetch("/api/testimonials", { headers: { Accept: "application/json" } })
      .then((res) => (res.ok ? res.json() : { testimonials: [] }))
      .then((data: { testimonials?: PublicTestimonial[] }) => {
        if (!alive) return;
        setItems(Array.isArray(data.testimonials) ? data.testimonials : []);
        setLoaded(true);
      })
      .catch(() => {
        if (alive) setLoaded(true);
      });
    return () => {
      alive = false;
    };
  }, []);

  return (
    <section className="section section-white" aria-labelledby="pilot-title" lang={lang}>
      <div className="container">
        <div className="section-heading center">
          <span className="eyebrow">
            <HeartHandshake size={18} aria-hidden="true" />
            {t.eyebrow}
          </span>
          <h2 id="pilot-title">{t.title}</h2>
          <p className="section-lead">{t.lead}</p>
        </div>

        {items.length > 0 ? (
          <div className="testimonial-grid">
            {items.map((item) => (
              <figure className="testimonial-card" key={item.id}>
                <MessageSquareQuote size={28} className="testimonial-quote-icon" aria-hidden="true" />
                <blockquote>
                  <p>{item.quote}</p>
                </blockquote>
                <figcaption>
                  <span className="testimonial-avatar" aria-hidden="true">
                    {item.name.trim().charAt(0)}
                  </span>
                  <span className="testimonial-person">
                    <strong>{item.name}</strong>
                    {item.role ? <small>{item.role}</small> : null}
                  </span>
                  <span className="verified-badge">
                    <BadgeCheck size={16} aria-hidden="true" />
                    {t.verified}
                  </span>
                </figcaption>
              </figure>
            ))}
          </div>
        ) : (
          <div className="testimonial-empty">
            <div className="testimonial-empty-icon" aria-hidden="true">
              <ShieldCheck size={30} />
            </div>
            <div>
              <h3>{loaded ? t.emptyLoaded : t.emptyLoading}</h3>
              <p>{t.emptyBody}</p>
              <Link href={localePath(lang, "/madad") + "#contact"} className="text-link">
                {t.link}
              </Link>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
