const adminSandbox = process.env.NODE_ENV === 'development' && process.env.ARK_ADMIN_SANDBOX === '1';

module.exports = {
  ...(adminSandbox ? { distDir: '.next-admin-local' } : {}),
  i18n: {
    locales: ["en"],
    defaultLocale: "en",
  },
  output: "standalone",
  env: { NEXT_PUBLIC_ADMIN_SANDBOX: adminSandbox ? '1' : '0' },
  // 正式部署在倉庫內的獨立目錄建置，避免外層鎖檔改變 standalone 的目錄結構。
  outputFileTracingRoot: __dirname,

  async headers() {
    if (!adminSandbox) return []
    return [{
      source: '/:path*',
      headers: [{
        key: 'Content-Security-Policy',
        value: "connect-src 'self' ws://127.0.0.1:3080; form-action 'self'; base-uri 'self'",
      }],
    }]
  },

  async rewrites() {
    return [
      ...(adminSandbox ? [{
        source: '/api/v2/admin/:path*',
        destination: 'http://127.0.0.1:8019/api/v2/admin/:path*',
      }, {
        source: '/api/v2/policies/read/terms',
        destination: 'http://127.0.0.1:8019/api/v2/policies/read/terms',
      }, {
        source: '/:document(terms|privacy|guidelines)',
        destination: 'http://127.0.0.1:8019/:document',
      }] : []),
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
