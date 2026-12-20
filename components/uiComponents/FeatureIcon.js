// 沿用 App 服務頁的無底框圖示和四組功能色。
const tones = {
  core: "text-themeColor dark:text-[#4A9CDE]",
  live: "text-[#18A957] dark:text-[#4ADE80]",
  life: "text-[#EA7615] dark:text-[#FB923C]",
  alert: "text-[#E6536C] dark:text-[#FB7185]",
  neutral: "text-gray-900 dark:text-gray-100",
};

export default function FeatureIcon({ icon: Icon, tone = "core", size = 26, className = "" }) {
  return (
    <span
      aria-hidden="true"
      className={`flex min-h-[34px] min-w-9 shrink-0 items-center justify-center ${tones[tone]} ${className}`}
    >
      <Icon size={size} weight="duotone" />
    </span>
  );
}
