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
        let wfContainer = useTemplateRef('wf-container')
        // 定义一个全局变量，接收工作流实例对象
        // 当wf在onMounted 创建以后给全局变量赋值
        let wfRef = {};
        const stateData = reactive({
            wfContainerStyle: {
                width: (commonFunc.GetBrowserWidth() - 100) + 'px',
                height: (commonFunc.GetBrowserHeight() - 160) + 'px',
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

        // ↓ ↓ ↓  START 工作流操作相关的处理函数   ↓ ↓ ↓ 

        // 1.根据节点id，获取当前节点信息，如果节点id为空，就返回默认的开始节点
        const fGetCurNodeInfo = (nodeId = '') => {
            let tmpNodeItem = {}
            console.log("nodes:", wfRef.getGraphData().nodes)
            for (let item of wfRef.getGraphData().nodes) {
                if (nodeId === '') {
                    if (item.type === 'custom-start') {
                        tmpNodeItem = item
                        break
                    }
                } else {
                    if (item.id === nodeId) {
                        tmpNodeItem = item
                        break
                    }
                }
            }
            return tmpNodeItem;
        }
        //2.获取当前节点配置的js事件表达式
        // const fGetCurNodeJsExpr = (nodeId = '') => {
        //     let tmpNodeItem = fGetCurNodeInfo(nodeId)
        //     if (tmpNodeItem) {
        //         return tmpNodeItem.jsCode
        //     }
        //     return ''
        // }
        // 流程动作处理
        const fWfAction = (action = '', nodeId = '') => {
            console.log("参数：", nodeId ?? stateData.wfNodeSet.curSelectedNodeId)
            let curNodeItem = fGetCurNodeInfo(nodeId ?? stateData.wfNodeSet.curSelectedNodeId)
            // 每个节点都有自己的连线、连线对应的事件、连线指向的下一个节点
            // 改变状态时，需要依次处理的逻辑主要有：
            // 1.执行当前连线的js事件
            // 2.检查当前连线的审批人是否存在
            // 3.前面的线-改变颜色、当前节点改变颜色(passed)
            // 4.下一个节点改变颜色(passing)

            // 开始当前节点的连接线
            // for (let preLines of curNodeItem.properties.linesPre) {

            // }
            // 连接线、节点 都是流程图中的元素(ele)
            // for (let nextLines of curNodeItem.properties.linesNext) {

            // }

            console.log("curNodeItem:", curNodeItem)
            switch (action) {
                // 退回
                case 'wfBack':
                    fChangeNodeStatus(curNodeItem.type, curNodeItem.id, 'back')
                    break
                // 保存
                case 'wfSave':
                // fChangeNodeStatus(nodeType, nodeId, 'default')
                // break
                // 加签(前置)
                case 'wfBeforeNext':
                // fChangeNodeStatus(nodeType, nodeId, 'passing')
                // break
                // 提交
                case 'wfNext':
                    fChangeNodeStatus(curNodeItem.type, curNodeItem.id, 'passed')
                    break
                // 加签(后置)
                case 'wfNextAfter':
                // fChangeNodeStatus(nodeType, nodeId, 'passing')
                // break
                // 当前节点（正在审批、处理）
                case 'passing':
                    fChangeNodeStatus(curNodeItem.type, curNodeItem.id, 'passing')
                    break
                default:
                    console.log("wf 未知操作 action：", action)
            }
        }


        // ↑ ↑ ↑  END 工作流操作相关的处理函数   ↑ ↑ ↑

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
            fWfAction,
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