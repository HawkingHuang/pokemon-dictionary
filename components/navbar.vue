<script setup lang="ts">
import type { DropdownMenuItem } from '@nuxt/ui'
import { useAuthStore } from '@/stores/auth'
import { useLoginDialogStore } from '@/stores/loginDialog'

const links = [
  {
    label: 'Home',
    icon: 'i-mingcute:home-5-line',
    to: '/'
  },
  {
    label: 'Version',
    icon: 'i-mingcute:version-line',
    to: '/version'
  },
  {
    label: 'Pokédex',
    icon: 'i-mingcute:book-2-line',
    to: '/pokedex'
  },
  {
    label: 'Pokémon',
    icon: 'i-gg:pokemon',
    to: '/pokemon'
  },
  {
    label: 'Team',
    icon: 'i-mingcute:group-3-line',
    to: '/team'
  },
]

const auth = useAuthStore()
const loginDialog = useLoginDialogStore()

const userMenu: DropdownMenuItem[] = [
  { label: 'Log out', icon: 'i-mingcute:exit-line', onSelect: () => { void auth.logout() } },
]
</script>

<template>
  <div class="flex items-center justify-between gap-2 border-b border-gray-200 pe-2 dark:border-gray-800">
    <UNavigationMenu :items="links" orientation="horizontal" class="min-w-0 flex-1" />
    <!-- login state only exists in the browser, so it stays out of the server render -->
    <ClientOnly>
      <template v-if="auth.ready">
        <UDropdownMenu v-if="auth.isLoggedIn" :items="userMenu">
          <UButton color="neutral" variant="ghost" icon="i-mingcute:user-3-line" :label="auth.userName ?? ''" trailing-icon="i-mingcute:down-line" />
        </UDropdownMenu>
        <UButton v-else variant="soft" icon="i-mingcute:user-3-line" label="Log in" @click="loginDialog.request('nav')" />
      </template>
    </ClientOnly>
  </div>
</template>
