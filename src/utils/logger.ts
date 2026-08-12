import type { LogLevel } from 'devlog-ui'
import { logger, LogPersistence } from 'devlog-ui'

const validLevels = new Set<LogLevel>(['debug', 'info', 'warn', 'error'])
let level: LogLevel = 'warn'
let verboseLogs = false

if (
  typeof window !== 'undefined' &&
  'localStorage' in window &&
  typeof localStorage !== 'undefined' &&
  typeof localStorage.getItem === 'function'
) {
  verboseLogs = localStorage.getItem('__BH_DEBUG__') === '1'
  const storedLevel = localStorage.getItem('__BH_LOG_LEVEL__') as LogLevel | null
  if (verboseLogs && storedLevel && validLevels.has(storedLevel)) {
    level = storedLevel
  }
}

if (verboseLogs) {
  LogPersistence.enable({
    storage: 'session', // 'session' (sessionStorage) or 'local' (localStorage)
    maxPersisted: 500, // Max logs to persist
    debounceMs: 100, // Debounce writes for performance
  })
}

logger.configure({
  maxLogs: 1000, // Max logs in memory (FIFO rotation)
  minLevel: level, // Minimum level: 'debug' | 'info' | 'warn' | 'error'
  enabled: true, // Enable/disable logging
  shortcutAction: 'toggle', // Ctrl+Shift+L: 'toggle' | 'popout'
  showToggleButton: true, // Show the floating toggle button
  spanCollapsed: false, // Collapse span groups by default
})

export { logger }
