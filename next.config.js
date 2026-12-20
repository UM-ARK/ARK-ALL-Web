module.exports = {
  i18n: {
    locales: ["en"],
    defaultLocale: "en",
  },
  output: "standalone",
  // 正式部署在倉庫內的獨立目錄建置，避免外層鎖檔改變 standalone 的目錄結構。
  outputFileTracingRoot: __dirname,

  async rewrites() {
    return [
      {
        source: '/public-data/app-public-stats',
        destination: '/api/app-public-stats',
      },
    ]
  },

  async redirects() {
    return [
      {
        source: '/home',
        destination: '/',
        permanent: true,
      },
      {
        source: '/user_agreement.html',
        destination: '/user_agreement',
        permanent: true,
      },
      {
        source: '/qa.html',
        destination: '/qa',
        permanent: true,
      },
    ]
  },
};
