<script setup lang="ts">
import { VueDraggable } from 'vue-draggable-plus'
import { TEAM_SIZE } from '@/utils/constants'
import { fetchPokemonIndex, fetchPokemonDetail } from '@/services/pokeapi'
import { createTeam, deleteTeam, fetchTeams, updateTeam } from '@/services/teams'
import { useAuthStore } from '@/stores/auth'
import { useLoginDialogStore } from '@/stores/loginDialog'
import type { TeamMember, PokemonDetail, SavedTeam, TeamRequest } from '@/types'

definePageMeta({ layout: 'base-layout' })

// ---- search source: the full name/id list, fetched once (memoized in the service) ----
const pokemonList = ref<{ name: string; id: number }[]>([])
const query = ref('')
const leftTab = ref<'search' | 'teams'>('search')
const leftTabs = [{ value: 'search', label: 'Search Pokémon' }, { value: 'teams', label: 'My teams' }] as const

const namesById = computed(() => new Map(pokemonList.value.map(p => [p.id, p.name])))
const nameOf = (id: number) => namesById.value.get(id) ?? `#${id}`

onMounted(async () => {
  try { pokemonList.value = await fetchPokemonIndex() }
  catch (e) { console.error(e) }
})

// ---- resolved details per id, to enrich suggestions (the fetch is memoized in the service) ----
const details = reactive<Record<number, PokemonDetail>>({})

const loadDetail = (id: number) => {
  if (details[id]) return
  fetchPokemonDetail(id).then(d => { details[id] = d }).catch(e => console.error(e))
}

// ---- live suggestions (top 10), each enriched with cached detail when available ----
const dropdownResults = computed(() => {
  const q = query.value.trim().toLowerCase()
  if (!q) return []
  return pokemonList.value
    .filter(p => p.name.toLowerCase().includes(q) || String(p.id).includes(q))
    .slice(0, 10)
    .map(p => ({ ...p, no: formatDexNumber(p.id), sprite: spriteUrl(p.id), detail: details[p.id] }))
})

// prefetch type/BST info for whatever is currently shown (idempotent + cached)
watch(dropdownResults, list => list.forEach(r => loadDetail(r.id)))

// ---- team ----
const team = ref<TeamMember[]>([])
let uid = 0
const teamLabel = computed(() => `${team.value.length} / ${TEAM_SIZE}`)
const emptyCount = computed(() => Math.max(0, TEAM_SIZE - team.value.length))

const pushMember = (d: PokemonDetail) => {
  team.value.push({ uid: uid++, ...d })
}

const addToTeam = async (id: number) => {
  if (team.value.length >= TEAM_SIZE) return // duplicates are allowed; only cap the size

  try {
    const d = await fetchPokemonDetail(id) // memoized — instant if already prefetched
    if (team.value.length < TEAM_SIZE) pushMember(d)
  } catch (e) { console.error(e) }
}

const removeMember = (memberUid: number) => {
  team.value = team.value.filter(m => m.uid !== memberUid)
}

// ---- defensive weakness analysis ----
const warnings = computed(() => analyzeTeamWeaknesses(team.value))

// ---- saving: anyone can build a team, but saving needs an account ----
const auth = useAuthStore()
const loginDialog = useLoginDialogStore()
const toast = useToast()

const SAVE_FAILED = 'Could not save your team. Please try again.'
const teamName = ref('')
const saving = ref(false)
const saveError = ref<string | null>(null)

// the backend copy: its id, the account that owns it, and the payload last sent
const saved = ref<{ id: number; owner: string; snapshot: string } | null>(null)

// one builder for the body, so a loaded team's snapshot matches what saving would send
const toRequest = (name: string, pokemonIds: number[]): TeamRequest => ({
  name: name.trim(),
  pokemonIds,
  groupIds: [], // groups come in a later round
})
const payload = computed(() => toRequest(teamName.value, team.value.map(m => m.id)))
const snapshot = computed(() => JSON.stringify(payload.value))

// logged out, or logged in as someone else → this team counts as not saved yet
const savedCopy = computed(() => (saved.value?.owner === auth.userName ? saved.value : null))
const isDirty = computed(() => snapshot.value !== savedCopy.value?.snapshot)
const canSave = computed(() => team.value.length > 0 && payload.value.name !== '' && isDirty.value && !saving.value)
const saveStatus = computed(() => (savedCopy.value ? (isDirty.value ? 'Unsaved changes' : 'Saved') : null))

// first save creates the team, later saves replace the same one
const persist = async () => {
  const body = payload.value
  const sent = snapshot.value
  const id = savedCopy.value?.id
  const result = id === undefined ? await createTeam(body) : await updateTeam(id, body)
  saved.value = { id: result.id, owner: auth.userName ?? '', snapshot: sent }
  savedTeams.value = [result, ...savedTeams.value.filter(t => t.id !== result.id)]
  toast.add({ title: 'Team saved', icon: 'i-mingcute:check-circle-line', color: 'success' })
}

const save = async () => {
  if (!canSave.value) return
  saveError.value = null
  await auth.initSession() // let the page-load login check finish before trusting isLoggedIn
  const preview = { name: payload.value.name, members: team.value.map(({ id, name }) => ({ id, name })) }
  if (!auth.isLoggedIn && !(await loginDialog.request('save', preview))) return

  saving.value = true
  try {
    await persist()
  } catch (err) {
    const status = apiStatus(err)
    if (status === 401 && (await loginDialog.request('save', preview))) {
      // the session expired and couldn't be renewed: retry once after logging back in
      await persist().catch((e) => { saveError.value = apiErrorMessage(e, SAVE_FAILED) })
    } else if (status === 404) {
      saved.value = null
      saveError.value = 'This team no longer exists. Save again to create it as a new team.'
    } else if (status !== 401) {
      saveError.value = apiErrorMessage(err, SAVE_FAILED)
    }
  } finally {
    saving.value = false
  }
}

// warn before leaving a team that hasn't been saved (logging out alone doesn't count as a change)
const hasUnsaved = computed(() => team.value.length > 0 && snapshot.value !== saved.value?.snapshot)

// ---- my teams: list, load into the builder, delete ----
const savedTeams = ref<SavedTeam[]>([])
const teamsLoading = ref(false)
const teamsFailed = ref(false)

const loadTeams = async () => {
  teamsLoading.value = true
  teamsFailed.value = false
  try {
    savedTeams.value = await fetchTeams()
  } catch (e) {
    console.error(e)
    teamsFailed.value = true
  } finally {
    teamsLoading.value = false
  }
}

// fetch after the page-load login check or a fresh login; drop the list on logout
watch(() => auth.ready && auth.isLoggedIn, (loggedIn) => {
  if (loggedIn) void loadTeams()
  else savedTeams.value = []
}, { immediate: true })

// one shared yes/no dialog for discarding changes and deleting
interface ConfirmBox { title: string; description: string; confirmLabel: string; color: 'primary' | 'error'; run: () => void }
const confirmOpen = ref(false)
const confirmBox = ref<ConfirmBox>({ title: '', description: '', confirmLabel: '', color: 'primary', run: () => {} })
const ask = (box: ConfirmBox) => {
  confirmBox.value = box
  confirmOpen.value = true
}

const guardUnsaved = (verb: string, run: () => void) => {
  if (!hasUnsaved.value) return run()
  ask({
    title: 'Discard unsaved changes?',
    description: `Your current team has unsaved changes. If you ${verb}, they will be lost.`,
    confirmLabel: 'Discard and continue',
    color: 'primary',
    run,
  })
}

const applyTeam = async (t: SavedTeam) => {
  try {
    const members = await Promise.all(t.pokemonIds.map(id => fetchPokemonDetail(id)))
    team.value = members.map(d => ({ uid: uid++, ...d }))
    teamName.value = t.name
    saved.value = { id: t.id, owner: auth.userName ?? '', snapshot: JSON.stringify(toRequest(t.name, t.pokemonIds)) }
    saveError.value = null
  } catch (e) {
    console.error(e)
    toast.add({ title: 'Could not load this team', color: 'error', icon: 'i-mingcute:warning-line' })
  }
}

const clearTeam = () => {
  team.value = []
  teamName.value = ''
  saved.value = null
  saveError.value = null
}

const selectTeam = (t: SavedTeam) => {
  if (t.id === savedCopy.value?.id) return // already in the builder
  guardUnsaved(`load ${t.name}`, () => { void applyTeam(t) })
}

const newTeam = () => guardUnsaved('start a new team', clearTeam)

// a team already gone on the server (404) still counts as deleted
const removeTeam = async (t: SavedTeam) => {
  try {
    await deleteTeam(t.id)
  } catch (err) {
    if (apiStatus(err) !== 404) {
      toast.add({ title: apiErrorMessage(err, 'Could not delete this team.'), color: 'error', icon: 'i-mingcute:warning-line' })
      return
    }
  }
  savedTeams.value = savedTeams.value.filter(x => x.id !== t.id)
  if (saved.value?.id === t.id) saved.value = null // the builder keeps its Pokémon as an unsaved team
  toast.add({ title: 'Team deleted', icon: 'i-mingcute:check-circle-line', color: 'success' })
}

const askDelete = (t: SavedTeam) => ask({
  title: `Delete “${t.name}”?`,
  description: 'This removes the saved team for good. It can’t be undone.',
  confirmLabel: 'Delete team',
  color: 'error',
  run: () => { void removeTeam(t) },
})
const warnOnUnload = (e: BeforeUnloadEvent) => { if (hasUnsaved.value) e.preventDefault() }
onBeforeRouteLeave(() => !hasUnsaved.value || window.confirm('Your team has unsaved changes. Leave this page?'))
onMounted(() => window.addEventListener('beforeunload', warnOnUnload))
onBeforeUnmount(() => window.removeEventListener('beforeunload', warnOnUnload))
</script>

<template>
  <div class="bg-[#eef1f6] rounded-2xl px-6 pt-7 pb-16 min-h-[calc(100vh-120px)]">
    <div class="max-w-[1120px] mx-auto">

      <!-- header -->
      <div class="mb-6">
        <div class="text-[12px] font-semibold tracking-[2px] text-[#024ad8] uppercase">Pokémon Team Builder</div>
        <h1 class="mt-1.5 text-[30px] font-bold text-[#15171c]">Team Builder</h1>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-[360px_1fr] gap-6 items-start">

        <!-- left: search / my teams -->
        <div class="bg-white rounded-2xl p-4 shadow-[0_2px_8px_rgba(26,26,26,0.08)] lg:sticky lg:top-5">
          <div role="tablist" aria-label="Left panel" class="grid grid-cols-2 gap-1 rounded-[10px] bg-[#f1f3f7] p-1">
            <button
              v-for="tab in leftTabs"
              :key="tab.value"
              type="button"
              role="tab"
              :aria-selected="leftTab === tab.value"
              class="flex h-9 items-center justify-center gap-1.5 rounded-lg text-[14px] font-semibold"
              :class="leftTab === tab.value ? 'bg-white text-[#15171c] shadow-[0_1px_3px_rgba(26,26,26,0.12)]' : 'text-[#5b6471] hover:text-[#15171c]'"
              @click="leftTab = tab.value"
            >
              {{ tab.label }}
              <ClientOnly>
                <span
                  v-if="tab.value === 'teams' && auth.isLoggedIn"
                  class="min-w-5 rounded-full bg-[#e2ebfb] px-1.5 py-px text-[12px] font-bold text-primary"
                >{{ savedTeams.length }}</span>
              </ClientOnly>
            </button>
          </div>

          <!-- login state is browser-only, so the saved-team list renders after hydration -->
          <ClientOnly v-if="leftTab === 'teams'">
            <div class="mt-3.5">
              <SavedTeamList
                :teams="savedTeams"
                :active-id="savedCopy?.id ?? null"
                :logged-in="auth.isLoggedIn"
                :loading="teamsLoading || !auth.ready"
                :failed="teamsFailed"
                :name-of="nameOf"
                @select="selectTeam"
                @remove="askDelete"
                @create="newTeam"
                @login="loginDialog.request('nav')"
                @retry="loadTeams"
              />
            </div>
          </ClientOnly>

          <div v-else class="mt-3.5">
          <input
            v-model="query"
            placeholder="Name or number…"
            class="w-full mt-2.5 px-3.5 py-[11px] border border-[#e2e6ec] rounded-[10px] text-[14px] outline-none focus:border-[#024ad8]"
          >
          <div class="mt-3.5 flex flex-col gap-2 max-h-[540px] overflow-auto custom-scroll">
            <button
              v-for="r in dropdownResults"
              :key="r.id"
              class="flex items-center gap-3 w-full text-left bg-[#f7f9fc] border border-[#eef1f6] rounded-xl px-3 py-2 cursor-pointer hover:bg-[#eef3fb]"
              @click="addToTeam(r.id)"
            >
              <img :src="r.sprite" :alt="r.name" class="w-[46px] h-[46px] object-contain flex-none [image-rendering:pixelated]" >
              <div class="flex-1 min-w-0">
                <div class="flex gap-1.5 items-baseline">
                  <span class="font-bold text-[15px] text-[#15171c] capitalize truncate">{{ capitalizeName(r.name) }}</span>
                  <span class="text-[11px] text-[#9aa3b0] flex-none">{{ r.no }}</span>
                </div>
                <div v-if="r.detail" class="flex gap-1.5 mt-1 flex-wrap">
                  <span
                    v-for="t in r.detail.types"
                    :key="t"
                    class="text-white font-semibold text-[11px] px-2 py-0.5 rounded-full capitalize"
                    :style="{ background: typeColor(t) }"
                  >{{ capitalizeName(t) }}</span>
                </div>
              </div>
              <span class="flex-none text-[#024ad8] font-bold text-[13px] whitespace-nowrap">＋ Add</span>
            </button>

            <div v-if="query.trim() && !dropdownResults.length" class="text-center text-[#aab2bf] text-[13px] py-7">No matches</div>
          </div>
          </div>
        </div>

        <!-- right: team + analysis -->
        <div>
          <div class="flex items-center justify-between mb-3.5">
            <h2 class="m-0 text-[18px] font-bold text-[#15171c]">My Team</h2>
            <span class="font-bold text-[#024ad8] text-[15px]">{{ teamLabel }}</span>
          </div>

          <!-- save bar: guests get the login dialog first -->
          <div class="bg-white rounded-2xl p-4 mb-3.5 shadow-[0_2px_8px_rgba(26,26,26,0.08)]">
            <div class="flex flex-wrap items-end gap-3">
              <UFormField label="Team name" class="flex-1 min-w-[220px]">
                <UInput v-model="teamName" placeholder="Name your team" :maxlength="30" size="lg" class="w-full" />
              </UFormField>
              <UButton label="Save team" icon="i-mingcute:save-2-line" size="lg" :loading="saving" :disabled="!canSave" @click="save" />
            </div>
            <p v-if="saveError" class="mt-2 text-[13px] text-[#b42828]">{{ saveError }}</p>
            <p
              v-else-if="saveStatus"
              class="mt-2 flex items-center gap-1.5 text-[13px]"
              :class="saveStatus === 'Saved' ? 'text-[#1f7a45]' : 'text-[#8a5a00]'"
            >
              <UIcon :name="saveStatus === 'Saved' ? 'i-mingcute:check-circle-line' : 'i-mingcute:edit-2-line'" class="size-4" />{{ saveStatus }}
            </p>
            <!-- login state is browser-only, so the guest hint waits until after hydration -->
            <ClientOnly v-else>
              <p v-if="auth.ready && !auth.isLoggedIn" class="mt-2 text-[13px] text-[#5b6471]">You'll be asked to log in when you save.</p>
            </ClientOnly>
          </div>

          <div class="flex flex-col gap-2.5">
            <ClientOnly>
              <VueDraggable v-if="team.length" v-model="team" :animation="150" handle=".drag-handle" class="flex flex-col gap-2.5">
                <TeamMemberCard
                  v-for="(m, i) in team"
                  :key="m.uid"
                  :member="m"
                  :slot-number="i + 1"
                  @remove="removeMember(m.uid)"
                />
              </VueDraggable>
            </ClientOnly>

            <div
              v-for="n in emptyCount"
              :key="'empty-' + n"
              class="flex items-center gap-3.5 border-2 border-dashed border-[#d4dae3] rounded-[14px] px-[22px] py-[18px] text-[#aab2bf]"
            >
              <div class="w-[26px] text-center font-bold text-[15px]">{{ team.length + n }}</div>
              <div class="text-[14px]">Empty — search on the left to add</div>
            </div>
          </div>

          <!-- weakness analysis -->
          <div class="mt-7">
            <h2 class="m-0 mb-3.5 text-[18px] font-bold text-[#15171c]">Weakness Analysis <span class="text-[#9aa3b0] font-semibold text-[14px]">· defensive type matchups</span></h2>

            <div
              v-if="team.length < 2"
              class="bg-white rounded-2xl p-6 shadow-[0_2px_8px_rgba(26,26,26,0.08)] text-center text-[#9aa3b0] text-[14px] leading-relaxed"
            >Add at least 2 Pokémon to analyze your team's shared weaknesses.</div>

            <div
              v-else-if="!warnings.length"
              class="bg-white rounded-2xl p-6 shadow-[0_2px_8px_rgba(26,26,26,0.08)] flex items-center gap-3"
            >
              <div class="w-9 h-9 rounded-full bg-[#e7f6ec] text-[#2f9e58] flex items-center justify-center text-[18px] font-bold flex-none">✓</div>
              <div>
                <div class="font-bold text-[#15171c] text-[15px]">Well-balanced team</div>
                <div class="text-[#5b6471] text-[13px]">No attacking type threatens a majority of your team. Nice coverage!</div>
              </div>
            </div>

            <div v-else class="flex flex-col gap-2.5">
              <div
                v-for="w in warnings"
                :key="w.type"
                class="relative flex items-center gap-3.5 bg-white rounded-[14px] pl-5 pr-[14px] py-3 shadow-[0_2px_8px_rgba(26,26,26,0.08)] overflow-hidden"
              >
                <div class="absolute left-0 top-0 bottom-0 w-[6px]" :style="{ background: typeColor(w.type) }" />
                <span class="text-white font-semibold text-[13px] px-3 py-1 rounded-full capitalize flex-none" :style="{ background: typeColor(w.type) }">{{ capitalizeName(w.type) }}</span>
                <div class="flex-1 min-w-0">
                  <div class="text-[14px] text-[#15171c] font-semibold">
                    {{ w.weakCount }} / {{ team.length }} take extra damage
                    <span class="text-[#9aa3b0] font-normal">· {{ w.resistCount }} resist</span>
                  </div>
                  <div class="flex gap-1 mt-1.5 flex-wrap items-center">
                    <img
                      v-for="(m, mi) in w.weakMembers"
                      :key="mi"
                      :src="m.image"
                      :alt="m.name"
                      :title="capitalizeName(m.name)"
                      class="w-7 h-7 object-contain"
                    >
                  </div>
                </div>
                <span
                  class="flex-none text-[11px] font-bold px-2.5 py-1 rounded-full"
                  :class="w.tier === 'danger' ? 'bg-[#fdecec] text-[#d23b3b]' : 'bg-[#fef6e6] text-[#c98a16]'"
                >{{ w.tier === 'danger' ? 'HIGH RISK' : 'WATCH' }}</span>
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>

    <ConfirmDialog
      v-model:open="confirmOpen"
      :title="confirmBox.title"
      :description="confirmBox.description"
      :confirm-label="confirmBox.confirmLabel"
      :color="confirmBox.color"
      @confirm="confirmBox.run()"
    />
  </div>
</template>
