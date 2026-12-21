export const tags: Record<string, string> = {
    SA: '學生會', SOCIETY: '學會', CLUB: '社團', COLLEGE: '書院',
    OFFICIAL: '澳大官方', ARK: 'ARK', MEDIA: '媒體', BUSINESS: '商業', 'N/A': '其他',
};

export type Organization = {
    id: string;
    name: string;
    number: number;
    account: string;
    logo?: string;
    tag: string;
    status: string;
    activities: number;
    lastLogin?: number;
    lastActivity?: number;
    registered?: string;
    until?: string;
    agreement?: string;
    agreementVersion?: string;
    intro?: string;
    contact?: Record<string, unknown>[];
    canEdit: boolean;
    revision: string;
};

export type Directory = {
    clubs: Organization[];
    invitations: { id: string; revision: string; name: string; tag: string; email?: string; note?: string; expires: string; status: string; canEdit: boolean }[];
    audit: { id: string; name: string; actor: string; action: string; at: string }[];
};

export type Receipt = { name: string; account?: string; password?: string; until: string; code?: string; refreshed?: boolean };

const messages: Record<string, string> = {
    terms: '服務條款已更新或暫時無法提供，請重新整理並閱讀最新版本。',
    invalid: '請檢查組織名稱、類型及各項資料。',
    duplicate: '名稱或帳號已使用，或這個組織仍有有效邀請。',
    stale: '資料已變更，請重新整理後再試。',
    expired: '邀請連結已失效，請向管理員索取最新連結。',
    credentials: '臨時密碼無效或已過期，請聯絡管理員。',
    account: '帳號須為 3 至 30 個英文字母或數字。',
    logo: '請上傳 2 MB 以內的 JPG 或 PNG 圖片，最多 1,200 萬像素。',
    password: '請設定 15 至 128 個字元的新密碼，避免常見密碼、重複字元、純數字及沿用臨時密碼。',
    storage: '未能儲存圖片，請稍後再試。',
};

export class AccessExpired extends Error {}

export async function organizationRequest<T>(path: string, data?: FormData, signal?: AbortSignal): Promise<T> {
    const res = await fetch('/api/v2/admin/organizations/' + path, {
        method: data ? 'POST' : 'GET', body: data, cache: 'no-store', redirect: 'error',
        credentials: 'same-origin', referrerPolicy: 'no-referrer', signal,
    });
    if (res.status === 401 || res.status === 403) throw new AccessExpired('沒有操作權限，請重新登入。');
    if (res.status === 429) throw new Error('操作太頻密，請稍後再試。');
    if (res.status === 413) throw new Error('圖片太大，請縮小後再試。');
    const result = await res.json().catch(() => null);
    if (!res.ok || !result) throw new Error(messages[result?.error] || '暫時未能處理，請重新整理以確認結果。');
    return result;
}

export function errorMessage(error: unknown) {
    return error instanceof Error && !(error instanceof TypeError) ? error.message : '網絡連線中斷，請重新整理以確認結果。';
}
