const memberRoles = {
    operations: '營運管理員',
    compliance: '合規管理員',
    editor: '內容編輯',
    analyst: '數據分析員',
};
export const roles = { owner: '超級管理員', ...memberRoles };
export type MemberRole = keyof typeof memberRoles;

export type AdminAccount = {
    id: string;
    name: string;
    role: keyof typeof roles;
    expiresAt: string | null;
};
export type Member = AdminAccount & {
    oid: string;
    status: 'pending' | 'active' | 'expired' | 'revoked';
};
export type Directory = {
    enabledRoles?: MemberRole[];
    members: Member[];
    invitations: { id: string; role: MemberRole; expiresAt: string }[];
    audit: { action: 'invite' | 'cancel' | 'request' | 'grant' | 'revoke'; at: string; target: string }[];
};

export const displayTime = (value: string) => new Date(value).toLocaleString('zh-HK', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Macau',
    hour12: false,
});
export const expiryLabel = (value: string | null) => value ? displayTime(value) + ' 到期（澳門時間）' : '不設到期日';

// datetime-local 不帶時區。統一以澳門時間展示及輸入，不受管理員身處地影響。
export const macauInput = (value: string | null) => value
    ? new Date(Date.parse(value) + 8 * 3600000).toISOString().slice(0, 16)
    : '';

export class SessionExpired extends Error {}

export async function adminRequest<T>(path: string, signal: AbortSignal, body?: object): Promise<T> {
    const response = await fetch('/api/v2/admin/' + path, {
        method: body ? 'POST' : 'GET',
        ...(body && { body: JSON.stringify(body), headers: { 'Content-Type': 'application/json' } }),
        credentials: 'same-origin',
        referrerPolicy: 'same-origin',
        redirect: 'error',
        cache: 'no-store',
        signal,
    });
    if (response.status === 401 || response.status === 403) throw new SessionExpired();
    if (!response.ok) {
        if (path.startsWith('policies/')) {
            const { error } = await response.json().catch(() => ({}));
            const messages = new Map([
                ['duplicate_version', '已有相同語言及版本，請開啟原有草稿或更改版本。'],
                ['translation_source_required', '請先發佈同一版本的繁體中文正文。'],
                ['translation_action_mismatch', '確認方式須與繁體中文版本一致。'],
                ['stale_draft', '草稿已變更，請重新整理後再編輯。'],
            ]);
            if (messages.has(error)) throw new Error(messages.get(error));
            if (response.status === 400) throw new Error('請檢查文件內容、版本及生效時間。');
            if (response.status === 404) throw new Error('找不到此版本，請重新整理。');
        }
        const messages: Record<number, string> = {
            400: '請檢查角色及到期時間後再試。',
            404: '找不到此成員或邀請，請重新整理。',
            409: '資料已變更，請重新整理後再試。',
            429: '操作太頻密，請稍後再試。',
        };
        throw new Error(messages[response.status] || '暫時未能處理，請重新整理以確認結果。');
    }
    return response.json();
}
