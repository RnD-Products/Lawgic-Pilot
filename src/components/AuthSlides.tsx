"use client";
import { useEffect, useState } from "react";

const SLIDES = [
  { title: "Every matter, one calm place", text: "Cases, dates, documents and client updates, organised the way your practice works." },
  { title: "Meetings become summaries", text: "Record a client meeting, then approve the summary and the tasks in one step." },
  { title: "Clients see what you share", text: "A private case page with the status, next date and invoices you choose." },
];

/** Rotating product lines on the sign-in panel. Pauses for people who prefer reduced motion. */
export default function AuthSlides() {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => setI((n) => (n + 1) % SLIDES.length), 6000);
    return () => clearInterval(id);
  }, []);
  const s = SLIDES[i];
  return (
    <div className="max-w-xl text-white">
      <h2 key={s.title} className="!font-sans text-[30px] font-semibold leading-tight tracking-tight text-balance xl:text-[34px]">{s.title}</h2>
      <p className="mt-3 max-w-md text-[15px] leading-relaxed text-white/75">{s.text}</p>
      <div className="mt-6 flex gap-1.5">
        {SLIDES.map((x, n) => (
          <button key={x.title} type="button" tabIndex={-1} onClick={() => setI(n)}
            className={`h-1.5 rounded-full transition-all ${n === i ? "w-6 bg-[#40ce82]" : "w-1.5 bg-white/35"}`} />
        ))}
      </div>
    </div>
  );
}
