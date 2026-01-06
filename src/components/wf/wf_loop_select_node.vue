<template>
  <div>
    <el-dialog v-model="propSelect.isShow" :title="propSelect.title.length > 1 ? propSelect.title : '请选择流程节点'"
      width="45%" draggable top="10vh" @close="fClose">
      <template #header>
        <div>
          <el-icon>
            <Search color="#606060FF" />
          </el-icon>
          {{ propSelect.title.length > 1 ? propSelect.title : '请选择流程节点' }}
        </div>
      </template>
      <el-table border :style="tableList.style" :height="tableList.style.height" :data="propSelect.propWfNodes"
        ref="tableRef" @row-click="fTableRowClick">
        <el-table-column type="selection" width="50" align="center" />
        <el-table-column prop="id" label="节点id" sortable show-overflow-tooltip width="280" />
        <el-table-column prop="title" label="节点名称" sortable show-overflow-tooltip />
        <el-table-column prop="type" label="节点类型" sortable show-overflow-tooltip />
      </el-table>

      <template #footer>
        <div style="margin-top: 10px;align-items: center;display: flex;justify-content: flex-end;">
          <el-button type="primary" size="default" icon="Check" @click="fSelected">确认</el-button>
        </div>
      </template>


    </el-dialog>
  </div>
</template>

<script>
import { reactive, toRefs } from 'vue'
import commonFunc from '@/libs/common_func'

export default {
  name: "WfLoopSelectNode",
  // 注册组件
  components: {},
  props: {
    propSelect: Object,   // 属性名必须固定为： propSelect
  },
  emits: ['fWfNodeSelectedCallback'],
  setup(props, context) {
    const { propSelect } = toRefs(props)

    const stateData = reactive({
      tableRef: {},
      tableList: {
        style: {
          width: '100%',
          height: '450px'
        },
        total: 0, // 数据总条数
        data: []
      },
    })
    const fTableRowClick = (row, column, event) => {
      if (propSelect.value.mode === 'one') {
        stateData.tableRef.clearSelection()
      }
      stateData.tableRef.toggleRowSelection(row, undefined)
    }

    const fSelected = () => {
      const selectedRows = stateData.tableRef.getSelectionRows()
      if (selectedRows.length < 1) {
        commonFunc.Curd.FailTips("请至少选中一条才能确认")
        return
      }
      if (propSelect.value.mode === 'one') {
        context.emit('fWfNodeSelectedCallback', selectedRows[0])
      } else if (propSelect.value.mode === 'more') {
        context.emit('fWfNodeSelectedCallback', selectedRows)
      }
      propSelect.value.isShow = false
    }

    const fClose = () => {

    }

    return {
      ...toRefs(stateData),
      propSelect,
      fClose,
      fTableRowClick,
      fSelected,
    }
  }
}
</script>


<style scoped></style>