<template>
    <div ref="wf-container" id="wf-container" :style="wfContainerStyle" />
</template>
<script>
import commonFunc from '@/libs/common_func'
import { reactive, toRefs, onMounted, useTemplateRef } from 'vue'
// 修改导入方式，使用命名导入
import { DndPanel, ProximityConnect } from '@logicflow/extension'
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

import WfNodeLineStatus from './wf_node_line_status.js'



export default {
    name: "WfDriverBusinessGraph",
    components: {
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
          wfContainerStyle:{
                width: (commonFunc.GetBrowserWidth() -100)+'px',
                height:(commonFunc.GetBrowserHeight()-160)+'px',
          },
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
                nodeEventSet: new Map(),
            },
            renderData: {
                // 节点数据
                nodes: [],
                edges: []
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

        //下一步、上一步操作时，改变节点状态
        // @params nodeType 节点类型，可选值：'rect', 'circle', 'diamond', 'polyline'
        // @params eleId 节点或者连接线等元素的 ID
        // @params statusCode 状态码，可选值：'default', 'passed','passing', 'back'
        // 备注：nodeType,eleId, statusCode 三个参数都都是当前节点的属性
        const fChangeNodeStatus = (nodeType, eleId, statusCode) => {

            console.log("nodeType:", nodeType, "eleId:", eleId, "statusCode:", statusCode)

            if ((nodeType ?? stateData.wfNodeSet.nodeType) === 'polyline') {
                // 对于边元素，获取边模型并设置属性
                const edgeModel = wfRef.getEdgeModelById(eleId ?? stateData.wfNodeSet.curSelectedNodeId);
                edgeModel.setProperties({
                    status: statusCode,
                });
            } else {
                const nodeModel = wfRef.getNodeModelById(eleId ?? stateData.wfNodeSet.curSelectedNodeId);
                nodeModel.setProperties({
                    status: statusCode,
                    style: {
                        stroke: WfNodeLineStatus.List.get(statusCode ?? 'default'),
                    }
                });

            }
        }

        // 在tab切换时，渲染工作流图
        const fRenderWfGraph = () => {
            let wfGraphData = window.localStorage.getItem("wf-graph")
            if (wfGraphData) {
                wfRef.render(JSON.parse(wfGraphData)) // 数据渲染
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
                wfRef.render(stateData.renderData) // 数据渲染
            }
            // 将图形移动到画布中央，该方法目前存在bug，注释本行，反而可以正常显示流程图。
          // wfRef.translateCenter();
        }

        onMounted(() => {
            // 初始化事件函数
            // fInitEventFunctions();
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
                plugins: [ProximityConnect],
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
        })

        return {
            ...toRefs(stateData),
            fChangeNodeStatus,
            fRenderWfGraph,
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
</style>