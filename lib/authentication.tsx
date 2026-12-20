// 包引用
import axios from 'axios';
import qs from 'qs';

// 本地引用
import { BASE_URI, GET } from '../utils/pathMap';
import { IClubSignin, IClubSigninResponse, IClubRequestResult } from '../types/index.d';
import { NextRouter } from 'next/router';
import { hasClubSessionMarker, markClubSession } from './clubSession';

const FORM_HEADERS = { 'Content-Type': 'application/x-www-form-urlencoded' };

export const block = (msg: string, router: NextRouter) => {
    alert(msg || '請先登入社團帳號。');
    // window.location.href = '/clubsignin';
    router.push('/clubsignin');
}

// 頁面社團編號須與目前登入的社團相符。後端另行驗證寫入權限。
export const authGuard = (authParams: {
    credentialName?: string,
    urlParamName: string,
    compareValue?: string
}, router: NextRouter): null | string => {
    let { credentialName, urlParamName, compareValue } = authParams;

    // URL有誤：不存在url變量
    if (urlParamName == void 0) {
        block('頁面連結不完整，請重新登入後再試。', router);
        return null;
    }

    // URL參數有誤：存在url變量，但不存在目標所對應的變量。
    const urlParams = qs.parse(window.location.search, { ignoreQueryPrefix: true });
    if (urlParams[urlParamName] == void 0) {
        block('頁面連結已失效，請從社團管理首頁重新開啟。', router);
        return null;
    }

    // URL 參數存在，但與登錄club number不符。
    if (!compareValue || urlParams[urlParamName] != compareValue) {
        block('登入的社團與此頁面不符，請重新登入正確的社團帳號。', router);
        return null;
    }

    // 缺少本機登入標記
    const credential = credentialName
        ? localStorage.getItem(credentialName)
        : hasClubSessionMarker();
    if (!credential) {
        block('登入已過期，請重新登入後繼續管理社團資料。', router);
        return null;
    }

    return urlParams[urlParamName];
}

export const clubSignIn = async (_data: IClubSignin, config: {
    router: NextRouter,
    setLogin: (id: string, token: string) => void,
    onTemporary: (name: string) => void,
}): Promise<IClubRequestResult> => {

    let data = {
        account: _data.account + '',
        password: _data.password + '',
    };

    const { router, setLogin } = config;

    // 賬號和密碼檢查
    if (!data.account || !data.password) {
        const invalid = { ok: false, status: 'validation_error' as const, message: '請輸入帳號和密碼。' };
        window.alert(invalid.message);
        return invalid;
    }

    const sandbox = process.env.NEXT_PUBLIC_ADMIN_SANDBOX === '1';
    const URL = sandbox ? '/api/v2/admin/organizations/signin' : BASE_URI + GET.CLUB_SIGN_IN;

    try {
        const res = await axios.post(URL, qs.stringify(data), {
            headers: FORM_HEADERS,
            withCredentials: true,
        });
        const json: IClubSigninResponse = res.data;
        if (json.code === 'change_password') {
            config.onTemporary(res.data.name);
            return { ok: false, status: 'validation_error', code: json.code, message: '請設定新密碼。' };
        }
        if (sandbox && json.code === 'sandbox') {
            window.alert('本機沙盒登入成功。此沙盒只提供組織帳號管理，未連接正式工作台。');
            return { ok: true, status: 'success', message: '本機沙盒登入成功。' };
        }
        // Success is `message === 'success'`. JWT lives in the ARK_TOKEN cookie, not JSON.
        if (json.message === 'success') {
            const clubNum = json.content.club_num.toString();
            markClubSession(clubNum);
            setLogin(clubNum, '');
            router.push('./club/clubInfo');
            return { ok: true, status: 'success', message: '登入成功。', data: json.content, code: json.code };
        }
        const failed = { ok: false, status: 'unauthenticated' as const, message: '帳號或密碼不正確，請確認後再試。', code: json.code };
        window.alert(failed.message);
        return failed;
    } catch (error) {
        const responseStatus = axios.isAxiosError(error) ? error.response?.status : undefined;
        if (responseStatus === 429) {
            const message = '登入次數過多，請稍後再試。';
            window.alert(message);
            return { ok: false, status: 'unauthenticated', message };
        }
        const failed = responseStatus && responseStatus >= 500
            ? { ok: false, status: 'server_error' as const, message: '伺服器暫時無法登入，請稍後再試。' }
            : responseStatus && responseStatus >= 400
                ? { ok: false, status: 'unauthenticated' as const, message: '帳號或密碼不正確，請確認後再試。' }
                : { ok: false, status: 'network_error' as const, message: '無法連線到伺服器，請檢查網路後再試。' };
        window.alert(failed.message);
        return failed;
    }
}
