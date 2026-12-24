"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { pageTitle } from "./nav";
import { usePageName } from "./PageName";

/** Page title and breadcrumb at the top of the content panel, from the URL. */
export default function TopBarTitle() {
  const path = usePathname();
  const base = pageTitle(path);
  const name = usePageName(path);
  const title = name ?? base.title;
  const crumbs = name && base.crumbs.length ? [...base.crumbs.slice(0, -1), { label: name }] : base.crumbs;
  return (
    <div className="min-w-0">
      <p className="font-title truncate text-[30px] leading-9 md:text-[36px] md:leading-10">{title}</p>
      {crumbs.length > 0 && (
        <nav aria-label="Breadcrumb" className="mt-1.5 flex items-center gap-1.5 text-xs text-slate-500 md:mt-0.5">
          {crumbs.map((c, i) => (
            <span key={i} className="flex items-center gap-1.5">
              {i > 0 && <span aria-hidden>/</span>}
              {c.href ? <Link href={c.href} className="hover:text-ink">{c.label}</Link> : <span aria-current={i === crumbs.length - 1 ? "page" : undefined}>{c.label}</span>}
            </span>
          ))}
        </nav>
      )}
    </div>
  );
}
