import { HandHeartIcon } from "@phosphor-icons/react";
import HomeEntryLink from "./limited/HomeEntryLink";
import { useTranslation } from "react-i18next";

const SupportArkCard = ({ className = "" }) => {
  const { t } = useTranslation();

  return (
    <HomeEntryLink
      href="https://github.com/UM-ARK/Donate"
      icon={HandHeartIcon}
      tone="alert"
      title={t("Support_ark_title")}
      description={t("Support_ark_desc")}
      action={t("Support_ark_details")}
      className={className}
    />
  );
};

export default SupportArkCard;
