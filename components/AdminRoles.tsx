import React from 'react';
import { BookOpenTextIcon, ChartBarIcon, CheckCircleIcon, CrownIcon, MegaphoneIcon, PencilLineIcon } from '@phosphor-icons/react';
import { MemberRole, roles } from '../lib/adminMembers';

const capabilities = {
    owner: { icon: CrownIcon, text: '管理成員和全部角色權限', detail: '可邀請、審批、改權及撤權，並擁有下列全部權限。此角色不接受邀請。' },
    operations: { icon: MegaphoneIcon, text: '管理組織及邀請', detail: '可邀請、建立及編輯組織，亦可重設臨時密碼。只有超級管理員可管理澳大官方及 ARK 組織，或停用及恢復帳號。' },
    compliance: { icon: BookOpenTextIcon, text: '發佈條款與政策、查閱紀錄', detail: '編輯、發佈條款與政策及查閱用戶確認紀錄。個人資料請求工具尚未開放。' },
    editor: { icon: PencilLineIcon, text: '撰寫內容草稿', detail: '只可編輯一般內容草稿，不能發佈或修改條款與政策。內容工具尚未開放。' },
    analyst: { icon: ChartBarIcon, text: '只讀統計數據', detail: '只可查看統計，不能查看個別用戶紀錄或修改資料。統計工具尚未開放。' },
};

export function RoleInfo({ role }: { role: keyof typeof roles }) {
    const { icon: Icon, detail } = capabilities[role];
    return (
        <div className="flex items-start gap-3 py-2 text-sm leading-6">
            <Icon aria-hidden size={21} className="mt-0.5 shrink-0 text-sky-700 dark:text-sky-300" />
            <div><strong>{roles[role]}</strong><p className="text-gray-600 dark:text-gray-300">{detail}</p></div>
        </div>
    );
}

export function RolePicker({ enabledRoles, initial = enabledRoles[0] }: { enabledRoles: MemberRole[]; initial?: keyof typeof roles }) {
    if (enabledRoles.length === 1) {
        return (
            <>
                <input type="hidden" name="role" value={enabledRoles[0]} />
                <RoleInfo role={enabledRoles[0]} />
            </>
        );
    }
    return (
        <fieldset className="grid min-w-0 grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
            <legend className="sr-only">選擇受邀角色</legend>
            {enabledRoles.map(role => {
                const { icon: Icon, text, detail } = capabilities[role];
                return (
                    <label key={role} className="relative flex cursor-pointer" title={detail}>
                        <input className="peer sr-only" name="role" type="radio" defaultChecked={role === initial} value={role} required />
                        <span className="flex w-full flex-col rounded-xl border border-gray-200 bg-white p-3 transition-colors hover:border-sky-400 peer-checked:border-sky-600 peer-checked:bg-sky-50 peer-checked:ring-1 peer-checked:ring-sky-600 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-sky-500 dark:border-white/15 dark:bg-trueGray-800 dark:peer-checked:border-sky-400 dark:peer-checked:bg-sky-950 sm:p-4">
                            <Icon weight="duotone" size={25} aria-hidden className="mb-2 text-sky-700 dark:text-sky-300" />
                            <strong className="text-sm sm:text-base">{roles[role]}</strong>
                            <span className="mt-1 text-xs leading-5 text-gray-600 dark:text-gray-300 sm:text-sm">{text}</span>
                        </span>
                        <CheckCircleIcon weight="fill" aria-hidden size={20} className="absolute right-3 top-3 hidden text-sky-700 peer-checked:block dark:text-sky-300" />
                    </label>
                );
            })}
        </fieldset>
    );
}

export function RoleGuide({ enabledRoles }: { enabledRoles: MemberRole[] }) {
    if (enabledRoles.length < 2) return null;
    return (
        <details className="text-sm">
            <summary className="w-fit cursor-pointer font-semibold text-sky-700 dark:text-sky-300">各角色權限</summary>
            <div className="mt-5 divide-y divide-gray-200 rounded-xl bg-gray-50 px-3 py-1 dark:divide-white/10 dark:bg-black/20 sm:px-4">
                {enabledRoles.map(role => <RoleInfo key={role} role={role} />)}
            </div>
        </details>
    );
}
