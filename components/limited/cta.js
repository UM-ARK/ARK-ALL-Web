import React from "react";
import Container from "../container";
import { useTranslation } from "react-i18next";
import DownloadButtons from "./DownloadButtons";

import themeImg from '../../public/img/theme.webp';

const Cta = () => {
  const { t } = useTranslation();

  return (
    <Container>
      <div
        style={{
          backgroundImage: `url(${themeImg.src})`,
          backgroundSize: "cover",
          backgroundRepeat: "no-repeat",
          backgroundPosition: "center",
        }}
        className="flex flex-col items-center justify-between w-full mx-auto text-white bg-themeColor bg-indigo-600 px-7 py-5 lg:px-12 lg:py-8 rounded-xl drop-shadow-2xl">
        <div className={"flex min-[901px]:flex-wrap max-[900px]:flex-col items-center justify-between w-full gap-5"}>

          <div className="flex-grow text-center lg:text-left drop-shadow-lg">
            <h2 className="text-2xl font-medium lg:text-3xl">
              {t("Are you ready to use the App?")}
            </h2>
            <p className="mt-2 font-medium text-white text-opacity-90 lg:text-xl">
              {t("new world")}
            </p>
          </div>

          <div className={"flex w-full max-w-[54rem] flex-col gap-1 mx-auto "}>
            <div className={"font-bold drop-shadow-md text-center mb-3"}>{t("Download")}</div>
            <DownloadButtons includeWeb />
          </div>
        </div>
      </div>

    </Container >
  );
}

export default Cta;