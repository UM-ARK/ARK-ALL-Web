import Link from "next/link";
import { ArrowSquareOutIcon } from "@phosphor-icons/react";
import FeatureIcon from "../uiComponents/FeatureIcon";

export default function HomeEntryLink({ href, icon, tone, title, badge, description, action, className = "" }) {
  return (
    <Link
      href={href}
      target="_blank"
      rel="noopener"
      className={`group flex items-start gap-3 px-1 py-5 transition-colors hover:bg-black/[0.025] active:bg-black/5 dark:hover:bg-white/5 dark:active:bg-white/10 focus-visible:outline-offset-2 focus-visible:outline-themeColor ${className}`}
    >
      <FeatureIcon icon={icon} tone={tone} />
      <div className="min-w-0 flex-1">
        <h2 className="flex items-center gap-2 font-bold text-gray-900 dark:text-gray-100">
          {title}
          {badge && <span className="text-xs font-semibold text-sky-700 dark:text-sky-300">{badge}</span>}
        </h2>
        <p className="mt-1 text-sm leading-relaxed text-gray-600 dark:text-gray-300">{description}</p>
        <span className="mt-1.5 block break-words text-sm font-semibold text-sky-700 group-hover:underline dark:text-sky-300">
          {action}
        </span>
      </div>
      <ArrowSquareOutIcon aria-hidden="true" className="mt-1 h-5 w-5 shrink-0 text-gray-400 group-hover:text-sky-700 dark:group-hover:text-sky-300" />
    </Link>
  );
}
