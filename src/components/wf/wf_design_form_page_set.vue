<template>
  <div id="wf-form-page-info">
    <!-- 渲染一个 table 操作工作流相关的表单变量-->
    <el-row justify="space-between">
      <!-- 底层表单组件设置数据状态 - 顶层值负责获取结果即可 -->
      <el-table ref="singleTableRef" size="small" style="width: 100%;height: 500px"   :data="propWfNodeSet.curNodeViewSetArray">
        <el-table-column property="label" label="表单元素" width="120"/>
        <el-table-column property="visible" label="可视性" wibdth="120">
          <template #default="scope">
            <el-checkbox v-model="scope.row.visible" :label="scope.row.visible?'可视 √':'可视 X'"/>
          </template>
        </el-table-column>
        <el-table-column property="readonly" label="编辑/禁止">
          <template #default="scope">
            <el-checkbox v-model="scope.row.enableEdit" :label="scope.row.enableEdit?'可编辑 √':'可编辑 X'"/>
          </template>
        </el-table-column>
      </el-table>
    </el-row>

    <el-row justify="space-between">
      <el-col :span="22">
        <el-form-item>
          <el-button type="primary" @click="fDebug">调试</el-button>
          <el-button type="primary" @click="fDebug2">获取操作结果</el-button>
        </el-form-item>
      </el-col>
    </el-row>
  </div>
</template>
<script>
import {reactive,  toRefs, watch} from 'vue'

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
    const { propWfNodeSet} = toRefs(props)
    const stateData = reactive({
      wfFormConfigTmpObj: propWfNodeSet.value.nodeViewSet.get(propWfNodeSet.value.curSelectedNodeId),
      wfFormConfig: [],
    })

    const fDebug = () => {
      console.log("curNodeViewSetArray:", propWfNodeSet.value.curNodeViewSetArray)
    }

    const fDebug2 = () => {
      console.log("wfFormConfig:", stateData.wfFormConfig)
    }

    return {
      ...toRefs(stateData),
      fDebug,
      fDebug2,
      propWfNodeSet
    }
  }
}
</script>

<style scoped>
.upload-style {
  height: 30px;
  background: #409eff;
}
</style>