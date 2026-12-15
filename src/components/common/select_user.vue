<template>
  <el-dialog v-model="propSelect.isShow" :title="propSelect.title.length > 1 ? propSelect.title : '选择用户'" width="65%" draggable top="15vh" @close="fClose">
    <template #header>
      <div>
        <el-icon>
          <Search color="#606060FF" />
        </el-icon>
        {{ propSelect.title.length > 1 ? propSelect.title : '选择用户' }}
      </div>
    </template>
    <div class="select-user-body">
      <!-- 左侧：用户列表区域，占比 85% -->
      <div class="left-area">
        <div class="toolBanner">
          用户名、姓名:
          <el-input v-model="tableList.searchKeyWords.user_name" placeholder="关键词" class="keyWordsInput" />
          <el-button type="primary" @click="fSearch" icon="Search">查询</el-button>
        </div>

        <el-table border :style="tableList.style" :height="tableList.style.height" :data="tableList.data" ref="tableRef" row-key="id" :class="{ 'one-mode-table': propSelect.mode === 'one' }" @row-click="fTableRowClick" @selection-change="fSelectionChange">
          <TableHeader1 />
          <!--    ↓↓↓↓   业务字段  ↓↓↓↓   -->

          <el-table-column prop="user_name" label="用户名" sortable show-overflow-tooltip />
          <el-table-column prop="real_name" label="姓名" sortable show-overflow-tooltip />
          <el-table-column prop="phone" label="联系方式" sortable show-overflow-tooltip />
          <!--          <el-table-column prop="status" label="状态" sortable show-overflow-tooltip :formatter="fFormatter"/>-->
          <!--     ↑↑↑↑   业务字段  ↑↑↑↑   -->

          <TableHeader2 />
        </el-table>

        <div class="paging-area">
          <Paging :propPage="tableList" @fPageCallback="fSearch" />
        </div>
      </div>

      <!-- 右侧：已选用户区域，占比 15%，翻页、重新搜索不影响此处的最终选中 -->
      <div class="right-area">
        <div class="selectedBanner">
          <span>已选用户</span> /<span> 选择模式:{{ propSelect.mode === 'one' ? '单选' : '多选' }} / 支持拖动排序</span>
          <el-tag size="small" type="primary" round>{{ selectedUsers.length }}</el-tag>
        </div>
        <div v-if="selectedUsers.length < 1" class="selectedEmpty">暂无选中</div>
        <div v-else class="selectedList">
          <div v-for="item in sortedSelectedUsers" :key="item.id" class="selectedItem" :class="{ 'is-drag-over': dragOverId === item.id && draggingId !== item.id, 'can-drag': propSelect.mode === 'more' }" :draggable="propSelect.mode === 'more'" @dragstart="fDragStart(item, $event)" @dragover.prevent="fDragOver(item)" @drop.prevent="fDrop(item)" @dragend="fDragEnd">
            <div class="selectedInfo">
              <div class="selectedName" :title="item.user_name">{{ item.user_name }}</div>
              <div class="selectedRealName" :title="item.real_name">{{ item.real_name }}</div>
            </div>
            <el-icon class="selectedRemove" title="删除" @click.stop="fRemoveSelected(item)">
              <Close color="#F56C6C" />
            </el-icon>
          </div>
        </div>
      </div>
    </div>
    <template #footer>
      <span class="dialog-footer">
        <el-button @click="propSelect.isShow = false">取消</el-button>
        <el-button type="primary" @click="fSelected"> 确认 </el-button>
      </span>
    </template>
  </el-dialog>
</template>

<script>
import commonFunc from '@/libs/common_func'
import { computed, nextTick, reactive, toRefs, watch } from 'vue'
import TableHeader1 from './table_header1.vue'
import TableHeader2 from './table_header2.vue'
import Paging from '@/components/common/paging.vue'
import { list } from '@/api/system-setting/user'

export default {
  name: 'SelectUser',
  components: {
    TableHeader1,
    TableHeader2,
    Paging,
  },
  props: {
    propSelect: Object,   // 属性名必须固定为： propSelect
  },
  emits: ['fSelectedCallback'],  // 向上回调函数名必须固定为：fSelectedCallback
  setup(props, context) {
    const { propSelect } = toRefs(props)
    const stateData = reactive({
      bodyHeight: '600px',
      tableRef: {},
      selectedUsers: [],   // 最终选中的用户列表（跨页、跨搜索保持，右侧区域展示的数据来源）
      isDataRefreshing: false,   // 数据刷新中标志：翻页/搜索刷新 data 导致的 selection-change 不参与同步
      draggingId: null,   // 正在拖动的已选用户 id
      dragOverId: null,   // 拖动过程中当前悬停的目标行 id
      tableList: {
        // 查询相关的关键词
        searchKeyWords: {
          user_name: '',
          page: 1,
          limit: 20
        },
        total: 0, // 数据总条数
        data: [],
        buttonGroupIsShow: false,
        // 本页面可展示的按钮列表全部先定义
        buttonList: {
          insert: 'insert',
          delete: 'delete',
          update: 'update',
          select: 'select',
        },
        style: {
          width: '100%',
          height: '450px'
        }
      },
    })

    // 查询相关======================
    const fSearch = () => {
      list(stateData.tableList.searchKeyWords).then(res => {
        // 数据即将刷新：elementPlus 在 data 替换后会清空勾选并触发 selection-change([])，
        // 置标志位避免把"刷新清空"误判为"用户取消勾选"导致右侧已选数据丢失
        stateData.isDataRefreshing = true
        stateData.tableList.data = res.data.data.data
        stateData.tableList.total = res.data.data.count
        // 翻页、重新搜索刷新数据后，恢复当前页中已选用户的勾选状态，保证右侧已选列表不受影响
        nextTick(() => {
          if (typeof stateData.tableRef.toggleRowSelection === 'function') {
            stateData.tableList.data.forEach(row => {
              if (stateData.selectedUsers.some(user => user.id === row.id)) {
                stateData.tableRef.toggleRowSelection(row, true)
              }
            })
          }
          // 恢复勾选完成后，后续的 selection-change 才重新参与同步
          stateData.isDataRefreshing = false
        })
      }).catch(res => {
        stateData.tableList.data = []
        stateData.tableList.total = 0
        stateData.isDataRefreshing = false
      })
    }
    // 分页组件回调函数
    const fPageCallback = () => {
      fSearch()
    }

    // 表格选中项变化时，把当前页的勾选变化同步到 selectedUsers（跨页保持最终选中）
    const fSelectionChange = (selection) => {
      // 翻页/搜索刷新 data 引起的勾选清空与恢复，不属于用户主动操作，直接跳过同步
      if (stateData.isDataRefreshing) {
        return
      }
      // 当前页数据中出现的 id 集合，用于区分"当前页取消勾选"和"翻页导致的数据刷新"
      const currentPageIds = new Set(stateData.tableList.data.map(item => item.id))
      if (propSelect.value.mode === 'one') {
        // 单选模式：右侧永远只保留最新选中的一条
        if (selection.length > 0) {
          stateData.selectedUsers = [selection[selection.length - 1]]
        } else {
          // 空选中可能是翻页/搜索刷新数据引起，只移除当前页的选中，其他页选中的记录保留
          stateData.selectedUsers = stateData.selectedUsers.filter(user => !currentPageIds.has(user.id))
        }
        return
      }
      // 多选模式：先移除当前页被取消勾选的用户，再追加当前页新勾选的用户，其他页的选中保持不变
      const selectionIds = new Set(selection.map(item => item.id))
      stateData.selectedUsers = stateData.selectedUsers.filter(user => {
        return !(currentPageIds.has(user.id) && !selectionIds.has(user.id))
      })
      selection.forEach(item => {
        if (!stateData.selectedUsers.some(user => user.id === item.id)) {
          stateData.selectedUsers.push(item)
        }
      })
    }

    const fTableRowClick = (row, column, event) => {
      if (propSelect.value.mode === 'one') {
        // 单选模式：清空旧选中，右侧永远只保留最新的一条
        stateData.tableRef.clearSelection()
        stateData.tableRef.toggleRowSelection(row, true)
      } else {
        // 多选模式：点击行在选中/取消选中之间切换，多次选择自动追加
        stateData.tableRef.toggleRowSelection(row, undefined)
      }
    }

    // 右侧已选列表中直接删除某个已选用户
    const fRemoveSelected = (user) => {
      stateData.selectedUsers = stateData.selectedUsers.filter(item => item.id !== user.id)
      // 若被删除的用户在当前页中，同步取消表格的勾选状态
      const row = stateData.tableList.data.find(item => item.id === user.id)
      if (row && typeof stateData.tableRef.toggleRowSelection === 'function') {
        stateData.tableRef.toggleRowSelection(row, false)
      }
    }

    // 右侧已选列表按 wf_priority 降序展示（值相同时保持原有相对顺序）
    const sortedSelectedUsers = computed(() => {
      return [...stateData.selectedUsers].sort((a, b) => {
        return (Number(b.wf_priority) || 0) - (Number(a.wf_priority) || 0)
      })
    })

    // 拖动排序：只修改被拖动行的 wf_priority，其他行不动
    const fDragStart = (item, event) => {
      stateData.draggingId = item.id
      // 火狐等浏览器要求 dragstart 必须设置 dataTransfer 数据，否则拖动不会启动
      if (event && event.dataTransfer) {
        event.dataTransfer.effectAllowed = 'move'
        event.dataTransfer.setData('text/plain', String(item.id))
      }
    }
    const fDragOver = (item) => {
      stateData.dragOverId = item.id
    }
    const fDragEnd = () => {
      stateData.draggingId = null
      stateData.dragOverId = null
    }
    const fDrop = (target) => {
      const draggedId = stateData.draggingId
      fDragEnd()
      if (draggedId === null || draggedId === target.id) {
        return
      }
      const list = sortedSelectedUsers.value
      const fromIndex = list.findIndex(item => item.id === draggedId)
      const toIndex = list.findIndex(item => item.id === target.id)
      if (fromIndex < 0 || toIndex < 0) {
        return
      }
      const targetPriority = Number(target.wf_priority) || 0
      // 下方行拖到目标行上方：优先级 = 目标行 + 1；上方行拖到目标行下方：优先级 = 目标行 - 1
      list[fromIndex].wf_priority = fromIndex > toIndex ? targetPriority + 1 : targetPriority - 1
    }

    const fSelected = () => {
      if (stateData.selectedUsers.length < 1) {
        commonFunc.Curd.FailTips("请至少选中一条才能确认")
        return
      }
      if (propSelect.value.mode === 'one') {
        context.emit('fSelectedCallback', stateData.selectedUsers[0])
      } else if (propSelect.value.mode === 'more') {
        context.emit('fSelectedCallback', stateData.selectedUsers)
      }
      propSelect.value.isShow = false
    }

    // 对话框关闭时所有的变量恢复为默认值
    const fClose = () => {
      // elementPlus 的对话框消失的时候有个渐渐淡出的动画，滞后200毫秒销毁本界面相关的变量，用户就不会在界面未消失时看见界面数据的变化。
      // setTimeout(() => {
      //   commonFunc.objInit(propSelect.value)
      // }, 200)
    }
    watch(() => propSelect.value.isShow, (newVal) => {
      if (newVal) {
        //默认执行一次查询
        fSearch()
      }
    }, { immediate: true })



    return {
      ...toRefs(stateData),
      fSearch,
      fTableRowClick,
      fSelectionChange,
      fRemoveSelected,
      sortedSelectedUsers,
      fDragStart,
      fDragOver,
      fDragEnd,
      fDrop,

      propSelect,
      fSelected,
      fClose
    }
  }

}
</script>

<style scoped>
.keyWordsInput {
  width: 300px;
  margin-left: 4px;
  margin-right: 10px;
}

.toolBanner {
  display: flex;
  align-items: center;
  padding: 2px 0 6px 2px;
}

/* 左右布局：左侧用户列表 80%，右侧已选用户 20% */
.select-user-body {
  display: flex;
  align-items: flex-start;
}

.left-area {
  width: 75%;
}

.right-area {
  width: 25%;
  height: 500px;
  margin-left: 8px;
  padding-left: 8px;
  border-left: 1px solid #e4e7ed;
  box-sizing: border-box;
  overflow-y: auto;
}

.selectedBanner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-weight: bold;
  padding-bottom: 6px;
}

.selectedEmpty {
  color: #909399;
  font-size: 12px;
  text-align: center;
  padding-top: 20px;
}

.selectedList {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.selectedItem {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 4px 6px;
  border: 1px solid #D4D7DE;
  border-radius: 2px;
  background-color: #E6E8EB;
}

.selectedItem.can-drag {
  cursor: move;
}

.selectedItem.is-drag-over {
  border-color: #409EFF;
  background-color: #D9ECFF;
}

.selectedInfo {
  min-width: 0;
}

.selectedName {
  font-size: 12px;
  color: #000000;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.selectedRealName {
  font-size: 12px;
  color: #757575;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.selectedRemove {
  flex-shrink: 0;
  margin-left: 4px;
  cursor: pointer;
}

.selectedRemove:hover {
  color: #F56C6C;
}

/* 单选模式下隐藏表头的全选复选框，避免全选操作破坏"右侧只保留一条"的规则 */
.one-mode-table :deep(th.el-table-column--selection .el-checkbox) {
  display: none;
}
</style>

<style>
div.el-dialog__body {
  font-size: 13px;
}
</style>