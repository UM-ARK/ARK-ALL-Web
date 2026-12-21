// 包引用
import React from 'react';
import { useTranslation } from "react-i18next";
import { SubmitHandler, useForm } from "react-hook-form";

// 本地引用
import OrganizationSetup from '../components/OrganizationSetup';
import Container from '../components/container';
import { clubSignIn } from '../lib/authentication';
import { ARKTextInput } from '../components/uiComponents/Inputs';
import { ARKMain } from '../components/uiComponents/ContentBlock';
import { IClubSignin } from '../types/index.d';
import { useRouter } from 'next/router';
import { useLoginStore } from '../states/state';
import { useClubWorkspaceAccess } from '../hooks/useClubWorkspaceAccess';
import { getClubManagementCopy } from '../utils/clubManagementCopy';

const ClubLogin = () => {
    const { t, i18n } = useTranslation();
    const copy = getClubManagementCopy(i18n.resolvedLanguage);
    const router = useRouter();

    const setLogin = useLoginStore(state => state.setLogin);
    const { hasSessionCandidate, openClubWorkspace } = useClubWorkspaceAccess();

    const [temporary, setTemporary] = React.useState<IClubSignin & { name: string } | null>(null);
    const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<IClubSignin & { agreeTA: boolean }>();

    const onSubmit: SubmitHandler<IClubSignin> = async (_data: IClubSignin & { agreeTA: boolean }) => {
        const { agreeTA, ...data } = _data;
        return clubSignIn(data, {
            router, setLogin,
            onTemporary: name => {
                setTemporary({ ...data, name });
                reset();
            },
        });
    };

    if (temporary) {
        return (
            <ARKMain title={t("ClubSignin")} withOutMargin={true}>
                <div className="mx-auto mt-16 max-w-md rounded-2xl bg-white p-6 shadow-sm dark:bg-trueGray-800">
                    <OrganizationSetup name={temporary.name} temporary={temporary} cancel={() => setTemporary(null)} />
                </div>
            </ARKMain>
        );
    }

    return (
        <ARKMain title={t("ClubSignin")} withOutMargin={true}>
            <div>
                <Container className="flex flex-col w-full h-full items-center justify-center">
                    {/* UI Block*/}
                    <div className="block p-5 pb-10 mt-20 bg-themeColorUltraLight dark:bg-gray-800 drop-shadow-xl rounded-lg items-center justify-center min-[500px]:min-w-96 max-[409px]:w-[95%]">

                        {/* 標題 */}
                        <div className="text-2xl text-themeColor font-semibold mb-8 text-center">
                            <h1>{t("CLUB_LOGIN")}</h1>
                        </div>

                        {process.env.NEXT_PUBLIC_ADMIN_SANDBOX === '1' && <p className="mb-4 text-center font-bold">本機沙盒 · 只限測試帳號</p>}
                        {process.env.NEXT_PUBLIC_ADMIN_SANDBOX !== '1' && hasSessionCandidate && (
                            <button
                                type="button"
                                onClick={openClubWorkspace}
                                className="mb-6 w-full rounded-lg border border-black/10 bg-white px-4 py-3 font-bold text-gray-800 transition-colors hover:bg-gray-50 dark:border-white/15 dark:bg-trueGray-800 dark:text-gray-100 dark:hover:bg-trueGray-700"
                            >
                                {copy.continueWorkspace}
                            </button>
                        )}

                        {/* 登錄表單 */}
                        <div className="flex felx-col items-center justify-center">
                            <form className={"block space-y-4"} onSubmit={handleSubmit(onSubmit)}>

                                {/* 賬號 */}
                                <ARKTextInput
                                    base={{ placeholder: t("CLUB_ACCOUNT"), isRequired: true }}
                                    regName={"account"}
                                    thisErr={errors.account}
                                    errText={"請輸入賬號"}
                                    register={register}
                                />

                                {/* 密碼 */}
                                <ARKTextInput
                                    base={{ placeholder: t("CLUB_PWD"), type: "password", isRequired: true }}
                                    regName={"password"}
                                    thisErr={errors.password}
                                    errText={"請輸入密碼"}
                                    register={register}
                                />

                                {/* 登錄 */}
                                <button
                                    className="block mt-10 w-full bg-themeColor py-2 px-10 rounded-lg text-white font-bold hover:bg-themeColorLight hover:scale-105 transition-all"
                                    disabled={isSubmitting} type={"submit"}>
                                    {t("BTN_LOGIN")}
                                </button>

                                {/*用戶協議 */}
                                <div className={"flex flex-col justify-center"}>
                                    <label className={"flex flex-wrap items-center gap-2 text-sm cursor-pointer"}>
                                        <input
                                            type={"checkbox"}
                                            className={"mr-2 cursor-pointer"}
                                            {...register("agreeTA", { required: "您需要同意該協議以登錄賬號。" })} />
                                        <span className={"opacity-80 font-bold"}>
                                            {t(`User_Agreement_Preamble`)}
                                            <a href={i18n.resolvedLanguage === 'en' ? '/terms?language=en-US' : '/terms'} target="_blank" rel="noopener noreferrer" className={"site-nav-link text-sky-700 dark:text-sky-300"}>
                                                {`《ARK ALL ${t("Terms")}》`}
                                            </a>
                                        </span>
                                    </label>
                                    {errors.agreeTA && (
                                        <p className={"text-alert text-sm font-bold text-center"}>
                                            {errors.agreeTA?.message || "未正確輸入！"}
                                        </p>
                                    )}
                                </div>

                            </form>

                        </div>



                    </div>
                </Container>
            </div>
        </ARKMain>
    );

};




// 導航欄、頁腳由 _app 的公開頁佈局統一渲染，換頁時不重新掛載
ClubLogin.layout = { navbar: { selected: "ClubSignin" }, popup: false };

export default ClubLogin;
