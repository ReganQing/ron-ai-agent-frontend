<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useChatStore, useSettingsStore, useUIStore } from '@/stores'
import { useSessionManager } from '@/composables/useSessionManager'
import { BaseButton, BaseIcon, BaseInput, BaseModal } from '@/components/ui'

interface Props {
  isOpen: boolean
  onClose: () => void
}

const props = defineProps<Props>()
const emit = defineEmits<{
  close: []
}>()

const chatStore = useChatStore()
const settingsStore = useSettingsStore()
const uiStore = useUIStore()
const sessionManager = useSessionManager()

// Local state
const activeTab = ref<'conversations' | 'search' | 'export' | 'stats'>('conversations')
const selectedConversations = ref<Set<string>>(new Set())
const importFileRef = ref<HTMLInputElement>()
const exportFormat = ref<'json' | 'markdown' | 'txt'>('json')
const archiveDays = ref(30)

// Computed properties
const hasSelectedConversations = computed(() => selectedConversations.value.size > 0)
const selectedCount = computed(() => selectedConversations.value.size)

const formatSessionDuration = (ms: number) => {
  const seconds = Math.floor(ms / 1000)
  const minutes = Math.floor(seconds / 60)
  const hours = Math.floor(minutes / 60)
  const days = Math.floor(hours / 24)

  if (days > 0) return `${days}d ${hours % 24}h`
  if (hours > 0) return `${hours}h ${minutes % 60}m`
  if (minutes > 0) return `${minutes}m ${seconds % 60}s`
  return `${seconds}s`
}

const formatDate = (date: Date) => {
  return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

// Event handlers
const handleClose = () => {
  emit('close')
}

const handleTabChange = (tab: typeof activeTab.value) => {
  activeTab.value = tab
}

const handleConversationClick = (conversationId: string) => {
  chatStore.setCurrentConversation(conversationId)
  handleClose()
}

const handleSelectConversation = (conversationId: string, event: MouseEvent) => {
  event.stopPropagation()

  if (selectedConversations.value.has(conversationId)) {
    selectedConversations.value.delete(conversationId)
  } else {
    selectedConversations.value.add(conversationId)
  }
}

const handleSelectAll = () => {
  if (hasSelectedConversations.value) {
    selectedConversations.value.clear()
  } else {
    chatStore.allConversations.forEach(conv => {
      selectedConversations.value.add(conv.id)
    })
  }
}

const handleDeleteSelected = async () => {
  if (!hasSelectedConversations.value) return

  const confirmDelete = confirm(
    `Delete ${selectedCount.value} selected conversation${selectedCount.value !== 1 ? 's' : ''}? This action cannot be undone.`
  )

  if (!confirmDelete) return

  try {
    selectedConversations.value.forEach(id => {
      chatStore.conversations.delete(id)
    })

    // If current conversation was deleted, create a new one
    if (!chatStore.currentConversationId || !chatStore.conversations.has(chatStore.currentConversationId)) {
      chatStore.createConversation()
    }

    chatStore.saveToLocalStorage()
    selectedConversations.value.clear()

    uiStore.showSuccess(
      'Conversations deleted',
      `${selectedCount.value} conversation${selectedCount.value !== 1 ? 's' : ''} removed`
    )
  } catch (error) {
    uiStore.showError('Delete failed', error instanceof Error ? error.message : 'Unknown error')
  }
}

const handleExport = async () => {
  await sessionManager.exportConversations(exportFormat.value)
}

const handleImport = () => {
  importFileRef.value?.click()
}

const handleImportFile = async (event: Event) => {
  const file = (event.target as HTMLInputElement).files?.[0]
  if (file) {
    await sessionManager.importConversations(file)
  }
}

const handleArchive = async () => {
  await sessionManager.archiveOldConversations(archiveDays.value)
}

const handleClearSession = async () => {
  await sessionManager.clearSession()
}

const handleSearch = (query: string) => {
  sessionManager.searchQuery.value = query
}

const handleSearchResultClick = (conversationId: string) => {
  chatStore.setCurrentConversation(conversationId)
  handleClose()
}

// Initialize
onMounted(() => {
  sessionManager.initialize()
})
</script>

<template>
  <BaseModal
    :isOpen="props.isOpen"
    @close="handleClose"
    size="xl"
    title="Session Manager"
  >
    <div class="session-manager flex flex-col h-full max-h-[80vh]">
      <!-- Tabs -->
      <div class="flex border-b border-secondary-700 mb-4">
        <button
          v-for="tab in ['conversations', 'search', 'export', 'stats'] as const"
          :key="tab"
          :class="[
            'px-4 py-2 text-sm font-medium capitalize transition-colors',
            activeTab === tab
              ? 'text-primary-400 border-b-2 border-primary-400'
              : 'text-secondary-400 hover:text-secondary-200'
          ]"
          @click="handleTabChange(tab)"
        >
          {{ tab }}
        </button>
      </div>

      <!-- Tab Content -->
      <div class="flex-1 overflow-y-auto">
        <!-- Conversations Tab -->
        <div v-if="activeTab === 'conversations'" class="space-y-4">
          <!-- Selection Controls -->
          <div class="flex items-center justify-between p-3 bg-secondary-800 rounded-lg">
            <div class="flex items-center space-x-3">
              <input
                type="checkbox"
                :checked="hasSelectedConversations"
                :indeterminate="hasSelectedConversations && selectedConversations.size < chatStore.allConversations.length"
                @change="handleSelectAll"
                class="rounded border-secondary-600 text-primary-600 focus:ring-primary-500"
              />
              <span class="text-sm text-secondary-300">
                {{ hasSelectedConversations ? `${selectedCount} selected` : 'Select conversations' }}
              </span>
            </div>

            <BaseButton
              v-if="hasSelectedConversations"
              variant="danger"
              size="xs"
              @click="handleDeleteSelected"
                :disabled="sessionManager.isExporting.value"
            >
              <BaseIcon name="trash-2" class="w-4 h-4 mr-1" />
              Delete Selected
            </BaseButton>
          </div>

          <!-- Conversation List -->
          <div class="space-y-2">
            <div
              v-for="conversation in chatStore.allConversations"
              :key="conversation.id"
              :class="[
                'p-4 bg-secondary-800 rounded-lg cursor-pointer transition-all hover:bg-secondary-700',
                chatStore.currentConversationId === conversation.id ? 'ring-2 ring-primary-500' : ''
              ]"
              @click="handleConversationClick(conversation.id)"
            >
              <div class="flex items-start space-x-3">
                <input
                  type="checkbox"
                  :checked="selectedConversations.has(conversation.id)"
                  @click="handleSelectConversation(conversation.id, $event)"
                  class="mt-1 rounded border-secondary-600 text-primary-600 focus:ring-primary-500"
                />

                <div class="flex-1 min-w-0">
                  <div class="flex items-center justify-between">
                    <h3 class="font-medium text-secondary-100 truncate">
                      {{ conversation.title }}
                    </h3>
                    <span class="text-xs text-secondary-500">
                      {{ (conversation.messages && conversation.messages.length) ? conversation.messages.length : 0 }} messages
                    </span>
                  </div>

                  <div class="flex items-center space-x-4 mt-1 text-xs text-secondary-400">
                    <span>Model: {{ conversation.model }}</span>
                    <span>Updated: {{ formatDate(conversation.updatedAt) }}</span>
                  </div>

                  <p
                    v-if="conversation.messages?.length > 0"
                    class="mt-2 text-sm text-secondary-300 line-clamp-2"
                  >
                    {{ conversation.messages![conversation.messages!.length - 1].content }}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div v-if="chatStore.allConversations.length === 0" class="text-center py-8">
            <BaseIcon name="message-circle" class="w-12 h-12 mx-auto text-secondary-600 mb-3" />
            <p class="text-secondary-400">No conversations yet</p>
            <p class="text-sm text-secondary-500 mt-1">Start a new conversation to see it here</p>
          </div>
        </div>

        <!-- Search Tab -->
        <div v-if="activeTab === 'search'" class="space-y-4">
          <BaseInput
            v-model="sessionManager.searchQuery.value"
            placeholder="Search conversations and messages..."
            type="search"
            clearable
          >
            <template #prefix>
              <BaseIcon name="search" class="w-4 h-4 text-secondary-400" />
            </template>
          </BaseInput>

          <div v-if="sessionManager.hasSearchResults.value" class="space-y-3">
            <div
              v-for="result in sessionManager.searchResults.value"
              :key="result.conversation.id"
              class="p-4 bg-secondary-800 rounded-lg"
            >
              <h3
                class="font-medium text-secondary-100 cursor-pointer hover:text-primary-400 mb-2"
                @click="handleSearchResultClick(result.conversation.id)"
              >
                {{ result.conversation.title }}
              </h3>

              <div class="space-y-2">
                <div
                  v-for="(match, index) in result.matches.slice(0, 3)"
                  :key="index"
                  class="p-2 bg-secondary-700 rounded text-sm"
                >
                  <div class="flex items-center justify-between mb-1">
                    <span class="text-xs text-secondary-400">
                      {{ match.message.role }} • {{ formatDate(match.message.timestamp) }}
                    </span>
                    <span class="text-xs text-primary-400">
                      Score: {{ match.score }}
                    </span>
                  </div>
                  <p
                    class="text-secondary-200 line-clamp-2"
                    v-html="match.highlightedContent"
                  ></p>
                </div>

                <div
                  v-if="result.matches.length > 3"
                  class="text-xs text-secondary-500 text-center"
                >
                  ... and {{ result.matches.length - 3 }} more matches
                </div>
              </div>
            </div>
          </div>

          <div
            v-else-if="sessionManager.searchQuery.value && !sessionManager.hasSearchResults.value"
            class="text-center py-8"
          >
            <BaseIcon name="search" class="w-12 h-12 mx-auto text-secondary-600 mb-3" />
            <p class="text-secondary-400">No results found</p>
            <p class="text-sm text-secondary-500 mt-1">Try different search terms</p>
          </div>
        </div>

        <!-- Export Tab -->
        <div v-if="activeTab === 'export'" class="space-y-6">
          <div>
            <h3 class="text-lg font-medium text-secondary-100 mb-4">Export Conversations</h3>

            <div class="space-y-4">
              <div>
                <label class="block text-sm font-medium text-secondary-300 mb-2">
                  Export Format
                </label>
                <div class="grid grid-cols-3 gap-2">
                  <button
                    v-for="format in ['json', 'markdown', 'txt'] as const"
                    :key="format"
                    :class="[
                      'p-2 rounded-lg border transition-all',
                      exportFormat === format
                        ? 'border-primary-500 bg-primary-500/10 text-primary-400'
                        : 'border-secondary-600 text-secondary-300 hover:border-secondary-500'
                    ]"
                    @click="exportFormat = format"
                  >
                    {{ format.toUpperCase() }}
                  </button>
                </div>
              </div>

              <BaseButton
                @click="handleExport"
                :disabled="sessionManager.isExporting.value || chatStore.allConversations.length === 0"
                class="w-full"
              >
                <BaseIcon
                  name="download"
                  class="w-4 h-4 mr-2"
                  :class="{ 'animate-spin': sessionManager.isExporting.value }"
                />
                {{ sessionManager.isExporting ? 'Exporting...' : `Export as ${exportFormat.toUpperCase()}` }}
              </BaseButton>
            </div>
          </div>

          <div>
            <h3 class="text-lg font-medium text-secondary-100 mb-4">Import Conversations</h3>

            <input
              ref="importFileRef"
              type="file"
              accept=".json"
              @change="handleImportFile"
              class="hidden"
            />

            <BaseButton
              @click="handleImport"
              :disabled="sessionManager.isImporting.value"
              variant="secondary"
              class="w-full"
            >
              <BaseIcon
                name="upload"
                class="w-4 h-4 mr-2"
                :class="{ 'animate-spin': sessionManager.isImporting.value }"
              />
              {{ sessionManager.isImporting ? 'Importing...' : 'Import from File' }}
            </BaseButton>
          </div>

          <div>
            <h3 class="text-lg font-medium text-secondary-100 mb-4">Archive Old Conversations</h3>

            <div class="space-y-4">
              <div>
                <label class="block text-sm font-medium text-secondary-300 mb-2">
                  Archive conversations older than
                </label>
                <div class="flex items-center space-x-2">
                  <input
                    v-model.number="archiveDays"
                    type="number"
                    min="1"
                    max="365"
                    class="flex-1 px-3 py-2 bg-secondary-700 border border-secondary-600 rounded-lg text-secondary-100 focus:outline-none focus:ring-2 focus:ring-primary-500"
                  />
                  <span class="text-sm text-secondary-400">days</span>
                </div>
              </div>

              <BaseButton
                @click="handleArchive"
                variant="warning"
                class="w-full"
              >
                <BaseIcon name="archive" class="w-4 h-4 mr-2" />
                Archive Old Conversations
              </BaseButton>
            </div>
          </div>
        </div>

        <!-- Stats Tab -->
        <div v-if="activeTab === 'stats'" class="space-y-6">
          <h3 class="text-lg font-medium text-secondary-100">Session Statistics</h3>

          <div v-if="sessionManager.sessionStats.value" class="grid grid-cols-2 gap-4">
            <div class="p-4 bg-secondary-800 rounded-lg">
              <div class="text-2xl font-bold text-primary-400">
                {{ sessionManager.sessionStats.value.totalConversations }}
              </div>
              <div class="text-sm text-secondary-400">Total Conversations</div>
            </div>

            <div class="p-4 bg-secondary-800 rounded-lg">
              <div class="text-2xl font-bold text-primary-400">
                {{ sessionManager.sessionStats.value.totalMessages }}
              </div>
              <div class="text-sm text-secondary-400">Total Messages</div>
            </div>

            <div class="p-4 bg-secondary-800 rounded-lg">
              <div class="text-2xl font-bold text-primary-400">
                {{ sessionManager.sessionStats.value.totalWords.toLocaleString() }}
              </div>
              <div class="text-sm text-secondary-400">Total Words</div>
            </div>

            <div class="p-4 bg-secondary-800 rounded-lg">
              <div class="text-2xl font-bold text-primary-400">
                {{ sessionManager.sessionStats.value.averageMessagesPerConversation }}
              </div>
              <div class="text-sm text-secondary-400">Avg Messages/Conv</div>
            </div>

            <div class="p-4 bg-secondary-800 rounded-lg">
              <div class="text-2xl font-bold text-primary-400">
                {{ sessionManager.sessionStats.value.mostUsedModel }}
              </div>
              <div class="text-sm text-secondary-400">Most Used Model</div>
            </div>

            <div class="p-4 bg-secondary-800 rounded-lg">
              <div class="text-2xl font-bold text-primary-400">
                {{ formatSessionDuration(sessionManager.sessionStats.value.sessionDuration) }}
              </div>
              <div class="text-sm text-secondary-400">Session Duration</div>
            </div>
          </div>

          <div v-if="sessionManager.sessionStats.value?.lastActivity" class="p-4 bg-secondary-800 rounded-lg">
            <div class="text-sm text-secondary-400 mb-1">Last Activity</div>
            <div class="text-secondary-100">
              {{ formatDate(sessionManager.sessionStats.value!.lastActivity!) }}
            </div>
          </div>

          <BaseButton
            @click="handleClearSession"
            variant="danger"
            class="w-full"
          >
            <BaseIcon name="trash-2" class="w-4 h-4 mr-2" />
            Clear All Conversations
          </BaseButton>
        </div>
      </div>
    </div>
  </BaseModal>
</template>

<style scoped>
.session-manager {
  min-height: 400px;
}

.line-clamp-2 {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

:deep(mark) {
  background-color: rgba(59, 130, 246, 0.3);
  color: inherit;
  padding: 0 2px;
  border-radius: 2px;
}
</style>