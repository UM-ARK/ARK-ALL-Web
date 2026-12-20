import Link from "next/link";
import { useTranslation } from "react-i18next";

export default function SiteNavLink({ menu, selected, clubAccess, className = "" }) {
  const { t, i18n } = useTranslation();
  const isClub = menu === "ClubSignin";
  const showWorkspace = isClub && clubAccess.hasSessionCandidate;
  const href = menu === "Home" ? "/" : showWorkspace ? "/club/clubInfo" : "/" + menu.toLowerCase();

  // 公開文件由後端直接提供 HTML，讓瀏覽器開啟固定網址。
  if (menu === "Terms" || menu === "Privacy" || menu === "Guidelines") {
    const language = i18n.resolvedLanguage === "en" ? "?language=en-US" : "";
    return <a href={href + language} className={`site-nav-link ${className}`}>{t(menu)}</a>;
  }

  return (
    <Link
      href={href}
      aria-current={selected === menu ? "page" : undefined}
      className={`site-nav-link ${className}`}
      onClick={isClub ? (event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        clubAccess.openClubWorkspace();
      } : undefined}
    >
      {showWorkspace ? clubAccess.workspaceLabel : t(menu === "Home" ? "PG_HOME" : menu)}
    </Link>
  );
}
