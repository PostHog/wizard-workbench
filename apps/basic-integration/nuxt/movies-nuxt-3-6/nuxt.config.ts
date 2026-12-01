const isDev = process.env.NODE_ENV === 'development'
const rawPosthogToken = process.env.NUXT_PUBLIC_POSTHOG_PROJECT_TOKEN
const posthogToken = rawPosthogToken?.trim() ? rawPosthogToken.trim() : undefined
const rawPosthogHost = process.env.NUXT_PUBLIC_POSTHOG_HOST
const posthogHost = rawPosthogHost?.trim() ? rawPosthogHost.trim() : undefined

if ((!posthogToken || !posthogHost) && process.env.NODE_ENV !== 'production') {
  const missingVariable = !posthogToken
    ? 'NUXT_PUBLIC_POSTHOG_PROJECT_TOKEN'
    : 'NUXT_PUBLIC_POSTHOG_HOST'
  console.warn(`${missingVariable} variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once ${missingVariable} is configured`)
}

// const apiBaseUrl = 'http://localhost:3001'
const apiBaseUrl = 'https://movies-proxy.vercel.app'

export default defineNuxtConfig({
  modules: [
    '@vueuse/nuxt',
    '@unocss/nuxt',
    '@pinia/nuxt',
    '@nuxt/image-edge',
    '@nuxtjs/i18n',
  ],
  experimental: {
    inlineSSRStyles: false,
    viewTransition: true,
  },
  routeRules: {
    '/**': isDev ? {} : { cache: { swr: true, maxAge: 120, staleMaxAge: 60, headersOnly: true } },
  },
  runtimeConfig: {
    public: {
      apiBaseUrl,
      posthog: {
        publicKey: posthogToken,
        host: posthogHost,
        defaults: '2025-05-24',
      },
    },
  },
  devtools: {
    enabled: true,
  },
  image: {
    provider: 'proxy',
    providers: {
      proxy: {
        provider: 'ipx',
        options: {
          baseURL: `${apiBaseUrl}/ipx`,
        },
      },
    },
  },
  nitro: {
    routeRules: {
      '/**': { isr: false },
    },
  },
  i18n: {
    detectBrowserLanguage: {
      useCookie: false,
      fallbackLocale: 'en',
    },
    strategy: 'no_prefix',
    locales: [
      {
        code: 'en',
        file: 'en.json',
      },
      {
        code: 'de-DE',
        file: 'de-DE.json',
      },
      {
        code: 'es-ES',
        file: 'es-ES.json',
      },
      {
        code: 'ja',
        file: 'ja.json',
      },
      {
        code: 'zh-CN',
        file: 'zh-CN.json',
      },
    ],
    lazy: true,
    langDir: 'internationalization',
    defaultLocale: 'en',
  },
})
