<template>
  <div id="wf-form-page-info">
    <!-- 渲染一个 table 操作工作流相关的表单变量-->
    <el-row justify="space-between">
      <!-- 底层表单组件设置数据状态 - 顶层值负责获取结果即可 -->
      <el-table ref="singleTableRef" size="small" style="width: 100%;height: 500px" :row-class-name="filterRow" :data="propWfNodeSet.curNodeViewSetArray">
        <el-table-column property="label" label="表单元素" width="120" />
        <el-table-column property="isShow" label="可视性" wibdth="120">
          <template #default="scope">
            <el-checkbox v-model="scope.row.isShow" :label="scope.row.isShow ? '可视 √' : '不可见'" />
          </template>
        </el-table-column>
        <el-table-column property="readonly" label="字段属性(只读/可编辑)" width="160">
          <template #default="scope">
            <el-checkbox v-model="scope.row.readonly" :label="scope.row.readonly ? '只读(不可编辑) √' : '可编辑'" />
          </template>
        </el-table-column>

        <el-table-column label="子表控制" align="center">
          <template #default="scope">
            <el-button type="primary" size="small" v-if="scope.row?.children" @click="fControlChilrenTableEle(scope.$index, scope.row)">设置</el-button>
          </template>
        </el-table-column>

        <!-- 删除列：业务更新后，不需要的字段可直接从当前节点的表单元素控制列表中移除 -->
        <el-table-column label="删除" align="center" width="60">
          <template #default="scope">
            <el-button type="danger" plain size="small" title="删除该表单元素" @click="fDeleteRow(scope.$index, scope.row)">
              <el-icon>
                <Delete />
              </el-icon>
            </el-button>
          </template>
        </el-table-column>

      </el-table>
    </el-row>
    <WfDesignFormPageSetChildrenDialog :propCtrlChilrenCol="propCtrlChilrenCol" @fControlChilrenTableEleCallBack="fControlChilrenTableEleCallBack" />
  </div>
</template>
<script>
import { reactive, toRefs, watch } from 'vue'
import WfDesignFormPageSetChildrenDialog from './wf_design_form_page_set_children_dialog.vue'
export default {
  name: "WfDesignFormPageSet",
  components: {
    // 注册组件
    WfDesignFormPageSetChildrenDialog,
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

      // 子表控制 - 子表字段设置弹窗
      propCtrlChilrenCol: {
        isShow: false,
        title: '设置子表字段可视性、只读性',
        children: [],
        mainIndex: -1,
      },
    })
    // 只有点击审批节点时，才能显示元素的可视性、禁止性数据
    const filterRow = (row, rowIndex) => {
      if (propWfNodeSet.value.nodeType === 'polyline') {
        return 'hide-row'
      }
      return ''
    }

    // 子表元素控制
    const fControlChilrenTableEle = (index, row) => {
      stateData.propCtrlChilrenCol.isShow = true
      stateData.propCtrlChilrenCol.mainIndex = index
      stateData.propCtrlChilrenCol.children = row.children
    }
    const fControlChilrenTableEleCallBack = (data) => {
      // console.log("自组件修改后自动改变主表数据：", propWfNodeSet.value.curNodeViewSetArray)
    }

    // 删除当前行的表单元素（业务更新后，不需要的字段从控制列表中移除）
    // 必须同步删除底层配置对象 curNodeViewSet 中的成员，否则手动保存模板时残留的 key 会被一起保存，下次加载仍会出现
    const fDeleteRow = (index, row) => {
      propWfNodeSet.value.curNodeViewSetArray.splice(index, 1)
      if (row.key && propWfNodeSet.value.curNodeViewSet) {
        delete propWfNodeSet.value.curNodeViewSet[row.key]
      }
    }


    return {
      ...toRefs(stateData),
      propWfNodeSet,
      filterRow,
      fControlChilrenTableEle,
      fControlChilrenTableEleCallBack,
      fDeleteRow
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