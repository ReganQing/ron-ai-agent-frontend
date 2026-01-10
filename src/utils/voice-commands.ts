import type { SpeechRecognitionResult } from '@/types'

export interface VoiceCommand {
  trigger: string[]
  action: string
  description: string
  parameters?: string[]
}

export interface ProcessedCommand {
  command: string
  action: string
  parameters: Record<string, string>
  confidence: number
  originalText: string
}

export class VoiceCommandHandler {
  private commands: VoiceCommand[] = []
  private isEnabled: boolean = false

  constructor() {
    this.initializeDefaultCommands()
  }

  private initializeDefaultCommands(): void {
    this.commands = [
      // Navigation commands
      {
        trigger: ['go home', 'navigate home', 'open home'],
        action: 'navigate',
        description: 'Navigate to home page',
        parameters: ['route']
      },
      {
        trigger: ['new chat', 'start chat', 'create conversation'],
        action: 'new_conversation',
        description: 'Start a new conversation',
        parameters: []
      },
      {
        trigger: ['settings', 'preferences', 'options'],
        action: 'open_settings',
        description: 'Open settings',
        parameters: []
      },

      // Chat commands
      {
        trigger: ['send message', 'send'],
        action: 'send_message',
        description: 'Send the current message',
        parameters: []
      },
      {
        trigger: ['clear', 'clear chat', 'reset'],
        action: 'clear_chat',
        description: 'Clear the chat',
        parameters: []
      },
      {
        trigger: ['delete last', 'remove last', 'undo last'],
        action: 'delete_last',
        description: 'Delete the last message',
        parameters: []
      },

      // Voice commands
      {
        trigger: ['enable voice', 'turn on voice', 'activate voice'],
        action: 'enable_voice',
        description: 'Enable voice features',
        parameters: []
      },
      {
        trigger: ['disable voice', 'turn off voice', 'deactivate voice'],
        action: 'disable_voice',
        description: 'Disable voice features',
        parameters: []
      },
      {
        trigger: ['stop talking', 'stop speaking', 'quiet'],
        action: 'stop_speaking',
        description: 'Stop text-to-speech',
        parameters: []
      },

      // Model switching
      {
        trigger: ['switch to ron manus', 'use ron manus', 'ron manus mode'],
        action: 'switch_model',
        description: 'Switch to RonManus AI model',
        parameters: ['model']
      },
      {
        trigger: ['switch to book app', 'use book app', 'book app mode'],
        action: 'switch_model',
        description: 'Switch to BookApp AI model',
        parameters: ['model']
      },

      // UI commands
      {
        trigger: ['toggle sidebar', 'show sidebar', 'hide sidebar'],
        action: 'toggle_sidebar',
        description: 'Toggle sidebar visibility',
        parameters: []
      },
      {
        trigger: ['focus mode', 'distraction free'],
        action: 'toggle_focus_mode',
        description: 'Toggle focus mode',
        parameters: []
      },
      {
        trigger: ['fullscreen', 'full screen'],
        action: 'toggle_fullscreen',
        description: 'Toggle fullscreen mode',
        parameters: []
      },

      // Help commands
      {
        trigger: ['help', 'commands', 'what can I say'],
        action: 'show_help',
        description: 'Show available voice commands',
        parameters: []
      }
    ]
  }

  public setEnabled(enabled: boolean): void {
    this.isEnabled = enabled
  }

  public addCommand(command: VoiceCommand): void {
    this.commands.push(command)
  }

  public removeCommand(action: string): void {
    this.commands = this.commands.filter(cmd => cmd.action !== action)
  }

  public getCommands(): VoiceCommand[] {
    return [...this.commands]
  }

  public processVoiceInput(result: SpeechRecognitionResult): ProcessedCommand | null {
    if (!this.isEnabled || !result.isFinal || result.confidence < 0.7) {
      return null
    }

    const text = result.transcript.toLowerCase().trim()

    // Try to match commands
    for (const command of this.commands) {
      for (const trigger of command.trigger) {
        if (text.includes(trigger.toLowerCase())) {
          return {
            command: trigger,
            action: command.action,
            parameters: this.extractParameters(text, trigger, command.parameters),
            confidence: result.confidence,
            originalText: result.transcript
          }
        }
      }
    }

    return null
  }

  private extractParameters(text: string, trigger: string, paramDefinitions?: string[]): Record<string, string> {
    const params: Record<string, string> = {}

    if (!paramDefinitions || paramDefinitions.length === 0) {
      return params
    }

    // Remove the trigger from text
    const remainingText = text.toLowerCase().replace(trigger.toLowerCase(), '').trim()

    // Simple parameter extraction based on context
    if (paramDefinitions.includes('route')) {
      if (remainingText.includes('home')) params.route = 'home'
      else if (remainingText.includes('chat')) params.route = 'chat'
      else if (remainingText.includes('settings')) params.route = 'settings'
    }

    if (paramDefinitions.includes('model')) {
      if (remainingText.includes('ron manus')) params.model = 'ronManus'
      else if (remainingText.includes('book app')) params.model = 'bookApp'
    }

    return params
  }

  public getHelpText(): string {
    const commandGroups = this.commands.reduce((groups, command) => {
      const category = this.getCommandCategory(command.action)
      if (!groups[category]) {
        groups[category] = []
      }
      groups[category].push(command)
      return groups
    }, {} as Record<string, VoiceCommand[]>)

    let helpText = "Available voice commands:\n\n"

    Object.entries(commandGroups).forEach(([category, commands]) => {
      helpText += `**${category.charAt(0).toUpperCase() + category.slice(1)}**\n`
      commands.forEach(command => {
        helpText += `• "${command.trigger[0]}" - ${command.description}\n`
      })
      helpText += '\n'
    })

    helpText += "**Tips:**\n"
    helpText += "• Speak clearly and at a moderate pace\n"
    helpText += "• Commands work best with a quiet environment\n"
    helpText += "• Use natural language - you don't need to memorize exact phrases"

    return helpText
  }

  private getCommandCategory(action: string): string {
    if (action.startsWith('navigate')) return 'Navigation'
    if (action.includes('conversation') || action.includes('chat')) return 'Chat'
    if (action.includes('voice')) return 'Voice Control'
    if (action.includes('model')) return 'AI Models'
    if (action.includes('sidebar') || action.includes('focus') || action.includes('fullscreen')) return 'Interface'
    if (action.includes('help')) return 'Help'
    return 'Other'
  }

  public isCommand(text: string): boolean {
    const lowerText = text.toLowerCase().trim()
    return this.commands.some(command =>
      command.trigger.some(trigger => lowerText.includes(trigger.toLowerCase()))
    )
  }

  public getCommandSuggestions(partial: string): string[] {
    const lowerPartial = partial.toLowerCase()
    const suggestions: string[] = []

    this.commands.forEach(command => {
      command.trigger.forEach(trigger => {
        if (trigger.toLowerCase().startsWith(lowerPartial)) {
          suggestions.push(trigger)
        }
      })
    })

    return suggestions.slice(0, 5) // Limit to 5 suggestions
  }
}

// Export singleton instance
export const voiceCommandHandler = new VoiceCommandHandler()

// Export types for external use
export type { VoiceCommand, ProcessedCommand }