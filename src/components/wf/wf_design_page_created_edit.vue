<template>
  <div>
    <el-drawer v-model="propWfDesign.isShow" :before-close="fClose" :close-on-click-modal="false" direction="rtl" :title="propWfDesign.drawerTitle" :size="drawerSize" resizable>
      <template #default>
        <SeekbarForDrawer />
        <Split :splitRatio="70">
          <template #left>
            <div ref="wf-container" id="wf-container" />
          </template>
          <template #right>
            <div>
              <el-tabs v-model="activeTabName" @tab-click="fTabClick">
                <el-tab-pane label="基本信息" name="first">
                  <WfDesignBaseInfoSet :propWfBaseInfoSet="wfBaseInfoSet" @fWfDesignSaveCallback="fWfDesignSaveCallback" @fFormPageChange="fFormPageChange" />
                </el-tab-pane>
                <el-tab-pane label="页面属性设置" name="second">
                  <WfDesignFormPageSet :propWfNodeSet="wfNodeSet" />
                </el-tab-pane>
                <el-tab-pane label="参与人设置" name="third">
                  <!-- 审批人只针对流程节点(含分支、合并节点)，连接线不设置任何审批人 -->
                  <el-empty v-if="wfNodeSet.nodeType === 'polyline'" description="连接线不设置审批人，审批人仅针对流程节点(含分支、合并节点)" :image-size="80" />
                  <WfDesignJoinUsersSet v-else :propWfNodeSet="wfNodeSet" />
                </el-tab-pane>
                <el-tab-pane label="事件设置" name="fourth">
                  <WfDesignEventSet :propWfNodeSet="wfNodeSet" />
                </el-tab-pane>
              </el-tabs>
            </div>
          </template>
        </Split>
      </template>
    </el-drawer>
  </div>
</template>

<script>
import Split from '@/components/common/split.vue'
import commonFunc from '@/libs/common_func'
import { reactive, toRefs, onMounted, useTemplateRef, watch, nextTick, ref } from 'vue'
import SeekbarForDrawer from '@/components/common/seekbar_for_drawer.vue'
import { useUserStore } from "@/store/system-setting/user";
import { debounce } from 'es-toolkit'; // 对象变化监听防抖

// 修改导入方式，使用命名导入
import LogicFlow from "@logicflow/core";
import { Control, Menu, DndPanel } from '@logicflow/extension'
import CustomStart from './custom_start.js'
import CustomStop from './custom_stop.js'
import CustomApprove from './custom_approve.js'
import CustomDiverge from './custom_diverge.js'
import CustomMerge from './custom_merge.js'
import wfPanel from './wf_panel_set.js'
import CustomText from './custom_text.js'
import CustomTimer from './custom_timer.js'
import CustomPolyline from './custom_polyline.js'

import '@logicflow/core/dist/index.css';
import '@logicflow/extension/lib/style/index.css'
import '@logicflow/core/es/index.css';
import '@logicflow/extension/es/index.css';

// 导入审批关联组件
import WfDesignBaseInfoSet from './wf_design_base_info_set.vue'
import WfDesignFormPageSet from './wf_design_form_page_set.vue'
import WfDesignJoinUsersSet from './wf_design_join_users_set.vue'
import WfDesignEventSet from './wf_design_event_set.vue'
// 导入工作流相关后端接口
import { create, edit } from '@/api/wf/design'

// 导入需要被审批的

// 业务配置
import WfApproveDataState from './wf_busyness_data.js'

export default {
  name: "WfDesignPageCreatedEdit",
  components: {
    Split,
    WfDesignBaseInfoSet,
    WfDesignJoinUsersSet,
    WfDesignFormPageSet,
    WfDesignEventSet,
    SeekbarForDrawer
  },
  props: {
    // 流程设计器绑定的表单对象，被每个页面引用以后，相关值是动态的
    // propFormPage: Object,
    propWfDesign: Object,
  },
  emits: ['fSearchCallBack'],
  setup(props, context) {
    const { propWfDesign } = toRefs(props)
    let userStore = useUserStore()

    let wfContainer = useTemplateRef('wf-container')
    // 定义一个全局变量，接收工作流实例对象
    // 当wf在onMounted 创建以后给全局变量赋值
    let wfRef = {};

    const stateData = reactive({
      drawerSize: '100%',
      activeTabName: 'first',
      // 设计器图标是否被点击，没被点击时，相关的watch监听保存事件不能触发，避免初次初始化时出发保存事件
      wfGraphIconIsClick: false,
      // 是否正在从对象加载数据，加载期间不触发watch的保存逻辑
      isLoadingNodeData: false,
      // 基本信息配置 -> 所有节点都通用的内容
      wfBaseInfoSet: {
        actionTitle: (propWfDesign.value.curdFormData.action === 'wf_update') ? '保存' : '新增',
        id: 0,
        wfNo: propWfDesign.value.curdFormData.wfBaseInfoSet.wfNo,
        wfName: propWfDesign.value.curdFormData.wfBaseInfoSet.wfName,
        wfVersion: propWfDesign.value.curdFormData.wfBaseInfoSet.wfVersion,
        wfCreatedTime: propWfDesign.value.curdFormData.wfBaseInfoSet.wfCreatedTime,
        wfUpdatedTime: propWfDesign.value.curdFormData.wfBaseInfoSet.wfUpdatedTime,
        fkAddUserId: propWfDesign.value.curdFormData.wfBaseInfoSet.fkAddUserId,
        fkAddUserName: propWfDesign.value.curdFormData.wfBaseInfoSet.fkAddUserName,
        status: propWfDesign.value.curdFormData.wfBaseInfoSet.status,
        isUpdateExecutingWfTpl: propWfDesign.value.curdFormData.wfBaseInfoSet.isUpdateExecutingWfTpl,
        wfRemark: propWfDesign.value.curdFormData.wfBaseInfoSet.wfRemark, //开发调试中...
        // page 为被引用的页面配置参数，方便为组件绑定特定参数
        pageName: propWfDesign.value.curdFormData.wfBaseInfoSet.pageName,
        pageCode: propWfDesign.value.curdFormData.wfBaseInfoSet.pageCode,
        pageLoad: {},
        // propCreateEdit: {},  // 每个表单界面展示的表单对象
      },
      // 审批节点配置->每个节点有属于自己的动态配置参数
      wfNodeSet: {
        nodeType: '', // 节点类型：node=审批节点，line = 节点连接线
        // 配置页面的可视性
        curSelectedNodeId: '',  //记录当前选中的节点ID
        isLineFromDiverge: false, // 当前选中的连线是否由分支节点(custom-diverge)分叉产生
        curNodeViewSet: {},  //记录当前节点关于页面可视化设置数组列表
        curNodeViewSetArray: [],  //用于渲染界面数据(属于临时展示性数据)
        nodeViewSet: new Map(),  // 所有节点关于页面可视化、只读性配置全量信息

        //配置审批人参数
        approveMethod: 1,   // 审批方式：1-单人单审，2-多人单审，3-多人并审，4-多人串审
        approveUsers: {
          //指定人员, // {"user_name": "1001", "real_name": "test001"},
          setUserList: [],
          //指定岗位(角色)
          setPostList: [],
          //通过sql表达式查询用户(模板sql)
          findUserBySqlExpr: '',
          // 根据模板替换后的sql语句
          findUserBySqlExprReplace: '',
        },
        // 审批节点排除人员
        // {"user_name": "1001", "real_name": "test001"},
        excludeUsers: [],
        // 所有节点关于审批人（参与人）配置全量信息
        nodeJoinUsersSet: new Map(),

        // 节点事件配置
        tmpShowEventExecSort: 9, // 当前元素排序，用于相关事件的执行顺序判断，取值范围：[1-9]
        nodeEventExecSort: new Map(),
        tmpDelayMinutes: 1, // 延时分钟数，默认为 1 分钟
        nodeDelayMinutes: new Map(), // 所有延时节点(custom-timer)设置的延时分钟数全量信息
        tempShowEventJsExpr: '', // 临时展示js事件表达式，用于在事件设置弹窗中展示
        tempShowEventSqlExpr: '', // 临时展示sql事件表达式，用于在事件设置弹窗中展示
        actionEvent: [
          {
            "type": "wfBack", "action": "退回", isActive: false, jsCode: '', sqlCode: ''
          },
          {
            "type": "wfSave", "action": "保存", isActive: false, jsCode: '', sqlCode: ''
          },
          {
            "type": "wfBeforeNext", "action": "加签(前置)", isActive: false, jsCode: '', sqlCode: ''
          },
          {
            "type": "wfNext", "action": "提交", isActive: false, jsCode: '', sqlCode: ''
          },
          {
            "type": "wfNextAfter", "action": "加签(后置)", isActive: false, jsCode: '', sqlCode: ''
          },
          {
            "type": "wfLeave", "action": "离开节点", isActive: false, jsCode: '', sqlCode: ''
          }
        ],
        nodeEventSet: new Map(),
        // 审批节点动态控制不同的操作按钮权限
        buttonCtrl: [
          {
            "type": "wfBack", "action": "退回上一步", isShow: true
          },
          {
            "type": "fBackToStart", "action": "退回发起人", isShow: true
          },
          {
            "type": "wfSave", "action": "保存", isShow: true
          },
          {
            "type": "wfBeforeNext", "action": "加签审批(前置)", isShow: true
          },
          {
            "type": "wfNext", "action": "提交", isShow: true
          },
          {
            "type": "wfNextAfter", "action": "提交+加签审批(后置)", isShow: true
          }
        ],
        // 根据当前审批节点id，按照  key->value 格式存储审批节点拥有的按钮权限
        buttonAuthSet: new Map(),
      },
      renderData: {
        // 节点数据
        nodes: [],
        edges: []

      }
    })


    const fTabClick = (tab, event) => {
      // console.log("tab被点击事件-tab：", tab.index)
      // 如果tabs点击页签2，则需要重新根据组件加载相关的流程配置变量。
    }

    const fFormPageChange = (pageCode) => {
      // console.log('表单切换事件，pageCode:', pageCode)
      const curNodeId = stateData.wfNodeSet.curSelectedNodeId
      if (curNodeId && pageCode) {
        fLoadCurNodeViewSet(curNodeId, pageCode)
      }
    }

    // ↓↓↓ ##** 节点相关的页面可视化、只读性数据状态控制 **##   ↓↓↓
    // 同步当前节点视图配置与原始页面配置
    const fSyncNodeViewSet = (curNodeViewSet, originFormFieldsConfigForWF) => {
      // 创建一个新对象来存储同步后的数据
      const syncedNodeViewSet = {};

      // 遍历原始配置中的每个字段
      for (const fieldKey in originFormFieldsConfigForWF) {
        if (originFormFieldsConfigForWF.hasOwnProperty(fieldKey)) {
          const originField = originFormFieldsConfigForWF[fieldKey];
          const currentField = curNodeViewSet[fieldKey];

          // 如果当前配置中存在该字段
          if (currentField) {
            // 创建字段副本
            syncedNodeViewSet[fieldKey] = { ...currentField };

            // 如果字段有children属性，需要同步children
            if (originField.children && Array.isArray(originField.children)) {
              if (currentField.children && Array.isArray(currentField.children)) {
                // 同步children字段
                const syncedChildren = [];
                const originChildrenMap = new Map();

                // 创建原始children的映射，按field字段索引
                originField.children.forEach(child => {
                  if (child.field) {
                    originChildrenMap.set(child.field, child);
                  }
                });

                // 同步当前children
                currentField.children.forEach(currentChild => {
                  if (currentChild.field && originChildrenMap.has(currentChild.field)) {
                    syncedChildren.push(currentChild);
                  }
                });

                syncedNodeViewSet[fieldKey].children = syncedChildren;
              } else {
                // 如果当前字段没有children，使用原始配置的children
                syncedNodeViewSet[fieldKey].children = originField.children;
              }
            }
          } else {
            // 如果当前配置中不存在该字段，使用原始配置
            syncedNodeViewSet[fieldKey] = { ...originField };
          }
        }
      }

      return syncedNodeViewSet;
    };
    // 根据当前节点ID加载可视化、只读性配置信息
    const fLoadCurNodeViewSet = (curNodeId, pageCode) => {
      if (curNodeId !== "" && pageCode !== "") {
        stateData.wfBaseInfoSet.pageLoad = ((WfApproveDataState.defineApproveFormPages.find(item => item.code === pageCode)))?.loadPage
        // 防御：页面编码在已注册的审批页面组件中找不到时，友好提示，避免抛出未捕获异常
        if (typeof stateData.wfBaseInfoSet.pageLoad !== 'function') {
          commonFunc.Curd.FailTips("绑定的表单页面编码无效，请在右侧基本信息页签重新绑定表单页面")
          return
        }
        stateData.wfBaseInfoSet.pageLoad().then((module) => {
          // 直接从模块读取表单字段默认配置，不再调用组件的 setup()，避免触发 toRefs 警告和 watcher 泄漏
          let originFormFieldsConfigForWF = module.getFormFieldsConfigForWFDefault?.()
          // 防御：注册的表单组件未导出字段默认配置函数时，友好提示，避免后续逻辑抛出未捕获异常
          if (!originFormFieldsConfigForWF) {
            commonFunc.Curd.FailTips("表单页面组件未导出 getFormFieldsConfigForWFDefault，无法获取字段默认配置")
            return
          }

          stateData.wfNodeSet.curNodeViewSet = stateData.wfNodeSet.nodeViewSet.get(curNodeId)

          if (!stateData.wfNodeSet.curNodeViewSet) {
            // 如果节点没有保存过配置，直接使用原始配置
            stateData.wfNodeSet.curNodeViewSet = originFormFieldsConfigForWF
          } else {
            // 同步配置：删除不存在的字段，保留存在的字段
            stateData.wfNodeSet.curNodeViewSet = fSyncNodeViewSet(
              stateData.wfNodeSet.curNodeViewSet,
              originFormFieldsConfigForWF
            )
          }
          // 将当前节点的可视化配置信息转换为数组形式，用于渲染界面数据
          fCurNodeViewObjToArray(stateData.wfNodeSet.curNodeViewSet)
        })
      }
    }
    // 将当前节点的可视化、只读性配置对象信息转为数组形式，用于渲染界面数据
    const fCurNodeViewObjToArray = (curNodeViewSet) => {
      stateData.wfNodeSet.curNodeViewSetArray = [];
      for (let key in curNodeViewSet) {
        let tmpItem = curNodeViewSet[key]
        tmpItem['key'] = key   // 每个数组中设置一个固定的key，方便继续转为对象时使用
        stateData.wfNodeSet.curNodeViewSetArray.push(tmpItem)
      }
    }

    // 根据当前节点配置的可视化、只读性参数保存到全量变量中
    const fSaveCurNodeViewSet = (curNodeId) => {
      if (curNodeId) {
        // 保存时，curNodeViewSet 是对象形式，按照 key==> value 形式保存数据
        let tmpArray = stateData.wfNodeSet.curNodeViewSetArray
        if (tmpArray) {
          for (let item of tmpArray) {
            stateData.wfNodeSet.curNodeViewSet[item.key] = item
          }
        }

        // 2. 保存当前节点的可视化配置对象到 Map 中
        if (tmpArray.length > 0) {
          stateData.wfNodeSet.nodeViewSet.set(curNodeId, stateData.wfNodeSet.curNodeViewSet)
        }
      }
    }
    //  ↑↑↑ ##** 节点相关的页面可视化、只读性数据状态控制 **##   ↑↑↑

    // 保存节点审批人配置参数
    const fSaveNodeApproveUsers = (curNodeId) => {
      console.log("参与人配置：", stateData.wfNodeSet.approveUsers)
      // 使用深拷贝来保存审批人配置，避免引用共享问题
      const deepCopyApproveUsers = JSON.parse(JSON.stringify(stateData.wfNodeSet.approveUsers));
      const deepCopyExcludeUsers = JSON.parse(JSON.stringify(stateData.wfNodeSet.excludeUsers));
      stateData.wfNodeSet.nodeJoinUsersSet.set(curNodeId, {
        approveMethod: stateData.wfNodeSet.approveMethod,
        approveUsers: deepCopyApproveUsers,
        excludeUsers: deepCopyExcludeUsers,
      })
    }

    // 加载节点审批人配置参数
    const fLoadNodeApproveUsers = (curNodeId) => {
      let nodeJoinUsersSet = stateData.wfNodeSet.nodeJoinUsersSet.get(curNodeId)
      if (nodeJoinUsersSet) {
        stateData.wfNodeSet.approveMethod = nodeJoinUsersSet.approveMethod
        // 使用响应式方式更新，避免破坏引用
        stateData.wfNodeSet.approveUsers.setUserList = nodeJoinUsersSet.approveUsers.setUserList || []
        stateData.wfNodeSet.approveUsers.setPostList = nodeJoinUsersSet.approveUsers.setPostList || []
        stateData.wfNodeSet.approveUsers.findUserBySqlExpr = nodeJoinUsersSet.approveUsers.findUserBySqlExpr || ''
        stateData.wfNodeSet.excludeUsers = nodeJoinUsersSet.excludeUsers || []
      } else {
        // 如果节点没有保存过配置，重置为默认值
        stateData.wfNodeSet.approveMethod = 1
        stateData.wfNodeSet.approveUsers.setUserList = []
        stateData.wfNodeSet.approveUsers.setPostList = []
        stateData.wfNodeSet.approveUsers.findUserBySqlExpr = ''
        stateData.wfNodeSet.excludeUsers = []
      }
      console.log("当前节点加载的审批人信息：", nodeJoinUsersSet)
    }

    // 重置节点审批人配置为默认空值
    // 连接线(polyline)不设置任何审批人，选中连接线时需清空审批人状态，避免上一个审批节点的数据残留显示
    const fResetNodeApproveUsers = () => {
      stateData.wfNodeSet.approveMethod = 1
      stateData.wfNodeSet.approveUsers.setUserList = []
      stateData.wfNodeSet.approveUsers.setPostList = []
      stateData.wfNodeSet.approveUsers.findUserBySqlExpr = ''
      stateData.wfNodeSet.approveUsers.findUserBySqlExprReplace = ''
      stateData.wfNodeSet.excludeUsers = []
    }

    // 节点事件相关的逻辑保存
    //1. 保存节点事件执行排序(提交事件优先级，只针对连接线生效)
    const fSaveNodeEventExecSort = (curNodeId) => {
      // 只有连接线(polyline)才保存优先级，其他元素类型不保存
      if (stateData.wfNodeSet.nodeType !== 'polyline') {
        return
      }
      stateData.wfNodeSet.nodeEventExecSort.set(curNodeId, stateData.wfNodeSet.tmpShowEventExecSort);
    }
    const fLoadNodeEventExecSort = (curNodeId) => {
      // 只有连接线(polyline)才读取已保存的优先级，其他元素类型一律显示默认值(防止历史脏数据回显)
      let tmpCurNodeEventExecSort = ''
      if (stateData.wfNodeSet.nodeType === 'polyline') {
        tmpCurNodeEventExecSort = stateData.wfNodeSet.nodeEventExecSort.get(curNodeId)
      }
      if (!tmpCurNodeEventExecSort) {
        stateData.wfNodeSet.tmpShowEventExecSort = 9
      } else {
        stateData.wfNodeSet.tmpShowEventExecSort = tmpCurNodeEventExecSort
      }
    }
    //1.2 保存延时节点(custom-timer)设置的延时分钟数
    const fSaveNodeDelayMinutes = (curNodeId) => {
      // 只有延时节点(custom-timer)才保存延时分钟数，其他元素类型不保存
      if (stateData.wfNodeSet.nodeType !== 'custom-timer') {
        return
      }
      stateData.wfNodeSet.nodeDelayMinutes.set(curNodeId, stateData.wfNodeSet.tmpDelayMinutes);
    }
    const fLoadNodeDelayMinutes = (curNodeId) => {
      // 只有延时节点(custom-timer)才读取已保存的延时分钟数，其他元素类型一律显示默认值(防止历史脏数据回显)
      let tmpCurNodeDelayMinutes = ''
      if (stateData.wfNodeSet.nodeType === 'custom-timer') {
        tmpCurNodeDelayMinutes = stateData.wfNodeSet.nodeDelayMinutes.get(curNodeId)
      }
      if (!tmpCurNodeDelayMinutes) {
        stateData.wfNodeSet.tmpDelayMinutes = 1
      } else {
        stateData.wfNodeSet.tmpDelayMinutes = tmpCurNodeDelayMinutes
      }
    }
    //2. 保存节点事件配置
    const fSaveNodeEvent = (curNodeId) => {
      fSaveNodeEventExecSort(curNodeId)
      fSaveNodeDelayMinutes(curNodeId)
      // 使用深拷贝来保存事件配置，避免引用共享问题
      const deepCopyActionEvent = JSON.parse(JSON.stringify(stateData.wfNodeSet.actionEvent));
      stateData.wfNodeSet.nodeEventSet.set(curNodeId, deepCopyActionEvent);
      // 3. 保存节点按钮权限配置
      fSaveNodeButtonCtrl(curNodeId)
    }
    // 3. 保存节点按钮权限配置：以当前元素id为key，深拷贝buttonCtrl模板值后存入buttonAuthSet
    const fSaveNodeButtonCtrl = (curNodeId) => {
      // 使用深拷贝来保存按钮权限配置，避免引用共享问题
      const deepCopyButtonCtrl = JSON.parse(JSON.stringify(stateData.wfNodeSet.buttonCtrl));
      stateData.wfNodeSet.buttonAuthSet.set(curNodeId, deepCopyButtonCtrl);
    }
    // 节点事件加载
    const fLoadNodeEvent = (curNodeId) => {
      fLoadNodeEventExecSort(curNodeId)
      fLoadNodeDelayMinutes(curNodeId)
      let tmpCurNodeEvent = stateData.wfNodeSet.nodeEventSet.get(curNodeId)
      if (!tmpCurNodeEvent) {
        // 当前元素没有保存过事件配置时，必须完整重置所有事件项(isActive、sqlCode、jsCode、eleId)
        // 否则上一个选中元素的事件配置会残留在 actionEvent 中，切换元素后被 watch 自动保存，污染当前元素的事件配置
        for (let index in stateData.wfNodeSet.actionEvent) {
          stateData.wfNodeSet.actionEvent[index].isActive = false
          stateData.wfNodeSet.actionEvent[index].sqlCode = ''
          stateData.wfNodeSet.actionEvent[index].jsCode = ''
          stateData.wfNodeSet.actionEvent[index].eleId = ''
        }
      } else {
        // stateData.wfNodeSet.actionEvent = stateData.wfNodeSet.nodeEventSet.get(curNodeId)
        // 合并事件：遍历默认事件，用当前节点事件覆盖匹配的type
        for (let defaultEvent of stateData.wfNodeSet.actionEvent) {
          let matchedEvent = tmpCurNodeEvent.find(e => e.type === defaultEvent.type)
          if (matchedEvent) {
            // 白名单拷贝(F20)：只接受小写规范键，剔除数据库历史遗留的大写 EleId 等脏键
            // (早期设计器版本写入的旧数据)，防止旧键经模板 Object.assign 透传、随新元素保存继续扩散；
            // type 是匹配键(同值)、action 是模板固定文案，保持模板原值不覆盖，
            // eleId 缺失时规范化为 ''，与模板默认状态保持一致
            const { isActive, jsCode, sqlCode, eleId } = matchedEvent
            Object.assign(defaultEvent, { isActive, jsCode, sqlCode, eleId: eleId ?? '' })
          } else {
            // 已保存配置中不存在的事件类型，同样需要重置，避免残留上一个元素的同类型事件配置
            defaultEvent.isActive = false
            defaultEvent.sqlCode = ''
            defaultEvent.jsCode = ''
            defaultEvent.eleId = ''
          }
        }
      }
      // 加载节点按钮权限配置参数
      fLoadNodeButtonCtrl(curNodeId)
    }
    // 节点按钮权限配置加载：从buttonAuthSet中根据当前元素id读取配置，回显到buttonCtrl模板
    const fLoadNodeButtonCtrl = (curNodeId) => {
      let tmpCurNodeButtonCtrl = stateData.wfNodeSet.buttonAuthSet.get(curNodeId)
      if (!tmpCurNodeButtonCtrl) {
        // 当前元素没有保存过按钮权限配置时，必须完整重置所有按钮项为显示
        // 否则上一个选中元素的按钮权限配置会残留在 buttonCtrl 中，切换元素后被 watch 自动保存，污染当前元素的按钮权限配置
        for (let index in stateData.wfNodeSet.buttonCtrl) {
          stateData.wfNodeSet.buttonCtrl[index].isShow = true
        }
      } else {
        // 合并按钮权限：遍历默认按钮模板，用当前节点按钮权限覆盖匹配的type
        for (let defaultBtn of stateData.wfNodeSet.buttonCtrl) {
          let matchedBtn = tmpCurNodeButtonCtrl.find(b => b.type === defaultBtn.type)
          if (matchedBtn) {
            defaultBtn.isShow = matchedBtn.isShow
          } else {
            // 已保存配置中不存在的按钮类型，同样需要重置，避免残留上一个元素的同类型按钮权限配置
            defaultBtn.isShow = true
          }
        }
      }
    }

    /**
     * 解析LogicFlow图形数据，填充节点的前后连接线和节点信息
     * @param {Object} graphData - LogicFlow图形数据，包含nodes和edges
     * @returns {Object} 处理后的图形数据
     */
    const parseLogicFlowData = (graphData) => {
      const { nodes = [], edges = [] } = graphData;

      // 创建节点映射，方便快速查找
      const nodeMap = new Map();
      nodes.forEach(node => {
        nodeMap.set(node.id, node);
      });

      // 初始化每个节点的连接信息
      nodes.forEach(node => {
        if (!node.properties) {
          node.properties = {};
        }
        node.properties.linesPre = [];
        node.properties.linesNext = [];
        node.properties.nodesPre = [];
        node.properties.nodesNext = [];
      });

      // 遍历所有边，填充连接信息
      edges.forEach(edge => {
        const { id: edgeId, sourceNodeId, targetNodeId, type } = edge;

        const sourceNode = nodeMap.get(sourceNodeId);
        const targetNode = nodeMap.get(targetNodeId);

        if (!sourceNode || !targetNode) {
          console.warn(`边 ${edgeId} 引用了不存在的节点`);
          return;
        }

        // 填充源节点的后续信息
        sourceNode.properties.linesNext.push(type + edgeId);
        sourceNode.properties.nodesNext.push({
          nodeId: targetNodeId,
          nodeType: targetNode.type,
          nodeName: targetNode.text ? (targetNode.text.value || '') : '',
        });

        // 填充目标节点的前置信息
        targetNode.properties.linesPre.push(type + edgeId);
        targetNode.properties.nodesPre.push({
          nodeId: sourceNodeId,
          nodeType: sourceNode.type
        });
      });

      return graphData;
    }


    // 清理已删除元素在节点配置 Map 中的残留数据
    // 画布上已经删除的节点/连线，其配置信息(nodeViewSet 等 Map)不会被自动删除
    // 保存时必须以画布实时数据为准，只保留仍然存在的元素对应的配置
    // typePrefix：限定配置只对特定元素类型生效，类型不匹配的残留数据(含历史脏数据)一并清理
    const fCleanDeletedNodeSet = (graphData) => {
      const validKeys = new Set()
      graphData.nodes.forEach(node => validKeys.add(node.type + node.id))
      graphData.edges.forEach(edge => validKeys.add(edge.type + edge.id))

      const cleanMap = (map, typePrefix = '') => {
        for (const key of map.keys()) {
          if (!validKeys.has(key) || (typePrefix !== '' && !key.startsWith(typePrefix))) {
            map.delete(key)
          }
        }
      }
      cleanMap(stateData.wfNodeSet.nodeViewSet)
      // 审批人(参与人)：只针对流程节点(custom-*)，连接线(polyline)不设置任何审批人，防御性剔除
      cleanMap(stateData.wfNodeSet.nodeJoinUsersSet, 'custom-')
      // 提交事件优先级：只保留连接线(polyline)的配置
      cleanMap(stateData.wfNodeSet.nodeEventExecSort, 'polyline')
      // 延时分钟数：只保留延时节点(custom-timer)的配置
      cleanMap(stateData.wfNodeSet.nodeDelayMinutes, 'custom-timer')
      cleanMap(stateData.wfNodeSet.nodeEventSet)
      // 按钮权限配置：以画布实时元素为准，剔除已删除元素的残留配置
      cleanMap(stateData.wfNodeSet.buttonAuthSet)
    }

    // 保存工作流
    const fWfDesignSaveCallback = () => {
      if (wfRef && wfRef.getGraphData()) {
        let tmpFLogicFlowData = parseLogicFlowData(wfRef.getGraphData())
        // 清理已删除元素的配置残留，避免保存的数据中包含界面已删除的元素
        fCleanDeletedNodeSet(tmpFLogicFlowData)
        // console.log("更加完善的logicFlow数据：", tmpFLogicFlowData)
        // 保存工作流-图形设计信息
        const wfGraphDataForSave = JSON.stringify(tmpFLogicFlowData)
        // window.localStorage.setItem("wf-graph", wfGraphDataForSave);
        // 保存工作流-基本信息
        const wfBaseInfoForSave = JSON.stringify(stateData.wfBaseInfoSet)
        // window.localStorage.setItem("wf-baseinfo", wfBaseInfoForSave);
        // 保存工作流-节点设计信息
        let tmpWfNodeSet = {
          wfNodeSet: {
            ...stateData.wfNodeSet,
            nodeViewSet: Array.from(stateData.wfNodeSet.nodeViewSet.entries()),
            nodeJoinUsersSet: Array.from(stateData.wfNodeSet.nodeJoinUsersSet.entries()),
            nodeEventExecSort: Array.from(stateData.wfNodeSet.nodeEventExecSort.entries()),
            nodeDelayMinutes: Array.from(stateData.wfNodeSet.nodeDelayMinutes.entries()),
            nodeEventSet: Array.from(stateData.wfNodeSet.nodeEventSet.entries()),
            buttonAuthSet: Array.from(stateData.wfNodeSet.buttonAuthSet.entries())
          }
        };
        // 保存到localStorage
        const wfNodeSetForSave = JSON.stringify(tmpWfNodeSet)
        // window.localStorage.setItem("wf-node-set", wfNodeSetForSave);

        const sendWfDesignData = {
          id: stateData.wfBaseInfoSet.id,
          wf_no: stateData.wfBaseInfoSet.wfNo,
          wf_name: stateData.wfBaseInfoSet.wfName,
          wf_version: stateData.wfBaseInfoSet.wfVersion,
          page_name: stateData.wfBaseInfoSet.pageName,
          page_code: stateData.wfBaseInfoSet.pageCode,
          status: stateData.wfBaseInfoSet.status,
          remark: stateData.wfBaseInfoSet.wfRemark,
          fk_add_user_id: stateData.wfBaseInfoSet.fkAddUserId,
          is_update_executing_wf_tpl: stateData.wfBaseInfoSet.isUpdateExecutingWfTpl ? 1 : 0,
          wf_graph: wfGraphDataForSave,
          wf_nodeset: wfNodeSetForSave,
        }

        // 调用编辑接口 - 提交至后台的数据：

        if (propWfDesign.value.curdFormData.action === 'wf_update') {
          edit(sendWfDesignData).then(res => {
            // console.log("编辑工作流-接口返回数据：", res.data)
            if (res.data.code === 200) {
              context.emit('fSearchCallBack')
              commonFunc.Curd.SuccessTips("修改 - 工作流模板 - 保存成功")
            }
          }).catch(errResp => {
            commonFunc.Curd.FailTips(errResp)
          })
        } else if (propWfDesign.value.curdFormData.action === 'wf_insert') {
          create(sendWfDesignData).then(res => {
            // console.log("编辑工作流-接口返回数据：", res.data)
            if (res.data.code === 200) {
              context.emit('fSearchCallBack')
              commonFunc.Curd.SuccessTips("新增 - 工作流模板 - 保存成功")
            }
          }).catch(errResp => {
            commonFunc.Curd.FailTips(errResp)
          })
        }


      } else {
        console.error("wfRef 为空,请检查全局变量是否被正确赋值")
      }
    }
    // 抽屉界面相关的操作
    const fClose = (done) => {
      // 关闭按钮销毁变量
      stateData.wfNodeSet.nodeType = ''
      stateData.wfNodeSet.curSelectedNodeId = ''
      stateData.wfNodeSet.isLineFromDiverge = false
      stateData.wfNodeSet.excludeUsers = []
      stateData.wfNodeSet.curNodeViewSet = {}
      stateData.wfNodeSet.curNodeViewSetArray = []
      // 清空所有节点的全量配置 Map，避免本次流程的节点配置残留、污染下一次打开的流程
      stateData.wfNodeSet.nodeViewSet = new Map()
      stateData.wfNodeSet.nodeJoinUsersSet = new Map()
      stateData.wfNodeSet.nodeEventExecSort = new Map()
      stateData.wfNodeSet.nodeDelayMinutes = new Map()
      stateData.wfNodeSet.nodeEventSet = new Map()
      stateData.wfNodeSet.buttonAuthSet = new Map()
      commonFunc.objInit(propWfDesign.value)
      done()
    }
    const fJsonStringClean = (jsonString) => {
      if (jsonString === '') return ''
      jsonString = jsonString.replace(/\\t/g, ' ');
      // // 5. 移除多余的空格（保留必要的空格）
      jsonString = jsonString.replace(/\\s+/g, ' ');
      // console.log("json解析后：",JSON.parse(jsonString))
      return jsonString
    }



    let wfInitialized = false

    const initLogicFlow = () => {
      if (wfInitialized) {
        return
      }

      // 初始化事件函数
      const wf = new LogicFlow({
        container: wfContainer.value,
        grid: {
          size: 12,
          visible: true,
          type: 'mesh',
          config: {
            color: '#dadfea',
            thickness: 1,
          },
        },
        plugins: [Control, Menu, DndPanel],
        themeMode: 'radius', // 设置圆角主题
        edgeCreateOnDrag: false,
        // 3. 核心配置：禁用 画布内移动已有节点 时的自动连线
        edgeCreateOnClick: false,
        nodeTextDraggable: true, // 允许节点文本可以拖动
        edgeTextDraggable: true, // 允许连线文本可以拖动
        // 开启网格吸附：拖动节点时坐标自动对齐到 grid.size (12px) 的整数倍，
        // 同尺寸节点 x 坐标一致即垂直对齐，连线不会产生折痕
        snapToGrid: true,
        // 对齐参考线的容差（默认 1px），调大后节点接近对齐位置时更易显示参考线
        snaplineEpsilon: 5,
        adjustEdge: true,
        // 允许拖动已有连接线的起点/终点，实现不删除连线的情况下重新指向新节点
        // 拖动后边的 id 不变，保存在 nodeEventSet 等 Map 中的事件配置不会丢失
        adjustEdgeStartAndEnd: true,
        keyboard: {
          enabled: true,
          shortcuts: [
            {
              // 增加 delete键 删除功能
              keys: ["delete"],
              callback: () => {
                const elements = wf.getSelectElements(true);
                wf.clearSelectElements();
                elements.edges.forEach((edge) => wf.deleteEdge(edge.id));
                elements.nodes.forEach((node) => wf.deleteNode(node.id));
              },
            },
          ],
        },
      })

      // 设置主题
      wf.setTheme({
        // 矩形节点样式
        rect: {
          fill: "#FFFFFF",
          stroke: "#535353",
          strokeWidth: 1,
        },
        // 圆形节点样式
        circle: {
          fill: "#FFFFFF",
          stroke: "#535353",
          strokeWidth: 1,
        },
        // 菱形节点样式
        diamond: {
          fill: "#FFFFFF",
          stroke: "#535353",
          strokeWidth: 1,
        },

        // 基础连线样式
        baseEdge: {
          stroke: "#535353",
          strokeWidth: 1,
        },
        // 对齐线样式
        snapline: {
          stroke: '#525253', // 对齐线颜色
          strokeWidth: 1, // 对齐线宽度
        },
        // 节点选中样式
        // 注意：默认主题中 outline 的 strokeWidth 为 0(不显示)，必须显式覆盖为大于 0 的值
        outline: {
          fill: "transparent",
          stroke: "#167de8",
          strokeWidth: 1,
          strokeDasharray: "10,5",
          hover: {
            stroke: "#167de8",
          },
        },
        // 连线选中样式(LogicFlow 2.x 中边的选中外框使用独立的 edgeOutline 主题)
        edgeOutline: {
          fill: "transparent",
          stroke: "#167de8",
          strokeWidth: 1,
          strokeDasharray: "10,5",
          hover: {
            stroke: "#167de8",
          },
        },
      })

      wf.on('node:click,edge:click', (data) => {
        console.log("节点、连线点击事件：", data)
        // 根据节点类型，可以自定设置属性
        // data.data.properties.startAtTime = '2025-07-08 00:00:00'
        // data.data.properties.startAfterSecond = '3600'
        // console.log("当前节点ID：", data.data.id, "节点是否选中：", data.isSelected)

        // 标记开始加载数据，避免watch触发保存
        stateData.isLoadingNodeData = true

        stateData.wfNodeSet.nodeType = data.data.type
        stateData.wfNodeSet.curSelectedNodeId = data.data.id
        // 判断当前选中的连线是否由分支节点(custom-diverge)分叉产生
        // 分支后的连线不允许设置事件表达式，避免表达式出错后没有审批人继续处理
        let isLineFromDiverge = false
        if (data.data.type === 'polyline' && data.data.sourceNodeId) {
          const sourceNodeModel = wf.getNodeModelById(data.data.sourceNodeId)
          isLineFromDiverge = sourceNodeModel?.type === 'custom-diverge'
        }
        stateData.wfNodeSet.isLineFromDiverge = isLineFromDiverge
        //console.log("节点nodeType：", stateData.wfNodeSet.nodeType, " 节点ID：", stateData.wfNodeSet.curSelectedNodeId, "wfBaseInfoSet.pageCode:", stateData.wfBaseInfoSet.pageCode)
        if (!stateData.wfBaseInfoSet.pageCode) {
          // alert("请在右侧基本信息页签绑定表单页面")
          commonFunc.Curd.FailTips("请在右侧基本信息页签绑定表单页面")
        } else {
          if (!(stateData.wfNodeSet.nodeType === 'polyline')) {
            // 非连线被单击(节点) - 保存 js 事件即可
            // 节点点击事件：
            // 1. 加载节点可视化、只读性配置参数
            fLoadCurNodeViewSet(stateData.wfNodeSet.nodeType + data.data.id, stateData.wfBaseInfoSet.pageCode)
            // 2. 加载节点审批人配置参数
            fLoadNodeApproveUsers(stateData.wfNodeSet.nodeType + data.data.id)
          } else {
            // 连线不设置审批人：清空审批人状态，避免上一个审批节点的数据残留显示
            fResetNodeApproveUsers()
          }
          // 3. 加载节点事件配置参数
          fLoadNodeEvent(stateData.wfNodeSet.nodeType + data.data.id)
        }

        // 数据加载完成后，重置标志位
        nextTick(() => {
          stateData.isLoadingNodeData = false
        })
      })

      // 注册节点事件-鼠标离开，方便保存节点设置的参数 ,node:mouseenter,edge:mouseenter,
      // wf.on('node:mouseleave,edge:mouseleave', (data) => {
      //   console.log("鼠标离开事件 - 节点ID：", data.data.id, "节点类型：", data.data.type, " data.data：", data)
      //   // 鼠标离开的节点id == 点击时记录的节点id，才保存，否则不保存(会覆盖之前的设置)
      //   if (stateData.wfNodeSet.curSelectedNodeId === data.data.id) {
      //     // 鼠标离开事件：
      //     stateData.wfNodeSet.nodeType = data.data.type
      //     // 以下情况需要保存节点相关的全量信息：
      //     //1.审批节点： custom-approve
      //     //2.开始节点： custom-start
      //     //3.结束节点： custom-stop
      //     if ((data.data.type === 'custom-approve' || data.data.type === 'custom-start' || data.data.type === 'custom-stop')) {
      //       //1.保存节点审批人配置参数
      //       fSaveCurNodeViewSet(stateData.wfNodeSet.nodeType + data.data.id)
      //       //2.保存节点审批人配置参数
      //       fSaveNodeApproveUsers(stateData.wfNodeSet.nodeType + data.data.id)
      //     }
      //     // 3. 其他类型的节点保存相关事件即可(主要是js等事件表达式)
      //     // 例如：polyline（连线）  、custom-timer（定时节点）、custom-diverge（分支）、custom-merge(合并)
      //     fSaveNodeEvent(stateData.wfNodeSet.nodeType + data.data.id)
      //   }
      // })

      // 注册自定义组件
      wf.register(CustomStart)
      wf.register(CustomStop)
      wf.register(CustomApprove)
      wf.register(CustomDiverge)
      wf.register(CustomMerge)
      wf.register(CustomText)
      wf.register(CustomTimer)
      wf.register(CustomPolyline)

      // 从本地缓存中恢复数据
      // let wfGraphData = window.localStorage.getItem("wf-graph")

      // 切换到位属性变量获取
      let wfGraphData = ''
      if (propWfDesign.value.curdFormData.action === 'wf_update') {
        wfGraphData = fJsonStringClean(propWfDesign.value.curdFormData.wfGraph)
      }
      // console.log("还原wfGraphData:", wfGraphData)
      if (wfGraphData) {
        wf.render(JSON.parse(wfGraphData)) // 数据渲染
        stateData.wfBaseInfoSet = propWfDesign.value.curdFormData.wfBaseInfoSet
        // 修复bug：整体替换后 prop 对象上没有 pageLoad 属性，导致首次点击审批图标时报
        // "stateData.wfBaseInfoSet.pageLoad is not a function"
        // 因此替换后必须立即根据已绑定的页面编码重新初始化页面加载函数
        stateData.wfBaseInfoSet.pageLoad = (WfApproveDataState.defineApproveFormPages.find(item => item.code === stateData.wfBaseInfoSet.pageCode))?.loadPage
        // let wfNodeSetData = window.localStorage.getItem("wf-node-set")

        let wfNodeSetData = fJsonStringClean(propWfDesign.value.curdFormData.wfNodeSet)
        const parsedData = JSON.parse(wfNodeSetData)
        if (parsedData) {
          // 恢复Map数据
          stateData.wfNodeSet.nodeViewSet = new Map(parsedData.wfNodeSet.nodeViewSet);
          stateData.wfNodeSet.nodeJoinUsersSet = new Map(parsedData.wfNodeSet.nodeJoinUsersSet);
          stateData.wfNodeSet.nodeEventExecSort = new Map(parsedData.wfNodeSet.nodeEventExecSort);
          // 兼容历史数据：早期保存的工作流中没有 nodeDelayMinutes 字段
          stateData.wfNodeSet.nodeDelayMinutes = new Map(parsedData.wfNodeSet.nodeDelayMinutes || []);
          // 恢复事件配置时同步做白名单净化(F20)：剔除数据库历史遗留的大写 EleId 等脏键(早期设计器版本写入)，
          // 只保留小写规范键。这样"打开设计器→重新保存"即可全量净化存量数据，
          // 而不依赖用户逐个点击元素触发 fLoadNodeEvent 的单元素净化
          stateData.wfNodeSet.nodeEventSet = new Map(
            (parsedData.wfNodeSet.nodeEventSet || []).map(([key, events]) => [
              key,
              events.map(item => ({
                type: item.type,
                action: item.action,
                isActive: item.isActive,
                jsCode: item.jsCode,
                sqlCode: item.sqlCode,
                eleId: item.eleId ?? ''
              }))
            ])
          );
          // 兼容历史数据：早期保存的工作流中没有 buttonAuthSet(按钮权限配置)字段
          stateData.wfNodeSet.buttonAuthSet = new Map(parsedData.wfNodeSet.buttonAuthSet || []);
        }
        // console.log("最后输出大变量：", stateData.wfNodeSet)
      } else {
        // 新建流程：清空历史残留的节点配置 Map，避免之前编辑过的流程数据污染新流程
        stateData.wfNodeSet.nodeViewSet = new Map()
        stateData.wfNodeSet.nodeJoinUsersSet = new Map()
        stateData.wfNodeSet.nodeEventExecSort = new Map()
        stateData.wfNodeSet.nodeDelayMinutes = new Map()
        stateData.wfNodeSet.nodeEventSet = new Map()
        stateData.wfNodeSet.buttonAuthSet = new Map()
        wf.render(stateData.renderData) // 数据渲染
      }
      // 将图形移动到画布中央
      wf.translateCenter();

      // 拖拽面板的定义
      wfPanel.set(wf)

      // 最后将wf实例对象赋值给全局变量wfRef
      wfRef = wf
      wfInitialized = true
    }

    watch(() => propWfDesign.value.isShow, (newVal) => {
      if (newVal) {
        nextTick(() => {
          wfInitialized = false // 重置初始化状态，确保每次打开抽屉都会重新初始化
          initLogicFlow()
        })
      }
    })

    // 监听propWfDesign中wfBaseInfoSet的变化，同步到stateData.wfBaseInfoSet
    const updateWfBaseInfoSetFromProps = () => {
      const wfBaseInfoSetFromProps = propWfDesign.value.curdFormData.wfBaseInfoSet
      if (wfBaseInfoSetFromProps) {
        stateData.wfBaseInfoSet.id = wfBaseInfoSetFromProps.id || 0
        stateData.wfBaseInfoSet.wfNo = wfBaseInfoSetFromProps.wfNo || ''
        stateData.wfBaseInfoSet.wfName = wfBaseInfoSetFromProps.wfName || ''
        stateData.wfBaseInfoSet.wfVersion = wfBaseInfoSetFromProps.wfVersion || ''
        stateData.wfBaseInfoSet.wfCreatedTime = wfBaseInfoSetFromProps.wfCreatedTime || ''
        stateData.wfBaseInfoSet.wfUpdatedTime = wfBaseInfoSetFromProps.wfUpdatedTime || ''
        stateData.wfBaseInfoSet.fkAddUserId = wfBaseInfoSetFromProps.fkAddUserId || 0
        stateData.wfBaseInfoSet.fkAddUserName = wfBaseInfoSetFromProps.fkAddUserName || ''
        stateData.wfBaseInfoSet.status = wfBaseInfoSetFromProps.status || 0
        stateData.wfBaseInfoSet.isUpdateExecutingWfTpl = wfBaseInfoSetFromProps.isUpdateExecutingWfTpl || 0
        stateData.wfBaseInfoSet.wfRemark = wfBaseInfoSetFromProps.wfRemark || ''
        stateData.wfBaseInfoSet.pageName = wfBaseInfoSetFromProps.pageName || ''
        stateData.wfBaseInfoSet.pageCode = wfBaseInfoSetFromProps.pageCode || ''
        // 同步数据时根据页面编码同步初始化页面加载函数，保证任何数据同步路径下 pageLoad 均可用
        stateData.wfBaseInfoSet.pageLoad = (WfApproveDataState.defineApproveFormPages.find(item => item.code === stateData.wfBaseInfoSet.pageCode))?.loadPage
      }
      // 更新actionTitle
      stateData.wfBaseInfoSet.actionTitle = (propWfDesign.value.curdFormData.action === 'wf_update') ? '保存' : '新增'
    }

    // 监听wfBaseInfoSet变化
    watch(() => propWfDesign.value.curdFormData.wfBaseInfoSet, () => {
      updateWfBaseInfoSetFromProps()
    }, { deep: true, immediate: true })

    // 监听action变化
    watch(() => propWfDesign.value.curdFormData.action, () => {
      stateData.wfBaseInfoSet.actionTitle = (propWfDesign.value.curdFormData.action === 'wf_update') ? '保存' : '新增'
    })

    // 用于控制是否暂停 watch 监听（保存期间暂停，避免循环触发）
    const pauseWatch = ref(false)

    // 监听页面元素改变、事件设置的改变
    watch(() => stateData.wfNodeSet, (newWfNodeSet) => {
      // 如果正在加载节点数据，不触发保存
      if (stateData.isLoadingNodeData) {
        return
      }
      // 保存期间暂停 watch 响应
      if (pauseWatch.value) {
        return
      }
      if (newWfNodeSet.nodeType !== '' && newWfNodeSet.curSelectedNodeId !== '') {
        fDebounceSaveNodeEvent(newWfNodeSet)
      }
    }, { deep: true, immediate: false })

    // 使用防抖函数处理对象的数据状态变化 - 减少频繁触发的次数
    const fDebounceSaveNodeEvent = debounce((newVal) => {
      const waitSaveNodeArray = ['custom-approve', 'custom-start', 'custom-stop', 'custom-diverge', 'custom-merge', 'custom-timer']
      if (waitSaveNodeArray.includes(newVal.nodeType)) {
        // console.log("审批节点type：", newVal.nodeType )
        // console.log("审批节点Id：",  newVal.curSelectedNodeId)
        pauseWatch.value = true
        //1.保存节点页面可视化配置参数
        fSaveCurNodeViewSet(newVal.nodeType + newVal.curSelectedNodeId)
        //2.保存节点审批人配置参数
        fSaveNodeApproveUsers(newVal.nodeType + newVal.curSelectedNodeId)
        // 恢复 watch 监听（在下一个 tick 中恢复，确保所有同步代码执行完毕）
        nextTick(() => {
          pauseWatch.value = false
        })
      }

      // 3. 其他类型的节点保存相关事件即可(主要是js等事件表达式)
      // 例如：polyline（连线）  、custom-timer（定时节点）、custom-diverge（分支）、custom-merge(合并)
      // 同样需要在保存事件时暂停 watch
      pauseWatch.value = true
      fSaveNodeEvent(newVal.nodeType + newVal.curSelectedNodeId)
      nextTick(() => {
        pauseWatch.value = false
      })

    }, 500)

    return {
      ...toRefs(stateData),
      fTabClick,
      fWfDesignSaveCallback,
      fFormPageChange,
      propWfDesign,
      fClose
    }
  }
}
</script>


<style scoped>
#wf-container {
  display: flex;
  justify-content: center;
  align-items: center;
  margin: 10px 5px;
  width: calc(100% - 10px);
  min-height: 600px;
  height: calc(100% - 20px);
}

.panel-start-icon .lf-dnd-shape {
  width: 20px;
  /* 设置图标宽度 */
  height: 20px;
  /* 设置图标高度 */
  object-fit: cover;
  /* 控制图片缩放方式 */
}
</style>