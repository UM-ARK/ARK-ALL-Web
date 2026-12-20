import { CaretLeftIcon } from "@phosphor-icons/react";
import WarningBanner from "components/micros/WarningBanner";
import { useTranslation } from "react-i18next";
import Link from "next/link";
import NavbarTools from "./uiComponents/NavbarTools/NavbarTools";

const NavBarSecondary = (props) => {
    const { t } = useTranslation();
    const returnStr = props.returnStr ? props.returnStr : t("PG_HOME");
    const returnContent = <>
        <span className="flex flex-col justify-center">
            <CaretLeftIcon aria-hidden="true" className="w-5 h-5" />
        </span>
        <span>{returnStr}</span>
    </>;

    return (
        <div className="w-full mb-5">
            <div className="flex justify-between items-center mb-10">
                {props.onReturn ? (
                    <button type="button" className="site-nav-link flex items-center text-xl font-bold" onClick={props.onReturn}>
                        {returnContent}
                    </button>
                ) : (
                    <Link href={props.returnLocation} className="site-nav-link flex items-center text-xl font-bold">
                        {returnContent}
                    </Link>
                )}
                <NavbarTools mode={"PC"} />
            </div>
            <WarningBanner />
        </div>
    );
}

export default NavBarSecondary;
