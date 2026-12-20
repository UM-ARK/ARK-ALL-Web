import React from "react";
import { useTranslation } from "react-i18next";
import { useLangStore } from "../../../states/state";

const langBtnData = [
    { text: "中", value: "zh" as const },
    { text: "En", value: "en" as const },
    { text: "日", value: "ja" as const },
];

const LanguageSwitcher = () => {
    const { i18n } = useTranslation();
    const curLang = useLangStore((state) => state.curLang);
    const setLang = useLangStore((state) => state.setLang);

    const handleLanguageChange = (selectedLanguage: "zh" | "en" | "ja") => {
        setLang(selectedLanguage);
        i18n.changeLanguage(selectedLanguage);
    };

    return (
        <div className="flex items-center justify-between w-36 min-[901px]:w-24">
            {langBtnData.map((item) => (
                <button
                    type="button"
                    key={item.value}
                    lang={item.value}
                    aria-pressed={curLang === item.value}
                    onClick={() => handleLanguageChange(item.value)}
                    className="site-nav-link flex-1 py-2 font-medium max-[900px]:text-xl"
                >
                    {item.text}
                </button>
            ))}
        </div>
    );
};

export default LanguageSwitcher;
