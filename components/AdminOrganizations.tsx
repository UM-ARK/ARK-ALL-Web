import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowClockwiseIcon, BuildingsIcon, CaretDownIcon, CopyIcon, PlusIcon, UserPlusIcon } from '@phosphor-icons/react';
import AdminIconButton from './AdminIconButton';
import { displayTime } from '../lib/adminMembers';
import { AccessExpired, Directory, errorMessage, Organization, organizationRequest, Receipt, tags } from '../lib/organizations';

const primary = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-sky-700 px-4 py-2 text-sm font-bold text-white hover:bg-sky-800 disabled:opacity-50 dark:bg-sky-300 dark:text-sky-950';
const secondary = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-gray-300 px-3 py-2 text-sm font-bold text-sky-800 hover:bg-sky-50 disabled:opacity-50 dark:border-white/20 dark:text-sky-200 dark:hover:bg-sky-950';
const field = 'block min-h-11 w-full min-w-0 rounded-lg border border-gray-300 bg-white px-3 py-2 text-base font-normal dark:border-gray-600 dark:bg-trueGray-800';
const muted = 'text-sm leading-6 text-gray-600 dark:text-gray-300';
const box = 'space-y-4 rounded-2xl bg-gray-50 p-4 dark:bg-black/20';
const states: Record<string, string> = { active: '正常', temporary: '待改密碼', expired: '臨時密碼已過期', disabled: '已停用' };
const invites: Record<string, string> = { pending: '待註冊', processing: '註冊中', cancelled: '已取消', used: '已註冊', expired: '已過期' };
const actions: Record<string, string> = {
    invite: '建立邀請', refresh: '更新邀請連結', cancel: '取消邀請', create: '直接建立', register: '完成註冊',
    reset: '重設密碼', edit: '修改組織資料', disable: '停用帳號', enable: '恢復帳號', activate: '已設定新密碼',
};
const tabs = { clubs: '已註冊組織', invitations: '邀請紀錄', audit: '操作紀錄' };
const timestamp = (seconds?: number) => seconds ? displayTime(new Date(seconds * 1000).toISOString()) : '未有紀錄';

function Handover({ receipt, close }: { receipt: Receipt; close: () => void }) {
    const dialog = useRef<HTMLDialogElement>(null);
    const text = useRef<HTMLTextAreaElement>(null);
    const [copied, setCopied] = useState('');
    useEffect(() => {
        const el = dialog.current;
        el?.showModal();
        return () => el?.close();
    }, []);
    const url = window.location.origin;
    const content = [
        'ARK ALL · ' + receipt.name,
        ...(receipt.code ? ['組織註冊連結', url + '/clubregister#invite=' + receipt.code] : [
            url + '/clubsignin', '帳號　' + receipt.account, '臨時密碼　' + receipt.password, '登入後請設定新密碼。',
        ]),
        '有效至 ' + displayTime(receipt.until) + '（澳門時間）',
    ].join('\n');
    const copy = async () => {
        try {
            await navigator.clipboard.writeText(content);
            setCopied('已複製');
        } catch {
            text.current?.select();
            setCopied('請手動複製');
        }
    };
    return (
        <dialog ref={dialog} onCancel={close} aria-labelledby="handover-title" className="w-11/12 max-w-lg space-y-4 rounded-2xl bg-white p-6 text-gray-900 shadow-xl backdrop:bg-black/40 dark:bg-trueGray-800 dark:text-gray-100">
            <h2 id="handover-title" className="text-xl font-bold">{receipt.refreshed ? '邀請連結已更新' : receipt.code ? '邀請已建立' : '臨時密碼已產生'}</h2>
            <p className={muted}>
                {receipt.refreshed && '舊連結已失效。'}請核實接收人身份後私下傳送。
                {receipt.code ? '如忘記複製，可在「邀請紀錄」按「更新邀請連結」。' : '關閉視窗後，將無法再次查看臨時密碼。'}
            </p>
            <textarea ref={text} aria-label="交接資料" className={field + ' resize-none font-mono text-sm'} readOnly rows={8}
                value={content} onFocus={event => event.currentTarget.select()} />
            <div className="flex flex-wrap items-center justify-end gap-2">
                <span role="status" className={muted}>{copied}</span>
                <button className={secondary} onClick={close}>關閉</button>
                <button className={primary} onClick={copy}><CopyIcon size={18} />{receipt.code ? '複製邀請' : '複製登入資料'}</button>
            </div>
        </dialog>
    );
}

function Fields({ owner, club, invite }: { owner: boolean; club?: Organization; invite?: boolean }) {
    return (
        <div className="grid gap-4 text-sm font-bold sm:grid-cols-2">
            <label className="space-y-1.5"><span>組織名稱</span>
                <input required name="name" maxLength={50} defaultValue={club?.name} className={field} />
            </label>
            <label className="space-y-1.5"><span>組織類型</span>
                <select name="tag" className={field} defaultValue={club?.tag || 'CLUB'}>
                    {Object.entries(tags).filter(([key]) => owner || (key !== 'OFFICIAL' && key !== 'ARK')).map(([key, name]) => <option key={key} value={key}>{name}</option>)}
                </select>
            </label>
            {invite ? <>
                <label className="space-y-1.5"><span>聯絡電郵（選填，僅供記錄）</span>
                    <input name="email" type="email" maxLength={254} className={field} />
                </label>
                <label className="space-y-1.5"><span>內部備註（選填）</span>
                    <input name="note" maxLength={300} className={field} />
                </label>
            </> : <>
                {!club && <label className="space-y-1.5"><span>登入帳號</span>
                    <input required name="account" autoComplete="off" pattern="[a-zA-Z0-9]{3,30}" placeholder="3 至 30 個英文字母或數字" className={field} />
                </label>}
                <label className="min-w-0 space-y-1.5"><span>{club ? '更換 Logo（選填）' : '組織 Logo'} · JPG 或 PNG，最多 2 MB</span>
                    <input required={!club} name="logo" type="file" accept="image/png,image/jpeg" className={field + ' text-sm'} />
                </label>
            </>}
        </div>
    );
}

type Save = (path: string, data: FormData, message: string) => void;

function ClubRow({ club, owner, save }: { club: Organization; owner: boolean; save: Save }) {
    const [editing, setEditing] = useState(false);
    const change = (action: string, data = new FormData()) => {
        data.set('revision', club.revision);
        save('clubs/' + encodeURIComponent(club.id) + '/' + action, data, '已完成「' + actions[action] + '」。');
    };
    const disabled = club.status === 'disabled';
    const logo = club.logo && (/^\/(static\/|api\/v2\/admin\/organizations\/logos\/)/.test(club.logo) || club.logo.startsWith('https://umall.one/static/'));
    const contacts = (club.contact || []).flatMap(row => Object.values(row).filter(value => typeof value === 'string')).join(' · ');
    return (
        <details className="group py-1">
            <summary className="flex min-h-20 cursor-pointer list-none items-center gap-3 rounded-lg px-1 py-3 hover:bg-gray-50 dark:hover:bg-white/5">
                <div className="grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-xl bg-sky-50 text-sky-700">
                    {logo ? <img src={club.logo} alt="" className="h-full w-full object-contain" /> : <BuildingsIcon size={24} />}
                </div>
                <div className="min-w-0 flex-1">
                    <strong className="block break-words">{club.name}</strong>
                    <p className={muted + ' break-all'}>#{club.number} · {tags[club.tag]} · {club.account}</p>
                </div>
                <div className="hidden w-44 sm:block"><p className={muted}>最近登入</p><p className="text-sm">{timestamp(club.lastLogin)}</p></div>
                <span className="hidden w-20 text-sm md:block">{club.activities} 個活動</span>
                <span className={'max-w-24 text-right text-xs font-bold sm:w-24 sm:text-sm ' + (club.status === 'active' ? 'text-emerald-700 dark:text-emerald-300' : 'text-amber-800 dark:text-amber-300')}>{states[club.status]}</span>
                <CaretDownIcon aria-hidden className="shrink-0 group-open:rotate-180" />
            </summary>
            <div className={box + ' mb-3'}>
                <div className={muted + ' grid gap-1 break-words sm:grid-cols-2'}>
                    <p>註冊時間　{club.registered ? displayTime(club.registered) : '未有紀錄'}</p>
                    <p>最近登入　{timestamp(club.lastLogin)}</p>
                    <p>已發佈活動　{club.activities} 個</p>
                    <p>最近發佈　{timestamp(club.lastActivity)}</p>
                    <p className="sm:col-span-2">協議確認　{club.agreement ? displayTime(club.agreement) + '（版本 ' + club.agreementVersion + '）' : '未有紀錄'}</p>
                    {club.until && <p className="sm:col-span-2">臨時密碼有效至　{displayTime(club.until)}</p>}
                    <p className="sm:col-span-2">聯絡方式　{contacts || '未填寫'}</p>
                    <p className="whitespace-pre-line sm:col-span-2">{club.intro || '尚未填寫簡介'}</p>
                </div>
                {club.canEdit && (editing ? (
                    <form className="space-y-3" onSubmit={event => { event.preventDefault(); change('edit', new FormData(event.currentTarget)); }}>
                        <Fields club={club} owner={owner} />
                        <div className="flex gap-2">
                            <button type="submit" className={primary}>儲存變更</button>
                            <button type="button" className={secondary} onClick={() => setEditing(false)}>取消</button>
                        </div>
                    </form>
                ) : (
                    <div className="flex flex-wrap gap-2">
                        {!disabled && <button className={primary} onClick={() => {
                            if (window.confirm('已核實「' + club.name + '」新負責人的身份？重設後原密碼及所有舊登入會立即失效。')) change('reset');
                        }}>重設密碼</button>}
                        <button className={secondary} onClick={() => setEditing(true)}>編輯資料</button>
                        {owner && <button className={secondary} onClick={() => {
                            if (window.confirm((disabled ? '恢復「' : '停用「') + club.name + (disabled ? '」的登入權限？' : '」並登出所有裝置？已發佈的資料會保留。'))) change(disabled ? 'enable' : 'disable');
                        }}>{disabled ? '恢復帳號' : '停用帳號'}</button>}
                    </div>
                ))}
            </div>
        </details>
    );
}

function SandboxGuide() {
    const link = 'font-semibold text-sky-700 underline underline-offset-2 dark:text-sky-300';
    return (
        <details open className="rounded-xl border border-sky-100 bg-sky-50 px-4 py-3 text-sm leading-6 dark:border-sky-900 dark:bg-sky-950">
            <summary className="w-fit cursor-pointer font-bold text-sky-800 dark:text-sky-200">本機測試 · 組織註冊與換屆</summary>
            <ol className="mt-2 list-decimal space-y-1.5 pl-5 marker:font-bold marker:text-sky-700 dark:marker:text-sky-300">
                <li><strong>邀請組織。</strong>按「邀請組織」，填寫虛構名稱，建立並複製邀請。只把當中的完整網址貼到私人視窗，設定帳號、密碼並上傳 <a className={link} href="/img/logo.png" download="test-logo.png">測試 Logo</a>，完成註冊。</li>
                <li><strong>試登入。</strong>在私人視窗按「返回組織登入」，用剛設定的密碼登入。看到「本機沙盒登入成功」後，回到這裏按「重新整理」，在「已註冊組織」查看最近登入時間。</li>
                <li><strong>模擬換屆。</strong>展開測試組織，按「重設密碼」並複製登入資料。到<a className={link} href="/clubsignin" target="_blank" rel="noopener noreferrer">本機組織登入頁</a>試舊密碼，應無法登入。再用臨時密碼設定新密碼，返回登入頁用新密碼登入。</li>
            </ol>
            <p className="mt-2 border-t border-sky-200 pt-2 dark:border-sky-800">想直接試開戶？按「直接建立」，複製登入資料後，按第 3 步用臨時密碼設定新密碼。沙盒只顯示登入結果，不會進入正式工作台。</p>
        </details>
    );
}

export default function AdminOrganizations({ owner, sandbox, onExpired }: { owner: boolean; sandbox: boolean; onExpired: () => void }) {
    const [directory, setDirectory] = useState<Directory | null>(null);
    const [tab, setTab] = useState<keyof typeof tabs>('clubs');
    const [mode, setMode] = useState<'invite' | 'create' | null>(null);
    const [receipt, setReceipt] = useState<Receipt | null>(null);
    const [busy, setBusy] = useState(false);
    const [notice, setNotice] = useState('');
    const [error, setError] = useState('');
    const [query, setQuery] = useState('');
    const [tag, setTag] = useState('');
    const [status, setStatus] = useState('');
    const current = useRef<AbortController | null>(null);
    const run = useCallback(async (path = '', data?: FormData, message = '') => {
        if (current.current) return;
        const controller = new AbortController();
        current.current = controller;
        setBusy(true);
        setError('');
        setNotice('');
        const timer = window.setTimeout(() => controller.abort(), 30000);
        try {
            if (data) {
                const result = await organizationRequest<Receipt>(path, data, controller.signal);
                if (result.code || result.password) setReceipt(result);
                setMode(null);
                setNotice(message);
                if (path === 'invite') setTab('invitations');
                if (path === 'create') { setTab('clubs'); setQuery(''); setTag(''); setStatus(''); }
            }
            setDirectory(await organizationRequest<Directory>('list', undefined, controller.signal));
        } catch (err) {
            if (err instanceof AccessExpired) onExpired();
            else setError(controller.signal.aborted ? '請求逾時，請重新整理以確認結果。' : errorMessage(err));
        } finally {
            window.clearTimeout(timer);
            if (current.current === controller) { current.current = null; setBusy(false); }
        }
    }, [onExpired]);
    useEffect(() => {
        void run();
        return () => { current.current?.abort(); current.current = null; };
    }, [run]);
    const changeInvitation = (item: Directory['invitations'][number], action: 'refresh' | 'cancel') => {
        const refresh = action === 'refresh';
        const question = refresh
            ? '更新「' + item.name + '」的邀請連結？舊連結會立即失效，新連結有效 7 天。'
            : '取消「' + item.name + '」的邀請？';
        if (!window.confirm(question)) return;
        const data = new FormData();
        data.set('revision', item.revision || '');
        void run(action + '/' + item.id, data, refresh ? '邀請連結已更新。' : '已取消邀請。');
    };
    const clubs = directory?.clubs.filter(c => (!tag || tag === c.tag) && (!status || status === c.status)
        && [c.name, c.account, '#' + c.number].some(value => value?.toLowerCase().includes(query.trim().toLowerCase()))) || [];
    return (
        <section className="space-y-4 border-t border-gray-200 pt-5 dark:border-white/10">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="flex items-center gap-2 text-lg font-bold">組織管理
                    <AdminIconButton label="重新整理" disabled={busy} onClick={() => run()}><ArrowClockwiseIcon size={19} /></AdminIconButton>
                </h2>
                <div className="flex flex-wrap gap-2">
                    <button className={secondary} disabled={busy} onClick={() => setMode('create')}><PlusIcon size={18} />直接建立</button>
                    <button className={primary} disabled={busy} onClick={() => setMode('invite')}><UserPlusIcon size={18} />邀請組織</button>
                </div>
            </div>
            {sandbox && process.env.NEXT_PUBLIC_ADMIN_SANDBOX === '1' && <SandboxGuide />}
            {mode && <form key={mode} className={box} onSubmit={event => {
                event.preventDefault();
                void run(mode, new FormData(event.currentTarget), mode === 'invite' ? '已建立邀請。' : '已建立組織。');
            }}>
                <h3 className="font-bold">{mode === 'invite' ? '邀請組織自行註冊' : '直接建立組織'}</h3>
                <p className={muted}>{mode === 'invite' ? '連結 7 天內有效，只可使用一次。請自行傳給負責人，系統不會寄信。' : '系統會產生 7 天內有效的臨時密碼，負責人首次登入時須設定新密碼。'}</p>
                <Fields owner={owner} invite={mode === 'invite'} />
                <div className="flex gap-2">
                    <button className={primary} disabled={busy}>{mode === 'invite' ? '建立邀請連結' : '建立並產生密碼'}</button>
                    <button className={secondary} disabled={busy} type="button" onClick={() => setMode(null)}>取消</button>
                </div>
            </form>}
            {(busy || notice) && <p role="status" className={muted}>{busy ? '正在處理…' : notice}</p>}
            {error && <p role="alert" className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-900/30 dark:text-amber-200">{error}</p>}
            {receipt && <Handover receipt={receipt} close={() => setReceipt(null)} />}
            {directory && <fieldset disabled={busy} className="min-w-0 space-y-4">
                <nav className="flex flex-wrap gap-4 border-b border-gray-200 text-sm font-bold dark:border-white/10" aria-label="組織管理">
                    {(Object.keys(tabs) as (keyof typeof tabs)[]).map(key => (
                        <button key={key} aria-pressed={key === tab} onClick={() => setTab(key)}
                            className={'min-h-11 border-b-2 ' + (key === tab ? 'border-sky-600 text-sky-700 dark:text-sky-300' : 'border-transparent text-gray-500 dark:text-gray-300')}>
                            {tabs[key]}{key === 'clubs' && ' ' + directory.clubs.length}
                        </button>
                    ))}
                </nav>
                {tab === 'clubs' && <>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-[1fr_9rem_11rem]">
                        <input className={field + ' col-span-2 sm:col-span-1'} type="search" aria-label="搜尋組織" placeholder="搜尋名稱、帳號或編號" value={query} onChange={e => setQuery(e.target.value)} />
                        <select className={field} aria-label="組織類型" value={tag} onChange={e => setTag(e.target.value)}>
                            <option value="">全部類型</option>
                            {Object.entries(tags).map(([key, value]) => <option key={key} value={key}>{value}</option>)}
                        </select>
                        <select className={field} aria-label="帳號狀態" value={status} onChange={e => setStatus(e.target.value)}>
                            <option value="">全部狀態</option>
                            {Object.entries(states).map(([key, value]) => <option key={key} value={key}>{value}</option>)}
                        </select>
                    </div>
                    <div className="divide-y divide-gray-200 dark:divide-white/10">
                        {clubs.map(club => <ClubRow key={club.id + club.revision + club.name + club.tag + club.logo} club={club} owner={owner} save={run} />)}
                        {!clubs.length && <p className={muted + ' py-8 text-center'}>{directory.clubs.length ? '找不到符合條件的組織。' : '尚未有組織註冊。可先建立邀請，或直接開戶。'}</p>}
                    </div>
                </>}
                {tab === 'invitations' && <>
                    {!directory.invitations.length && <p className={muted}>尚未有邀請紀錄。</p>}
                    {directory.invitations.map(item => (
                        <div key={item.id} className="flex flex-wrap items-center justify-between gap-2">
                            <div className="min-w-0 break-words"><strong>{item.name}</strong> · {tags[item.tag]} · {invites[item.status]}
                                <p className={muted}>{displayTime(item.expires)} 到期 {item.email}</p>
                                {item.note && <p className={muted}>{item.note}</p>}
                            </div>
                            {item.canEdit && item.status === 'pending' && (
                                <div className="flex flex-wrap gap-2">
                                    <button type="button" className={secondary} onClick={() => changeInvitation(item, 'refresh')}>
                                        <ArrowClockwiseIcon size={18} aria-hidden />更新邀請連結
                                    </button>
                                    <button type="button" className={secondary} onClick={() => changeInvitation(item, 'cancel')}>取消邀請</button>
                                </div>
                            )}
                        </div>
                    ))}
                </>}
                {tab === 'audit' && <>
                    <p className={muted}>{directory.audit.length ? '最近 100 項操作 · 澳門時間' : '尚未有操作紀錄。'}</p>
                    {directory.audit.map((item, index) => (
                        <div key={item.at + index} className="break-words">
                            <strong>{item.name}</strong> · {actions[item.action]}
                            <p className={muted}>{item.actor} · {displayTime(item.at)}</p>
                        </div>
                    ))}
                </>}
            </fieldset>}
        </section>
    );
}
