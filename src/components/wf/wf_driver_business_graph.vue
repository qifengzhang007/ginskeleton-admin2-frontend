<template>
    <div>
        <div>
            未审批:<span class="approve-color-block" style=" background: #3c3c3c"></span>
            已审批:<span class="approve-color-block" style=" background: #2984fa"></span>
            待审批:<span class="approve-color-block" style=" background: #fa3402ff"></span>
            被退回:<span class="approve-color-block" style=" background: #e3a993"></span>
        </div>
        <div ref="wf-container" id="wf-container" :style="wfContainerStyle" />
        <WfLoopSelectNode :propSelect="selectNodeDialog" @fWfNodeSelectedCallback="fWfNodeSelectedCallback" />
    </div>
</template>
<script>
import commonFunc from '@/libs/common_func'
import { onMounted, reactive, toRefs, useTemplateRef } from 'vue'
// 修改导入方式，使用命名导入
import { ProximityConnect } from '@logicflow/extension'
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
import WfLoopSelectNode from './wf_loop_select_node.vue'

export default {
    name: "WfDriverBusinessGraph",
    components: {
        WfLoopSelectNode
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
                    }
                ],
                nodeEventSet: new Map(),
            },
            renderData: {
                // 节点数据
                nodes: [],
                edges: []
            },
            selectNodeDialog: {
                isShow: false,
                title: '请选择要退回的节点',
                mode: 'more',
                propWfNodes: [],
                resolve: null  // 用于存储Promise的resolve函数
            }
        })

        // ↓ ↓ ↓  START 工作流操作相关的处理函数   ↓ ↓ ↓

        // 1.根据节点id，获取当前节点信息，如果节点id为空，就返回默认的开始节点
        // @params nodeId表示节点原始ID
        const fGetCurNodeInfo = (nodeId = '') => {
            let tmpNodeItem = {}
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

        //2.根据连接线——> 找到下一个节点
        // @lineId 参数为元素的原始id(凡是调用原始函数的，参数都必须是原始id)
        const fGetNextNodeInfoByLineId = (lineId = '') => {
            let tmpNodeItem = {}
            for (let item of wfRef.getGraphData().edges) {
                if (item.id === lineId) {
                    tmpNodeItem = fGetCurNodeInfo(item.targetNodeId)
                    break
                }
            }
            return tmpNodeItem;
        }
        // 3.获取连接线前一个节点信息
        // @lineId 参数为元素的原始id(凡是调用原始函数的，参数都必须是原始id)
        const fGetPreNodeInfoByLineId = (lineId = '') => {
            let tmpNodeItem = {}
            for (let item of wfRef.getGraphData().edges) {
                if (item.id === lineId) {
                    tmpNodeItem = fGetCurNodeInfo(item.sourceNodeId)
                    break
                }
            }
            return tmpNodeItem;
        }
        // 4.动态执行js事件表达式
        const fExecJsExpr = (action, actionEvent) => {
            // 事件表达式为空，没有设置，直接返回 真(说明当前操作不需要任何条件即可到达下一步)
            if (actionEvent.length === 0) {
                return true
            }

            let finalResult = false;
            for (let item of actionEvent) {
                if (item.type === action) {
                    if (item.jsCode) {
                        try {
                            // 替换双括号语法为实际值
                            let processedCode = item.jsCode.replace(/\{\{([^}]+)\}\}/g, (match, varPath) => {
                                const varPathTrimmed = varPath.trim();
                                let currentValue;

                                if (varPathTrimmed === 'propFormPage.value') {
                                    currentValue = propFormPage.value;
                                } else if (varPathTrimmed.startsWith('propFormPage.value.')) {
                                    const subPath = varPathTrimmed.substring('propFormPage.value.'.length);
                                    currentValue = propFormPage.value;
                                    if (currentValue && subPath) {
                                        const subParts = subPath.split('.');
                                        for (let part of subParts) {
                                            if (currentValue && typeof currentValue === 'object' && part in currentValue) {
                                                currentValue = currentValue[part];
                                            } else {
                                                currentValue = undefined;
                                                break;
                                            }
                                        }
                                    }
                                } else {
                                    currentValue = window[varPathTrimmed];
                                }

                                // 根据值类型返回合适的字符串表示
                                if (typeof currentValue === 'string') {
                                    return `'${currentValue}'`;
                                } else if (typeof currentValue === 'object' && currentValue !== null) {
                                    return JSON.stringify(currentValue);
                                } else if (typeof currentValue === 'undefined') {
                                    return 'undefined';
                                } else {
                                    return String(currentValue);
                                }
                            });

                            console.log("处理后的JS代码:", processedCode);

                            // 创建函数并执行，获取返回值 - 修正参数传递
                            const func = new Function('propFormPage', processedCode);
                            const result = func(propFormPage);

                            console.log("JS表达式执行结果:", result);

                            // 确保返回有效的布尔值
                            // 当表达式没有明确返回值时，应该返回false而不是true
                            finalResult = result === undefined ? false : Boolean(result);

                        } catch (error) {
                            console.error("执行JS表达式时出错:", error);
                            finalResult = false;
                        }
                    }
                }
            }
            return finalResult;
        }
        // 弹窗逻辑使用 Promise 语法
        const fShowSelectNodeDialog = (nodes) => {
            return new Promise((resolve) => {
                stateData.selectNodeDialog.isShow = true
                stateData.selectNodeDialog.propWfNodes = nodes
                stateData.selectNodeDialog.mode = 'more'
                stateData.selectNodeDialog.resolve = resolve
            })
        }
        // 弹窗-被选中的流程节点-回调处理
        const fWfNodeSelectedCallback = (selectedNodes) => {
            if (stateData.selectNodeDialog.resolve) {
                stateData.selectNodeDialog.resolve(selectedNodes)
            }
        }

        // 流程动作处理
        const fWfAction = (action = '', nodeId = '') => {
            console.log("当前节点记录的参数：", nodeId ? nodeId : stateData.wfNodeSet.curSelectedNodeId)
            let curNodeItem = fGetCurNodeInfo(nodeId ? nodeId : stateData.wfNodeSet.curSelectedNodeId)
            console.log("当前节点信息：", curNodeItem)
            if (curNodeItem.type === 'custom-stop') {
                // 如果当前流程，在最后一个节点，不允许进行下一步
                console.log("当前流程已经结束，不允许下一步、退回等操作")
                return
            }
            // 每个节点都有自己的连线、连线对应的事件、连线指向的下一个节点
            // 改变状态时，需要依次处理的逻辑主要有：
            // 1.执行当前连线的js事件
            // 2.检查当前连线的审批人是否存在
            // 3.前面的线-改变颜色、当前节点改变颜色(passed)
            // 4.下一个节点改变颜色(passing)

            // 连接线、节点 都是流程图中的元素(ele)
            let curNodeBindEleIds = []
            let eleItem = { 'type': '', 'id': '', actionEvent: [] }

            // 首先，将当前审批节点信息加入待处理的数组，后续根据不同的节点类型，加入不同的连接线事件
            eleItem.type = curNodeItem.type
            eleItem.id = curNodeItem.type + curNodeItem.id
            let tmpItem = Object.assign({}, eleItem)
            curNodeBindEleIds.push(tmpItem)

            let eventRes = false
            switch (action) {
                // 退回
                case 'wfBack':
                    if (curNodeItem.type === 'custom-start') {
                        // 如果当前流程，在最后一个节点，不允许进行下一步
                        console.log("当前流程已经到达开始节点，不允许继续退回")
                        return
                    }
                    for (let preLine of curNodeItem.properties.linesPre) {
                        eleItem.type = 'preLine'
                        eleItem.id = preLine
                        tmpItem = Object.assign({}, eleItem)
                        curNodeBindEleIds.push(tmpItem)
                    }
                    curNodeBindEleIds = fGetCurNodeBindEvents(action, curNodeBindEleIds)
                    console.log("当前节点绑定的信息(元素+事件)：", curNodeBindEleIds)
                    for (let item of curNodeBindEleIds) {
                        eventRes = fExecJsExpr(action, item.actionEvent)
                        console.log("开始执行元素绑定事件：", item, "执行结果：", eventRes)

                        if (item.type === 'preLine' && eventRes) {
                            // 注意： js表达式返回 true 、false 必须是连接线的结果，审批节点只需要执行js代码、不需要返回结果
                            // 如果前一步连接线表达式执行以后获取到了 true 结果，
                            // 那么就将审批信息退回到前一步

                            // 当前节点状态设置为退回
                            fChangeNodeStatus(curNodeItem.type, curNodeItem.id, 'back')
                            // 当前连线状态设置为退回
                            fChangeNodeStatus('polyline', fGetEleOriginId(item.id), 'back')

                            //  获取前一个节点信息
                            let tmpPreNode = fGetPreNodeInfoByLineId(fGetEleOriginId(item.id))
                            console.log("前一个节点信息：", tmpPreNode)
                            // 如果下一个节点状态是停止，那么直接显示蓝色通过即可

                            stateData.wfNodeSet.nodeType = tmpPreNode.type
                            stateData.wfNodeSet.curSelectedNodeId = tmpPreNode.id

                            // 处理分支节点会同时出现多个连接线的情况
                            // ↓↓↓ 如果前一个节点是分支节点，那么就需要嵌套调用本函数，让流程继续提交到前一个节点 ↓↓↓
                            if (tmpPreNode.type === 'custom-diverge') {
                                // 【分支节点，退回时需要支持选择性退回】
                                console.log("分支节点的退回需要特殊处理：", tmpPreNode)
                                fWfAction(action, tmpPreNode.id)
                                // ↓↓↓  处理合并节点涉及的自动下一步逻辑 ↓↓↓
                            } else if (tmpPreNode.type === 'custom-merge') {
                                console.log("【如果前一个节点是合并节点，需要特殊处理】")
                                // 获取前一个节点信息
                                let pre2StepNodes = fGetPreNodeInfoByLineId(fGetEleOriginId(item.id))
                                console.log("custom-merge 的前一个节点信息，一般是存在多个分支节点：", pre2StepNodes.properties.nodesPre)
                                // 获取所有前置节点信息
                                let preNodes = []
                                for (let nodeId of pre2StepNodes.properties.nodesPre) {
                                    let nodeInfo = fGetCurNodeInfo(nodeId)
                                    preNodes.push({
                                        id: nodeInfo.id,
                                        title: nodeInfo.text || nodeInfo.id,
                                        type: nodeInfo.type
                                    })
                                }
                                // 弹出选择框，等待用户选择
                                let selectedNodes = await fShowSelectNodeDialog(preNodes)
                                console.log("程序暂停，等待用户的选择的节点：", selectedNodes)
                                // 判断当前节点的前面2步节点是否包含用户选择的节点，如果包含继续执行退回
                                // 【这里存在2个数组判断交集】
                                // let isIntersect = selectedNodes.some(node => pre2StepNodes.properties.nodesPre.includes(node.id))
                                // if (isIntersect) {
                                //     fWfAction(action, tmpPreNode.id)
                                // } else {
                                //     console.log("用户选择的节点不是当前节点的前面2步节点，不允许退回")
                                // }

                            } else {
                                // 前一个节点不是分支、合并之外的普通节点，那么修改状态即可
                                fChangeNodeStatus(tmpPreNode.type, tmpPreNode.id, 'passing')
                                // 当前节点不是分支节点，那么就直接跳出循环
                                if (!(curNodeItem.type === 'custom-merge')) {
                                    // console.log("当前节点（不是）分支节点，那么就直接跳出循环")
                                    break;
                                } else {
                                    // console.log("当前节点【是】分支节点，继续执行分支逻辑")
                                }
                            }
                        } else {
                            console.log("当前节点前面的连线表达式返回了false，不允许继续执行：", eventRes)
                        }
                    }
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
                    // 基于当前节点信心，继续加入下一步连接线等事件信息
                    for (let nextLine of curNodeItem.properties.linesNext) {
                        eleItem.type = 'nextLine'
                        eleItem.id = nextLine
                        tmpItem = Object.assign({}, eleItem)
                        curNodeBindEleIds.push(tmpItem)
                    }
                    curNodeBindEleIds = fGetCurNodeBindEvents(action, curNodeBindEleIds)
                    // 1.下一步操作时，节点挂载的js表达式 + 下一步连线js表达式都需要操作
                    for (let item of curNodeBindEleIds) {
                        // console.log("开始执行元素绑定事件：", item)
                        eventRes = fExecJsExpr(action, item.actionEvent)
                        if (item.type === 'nextLine' && eventRes) {
                            // 注意： js表达式返回 true 、false 必须是连接线的结果，审批节点只需要执行js代码、不需要返回结果
                            // 如果下一步连接线表达式执行以后获取到了 true 结果，
                            // 那么就将审批信息推进到下一步

                            // 当前节点状态设置为已通过
                            fChangeNodeStatus(curNodeItem.type, curNodeItem.id, 'passed')
                            // 当前连线状态设置为已通过
                            fChangeNodeStatus('polyline', fGetEleOriginId(item.id), 'passed')

                            let tmpNextNode = fGetNextNodeInfoByLineId(fGetEleOriginId(item.id))
                            // 如果下一个节点状态是停止，那么直接显示蓝色通过即可
                            let tmpNextNodeStatusCode = tmpNextNode.type === 'custom-stop' ? 'passed' : 'passing'
                            stateData.wfNodeSet.nodeType = tmpNextNode.type
                            stateData.wfNodeSet.curSelectedNodeId = tmpNextNode.id

                            // 处理分支节点会同时出现多个连接线的情况
                            // ↓↓↓ 如果下一个节点是分支节点，那么就需要嵌套调用本函数，让流程继续提交到下一个节点 ↓↓↓
                            if (tmpNextNode.type === 'custom-diverge') {
                                fWfAction(action, tmpNextNode.id)
                                // ↓↓↓  处理合并节点涉及的自动下一步逻辑 ↓↓↓
                            } else if (tmpNextNode.type === 'custom-merge') {
                                // 获取所有前置连接线
                                const preLines = tmpNextNode.properties.linesPre || [];
                                // console.log("合并节点前面所有前置连接线:", preLines)
                                // 检查所有前置连接线是否都已通过
                                let allMergeNodePreLinesPassed = true;
                                for (let lineId of preLines) {
                                    const lineModel = wfRef.getEdgeModelById(fGetEleOriginId(lineId));
                                    if (lineModel && lineModel.properties?.status !== 'passed') {
                                        allMergeNodePreLinesPassed = false;
                                        break;
                                    }
                                }
                                if (allMergeNodePreLinesPassed) {
                                    // console.log("所有前置连接线都已通过，可以继续执行下一步");
                                    // 继续执行流程
                                    fWfAction(action, tmpNextNode.id);
                                } else {
                                    // console.log("还有前置连接线未通过，暂不执行下一步");
                                    // 设置合并节点状态为已通过
                                    fChangeNodeStatus(tmpNextNode.type, tmpNextNode.id, 'passing');
                                }
                            } else {
                                // 下一个节点不是分支，那么就执行一次，设置下一个节点状态即可
                                fChangeNodeStatus(tmpNextNode.type, tmpNextNode.id, tmpNextNodeStatusCode)
                                // 当前节点不是分支节点，那么就直接跳出循环
                                if (!(curNodeItem.type === 'custom-diverge')) {
                                    // console.log("当前节点（不是）分支节点，那么就直接跳出循环")
                                    break;
                                } else {
                                    // console.log("当前节点【是】分支节点，继续执行分支逻辑")
                                }
                            }
                        }
                        console.log("eventRes:", eventRes)
                    }
                    // 如果节点相关的所有表达式都返回了 fasle ，那么就给出错误提示
                    if (!eventRes) {
                        alert("流程节点连线javascript事件表达式至少有一个需要返回 true,流程才能继续提交")
                    }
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

            // 这里就开始提交前端数据到后端、后台保存
            console.log("提交前端界面数据到后端、后台保存")
        }

        // 根据当前元素查找绑定的所有事件
        const fGetCurNodeBindEvents = (paramsWfAction = '', curNodeBindEleIds = []) => {
            for (let index in curNodeBindEleIds) {
                curNodeBindEleIds[index].actionEvent = stateData.wfNodeSet.nodeEventSet.get(curNodeBindEleIds[index].id)?.filter(
                    (item, key) => {
                        if (item.isActive && item.type === paramsWfAction && (item.jsCode !== '' || item.sqlCode !== '')) {
                            return true
                        }
                    }
                ) || []
            }
            // 对于已经提取的事件，需要根据事件执行顺序进行排序
            curNodeBindEleIds.sort((a, b) => {
                // 降序排列：b的sort值减去a的sort值
                return stateData.wfNodeSet.nodeEventExecSort.get(b.id) - stateData.wfNodeSet.nodeEventExecSort.get(a.id)
            })
            return curNodeBindEleIds
        }

        const fGetEleOriginId = (eleId = '') => {
            let originId = eleId.replace(/polyline/g, '')
            // 继续替换其他元素类型的前缀
            // let originId=  originId.replace(/customer-approve/g, '')
            return originId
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
                    radius: 2,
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
                    stateData.wfNodeSet.nodeEventExecSort = new Map(parsedData.wfNodeSet.nodeEventExecSort);
                    stateData.wfNodeSet.nodeEventSet = new Map(parsedData.wfNodeSet.nodeEventSet);
                }
                // console.log("最后输出大变量：", stateData.wfNodeSet)
            } else {
                wfRef.render(stateData.renderData) // 数据渲染
            }
            // 将图形移动到画布中央，该方法目前存在bug，注释本行，反而可以正常显示流程图。
            // wfRef.translateCenter();
        }

        const fGetGraphNodes = () => {
            if (!wfRef || typeof wfRef.getGraphData !== 'function') {
                console.warn('LogicFlow 实例尚未初始化，请先调用 fRenderWfGraph')
                return []
            }
            return wfRef.getGraphData().nodes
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