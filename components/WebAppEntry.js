import { GlobeHemisphereWestIcon } from "@phosphor-icons/react";
import { useTranslation } from "react-i18next";
import { WEBAPP_URL } from "../utils/pathMap";
import HomeEntryLink from "./limited/HomeEntryLink";

// 網頁版入口卡片：用於首頁與安裝頁
const WebAppEntry = ({ className = "" }) => {
  const { t } = useTranslation();

  return (
    <HomeEntryLink
      href={WEBAPP_URL}
      icon={GlobeHemisphereWestIcon}
      title={t("WebApp_title")}
      badge={t("WebApp_badge")}
      description={t("WebApp_desc")}
      action={`${t("WebApp_btn")} · umall.one/webAPP`}
      className={className}
    />
  );
};

export default WebAppEntry;
