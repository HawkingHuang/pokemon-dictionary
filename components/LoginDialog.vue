<script setup lang="ts">
import type { FormError, TabsItem } from '@nuxt/ui'
import { useAuthStore } from '@/stores/auth'
import { useLoginDialogStore } from '@/stores/loginDialog'

const auth = useAuthStore()
const dialog = useLoginDialogStore()

const mode = ref<'login' | 'register'>('login')
const submitting = ref(false)
const formError = ref<string | null>(null)
const loginState = reactive({ userName: '', password: '' })
const registerState = reactive({ userName: '', email: '', password: '' })

const tabs: TabsItem[] = [
  { label: 'Log in', value: 'login' },
  { label: 'Sign up', value: 'register' },
]

const forSave = computed(() => dialog.reason === 'save')
const isLogin = computed(() => mode.value === 'login')

const title = computed(() => (isLogin.value ? 'Welcome back' : 'Create your account'))
const description = computed(() => {
  const verb = isLogin.value ? 'Log in' : 'Sign up'
  return forSave.value ? `${verb} to save your team.` : `${verb} to save the teams you build.`
})
const submitLabel = computed(() => {
  const action = isLogin.value ? 'Log in' : 'Create account'
  return forSave.value ? `${action} and save` : action
})

// the dialog's field look (canvas design D)
const fieldUi = { label: 'text-[13px] font-semibold text-[#15171c]' }
const inputUi = { base: 'h-[46px] rounded-xl px-3.5 text-[15px] ring-[#e2e6ec]' }

// start clean every time the dialog opens
watch(() => dialog.isOpen, (open) => {
  if (!open) return
  mode.value = 'login'
  formError.value = null
  Object.assign(loginState, { userName: '', password: '' })
  Object.assign(registerState, { userName: '', email: '', password: '' })
})

// switching tabs clears the last server error
watch(mode, () => { formError.value = null })

// the backend's password rules: `need` names a missing one, `add` is the hint when it's the last one
const passwordRules = computed(() => {
  const pw = registerState.password
  return [
    { met: pw.length >= 8, need: '8+ characters', add: 'use at least 8 characters' },
    { met: /\d/.test(pw), need: 'a number', add: 'add a number' },
    { met: /[A-Z]/.test(pw), need: 'an uppercase letter', add: 'add an uppercase letter' },
    { met: /[a-z]/.test(pw), need: 'a lowercase letter', add: 'add a lowercase letter' },
  ]
})
const metCount = computed(() => passwordRules.value.filter(r => r.met).length)

// one line under the strength bar: the full rule at first, then only what's still missing
const passwordHint = computed(() => {
  const missing = passwordRules.value.filter(r => !r.met)
  if (!registerState.password) return 'Use 8+ characters with a number, an uppercase and a lowercase letter.'
  if (!missing.length) return 'Looks good.'
  if (missing.length === 1) return `Almost there: ${missing[0]?.add}.`
  const needs = missing.map(r => r.need)
  return `Still needed: ${needs.slice(0, -1).join(', ')} and ${needs[needs.length - 1]}.`
})

// [field, passes, message] checks → the failing ones as form errors
const failing = (checks: [string, boolean, string][]): FormError[] =>
  checks.filter(([, ok]) => !ok).map(([name, , message]) => ({ name, message }))

const validateLogin = () => failing([
  ['userName', loginState.userName.trim() !== '', 'Enter your username'],
  ['password', loginState.password !== '', 'Enter your password'],
])

const validateRegister = () => failing([
  ['userName', /^[A-Za-z0-9\-._@+]{3,20}$/.test(registerState.userName.trim()), 'Use 3–20 letters, numbers or - . _ @ +'],
  ['email', /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(registerState.email.trim()), 'Enter a valid email address'],
  ['password', metCount.value === passwordRules.value.length, 'Your password doesn’t meet all the rules yet'],
])

const submit = async () => {
  submitting.value = true
  formError.value = null
  try {
    if (isLogin.value) {
      await auth.login({ userName: loginState.userName.trim(), password: loginState.password })
    } else {
      await auth.register({ userName: registerState.userName.trim(), email: registerState.email.trim(), password: registerState.password })
    }
    dialog.finish(true)
  } catch (err) {
    formError.value = apiErrorMessage(err, isLogin.value
      ? 'Could not log in. Please try again.'
      : 'Could not create your account. Please try again.')
  } finally {
    submitting.value = false
  }
}

// closing with the X, Esc or the backdrop means "not logged in"
const onOpenChange = (open: boolean) => {
  if (!open) dialog.finish(false)
}
</script>

<template>
  <UModal
    :open="dialog.isOpen"
    :title="title"
    :description="description"
    :ui="{
      overlay: 'bg-[#15171c]/45',
      content: 'sm:max-w-[440px] rounded-[20px] ring-0 shadow-[0_24px_64px_rgba(21,23,28,0.28)]',
    }"
    @update:open="onOpenChange"
  >
    <template #content="{ close }">
      <div class="flex flex-col gap-[22px] px-8 pt-7 pb-8">
        <!-- visual header; screen readers get the same title from the modal's hidden DialogTitle -->
        <div class="flex items-start justify-between gap-3">
          <div aria-hidden="true">
            <div class="text-[12px] font-semibold uppercase tracking-[2px] text-primary">Pokémon Dictionary</div>
            <div class="mt-2 text-[26px] font-bold leading-tight text-[#15171c]">{{ title }}</div>
            <p class="mt-1.5 text-[14px] text-[#5b6471]">{{ description }}</p>
          </div>
          <UButton icon="i-mingcute:close-line" color="neutral" variant="ghost" size="lg" aria-label="Close" class="-me-3 -mt-1.5" @click="close" />
        </div>

        <!-- the team waiting to be saved -->
        <div v-if="forSave && dialog.team" class="flex items-center gap-2.5 self-start rounded-full bg-[#eef3fb] py-1.5 ps-1.5 pe-3.5">
          <div class="flex -space-x-2">
            <img
              v-for="(m, i) in dialog.team.members"
              :key="i"
              :src="spriteUrl(m.id)"
              :alt="capitalizeName(m.name)"
              class="size-[26px] rounded-full bg-white object-contain ring-2 ring-white [image-rendering:pixelated]"
            >
          </div>
          <span class="text-[13px] font-bold text-[#15171c]">{{ dialog.team.name }}</span>
          <span class="text-[13px] text-[#5b6471]">{{ dialog.team.members.length }} Pokémon</span>
        </div>

        <UTabs
          v-model="mode"
          :items="tabs"
          :content="false"
          color="neutral"
          :ui="{
            root: 'w-full',
            list: 'w-full rounded-xl bg-[#eef1f6] p-1',
            indicator: 'rounded-[9px] bg-white shadow-[0_1px_3px_rgba(26,26,26,0.12)]',
            trigger: 'h-[38px] justify-center rounded-[9px] text-[14px] font-bold data-[state=active]:text-[#15171c] data-[state=inactive]:text-[#5b6471]',
          }"
        />

        <UAlert v-if="formError" color="error" variant="subtle" icon="i-mingcute:warning-line" :title="formError" />

        <UForm v-if="isLogin" :state="loginState" :validate="validateLogin" class="flex flex-col gap-[22px]" @submit="submit">
          <div class="flex flex-col gap-4">
            <UFormField label="Username" name="userName" :ui="fieldUi">
              <UInput v-model="loginState.userName" placeholder="Your username" autocomplete="username" size="lg" class="w-full" :ui="inputUi" />
            </UFormField>
            <UFormField label="Password" name="password" :ui="fieldUi">
              <PasswordInput v-model="loginState.password" placeholder="Your password" autocomplete="current-password" />
            </UFormField>
          </div>
          <UButton type="submit" block :loading="submitting" :label="submitLabel" class="h-12 rounded-xl text-[15px] font-bold" />
        </UForm>

        <UForm v-else :state="registerState" :validate="validateRegister" class="flex flex-col gap-[22px]" @submit="submit">
          <div class="flex flex-col gap-4">
            <UFormField label="Username" name="userName" :ui="fieldUi">
              <UInput v-model="registerState.userName" placeholder="3–20 letters or numbers" autocomplete="username" size="lg" class="w-full" :ui="inputUi" />
            </UFormField>
            <UFormField label="Email" name="email" :ui="fieldUi">
              <UInput v-model="registerState.email" type="email" placeholder="you@example.com" autocomplete="email" size="lg" class="w-full" :ui="inputUi" />
            </UFormField>
            <UFormField label="Password" name="password" :ui="fieldUi">
              <PasswordInput v-model="registerState.password" placeholder="Create a password" autocomplete="new-password" />
              <!-- strength bar: one segment per rule met -->
              <div aria-hidden="true" class="mt-2.5 grid grid-cols-4 gap-1.5">
                <span v-for="n in passwordRules.length" :key="n" class="h-1 rounded-full" :class="n <= metCount ? 'bg-primary' : 'bg-[#e2e6ec]'" />
              </div>
              <p class="mt-2 text-[12px]" :class="metCount === passwordRules.length ? 'text-primary' : 'text-[#5b6471]'" aria-live="polite">{{ passwordHint }}</p>
            </UFormField>
          </div>
          <UButton type="submit" block :loading="submitting" :label="submitLabel" class="h-12 rounded-xl text-[15px] font-bold" />
        </UForm>
      </div>
    </template>
  </UModal>
</template>
