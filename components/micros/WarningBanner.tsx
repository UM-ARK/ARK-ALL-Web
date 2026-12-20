import React, { useState, useRef } from 'react';
import { XCircleIcon } from "@phosphor-icons/react";
import { useTranslation } from 'react-i18next';
import { useDisplayWarningBannerStore } from '../../states/state';

const WarningBanner = () => {
    const { t } = useTranslation();

    const { display, setDisplay } = useDisplayWarningBannerStore();

    return (

        process.env.NODE_ENV == 'development' && (
            <div
                className={`w-full flex flex-row justify-between items-center bg-alert px-3 py-2 ${display == "false" && "hidden"} transition-all`}>
                <p className="text-white">
                    <strong>{`${t("WARNING")}:`}</strong> {t("WRN_LOCAL_SERVER")}
                </p>
                <button
                    type="button"
                    aria-label={t("Close")}
                    className="text-white hover:scale-105 transition-all"
                    onClick={() => setDisplay("false")}
                >
                    <XCircleIcon aria-hidden="true" size={20} />
                </button>
            </div>
        )

    );
}

export default WarningBanner;