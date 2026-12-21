import React, { useEffect, useState } from 'react';
import { errorMessage, organizationRequest, tags } from '../lib/organizations';

const field = 'mt-1.5 block min-h-11 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-base font-normal dark:border-gray-600 dark:bg-trueGray-800';
const primary = 'block w-full rounded-lg bg-sky-700 px-4 py-3 text-center font-bold text-white hover:bg-sky-800 disabled:opacity-50 dark:bg-sky-300 dark:text-sky-950';

type Props = {
    name: string;
    invitation?: { code: string; tag: string };
    temporary?: { account: string; password: string };
    cancel?: () => void;
};

export default function OrganizationSetup({ name, invitation, temporary, cancel }: Props) {
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);
    const [done, setDone] = useState(false);
    const [version, setVersion] = useState('');
    useEffect(() => {
        const controller = new AbortController();
        organizationRequest<{ version: string }>('terms', undefined, controller.signal)
            .then(data => setVersion(data.version))
            .catch(err => {
                if (!controller.signal.aborted) setError(errorMessage(err));
            });
        return () => controller.abort();
    }, []);
    const submit = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (busy || !version) return;
        const data = new FormData(event.currentTarget);
        data.set('agreementVersion', version);
        if (data.get('newPassword') !== data.get('confirmPassword')) {
            setError('兩次輸入的密碼不相同。');
            return;
        }
        data.delete('confirmPassword');
        if (invitation) {
            data.set('code', invitation.code);
            data.set('password', data.get('newPassword') as string);
            data.delete('newPassword');
        } else if (temporary) {
            data.set('account', temporary.account);
            data.set('password', temporary.password);
        }
        setError('');
        setBusy(true);
        try {
            await organizationRequest(invitation ? 'register' : 'activate', data);
            setDone(true);
        } catch (err) {
            setError(errorMessage(err));
        } finally {
            setBusy(false);
        }
    };
    return (
        <div className="space-y-5">
            <header>
                <h1 className="text-xl font-bold">{done ? (invitation ? '註冊成功' : '已設定新密碼') : (invitation ? '註冊組織帳號' : '設定新密碼')}</h1>
                <p className="mt-2 break-words text-sky-800 dark:text-sky-200">{name} · {invitation ? tags[invitation.tag] : temporary?.account}</p>
            </header>
            {done ? <>
                <p role="status">請使用剛設定的密碼登入。</p>
                <a className={primary} href="/clubsignin">返回組織登入</a>
            </> : <form onSubmit={submit} className="space-y-4 text-sm font-bold">
                {invitation ? <>
                    <label className="block">登入帳號
                        <input autoComplete="username" name="account" required pattern="[A-Za-z0-9]{3,30}" placeholder="3 至 30 個英文字母或數字" className={field} />
                    </label>
                    <label className="block">組織 Logo · JPG 或 PNG，最多 2 MB
                        <input name="logo" type="file" required accept="image/jpeg,image/png" className={field + ' text-sm'} />
                    </label>
                </> : <p className="font-normal">臨時密碼只供交接。請設定只有現任負責人知道的新密碼。</p>}
                <label className="block">新密碼
                    <input name="newPassword" type="password" required minLength={15} maxLength={128} autoComplete="new-password" className={field} />
                </label>
                <p className="font-normal leading-6">請使用 15 至 128 個字元。建議使用密碼管理器產生隨機密碼，或組合多個無關的詞語。</p>
                <label className="block">確認新密碼
                    <input name="confirmPassword" type="password" required minLength={15} maxLength={128} autoComplete="new-password" className={field} />
                </label>
                <label className="flex items-start gap-2 font-normal leading-6">
                    <input type="checkbox" required disabled={!version} name="agree" value="yes" className="mt-1 h-4 w-4 shrink-0" />
                    {version ? <span>我已閱讀並同意<a href={'/api/v2/policies/read/terms?version=' + encodeURIComponent(version)} target="_blank" rel="noopener noreferrer" className="text-sky-700 underline dark:text-sky-300">《ARK ALL 服務條款》（{version}）</a>，包括社團及組織帳號條款。</span> : !error && '正在載入服務條款…'}
                </label>
                {error && <p role="alert" className="text-red-700 dark:text-red-300">{error}</p>}
                <button type="submit" disabled={busy || !version} className={primary}>{busy ? '正在儲存…' : invitation ? '完成註冊' : '儲存新密碼'}</button>
                {cancel && <button disabled={busy} type="button" className="w-full py-2" onClick={cancel}>取消並返回登入</button>}
            </form>}
        </div>
    );
}
