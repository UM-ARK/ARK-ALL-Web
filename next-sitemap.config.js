/** @type {import('next-sitemap').IConfig} */
module.exports = {
  siteUrl: 'https://umall.one',
  generateRobotsTxt: true,
  exclude: [
    '/admin',
    '/admin/*',
    '/club/*',
    '/api/*',
    '/app/*',
    '/server-sitemap.xml',
  ],
  robotsTxtOptions: {
    policies: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/admin', '/club/', '/api/', '/app/'],
      },
    ],
  },
};
