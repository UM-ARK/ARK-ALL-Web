import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image"
import { useRouter } from "next/router";

import WarningBanner from "/components/micros/WarningBanner";
import { HamburgerBtn } from "components/uiComponents/HamburgerBtn"

import SiteNavLink from "./SiteNavLink";
import NavbarTools from "./uiComponents/NavbarTools/NavbarTools";
import LanguageSwitcher from "./uiComponents/NavbarTools/LanguageSwitcher";
import ThemeChanger from "./uiComponents/NavbarTools/DarkSwitch";
import { useClubWorkspaceAccess } from "../hooks/useClubWorkspaceAccess";

const navigation = [
  "Home",
  "Install",
  "ClubSignin",
  "Tutorial",
  "QA",
  "About_us",
];

const Navbar = (props) => {
  const { selected = "", fixed, hideLogoTextBeforeScroll = false } = props;
  const router = useRouter();
  const clubAccess = useClubWorkspaceAccess();

  /** 移動menu是否打開 */
  const [m_mobileMenuOpen, setMobileMenuOpen] = useState(false);

  /** 監聽瀏覽器窗口滾動高度 */
  const [m_atTop, setAtTop] = useState(true);

  const handleScroll = () => {
    const position = window.scrollY;
    setAtTop(position == 0);
  }

  useEffect(() => {
    window.addEventListener('scroll', handleScroll, { passive: true });

    return () => {
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);

  // 導航欄在頁面之間共用、不會重新掛載，換頁後需手動收起移動端菜單並同步滾動位置
  useEffect(() => {
    const handleRouteChangeComplete = () => {
      setMobileMenuOpen(false);
      handleScroll();
    };
    router.events.on('routeChangeComplete', handleRouteChangeComplete);

    return () => {
      router.events.off('routeChangeComplete', handleRouteChangeComplete);
    };
  }, [router.events]);

  const renderMenu = (mobile) => navigation.map((menu) => (
    <li key={menu}>
      <SiteNavLink
        menu={menu}
        selected={selected}
        clubAccess={clubAccess}
        className={mobile
          ? "block w-full px-4 py-5 text-2xl"
          : "inline-block px-4 py-2 text-lg min-[1550px]:w-[180px]"}
      />
    </li>
  ));

  return (
    <div className={`${fixed ? "fixed" : "sticky"} top-0 w-full ${m_atTop && !m_mobileMenuOpen ? "" : "backdrop-blur-3xl bg-[#ffffff99] dark:bg-[#17171799]"} z-[99] transition-all`}>
      <nav className="container relative w-full flex flex-wrap items-center justify-between pt-4 py-4 px-0 mx-auto lg:justify-between xl:px-0 ">

        {/* Logo and Mobile Menu  */}
        <div className="flex flex-wrap items-center justify-between w-full lg:w-auto gap-1">
          {/* Logo */}
          <Link href="/" className={`mx-5`}>
            <div className="flex flex-row items-left space-x-5 text-2xl font-medium text-indigo-500 dark:text-gray-100">
              <Image
                src="/img/logo.png"
                alt="N"
                width="32"
                height="32"
                className="w-8 rounded-md"
              />
              <div className={`max-[1280px]:hidden text-themeColor font-bold opacity-${(hideLogoTextBeforeScroll && m_atTop) ? "0" : "100"} transition-all`}>
                ARK ALL
              </div>
            </div>
          </Link>

          {/** 語言、主題切換 */}
          <div className={`lg:hidden`}>
            <LanguageSwitcher />
          </div>

          {/* Hamburger */}
          <HamburgerBtn isOpen={m_mobileMenuOpen} setMobileMenuOpen={setMobileMenuOpen} />
        </div>

        {/* menu  */}
        <div className="hidden text-center lg:flex lg:items-center">
          <ul className="items-center justify-end flex-1 pt-6 list-none lg:pt-0 lg:flex gap-3">
            {renderMenu(false)}
          </ul>
        </div>

        <NavbarTools mode={"PC"} />
      </nav>

      <WarningBanner />

      {/* 移動端menu */}
      <div inert={m_mobileMenuOpen ? undefined : ""} className={`lg:hidden w-full items-center text-center 
                        ${!m_mobileMenuOpen ? "max-h-0" : "max-h-[600px]"} 
                        overflow-clip 
                        transition-all`}>
        <ul className={`items-center justify-end flex-1 list-none lg:pt-0 lg:flex gap-7 pb-5`}>
          <li>
            {/** 語言、主題切換 */}
            <div className={`flex flex-row`}>
              <div className={`mx-auto`}>
                <ThemeChanger />
              </div>
            </div>
          </li>
          {renderMenu(true)}
        </ul>
      </div>
    </div>
  );
}

export default Navbar;
