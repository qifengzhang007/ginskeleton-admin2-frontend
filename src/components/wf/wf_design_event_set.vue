<template>
  <div id="wf-event-set">
    <el-table style="width: 100%" highlight-current-row size="small" max-height="250" :data="wfNodeSet.actionEvent">
      <el-table-column prop="type" label="事件类型" width="120"/>
      <el-table-column prop="action" label="事件名称" width="120"/>
      <el-table-column prop="isActive" label="状态" width="120">
        <template #default="scope">
          <div @click="() => {scope.row.isActive = !scope.row.isActive}">
            <template v-if="scope.row.isActive">
              <span style="color: #409eff;cursor: pointer;">激活</span>
            </template>
            <template v-else>
              <span style="color:#F84343E0;cursor: pointer;">禁止</span>
            </template>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="表达式">
        <template #default="scope">
          <el-button size="small" type="primary" @click="fSetApproveEvent(scope.$index,scope.row)"> 设置</el-button>
        </template>
      </el-table-column>
    </el-table>
    <WfDesignEventExpr :propSelect="propSetEventExpr" @fSetApproveEventSaveCallback="fSetApproveEventSaveCallback"/>
  </div>
</template>

<script>
import {reactive, inject, toRefs} from 'vue'
import WfDesignEventExpr from '@/components/wf/wf_design_event_expr.vue'

export default {
  name: "WfDesignEventSet",
  // 注册组件
  components: {
    WfDesignEventExpr
  },
  props: {
    propSelect: Object,   // 属性名必须固定为： propSelect
  },
  emits: [''],
  setup(props, context) {
    const wfNodeSet = inject('wfNodeSet')
    const {propSelect} = toRefs(props)

    const stateData = reactive({
      propSetEventExpr: {
        isShow: false,
        title: '事件表达式',
      },
      setEventRelaCurRowIndex: -1, // 设置审批事件时，关联的当前行索引
      eventExprExample: `// 保存事件处理
console.log("执行保存操作");
propFormPage.value=updated_at = new Date().toLocaleString();
// 设置状态为已保存
propFormPage.value.status = 1;`,
    })

    // const fEventStateFormat = (row, column, cellValue, index) => {
    //   console.log("row:", row, "column:", column, "cellValue:", cellValue, "index:", index)
    //   return cellValue ? "激活" : "禁止"
    // }

    const fSetApproveEvent = (index, row) => {
      stateData.propSetEventExpr.isShow = true
      stateData.propSetEventExpr.title = "请设置事件表达式"
      stateData.setEventRelaCurRowIndex = index
      wfNodeSet.tempShowEventExpr = row.jsCode
    }

    const fSetApproveEventSaveCallback = (eventExpr) => {
      if (stateData.setEventRelaCurRowIndex >= 0) {
        wfNodeSet.actionEvent[stateData.setEventRelaCurRowIndex].jsCode = eventExpr
        console.log("====↓↓↓==js事件表达式设置完毕===↓↓↓===")
        console.log(wfNodeSet.actionEvent)
      } else {
        console.log("当前没有关联行")
      }

    }

    return {
      ...toRefs(stateData),
      propSelect,
      wfNodeSet,
      fSetApproveEvent,
      fSetApproveEventSaveCallback
    }
  }
}
</script>


<style scoped>

</style>