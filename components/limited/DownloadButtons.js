import Link from "next/link";
import { downloadBtnData, webBtnData } from "./common_data/download_btn_data";

export default function DownloadButtons({ includeWeb = false }) {
  const platforms = includeWeb ? [...downloadBtnData, webBtnData] : downloadBtnData;

  return (
    <div className="w-full [container-type:inline-size]">
      <div className={includeWeb ? "download-grid with-web" : "download-grid"}>
        {platforms.map(({ source, link, icon: Icon, iconColor }) => (
          <Link
            key={source}
            href={link}
            target="_blank"
            rel="noopener"
            className="
              flex min-w-0 min-h-12 items-center justify-center gap-2 rounded-xl
              border border-black/10 bg-white px-2 py-2.5 text-sm font-semibold text-gray-800
              hover:border-black/20 hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-themeColor
              dark:border-white/15 dark:bg-trueGray-800 dark:text-gray-100 dark:hover:border-white/25 dark:hover:bg-trueGray-700
              transition-[background-color,border-color,transform] duration-150 ease-out motion-safe:active:scale-[0.97]
            "
          >
            <span aria-hidden="true" className={`flex h-8 w-6 shrink-0 items-center justify-center ${iconColor}`}>
              <Icon weight="duotone" className="h-6 w-6" />
            </span>
            <span>{source}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
