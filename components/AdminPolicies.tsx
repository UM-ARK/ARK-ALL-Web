import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
    ArrowClockwiseIcon, ArrowLeftIcon, CaretLeftIcon, CaretRightIcon, CopyIcon, EyeIcon,
    FileTextIcon, FloppyDiskIcon, ListChecksIcon, PaperPlaneTiltIcon, PencilSimpleIcon,
    PlusIcon, ShieldCheckIcon, UsersThreeIcon,
} from '@phosphor-icons/react';
import { adminRequest, displayTime, macauInput, SessionExpired } from '../lib/adminMembers';

const kinds = { terms: '服務條款', privacy: '私隱政策', community: '社群守則' };
const symbols = { terms: FileTextIcon, privacy: ShieldCheckIcon, community: UsersThreeIcon };
const languages = { 'zh-HK': '繁體中文', 'en-US': 'English' };
const actions = { accept: '須接受', acknowledge: '須確認閱悉', notice: '只通知' };
const events = { accepted: '接受', acknowledged: '閱悉', declined: '拒絕', withdrawn: '撤回' };
const pageSize = 50;

type Kind = keyof typeof kinds;
type Language = keyof typeof languages;
type Draft = {
    id?: string;
    revision?: number;
    kind: Kind;
    language: Language;
    version: string;
    effectiveAt: string;
    title: string;
    summary: string;
    body: string;
};
type Policy = Draft & { id: string; revision: number; action: keyof typeof actions; status: 'published' | 'draft'; publishedAt: string | null; editedAt?: string };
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

function versionDrafts(doc: Draft, items: Policy[]): Draft[] {
    const { kind, version, effectiveAt } = doc;
    const sameVersion = doc.id ? items.filter(item => item.kind === kind && item.version === version) : [];
    const chinese = doc.language === 'zh-HK' ? doc : sameVersion.find(item => item.language === 'zh-HK')
        ?? { ...initialDraft(kind), version, effectiveAt };
    const english = doc.language === 'en-US' ? doc : sameVersion.find(item => item.language === 'en-US');
    return [chinese, {
        kind, version, language: 'en-US', title: '', summary: '', body: '',
        ...english, effectiveAt: chinese.effectiveAt,
    }];
}

function hasContent(doc: Draft) {
    return !!doc.id || !!(doc.title.trim() || doc.summary.trim() || doc.body.trim());
}

function updatedAt(doc: Policy) {
    return Date.parse(doc.publishedAt || doc.editedAt || doc.effectiveAt);
}

function VersionList({ items, open, create }: {
    items: Policy[]; open: (doc: Policy, records?: boolean) => void; create: (kind: Kind) => void;
}) {
    const [now, setNow] = useState(Date.now);
    useEffect(() => {
        const next = Math.min(...items.filter(item => item.status === 'published')
            .map(item => Date.parse(item.effectiveAt)).filter(time => time > now));
        if (!Number.isFinite(next)) return;
        const timer = window.setTimeout(() => setNow(Date.now()), Math.min(next - Date.now(), 2147483647));
        return () => window.clearTimeout(timer);
    }, [items, now]);

    return (
        <div className="space-y-4">
            {(Object.keys(kinds) as Kind[]).map(kind => {
                const Icon = symbols[kind];
                const group = items.filter(item => item.kind === kind);
                const translations = new Map(group.filter(item => item.language === 'en-US').map(item => [item.version, item] as const));
                const chinese = new Set(group.filter(item => item.language === 'zh-HK').map(item => item.version));
                const versions = group.filter(item => item.language === 'zh-HK' || !chinese.has(item.version))
                    .sort((a, b) => Date.parse(b.effectiveAt) - Date.parse(a.effectiveAt)
                        || updatedAt(b) - updatedAt(a) || b.id.localeCompare(a.id));
                const active = versions.find(doc => doc.language === 'zh-HK' && doc.status === 'published'
                    && Date.parse(doc.effectiveAt) <= now);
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
                                const english = translations.get(doc.version);
                                const scheduled = Date.parse(doc.effectiveAt) > now;
                                return (
                                    <li key={doc.id} className="flex flex-wrap items-center justify-between gap-1 py-3">
                                        <button type="button" className="min-w-0 flex-1 basis-52 text-left" onClick={() => open(doc)}>
                                            <span className="flex flex-wrap items-center gap-2">
                                                <strong className="break-all">{doc.version}</strong>
                                                {english && <span className={muted}>{english.status === 'draft' ? '英文草稿' : '含英文'}</span>}
                                                <span className={'rounded-md px-2 py-1 text-xs font-bold ' + (draft
                                                    ? 'bg-amber-50 text-amber-800 dark:bg-amber-950 dark:text-amber-200'
                                                    : doc === active ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200'
                                                    : 'bg-gray-100 text-gray-700 dark:bg-white/10 dark:text-gray-200')}>
                                                    {draft ? '草稿' : scheduled ? '待生效' : doc === active ? '生效中' : '歷史版本'}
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

function Editor({ draft, change, locked, submit }: {
    draft: Draft; change: (next: Draft) => void; locked: boolean; submit: () => void;
}) {
    const required = draft.language === 'zh-HK' || hasContent(draft);
    return (
        <form id="policy-editor" onSubmit={event => { event.preventDefault(); submit(); }} className="space-y-4 text-sm font-bold">
            <div className="grid min-w-0 gap-4 sm:grid-cols-2">
                <label className="min-w-0">版本
                    <input className={field} value={draft.version} required disabled={locked} maxLength={48} pattern="[A-Za-z0-9][A-Za-z0-9._\-]*"
                        title="以英文字母或數字開頭，可用句點、連字號和底線" placeholder="例如 2027.02"
                        onChange={e => change({ ...draft, version: e.target.value })} />
                </label>
                <label className="min-w-0">生效時間（澳門）
                    <input className={field} type="datetime-local" required disabled={locked}
                        value={draft.effectiveAt ? macauInput(draft.effectiveAt) : ''}
                        onChange={e => change({ ...draft, effectiveAt: e.target.value ? new Date(e.target.value + ':00+08:00').toISOString() : '' })} />
                </label>
            </div>
            {draft.language === 'en-US' && !hasContent(draft) && <p className={muted + ' font-normal'}>英文可留空，稍後再補。</p>}
            <label className="block">標題
                <input required={required} className={field} value={draft.title} maxLength={120} onChange={e => change({ ...draft, title: e.target.value })} />
            </label>
            <label className="block">更新摘要
                <textarea required={required} rows={2} className={field} value={draft.summary} maxLength={1000} onChange={e => change({ ...draft, summary: e.target.value })} />
            </label>
            <label className="block">正文
                <span className="relative mt-1.5 block">
                    <span aria-hidden="true" className="invisible block min-h-[18.625rem] whitespace-pre-wrap rounded-lg border px-3 py-2 text-base font-normal leading-7 [overflow-wrap:anywhere]">{draft.body + ' '}</span>
                    <textarea required={required} className={field + ' absolute inset-0 !mt-0 h-full resize-none overflow-hidden leading-7 [overflow-wrap:anywhere]'} value={draft.body} maxLength={100000} onChange={e => change({ ...draft, body: e.target.value })} />
                </span>
            </label>
        </form>
    );
}

export default function AdminPolicies({ onExpired, sandbox }: { onExpired: () => void; sandbox: boolean }) {
    const [items, setItems] = useState<Policy[] | null>(null);
    const [drafts, setDrafts] = useState<Draft[]>([]);
    const [language, setLanguage] = useState<Language>('zh-HK');
    const draft = drafts.find(item => item.language === language);
    const [preview, setPreview] = useState(false);
    const [changed, setChanged] = useState(false);
    const [page, setPage] = useState<HistoryPage | null>(null);
    const [offset, setOffset] = useState(0);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');
    const current = useRef<AbortController | null>(null);
    const confirmation = useRef<HTMLDialogElement>(null);
    const heading = useRef<HTMLHeadingElement>(null);

    const request = useCallback(async function send(run: (signal: AbortSignal) => Promise<void>) {
        if (current.current) return;
        const controller = new AbortController();
        current.current = controller;
        const timer = window.setTimeout(() => controller.abort(), 15000);
        setBusy(true);
        setError('');
        setNotice('');
        try {
            await run(controller.signal);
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

    const refresh = useCallback(() => request(async signal => {
        const data = await adminRequest<{ documents: Policy[] }>('policies/list', signal);
        if (!signal.aborted) setItems(data.documents);
    }), [request]);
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
    const stored = (doc?: Draft) => doc?.id ? items?.find(item => item.id === doc.id) : undefined;
    const source = stored(drafts[0]);
    const locked = source?.status === 'published';
    const saved = stored(draft);
    const published = saved?.status === 'published';
    const action: Policy['action'] = locked ? source.action : draft?.kind === 'privacy' ? 'acknowledge' : 'accept';
    const pending = drafts.filter(doc => stored(doc)?.status !== 'published' && (doc.language === 'zh-HK' || hasContent(doc)));
    const edits = pending.filter(doc => {
        const original = stored(doc);
        return !original || original.action !== action || original.version !== doc.version ||
            original.effectiveAt !== doc.effectiveAt || original.title !== doc.title ||
            original.summary !== doc.summary || original.body !== doc.body;
    });
    const switchLanguage = (next: Language) => {
        if (next === language) return;
        setLanguage(next);
        setPreview(stored(drafts.find(item => item.language === next))?.status === 'published');
        setError('');
        setNotice('');
    };
    const loadRecords = (doc: Policy, start: number) => {
        void request(async signal => {
            const data = await adminRequest<HistoryPage>('policies/' + encodeURIComponent(doc.id) + '/records?limit=' + pageSize + '&offset=' + start, signal);
            if (signal.aborted) return;
            setPage(data);
            setOffset(start);
            moveToHeading();
        });
    };
    const select = (doc: Draft | null) => {
        const next = doc ? versionDrafts(doc, items || []) : [];
        setDrafts(next);
        setLanguage('zh-HK');
        setPreview(stored(next[0])?.status === 'published');
        setPage(null);
        setChanged(false);
        setError('');
        setNotice('');
        moveToHeading();
    };
    const open = (doc: Policy, records = false) => {
        select(doc);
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
    // 先處理繁中，每次成功即保留伺服器回傳的版本，重試時只提交餘下的語言。
    const submitDocuments = (docs: Draft[], publish: boolean) => {
        void request(async signal => {
            const completed: string[] = [];
            for (const doc of docs) {
                const { id, revision, title, kind, language, version, effectiveAt, summary, body } = doc;
                const path = publish ? encodeURIComponent(id) + '/publish' : 'drafts';
                const payload = publish ? { revision } : { id, revision, title, kind, language, version, effectiveAt, action, summary, body };
                const { document } = await adminRequest<{ document: Policy }>('policies/' + path, signal, payload);
                if (signal.aborted) return;
                setItems(previous => [document, ...(previous || []).filter(item => item.id !== document.id)]);
                setDrafts(previous => previous.map(item => item.language === language ? document : item));
                completed.push(languages[language]);
                setNotice(completed.join('、') + (publish ? '已發佈。' : '已儲存草稿。'));
                if (publish && completed.length < docs.length) setLanguage(docs[completed.length].language);
                if (publish) setPreview(true);
            }
            setLanguage(draft && hasContent(draft) ? draft.language : 'zh-HK');
            setChanged(false);
            setPreview(true);
            moveToHeading();
        });
    };
    const save = () => {
        const incomplete = pending.find(doc => ![doc.title, doc.summary, doc.body].every(value => value.trim()));
        if (incomplete) {
            switchLanguage(incomplete.language);
            setPreview(false);
            setError('請填寫' + languages[incomplete.language] + '的標題、摘要及正文。');
            return;
        }
        if (!draft || !pending.length) return;
        submitDocuments(edits, false);
    };
    const [confirmationTime, setConfirmationTime] = useState(0);
    const immediate = draft && Date.parse(draft.effectiveAt) <= confirmationTime && !items?.some(item =>
        item.kind === draft.kind && item.language === 'zh-HK' && item.status === 'published'
        && Date.parse(item.effectiveAt) > Date.parse(draft.effectiveAt) && Date.parse(item.effectiveAt) <= confirmationTime);
    const publish = () => {
        if (!saved || published || edits.length || !pending.length) return;
        confirmation.current?.close();
        submitDocuments(pending, true);
    };
    const duplicate = (doc: Policy) => {
        if (changed && !window.confirm('放棄尚未儲存的修改？')) return;
        select({ ...initialDraft(doc.kind), title: doc.title, body: doc.body, summary: doc.summary });
        setChanged(true);
    };

    return (
        <fieldset disabled={busy} aria-busy={busy} className="min-w-0 space-y-4">
            <header className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-1">
                    {draft && <Tool label={preview && !published ? '返回編輯' : page ? '返回正文' : '返回版本列表'} icon={ArrowLeftIcon} onClick={back} />}
                    <h2 ref={heading} className="text-lg font-bold">{draft ? kinds[draft.kind] : '條款與政策'}</h2>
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
                            <Tool label="預覽" icon={EyeIcon} disabled={!hasContent(draft)} onClick={() => {
                                if ((document.getElementById('policy-editor') as HTMLFormElement)?.reportValidity()) {
                                    setPreview(true);
                                    setError('');
                                }
                            }} />
                            <button type="submit" form="policy-editor" disabled={!pending.length} className={primary}>
                                <FloppyDiskIcon aria-hidden="true" size={18} />儲存草稿
                            </button>
                        </>
                    )}
                    {!page && draft && !published && preview && (
                        <>
                            <Tool label="編輯草稿" icon={PencilSimpleIcon} onClick={() => setPreview(false)} />
                            {edits.length > 0
                                ? <button type="button" className={primary} onClick={save}>儲存草稿</button>
                                : <button type="button" className={primary} onClick={() => {
                                    setConfirmationTime(Date.now());
                                    confirmation.current?.showModal();
                                }}>
                                    <PaperPlaneTiltIcon size={18} aria-hidden="true" />發佈
                                </button>}
                        </>
                    )}
                    {!page && saved && published && (
                        <>
                            {language === 'zh-HK' && <Tool label="複製為新版本" icon={CopyIcon} onClick={() => duplicate(saved)} />}
                            {saved.action !== 'notice' && <Tool label="查閱用戶紀錄" icon={ListChecksIcon} onClick={() => loadRecords(saved, 0)} />}
                        </>
                    )}
                </div>
            </header>
            {draft && !page && (
                <div role="group" aria-label="文件語言" className="flex w-full gap-1 rounded-xl bg-gray-100 p-1 text-sm font-semibold dark:bg-black/20 sm:w-fit">
                    {drafts.map(doc => (
                        <button key={doc.language} type="button" aria-pressed={language === doc.language}
                            className={'min-h-10 flex-1 whitespace-nowrap rounded-lg px-4 sm:flex-none ' + (language === doc.language
                                ? 'bg-white text-sky-800 shadow-sm dark:bg-trueGray-700 dark:text-sky-200'
                                : 'text-gray-600 hover:text-sky-700 dark:text-gray-300')}
                            onClick={() => switchLanguage(doc.language)}>
                            {languages[doc.language]}
                            {changed && edits.includes(doc) && <span aria-label="未儲存"> ·</span>}
                        </button>
                    ))}
                </div>
            )}
            {notice && <p role="status" className="text-sm text-green-700 dark:text-green-300">{notice}</p>}
            {error && <p role="alert" className="text-sm text-red-700 dark:text-red-300">{error}</p>}
            {!draft && items && <VersionList items={items} open={open} create={kind => select(initialDraft(kind))} />}
            {draft && !preview && <Editor key={language} draft={draft} locked={locked} submit={save} change={value => {
                setDrafts(previous => previous.map(item => item.language === language ? value :
                    { ...item, version: value.version, effectiveAt: value.effectiveAt }));
                setChanged(true);
                setError('');
                setNotice('');
            }} />}
            {preview && draft && (
                <div className="space-y-3">
                    <p className={muted + ' break-all'}>{draft.version} · {languages[language]} · {actions[action]} · {displayTime(draft.effectiveAt)}（澳門）生效</p>
                    {page && saved
                        ? <Records page={page} offset={offset} load={start => loadRecords(saved, start)} />
                        : <>
                            <article lang={language} className={panel + ' break-words p-5 sm:p-7'}>
                                <h3 className="text-xl font-bold">{draft.title}</h3>
                                <p className="my-5 whitespace-pre-wrap rounded-xl bg-sky-50 p-4 text-sm leading-6 dark:bg-sky-950/40">{draft.summary}</p>
                                <div className="whitespace-pre-wrap leading-8">{draft.body}</div>
                            </article>
                        </>}
                </div>
            )}
            {draft && preview && !published && pending.length > 0 && (
                <dialog ref={confirmation} aria-labelledby="publish-policy-title"
                    className="w-11/12 max-w-lg space-y-4 rounded-2xl bg-white p-6 text-gray-900 shadow-xl backdrop:bg-black/40 dark:bg-trueGray-800 dark:text-gray-100">
                    <h3 id="publish-policy-title" className="break-words text-lg font-bold">確定發佈《{drafts[0].title}》？</h3>
                    {sandbox && <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm font-bold text-amber-800 dark:bg-amber-950 dark:text-amber-200">僅發佈至本機沙盒</p>}
                    <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 rounded-xl bg-sky-50 p-4 text-sm leading-6 dark:bg-sky-950/40">
                        <dt>版本</dt><dd className="break-all">{draft.version}</dd>
                        <dt>發佈語言</dt><dd>{pending.map(doc => languages[doc.language]).join('、')}</dd>
                        <dt>生效時間</dt><dd>{immediate && '立即生效 · '}{displayTime(draft.effectiveAt)}（澳門）</dd>
                        <dt>用戶操作</dt><dd>{locked ? '補發翻譯，已確認此版本的用戶毋須再次確認' : actions[action]}</dd>
                    </dl>
                    <p className={muted}>發佈後無法修改此版本的正文。如需修改，請另建新版本。</p>
                    <div className="flex flex-wrap justify-end gap-2">
                        <button type="button" className={secondary} onClick={() => confirmation.current?.close()}>取消</button>
                        <button type="button" className={primary} onClick={publish}>確認發佈</button>
                    </div>
                </dialog>
            )}
        </fieldset>
    );
}
