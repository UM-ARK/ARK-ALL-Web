import React from "react";
import { ArrowSquareOutIcon } from "@phosphor-icons/react";
import Container from "../components/container";
import { ARKMain } from "../components/uiComponents/ContentBlock";
import DownloadButtons from "../components/limited/DownloadButtons";
import { useTranslation } from "react-i18next";
import { APPSTORE_URL, ARK_WIKI_ABOUT_ARK, BASE_HOST, PLAYSTORE_URL, WEBAPP_URL } from "../utils/pathMap";
import AppPublicStats from "../components/AppPublicStats";
import { fetchAppPublicStats } from "../lib/appPublicStats";
import WebAppEntry from "../components/WebAppEntry";

const InstallSection = ({ id, title, children }) => (
  <section id={id} className="scroll-mt-24">
    <h2 className="text-2xl font-bold text-themeColor mb-3">{title}</h2>
    <div className="text-gray-600 dark:text-gray-300 leading-relaxed space-y-3 whitespace-pre-line">
      {children}
    </div>
  </section>
);

const install = ({ appPublicStats }) => {
  const { t } = useTranslation();
  const appStructuredData = {
    "@context": "https://schema.org",
    "@type": "MobileApplication",
    name: "ARK ALL",
    alternateName: "UM ALL",
    description: t("Install_seo_desc"),
    url: "https://umall.one/install",
    image: "https://umall.one/img/logo.png",
    applicationCategory: "EducationalApplication",
    operatingSystem: "iOS, Android, Web",
    isAccessibleForFree: true,
    offers: {
      "@type": "Offer",
      price: 0,
      priceCurrency: "MOP",
    },
    downloadUrl: [
      APPSTORE_URL,
      PLAYSTORE_URL,
      `${BASE_HOST}/static/release/app-release.apk`,
      WEBAPP_URL,
    ],
    publisher: {
      "@type": "Organization",
      name: "ARK",
      url: "https://umall.one",
    },
  };

  return (
    <ARKMain
      title={t("Install_seo_title")}
      seoTitle={t("Install_seo_title")}
      description={t("Install_seo_desc")}
      canonicalPath="/install"
      structuredData={appStructuredData}
      withOutMargin={true}
    >
      <div>
        <Container className="min-[790px]:px-48 py-10">
          <h1 className="text-3xl md:text-4xl font-bold text-gray-800 dark:text-white mb-4">
            {t("Install_h1")}
          </h1>
          <p className="text-lg text-gray-500 dark:text-gray-300 mb-8 whitespace-pre-line">
            {t("Install_intro")}
          </p>

          {/* 下載 CTA */}
          <div className="mb-12">
            <p className="text-xl font-medium text-gray-700 dark:text-gray-200 mb-4">
              {t("Download")}
            </p>
            <div className="max-w-2xl">
              <DownloadButtons />
              <div className="mt-3 divide-y divide-black/10 dark:divide-white/15">
                <WebAppEntry />
                <AppPublicStats stats={appPublicStats} />
              </div>
            </div>
            <div className="flex flex-wrap gap-4 mt-4">
              <a
                href={ARK_WIKI_ABOUT_ARK}
                target="_blank"
                rel="noopener"
                className="site-nav-link inline-flex items-center gap-1"
              >
                {t("Install_wiki_link")} <ArrowSquareOutIcon aria-hidden="true" size={16} />
              </a>
            </div>
          </div>

          <div className="flex flex-col gap-10">
            <InstallSection id="web" title={t("Install_web_title")}>
              <p>{t("Install_web_body")}</p>
              <a
                href={WEBAPP_URL}
                target="_blank"
                rel="noopener"
                className="inline-block text-themeColor font-medium hover:underline"
              >
                {t("WebApp_btn")} <ArrowSquareOutIcon aria-hidden="true" className="inline-block h-4 w-4 align-text-bottom" />
              </a>
            </InstallSection>

            <InstallSection id="ios" title={t("Install_ios_title")}>
              <p>{t("Install_ios_body")}</p>
              <div className="rounded-lg bg-gray-50 dark:bg-trueGray-800 px-4 py-3 text-gray-700 dark:text-gray-200">
                {t("Install_ios_note")}
              </div>
            </InstallSection>

            <InstallSection id="android" title={t("Install_android_title")}>
              <p>{t("Install_android_body")}</p>
            </InstallSection>

            <InstallSection id="apk" title={t("Install_apk_title")}>
              <p>{t("Install_apk_body")}</p>
            </InstallSection>

            <InstallSection id="huawei" title={t("Install_huawei_title")}>
              <p>{t("Install_huawei_body")}</p>
            </InstallSection>
          </div>
        </Container>
      </div>
    </ARKMain>
  );
};

// 導航欄、頁腳由 _app 的公開頁佈局統一渲染，換頁時不重新掛載
install.layout = { navbar: { selected: "Install" }, popup: true };

export default install;

export async function getStaticProps() {
  return {
    props: {
      appPublicStats: await fetchAppPublicStats(),
    },
    revalidate: 3600,
  };
}
