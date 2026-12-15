<template>
  <div>
    <div style="margin:5px 0;">
      未审批:<span class="approve-color-block" style=" background: #3c3c3c"></span>
      已审批:<span class="approve-color-block" style=" background: #2984fa"></span>
      待审批(当前):<span class="approve-color-block" style=" background: #fa3402ff"></span>
      被退回:<span class="approve-color-block" style=" background: #e3a993"></span>
    </div>
    <div ref="wf-container" id="wf-container" :style="wfContainerStyle" />
  </div>
</template>
<script>
import commonFunc from '@/libs/common_func'
import { nextTick, onMounted, reactive, toRefs, useTemplateRef } from 'vue'
// 修改导入方式，使用命名导入
// import { ProximityConnect } from '@logicflow/extension'
import LogicFlow from "@logicflow/core";
import CustomStart from './custom_start.js'
import CustomStop from './custom_stop.js'
import CustomApprove from './custom_approve.js'
import CustomDiverge from './custom_diverge.js'
import CustomMerge from './custom_merge.js'
import CustomText from './custom_text.js'
import CustomTimer from './custom_timer.js'
import CustomPolyline from './custom_polyline.js'

import '@logicflow/core/dist/index.css';
import '@logicflow/extension/lib/style/index.css'
import '@logicflow/core/es/index.css';
import '@logicflow/extension/es/index.css';
import WfBusinesRenderOperate from './wf_driver_business_graph_class.js'
import { useUserStore } from "@/store/system-setting/user";

export default {
  name: "WfDriverBusinessGraph",
  components: {},
  props: {
    // 流程设计器绑定的表单对象，被每个页面引用以后，相关值是动态的
    propFormPage: Object,
    selectWfNodeDialogCallback: Function
  },
  setup(props, context) {
    const { propFormPage } = toRefs(props)
    let userStore = useUserStore()
    // 创建一个本地的测试数据对象
    let wfContainer = useTemplateRef('wf-container')
    // 定义一个全局变量，接收工作流实例对象
    // 当wf在onMounted 创建以后给全局变量赋值
    let wfRef = {};
    // 创建工作流驱动业务图实例
    let WfDriverBusinessGraph = null;
    const stateData = reactive({
      wfContainerStyle: {
        width: ((commonFunc.GetBrowserWidth() - 100) + 'px'),
        height: (commonFunc.GetBrowserHeight() - 180) + 'px',
      },
      // 后端接口返回的当前审批实例真实轨迹(approve_action_params)：
      // 记录本次流程实例中每个元素的实际动作状态，退回(wfBack)时以此为依据判断实际走过的路径(F21)
      approveActionParams: [],
      // 基本信息配置 -> 所有节点都通用的内容
      wfBaseInfoSet: {
        wfNo: '',
        wfName: '',
        wfApproveIdeas: '',
        wfVersion: 'v1',
        wfCreatedTime: commonFunc.DatetimeFormat(),
        wfUpdatedTime: commonFunc.DatetimeFormat(),
        wfRemark: '',
        // page 为被引用的页面配置参数，方便为组件绑定特定参数
        pageName: '',
        pageCode: '',
        pageLoad: {},
        // propCreateEdit: {},  // 每个表单界面展示的表单对象
      },
      // 审批节点配置->每个节点有属于自己的动态配置参数
      wfNodeSet: {
        //节点、连线设置参数，记录每次操作的参数
        // 格式: {nodeType:'',eleId:'',status:''}
        nodeLineChangeParams: [],

        nodeType: '', // 节点类型：node=审批节点，line = 节点连接线
        // 配置页面的可视性
        curSelectedNodeId: '',  //记录当前选中的节点ID
        wfApproveStepCurrentId: 0, // 后台存储当前审批步骤表的id
        curNodeViewSet: {},  //记录当前节点关于页面可视化设置数组列表
        curNodeViewSetArray: [],  //用于渲染界面数据(属于临时展示性数据)
        nodeViewSet: new Map(),  // 所有节点关于页面可视化、只读性配置全量信息

        //配置审批人参数
        approveMethod: 1,   // 审批方式：1-单人单审，2-多人单审，3-多人并审，4-多人串审
        approveMethodName: '',
        approveUsers: {
          //指定人员, // {"user_name": "1001", "real_name": "test001"},
          setUserList: [],
          //指定岗位(角色)
          setPostList: [],
          //通过sql表达式查询用户(模板sql)
          findUserBySqlExpr: '',
          // 根据模板替换后的sql
          findUserBySqlExprReplaced: ''
        },
        // 审批节点排除人员
        // {"user_name": "1001", "real_name": "test001"},
        excludeUsers: [],
        // 所有节点关于审批人（参与人）配置全量信息
        nodeJoinUsersSet: new Map(),

        // 节点事件配置
        tmpShowEventExecSort: 9, // 当前元素排序，用于相关事件的执行顺序判断，取值范围：[1-9]
        nodeEventExecSort: new Map(),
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
          },
        ],
        nodeEventSet: new Map(),
      },
      renderData: {
        // 节点数据
        nodes: [],
        edges: []
      }
    })

    // 创建工作流操作相关的方法
    const fChangeNodeStatus = (nodeType, eleId, statusCode) => {
      WfDriverBusinessGraph.changeNodeStatus(nodeType, eleId, statusCode);
    }

    // 在tab切换时，渲染工作流图
    const fRenderWfGraph = (wfRenderData) => {
      // 基本信息赋值给变量
      WfDriverBusinessGraph.renderWfGraph(wfRenderData);
    }

    // 重置画布视图：流程图渲染发生在隐藏的tab容器中(容器尺寸为0)，切换到"流程图"tab后
    // 容器才变为可见，此时需要重算画布尺寸并将图形居中，否则图形会显示在可视区外(画面空白，需拖动才能看到)
    const fResetGraphView = async () => {
      // 必须先等DOM更新：tab-change 事件同步触发时，"流程图"tab容器尚未从 display:none 切换为可见，
      // LogicFlow 的 resize() 在容器不可见(offsetParent=null)时会跳过、translateCenter() 会按0尺寸计算，
      // 导致图形被定位到左上角只露出部分内容
      await nextTick()
      if (!wfRef || typeof wfRef.resize !== 'function') {
        return
      }
      const container = wfContainer.value
      if (container && container.offsetWidth > 0 && container.offsetHeight > 0) {
        wfRef.resize(container.offsetWidth, container.offsetHeight)
        wfRef.translateCenter()
      }
    }

    // 流程动作处理
    const fWfAction = async (action = '', nodeId = '', allowBackNodes = []) => {
      await WfDriverBusinessGraph.wfAction(action, nodeId, allowBackNodes);
    }

    // 预执行当前节点绑定的审批动作js事件(仅副作用，不推进流程不提交)：业务表单edit保存前调用
    const fWfPreExecEvents = (action) => {
      WfDriverBusinessGraph.fWfPreExecEvents(action);
    }

    // 获取工作流节点
    const fGetGraphNodes = () => {
      return WfDriverBusinessGraph.getGraphNodes();
    }

    // 弹窗-被选中的流程节点-回调处理
    const fWfNodeSelectedCallback = (selectedNodes) => {
      WfDriverBusinessGraph.wfNodeSelectedCallback(selectedNodes);
    }

    onMounted(() => {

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
        // plugins: [ProximityConnect],
        themeMode: 'radius', // 设置圆角主题
        isSilentMode: true, // 仅浏览不可编辑
        adjustEdge: false, // 禁止调整边
        adjustNode: false, // 禁止调整节点（包括文本编辑）
        nodeTextEdit: false, // 允许节点文本编辑
        edgeTextEdit: false, // 允许边文本编辑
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
        outline: {
          fill: "transparent",
          stroke: "#005ee8",
          strokeDasharray: "10,5",
          hover: {
            stroke: "#005ee8",
          },
        },
      })

      // 注册自定义组件
      wf.register(CustomStart)
      wf.register(CustomStop)
      wf.register(CustomApprove)
      wf.register(CustomDiverge)
      wf.register(CustomMerge)
      wf.register(CustomText)
      wf.register(CustomTimer)
      wf.register(CustomPolyline)

      // 最后将wf实例对象赋值给全局变量wfRef
      wfRef = wf

      // 初始化工作流驱动业务图实例
      WfDriverBusinessGraph = new WfBusinesRenderOperate({
        stateData,
        wfRef,
        propFormPage,
        selectWfNodeDialogCallback: props.selectWfNodeDialogCallback,
        curLoginUserInfo: userStore.getUserInfo,
      });
    })

    return {
      ...toRefs(stateData),
      fChangeNodeStatus,
      fRenderWfGraph,
      fResetGraphView,
      fWfAction,
      fWfPreExecEvents,
      fGetGraphNodes,
      fWfNodeSelectedCallback
    }
  }
}
</script>


<style scoped>
#wf-container {
  display: block;
  margin: 0 auto;
}

.panel-start-icon .lf-dnd-shape {
  /* 设置图标宽度 */
  width: 20px;
  /* 设置图标高度 */
  height: 20px;
  /* 控制图片缩放方式 */
  object-fit: cover;
}

.approve-color-block {
  margin: 4px 40px 6px 4px;
  display: inline-block;
  width: 20px;
  height: 18px;
  vertical-align: middle;
  border-radius: 2px;
}
</style>