<template>
  <div>
    <el-dialog v-model="propSelect.isShow" :title="propSelect.title.length > 1 ? propSelect.title : 'JavaScript 事件表达式'" width="50%" draggable top="10vh" @close="fClose">
      <template #header>
        <div>
          <el-icon>
            <Search color="#606060FF" />
          </el-icon>
          {{ propSelect.title.length > 1 ? propSelect.title : 'JavaScript 事件表达式' }}
          <br />
          {{ propWfNodeSet.nodeType }}
        </div>
      </template>
      <el-tabs v-model="tabActiveName" @tab-click="fTabsClick">
        <el-tab-pane label="javaScript 表达式" name="jsCode">
          <div style="margin-bottom: 10px">
            <el-input type="textarea" :rows="10" v-model="propWfNodeSet.tempShowEventJsExpr" style="width:calc(100%)" :placeholder="eventJsExprExample" />
          </div>
        </el-tab-pane>
        <el-tab-pane label="sql 表达式" name="sqlCode">
          <div style="margin-bottom: 10px">
            <el-input type="textarea" :rows="10" v-model="propWfNodeSet.tempShowEventSqlExpr" style="width:calc(100%)" :placeholder="eventSqlExprExample" />
          </div>
        </el-tab-pane>
      </el-tabs>
      <div style="margin-top: 10px;align-items: center;display: flex;justify-content: flex-end;">
        <el-button type="primary" plain size="default" @click="fFillExample">当前提示文本填充</el-button>
        <el-button type="primary" size="default" icon="Check" @click="fConfirm">确认</el-button>
      </div>

    </el-dialog>
  </div>
</template>

<script>
import { reactive, toRefs } from 'vue'

export default {
  name: "WfDesignEventExpr",
  // 注册组件
  components: {},
  props: {
    propSelect: Object,   // 属性名必须固定为： propSelect
    propWfNodeSet: Object,
  },
  emits: ['fSetApproveEventSaveCallback'],
  setup(props, context) {
    const { propSelect, propWfNodeSet } = toRefs(props)

    const stateData = reactive({
      tabActiveName: 'jsCode',
      eventJsExprExample: `//EXAMPLE 为当前表单页面设置js事件表达式
console.log("js事件表达式");
propFormPage.value.curdFormData.updated_at = new Date().toLocaleString();
// 设置状态为已保存
propFormPage.value.curdFormData.status = 1;
//EXAMPLE`,
      eventSqlExprExample: `//Example 为当前元素设置后台执行的sql表达式
UPDATE  tb_demo SET  col1='test001' where  id=\${propFormPage.value.curdFormData.id};
UPDATE  tb_demo SET  col2='test002' where  id=\${propFormPage.value.curdFormData.id};
//EXAMPLE`,
    })
    const fTabsClick = (tab, event) => {
      // console.log(tab, event)
    }
    // 根据当前激活的 tab 页签，将对应的示例文本填充到表达式输入框
    const fFillExample = () => {
      if (stateData.tabActiveName === 'jsCode') {
        if (propWfNodeSet.value.tempShowEventJsExpr && propWfNodeSet.value.tempShowEventJsExpr.trim().length > 0) {
          ElMessage.warning('当前表达式已经存在内容，无法使用示例值填充')
          return
        }
        propWfNodeSet.value.tempShowEventJsExpr = stateData.eventJsExprExample
      } else if (stateData.tabActiveName === 'sqlCode') {
        if (propWfNodeSet.value.tempShowEventSqlExpr && propWfNodeSet.value.tempShowEventSqlExpr.trim().length > 0) {
          ElMessage.warning('当前表达式已经存在内容，无法使用示例值填充')
          return
        }
        propWfNodeSet.value.tempShowEventSqlExpr = stateData.eventSqlExprExample
      }
    }
    const fClose = () => {
      stateData.tabActiveName = 'jsCode'
      context.emit('fSetApproveEventSaveCallback', propWfNodeSet.value.tempShowEventJsExpr, propWfNodeSet.value.tempShowEventSqlExpr)
    }
    const fConfirm = () => {
      propSelect.value.isShow = false
    }
    return {
      ...toRefs(stateData),
      propSelect,
      fClose,
      fConfirm,
      propWfNodeSet,
      fTabsClick,
      fFillExample
    }
  }
}
</script>


<style scoped></style>