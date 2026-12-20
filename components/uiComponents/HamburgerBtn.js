import { ListIcon, XIcon } from "@phosphor-icons/react";
import { useTranslation } from "react-i18next";

// 開合狀態由導航欄控制，換頁收起菜單時圖標能同步復原
export const HamburgerBtn = (props) => {
    const { t } = useTranslation();
    const { isOpen: m_isOpen, setMobileMenuOpen } = props;
    const handleClick = () => {
        setMobileMenuOpen(!m_isOpen);
    };
    const MenuIcon = m_isOpen ? XIcon : ListIcon;
    return (
        <button
            type="button"
            aria-label={t("Menu")}
            aria-expanded={m_isOpen}
            className="site-icon-link mr-5 flex h-12 w-12 items-center justify-center lg:hidden text-trueGray-700 dark:text-white"
            onClick={handleClick}
        >
            <MenuIcon aria-hidden="true" size={24} />
        </button>
    );
}
