// @nuxt/ui theme: brand blue as primary, slate grays as neutral
export default defineAppConfig({
  ui: {
    colors: {
      primary: 'brand',
      neutral: 'slate'
    },
    // built-in component icons (modal close, loading spinner, chevrons…) use MingCute, like the navbar
    icons: {
      arrowLeft: 'i-mingcute:arrow-left-line',
      arrowRight: 'i-mingcute:arrow-right-line',
      check: 'i-mingcute:check-line',
      chevronDown: 'i-mingcute:down-line',
      chevronLeft: 'i-mingcute:left-line',
      chevronRight: 'i-mingcute:right-line',
      chevronUp: 'i-mingcute:up-line',
      close: 'i-mingcute:close-line',
      error: 'i-mingcute:close-circle-line',
      eye: 'i-mingcute:eye-2-line',
      eyeOff: 'i-mingcute:eye-close-line',
      info: 'i-mingcute:information-line',
      loading: 'i-mingcute:loading-line',
      menu: 'i-mingcute:menu-line',
      search: 'i-mingcute:search-line',
      success: 'i-mingcute:check-circle-line',
      warning: 'i-mingcute:warning-line'
    }
  }
})
