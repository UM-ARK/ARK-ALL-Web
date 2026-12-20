import Ark from "../components/limited/ark";
import SectionTitle from "../components/sectionTitle";
import { ARKMain } from "../components/uiComponents/ContentBlock"
import {
  BusIcon,
  UsersThreeIcon,
  TranslateIcon,
  UserIcon,
  ChartLineUpIcon,
  KanbanIcon,
  SquaresFourIcon,
  MegaphoneIcon,
} from "@phosphor-icons/react";
import BusImg from "../public/img/home_page/advertisements/Bus.png";
import EventImg from "../public/img/home_page/advertisements/Home3.png";
import CourseImg from "../public/img/home_page/advertisements/Course.png";
import FeaturesImg from "../public/img/home_page/advertisements/Features.png";
import NewsImg from "../public/img/home_page/advertisements/News.png";
import Benefits from "../components/limited/benefits";
import FeatureIcon from "../components/uiComponents/FeatureIcon";
import Cta from "../components/limited/cta";
import Faq from "../components/limited/faq";
import { useTranslation } from "react-i18next";
import { useEffect, useState } from "react";
import { ARKDemoFrame } from "../components/uiComponents/Frames";
import Container from "../components/container";

const Home = () => {

  const { t } = useTranslation();
  const [appPublicStats, setAppPublicStats] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    let retryTimer;

    const loadAppPublicStats = (attempt = 0) => {
      fetch("/public-data/app-public-stats", { signal: controller.signal })
        .then((response) => response.ok ? response.json() : null)
        .then((stats) => {
          if (stats) setAppPublicStats(stats);

          const isIncomplete = !stats?.appStore || !stats?.githubRelease;
          if (isIncomplete && attempt === 0 && !controller.signal.aborted) {
            retryTimer = setTimeout(() => loadAppPublicStats(1), 1500);
          }
        })
        .catch(() => {
          if (attempt === 0 && !controller.signal.aborted) {
            retryTimer = setTimeout(() => loadAppPublicStats(1), 1500);
          }
        });
    };

    loadAppPublicStats();

    return () => {
      controller.abort();
      clearTimeout(retryTimer);
    };
  }, []);

  const demoData = [
    {
      name: t('USRST_num'),
      num: ">21000",
      unit: t('USRST_unit_ppl'),
      icon: UserIcon
    },
    {
      name: t('USRST_ch'),
      num: ">18500",
      unit: t('USRST_unit_ppl'),
      icon: TranslateIcon,
      tone: "life"
    },
    {
      name: t("USRST_active"),
      num: ">4700",
      unit: t('USRST_unit_ppl'),
      icon: ChartLineUpIcon,
      tone: "live"
    },
  ];

  const benefitData = [
    {
      title: t("Take the Bus!"),
      desc: t("THBdesc"),
      image: BusImg,
      bullets: [
        {
          title: t("THBbullets1-title"),
          desc: t("THBbullets1-desc"),
          icon: BusIcon,
          tone: "live",
        },
      ],
    },
    {
      title: t("Club Activity Tracking"),
      desc: t("CATdesc"),
      image: EventImg,
      bullets: [
        {
          title: t("CATbullets1-title"),
          desc: t("CATbullets1-desc"),
          icon: UsersThreeIcon,
          tone: "life",
        },
      ],
    },
    {
      title: t("Course & Schedule Sim"),
      desc: t("CSSdesc"),
      image: CourseImg,
      bullets: [
        {
          title: t("CSSbullets1-title"),
          desc: t("CSSbullets1-desc"),
          icon: KanbanIcon,
        },
      ],
    },
    {
      title: t("All Features Hub"),
      desc: t("AFHdesc"),
      image: FeaturesImg,
      bullets: [
        {
          title: t("AFHbullets1-title"),
          desc: t("AFHbullets1-desc"),
          icon: SquaresFourIcon,
        },
      ],
    },
    {
      title: t("News & Events"),
      desc: t("NEdesc"),
      image: NewsImg,
      bullets: [
        {
          title: t("NEbullets1-title"),
          desc: t("NEbullets1-desc"),
          icon: MegaphoneIcon,
          tone: "alert",
        },
      ],
    },
  ]

  return (
    <ARKMain
      title="澳大學生專用 APP"
      seoTitle={t("Home_seo_title")}
      description={t("Home_seo_desc")}
      canonicalPath="/"
      withOutMargin={true}
    >
      <div>

        {/** 大首頁 */}
        <Ark appPublicStats={appPublicStats} />

        {/** 用戶數據 */}
        <section>
          <SectionTitle
            pretitle={t('User Stats')}
            title={t(`USRST_title`)}>
            {/*t("arkText")*/}
          </SectionTitle>

          <div className={`flex md:w-[40rem] mx-auto mt-10 mb-24 min-[901px]:flex-row max-[900px]:flex-col gap-5`}>
            {demoData.map((data, index) => (
              <div key={index} className={`flex flex-col gap-3 w-48 h-full mx-auto text-center items-center justify-center`}>
                <div>
                  <p className={`text-themeColor font-bold text-sm`}>{data.name}</p>
                </div>
                <FeatureIcon icon={data.icon} tone={data.tone} size={40} />
                <div className={`flex flex-row items-end font-bold text-themeColor`}>
                  <p className={`text-3xl`}>{data.num}</p>
                  <p className={`text-sm opacity-50`}>{data.unit}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 好處 */}
        <section>
          <SectionTitle
            pretitle={t("More Features")}
            title={t("Why Use UM-ARK-ALL?")}>
            {t("arkText")}
          </SectionTitle>

          {benefitData.map((v, k) => (
            <Benefits key={k} data={v} imgPos={k % 2 == 0 ? "left" : "right"} />
          ))}

        </section>

        { /** FAQ */}
        <section>
          <SectionTitle
            pretitle={t("FAQ")}
            title={t("ARK ALL Frequently Asked Questions")}>
            {t("Frequently Asked Questions")}
          </SectionTitle>
          <Faq />
        </section>

        {/** 下載集合 */}
        <Cta />
      </div>
    </ARKMain>
  );
}

// 導航欄、頁腳由 _app 的公開頁佈局統一渲染，換頁時不重新掛載
Home.layout = { navbar: { selected: "Home", fixed: true, hideLogoTextBeforeScroll: true }, popup: true };

export default Home;
