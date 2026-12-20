import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
    ArrowClockwiseIcon, ArrowLeftIcon, CaretLeftIcon, CaretRightIcon, CopyIcon, EyeIcon,
    FileTextIcon, FloppyDiskIcon, ListChecksIcon, PaperPlaneTiltIcon, PencilSimpleIcon,
    PlusIcon, ShieldCheckIcon, TranslateIcon, UsersThreeIcon,
} from '@phosphor-icons/react';
import { adminRequest, displayTime, macauInput, SessionExpired } from '../lib/adminMembers';

const kinds = { terms: '用戶協議', privacy: '私隱政策', community: '社群守則' };
const symbols = { terms: FileTextIcon, privacy: ShieldCheckIcon, community: UsersThreeIcon };
const languages = { 'zh-HK': '繁體中文', 'en-US': 'English' };
const actions = { accept: '須接受', acknowledge: '須確認閱悉', notice: '只通知' };
const events = { accepted: '接受', acknowledged: '閱悉', declined: '拒絕', withdrawn: '撤回' };
const pageSize = 50;

type Kind = keyof typeof kinds;
type Draft = {
    id?: string;
    revision?: number;
    kind: Kind;
    language: keyof typeof languages;
    version: string;
    effectiveAt: string;
    title: string;
    summary: string;
    body: string;
};
type Policy = Draft & { id: string; revision: number; action: keyof typeof actions; status: 'published' | 'draft'; publishedAt: string | null };
type HistoryPage = {
    records: { userId: number; action: keyof typeof events; at: string; language: string; platform: string; appVersion: string }[];
    total: number;
};

const field = 'mt-1.5 block min-h-11 w-full min-w-0 rounded-lg border border-gray-300 bg-white px-3 py-2 text-base font-normal text-gray-900 disabled:opacity-70 dark:border-gray-600 dark:bg-trueGray-800 dark:text-gray-100';
const primary = 'inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-sky-700 px-4 py-2 text-sm font-bold text-white hover:bg-sky-800 disabled:opacity-50 dark:bg-sky-300 dark:text-sky-950 dark:hover:bg-sky-200';
const secondary = 'inline-flex min-h-10 items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-bold text-sky-700 hover:bg-sky-100 disabled:opacity-50 dark:text-sky-300 dark:hover:bg-sky-950';
const muted = 'text-sm leading-6 text-gray-600 dark:text-gray-300';
const panel = 'rounded-2xl border border-gray-200 dark:border-white/10';
const divider = 'divide-y divide-gray-200 dark:divide-white/10';

function Tool({ label, icon: Icon, onClick, disabled }: {
    label: string; icon: typeof PlusIcon; onClick: () => void; disabled?: boolean;
}) {
    return (
        <button type="button" title={label} aria-label={label} disabled={disabled} className={secondary + ' w-10 shrink-0 !px-0'} onClick={onClick}>
            <Icon size={20} aria-hidden="true" />
        </button>
    );
}

function initialDraft(kind: Kind): Draft {
    return {
        kind, title: kinds[kind], language: 'zh-HK', version: '', body: '', summary: '',
        effectiveAt: new Date().toISOString(),
    };
}

function VersionList({ items, open, create }: {
    items: Policy[]; open: (doc: Policy, records?: boolean) => void; create: (kind: Kind) => void;
}) {
    return (
        <div className="space-y-4">
            {(Object.keys(kinds) as Kind[]).map(kind => {
                const Icon = symbols[kind];
                const versions = items.filter(item => item.kind === kind)
                    .sort((a, b) => Number(a.status === 'published') - Number(b.status === 'published')
                        || Date.parse(b.effectiveAt) - Date.parse(a.effectiveAt));
                return (
                    <section key={kind} className={panel + ' overflow-hidden'}>
                        <header className="flex flex-wrap items-center justify-between gap-2 bg-sky-50 px-4 py-2 dark:bg-sky-950/40">
                            <h3 className="flex items-center gap-2 font-bold">
                                <Icon size={22} weight="duotone" className="text-sky-700 dark:text-sky-300" aria-hidden="true" />
                                {kinds[kind]}
                            </h3>
                            <Tool label={'新增' + kinds[kind] + '版本'} icon={PlusIcon} onClick={() => create(kind)} />
                        </header>
                        {versions.length === 0 && (
                            <button type="button" className={secondary + ' m-2'} onClick={() => create(kind)}>建立首份草稿</button>
                        )}
                        <ol className={divider + ' px-4'}>
                            {versions.map(doc => {
                                const draft = doc.status === 'draft';
                                const scheduled = Date.parse(doc.effectiveAt) > Date.now();
                                return (
                                    <li key={doc.id} className="flex flex-wrap items-center justify-between gap-1 py-3">
                                        <button type="button" className="min-w-0 flex-1 basis-52 text-left" onClick={() => open(doc)}>
                                            <span className="flex flex-wrap items-center gap-2">
                                                <strong className="break-all">{doc.version}</strong>
                                                <span className={muted}>{languages[doc.language]}</span>
                                                <span className={'rounded-md px-2 py-1 text-xs font-bold ' + (draft
                                                    ? 'bg-amber-50 text-amber-800 dark:bg-amber-950 dark:text-amber-200'
                                                    : 'bg-gray-100 text-gray-700 dark:bg-white/10 dark:text-gray-200')}>
                                                    {draft ? '草稿' : scheduled ? '待生效' : '已發佈'}
                                                </span>
                                            </span>
                                            <span className={muted}>{!draft && actions[doc.action] + ' · '}{displayTime(doc.effectiveAt)} 生效</span>
                                        </button>
                                        <div className="flex">
                                            <Tool label={draft ? '編輯草稿' : '閱讀正文'} icon={draft ? PencilSimpleIcon : EyeIcon} onClick={() => open(doc)} />
                                            {!draft && doc.action !== 'notice' && <Tool label="查閱用戶紀錄" icon={ListChecksIcon} onClick={() => open(doc, true)} />}
                                        </div>
                                    </li>
                                );
                            })}
                        </ol>
                    </section>
                );
            })}
        </div>
    );
}

function Records({ page, offset, load }: { page: HistoryPage; offset: number; load: (offset: number) => void }) {
    return (
        <section className={panel + ' px-4'}>
            <header className="flex flex-wrap items-center justify-between gap-2 py-2">
                <h3 className="font-bold">用戶紀錄 <span className={muted}>· {page.total}</span></h3>
                <div className="flex items-center">
                    <Tool label="上一頁" icon={CaretLeftIcon} disabled={offset === 0} onClick={() => load(offset - pageSize)} />
                    <span className={muted}>{offset / pageSize + 1} / {Math.max(1, Math.ceil(page.total / pageSize))}</span>
                    <Tool label="下一頁" icon={CaretRightIcon} disabled={offset + pageSize >= page.total} onClick={() => load(offset + pageSize)} />
                </div>
            </header>
            {!page.records.length && <p className={muted + ' pb-4'}>這個語言版本暫無紀錄。</p>}
            <ol className={divider}>
                {page.records.map((item, index) => (
                    <li key={index} className="flex flex-wrap items-center justify-between gap-2 py-3">
                        <div>
                            <strong>Harbor #{item.userId}</strong>
                            <span className="ml-2 text-sm font-bold text-sky-700 dark:text-sky-300">{events[item.action]}</span>
                            <p className={muted}>{item.language} · {item.platform} {item.appVersion}</p>
                        </div>
                        <time className={muted} dateTime={item.at}>{displayTime(item.at)}</time>
                    </li>
                ))}
            </ol>
        </section>
    );
}

function Editor({ draft, change, source, submit }: {
    draft: Draft; change: (next: Draft) => void; source?: Policy; submit: () => void;
}) {
    const translation = draft.language === 'en-US';
    return (
        <form id="policy-editor" onSubmit={event => { event.preventDefault(); submit(); }} className="space-y-4 text-sm font-bold">
            <div className="grid min-w-0 gap-4 sm:grid-cols-2">
                <label className="min-w-0">版本
                    <input className={field} value={draft.version} required maxLength={48} pattern="[A-Za-z0-9][A-Za-z0-9._\-]*"
                        title="以英文字母或數字開頭，可用句點、連字號和底線" placeholder="例如 2027.02"
                        onChange={e => change({ ...draft, version: e.target.value })} />
                </label>
                <label className="min-w-0">語言
                    <select className={field} value={draft.language} onChange={e => change({ ...draft, language: e.target.value as Draft['language'] })}>
                        {Object.entries(languages).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                    </select>
                </label>
                <label className="min-w-0 sm:col-span-2">生效時間（澳門）
                    <input className={field} type="datetime-local" required disabled={!!source}
                        value={source || draft.effectiveAt ? macauInput(source?.effectiveAt || draft.effectiveAt) : ''}
                        onChange={e => change({ ...draft, effectiveAt: e.target.value ? new Date(e.target.value + ':00+08:00').toISOString() : '' })} />
                </label>
            </div>
            {translation && <p className={muted + ' font-normal'}>{source ? '生效時間沿用同版繁中。' : '可先儲存翻譯，發佈前須有同版繁中正文。'}</p>}
            <label className="block">標題
                <input required className={field} value={draft.title} maxLength={120} onChange={e => change({ ...draft, title: e.target.value })} />
            </label>
            <label className="block">更新摘要
                <textarea required rows={2} className={field} value={draft.summary} maxLength={1000} onChange={e => change({ ...draft, summary: e.target.value })} />
            </label>
            <label className="block">正文
                <textarea required rows={10} className={field + ' leading-7'} value={draft.body} maxLength={100000} onChange={e => change({ ...draft, body: e.target.value })} />
            </label>
        </form>
    );
}

export default function AdminPolicies({ onExpired }: { onExpired: () => void }) {
    const [items, setItems] = useState<Policy[] | null>(null);
    const [draft, setDraft] = useState<Draft | null>(null);
    const [preview, setPreview] = useState(false);
    const [changed, setChanged] = useState(false);
    const [page, setPage] = useState<HistoryPage | null>(null);
    const [offset, setOffset] = useState(0);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');
    const current = useRef<AbortController | null>(null);
    const heading = useRef<HTMLHeadingElement>(null);

    const request = useCallback(async function send<T>(path: string, done: (data: T) => void, payload?: object) {
        if (current.current) return;
        const controller = new AbortController();
        current.current = controller;
        const timer = window.setTimeout(() => controller.abort(), 15000);
        setBusy(true);
        setError('');
        setNotice('');
        try {
            const result = await adminRequest<T>('policies/' + path, controller.signal, payload);
            if (current.current === controller) done(result);
        } catch (reason) {
            if (current.current !== controller) return;
            if (reason instanceof SessionExpired) {
                onExpired();
                return;
            }
            setError(reason instanceof Error && !(reason instanceof TypeError || reason instanceof SyntaxError || reason instanceof DOMException)
                ? reason.message : '未能取得結果，請重新整理後再試。');
        } finally {
            window.clearTimeout(timer);
            if (current.current === controller) {
                current.current = null;
                setBusy(false);
            }
        }
    }, [onExpired]);

    const refresh = useCallback(() => request<{ documents: Policy[] }>('list', data => setItems(data.documents)), [request]);
    useEffect(() => {
        void refresh();
        return () => {
            current.current?.abort();
            current.current = null;
        };
    }, [refresh]);

    useEffect(() => {
        if (!changed) return;
        const warn = (event: BeforeUnloadEvent) => {
            event.preventDefault();
            event.returnValue = '';
        };
        window.addEventListener('beforeunload', warn);
        return () => window.removeEventListener('beforeunload', warn);
    }, [changed]);

    const moveToHeading = () => heading.current?.scrollIntoView({ block: 'nearest' });
    const source = draft?.language === 'en-US' ? items?.find(item =>
        item.status === 'published' && item.kind === draft.kind && item.version === draft.version && item.language === 'zh-HK') : undefined;
    const saved = draft?.id ? items?.find(item => item.id === draft.id) : undefined;
    const published = saved?.status === 'published';
    const visible: (Draft & Pick<Policy, 'action'>) | null = draft && {
        ...draft,
        action: published ? saved.action : source?.action ?? (draft.kind === 'privacy' ? 'acknowledge' : 'accept'),
        effectiveAt: source?.effectiveAt ?? draft.effectiveAt,
    };
    const needsSave = changed || !saved || visible?.action !== saved.action;
    const loadRecords = (doc: Policy, start: number) => {
        void request<HistoryPage>(encodeURIComponent(doc.id) + '/records?limit=' + pageSize + '&offset=' + start, data => {
            setPage(data);
            setOffset(start);
            moveToHeading();
        });
    };
    const select = (doc: Draft | null, read = false) => {
        setDraft(doc);
        setPreview(read);
        setPage(null);
        setChanged(false);
        setError('');
        setNotice('');
        moveToHeading();
    };
    const open = (doc: Policy, records = false) => {
        select(doc, doc.status === 'published');
        if (records) loadRecords(doc, 0);
    };
    const back = () => {
        if (page) {
            setPage(null);
            setError('');
        } else if (preview && !published) {
            setPreview(false);
        } else if (!changed || window.confirm('放棄尚未儲存的修改？')) {
            select(null);
            void refresh();
        }
    };
    const update = ({ document }: { document: Policy }) => {
        setItems(previous => [document, ...(previous || []).filter(item => item.id !== document.id)]);
        select(document, true);
        setNotice(document.status === 'published' ? '已發佈。' : '已儲存草稿。');
    };
    const save = () => {
        if (!visible) return;
        const { id, revision, title, kind, language, version, effectiveAt, action, summary, body } = visible;
        if (![title, summary, body].every(value => value.trim())) {
            setError('請填寫標題、摘要及正文。');
            return;
        }
        void request('drafts', update, { id, revision, title, kind, language, version, effectiveAt, action, summary, body });
    };
    const publish = () => {
        if (!saved || published || needsSave || draft?.language === 'en-US' && !source) return;
        const message = '發佈「' + saved.title + '」' + saved.version + '（' + languages[saved.language] + '）？\n'
            + displayTime(source?.effectiveAt || saved.effectiveAt) + '（澳門）生效 · ' + actions[saved.action] + '\n發佈後不能修改正文。';
        if (window.confirm(message)) {
            void request(encodeURIComponent(saved.id) + '/publish', update, { revision: saved.revision });
        }
    };
    const duplicate = (doc: Policy, translate: boolean) => {
        const copy: Draft = {
            kind: doc.kind, title: doc.title, body: doc.body, summary: doc.summary,
            language: translate ? 'en-US' : doc.language, version: translate ? doc.version : '',
            effectiveAt: translate ? doc.effectiveAt : new Date().toISOString(),
        };
        select(copy);
        setChanged(true);
    };
    const allowTranslation = saved?.language === 'zh-HK' && !items?.some(item =>
        item.kind === saved.kind && item.version === saved.version && item.language === 'en-US');

    return (
        <fieldset disabled={busy} aria-busy={busy} className="min-w-0 space-y-4">
            <header className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-1">
                    {draft && <Tool label={preview && !published ? '返回編輯' : page ? '返回正文' : '返回版本列表'} icon={ArrowLeftIcon} onClick={back} />}
                    <h2 ref={heading} className="text-lg font-bold">{draft ? kinds[draft.kind] : '協議管理'}</h2>
                    {busy && <span role="status" className={muted}>處理中…</span>}
                </div>
                <div className="flex flex-wrap items-center gap-1">
                    {!draft && (
                        <>
                            <span className={muted}>澳門時間</span>
                            <Tool label="重新整理" icon={ArrowClockwiseIcon} onClick={refresh} />
                        </>
                    )}
                    {page && saved && <Tool label="重新整理紀錄" icon={ArrowClockwiseIcon} onClick={() => loadRecords(saved, offset)} />}
                    {!page && draft && !published && !preview && (
                        <>
                            <Tool label="預覽" icon={EyeIcon} onClick={() => {
                                if ((document.getElementById('policy-editor') as HTMLFormElement)?.reportValidity()) {
                                    setPreview(true);
                                    setError('');
                                }
                            }} />
                            <button type="submit" form="policy-editor" className={primary}>
                                <FloppyDiskIcon aria-hidden="true" size={18} />儲存草稿
                            </button>
                        </>
                    )}
                    {!page && draft && !published && preview && (
                        <>
                            <Tool label="編輯草稿" icon={PencilSimpleIcon} onClick={() => setPreview(false)} />
                            {needsSave
                                ? <button type="button" className={primary} onClick={save}>儲存草稿</button>
                                : <button type="button" className={primary} disabled={draft.language === 'en-US' && !source} onClick={publish}>
                                    <PaperPlaneTiltIcon size={18} aria-hidden="true" />發佈
                                </button>}
                        </>
                    )}
                    {!page && saved && published && (
                        <>
                            {allowTranslation && <Tool label="新增英文翻譯" icon={TranslateIcon} onClick={() => duplicate(saved, true)} />}
                            <Tool label="複製為新版本" icon={CopyIcon} onClick={() => duplicate(saved, false)} />
                            {saved.action !== 'notice' && <Tool label="查閱用戶紀錄" icon={ListChecksIcon} onClick={() => loadRecords(saved, 0)} />}
                        </>
                    )}
                </div>
            </header>
            {notice && <p role="status" className="text-sm text-green-700 dark:text-green-300">{notice}</p>}
            {error && <p role="alert" className="text-sm text-red-700 dark:text-red-300">{error}</p>}
            {!draft && items && <VersionList items={items} open={open} create={kind => select(initialDraft(kind))} />}
            {draft && !preview && <Editor draft={draft} source={source} submit={save} change={value => {
                setDraft(value);
                setChanged(true);
                setError('');
                setNotice('');
            }} />}
            {preview && visible && (
                <div className="space-y-3">
                    <p className={muted + ' break-all'}>{visible.version} · {languages[visible.language]} · {actions[visible.action]} · {displayTime(visible.effectiveAt)}（澳門）生效</p>
                    {page && saved
                        ? <Records page={page} offset={offset} load={start => loadRecords(saved, start)} />
                        : <>
                            {!published && visible.language === 'en-US' && !source && <p className={muted}>請先發佈同版繁中正文。</p>}
                            <article lang={visible.language} className={panel + ' break-words p-5 sm:p-7'}>
                                <h3 className="text-xl font-bold">{visible.title}</h3>
                                <p className="my-5 whitespace-pre-wrap rounded-xl bg-sky-50 p-4 text-sm leading-6 dark:bg-sky-950/40">{visible.summary}</p>
                                <div className="whitespace-pre-wrap leading-8">{visible.body}</div>
                            </article>
                        </>}
                </div>
            )}
        </fieldset>
    );
}
