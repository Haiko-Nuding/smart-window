<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { f7, f7Fab, f7FabBackdrop, f7FabButtons } from 'framework7-vue'
import { appContexts, contextList } from '../../config/appContexts'
import type { ContextId } from '../../types/context'
import NavigationIcon from '../ui/NavigationIcon.vue'

const props = defineProps<{ activeContext: ContextId }>()
const emit = defineEmits<{ select: [context: ContextId] }>()
const root = ref<HTMLElement | null>(null)
const trigger = ref<HTMLButtonElement | null>(null)
const opened = ref(false)
const current = computed(() => appContexts[props.activeContext])
const alternatives = computed(() =>
  contextList.filter((context) => context.id !== props.activeContext),
)

function fabElement() {
  return root.value?.querySelector<HTMLElement>('.fab')
}

function close(restoreFocus = false) {
  const element = fabElement()
  if (element?.classList.contains('fab-opened')) f7.fab.close(element)
  opened.value = false
  if (restoreFocus) trigger.value?.focus({ preventScroll: true })
}

function toggle() {
  const element = fabElement()
  if (!element) return
  if (opened.value) {
    close()
  } else {
    f7.fab.open(element)
    // Keyboard activation moves focus to the first available context.
    if (document.activeElement === trigger.value) {
      void nextTick(() => root.value?.querySelector<HTMLButtonElement>('.context-option')?.focus())
    }
  }
}

function onFabClose() {
  const focusInside = root.value?.contains(document.activeElement)
  opened.value = false
  if (focusInside) trigger.value?.focus({ preventScroll: true })
}

function select(context: ContextId) {
  close(true)
  emit('select', context)
}

function onKeydown(event: KeyboardEvent) {
  if (!opened.value || event.key !== 'Escape') return
  event.preventDefault()
  close(true)
}

watch(
  () => props.activeContext,
  () => close(),
)
onMounted(() => document.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => {
  document.removeEventListener('keydown', onKeydown)
  close()
})
</script>

<template>
  <div ref="root" class="sw-context-switcher" data-no-tab-swipe>
    <f7FabBackdrop class="context-backdrop" />
    <!-- Native buttons in the Framework7 FAB retain full keyboard accessibility. -->
    <f7Fab
      position="left-top"
      class="context-fab"
      @fab:open="opened = true"
      @fab:close="onFabClose"
    >
      <template #root>
        <button
          ref="trigger"
          type="button"
          class="context-trigger"
          :aria-label="
            opened ? 'Context-Auswahl schliessen' : 'Context wechseln · ' + current.label
          "
          :aria-expanded="opened"
          aria-controls="context-options"
          @click="toggle"
        >
          <Transition name="context-icon" mode="out-in">
            <NavigationIcon
              :key="opened ? 'close' : current.icon"
              :name="opened ? 'close' : current.icon"
            />
          </Transition>
        </button>
        <f7FabButtons
          id="context-options"
          position="right"
          class="context-options"
          :inert="!opened"
          :aria-hidden="!opened"
        >
          <button
            v-for="context in alternatives"
            :key="context.id"
            type="button"
            class="context-option"
            :aria-label="'Zu ' + context.label + ' wechseln'"
            @click="select(context.id)"
          >
            <span class="context-option-icon">
              <NavigationIcon :name="context.icon" />
            </span>
            <span class="context-option-label">{{ context.label }}</span>
          </button>
        </f7FabButtons>
      </template>
    </f7Fab>
  </div>
</template>

<style scoped>
.sw-context-switcher {
  position: absolute;
  z-index: 1500;
  inset: 0;
  pointer-events: none;
}

.sw-context-switcher :deep(.context-backdrop) {
  background: rgb(255 255 255 / 55%);
}

.sw-context-switcher :deep(.context-backdrop.backdrop-in) {
  pointer-events: auto;
}

.sw-context-switcher :deep(.context-fab) {
  inset: max(10%, calc(env(safe-area-inset-top, 0px) + 54px)) auto auto
    calc(16px + env(safe-area-inset-left, 0px));
  width: 44px;
  height: 44px;
  pointer-events: auto;
}

.context-trigger,
.context-option-icon {
  display: grid;
  width: 44px;
  height: 44px;
  flex-shrink: 0;
  place-items: center;
  border-radius: 50%;
}

.context-trigger {
  position: relative;
  z-index: 2;
  padding: 0;
  border: 1px solid rgb(33 99 86 / 20%);
  background: rgb(232 247 243 / 76%);
  color: var(--sw-green);
  box-shadow: 0 2px 8px rgb(32 44 43 / 9%);
  backdrop-filter: blur(12px);
  cursor: pointer;
  touch-action: manipulation;
  transition: background-color 180ms ease;
}

.context-trigger[aria-expanded='true'] {
  background: var(--sw-surface);
}

.sw-context-switcher :deep(.context-options) {
  top: -48px;
  left: 52px;
  width: max-content;
  height: auto;
  margin: 0;
  gap: 12px;
  flex-direction: column;
  align-items: flex-start;
  opacity: 0;
  transform: translate(-52px, 48px) scale(0.4);
  transform-origin: 22px 22px;
  transition:
    transform 240ms cubic-bezier(0.2, 0.8, 0.25, 1),
    opacity 180ms ease,
    visibility 240ms;
}

.sw-context-switcher :deep(.fab-opened .context-options) {
  opacity: 1;
  transform: translate(0, 0) scale(1);
}

.context-option {
  display: inline-flex;
  min-height: 44px;
  align-items: center;
  gap: 8px;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--sw-green);
  cursor: pointer;
  touch-action: manipulation;
}

.context-option-icon {
  background: var(--sw-green);
  color: var(--sw-surface);
  box-shadow: 0 3px 10px rgb(32 44 43 / 13%);
}

.context-option-label {
  padding: 6px 12px;
  border: 1px solid var(--sw-border);
  border-radius: 999px;
  background: var(--sw-surface);
  box-shadow: 0 2px 6px rgb(32 44 43 / 5%);
  font-size: 0.85rem;
  font-weight: 700;
  white-space: nowrap;
}

.context-icon-enter-active,
.context-icon-leave-active {
  transition:
    opacity 100ms ease,
    transform 100ms ease;
}

.context-icon-enter-from,
.context-icon-leave-to {
  opacity: 0;
  transform: scale(0.75);
}

@media (prefers-reduced-motion: reduce) {
  .context-trigger,
  .context-icon-enter-active,
  .context-icon-leave-active,
  .sw-context-switcher :deep(.context-options) {
    transition: none;
  }
}
</style>
