import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowClockwiseIcon, CopyIcon, UserPlusIcon, SlidersHorizontalIcon, XIcon, XCircleIcon, CaretUpIcon, CheckIcon } from '@phosphor-icons/react';
import AdminIconButton from './AdminIconButton';
import { RoleGuide, RolePicker } from './AdminRoles';
import {
    adminRequest, Directory, displayTime, expiryLabel, macauInput, Member, MemberRole, roles, SessionExpired,
} from '../lib/adminMembers';

const field = 'mt-1.5 block min-h-11 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-base text-gray-900 dark:border-gray-600 dark:bg-trueGray-800 dark:text-gray-100';
const primary = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-sky-700 px-4 py-2 font-bold text-white hover:bg-sky-800 disabled:opacity-50 dark:bg-sky-300 dark:text-sky-950 dark:hover:bg-sky-200';
const danger = 'min-h-11 rounded-lg px-3 py-2 text-sm font-bold text-red-700 hover:bg-red-50 dark:text-red-300 dark:hover:bg-red-950';
const muted = 'text-sm leading-6 text-gray-600 dark:text-gray-300';
const divider = 'divide-y divide-gray-200 dark:divide-white/10';
const statuses = { active: '已授權', pending: '待核實', expired: '已到期', revoked: '已撤銷' };
const actions = { invite: '建立邀請', cancel: '取消邀請', request: '申請加入', grant: '更新授權', revoke: '撤銷權限' };

type Update = (path: string, payload: object, message: string) => void;

function MemberRow({ member, enabledRoles, update }: { member: Member; enabledRoles: MemberRole[]; update: Update }) {
    const [editing, setEditing] = useState(false);
    const pending = member.status === 'pending';
    const paused = member.role !== 'owner' && !enabledRoles.includes(member.role);
    const canEdit = member.role !== 'owner' && member.status !== 'revoked';
    const path = 'members/' + encodeURIComponent(member.id);
    const label = member.name || member.oid;
    const endDate = member.status === 'active' ? macauInput(member.expiresAt) : '';
    const grant = (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const until = data.get('expiry');
        const expiresAt = until ? new Date(until + ':00+08:00').toISOString() : null;
        update(path + '/grant', { role: data.get('role'), expiresAt }, pending ? '已批准申請，請通知對方重新登入。' : '已更新權限，成員須重新登入。');
    };
    const revoke = () => {
        if (window.confirm(pending ? '拒絕「' + label + '」的申請？' : '撤銷「' + label + '」的管理權限？對方的管理工作階段將失效。')) {
            update(path + '/revoke', {}, pending ? '已拒絕申請。' : '已撤銷管理權限。');
        }
    };

    return (
        <li className="py-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                        <strong className="break-all">{label}</strong>
                        <span className={pending ? 'text-sm font-bold text-amber-700 dark:text-amber-300' : muted}>{paused && (pending || member.status === 'active') ? '角色已停用' : statuses[member.status]}</span>
                    </div>
                    <p className={muted}>
                        {roles[member.role]}{!pending && member.status !== 'revoked' && ' · ' + expiryLabel(member.expiresAt)}
                    </p>
                    {(pending || editing) && <p className={muted}>Microsoft 帳號識別碼 <code className="select-all break-all">{member.oid}</code></p>}
                </div>
                {canEdit && paused && (
                    <button type="button" className={danger} onClick={revoke}>{pending ? '拒絕申請' : '撤銷權限'}</button>
                )}
                {canEdit && !paused && (
                    <AdminIconButton aria-expanded={editing} onClick={() => setEditing(!editing)} label={editing ? '收起' : pending ? '審批申請' : '管理權限'}>
                        {editing ? <CaretUpIcon size={20} /> : <SlidersHorizontalIcon size={21} />}
                    </AdminIconButton>
                )}
            </div>
            {canEdit && !paused && editing && (
                <form className="mt-3 space-y-4 rounded-2xl bg-gray-50 p-4 dark:bg-black/20" onSubmit={grant}>
                    <div className="grid gap-3">
                        <RolePicker enabledRoles={enabledRoles} initial={member.role} />
                        <RoleGuide enabledRoles={enabledRoles} />
                        <label className="block min-w-0 text-sm font-bold">
                            到期時間（澳門時間，留空不限期）
                            <input type="datetime-local" name="expiry" className={field} min={macauInput(new Date().toISOString())} defaultValue={endDate} />
                        </label>
                    </div>
                    {pending && (
                        <label className="flex items-start gap-2 text-sm leading-6">
                            <input required type="checkbox" className="mt-1 h-4 w-4 shrink-0" />
                            我已透過可信渠道向受邀人核對上方的帳號識別碼。
                        </label>
                    )}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <button type="submit" className={primary}>{pending ? '批准申請' : '儲存權限'}</button>
                        <button type="button" className={danger} onClick={revoke}>{pending ? '拒絕申請' : '撤銷權限'}</button>
                    </div>
                </form>
            )}
        </li>
    );
}

function InviteLink({ url, close }: { url: string; close: () => void }) {
    const [copyStatus, setCopyStatus] = useState('');
    const input = useRef<HTMLInputElement>(null);
    const copy = async () => {
        try {
            await navigator.clipboard.writeText(url);
            setCopyStatus('已複製');
        } catch {
            input.current?.select();
            setCopyStatus('請手動複製');
        }
    };
    return (
        <div className="mt-4 space-y-3 rounded-xl border border-sky-200 bg-white p-4 dark:border-sky-900 dark:bg-trueGray-800">
            <p className={muted}>請私下傳給受邀人，連結只可使用一次。關閉後無法再查看。</p>
            <input readOnly ref={input} aria-label="邀請連結" className={field} value={url} onFocus={event => event.currentTarget.select()} />
            <div className="flex items-center justify-end gap-1">
                <span role="status" className={muted}>{copyStatus}</span>
                <AdminIconButton label="複製連結" onClick={copy}>{copyStatus === '已複製' ? <CheckIcon size={20} /> : <CopyIcon size={20} />}</AdminIconButton>
                <AdminIconButton label="關閉" onClick={close}><XIcon size={20} /></AdminIconButton>
            </div>
        </div>
    );
}

export default function AdminMembers({ onExpired }: { onExpired: () => void }) {
    const [directory, setDirectory] = useState<Directory | null>(null);
    const enabledRoles: MemberRole[] = directory?.enabledRoles ?? ['compliance'];
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');
    const [link, setLink] = useState('');
    const current = useRef<AbortController | null>(null);
    const load = useCallback(async (path?: string, payload?: object, message = '') => {
        if (current.current) return;
        const controller = new AbortController();
        current.current = controller;
        const timer = window.setTimeout(() => controller.abort(), 15000);
        setBusy(true);
        setNotice('');
        setError('');
        try {
            if (path) {
                const result = await adminRequest<{ code?: string }>(path, controller.signal, payload);
                if (controller.signal.aborted) return;
                if (path === 'invitations') {
                    if (!result.code) throw new Error('未收到邀請連結，請重新整理後查看邀請。');
                    setLink(window.location.origin + '/admin#invite=' + encodeURIComponent(result.code));
                } else {
                    setLink('');
                }
                setNotice(message);
            }
            const data = await adminRequest<Directory>('members', controller.signal);
            if (!controller.signal.aborted) setDirectory(data);
        } catch (reason) {
            if (current.current !== controller) return;
            if (reason instanceof SessionExpired) {
                onExpired();
                return;
            }
            setDirectory(null);
            setError(reason instanceof Error && !(reason instanceof TypeError || reason instanceof SyntaxError || reason instanceof DOMException)
                ? reason.message : '未能取得最新資料，請重新整理以確認結果。');
        } finally {
            window.clearTimeout(timer);
            if (current.current === controller) {
                current.current = null;
                setBusy(false);
            }
        }
    }, [onExpired]);

    useEffect(() => {
        void load();
        return () => {
            current.current?.abort();
            current.current = null;
        };
    }, [load]);

    const invite = (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const role = new FormData(event.currentTarget).get('role');
        void load('invitations', { role }, '已建立邀請，請複製連結。');
    };

    return (
        <fieldset disabled={busy} aria-busy={busy} className="min-w-0 space-y-5 pt-5">
            {!directory && busy && <p role="status" className={muted}>載入中…</p>}
            {!directory && error && <button type="button" onClick={() => void load()} className={primary}>重試</button>}
            {notice && <p role="status" className="text-sm text-green-700 dark:text-green-300">{notice}</p>}
            {error && <p role="alert" className="text-red-700 dark:text-red-300">{error}</p>}
            {link && <InviteLink url={link} close={() => setLink('')} />}
            {directory && (
                <>
                    <div>
                        <div className="mb-3 flex flex-wrap items-center gap-3">
                            <h3 className="text-lg font-bold">邀請管理員</h3>
                            <span className={muted}>24 小時內有效 · 需審批</span>
                        </div>
                        {!link && enabledRoles.length > 0 && (
                            <form onSubmit={invite}>
                                <RolePicker enabledRoles={enabledRoles} />
                                <div className="mt-4 flex flex-wrap items-start gap-3">
                                    <RoleGuide enabledRoles={enabledRoles} />
                                    <button type="submit" className={primary + ' ml-auto'}><UserPlusIcon aria-hidden="true" size={20} />建立邀請</button>
                                </div>
                            </form>
                        )}
                        {!!directory.invitations.length && (
                            <ul className={divider + ' mt-4'}>
                                {directory.invitations.map(item => (
                                    <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                                        <p className={muted}>{roles[item.role]} · {enabledRoles.includes(item.role) ? expiryLabel(item.expiresAt) : '角色已停用，邀請無效'}</p>
                                        <AdminIconButton danger label="取消邀請" onClick={() => {
                                            if (window.confirm('取消此邀請？原有連結將失效。')) {
                                                void load('invitations/' + encodeURIComponent(item.id) + '/cancel', {}, '已取消邀請。');
                                            }
                                        }}><XCircleIcon size={22} /></AdminIconButton>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                    <section className="border-t border-gray-200 pt-3 dark:border-white/10">
                        <div className="flex items-center justify-between">
                            <h3 className="text-lg font-bold">成員及申請 <span className="ml-1 text-sm font-normal text-gray-500 dark:text-gray-300">{directory.members.length}</span></h3>
                            <AdminIconButton label="重新整理" onClick={() => void load()}><ArrowClockwiseIcon size={20} className={busy ? 'motion-safe:animate-spin' : ''} /></AdminIconButton>
                        </div>
                        <ul className={divider}>
                            {directory.members.map(member => (
                                <MemberRow key={[member.id, member.role, member.status, member.expiresAt].join('/')} member={member} enabledRoles={enabledRoles} update={load} />
                            ))}
                        </ul>
                        {!directory.members.length && <p className={muted}>暫無成員或申請。</p>}
                    </section>
                    <details className="border-t border-gray-200 pt-4 dark:border-white/10">
                        <summary className="cursor-pointer font-bold">近期操作紀錄</summary>
                        <ol className={divider + ' mt-2'}>
                            {directory.audit.map((event, index) => (
                                <li key={index} className="flex flex-wrap justify-between gap-2 py-3 text-sm">
                                    <span>{actions[event.action]} · <code className="break-all">{event.target}</code></span>
                                    <time dateTime={event.at} className={muted}>{displayTime(event.at)}（澳門時間）</time>
                                </li>
                            ))}
                        </ol>
                        {!directory.audit.length && <p className={muted}>暫無操作紀錄。</p>}
                    </details>
                </>
            )}
        </fieldset>
    );
}
