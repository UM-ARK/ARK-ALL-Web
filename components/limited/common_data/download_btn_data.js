import { AndroidLogoIcon, AppleLogoIcon, GlobeHemisphereWestIcon, GooglePlayLogoIcon } from "@phosphor-icons/react";
import huaweiLogo from "../../../public/img/home_page/company_logos/HuaweiLogo.png";
import { BASE_HOST, APPSTORE_URL, PLAYSTORE_URL, WEBAPP_URL } from "../../../utils/pathMap";

// Phosphor 沒有華為標誌，沿用原有品牌圖。
const HuaweiLogoIcon = ({ className }) => (
    <span
        className={`bg-current ${className}`}
        style={{
            mask: `url(${huaweiLogo.src}) center / contain no-repeat`,
            WebkitMask: `url(${huaweiLogo.src}) center / contain no-repeat`,
        }}
    />
);

export const downloadBtnData = [
    {
        source: "App Store",
        link: APPSTORE_URL,
        icon: AppleLogoIcon,
        iconColor: "text-slate-800 dark:text-gray-100"
    },
    {
        source: "Play Store",
        link: PLAYSTORE_URL,
        icon: GooglePlayLogoIcon,
        iconColor: "text-blue-600 dark:text-blue-400"
    },
    {
        source: "Android",
        link: BASE_HOST + "/static/release/app-release.apk",
        icon: AndroidLogoIcon,
        iconColor: "text-green-700 dark:text-green-400"
    },
    {
        source: "HUAWEI",
        link: BASE_HOST + "/static/release/app-release.apk",
        icon: HuaweiLogoIcon,
        iconColor: "text-red-600 dark:text-red-400",
    },
];

export const webBtnData = {
    source: "Web",
    link: WEBAPP_URL,
    icon: GlobeHemisphereWestIcon,
    iconColor: "text-sky-700 dark:text-sky-300",
};
