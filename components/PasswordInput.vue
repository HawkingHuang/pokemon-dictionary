<script setup lang="ts">
// Password field with a show / hide toggle
defineProps<{ placeholder?: string; autocomplete?: string }>()
const model = defineModel<string>({ default: '' })
const visible = ref(false)
</script>

<template>
  <UInput
    v-model="model"
    :type="visible ? 'text' : 'password'"
    :placeholder="placeholder"
    :autocomplete="autocomplete"
    size="lg"
    class="w-full"
    :ui="{ base: 'h-[46px] rounded-xl ps-3.5 text-[15px] ring-[#e2e6ec]', trailing: 'pe-1' }"
  >
    <template #trailing>
      <UButton
        color="neutral"
        variant="link"
        :icon="visible ? 'i-mingcute:eye-close-line' : 'i-mingcute:eye-2-line'"
        :aria-label="visible ? 'Hide password' : 'Show password'"
        :aria-pressed="visible"
        @click="visible = !visible"
      />
    </template>
  </UInput>
</template>
