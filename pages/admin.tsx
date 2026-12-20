import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { GetServerSideProps } from 'next';
import Head from 'next/head';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRightIcon, ShieldCheckIcon, SpinnerGapIcon, SignOutIcon, UsersIcon, FilesIcon, BuildingsIcon } from '@phosphor-icons/react';
import AdminOrganizations from '../components/AdminOrganizations';
import AdminPolicies from '../components/AdminPolicies';
import AdminIconButton from '../components/AdminIconButton';
import { RoleInfo } from '../components/AdminRoles';

import AdminMembers from '../components/AdminMembers';
import { AdminAccount, expiryLabel, roles } from '../lib/adminMembers';

const loginErrors = {
    unavailable: 'Microsoft 管理員登入暫時未能使用，請稍後再試。',
    invalid: '登入要求或邀請已失效。請重新登入，或向管理員索取新連結。',
    forbidden: '這個帳號沒有有效的管理權限。請使用獲邀的帳號，或聯絡管理員。',
    two_factor: '未能完成 Microsoft 多重驗證，請重新登入或聯絡管理員。',
    pending: '已收到你的申請。請等候管理員核實身份並批准，再回來登入。',
    cancelled: '已取消登入。',
};

type Props = { loginError: string | null };
type Status = 'loading' | 'unconfigured' | 'signedOut' | 'failed' | 'signedIn';

export const getServerSideProps: GetServerSideProps<Props> = async ({ res, query }) => {
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('Referrer-Policy', 'same-origin');
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    res.setHeader('Content-Security-Policy', process.env.NODE_ENV === 'development' && process.env.ARK_ADMIN_SANDBOX === '1'
        ? "frame-ancestors 'none'; connect-src 'self' ws://127.0.0.1:3080; form-action 'self'; base-uri 'self'"
        : "frame-ancestors 'none'");
    const code = query.error;
    const loginError = typeof code === 'string' && Object.prototype.hasOwnProperty.call(loginErrors, code)
        ? loginErrors[code as keyof typeof loginErrors]
        : null;
    return { props: { loginError } };
};

const actionClass = 'flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-sky-700 px-4 py-3 font-bold text-white transition-colors hover:bg-sky-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-themeColor disabled:opacity-60 dark:bg-sky-300 dark:text-sky-950 dark:hover:bg-sky-200';

export default function Admin({ loginError }: Props) {
    const [status, setStatus] = useState<Status>('loading');
    const [account, setAccount] = useState<AdminAccount | null>(null);
    const [sandbox, setSandbox] = useState(false);
    const [panel, setPanel] = useState<'members' | 'organizations' | 'policies'>('members');
    const [openedPolicies, setOpenedPolicies] = useState(false);
    const [invitation, setInvitation] = useState('');
    const [pendingOid, setPendingOid] = useState('');
    const [notice, setNotice] = useState(loginError);
    const [signingOut, setSigningOut] = useState(false);
    const activeRequest = useRef<AbortController | null>(null);

    // 管理員身份只由伺服器確認，不沿用社團登入狀態或儲存憑證。
    const requestSession = useCallback(async (logout: boolean) => {
        if (activeRequest.current) {
            if (!logout) return;
            activeRequest.current.abort();
        }
        const controller = new AbortController();
        activeRequest.current = controller;
        const timeout = window.setTimeout(() => controller.abort(), 12000);
        if (logout) {
            setSigningOut(true);
            setNotice(null);
        }
        try {
            const response = await fetch(logout ? '/api/v2/admin/logout' : '/api/v2/admin/session', {
                method: logout ? 'POST' : 'GET',
                credentials: 'same-origin',
                referrerPolicy: 'same-origin',
                redirect: 'error',
                cache: 'no-store',
                signal: controller.signal,
            });
            if (!response.ok) throw new Error();
            const session = await response.json();
            if (activeRequest.current !== controller) return;
            if (typeof session?.configured !== 'boolean' || typeof session.authenticated !== 'boolean') {
                throw new Error();
            }
            setSandbox(session.sandbox === true);
            setPendingOid(typeof session.pendingOid === 'string' ? session.pendingOid : '');
            if (session.authenticated) {
                if (logout || !session.configured || typeof session.user?.id !== 'string' || !session.user.id ||
                    !Object.prototype.hasOwnProperty.call(roles, session.user.role)) {
                    throw new Error();
                }
                setAccount(session.user);
                setNotice(null);
                setStatus('signedIn');
            } else {
                setAccount(null);
                setPanel('members');
                setOpenedPolicies(false);
                setStatus(session.configured ? 'signedOut' : 'unconfigured');
            }
        } catch {
            if (activeRequest.current !== controller) return;
            if (logout) {
                setNotice('未能確認登出，請再試一次。');
            } else {
                setAccount(null);
                setStatus('failed');
            }
        } finally {
            window.clearTimeout(timeout);
            if (activeRequest.current === controller) {
                activeRequest.current = null;
                setSigningOut(false);
            }
        }
    }, []);

    useEffect(() => {
        // 邀請只在這次頁面停留期間有效，避免連結出現在之後的瀏覽紀錄。
        const readInvitation = () => {
            const code = new URLSearchParams(window.location.hash.slice(1)).get('invite');
            if (code === null) return;
            const { pathname, search } = window.location;
            const clean = pathname + search;
            window.history.replaceState({ ...window.history.state, as: clean }, '', clean);
            const valid = /^[A-Za-z0-9_-]{43}$/.test(code);
            setInvitation(valid ? code : '');
            setNotice(valid ? null : loginErrors.invalid);
        };
        readInvitation();
        window.addEventListener('hashchange', readInvitation);
        const refresh = () => {
            if (document.visibilityState === 'visible') void requestSession(false);
        };
        const restore = (event: PageTransitionEvent) => {
            if (event.persisted) refresh();
        };
        refresh();
        window.addEventListener('pageshow', restore);
        document.addEventListener('visibilitychange', refresh);
        return () => {
            window.removeEventListener('hashchange', readInvitation);
            window.removeEventListener('pageshow', restore);
            document.removeEventListener('visibilitychange', refresh);
            activeRequest.current?.abort();
            activeRequest.current = null;
        };
    }, [requestSession]);

    useEffect(() => {
        if (status !== 'signedIn' && !pendingOid) return;
        const timer = window.setInterval(() => {
            if (document.visibilityState === 'visible') void requestSession(false);
        }, 60000);
        return () => window.clearInterval(timer);
    }, [status, pendingOid, requestSession]);

    const signedIn = status === 'signedIn' && !!account;
    const owner = signedIn && account.role === 'owner';
    const compliance = signedIn && account.role === 'compliance';
    const policiesVisible = compliance || (owner && panel === 'policies');
    const expire = useCallback(() => {
        setAccount(null);
        setStatus('signedOut');
        setNotice('管理權限已變更或登入已過期，請重新登入。');
    }, []);
    const descriptions = {
        loading: '正在確認管理員身份…',
        failed: '暫時無法確認登入狀態，請檢查網絡再試。',
        unconfigured: '管理員登入尚未開放，請稍後再試。',
        signedOut: invitation
            ? '你收到一份管理員邀請。請用自己的帳號提交申請，待超級管理員核實並批准。'
            : '僅供已獲授權的管理員使用。首次申請請先開啟邀請連結。',
        signedIn: invitation
            ? '你已登入。若要以其他帳號接受邀請，請先登出管理後台。'
            : account ? '管理權限 · ' + expiryLabel(account.expiresAt) : '',
    };

    return (
        <>
            <Head>
                <title>管理後台 | ARK ALL</title>
                <meta name="robots" content="noindex, nofollow" />
            </Head>
            <main className={`grid min-h-screen justify-items-center bg-sky-50/60 px-3 py-5 text-gray-900 dark:bg-trueGray-900 dark:text-gray-100 sm:px-6 sm:py-9 ${signedIn ? 'items-start' : 'items-center'}`}>
                <section aria-labelledby="admin-title" className={`min-w-0 w-full ${signedIn ? 'max-w-5xl' : 'max-w-md'} rounded-3xl border border-sky-100 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-trueGray-800 sm:p-8`}>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                    <Link href="/" className="site-icon-link inline-flex items-center gap-3 text-lg font-bold text-sky-700 dark:text-sky-300">
                        <Image priority src="/img/logo.png" width={32} height={32} alt="" className="rounded-md" />
                        <span className={signedIn ? 'sr-only sm:not-sr-only' : ''}>ARK ALL</span>
                    </Link>
                    {sandbox && (
                        <span title="只使用虛構帳號" className="inline-flex rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-900 dark:bg-amber-900/40 dark:text-amber-200">
                            本機沙盒
                        </span>
                    )}
                        {signedIn && (
                            <div className="ml-auto flex min-w-0 items-center gap-2">
                                <div className="text-right text-sm" title={expiryLabel(account.expiresAt)}>
                                    <strong className="block break-all">{account.name || '已登入'}</strong>
                                    <span className="text-xs text-sky-700 dark:text-sky-300">{roles[account.role]}{account.expiresAt && ' · ' + expiryLabel(account.expiresAt)}</span>
                                </div>
                                <AdminIconButton label="登出管理後台" disabled={signingOut} onClick={() => requestSession(true)}>
                                    <SignOutIcon size={21} aria-hidden />
                                </AdminIconButton>
                            </div>
                        )}
                    </div>
                    <div className="mb-4 mt-6 flex flex-wrap items-center justify-between gap-3">
                        <h1 id="admin-title" className={owner ? 'sr-only text-2xl font-bold sm:not-sr-only' : 'text-2xl font-bold'}>管理後台</h1>
                        {owner ? (
                            <nav aria-label="後台功能" className="flex w-full justify-evenly gap-1 rounded-xl bg-gray-100 p-1 text-xs sm:text-sm font-semibold dark:bg-black/20 sm:w-auto">
                                {(['members', 'organizations', 'policies'] as const).map(key => (
                                    <button key={key} type="button" aria-pressed={panel === key}
                                        className={`inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-1 sm:flex-none sm:px-3 ${panel === key ? 'bg-white text-sky-800 shadow-sm dark:bg-trueGray-700 dark:text-sky-200' : 'text-gray-600 hover:text-sky-700 dark:text-gray-300'}`}
                                        onClick={() => { setPanel(key); if (key === 'policies') setOpenedPolicies(true); }}>
                                        <span className="hidden sm:inline-flex" aria-hidden>{key === 'members' ? <UsersIcon size={19} /> : key === 'organizations' ? <BuildingsIcon size={19} /> : <FilesIcon size={19} />}</span>
                                        {key === 'members' ? '成員與權限' : key === 'organizations' ? '組織管理' : '條款與政策'}
                                    </button>
                                ))}
                            </nav>
                        ) : <ShieldCheckIcon size={30} weight="duotone" aria-hidden className="text-themeColor dark:text-sky-300" />}
                    </div>
                    <div role="status" className={`space-y-4 text-base leading-7 text-gray-600 dark:text-gray-300 ${signedIn ? '' : 'mb-7'}`}>
                        {(!signedIn || invitation) && <p>{descriptions[status]}</p>}
                        {status === 'signedOut' && (
                            <p className="text-sm leading-6">
                                {sandbox
                                    ? '只使用本機測試身份，不會連接 Microsoft 或正式站。'
                                    : '登入時，Microsoft 會將姓名、目錄及帳號識別碼、驗證狀態傳至 ARK 位於新加坡的伺服器，用於核實身份和管理權限。'}
                            </p>
                        )}
                        {status === 'signedOut' && pendingOid && (
                            <p className="rounded-xl bg-sky-50 p-3 text-sm leading-6 dark:bg-sky-950">
                                請私下將以下帳號識別碼交給邀請人核對。此頁只會短暫顯示。
                                <code className="mt-1 block select-all break-all">{pendingOid}</code>
                            </p>
                        )}
                        {notice && (signedIn || status === 'signedOut') && (
                            <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-900/30 dark:text-amber-200">{notice}</p>
                        )}
                    </div>
                    {status === 'loading' && <SpinnerGapIcon aria-hidden="true" size={28} className="mx-auto motion-safe:animate-spin" />}
                    {status === 'signedOut' && (
                        <form action="/api/v2/admin/login" method="post" autoComplete="off">
                            {invitation && <input type="hidden" name="invitation" value={invitation} />}
                            {sandbox && (
                                <label className="mb-5 block text-sm font-bold">
                                    測試身份
                                    <select key={invitation ? 'invited' : 'default'} name="sandboxIdentity" defaultValue={invitation ? 'member' : 'owner'}
                                        className="mt-2 block w-full rounded-xl border border-gray-300 bg-transparent p-3 text-base dark:border-gray-600 dark:bg-trueGray-800">
                                        <option value="owner">超級管理員</option>
                                        <option value="member">受邀成員</option>
                                    </select>
                                </label>
                            )}
                            <button type="submit" className={actionClass}>
                                {sandbox ? '以測試身份繼續' : '使用 Microsoft 登入'} <ArrowRightIcon aria-hidden="true" size={20} />
                            </button>
                        </form>
                    )}
                    {signedIn && !signingOut && (
                        <div key={account.id}>
                            {owner && <div hidden={panel !== 'members'} className="border-t border-gray-200 dark:border-white/10"><AdminMembers onExpired={expire} /></div>}
                            {(compliance || (owner && openedPolicies)) && <div hidden={!policiesVisible}><AdminPolicies sandbox={sandbox} onExpired={expire} /></div>}
                            {(account.role === 'operations' || (owner && panel === 'organizations')) && (
                                <AdminOrganizations owner={owner} sandbox={sandbox} onExpired={expire} />
                            )}
                            {!owner && !compliance && account.role !== 'operations' && <RoleInfo role={account.role} />}
                        </div>
                    )}
                    {(status === 'failed' || status === 'unconfigured') && (
                        <button type="button" className={actionClass} onClick={() => { setStatus('loading'); void requestSession(false); }}>
                            重新連線
                        </button>
                    )}
                    {!signedIn && <Link href="/" className="site-nav-link mx-auto mt-5 block w-fit text-sm">返回官網</Link>}
                </section>
            </main>
        </>
    );
}
