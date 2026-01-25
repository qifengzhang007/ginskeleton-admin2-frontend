<template>
  <div class="wf-driver-business-main">
    <el-drawer v-model="propFormPage.isShowForWf" :close-on-click-modal="false" direction="rtl"
      :title="propFormPage.drawerTitle" size="89%" resizable>
      <template #default>
        <!-- 主页面只需要引入相关子组件即可 -->
        <el-tabs v-model="tabsActiveName" @tab-change="fTabsChange">
          <el-tab-pane label="流程表单" class="tabs-style" name="formPage">
            <div class="approve-formpage">
              <!-- <CreateEditForm ref="createEditFormRef" :propCreateEdit="propFormPage"
                @fWfApproveHandler="fWfApproveHandler" /> -->
              <component :is="propFormPage.curdFormData.form_page_code" ref="createEditFormRef"
                :propCreateEdit="propFormPage" @fWfApproveHandler="fWfApproveHandler" />
            </div>

            <GroupPanel title="审批操作" :collapse="true" :groupIsShow="true">
              <template v-slot:groupContent>
                <div>
                  <el-row justify="space-between">
                    <el-col :span="24">
                      <el-form-item label="审批意见">
                        <span style="color: red">*</span>
                        <el-input clearable type="textarea" v-model="propFormPage.curdFormData.approve_ideas" :rows="5"
                          maxlength="512" show-word-limit :disabled="wfApproveIdeasForbin" />
                      </el-form-item>
                    </el-col>
                  </el-row>
                </div>
              </template>
            </GroupPanel>

          </el-tab-pane>
          <el-tab-pane label="流程图" class="tabs-style" name="wfGraph">
            <WfDriverBusinessGraph ref="wfDriverBusinessGraphRef" :propFormPage="propFormPage" />
          </el-tab-pane>
          <el-tab-pane label="审批详情" class="tabs-style" name="wfStepDetail">
            <div style="display: block;height: 4px"></div>
            <el-table :data="approveStepHisData" style="width: 100%" size="small">
              <el-table-column prop="node_title" label="节点名称" width="150">
                <template #default="scope">
                  <template v-if="scope.row.approve_action === '-'">
                    <span style="color:#0d57eb;">{{ scope.row.node_title }}</span>
                    <br>
                    <span style="color:#0d57eb;height: 12px;">当前节点 /&nbsp;
                      {{ scope.row.approve_method_name }}</span>
                  </template>
                  <template v-else>
                    {{ scope.row.node_title }}<br>
                    <span style="color:#acacacff;height: 12px;">
                      {{ scope.row.approve_method_name }}
                    </span>
                  </template>
                </template>
              </el-table-column>
              <el-table-column prop="approve_action" label="审核动作" width="150" align="center">
                <template #default="scope">
                  <template v-if="scope.row.approve_action === 'wfBack'">
                    <el-tag effect="plain" type="danger" size="small">{{ scope.row.approve_action_name }}</el-tag>
                  </template>
                  <template v-else-if="scope.row.approve_action === '-'">
                    <el-tag effect="dark" type="primary" size="small">待审批</el-tag>
                  </template>
                  <template v-else>
                    <el-tag effect="plain" type="primary" size="small">{{ scope.row.approve_action_name }}</el-tag>
                  </template>
                </template>
              </el-table-column>
              <el-table-column prop="real_name" label="审核人" width="200" />
              <el-table-column prop="approve_ideas" label="审核意见" />
              <el-table-column prop="created_at" label="审核时间" width="150" />
            </el-table>
          </el-tab-pane>
        </el-tabs>
      </template>


      <template #footer>
        <div class="drawer-footer">
          <el-button type="primary" :disabled="wfBackIsDisabled" @click="fCallEditFunctionBack"> 退回(wfBack)</el-button>
          <el-button type="primary" :disabled="wfRecallIsDisabled" @click="fRecall"> 撤回(wfRecall)</el-button>
          <el-button type="primary" :disabled="wfSaveIsDisabled" @click="fSaveCurStep"> 保存(wfSave)</el-button>
          <el-button type="primary" :disabled="wfNextIsDisabled" @click="fCallEditFunction"> 下一步(wfNext)</el-button>
          <!-- <el-button type="primary" @click="fGetWfNodes"> 获取Nodes(wfNodes)</el-button> -->
          <el-button type="primary" @click="fControlNodeEleDynamicShow"> node元素控制</el-button>
          <!-- <el-button type="primary" @click="fDebug"> 调试</el-button> -->
        </div>
      </template>
    </el-drawer>
    <WfLoopSelectNode :propSelect="propSelect" @fWfNodeSelectedCallback="fWfNodeSelectedCallback" />
  </div>
</template>

<script>
import { reactive, toRefs, ref, watch, nextTick } from 'vue'
import WfDriverBusinessGraph from './wf_driver_business_graph.vue'
import WfLoopSelectNode from './wf_loop_select_node.vue'
import GroupPanel from '@/components/common/group_panel.vue'
import buttonCreateEdit from '@/components/system-setting/button/create_edit_form.vue'
import { getCurStepInfo } from '@/api/wf/approve_action'
import commonFunc from "@/libs/common_func.js";
import { useUserStore } from "@/store/system-setting/user";

export default {
  name: "WfDriverBusinessMain",
  components: {
    WfDriverBusinessGraph,
    GroupPanel,
    buttonCreateEdit,
    WfLoopSelectNode,
  },
  props: {
    // 流程设计器绑定的表单对象，被每个页面引用以后，相关值是动态的
    propFormPage: Object,
  },
  setup(props, context) {
    const { propFormPage } = toRefs(props)

    let userStore = useUserStore()
    const createEditFormRef = ref(null)
    const wfDriverBusinessGraphRef = ref(null)

    const stateData = reactive({
      wfRenderNeedData: {},
      tabsActiveName: 'formPage',
      wfApproveIdeas: '',
      propSelect: {
        isShow: false,
        title: '请选择流程节点',
        mode: 'more', // more、one
        propWfNodes: [],
      },
      isGraphRendered: false, // 流程图是否已渲染标志位
      approveStepHisData: [],
      // 审批意见框是否禁止
      wfApproveIdeasForbin: false,
      // 工作流是否允许撤回
      wfRecallIsDisabled: false,
      // 工作流是否允许下一步(提交)
      wfNextIsDisabled: false,
      // 工作流是否允许上一步(退回)
      wfBackIsDisabled: false,
      // 工作流保存是否禁用
      wfSaveIsDisabled: false,
    })

    const fTabsChange = (tabName) => {
      if (tabName === 'wfGraph') {
        // 判断流程图是否已渲染，避免重复渲染
        if (!stateData.isGraphRendered) {
          wfDriverBusinessGraphRef.value.fRenderWfGraph()
        }
      }
    }

    // 监听主组件显示状态，自动渲染流程图
    watch(() => propFormPage.value.isShowForWf, async (newVal) => {
      if (newVal) {
        // 等待 DOM 更新后渲染流程图
        await nextTick()
        let wfParams = {
          approve_no: propFormPage.value.curdFormData.approve_no,
          form_page_code: propFormPage.value.curdFormData.form_page_code,
        }
        getCurStepInfo(wfParams).then(res => {
          console.log("接口返回", res.data.data.data)
          let ItemData = res.data.data.data.wf_step_item
          //console.log("接口获取的流程信息：", ItemData)  //  ItemData.wf_node_type === 'custom-stop' 需要禁止意见填报、各种操作按钮
          // 组装流程审批需要的数据 
          // 1.      //  wf-baseinfo、wf-graph 、wf-node-set
          propFormPage.value.curdFormData.approve_ideas = ItemData.approve_ideas
          // 渲染工作流需要的数据
          stateData.wfRenderNeedData = {
            // 审批节点、连线状态变更参数
            approveNodeLineChangeStatusParams: res.data.data.data.approve_action_params || [],
            wfBaseInfoSet: {
              wf_no: ItemData.wf_no,
              wf_name: ItemData.wf_name,
              wf_version: ItemData.wf_version,
              wf_node_type: ItemData.wf_node_type,
              wf_cur_node_id: ItemData.wf_cur_node_id,
              wf_approve_step_current_id: ItemData.wf_approve_step_current_id, // 当前审批节表的id
              wf_cur_node_title: ItemData.wf_cur_node_title,
              approve_method: ItemData.approve_method,
              approve_method_name: ItemData.approve_method_name,
              wf_approve_no: ItemData.wf_approve_no,
              fk_add_user_id: ItemData.fk_add_user_id,
              fk_add_user_name: ItemData.fk_add_user_name,
              page_code: ItemData.page_code,
              page_name: ItemData.page_name,
              status: ItemData.status,
              remark: ItemData.remark,
              approve_ideas: ItemData.approve_ideas,
              created_at: ItemData.created_at,
              updated_at: ItemData.updated_at
            },
            wfGraphData: ItemData.wf_graph,
            wfNodeSetData: ItemData.wf_nodeset,
          }
          if (wfDriverBusinessGraphRef.value && wfDriverBusinessGraphRef.value.fRenderWfGraph) {
            wfDriverBusinessGraphRef.value.fRenderWfGraph(stateData.wfRenderNeedData)
            // 标记流程图已渲染
            stateData.isGraphRendered = true
            // 每一次渲染流程图后，都需要控制节点元素的动态显示、编辑性
            fControlNodeEleDynamicShow()
          }

          // 审批历史数据
          stateData.approveStepHisData = res.data.data.data.history_approve_step_detail || []
          // 获取历史步骤-倒数第二条记录属于当前人审批——则有条件撤回，倒数第一条为最新的审批人
          let lastStep = stateData.approveStepHisData[stateData.approveStepHisData.length - 2]
          if (lastStep) {
            // 工作流是否允许撤回条件：当前登录用户是最近一次的审批人
            stateData.wfRecallIsDisabled = lastStep.fk_approve_user_id === userStore.getUserInfo.id
          }

          // 当前审批人不是登录人，禁止如下操作
          if((ItemData.approve_final_users+",").indexOf(userStore.getUserInfo.id+",") === -1 ){
            stateData.wfSaveIsDisabled=true
            stateData.wfBackIsDisabled=true
            stateData.wfNextIsDisabled = true
          }

          // 如果当前流程是结束节点 - 则禁止任何操作
          if (ItemData.wf_node_type === 'custom-stop') {
            // 审批意见框禁止输入
            stateData.wfApproveIdeasForbin = true
            propFormPage.value.curdFormData.approve_ideas = '审批已经结束'
            // 撤回禁止
            stateData.wfRecallIsDisabled = true
            // 退回禁止
            stateData.wfBackIsDisabled = true
            // 保存禁止
            stateData.wfSaveIsDisabled = true
            // 下一步禁止
            stateData.wfNextIsDisabled = true
          }

        }).catch(errResp => {
          console.log("获取当前审批节点信息失败：", errResp.response.data)
        })

      } else {
        stateData.isGraphRendered = false
      }
    })
    // 1.下一步：调用子组件的fConfirm函数
    const fCallEditFunction = () => {
      // 首先确保审批意见不允许为空
      if (!propFormPage.value.curdFormData.approve_ideas) {
        commonFunc.Curd.FailTips('审批意见不能为空')
        return
      }
      if (createEditFormRef.value && createEditFormRef.value.fConfirm) {
        // 测试调用子组件的fConfirm函数
        createEditFormRef.value.fConfirm()
      } else {
        console.warn('子组件引用不存在或fConfirm函数未定义')
      }
    }
    // 2.工作流审批相关函数
    // 当函数 fCallEditFunction 调用成功以后，才会调用本函数，表单界面基本的curd如果失败，是不会触发本函数调用的
    // 主要操作逻辑：
    // 1.节点——设置通过、正在工作中状态
    // 2.连接线——设置已经通过状态、退回状态，不能设置正在通过中(避免引发歧义)
    const fWfApproveHandler = async () => {
      await wfDriverBusinessGraphRef.value.fWfAction('wfNext')
      // 每一次渲染流程图后，都需要控制节点元素的动态显示、编辑性
      fControlNodeEleDynamicShow()
    }
    // 3.上一步：调用子组件的fWfAction函数
    const fCallEditFunctionBack = async () => {
      if (!propFormPage.value.curdFormData.approve_ideas) {
        commonFunc.Curd.FailTips('审批意见不能为空')
        return
      }
      await wfDriverBusinessGraphRef.value.fWfAction('wfBack')
      // 每一次渲染流程图后，都需要控制节点元素的动态显示、编辑性
      fControlNodeEleDynamicShow()
    }

    // 展示、选择所有的流程节点信息
    const fGetWfNodes = () => {
      stateData.propSelect.propWfNodes = fSortNodes(wfDriverBusinessGraphRef.value.fGetGraphNodes())
      stateData.propSelect.isShow = true
    }
    //被选中的流程节点-回调处理
    const fWfNodeSelectedCallback = (selectedNode) => {
      if (Array.isArray(selectedNode)) {
        console.log("选中的节点为array时，说明是多选：", selectedNode)
      } else if (typeof selectedNode === 'object' && selectedNode.lendth >= 1) {
        console.log("选中的节点为object时，说明是单选：", selectedNode)
      } else {
        console.log("选中的节点为其他类型：", selectedNode)
      }
    }
    // 节点排序函数：按照流程流转顺序排列节点
    const fSortNodes = (nodes) => {
      if (!nodes || nodes.length === 0) {
        return []
      }
      const sortedNodes = []
      const nodeMap = new Map()

      nodes.forEach(node => {
        nodeMap.set(node.id, node)
      })
      let startNode = nodes.find(node => node.type === 'custom-start')
      if (!startNode) {
        return nodes
      }
      const nodeQueue = [startNode]
      const visitedNodes = new Set([startNode.id])
      while (nodeQueue.length > 0) {
        const currentNode = nodeQueue.shift()
        const nodeWithTitle = {
          ...currentNode,
          title: currentNode.text ? currentNode.text.value : ''
        }
        sortedNodes.push(nodeWithTitle)
        if (currentNode.properties && currentNode.properties.nodesNext && currentNode.properties.nodesNext.length > 0) {
          currentNode.properties.nodesNext.forEach(nextNodeInfo => {
            const nextNodeId = nextNodeInfo.nodeId

            if (!visitedNodes.has(nextNodeId)) {
              const nextNode = nodeMap.get(nextNodeId)
              if (nextNode) {
                visitedNodes.add(nextNodeId)
                nodeQueue.push(nextNode)
              }
            }
          })
        }
      }
      return sortedNodes
    }

    // 控制节点元素动态显示、编辑性
    const fControlNodeEleDynamicShow = () => {
      // console.log("当前节点类型：" + wfDriverBusinessGraphRef.value.wfNodeSet.nodeType)
      // console.log("当前节点ID：" + wfDriverBusinessGraphRef.value.wfNodeSet.curSelectedNodeId)
      // console.log("当前节点nodeViewSet：", wfDriverBusinessGraphRef.value.wfNodeSet.nodeViewSet)
      let curNodeId = wfDriverBusinessGraphRef.value.wfNodeSet.nodeType + wfDriverBusinessGraphRef.value.wfNodeSet.curSelectedNodeId
      if (curNodeId && createEditFormRef.value) {
        // 测试调用子组件的fConfirm函数
        let curNodeViewSet = wfDriverBusinessGraphRef.value.wfNodeSet.nodeViewSet.get(curNodeId)
        if (typeof curNodeViewSet === 'object') {
          createEditFormRef.value.formFieldsConfigForWF = Object.assign({}, curNodeViewSet)
          // console.log("以node设置的动态值为准的新值：", createEditFormRef.value.formFieldsConfigForWF)
        }
      }
    }

    // 撤回流程
    const fRecall = async () => {
      await wfDriverBusinessGraphRef.value.fWfAction('wfRecall')
    }

    // 保存当前节点
    const fSaveCurStep = async () => {
      if (!propFormPage.value.curdFormData.approve_ideas) {
        commonFunc.Curd.FailTips('审批意见不能为空')
        return
      }
      await wfDriverBusinessGraphRef.value.fWfAction('wfSave')
    }
    // 调试函数
    const fDebug = () => {
      // console.log("流程图组件变量-wfNodeSet：", wfDriverBusinessGraphRef.value.wfNodeSet)

    }

    return {
      ...toRefs(stateData),
      createEditFormRef,  // 返回ref引用
      wfDriverBusinessGraphRef,  // 返回ref引用
      propFormPage,
      fTabsChange,
      fCallEditFunctionBack,
      fCallEditFunction,
      fSaveCurStep,
      fRecall,
      fWfApproveHandler,
      fGetWfNodes,
      fWfNodeSelectedCallback,
      fControlNodeEleDynamicShow,
      fDebug,
    }
  }
}
</script>

<style scoped>
.wf-driver-business-main {
  display: block;
  margin: 5px 10px;
}

.approve-formpage {
  margin: 10px 4px 10px 4px;
  display: block;
  color: #ff0000;
}

:deep(.el-tab-pane) {
  height: 100%;
}

:deep(.el-tab-pane[name="wfGraph"]) {
  height: 100%;
  display: block;
}

:deep(div.is-top) {
  margin: 0 !important;
}

.tabs-style>.el-tabs__content {
  display: block;
  border: 1px solid #0d57eb;
  min-height: 600px !important;
}

div.el-drawer__footer,
.drawer-footer {
  text-align: center !important;
}

.wait-approve {
  margin-top: 8px;
  margin-right: 40px;
}

:deep(.el-table .cell) {
  line-height: 16px !important;
  padding-top: 0 !important;
  padding-bottom: 0 !important;
}
</style>