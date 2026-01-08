<template>
  <div id="wf-form-page-info">
    <!-- 渲染一个 table 操作工作流相关的表单变量-->
    <el-row justify="space-between">
      <!-- 底层表单组件设置数据状态 - 顶层值负责获取结果即可 -->
      <el-table ref="singleTableRef" size="small" style="width: 100%;height: 500px" :row-class-name="filterRow"
        :data="propWfNodeSet.curNodeViewSetArray">
        <el-table-column property="label" label="表单元素" width="120" />
        <el-table-column property="visible" label="可视性" wibdth="120">
          <template #default="scope">
            <el-checkbox v-model="scope.row.visible" :label="scope.row.visible ? '可视 √' : '不可见'" />
          </template>
        </el-table-column>
        <el-table-column property="readonly" label="字段属性(编辑/只读)">
          <template #default="scope">
            <el-checkbox v-model="scope.row.readonly" :label="scope.row.readonly ? '不可编辑(只读) √' : '可编辑'" />
          </template>
        </el-table-column>
      </el-table>
    </el-row>
  </div>
</template>
<script>
import { reactive, toRefs, watch } from 'vue'

export default {
  name: "WfDesignFormPageSet",
  components: {
    // 注册组件
  },
  props: {
    propWfNodeSet: Object,
  },
  emits: ['fWfDesignSaveCallback'],

  setup(props, context) {
    const { propWfNodeSet } = toRefs(props)
    const stateData = reactive({
      wfFormConfigTmpObj: propWfNodeSet.value.nodeViewSet.get(propWfNodeSet.value.curSelectedNodeId),
      wfFormConfig: [],
    })
    // 只有点击审批节点时，才能显示元素的可视性、禁止性数据
    const filterRow = (row, rowIndex) => {
      if (propWfNodeSet.value.nodeType === 'polyline') {
        return 'hide-row'
      }
      return ''
    }


    return {
      ...toRefs(stateData),
      propWfNodeSet,
      filterRow
    }
  }
}
</script>

<style scoped>
.upload-style {
  height: 30px;
  background: #409eff;
}

:deep(.hide-row) {
  display: none;
}
</style>