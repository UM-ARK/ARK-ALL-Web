import { ArrowSquareOutIcon, GithubLogoIcon, StarIcon } from "@phosphor-icons/react";
import Link from "next/link";
import { useTranslation } from "react-i18next";
import FeatureIcon from "./uiComponents/FeatureIcon";

const StatCard = ({ href, icon: Icon, tone, label, value, detail, ariaLabel }) => (
  <Link
    href={href}
    target="_blank"
    rel="noopener"
    aria-label={ariaLabel}
    className="group flex min-w-0 flex-1 items-center gap-3 px-1 py-4 transition-colors hover:bg-black/[0.025] active:bg-black/5 dark:hover:bg-white/5 dark:active:bg-white/10 focus-visible:outline-offset-2 focus-visible:outline-themeColor"
  >
    <FeatureIcon icon={Icon} tone={tone} />
    <div className="min-w-0">
      <p className="truncate text-xs font-medium text-gray-500 dark:text-gray-400">
        {label}
      </p>
      <p className="mt-0.5 text-lg font-bold leading-tight text-gray-800 group-hover:text-sky-700 dark:text-white dark:group-hover:text-sky-300">
        {value}
      </p>
      <p className="mt-0.5 truncate text-xs text-gray-500 dark:text-gray-400">
        {detail}
      </p>
    </div>
    <ArrowSquareOutIcon aria-hidden="true" className="ml-auto h-5 w-5 shrink-0 text-gray-400 group-hover:text-sky-700 dark:group-hover:text-sky-300" />
  </Link>
);

const AppPublicStats = ({ stats, className = "" }) => {
  const { t } = useTranslation();
  const appStore = stats?.appStore;
  const githubRelease = stats?.githubRelease;

  if (!appStore && !githubRelease) {
    return null;
  }

  const storeRegion = appStore?.region === "cn"
    ? t("App_stats_storefront_cn")
    : t("App_stats_storefront_mo");
  const releaseVersion = githubRelease?.version?.startsWith("v")
    ? githubRelease.version
    : `v${githubRelease?.version}`;

  return (
    <div className={`[container-type:inline-size] ${className}`}>
      <div className="public-stat-links">
        {appStore && (
          <StatCard
            href={appStore.url}
            icon={StarIcon}
            tone="life"
            label={storeRegion}
            value={`${appStore.rating.toFixed(1)} / 5`}
            detail={`${t("App_stats_rating_count", { count: appStore.ratingCount })} · ${t("App_stats_apple_source")}`}
            ariaLabel={`${storeRegion} ${appStore.rating.toFixed(1)} / 5`}
          />
        )}
        {githubRelease && (
          <StatCard
            href={githubRelease.url}
            icon={GithubLogoIcon}
            tone="neutral"
            label="GitHub Release"
            value={releaseVersion}
            detail={t("App_stats_latest_release")}
            ariaLabel={`GitHub Release ${releaseVersion}`}
          />
        )}
      </div>
    </div>
  );
};

export default AppPublicStats;
