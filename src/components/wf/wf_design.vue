<template>
  <Split :splitRatio="70">
    <template #left>
      <div ref="wf-container" id="wf-container" />
    </template>

    <template #right>
      <div>
        <el-tabs v-model="activeTabName" class="demo-tabs" @tab-click="fTabClick">
          <el-tab-pane label="基本信息" name="first">
            <WfDesignBaseInfoSet :propWfBaseInfoSet="wfBaseInfoSet" @fWfDesignSaveCallback="fWfDesignSaveCallback" />
          </el-tab-pane>

          <el-tab-pane label="页面属性设置" name="second">
            <WfDesignFormPageSet :propWfNodeSet="wfNodeSet" />
          </el-tab-pane>
          <el-tab-pane label="参与人设置" name="third">
            <WfDesignJoinUsersSet :propWfNodeSet="wfNodeSet" />
          </el-tab-pane>
          <el-tab-pane label="事件设置" name="fourth">
            <WfDesignEventSet :propWfNodeSet="wfNodeSet" />
          </el-tab-pane>
        </el-tabs>
      </div>
    </template>
  </Split>
</template>
<script>
import Split from '@/components/common/split.vue'
import commonFunc from '@/libs/common_func'
import { reactive, toRefs, onMounted, useTemplateRef } from 'vue'
// 修改导入方式，使用命名导入
import LogicFlow from "@logicflow/core";
import { Control, Menu, DndPanel, ProximityConnect } from '@logicflow/extension'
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

// 导入需要被审批的

// 业务配置
import WfApproveDataState from './wf_busyness_data.js'

export default {
  name: "WfDesign",
  components: {
    Split,
    WfDesignBaseInfoSet,
    WfDesignJoinUsersSet,
    WfDesignFormPageSet,
    WfDesignEventSet,
    // CreatedEdit
  },
  props: {
    // 流程设计器绑定的表单对象，被每个页面引用以后，相关值是动态的
    propFormPage: Object,
  },
  setup(props, context) {
    const { propFormPage } = toRefs(props)

    // 创建一个本地的测试数据对象
    const testFormData = reactive({
      value: null
    })

    let wfContainer = useTemplateRef('wf-container')
    // 定义一个全局变量，接收工作流实例对象
    // 当wf在onMounted 创建以后给全局变量赋值
    let wfRef = {};

    const stateData = reactive({
      activeTabName: 'first',
      // 基本信息配置 -> 所有节点都通用的内容
      wfBaseInfoSet: {
        wfNo: 'wf-2025-001',
        wfName: 'wf-测试工作流',
        wfVersion: 'v1',
        wfCreatedTime: commonFunc.DatetimeFormat(),
        wfUpdatedTime: commonFunc.DatetimeFormat(),
        wfRemark: '开发调试中...',
        // page 为被引用的页面配置参数，方便为组件绑定特定参数
        pageName: '',
        pageCode: '',
        pageLoad: {},
        // propCreateEdit: {},  // 每个表单界面展示的表单对象
      },
      // 审批节点配置->每个节点有属于自己的动态配置参数
      wfNodeSet: {
        nodeType: '', // 节点类型：node=审批节点，line = 节点连接线
        // 配置页面的可视性
        curSelectedNodeId: '',  //记录当前选中的节点ID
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
          //通过sql表达式查询用户
          findUserBySqlExpr: '',
        },
        // 审批节点排除人员
        // {"user_name": "1001", "real_name": "test001"},
        excludeUsers: [],
        // 所有节点关于审批人（参与人）配置全量信息
        nodeJoinUsersSet: new Map(),

        // 节点事件配置
        tempShowEventJsExpr: '', // 临时展示js事件表达式，用于在事件设置弹窗中展示
        tempShowEventSqlExpr: '', // 临时展示sql事件表达式，用于在事件设置弹窗中展示
        actionEvent: [
          {
            "type": "wfBack", "action": "退回", isActive: 1, jsCode: '', sqlCode: '', fEvent: null // 动态生成的函数
          },
          {
            "type": "wfSave", "action": "保存", isActive: 1, jsCode: '', sqlCode: '', fEvent: null
          },
          {
            "type": "wfBeforeNext", "action": "加签(前置)", isActive: 0, jsCode: '', sqlCode: '', fEvent: null
          },
          {
            "type": "wfNext", "action": "提交", isActive: 1, jsCode: '', sqlCode: '', fEvent: null
          },
          {
            "type": "wfNextAfter", "action": "加签(后置)", isActive: 0, jsCode: '', sqlCode: '', fEvent: null
          }
        ],
        // jsCode 示例代码
        // console.log("执行保存操作");
        // propFormPage.updated_at = new Date().toLocaleString();
        // 设置状态为已保存
        // propFormPage.status = 1;
        nodeEventSet: new Map(),
      },
      renderData: {
        // 节点数据
        nodes: [
          // 节点数据属性：节点1
          // {
          //   id: 'node_id_1',
          //   type: 'rect',
          //   x: 50,
          //   y: 50,
          //   text: {x: 50, y: 50, value: '节点1'}, // 节点文本
          //   properties: {
          //     width: 80,
          //     height: 80,
          //     style: {
          //       stroke: 'blue',
          //     },
          //     isPass: 'true', //例如：在审批流场景，我们定义某个节点，这个节点通过了，节点为绿色，不通过节点为红色。
          //   },
          // },
          // // 节点2
          // {
          //   id: 'node_id_2',
          //   type: 'circle',
          //   x: 200,
          //   y: 300,
          //   text: {x: 300, y: 300, value: '节点2'},
          //   properties: {},
          // },
        ],
        edges: [
          // 边数据属性
          // {
          //   id: 'edge_id',
          //   type: 'polyline',
          //   sourceNodeId: 'node_id_1',
          //   targetNodeId: 'node_id_2',
          //   text: {x: 139, y: 200, value: '连线'}, // 连线文本
          //   properties: {},
          // },
        ]

      }
    })

    // 替换SQL语句中的变量为真实值。， 注意：在工作流设计阶段不替换，仅在工作流运行时替换。
    const fReplaceSqlVariables = (sqlExpr) => {
      // 优先使用 propFormPage.value，如果为空则使用测试数据
      const formData = propFormPage.value || testFormData.value;
      if (!sqlExpr || !formData) {
        return sqlExpr;
      }

      // 第一步：处理已经被引号包围的变量（如 '${propFormPage.cn_name}' 或 "${propFormPage.cn_name}"）
      let result = sqlExpr;

      // 处理单引号包围的变量
      result = result.replace(/'(\$\{propFormPage\.value\.(\w+)\})'/g, (match, fullVar, fieldName) => {
        const fieldValue = formData[fieldName];
        if (fieldValue === null || fieldValue === undefined) {
          return 'NULL';
        }
        return `'${String(fieldValue).replace(/'/g, "''")}'`; // 转义单引号
      });

      // 处理双引号包围的变量
      result = result.replace(/"(\$\{propFormPage\.value\.(\w+)\})"/g, (match, fullVar, fieldName) => {
        const fieldValue = formData[fieldName];
        if (fieldValue === null || fieldValue === undefined) {
          return 'NULL';
        }
        return `'${String(fieldValue).replace(/'/g, "''")}'`; // 转义单引号，统一使用单引号
      });

      // 第二步：处理没有被引号包围的变量
      result = result.replace(/\$\{propFormPage\.value\.(\w+)\}/g, (match, fieldName) => {
        const fieldValue = formData[fieldName];

        // 根据字段值的类型进行适当的转义处理
        if (fieldValue === null || fieldValue === undefined) {
          return 'NULL';
        } else if (typeof fieldValue === 'string') {
          // 字符串类型需要加引号
          return `'${fieldValue.replace(/'/g, "''")}'`; // 转义单引号
        } else if (typeof fieldValue === 'number') {
          // 数字类型直接返回
          return fieldValue.toString();
        } else if (typeof fieldValue === 'boolean') {
          // 布尔类型转换为数字
          return fieldValue ? '1' : '0';
        } else {
          // 其他类型转换为字符串并加引号
          return `'${String(fieldValue).replace(/'/g, "''")}'`;
        }
      });

      return result;
    }

    const fTabClick = (tab, event) => {
      console.log("tab被点击事件-tab：", tab.index)
      // 如果tabs点击页签2，则需要重新根据组件加载相关的流程配置变量。
      // if (tab.index === 1) {

      // }
    }

    // ↓↓↓ ##** 节点相关的页面可视化、只读性数据状态控制 **##   ↓↓↓
    // 根据当前节点ID加载可视化、只读性配置信息
    const fLoadCurNodeViewSet = (curNodeId, pageCode) => {
      // console.log(curNodeId, pageCode)
      if (curNodeId !== "" && pageCode !== "") {
        // 变量没有数据，就从关联表单加载默认配置
        stateData.wfNodeSet.curNodeViewSet = stateData.wfNodeSet.nodeViewSet.get(curNodeId)
        if (!stateData.wfNodeSet.curNodeViewSet) {
          // console.log("无值 - curNodeViewSet", stateData.wfNodeSet.curNodeViewSet)
          stateData.wfBaseInfoSet.pageLoad = ((WfApproveDataState.defineApproveFormPages.find(item => item.code === pageCode)))?.loadPage
          stateData.wfBaseInfoSet.pageLoad().then((module) => {
            stateData.wfNodeSet.curNodeViewSet = module.default.setup?.()?.formFieldsConfigForWF?.value
            // 将当前节点的可视化配置信息转换为数组形式，用于渲染界面数据(属于临时展示性数据)
            // console.log("节点ID信息不存在")
            fCurNodeViewObjToArray(stateData.wfNodeSet.curNodeViewSet)
          })
        } else {
          // console.log("有值 - curNodeViewSet", stateData.wfNodeSet.curNodeViewSet)
          // 变量有数据，就从变量获取对象 - 转为数组形式，可以渲染到界面
          // console.log("节点ID信息已经存在")
          // 将当前节点的可视化配置信息转换为数组形式，用于渲染界面数据(属于临时展示性数据)
          fCurNodeViewObjToArray(stateData.wfNodeSet.curNodeViewSet)
        }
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
    }
    // 设置静态测试值
    const fSetTestData = () => {
      // propFormPage.value={id:4,  cn_name: "查询"}    // 属性变量具有单向性，不能直接整个对象赋值
      testFormData.value = {
        id: 4,
        created_at: "2021-01-28 09:45:50",
        updated_at: "2022-06-03 17:58:54",
        cn_name: "查询",
        en_name: "select",
        allow_method: "GET",
        color: "#409eff",
        status: 1,
        remark: "primary"
      }
    }

    //  js 事件处理逻辑
    // ↓↓↓  动态执行JS代码的函数   ↓↓↓
    const fExecuteJsCode = (jsCode, contextVars) => {
      try {
        // 创建参数名称数组
        const paramNames = Object.keys(contextVars);
        const paramValues = Object.values(contextVars);

        // 使用 Function 构造函数创建函数
        const func = new Function(...paramNames, `
                try {
                    ${jsCode}
                    return { success: true, message: "执行成功" };
                } catch(error) {
                    console.error("JS代码执行错误:", error);
                    return { success: false, message: error.message };
                }
            `);

        // 执行函数
        return func(...paramValues);
      } catch (error) {
        console.error("JS代码编译或执行失败:", error);
        return { success: false, message: error.message };
      }
    }
    // 为事件生成执行函数
    const fGenerateEventFunction = (jsCode) => {
      return () => {
        // 创建安全的执行上下文
        const context = {
          propFormPage: propFormPage.value || testFormData.value,
          testFormData: testFormData.value,
          stateData: stateData,
          // 安全的全局对象
          console: console,
          Date: Date,
          Math: Math,
          JSON: JSON,
          // 可以按需添加更多安全的全局对象
        };

        const result = fExecuteJsCode(jsCode, context);
        if (!result.success) {
          commonFunc.Curd.FailTips(`事件执行失败: ${result.message}`);
        }
        return result;
      };
    }
    // 初始化事件函数
    const fInitEventFunctions = () => {
      stateData.wfNodeSet.actionEvent.forEach((event, index) => {
        if (event.jsCode) {
          event.fEvent = fGenerateEventFunction(event.jsCode);
        }
      });
    }
    // 更新事件JS代码并重新生成函数
    const fUpdateEventCode = (eventType, newJsCode) => {
      const event = stateData.wfNodeSet.actionEvent.find(e => e.type === eventType);
      if (event) {
        event.jsCode = newJsCode;
        event.fEvent = fGenerateEventFunction(newJsCode);
      }
    }
    // 节点事件保存
    const fSaveNodeEvent = (curNodeId) => {
      // 使用深拷贝来保存事件配置，避免引用共享问题
      const deepCopyActionEvent = JSON.parse(JSON.stringify(stateData.wfNodeSet.actionEvent));
      stateData.wfNodeSet.nodeEventSet.set(curNodeId, deepCopyActionEvent);
    }
    // 节点事件加载
    const fLoadNodeEvent = (curNodeId) => {
      let tmpCurNodeEvent = stateData.wfNodeSet.nodeEventSet.get(curNodeId)
      if (!tmpCurNodeEvent) {
        for (let index in stateData.wfNodeSet.actionEvent) {
          stateData.wfNodeSet.actionEvent[index].jsCode = ''
        }
      } else {
        stateData.wfNodeSet.actionEvent = stateData.wfNodeSet.nodeEventSet.get(curNodeId)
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
        const { id: edgeId, sourceNodeId, targetNodeId } = edge;

        const sourceNode = nodeMap.get(sourceNodeId);
        const targetNode = nodeMap.get(targetNodeId);

        if (!sourceNode || !targetNode) {
          console.warn(`边 ${edgeId} 引用了不存在的节点`);
          return;
        }

        // 填充源节点的后续信息
        sourceNode.properties.linesNext.push(edgeId);
        sourceNode.properties.nodesNext.push({
          nodeId: targetNodeId,
          nodeType: targetNode.type,
          nodeName: targetNode.text ? (targetNode.text.value || '') : '',
        });

        // 填充目标节点的前置信息
        targetNode.properties.linesPre.push(edgeId);
        targetNode.properties.nodesPre.push({
          nodeId: sourceNodeId,
          nodeType: sourceNode.type
        });
      });

      return graphData;
    }


    // 保存工作流
    const fWfDesignSaveCallback = () => {
      // console.log(stateData)
      // 添加详细的调试信息
      // fSetTestData()  // 手动调用赋值
      // 测试sql替换后的变量
      // const originalSql = stateData.wfNodeSet.approveUsers.findUserBySqlExpr
      // const replacedSql = fReplaceSqlVariables(originalSql)

      if (wfRef && wfRef.getGraphData()) {
        let tmpFLogiclowData = parseLogicFlowData(wfRef.getGraphData())  // 
        console.log("更加完善的logicFlow数据：", tmpFLogiclowData)
        // 保存工作流-图形设计信息
        window.localStorage.setItem("wf-graph", JSON.stringify(tmpFLogiclowData));
        // 保存工作流-基本信息
        window.localStorage.setItem("wf-baseinfo", JSON.stringify(stateData.wfBaseInfoSet));
        // 保存工作流-节点设计信息
        let tmpWfNodeSet = {
          wfNodeSet: {
            ...stateData.wfNodeSet,
            nodeViewSet: Array.from(stateData.wfNodeSet.nodeViewSet.entries()),
            nodeJoinUsersSet: Array.from(stateData.wfNodeSet.nodeJoinUsersSet.entries()),
            nodeEventSet: Array.from(stateData.wfNodeSet.nodeEventSet.entries())
          }
        };
        // 保存到localStorage
        window.localStorage.setItem("wf-node-set", JSON.stringify(tmpWfNodeSet));
        commonFunc.Curd.SuccessTips("工作流数据成功")
      } else {
        console.log("wfRef 为空,请检查全局变量是否被正确赋值")
      }
    }

    onMounted(() => {
      // 初始化事件函数
      fInitEventFunctions();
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
        plugins: [Control, Menu, DndPanel, ProximityConnect],
        themeMode: 'radius', // 设置圆角主题
        snapToGrid: false,
        // stopMoveGraph: true,  // 禁止移动画布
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
        outline: {
          fill: "transparent",
          stroke: "#005ee8",
          strokeDasharray: "10,5",
          hover: {
            stroke: "#005ee8",
          },
        },
      })

      // 官方事件类型api地址：https://site.logic-flow.cn/api/event-center
      // 常用事件类型：node:click、node:mouseleave（鼠标离开）、node:delete（删除节点）、node:dragstart（节点拖拽开始）、node:drop（节点拖拽结束）
      wf.on('node:click,edge:click', (data) => {
        // 对于边元素，获取边模型并设置属性
        // const edgeModel = wf.getEdgeModelById(data.data.id);
        //  edgeModel.setProperties({
        //    status: 'back',
        //  });

        // 相关事件触发需要判断节点类型为 线还是  node ，才能执行对应的函数

        // 控制节点样式
        // const nodeModel = wf.getNodeModelById(data.data.id);
        // nodeModel.setProperties({
        //  status: 'back',
        //   style:{
        //     stroke: '#e60206ff',
        //   }
        // });

        console.log("节点、连线点击事件：", data)
        // 根据节点类型，可以自定设置属性
        // data.data.properties.startAtTime = '2025-07-08 00:00:00'
        // data.data.properties.startAfterSecond = '3600'
        // console.log("节点ID：", data.data.id, "节点是否选中：", data.isSelected)
        stateData.wfNodeSet.nodeType = data.data.type
        stateData.wfNodeSet.curSelectedNodeId = data.data.id
        console.log("节点nodeType：", stateData.wfNodeSet.nodeType, " 节点ID：", stateData.wfNodeSet.curSelectedNodeId, "wfBaseInfoSet.pageCode:", stateData.wfBaseInfoSet.pageCode)
        if (stateData.wfBaseInfoSet.pageCode === "") {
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
          }
          // 3. 加载节点事件配置参数
          fLoadNodeEvent(stateData.wfNodeSet.nodeType + data.data.id)

        }
      })

      // 注册节点事件-鼠标离开，方便保存节点设置的参数 ,node:mouseenter,edge:mouseenter,
      wf.on('node:mouseleave,edge:mouseleave', (data) => {
        console.log("鼠标离开事件 - 节点ID：", data.data.id, "节点类型：", data.data.type, " data.data：", data)
        // 鼠标离开的节点id == 点击时记录的节点id，才保存，否则不保存(会覆盖之前的设置)
        if (stateData.wfNodeSet.curSelectedNodeId === data.data.id) {
          // 鼠标离开事件：
          stateData.wfNodeSet.nodeType = data.data.type
          // 以下情况需要保存节点相关的全量信息：
          //1.审批节点： custom-approve
          //2.开始节点： custom-start
          if ((data.data.type === 'custom-approve' || data.data.type === 'custom-start')) {
            //1.保存节点审批人配置参数
            fSaveCurNodeViewSet(stateData.wfNodeSet.nodeType + data.data.id)
            //2.保存节点审批人配置参数
            fSaveNodeApproveUsers(stateData.wfNodeSet.nodeType + data.data.id)
          }
          // 3. 其他类型的节点保存相关事件即可(主要是js等事件表达式)
          // 例如：polyline（连线）  、custom-timer（定时节点）、custom-diverge（分支）、custom-merge(合并)
          fSaveNodeEvent(stateData.wfNodeSet.nodeType + data.data.id)
        }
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

      let wfGraphData = window.localStorage.getItem("wf-graph")
      if (wfGraphData) {
        wf.render(JSON.parse(wfGraphData)) // 数据渲染

        let wfBaseInfoSet = window.localStorage.getItem("wf-baseinfo")
        if (wfBaseInfoSet) {
          stateData.wfBaseInfoSet = JSON.parse(wfBaseInfoSet);
        }
        let wfNodeSetData = window.localStorage.getItem("wf-node-set")
        const parsedData = JSON.parse(wfNodeSetData);
        if (parsedData) {
          // 恢复Map数据
          stateData.wfNodeSet.nodeViewSet = new Map(parsedData.wfNodeSet.nodeViewSet);
          stateData.wfNodeSet.nodeJoinUsersSet = new Map(parsedData.wfNodeSet.nodeJoinUsersSet);
          stateData.wfNodeSet.nodeEventSet = new Map(parsedData.wfNodeSet.nodeEventSet);
        }
        // console.log("最后输出大变量：", stateData.wfNodeSet)
      } else {
        wf.render(stateData.renderData) // 数据渲染
      }
      // 将图形移动到画布中央
      wf.translateCenter();

      // 拖拽面板的定义
      wfPanel.set(wf)

      // 最后将wf实例对象赋值给全局变量wfRef
      wfRef = wf
    })

    return {
      ...toRefs(stateData),
      fTabClick,
      fWfDesignSaveCallback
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
  min-height: 700px;
  height: calc(100% - 10px);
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