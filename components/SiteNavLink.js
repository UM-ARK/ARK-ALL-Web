import Link from "next/link";
import { useTranslation } from "react-i18next";

export default function SiteNavLink({ menu, selected, clubAccess, className = "" }) {
  const { t } = useTranslation();
  const isClub = menu === "ClubSignin";
  const showWorkspace = isClub && clubAccess.hasSessionCandidate;
  const href = menu === "Home" ? "/" : showWorkspace ? "/club/clubInfo" : "/" + menu.toLowerCase();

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
