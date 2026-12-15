<script setup lang="ts">
// A yes/no dialog: emits confirm when the main button is pressed; closing it any other way cancels
const open = defineModel<boolean>('open', { required: true })

withDefaults(defineProps<{
  title: string
  description: string
  confirmLabel: string
  cancelLabel?: string
  color?: 'primary' | 'error'
}>(), { cancelLabel: 'Cancel', color: 'primary' })

const emit = defineEmits<{ confirm: [] }>()

function confirm() {
  open.value = false
  emit('confirm')
}
</script>

<template>
  <UModal
    v-model:open="open"
    :title="title"
    :description="description"
    :ui="{ overlay: 'bg-[#15171c]/45', content: 'sm:max-w-[420px] rounded-2xl' }"
  >
    <template #footer>
      <div class="flex w-full justify-end gap-2">
        <UButton :label="cancelLabel" color="neutral" variant="outline" @click="open = false" />
        <UButton :label="confirmLabel" :color="color" @click="confirm" />
      </div>
    </template>
  </UModal>
</template>
