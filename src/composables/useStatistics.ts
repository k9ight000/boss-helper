import { watchThrottled } from '@vueuse/core'

import { ref } from '#imports'
import { counter } from '@/message'
import type { Statistics } from '@/types/formData'
import { getCurDay } from '@/utils'
import deepmerge, { jsonClone } from '@/utils/deepmerge'
import { logger } from '@/utils/logger'

export const todayKey = 'local:web-geek-job-Today'
export const statisticsKey = 'local:web-geek-job-Statistics'
const statisticsMigrationKey = `${statisticsKey}:migration`

function getScopeId(): string {
  if (typeof window === 'undefined') return 'unknown'
  return window._PAGE?.encryptUserId || String(window._PAGE?.uid ?? 'unknown')
}

function scopedKey(key: string, scopeId: string): string {
  return `${key}:${scopeId}`
}

function emptyStatistics(date: string): Statistics {
  return {
    date,
    success: 0,
    total: 0,
    repeat: 0,
    activityFilter: 0,
    tasks: {},
  }
}

export const useStatistics = () => {
  let scopeId = getScopeId()
  const todayData = ref<Statistics>(emptyStatistics(getCurDay()))
  const statisticsData = ref<Statistics[]>([])

  watchThrottled(
    todayData,
    (v) => {
      if (v.date !== getCurDay()) return
      void counter.storageSet(scopedKey(todayKey, scopeId), jsonClone(v))
    },
    { throttle: 200, deep: true },
  )

  async function updateStatistics(curData = jsonClone(todayData.value)) {
    const nextScopeId = getScopeId()
    if (nextScopeId !== scopeId) {
      scopeId = nextScopeId
      todayData.value = emptyStatistics(getCurDay())
      statisticsData.value = []
      curData = jsonClone(todayData.value)
    }

    const currentDate = getCurDay()
    const currentTodayKey = scopedKey(todayKey, scopeId)
    const currentStatisticsKey = scopedKey(statisticsKey, scopeId)
    const migration = await counter.storageGet<{ owner?: string }>(statisticsMigrationKey, {})
    if (!migration.owner && scopeId !== 'unknown') {
      const scopedToday = await counter.storageGet<Statistics | null>(currentTodayKey, null)
      const scopedStatistics = await counter.storageGet<Statistics[] | null>(
        currentStatisticsKey,
        null,
      )
      if (!scopedToday) {
        const legacyToday = await counter.storageGet<Statistics | null>(todayKey, null)
        if (legacyToday) await counter.storageSet(currentTodayKey, legacyToday)
      }
      if (!scopedStatistics) {
        const legacyStatistics = await counter.storageGet<Statistics[]>(statisticsKey, [])
        if (legacyStatistics.length > 0) {
          await counter.storageSet(currentStatisticsKey, legacyStatistics)
        }
      }
      await counter.storageSet(statisticsMigrationKey, { owner: scopeId })
    }

    const storedToday = await counter.storageGet<Statistics | null>(currentTodayKey, null)
    const statistics = await counter.storageGet<Statistics[]>(currentStatisticsKey, [])

    if (storedToday?.date === currentDate) {
      todayData.value = deepmerge(curData, storedToday, { clone: false })
      statisticsData.value = statistics
      logger.debug('statistics loaded', currentDate, storedToday)
      return
    }

    const oldToday = storedToday ?? (curData.date !== currentDate ? curData : null)
    const hasOldData =
      oldToday &&
      (oldToday.total > 0 ||
        oldToday.success > 0 ||
        oldToday.repeat > 0 ||
        oldToday.activityFilter > 0)
    const newStatistics = hasOldData && oldToday ? [oldToday, ...statistics] : statistics
    const nextToday =
      curData.date === currentDate
        ? deepmerge(emptyStatistics(currentDate), curData, { clone: false })
        : emptyStatistics(currentDate)
    await counter.storageSet(currentTodayKey, nextToday)
    await counter.storageSet(currentStatisticsKey, newStatistics)
    todayData.value = nextToday
    statisticsData.value = newStatistics
    logger.debug('statistics rolled over', currentDate, nextToday)
  }

  return {
    todayData,
    statisticsData,
    updateStatistics,
  }
}
