import type { ReactNode } from "react";

export function PageHeader({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow: string;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-terracotta">
          {eyebrow}
        </p>
        <h2 className="font-serif text-3xl font-semibold tracking-tight text-forest sm:text-4xl">
          {title}
        </h2>
        <p className="mt-2 max-w-2xl text-sm text-muted sm:text-base">{description}</p>
      </div>
      {action}
    </div>
  );
}
