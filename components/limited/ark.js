import { ArrowRightIcon } from "@phosphor-icons/react";
import Image from "next/image";
import React from "react";
import Link from "next/link";
import Container from "../container";
import themeImg from '../../public/img/theme_small.png';
import { useTranslation } from "react-i18next";
import home3 from "../../public/img/home_page/advertisements/Home3.png";
import DownloadButtons from "./DownloadButtons";
import AppPublicStats from "../AppPublicStats";
import SupportArkCard from "../SupportArkCard";
import WebAppEntry from "../WebAppEntry";

const Ark = (props) => {
  const { t } = useTranslation();

  return (
    <React.Fragment>
      <div className="relative flex flex-wrap w-full h-full py-20 z-0 md:animate-seaWaveMove"
        style={{
          backgroundImage: `url(${themeImg.src})`,
          backgroundSize: "cover",
          backgroundRepeat: "no-repeat",
          backgroundPosition: "center",
          // backgroundAttachment: "fixed",
          // animation: "seaWaveMove 2s ease-in-out infinite",
        }}>

        <div
          className="absolute top-0 left-0 w-full h-full z-10 backdrop-blur-xl dark:backdrop-blur-[40px]
                      bg-gradient-to-tr from-white dark:from-[#171717] from-50% dark:from-55% dark:to-[#171717dd]" />
        <Container className={"grid grid-cols-1 min-[901px]:grid-cols-2 gap-x-8 z-20 items-center"}>
          {/* ARK介紹+下載按鈕 */}
          <div className="flex min-[901px]:flex-row max-[900px]:flex-col items-center w-full min-w-0 px-4 sm:px-8 py-20">
            <div className="w-full min-[901px]:max-w-2xl mb-8">
              <div className="flex gap-4 items-center">
                <h1 className="text-4xl font-bold leading-snug tracking-tight text-gray-800 lg:text-4xl lg:leading-tight xl:text-6xl xl:leading-tight dark:text-white">
                  ARK ALL
                </h1>
              </div>
              <p className="py-5 text-xl leading-normal whitespace-pre-line text-gray-500 lg:text-xl xl:text-2xl dark:text-gray-300">
                {t("arkText")}
              </p>

              <p className="py-5 text-xl leading-normal text-gray-500 lg:text-xl xl:text-2xl dark:text-gray-300">
                {t("Download")}
              </p>

              <DownloadButtons />

              <Link
                href="/install"
                className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-sky-700 hover:underline dark:text-sky-300"
              >
                {t("Install")} <ArrowRightIcon aria-hidden="true" className="inline-block h-4 w-4 align-text-bottom" />
              </Link>

              <div className="mt-2 divide-y divide-black/10 dark:divide-white/15">
                <SupportArkCard />
                <AppPublicStats stats={props.appPublicStats} />
                <WebAppEntry />
              </div>
            </div>
          </div>

          {/* 手機圖畫 */}
          <div className="hidden min-[1301px]:flex items-center justify-end justify-self-end w-full pr-8">
            <Image
              src={home3}
              height="auto"
              alt="tutorial"
              className="block object-contain w-[28rem] xl:w-[30rem] h-auto rounded-tl-lg rounded-tr-lg"
              placeholder="blur"
              blurDataURL={home3.src} />
          </div>
        </Container>
      </div>
    </React.Fragment>
  );
}

export default Ark;
