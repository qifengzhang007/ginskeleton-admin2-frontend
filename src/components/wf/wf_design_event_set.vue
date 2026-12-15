<template>
  <div id="wf-event-set">
    <div style="margin-bottom: 10px;">
      <el-tag type="primary">当前元素类型：{{ propWfNodeSet.nodeType === 'polyline' ? 'Line' : 'Node ' }}</el-tag>
      <span style="display: inline-block;width: 20px"></span>
      <el-tag type="danger">提交事件优先级:</el-tag>
      <el-input-number controls-position="right" v-model="propWfNodeSet.tmpShowEventExecSort" size="small" :min="1" :max="9" />
    </div>
    <el-table style="width: 100%" highlight-current-row size="small" max-height="250" :data="propWfNodeSet.actionEvent" :row-class-name="filterRow">
      <el-table-column prop="type" label="事件类型" width="120" />
      <el-table-column prop="action" label="触发动作" width="110" />
      <el-table-column prop="isActive" label="状态" width="80">
        <template #default="scope">
          <div @click="() => { scope.row.isActive = !scope.row.isActive }">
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
          <el-button size="small" type="primary" @click="fSetApproveEvent(scope.$index, scope.row)">设置</el-button>
        </template>
      </el-table-column>
    </el-table>

    <div style="margin-top: 20px;">

      <div style="display: block;height: 10px;border-bottom: 1px solid lightgray;margin-bottom: 20px;"></div>
      <div v-if="['custom-approve', 'custom-start'].includes(propWfNodeSet.nodeType)">
        <el-tag type="primary">审批节点按钮权限设置</el-tag>
        <el-table style="width: 100%" highlight-current-row size="small" max-height="250" :data="propWfNodeSet.buttonCtrl" :row-class-name="filterRow">
          <el-table-column prop="type" label="按钮类型" width="120" />
          <el-table-column prop="action" label="按钮标题" width="150" />
          <el-table-column prop="isShow" label="是否显示">
            <template #default="scope">
              <div @click="() => { scope.row.isShow = !scope.row.isShow }">
                <template v-if="scope.row.isShow">
                  <span style="color: #409eff;cursor: pointer;">显示</span>
                </template>
                <template v-else>
                  <span style="color:#F84343E0;cursor: pointer;">隐藏</span>
                </template>
              </div>
            </template>
          </el-table-column>
        </el-table>
      </div>

    </div>

    <div style="margin-top: 20px;" v-if="propWfNodeSet.nodeType === 'custom-timer'">
      <div style="display: block;height: 10px;border-bottom: 1px solid lightgray;margin-bottom: 20px;"></div>
      <el-tag type="primary">延时节点配置：</el-tag>
      <span style="display: inline-block;width: 20px"></span>
      <el-tag type="danger">延时分钟:</el-tag> &nbsp;&nbsp;
      <el-input-number controls-position="right" v-model="propWfNodeSet.tmpDelayMinutes" size="small" :min="1" :max="9" />
      <span style="display:block;height: 10px;"></span>
      <el-tag type="warning">注意：延时节点事件是后台驱动，只支持sql表达式，不支持js表达式(js代码会被忽略)。</el-tag>
    </div>

    <WfDesignEventExpr :propWfNodeSet="propWfNodeSet" :propSelect="propSetEventExpr" @fSetApproveEventSaveCallback="fSetApproveEventSaveCallback" />
  </div>
</template>

<script>
import { reactive, toRefs } from 'vue'
import WfDesignEventExpr from '@/components/wf/wf_design_event_expr.vue'
import commonFunc from '@/libs/common_func'

export default {
  name: "WfDesignEventSet",
  // 注册组件
  components: {
    WfDesignEventExpr
  },
  props: {
    propSelect: Object,   // 属性名必须固定为： propSelect
    propWfNodeSet: Object,
  },
  emits: [''],
  setup(props, context) {
    const { propSelect, propWfNodeSet } = toRefs(props)

    const stateData = reactive({
      rowClassName: "",  // 根据鼠标点击节点，设置当前行的类名(审批节点，事件全部显示，线的话就显示  next 事件即可)
      propSetEventExpr: {
        isShow: false,
        title: '事件表达式',
      },
      setEventRelaCurRowIndex: -1, // 设置审批事件时，关联的当前行索引
      eventExprExample: `// 保存事件处理
console.log("执行保存操作");
propFormPage.value.curdFormData.remark = '设置示例值';
// 设置状态为已保存
propFormPage.value.curdFormData.status = 1;`,
    })

    const fSetApproveEvent = (index, row) => {
      if (propWfNodeSet.value.nodeType === 'custom-stop') {
        commonFunc.Curd.FailTips("结束节点, 不支持设置事件")
        return
      }

      stateData.propSetEventExpr.isShow = true
      stateData.propSetEventExpr.title = "请设置事件表达式"
      stateData.setEventRelaCurRowIndex = index
      propWfNodeSet.value.tempShowEventJsExpr = row.jsCode
      propWfNodeSet.value.tempShowEventSqlExpr = row.sqlCode
    }

    const fSetApproveEventSaveCallback = (eventJsExpr, eventSqlExpr) => {
      let curEleId = propWfNodeSet.value.nodeType + propWfNodeSet.value.curSelectedNodeId
      // console.log("当前选中的节点属性：", propWfNodeSet.value)
      // console.log("curEleId", curEleId)
      if (stateData.setEventRelaCurRowIndex >= 0) {
        propWfNodeSet.value.actionEvent[stateData.setEventRelaCurRowIndex].eleId = curEleId
        propWfNodeSet.value.actionEvent[stateData.setEventRelaCurRowIndex].jsCode = eventJsExpr
        propWfNodeSet.value.actionEvent[stateData.setEventRelaCurRowIndex].sqlCode = eventSqlExpr
        // console.log(propWfNodeSet.value.actionEvent)
      } else {
        console.log("当前没有关联行")
      }

    }

    // 根据条件，隐藏部分元素
    const filterRow = (row, rowIndex) => {
      // 分支节点(custom-diverge)分叉出的连线，不允许设置任何事件表达式
      // 一旦表达式出错，分支后的流程没有审批人继续处理，故隐藏全部事件行
      if (propWfNodeSet.value.nodeType === 'polyline' && propWfNodeSet.value.isLineFromDiverge) {
        return 'hide-row'
      }

      let needHideNodeType = ['polyline']
      // 如果是连接线，只允许编写提交、退回相关的事件设置
      if (needHideNodeType.includes(propWfNodeSet.value.nodeType)) {
        if (!(row.row.type === "wfNext" || row.row.type === "wfBack")) {
          return 'hide-row'
        }
      }
      //   针对分支、合并、停止节点 - 所有的事件都隐藏
      needHideNodeType = ['custom-diverge', 'custom-merge', 'custom-stop']
      if (needHideNodeType.includes(propWfNodeSet.value.nodeType)) {
        return 'hide-row'
      }

      //针对定时节点 - 只保留提交事件即可，离开+退回事件不需要 || row.row.type === "wfLeave" || row.row.type === "wfBack"
      needHideNodeType = ['custom-timer']
      if (needHideNodeType.includes(propWfNodeSet.value.nodeType)) {
        if (!(row.row.type === "wfNext")) {
          return 'hide-row'
        }
      }
      return ''
    }

    const fTest = () => {
      console.log("测试数据-propWfNodeSet：", propWfNodeSet.value)
    }

    return {
      ...toRefs(stateData),
      propSelect,
      fSetApproveEvent,
      fSetApproveEventSaveCallback,
      propWfNodeSet,
      filterRow,
      fTest
    }
  }
}
</script>


<style scoped>
div.el-input-number {
  margin: 0 0 0 2px;
  width: 150px !important;
}

:deep(.hide-row) {
  display: none;
}
</style>