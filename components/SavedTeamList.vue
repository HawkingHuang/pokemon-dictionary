<script setup lang="ts">
import { TEAM_SIZE } from '@/utils/constants'
import type { SavedTeam } from '@/types'

// The "My teams" tab: the user's saved teams; the page decides what selecting or deleting does
const props = defineProps<{
  teams: SavedTeam[]
  activeId: number | null
  loggedIn: boolean
  loading: boolean
  failed: boolean
  nameOf: (id: number) => string
}>()

const emit = defineEmits<{
  select: [team: SavedTeam]
  remove: [team: SavedTeam]
  create: []
  login: []
  retry: []
}>()

const rows = computed(() => props.teams.map(t => ({
  team: t,
  active: t.id === props.activeId,
  updated: formatTimeAgo(t.updatedAt),
  members: t.pokemonIds.map((id, i) => ({ key: i, sprite: spriteUrl(id), name: capitalizeName(props.nameOf(id)) })),
  blanks: Math.max(0, TEAM_SIZE - t.pokemonIds.length),
})))
</script>

<template>
  <div v-if="!loggedIn" class="flex flex-col items-center gap-2.5 px-3 py-7 text-center">
    <UIcon name="i-mingcute:lock-line" class="size-9 text-[#9aa3b0]" />
    <div class="text-[15px] font-bold text-[#15171c]">Log in to see your saved teams</div>
    <UButton label="Log in" class="mt-1" @click="emit('login')" />
  </div>

  <div v-else-if="loading && !teams.length" class="flex justify-center py-8">
    <UIcon name="i-mingcute:loading-line" class="size-6 animate-spin text-[#9aa3b0]" />
  </div>

  <div v-else-if="failed" class="flex flex-col items-center gap-2.5 px-3 py-7 text-center">
    <div class="text-[14px] text-[#5b6471]">Could not load your teams.</div>
    <UButton label="Try again" color="neutral" variant="outline" @click="emit('retry')" />
  </div>

  <div v-else class="flex flex-col gap-2.5">
    <UButton label="New team" icon="i-mingcute:add-line" variant="outline" block @click="emit('create')" />

    <div v-if="!teams.length" class="flex flex-col items-center gap-2 px-3 py-6 text-center">
      <UIcon name="i-mingcute:folder-open-line" class="size-9 text-[#9aa3b0]" />
      <div class="text-[15px] font-bold text-[#15171c]">No saved teams yet</div>
      <p class="text-[13px] leading-normal text-[#5b6471]">Build a team and press Save team. It will show up here.</p>
    </div>

    <!-- hand-rolled rows to match the design mock (see CLAUDE.md §7); scrolls like the search results -->
    <div v-if="teams.length" class="flex max-h-[540px] flex-col gap-2.5 overflow-auto custom-scroll">
      <div
        v-for="r in rows"
        :key="r.team.id"
        class="flex items-center gap-1 rounded-xl border py-1 pe-1"
        :class="r.active ? 'border-primary bg-[#eef3fb]' : 'border-[#e2e6ec] bg-white'"
      >
        <button
          type="button"
          class="group flex min-w-0 flex-1 flex-col gap-2 py-2 ps-3 pe-1 text-left"
          @click="emit('select', r.team)"
        >
          <span class="flex w-full items-center gap-2">
            <span class="truncate text-[15px] font-bold text-[#15171c] group-hover:text-primary">{{ r.team.name }}</span>
            <span v-if="r.active" class="flex-none rounded-full bg-primary px-2 py-px text-[11px] font-bold text-white">Editing</span>
            <span class="ms-auto flex-none text-[12px] text-[#6b7280]">{{ r.updated }}</span>
          </span>
          <span class="flex gap-1">
            <img
              v-for="m in r.members"
              :key="m.key"
              :src="m.sprite"
              :alt="m.name"
              :title="m.name"
              class="size-[38px] rounded-lg bg-[#f7f9fc] object-contain [image-rendering:pixelated]"
            >
            <span v-for="n in r.blanks" :key="'blank-' + n" class="size-[38px] rounded-lg border-[1.5px] border-dashed border-[#d4dae3]" />
          </span>
        </button>
        <UButton
          icon="i-mingcute:delete-2-line"
          color="neutral"
          variant="ghost"
          :aria-label="`Delete ${r.team.name}`"
          class="flex-none text-[#6b7280] hover:bg-[#fdecec] hover:text-[#b42828]"
          @click="emit('remove', r.team)"
        />
      </div>
    </div>
  </div>
</template>
