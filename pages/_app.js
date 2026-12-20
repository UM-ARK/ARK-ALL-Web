import { ThemeProvider } from "next-themes";
import { Inter } from "next/font/google";
import "../css/tailwind.css";
import React, { useEffect } from 'react'

import i18n from "i18next";
import { I18nextProvider } from "react-i18next";
import { useLangStore, useLoginStore } from "../states/state"; // 全局狀態管理
import { resolveDeviceLang } from "../utils/functions/resolveDeviceLang";
import { clearClubSession, getValidClubSession, hasClubSessionMarker, markClubSession } from "../lib/clubSession";

import { useRouter } from 'next/router';
import { AnimatePresence } from "framer-motion";
import { CheckCircleIcon, SpinnerGapIcon, XCircleIcon } from "@phosphor-icons/react";
import { Toaster } from "react-hot-toast";
import PublicLayout from "../components/PublicLayout";

// 字體在構建時下載並由本站託管，配合尺寸校正過的後備字體，減少字體替換時的文字跳動
const inter = Inter({ subsets: ["latin"], display: "swap" });


function MyApp({ Component, pageProps }) {

  const router = useRouter();
  const curLang = useLangStore(state => state.curLang) || "zh";

  const navigateToPage = (page) => {
    router.push(page);
  };

  // 僅初始化一次，避免每次 render 重跑 init
  if (!i18n.isInitialized) {
    i18n.init({
      interpolation: { escapeValue: false },
      lng: curLang,
      fallbackLng: "zh",
      resources: {
        en: {
          translation: require("../public/translations.json").en
        },
        zh: {
          translation: require("../public/translations.json").zh
        },
        ja: {
          translation: require("../public/translations.json").ja
        }
      }
    });
  }

  // 持久化還原後：未手動選過語言則跟隨系統語系；之後同步 i18n
  useEffect(() => {
    const syncFromStoreOrDevice = () => {
      const { isLangEverChanged, curLang: storedLang, setDetectedLang } = useLangStore.getState();

      if (isLangEverChanged) {
        i18n.changeLanguage(storedLang);
        return;
      }

      const browserLang = navigator.language || navigator.languages?.[0];
      const detected = resolveDeviceLang(browserLang) || "zh";

      if (detected !== storedLang) {
        setDetectedLang(detected);
      }
      i18n.changeLanguage(detected);
    };

    if (useLangStore.persist.hasHydrated()) {
      syncFromStoreOrDevice();
    } else {
      const unsubHydration = useLangStore.persist.onFinishHydration(syncFromStoreOrDevice);
      return unsubHydration;
    }
  }, []);

  // 手動切換語言時同步 i18n
  useEffect(() => {
    if (i18n.language !== curLang) {
      i18n.changeLanguage(curLang);
    }
  }, [curLang]);

  // 在公開頁與管理頁之間切換時，以本機 marker 與 cookie 到期時間恢復社團身份。
  useEffect(() => {
    if (router.pathname === '/admin' || router.pathname.startsWith('/admin/')) return;
    const restoreClubSession = () => {
      const { curID, setLogin, clearLogin } = useLoginStore.getState();
      const isClubPage = router.pathname.startsWith('/club/');
      if (!curID && !hasClubSessionMarker()) {
        if (isClubPage) router.replace('/clubsignin');
        return;
      }

      const session = getValidClubSession(curID);
      if (session) {
        markClubSession(session.clubNum);
        setLogin(session.clubNum, '');
        return;
      }
      clearClubSession();
      clearLogin();
      if (isClubPage) router.replace('/clubsignin');
    };

    if (useLoginStore.persist.hasHydrated()) {
      restoreClubSession();
    } else {
      const unsubscribe = useLoginStore.persist.onFinishHydration(restoreClubSession);
      return unsubscribe;
    }
  }, [router.pathname]);

  const page = <Component {...pageProps} navigateToPage={navigateToPage} />;

  return (
    <I18nextProvider i18n={i18n}>
      <style jsx global>{`
        :root {
          --font-inter: ${inter.style.fontFamily};
        }
      `}</style>
      <AnimatePresence>
        <ThemeProvider attribute="class">
          {Component.layout ? (
            <PublicLayout layout={Component.layout}>{page}</PublicLayout>
          ) : (
            page
          )}
          <Toaster
            position="top-center"
            toastOptions={{
              duration: 2000,
              style: {
                background: '#363636',
                color: '#fff',
              },
              loading: {
                icon: <SpinnerGapIcon aria-hidden="true" size={22} className="animate-spin" />,
              },
              success: {
                duration: 2000,
                icon: <CheckCircleIcon aria-hidden="true" size={22} weight="duotone" className="text-success" />,
              },
              error: {
                duration: 3000,
                icon: <XCircleIcon aria-hidden="true" size={22} weight="duotone" className="text-alert" />,
              },
            }}
          />
        </ThemeProvider>
      </AnimatePresence>
    </I18nextProvider>
  );
}

export default MyApp;
