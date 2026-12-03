import { useAuthStore } from '@/stores/auth'

// Browser only: check the login state from the refresh cookie on page load
export default defineNuxtPlugin(() => {
  void useAuthStore().initSession()
})
