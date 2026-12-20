import React, { useEffect, useState } from 'react';
import Head from 'next/head';
import type { GetServerSideProps } from 'next';
import OrganizationSetup from '../components/OrganizationSetup';
import { errorMessage, organizationRequest } from '../lib/organizations';

export const getServerSideProps: GetServerSideProps = async ({ res }) => {
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('Content-Security-Policy', "frame-ancestors 'none'; form-action 'self'; base-uri 'self'");
    return { props: {} };
};

export default function ClubRegister() {
    const [code, setCode] = useState('');
    const [info, setInfo] = useState<{ name: string; tag: string } | null>(null);
    const [error, setError] = useState('');
    useEffect(() => {
        const read = () => {
            const value = new URLSearchParams(location.hash.slice(1)).get('invite');
            if (!value) return;
            history.replaceState({ ...history.state, as: location.pathname }, '', location.pathname);
            setCode(value);
            setInfo(null);
            setError('');
        };
        read();
        window.addEventListener('hashchange', read);
        return () => window.removeEventListener('hashchange', read);
    }, []);
    useEffect(() => {
        if (!code) return;
        const controller = new AbortController();
        const data = new FormData();
        data.set('code', code);
        organizationRequest<{ name: string; tag: string }>('preview', data, controller.signal)
            .then(result => { if (!controller.signal.aborted) setInfo(result); })
            .catch(err => { if (!controller.signal.aborted) setError(errorMessage(err)); });
        return () => controller.abort();
    }, [code]);
    return (
        <main className="grid min-h-screen place-items-center bg-sky-50/60 px-4 py-8 text-gray-900 dark:bg-trueGray-900 dark:text-gray-100">
            <Head><title>組織註冊 | ARK ALL</title><meta name="robots" content="noindex,nofollow" /></Head>
            <section className="w-full min-w-0 max-w-md rounded-3xl border border-sky-100 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-trueGray-800">
                <p className="mb-5 font-bold text-sky-700 dark:text-sky-300">ARK ALL {process.env.NEXT_PUBLIC_ADMIN_SANDBOX === '1' && ' · 本機沙盒'}</p>
                {info ? <OrganizationSetup name={info.name} invitation={{ code, tag: info.tag }} />
                    : <p role="status">{error || (code ? '正在讀取邀請…' : '請從管理員提供的完整邀請連結開啟此頁。')}</p>}
            </section>
        </main>
    );
}
