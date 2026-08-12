<script lang="ts" setup>
import { computed, onMounted, ref } from 'vue'

import Alert from '@/components/Alert.vue'
import { useConf } from '@/composables/conf'
import { useHelper } from '@/composables/useHelper'

const helper = useHelper()

const { todayData, statisticsData } = helper.statistics

// const { next, page } = usePager()
const conf = useConf()
const statisticCycle = ref(1)
const confirmOpen = ref(false)
const previewOpen = ref(false)
const starting = ref(false)
const previewJobs = computed(() => helper.jobList.value.slice(0, 20))

function ratioPercent(value: number, total: number): number {
  if (total <= 0) return 0
  return Math.min(100, Math.max(0, (value / total) * 100))
}

const statisticCycleData = [
  {
    label: '近三日投递',
    help: '愿你每一次投递都能得到回应',
    date: 3,
  },
  {
    label: '本周投递',
    help: '愿你早日找到心满意足的工作',
    date: 7,
  },
  {
    label: '本月投递',
    help: '愿你在面试中得到满意的结果',
    date: 30,
  },
  {
    label: '历史投递',
    help: '愿你能早九晚五还双休带五险',
    date: -1,
  },
]

const cycle = computed(() => {
  const date = statisticCycleData[statisticCycle.value]?.date
  let ans = 0
  if (!date) return ans
  for (
    let i = 0;
    // eslint-disable-next-line no-unmodified-loop-condition
    (date === -1 || i < date - 1) && i < statisticsData.value.length;
    i++
  ) {
    ans += statisticsData.value[i]?.success ?? 0
  }
  return ans
})

onMounted(() => {
  void helper.statistics.updateStatistics()
})

async function handleStart() {
  if (helper.workflow?.status.value === 'stop') {
    await helper.start()
    return
  }
  confirmOpen.value = true
}

async function confirmStart() {
  starting.value = true
  try {
    confirmOpen.value = false
    await helper.start()
  } finally {
    starting.value = false
  }
}
</script>

<template>
  <div class="flex gap-2 flex-col">
    <Alert
      id="config-statistics"
      description="数据并不完全准确，投递上限根据自身情况调整, 建议 120-140, boss限制最高150"
      color="warning"
      show-icon
    />
    <div v-if="conf.configLevel.intermediate" class="grid grid-cols-5 gap-4">
      <div data-help="统计当天脚本扫描过的所有岗位">
        <div class="text-sm text-gray-500">岗位总数：</div>
        <div class="text-2xl font-semibold">
          {{ todayData.total }} <span class="text-sm text-gray-400">份</span>
        </div>
      </div>
      <div data-help="统计当天岗位过滤的比例,被过滤/总数">
        <div class="text-sm text-gray-500">过滤比例：</div>
        <div class="text-2xl font-semibold">
          {{ ratioPercent(todayData.total - todayData.success, todayData.total).toFixed(0) }}
          <span class="text-sm text-gray-400">%</span>
        </div>
      </div>
      <div data-help="统计当天刷到了多少处理过的岗位,重复/总数">
        <div class="text-sm text-gray-500">重复比例：</div>
        <div class="text-2xl font-semibold">
          {{ ratioPercent(todayData.repeat, todayData.total).toFixed(0) }}
          <span class="text-sm text-gray-400">%</span>
        </div>
      </div>
      <div data-help="统计当天岗位中的活跃情况,不活跃/总数">
        <div class="text-sm text-gray-500">活跃比例：</div>
        <div class="text-2xl font-semibold">
          {{ ratioPercent(todayData.activityFilter, todayData.total).toFixed(0) }}
          <span class="text-sm text-gray-400">%</span>
        </div>
      </div>
      <div :data-help="statisticCycleData[statisticCycle]?.help">
        <UDropdownMenu
          :items="
            statisticCycleData.map((item, index) => ({
              label: item.label,
              onSelect: () => (statisticCycle = index),
            }))
          "
        >
          <div class="text-sm text-gray-500 cursor-pointer flex items-center gap-1">
            {{ statisticCycleData[statisticCycle]?.label }}:
            <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" viewBox="0 0 1024 1024">
              <path
                fill="currentColor"
                d="M831.872 340.864 512 652.672 192.128 340.864a30.592 30.592 0 0 0-42.752 0 29.12 29.12 0 0 0 0 41.6L489.664 714.24a32 32 0 0 0 44.672 0l340.288-331.712a29.12 29.12 0 0 0 0-41.728 30.592 30.592 0 0 0-42.752 0z"
              />
            </svg>
          </div>
        </UDropdownMenu>
        <div class="text-2xl font-semibold">
          {{ cycle + todayData.success }}
          <span class="text-sm text-gray-400">份</span>
        </div>
      </div>
    </div>
    <div class="flex flex-row gap-2 items-center justify-center">
      <UFieldGroup>
        <UButton
          color="neutral"
          variant="outline"
          icon="i-lucide-list-checks"
          :disabled="helper.workflowRunning.value || starting"
          @click="previewOpen = true"
        >
          预览岗位
        </UButton>
        <UButton
          color="primary"
          data-help="点击开始就会开始投递"
          :loading="helper.workflow?.status.value === 'running'"
          :disabled="starting"
          @click="handleStart"
        >
          {{ helper.workflow?.status.value === 'stop' ? '继续' : '开始' }}
        </UButton>
        <UButton
          v-if="helper.workflow?.status.value === 'stop'"
          color="warning"
          data-help="重置已被筛选的岗位，开始将重新处理"
          @click="helper.reset()"
        >
          重置筛选
        </UButton>
        <UButton
          v-if="helper.workflow?.status.value === 'running'"
          color="warning"
          data-help="暂停后应该能继续"
          @click="helper.stop()"
        >
          暂停
        </UButton>
      </UFieldGroup>
      <UProgress
        data-help="我会统计当天脚本投递的数量,该记录并不准确"
        class="flex-1"
        :model-value="ratioPercent(todayData.success, conf.formData.deliveryLimit.value)"
      />
    </div>
    <UModal v-model:open="previewOpen" title="当前岗位预览">
      <template #body>
        <div class="space-y-3">
          <UAlert
            color="info"
            variant="subtle"
            title="仅展示页面已经加载的岗位"
            description="预览不会执行筛选、AI、网络请求、投递或发送消息。"
          />
          <div class="text-sm text-gray-500">
            已加载 {{ helper.jobList.value.length }} 个岗位，当前成功投递 {{ todayData.success }} /
            {{ conf.formData.deliveryLimit.value }}。下方最多展示前 20 个。
          </div>
          <div v-if="previewJobs.length" class="max-h-96 divide-y divide-default overflow-y-auto">
            <div v-for="job in previewJobs" :key="job.key" class="grid gap-1 py-2 sm:grid-cols-2">
              <div class="min-w-0">
                <div class="truncate text-sm font-medium">{{ job.jobName }}</div>
                <div class="truncate text-xs text-gray-500">{{ job.brand.name }}</div>
              </div>
              <div class="min-w-0 text-xs text-gray-500 sm:text-right">
                <div class="truncate">{{ job.boss.name }} · {{ job.boss.title }}</div>
                <div class="truncate">{{ job.salary || '薪资面议' }}</div>
              </div>
            </div>
          </div>
          <div v-else class="py-6 text-center text-sm text-gray-500">当前页面还没有加载到岗位</div>
        </div>
      </template>
      <template #footer>
        <UButton color="neutral" variant="outline" @click="previewOpen = false">关闭</UButton>
      </template>
    </UModal>
    <UModal v-model:open="confirmOpen" title="确认开始真实投递">
      <template #body>
        <div class="space-y-2">
          <div class="text-base font-semibold">确认开始真实投递？</div>
          <div class="text-sm text-gray-500">
            当前成功投递 {{ todayData.success }} / {{ conf.formData.deliveryLimit.value }}，
            页面待处理职位 {{ helper.jobList.value.length }} 个。
          </div>
          <UAlert
            color="warning"
            variant="subtle"
            title="确认后会发送真实投递请求"
            description="请确认筛选条件、简历和延迟配置无误；投递开始后可随时暂停。"
          />
        </div>
      </template>
      <template #footer>
        <UButton color="neutral" variant="outline" @click="confirmOpen = false">取消</UButton>
        <UButton color="primary" :loading="starting" @click="confirmStart">确认开始</UButton>
      </template>
    </UModal>
  </div>
</template>

<style lang="scss"></style>
