/**
 * 工作流驱动业务图处理类
 * 负责处理工作流相关的所有业务逻辑（动作分发、事件/SQL收集、状态流转、图渲染）
 *
 * 结构说明：
 *  1. 图数据基础查询：节点/连线/审批人等信息查询
 *  2. 变量解析与事件执行：${}/{{}} 模板变量解析、js校验表达式执行
 *  3. 事件收集与提交参数构建：元素事件绑定、sql_expr快照、审批参数构建
 *  4. 状态更新与提交：节点/连线状态记录与渲染同步、后端提交
 *  5. 图渲染与数据导出：流程图渲染、图形数据解析导出
 *  6. 审批动作入口：wfAction 递归包装器 + 各动作处理方法
 *  7. SQL 参数加解密：提交前递归编码 sqlCode/sqlCodeReplaced，sqlDecode 仅用于前端自测
 */
import WfNodeLineStatus from './wf_node_line_status.js'
import { WfHandlerAction, WfSave, WfRecall, WfAddApproveUser } from '@/api/wf/approve_action'
import commonFunc from '@/libs/common_func'

// sql 事件收集规则：不同动作需要收集的事件类型集合不同（未列出的动作按 [action] 严格收集）
const SQL_EVENT_TYPES = {
    wfNextAfter: ['wfNext', 'wfNextAfter', 'wfLeave'],  // 提交+后置加签
    wfBeforeNext: ['wfBeforeNext'],                     // 前置加签，不涉及提交逻辑
    wfNext: ['wfNext', 'wfLeave'],                      // 下一步（不含 wfNextAfter）
    wfBack: ['wfBack'],                                 // 上一步
}

// 提交参数中需要加密的sql键：sql_expr 快照里的 sqlCode/sqlCodeReplaced；
// sql_code 是 WfSave/WfAddApproveUser 直接提交的明文sql字段，同样需要编码
const SQL_ENCODE_KEYS = ['sqlCode', 'sqlCodeReplaced', 'sql_code']

// 工作流 - 业务渲染以及操作处理类
export default class WfBusinesRenderOperate {
    constructor(options) {
        this.curLoginUserInfo = options.curLoginUserInfo
        this.stateData = options.stateData
        this.wfRef = options.wfRef
        this.propFormPage = options.propFormPage
        this.selectWfNodeDialogCallback = options.selectWfNodeDialogCallback
        this.wfNodeSetJsonStr = ''
    }

    /* ==================== 1. 图数据基础查询 ==================== */

    // 获取节点信息：nodeId 为空时返回开始节点
    getCurNodeInfo(nodeId = '') {
        const nodes = this.wfRef.getGraphData().nodes
        return nodes.find(item => nodeId === '' ? item.type === 'custom-start' : item.id === nodeId) || {}
    }

    getCurLineInfo(lineId = '') {
        return this.wfRef.getGraphData().edges.find(item => item.id === lineId) || {}
    }

    // 根据连线获取其目标节点
    getNextNodeInfoByLineId(lineId = '') {
        const edge = this.wfRef.getGraphData().edges.find(item => item.id === lineId)
        return edge ? this.getCurNodeInfo(edge.targetNodeId) : {}
    }

    // 根据连线获取其源节点
    getPreNodeInfoByLineId(lineId = '') {
        const edge = this.wfRef.getGraphData().edges.find(item => item.id === lineId)
        return edge ? this.getCurNodeInfo(edge.sourceNodeId) : {}
    }

    // 获取节点相关的审批人信息
    getNodeApproverInfo(nodeId = '') {
        return this.stateData.wfNodeSet.nodeJoinUsersSet.get(nodeId)
    }

    // 获取当前审批实例实际走过(status=passed)的前置连线id列表(F21)：
    // 判定依据是后端返回的 approve_action_params(renderWfGraph 时存入 stateData)，它记录了本实例每个元素的真实动作轨迹；
    // linesPre 中带 polyline 前缀，approve_action_params.ele_id 为原始id，匹配前需先去前缀。
    // 图数据 wf_graph 是模板级共享数据，历史实例走过的分支线 properties.status 也是 passed，无法用于区分当前实例
    getPassedPreLineIds(preLineIds = []) {
        const actionParams = this.stateData.approveActionParams || []
        return (preLineIds || []).filter(lineId => actionParams.some(item =>
            item.node_type === 'polyline' && item.ele_id === this.getEleOriginId(lineId) && item.status === 'passed'
        ))
    }

    // 将带自定义前缀的连线id转为原始id(只移除开头前缀，避免误伤id中间包含polyline字样的情况F13)
    getEleOriginId(eleId = '') {
        return eleId.replace(/^polyline/, '')
    }

    getGraphNodes() {
        if (!this.wfRef || typeof this.wfRef.getGraphData !== 'function') {
            console.warn('LogicFlow 实例尚未初始化，请先调用 renderWfGraph')
            return []
        }
        return this.wfRef.getGraphData().nodes
    }

    /* ==================== 2. 变量解析与事件执行 ==================== */

    // 解析模板变量路径的实际值：
    // propFormPage.value.xxx 从当前表单页取值；useLoginUser=true 时支持 curLoginUserInfo.xxx；
    // 其余路径尝试从 window 对象获取
    resolveVarValue(varPath = '', useLoginUser = false) {
        if (varPath === 'propFormPage.value') return this.propFormPage.value
        if (varPath.startsWith('propFormPage.value.')) {
            let currentValue = this.propFormPage.value
            const subPath = varPath.substring('propFormPage.value.'.length)
            if (currentValue && subPath) {
                for (let part of subPath.split('.')) {
                    if (currentValue && typeof currentValue === 'object' && part in currentValue) {
                        currentValue = currentValue[part]
                    } else {
                        currentValue = undefined
                        break
                    }
                }
            }
            return currentValue
        }
        if (useLoginUser) {
            if (varPath === 'curLoginUserInfo') return this.curLoginUserInfo
            if (varPath.startsWith('curLoginUserInfo.')) {
                return this.curLoginUserInfo?.[varPath.substring('curLoginUserInfo.'.length)]
            }
        }
        return window[varPath]
    }

    // 替换sql表达式中的 ${} 变量，返回最终可执行的sql语句。如：
    // select id,user_name from tb_users where id not in ( ${propFormPage.value.curdFormData.id} )
    replaceSqlExprVar(sqlExpr = '') {
        if (sqlExpr === '') return ''
        return sqlExpr.replace(/\$\s*\{\s*([^}]+)\s*\}/g, (match, varPath) => {
            const currentValue = this.resolveVarValue(varPath.trim(), true)
            if (typeof currentValue === 'object' && currentValue !== null) {
                return `'${JSON.stringify(currentValue)}'`   // 对象转JSON字符串
            }
            if (typeof currentValue === 'undefined' || currentValue === null) {
                return 'NULL'
            }
            return String(currentValue)
        })
    }

    // 执行元素绑定的js校验表达式：无事件视为通过；
    // 执行未抛异常且无显式返回值视为通过，显式返回按布尔结果判断(如 return false 可拦截)，异常返回false
    execJsExpr(action, actionEvent) {
        if (actionEvent.length === 0) return true
        let finalResult = false
        for (let item of actionEvent) {
            if (item.type !== action || !item.jsCode) continue
            try {
                const processedCode = item.jsCode.replace(/\{\{([^}]+)\}\}/g, (match, varPath) => {
                    const currentValue = this.resolveVarValue(varPath.trim())
                    if (typeof currentValue === 'string') return `'${currentValue}'`
                    if (typeof currentValue === 'object' && currentValue !== null) return JSON.stringify(currentValue)
                    if (typeof currentValue === 'undefined') return 'undefined'
                    return String(currentValue)
                })
                const result = new Function('propFormPage', processedCode)(this.propFormPage)
                finalResult = result === undefined ? true : Boolean(result)
            } catch (error) {
                console.error("执行JS表达式时出错:", error)
                finalResult = false
            }
        }
        return finalResult
    }

    /* ==================== 3. 事件收集与提交参数构建 ==================== */

    // 为每个元素绑定事件：
    // actionEvent —— 该动作要执行的js校验表达式；
    // actionEventForSql —— 该动作要提交给后端执行的sql表达式(按 SQL_EVENT_TYPES 差异化收集)。
    // 严格匹配：事件配置的 eleId 必须与所属元素 id 完全一致，否则视为其他元素残留(拷贝)来的无效配置，
    // 空 eleId 的历史脏数据同样丢弃，避免被误绑定到当前元素(F1)
    getCurNodeBindEvents(paramsWfAction = '', curNodeBindEleIds = []) {
        for (let ele of curNodeBindEleIds) {
            const events = this.stateData.wfNodeSet.nodeEventSet.get(ele.id) || []
            const isValid = item => item.eleId === ele.id && item.isActive
            ele.actionEvent = events.filter(item => isValid(item) && item.type === paramsWfAction && item.jsCode !== '')
            const sqlTypes = SQL_EVENT_TYPES[paramsWfAction] || [paramsWfAction]
            ele.actionEventForSql = events.filter(item => isValid(item) && sqlTypes.includes(item.type) && item.sqlCode !== '')
        }
        // 排序规则：
        // 1. 节点元素(审批节点自身)恒排在连线元素之前——节点绑定的js表达式先执行(如修改表单字段)，
        //    连线js表达式后执行(如依据节点js修改后的字段值决定分支走向)，与业务预期一致；
        // 2. 连线之间按事件执行序号降序(设计器中排序值仅对连线生效，数值越大优先级越高，
        //    用于多条出线时决定条件分支的优先走向)；退回场景下已走过的连线在同组内优先处理；
        // 3. 未配置排序按0处理，避免 undefined 相减得到 NaN 导致排序结果不稳定(F11)
        curNodeBindEleIds.sort((a, b) => {
            const aIsLine = a.type === 'preLine' || a.type === 'nextLine'
            const bIsLine = b.type === 'preLine' || b.type === 'nextLine'
            if (aIsLine !== bIsLine) return aIsLine ? 1 : -1
            if (a.type === 'preLine' && b.type === 'preLine') {
                const aPassed = this.getCurLineInfo(this.getEleOriginId(a.id)).properties?.status === 'passed'
                const bPassed = this.getCurLineInfo(this.getEleOriginId(b.id)).properties?.status === 'passed'
                if (aPassed !== bPassed) return aPassed ? -1 : 1
            }
            const aSort = this.stateData.wfNodeSet.nodeEventExecSort.get(a.id)
            const bSort = this.stateData.wfNodeSet.nodeEventExecSort.get(b.id)
            return (bSort ?? 0) - (aSort ?? 0)
        })
        return curNodeBindEleIds
    }

    // 获取当前节点绑定的sql语句(保存/加签场景)：js校验通过才收集对应sql事件，否则拼接结果会出现undefined
    getCurNodeBindSql(action, curNodeBindEleIds) {
        const sqlItems = []
        for (let ele of this.getCurNodeBindEvents(action, curNodeBindEleIds)) {
            if (!this.execJsExpr(action, ele.actionEvent)) continue
            for (let sqlItem of ele.actionEventForSql) {
                sqlItem.sqlCodeReplaced = this.replaceSqlExprVar(sqlItem.sqlCode)
                sqlItems.push(sqlItem)
            }
        }
        return sqlItems.map(item => item.sqlCodeReplaced).join(';')
    }

    // 构建提交给后端的 sql_expr 白名单快照(F20)：数据库事件配置残留了早期设计器版本的大写 EleId 等脏键，
    // 直接透传存储的事件项对象会导致提交参数出现 eleId/EleId 重复键；
    // 这里只保留规范键、完成变量替换，并生成快照避免提交对象与 nodeEventSet 共享引用
    buildSqlExprSnapshot(sqlItems = []) {
        return sqlItems.map(sqlItem => ({
            type: sqlItem.type,
            action: sqlItem.action,
            isActive: sqlItem.isActive,
            jsCode: sqlItem.jsCode,
            sqlCode: sqlItem.sqlCode,
            eleId: sqlItem.eleId,
            sqlCodeReplaced: this.replaceSqlExprVar(sqlItem.sqlCode)
        }))
    }

    // 构建审批操作明细参数：分支/合并等自动节点不产生审批动作，提交主体为触发本次动作的真实审批节点；
    // 退回(wfBack)场景不含 addition_user_ids(withAdditionUsers=false)
    buildApproveAction(subjectNode, action, withAdditionUsers = true) {
        const formData = this.propFormPage.value.curdFormData
        const baseInfo = this.stateData.wfBaseInfoSet
        const params = {
            form_id_uuid: formData.form_id_uuid,
            wf_commit_user_id: formData.wf_commit_user_id,
            wf_commit_user_info: formData.wf_commit_user_info,
            wf_no: baseInfo.wfNo,
            wf_name: baseInfo.wfName,
            wf_version: baseInfo.wfVersion,
            wf_approve_no: formData.approve_no,
            wf_approve_title: formData.title,
            approve_method: baseInfo.approveMethod,
            wf_node_id: subjectNode.id,
            wf_approve_step_current_id: this.stateData.wfNodeSet.wfApproveStepCurrentId,
            wf_node_type: subjectNode.type,
            wf_node_title: subjectNode.text?.value || '',
            is_view: 1,
            wf_action: action,
            approve_ideas: formData.approve_ideas,
            page_code: formData.form_page_code,
            mention_user_ids: formData.mention_user_ids,
        }
        if (withAdditionUsers) {
            params.addition_user_ids = formData.addition_user_ids
        }
        return params
    }

    // 构建下一节点的审批人判定参数(当前节点流转后的目标节点)
    buildNextNodeParams(nextNode) {
        const approverInfo = this.getNodeApproverInfo(nextNode.type + nextNode.id)
        return {
            wf_approve_no: this.propFormPage.value.curdFormData.approve_no,
            wf_node_type: nextNode.type,
            wf_node_id: nextNode.id,
            wf_node_title: nextNode.text.value || '',
            fk_wf_design_info_id: 0,
            approve_method: approverInfo.approveMethod || 1,
            approve_set_user_list: approverInfo.approveUsers.setUserList,
            approve_set_post_list: approverInfo.approveUsers.setPostList,
            approve_find_user_by_sql_expr: approverInfo.approveUsers.findUserBySqlExpr,
            approve_find_user_by_sql_expr_replaced: this.replaceSqlExprVar(approverInfo.approveUsers.findUserBySqlExpr),
            exclude_users: approverInfo.excludeUsers,
        }
    }

    /* ==================== 4. 状态更新与提交 ==================== */

    // 更新节点/连线状态：记录到 node_line_change_params(同一元素覆盖旧记录保持最新)，
    // 并同步更新图模型渲染属性；图数据中可能不存在该元素(脏数据/已删除)，需防御避免中断渲染(F14)
    changeNodeStatus(nodeType, eleId, statusCode) {
        const changeList = this.stateData.wfNodeSet.nodeLineChangeParams
        const changeItem = { nodeType, eleId, status: statusCode }
        const existingIndex = changeList.findIndex(item => item.nodeType + item.eleId === nodeType + eleId)
        if (existingIndex !== -1) {
            changeList[existingIndex] = changeItem
        } else {
            changeList.push(changeItem)
        }
        if (nodeType === 'polyline') {
            this.wfRef.getEdgeModelById(eleId)?.setProperties({ status: statusCode })
        } else {
            this.wfRef.getNodeModelById(eleId)?.setProperties({
                status: statusCode,
                radius: 2,
                style: { stroke: WfNodeLineStatus.List.get(statusCode ?? 'default') },
            })
        }
    }

    // 提交工作流。注意：此处不清空 nodeLineChangeParams —— 分支场景一次动作会递归提交多次，
    // 若每次清空，后续分支提交时会丢失前序分支的状态；改为整条调用链累积，由最外层 wfAction 统一清空(F8/F3)
    commitWf(finalSendParams) {
        // 提交前对参数中的sqlCode/sqlCodeReplaced明文sql编码（含sql_expr数组内的快照项）
        return WfHandlerAction(this.sqlEncode(finalSendParams)).then(res => {
            if (res.data.code === 200) {
                commonFunc.Curd.SuccessTips('流程提交成功')
                this.propFormPage.value.curdFormData.mention_user_ids = ''
            }
            return res
        }).catch(errResp => {
            commonFunc.Curd.FailTips("流程提交异常：" + errResp.response.data.msg)
            this.propFormPage.value.curdFormData.mention_user_ids = ''
            throw errResp
        })
    }

    /* ==================== 5. 图渲染与数据导出 ==================== */

    // 文本json字符串清理(移除制表符转义与多余空白)
    jsonStringClean(jsonString) {
        if (jsonString === '') return ''
        return jsonString.replace(/\\t/g, ' ').replace(/\\s+/g, ' ')
    }

    // 解析LogicFlow图形数据，合并模型最新属性，填充每个节点的前后连线与节点信息
    parseLogicFlowData(graphData) {
        const { nodes = [], edges = [] } = graphData
        const nodeMap = new Map()
        // 首先合并模型数据，包含通过setProperties设置的自定义属性
        nodes.forEach(node => {
            const nodeModel = this.wfRef.getNodeModelById(node.id)
            if (nodeModel) {
                node.properties = { ...node.properties, ...nodeModel.getProperties() }
            }
            nodeMap.set(node.id, node)
        })
        edges.forEach(edge => {
            const edgeModel = this.wfRef.getEdgeModelById(edge.id)
            if (edgeModel) {
                edge.properties = { ...edge.properties, ...edgeModel.getProperties() }
            }
        })
        // 初始化每个节点的连接信息容器
        nodes.forEach(node => {
            node.properties = node.properties || {}
            node.properties.linesPre = node.properties.linesPre || []
            node.properties.linesNext = node.properties.linesNext || []
            node.properties.nodesPre = node.properties.nodesPre || []
            node.properties.nodesNext = node.properties.nodesNext || []
        })
        // 遍历所有边，填充前后连接信息(去重)
        edges.forEach(edge => {
            const { id: edgeId, sourceNodeId, targetNodeId, type } = edge
            const sourceNode = nodeMap.get(sourceNodeId)
            const targetNode = nodeMap.get(targetNodeId)
            if (!sourceNode || !targetNode) {
                console.warn(`边 ${edgeId} 引用了不存在的节点`)
                return
            }
            if (!sourceNode.properties.linesNext.includes(type + edgeId)) {
                sourceNode.properties.linesNext.push(type + edgeId)
            }
            if (!targetNode.properties.linesPre.includes(type + edgeId)) {
                targetNode.properties.linesPre.push(type + edgeId)
            }
            if (!sourceNode.properties.nodesNext.some(n => n.nodeId === targetNodeId)) {
                sourceNode.properties.nodesNext.push({
                    nodeId: targetNodeId,
                    nodeType: targetNode.type,
                    nodeName: targetNode.text ? (targetNode.text.value || '') : '',
                })
            }
            if (!targetNode.properties.nodesPre.some(n => n.nodeId === sourceNodeId)) {
                targetNode.properties.nodesPre.push({
                    nodeId: sourceNodeId,
                    nodeType: sourceNode.type,
                })
            }
        })
        return { nodes, edges }
    }

    // 获取流程图最新数据(用于提交时透传当前图形与节点配置)
    fWfGetCurrentGraphData() {
        if (!this.wfRef || !this.wfRef.getGraphData()) return {}
        const graphData = this.parseLogicFlowData(this.wfRef.getGraphData())
        return {
            wf_graph: JSON.stringify(graphData),
            wf_node_set: this.wfNodeSetJsonStr
        }
    }

    // 渲染流程图并初始化流程数据(基础信息、Map数据、当前节点、历史审批轨迹回显)
    renderWfGraph(wfRenderNeedData) {
        const wfGraphData = this.jsonStringClean(wfRenderNeedData.wfGraphData)
        if (!wfGraphData) {
            this.wfRef.render(this.stateData.renderData)
            return
        }
        const parseWfGraphData = JSON.parse(wfGraphData)
        this.wfRef.render(parseWfGraphData)
        // 渲染后将图形移动到画布中央(与流程设计器 wf_design_page_created_edit.vue 的行为保持一致)；
        // 若渲染发生在隐藏的tab容器中(尺寸为0)，此处居中可能不准，由 tab 切换时的 fResetGraphView 兜底纠正
        if (parseWfGraphData.nodes && parseWfGraphData.nodes.length > 0) {
            this.wfRef.translateCenter()
        }
        const wfBaseInfoSet = wfRenderNeedData.wfBaseInfoSet
        if (wfBaseInfoSet) {
            Object.assign(this.stateData.wfBaseInfoSet, {
                wfNo: wfBaseInfoSet.wf_no,
                approveMethod: wfBaseInfoSet.approve_method,
                approveMethodName: wfBaseInfoSet.approve_method_name,
                wfApproveIdeas: wfBaseInfoSet.approve_ideas,
                wfName: wfBaseInfoSet.wf_name,
                wfVersion: wfBaseInfoSet.wf_version,
                pageCode: wfBaseInfoSet.page_code,
            })
            // 设置当前审批节点信息
            this.stateData.wfNodeSet.nodeType = wfBaseInfoSet.wf_node_type
            this.stateData.wfNodeSet.curSelectedNodeId = wfBaseInfoSet.wf_cur_node_id
            this.stateData.wfNodeSet.wfApproveStepCurrentId = wfBaseInfoSet.wf_approve_step_current_id
            this.wfNodeSetJsonStr = wfRenderNeedData.wfNodeSetData
            // 恢复Map数据：wf_nodeset 为空(如全新流程实例尚未初始化配置)或解析失败时明确告警，
            // 避免异常静默中断渲染链，导致所有节点/连线绑定的js与sql事件失效且无任何提示
            const wfNodeSetData = this.jsonStringClean(wfRenderNeedData.wfNodeSetData)
            if (!wfNodeSetData) {
                console.error('工作流渲染告警：接口未返回 wf_nodeset 数据，节点/连线绑定的js与sql事件将不会执行！接口原始值：', wfRenderNeedData.wfNodeSetData)
            } else {
                try {
                    const parsedData = JSON.parse(wfNodeSetData)
                    if (parsedData) {
                        this.stateData.wfNodeSet.nodeViewSet = new Map(parsedData.wfNodeSet.nodeViewSet)
                        this.stateData.wfNodeSet.nodeJoinUsersSet = new Map(parsedData.wfNodeSet.nodeJoinUsersSet)
                        this.stateData.wfNodeSet.nodeEventExecSort = new Map(parsedData.wfNodeSet.nodeEventExecSort)
                        this.stateData.wfNodeSet.nodeEventSet = new Map(parsedData.wfNodeSet.nodeEventSet)
                    }
                } catch (error) {
                    console.error('工作流渲染告警：wf_nodeset 解析失败，节点/连线绑定的js与sql事件将不会执行！', error)
                }
            }
        }
        // 流程图渲染结束、数据初始化后，当前节点未选中则默认选中开始节点
        if (!this.stateData.wfNodeSet.curSelectedNodeId) {
            const startNode = parseWfGraphData.nodes.find(item => item.type === 'custom-start')
            this.stateData.wfNodeSet.nodeType = startNode?.type
            this.stateData.wfNodeSet.curSelectedNodeId = startNode?.id
            if (this.stateData.wfNodeSet.curSelectedNodeId && this.stateData.wfNodeSet.nodeType) {
                this.changeNodeStatus(startNode?.type, startNode?.id, 'passing')
            }
        }
        // 最后回显审批节点、连线历史状态：数据可能为空或存在缺字段的脏数据，需防御避免渲染中断(F14)；
        // 同时保存为当前审批实例的真实轨迹快照(approve_action_params)，退回(wfBack)依赖它判断实际走过的连线(F21)
        const approveNodeLineChangeStatusParams = wfRenderNeedData.approveNodeLineChangeStatusParams || []
        this.stateData.approveActionParams = approveNodeLineChangeStatusParams
        approveNodeLineChangeStatusParams.forEach(item => {
            if (!item || !item.node_type || !item.ele_id) {
                return
            }
            this.changeNodeStatus(item.node_type, item.ele_id, item.status)
        })
    }

    /* ==================== 6. 审批动作入口 ==================== */

    // 弹窗选择流程节点(合并节点多选退回等场景)
    showSelectNodeDialog(nodes) {
        if (this.selectWfNodeDialogCallback) {
            return this.selectWfNodeDialogCallback(nodes)
        }
        return new Promise((resolve) => {
            this.stateData.selectNodeDialog.isShow = true
            this.stateData.selectNodeDialog.propWfNodes = nodes
            this.stateData.selectNodeDialog.mode = 'more'
            this.stateData.selectNodeDialog.resolve = resolve
        })
    }

    // 弹窗-被选中的流程节点-回调处理
    wfNodeSelectedCallback(selectedNodes) {
        if (this.stateData.selectNodeDialog.resolve) {
            this.stateData.selectNodeDialog.resolve(selectedNodes)
        }
    }

    // 预执行当前节点绑定的审批动作js事件：不推进流程、不提交数据。
    // 用途：业务表单edit保存前调用——审批链路是 fConfirm(表单edit落库) 成功后才触发 fWfAction(内部才执行js)，
    // 若不预执行，js表达式修改的表单字段值不会随edit接口落库。
    // 单次执行保证：预执行是当前节点绑定js的唯一一次真执行，每个元素的执行结果(eventRes)缓存到
    // preExecEventResMap；正式推进(doWfBack/doWfNext)命中缓存直接回放结果、不再执行js，
    // 因此js的任何副作用(表单赋值、console.log、外部调用等)都只发生一次，无需使用者做幂等约定；
    // 缓存在整条递归链结束(wfAction顶层finally)时清理，递归到的其他节点不在缓存中、正常真执行。
    fWfPreExecEvents(action) {
        const curNodeItem = this.getCurNodeInfo(this.stateData.wfNodeSet.curSelectedNodeId)
        if (!curNodeItem.id) return
        const bindEleIds = [{ type: curNodeItem.type, id: curNodeItem.type + curNodeItem.id }]
        if (action === 'wfBack') {
            for (const preLine of curNodeItem.properties.linesPre) bindEleIds.push({ type: 'preLine', id: preLine })
        } else {
            for (const nextLine of curNodeItem.properties.linesNext) bindEleIds.push({ type: 'nextLine', id: nextLine })
        }
        this.preExecEventResMap = new Map()
        for (const item of this.getCurNodeBindEvents(action, bindEleIds)) {
            this.preExecEventResMap.set(item.id, this.execJsExpr(action, item.actionEvent))
        }
    }

    // 获取元素js表达式执行结果：预执行缓存命中则回放结果不再执行js(保证副作用单次生效)；
    // 未命中(如分叉/合并递归到的其他节点、未预执行过的元素)则真执行。
    // 仅限同意推进链路(doWfNext)使用；退回链路(doWfBack)无预执行，在其内部自行前置真执行
    fGetEventRes(action, item) {
        const cachedRes = this.preExecEventResMap ? this.preExecEventResMap.get(item.id) : undefined
        return cachedRes === undefined ? this.execJsExpr(action, item.actionEvent) : cachedRes
    }

    // 工作流动作入口(包装器)：维护整条递归调用链的深度计数——分支、合并等多步场景会在内部
    // 递归调用本方法，只有在最外层动作全部执行结束后，才清空节点/连线状态数组，
    // 保证每次提交给后端的 node_line_change_params 都是完整的最新状态(F8/F3)
    async wfAction(action = '', nodeId = '', allowBackNodes = [], wf_approve_no = '', wf_approve_ideas = '', approveSubjectNode = null, inheritedSqlExprItems = []) {
        this.wfActionDepth = (this.wfActionDepth || 0) + 1
        try {
            return await this.wfActionInner(action, nodeId, allowBackNodes, approveSubjectNode, inheritedSqlExprItems)
        } finally {
            this.wfActionDepth -= 1
            if (this.wfActionDepth <= 0) {
                this.wfActionDepth = 0
                this.stateData.wfNodeSet.nodeLineChangeParams = []
                this.preExecEventResMap = null   // 整条递归链结束，清理js预执行结果缓存
            }
        }
    }

    // 动作分发：按 action 路由到对应的处理方法
    async wfActionInner(action, nodeId, allowBackNodes, approveSubjectNode, inheritedSqlExprItems) {
        const curNodeItem = this.getCurNodeInfo(nodeId || this.stateData.wfNodeSet.curSelectedNodeId)
        // 提交主体：分支/合并等自动节点自身不产生审批动作，其提交记录沿用触发本次动作的真实审批节点(F2/F6)
        const subjectNode = approveSubjectNode || curNodeItem
        if (curNodeItem.type === 'custom-stop') {
            commonFunc.Curd.FailTips("当前流程已经结束，不允许进行任何操作")
            return
        }
        switch (action) {
            case 'wfBack':
                return await this.doWfBack(action, curNodeItem, allowBackNodes, subjectNode, inheritedSqlExprItems)
            case 'wfSave':
                return this.doWfSave(curNodeItem)
            case 'wfBeforeNext':
                return this.doWfBeforeNext(curNodeItem)
            case 'wfNext':
            case 'wfNextAfter':
                return await this.doWfNext(action, curNodeItem, subjectNode, inheritedSqlExprItems)
            case 'passing':
                return this.changeNodeStatus(curNodeItem.type, curNodeItem.id, 'passing')
            case 'fBackToStart':
                return this.doRecall('fBackToStart', curNodeItem)
            case 'wfRecall':
                return this.doRecall('wfRecall', curNodeItem)
            default:
                console.log("wf 未知操作 action：", action)
        }
    }

    // 退回：普通节点退回到当前实例实际走过的前置节点(F21)；合并节点支持多选分支同时退回(F9/F10/F11)
    async doWfBack(action, curNodeItem, allowBackNodes, subjectNode, inheritedSqlExprItems) {
        if (curNodeItem.type === 'custom-start') {
            commonFunc.Curd.FailTips("当前流程已经到达开始节点，不允许继续退回")
            return
        }
        // 收集退回涉及的前置连线(id为 nodeEventSet 中的完整键：type + 原始id)
        let curNodeBindEleIds = [{ type: curNodeItem.type, id: curNodeItem.type + curNodeItem.id }]
        if (curNodeItem.type === 'custom-merge') {
            // 合并节点：只收集与 allowBackNodes 中节点相关的连线；
            // allowBackNodes 为空时求交集必然为空，会导致退回操作静默失效，显式拦截并提示(F9)
            if (!allowBackNodes || allowBackNodes.length === 0) {
                commonFunc.Curd.FailTips("请选择要退回的分支节点")
                return
            }
            (curNodeItem.properties.linesPre || []).forEach(line => {
                const isRelatedLine = allowBackNodes.some(node => this.getCurNodeInfo(node.id).properties.linesNext.includes(line))
                if (isRelatedLine) curNodeBindEleIds.push({ type: 'preLine', id: line })
            })
        } else {
            // 非合并节点：只收集当前审批实例实际走过的前置连线(F21)，不能直接使用全部 linesPre——
            // 多条前置连线时图上共享的 status 无法区分当前实例实际走过的路径，退回会退到错误节点
            const passedPreLineIds = this.getPassedPreLineIds(curNodeItem.properties.linesPre || [])
            if (passedPreLineIds.length === 0) {
                commonFunc.Curd.FailTips("未找到当前流程实际走过的前置连线，无法执行退回")
                return
            }
            passedPreLineIds.forEach(line => curNodeBindEleIds.push({ type: 'preLine', id: line }))
        }
        // 递归链路上的sql继承(F19)：外层帧(真实审批节点)已收集的sql表达式随递归传入，
        // 与本帧收集的合并后统一随最终提交发送给后端；快照拷贝隔离，避免递归帧的
        // sqlCodeReplaced 赋值污染外层帧数据
        let filterSqlExprItems = (inheritedSqlExprItems || []).map(sqlItem => ({ ...sqlItem }))
        curNodeBindEleIds = this.getCurNodeBindEvents(action, curNodeBindEleIds)
        // 必须在进入处理循环之前把所有元素绑定的sql事件一次性收集完毕(F19)：
        // 循环内处理完首条通过校验的连线即提交/递归，届时再逐个收集会丢失后续元素的sql
        for (let item of curNodeBindEleIds) {
            filterSqlExprItems.push(...item.actionEventForSql)
        }
        // 同理(F19)：进入处理循环前统一执行所有元素的js表达式并暂存结果——普通节点退回处理完
        // 首条通过校验的连线即提交并break跳出循环，排在后面的连线元素轮不到执行；且js副作用
        // (如修改表单字段供sql变量替换)必须在提交前生效。退回链路无预执行，此处总是真执行，
        // 不查预执行缓存，避免残留缓存命中同id元素导致js被跳过
        const eleJsResMap = new Map()
        for (let item of curNodeBindEleIds) {
            eleJsResMap.set(item.id, this.execJsExpr(action, item.actionEvent))
        }
        // 合并节点多选退回：原实现每处理一条分支连线就提交一次后端，会把同一次操作拆成多次提交、
        // 状态相互覆盖；改为先累积所有分支的最新状态与退回目标节点审批信息，循环结束后统一提交一次(F10/F11)
        let mergeBackCommitParams = null
        let mergeBackNextNodeParamsList = []
        for (let item of curNodeBindEleIds) {
            const eventRes = eleJsResMap.get(item.id)
            // 节点元素(非preLine)：只执行其绑定的js事件副作用(如修改表单字段)，不参与退回推进，静默跳过；
            // 连线元素：js表达式返回false时拦截推进并记录日志
            if (item.type !== 'preLine') continue
            if (!eventRes) {
                console.log("当前节点前面的连线表达式返回了false，不允许继续执行：", eventRes)
                continue
            }
            this.changeNodeStatus(curNodeItem.type, curNodeItem.id, 'back')
            this.changeNodeStatus('polyline', this.getEleOriginId(item.id), 'back')
            const tmpPreNode = this.getPreNodeInfoByLineId(this.getEleOriginId(item.id))
            this.stateData.wfNodeSet.nodeType = tmpPreNode.type
            this.stateData.wfNodeSet.curSelectedNodeId = tmpPreNode.id
            let finalSendParams = {
                approve_action: this.buildApproveAction(subjectNode, action, false),
                sql_expr: this.buildSqlExprSnapshot(filterSqlExprItems),
                next_node_approve_params: this.buildNextNodeParams(tmpPreNode),
                next_node_approve_params_list: [],  // 合并节点多选退回时，在循环结束后统一填充全部退回目标节点(F11)
                current_wf_graph_data: this.fWfGetCurrentGraphData(),
                node_line_change_params: []
            }
            if (tmpPreNode.type === 'custom-diverge') {
                // 分支节点为自动节点，递归退回时沿用真实审批节点作为提交主体(F2)；
                // 递归时带上当前帧已收集的sql表达式快照，避免随被丢弃的finalSendParams丢失(F19)
                await this.wfAction(action, tmpPreNode.id, [], '', '', subjectNode, [...finalSendParams.sql_expr])
            } else if (tmpPreNode.type === 'custom-merge') {
                // 退回目标为合并节点：弹窗让用户选择要退回的分支节点，再递归到合并节点处理(F2/F19)
                const divergeNode = this.getPreNodeInfoByLineId(this.getEleOriginId(item.id))
                const preNodes = (divergeNode.properties.nodesPre || []).map(nodeItem => {
                    const nodeInfo = this.getCurNodeInfo(nodeItem.nodeId)
                    return { id: nodeInfo.id, title: nodeInfo.text.value || '', type: nodeInfo.type }
                })
                const selectedNodes = await this.showSelectNodeDialog(preNodes)
                await this.wfAction(action, tmpPreNode.id, selectedNodes, '', '', subjectNode, [...finalSendParams.sql_expr])
            } else {
                this.changeNodeStatus(tmpPreNode.type, tmpPreNode.id, 'passing')
                if (curNodeItem.type === 'custom-merge') {
                    // 合并节点多选退回：暂存本次分支参数，待所有选中分支处理完再统一提交(F10/F11)
                    mergeBackCommitParams = finalSendParams
                    mergeBackNextNodeParamsList.push(finalSendParams.next_node_approve_params)
                } else {
                    // 快照隔离：提交当前已累积的状态，后续分支的变更不会影响本次已提交内容(F4)
                    finalSendParams.node_line_change_params = [...this.stateData.wfNodeSet.nodeLineChangeParams]
                    await this.commitWf(finalSendParams)
                    break
                }
            }
        }
        if (mergeBackCommitParams) {
            // 汇总所有已退回分支的最新状态与sql表达式，一次性提交给后端(F10)；
            // 把用户选中的所有退回目标节点审批信息通过列表提交，由后端在同一流程内
            // 为每个目标各创建一条进行中的当前步骤(F11)
            mergeBackCommitParams.sql_expr = this.buildSqlExprSnapshot(filterSqlExprItems)
            mergeBackCommitParams.next_node_approve_params_list = mergeBackNextNodeParamsList
            mergeBackCommitParams.next_node_approve_params = mergeBackNextNodeParamsList[mergeBackNextNodeParamsList.length - 1] || mergeBackCommitParams.next_node_approve_params
            mergeBackCommitParams.node_line_change_params = [...this.stateData.wfNodeSet.nodeLineChangeParams]
            mergeBackCommitParams.current_wf_graph_data = this.fWfGetCurrentGraphData()
            await this.commitWf(mergeBackCommitParams)
        }
    }

    // 保存：表单数据 + 当前审批意见(不推进流程)
    doWfSave(curNodeItem) {
        const formData = this.propFormPage.value.curdFormData
        const baseInfo = this.stateData.wfBaseInfoSet
        const saveParams = {
            wf_approve_ideas: formData.approve_ideas,
            form_id_uuid: formData.form_id_uuid,
            wf_commit_user_id: formData.wf_commit_user_id,
            wf_commit_user_info: formData.wf_commit_user_info,
            wf_no: baseInfo.wfNo,
            wf_name: baseInfo.wfName,
            wf_version: baseInfo.wfVersion,
            wf_approve_no: formData.approve_no,
            wf_approve_title: formData.title,
            approve_method: baseInfo.approveMethod,
            wf_node_id: curNodeItem.id,
            wf_approve_step_current_id: this.stateData.wfNodeSet.wfApproveStepCurrentId,
            wf_node_type: curNodeItem.type,
            wf_node_title: curNodeItem.text.value || '',
            is_view: 1,
            wf_action: 'wfSave',
            approve_ideas: formData.approve_ideas,
            addition_user_ids: formData.addition_user_ids,
            page_code: formData.form_page_code,
            mention_user_ids: formData.mention_user_ids,
            sql_code: this.getCurNodeBindSql('wfSave', [{ type: curNodeItem.type, id: curNodeItem.type + curNodeItem.id }]),
        }
        this.sqlEncode(saveParams)
        WfSave(saveParams).then(res => {
            if (res.data.code === 200) {
                commonFunc.Curd.SuccessTips('保存工作流成功')
            }
        }).catch(errResp => {
            commonFunc.Curd.FailTips("后台保存工作流失败：" + errResp.response.data.msg)
        })
    }

    // 流程加签(前置)：调整审批顺序(不推进流程)
    doWfBeforeNext(curNodeItem) {
        const formData = this.propFormPage.value.curdFormData
        const addApproveUserParams = {
            wf_approve_step_current_id: this.stateData.wfNodeSet.wfApproveStepCurrentId,
            wf_approve_no: formData.approve_no,
            addition_user_ids: formData.addition_user_ids,
            wf_approve_ideas: formData.approve_ideas,
            sql_code: this.getCurNodeBindSql('wfBeforeNext', [{ type: curNodeItem.type, id: curNodeItem.type + curNodeItem.id }]),
        }
        this.sqlEncode(addApproveUserParams)
        WfAddApproveUser(addApproveUserParams).then(res => {
            if (res.data.code === 200) {
                commonFunc.Curd.SuccessTips('流程加签(前置) 成功，已经自动调整流程审批顺序')
            }
        }).catch(errResp => {
            commonFunc.Curd.FailTips("流程加签(前置) 失败：" + errResp.response.data.msg)
        })
    }

    // 提交推进：普通节点取第一条通过校验的出线提交后中断(条件分支由连线js表达式决定)；
    // 分支节点(custom-diverge)无条件全量分叉：累积所有通过校验的出线目标，循环结束后只提交一次(F18)
    async doWfNext(action, curNodeItem, subjectNode, inheritedSqlExprItems) {
        let curNodeBindEleIds = [{ type: curNodeItem.type, id: curNodeItem.type + curNodeItem.id }]
        for (let nextLine of curNodeItem.properties.linesNext) {
            curNodeBindEleIds.push({ type: 'nextLine', id: nextLine })
        }
        curNodeBindEleIds = this.getCurNodeBindEvents(action, curNodeBindEleIds)
        // 递归链路上的sql继承(F19)：外层帧已收集的sql随递归传入并快照隔离；
        // 处理循环内首条通过校验的连线即提交/递归，处理循环前必须一次性收集全部元素的sql事件
        let filterSqlExprItems = (inheritedSqlExprItems || []).map(sqlItem => ({ ...sqlItem }))
        for (let item of curNodeBindEleIds) {
            filterSqlExprItems.push(...item.actionEventForSql)
        }
        // 记录是否存在连线事件、以及是否至少有一条连线表达式通过，
        // 供循环结束后统一告警使用(避免只看最后一条连线导致误判)(F12)
        const hasNextLine = curNodeItem.properties.linesNext.length > 0
        let anyLinePassed = false

        // 【分支节点】无条件全量分叉：由后端在同一流程内为每个目标各创建一条进行中的当前步骤，
        // 避免每条出线各自提交一次导致后端生成多个流程编号、流程被拆散(F18)
        if (curNodeItem.type === 'custom-diverge') {
            const divergeNextNodeParamsList = []
            for (let item of curNodeBindEleIds) {
                const eventRes = this.fGetEventRes(action, item)
                if (item.type !== 'nextLine' || !eventRes) continue
                anyLinePassed = true
                const tmpNextNode = this.getNextNodeInfoByLineId(this.getEleOriginId(item.id))
                // 分支节点的出线指向分支/合并节点时，无法与批量提交合并，逐个递归处理
                if (tmpNextNode.type === 'custom-diverge' || tmpNextNode.type === 'custom-merge') {
                    this.changeNodeStatus(curNodeItem.type, curNodeItem.id, 'passed')
                    this.changeNodeStatus('polyline', this.getEleOriginId(item.id), 'passed')
                    this.stateData.wfNodeSet.nodeType = tmpNextNode.type
                    this.stateData.wfNodeSet.curSelectedNodeId = tmpNextNode.id
                    // 递归时带上当前帧已收集的sql表达式快照，避免随被丢弃的finalSendParams丢失(F19)
                    await this.wfAction(action, tmpNextNode.id, [], '', '', subjectNode, [...filterSqlExprItems])
                    continue
                }
                const tmpNextNodeStatusCode = (tmpNextNode.type === 'custom-stop') ? 'passed' : 'passing'
                this.changeNodeStatus(curNodeItem.type, curNodeItem.id, 'passed')
                this.changeNodeStatus('polyline', this.getEleOriginId(item.id), 'passed')
                this.changeNodeStatus(tmpNextNode.type, tmpNextNode.id, tmpNextNodeStatusCode)
                this.stateData.wfNodeSet.nodeType = tmpNextNode.type
                this.stateData.wfNodeSet.curSelectedNodeId = tmpNextNode.id
                // 累积分叉目标(结构与单目标 next_node_approve_params 保持一致)
                divergeNextNodeParamsList.push(this.buildNextNodeParams(tmpNextNode))
            }
            if (hasNextLine && !anyLinePassed) {
                alert("流程节点连线javascript事件表达式至少有一个需要返回 true,流程才能继续提交")
                return
            }
            if (divergeNextNodeParamsList.length > 0) {
                await this.commitWf({
                    approve_action: this.buildApproveAction(subjectNode, action),
                    sql_expr: this.buildSqlExprSnapshot(filterSqlExprItems),   // 白名单快照(F20)
                    next_node_approve_params: divergeNextNodeParamsList[0],    // 兼容旧后端
                    next_node_approve_params_list: divergeNextNodeParamsList,  // 分支多目标
                    current_wf_graph_data: this.fWfGetCurrentGraphData(),
                    node_line_change_params: [...this.stateData.wfNodeSet.nodeLineChangeParams]
                })
            }
            return
        }

        // 【普通节点】取第一条通过校验的出线提交后中断
        for (let item of curNodeBindEleIds) {
            const eventRes = this.fGetEventRes(action, item)
            if (item.type !== 'nextLine' || !eventRes) continue
            anyLinePassed = true
            const tmpNextNode = this.getNextNodeInfoByLineId(this.getEleOriginId(item.id))
            let finalSendParams = {
                approve_action: this.buildApproveAction(subjectNode, action),
                sql_expr: this.buildSqlExprSnapshot(filterSqlExprItems),   // 白名单快照(F20)
                next_node_approve_params: this.buildNextNodeParams(tmpNextNode),
                current_wf_graph_data: this.fWfGetCurrentGraphData(),
                node_line_change_params: []
            }
            const tmpNextNodeStatusCode = (tmpNextNode.type === 'custom-stop') ? 'passed' : 'passing'
            this.stateData.wfNodeSet.nodeType = tmpNextNode.type
            this.stateData.wfNodeSet.curSelectedNodeId = tmpNextNode.id
            this.changeNodeStatus(curNodeItem.type, curNodeItem.id, 'passed')
            this.changeNodeStatus('polyline', this.getEleOriginId(item.id), 'passed')

            if (tmpNextNode.type === 'custom-diverge') {
                // 分支节点为自动节点，递归推进时沿用真实审批节点作为提交主体(F2)，sql随递归继承(F19)
                await this.wfAction(action, tmpNextNode.id, [], '', '', subjectNode, [...filterSqlExprItems])
            } else if (tmpNextNode.type === 'custom-merge') {
                // 必须所有入线均为 passed 才允许推进合并节点(F5/F7)；
                // 找不到连线说明图数据异常，不能视为已通过
                let allMergeNodePreLinesPassed = true
                for (let lineId of (tmpNextNode.properties.linesPre || [])) {
                    const lineModel = this.wfRef.getEdgeModelById(this.getEleOriginId(lineId))
                    if (!lineModel || lineModel.properties?.status !== 'passed') {
                        allMergeNodePreLinesPassed = false
                        break
                    }
                }
                if (allMergeNodePreLinesPassed) {
                    // 汇合完成：提交主体仍为最后完成的分支节点，而不是自动的合并节点(F6)
                    await this.wfAction(action, tmpNextNode.id, [], '', '', subjectNode, [...filterSqlExprItems])
                } else {
                    // 仍有分支未完成：仅提交当前分支的完成状态，不推进合并节点(F7)
                    this.changeNodeStatus(tmpNextNode.type, tmpNextNode.id, 'passing')
                    finalSendParams.node_line_change_params = [...this.stateData.wfNodeSet.nodeLineChangeParams]
                    await this.commitWf(finalSendParams)
                }
            } else {
                this.changeNodeStatus(tmpNextNode.type, tmpNextNode.id, tmpNextNodeStatusCode)
                finalSendParams.node_line_change_params = [...this.stateData.wfNodeSet.nodeLineChangeParams]
                await this.commitWf(finalSendParams)
                break
            }
        }
        if (hasNextLine && !anyLinePassed) {
            alert("流程节点连线javascript事件表达式至少有一个需要返回 true,流程才能继续提交")
        }
    }

    // 撤回类操作：fBackToStart=退回到发起节点(back_to=0)；wfRecall=撤回一步(back_to=1)
    doRecall(action, curNodeItem) {
        if (action === 'fBackToStart' && curNodeItem.type === 'custom-start') {
            commonFunc.Curd.FailTips("开始节点继续退回")
            return
        }
        const formData = this.propFormPage.value.curdFormData
        const backTo = action === 'fBackToStart' ? 0 : 1
        const params = {
            back_to: backTo,
            wf_approve_step_current_id: this.stateData.wfNodeSet.wfApproveStepCurrentId,
            wf_approve_no: formData.approve_no,
            node_type: curNodeItem.type,
        }
        if (backTo === 0) {
            params.approve_ideas = formData.approve_ideas
            params.mention_user_ids = formData.mention_user_ids
        }
        const successTips = backTo === 0 ? '退回到发起节点成功' : '工作流撤回成功'
        const failTips = backTo === 0 ? '退回到发起节点失败：' : '撤回操作失败：'
        this.sqlEncode(params)
        WfRecall(params).then(res => {
            if (res.data.code === 200) {
                commonFunc.Curd.SuccessTips(successTips)
                this.stateData.wfNodeSet.nodeLineChangeParams = []
                if (backTo === 0) this.propFormPage.value.curdFormData.mention_user_ids = ''
            }
        }).catch(errResp => {
            commonFunc.Curd.FailTips(failTips + errResp.response.data.msg)
            this.stateData.wfNodeSet.nodeLineChangeParams = []
            if (backTo === 0) this.propFormPage.value.curdFormData.mention_user_ids = ''
        })
    }

    /* ==================== 7. SQL 参数加解密 ==================== */
    // 字符串级编码：
    // UTF-16 码元 -> 逗号分隔的数字文本 -> btoa 标准 base64 -> base64url（去掉 = 填充）
    sqlEncodeString(sqlExpr = '') {
        if (typeof sqlExpr !== 'string' || sqlExpr === '') return sqlExpr

        const codeUnits = []
        for (let i = 0; i < sqlExpr.length; i++) {
            // charCodeAt 取的是 UTF-16 码元，中文、emoji 都能覆盖
            codeUnits.push(sqlExpr.charCodeAt(i))
        }

        // btoa 只接受 Latin1；这里传入的是纯数字和逗号，不会触发非 ASCII 异常。
        // 转成 base64url 后只保留 [A-Za-z0-9_-]，
        // 彻底避开 form-urlencoded 中 + 被解析成空格的问题。
        return btoa(codeUnits.join(','))
            .replace(/\+/g, '-')
            .replace(/\//g, '_')
            .replace(/=+$/g, '')
    }

    // 解码还原 sql：仅用于前端测试编码/解码是否正确，业务流程不依赖本方法。
    // 同时兼容 base64url 和标准 base64。
    sqlDecode(encodedSqlExpr = '') {
        if (typeof encodedSqlExpr !== 'string' || encodedSqlExpr === '') {
            return encodedSqlExpr
        }

        let base64 = encodedSqlExpr.replace(/-/g, '+').replace(/_/g, '/')
        const remainder = base64.length % 4
        if (remainder === 1) {
            throw new Error('sqlDecode: 非法的 base64/base64url 编码')
        }
        if (remainder > 0) {
            base64 += '='.repeat(4 - remainder)
        }

        const asciiText = atob(base64)
        if (asciiText === '') return ''

        const chars = []
        for (const codeText of asciiText.split(',')) {
            if (!/^\d+$/.test(codeText)) {
                throw new Error('sqlDecode: 非法的字符码')
            }
            const code = Number(codeText)
            if (code < 0 || code > 0xFFFF) {
                throw new Error('sqlDecode: 字符码超出 UTF-16 范围')
            }
            chars.push(String.fromCharCode(code))
        }
        return chars.join('')
    }

    // 提交参数编码入口：递归遍历对象/数组，把 sqlCode、sqlCodeReplaced、sql_code
    // 对应的明文 sql 就地替换为编码后的字符串。
    // 只遍历对象键，不解析 wf_graph/wf_node_set 等 JSON 字符串。
    sqlEncode(finalSendParams) {
        const encodeSqlKeys = (target, seen) => {
            if (!target || typeof target !== 'object') return
            if (seen.has(target)) return
            seen.add(target)

            if (Array.isArray(target)) {
                for (const item of target) {
                    encodeSqlKeys(item, seen)
                }
                return
            }

            for (const key of Object.keys(target)) {
                const value = target[key]
                if (SQL_ENCODE_KEYS.includes(key) && typeof value === 'string' && value !== '') {
                    target[key] = this.sqlEncodeString(value)
                } else if (value && typeof value === 'object') {
                    encodeSqlKeys(value, seen)
                }
            }
        }

        encodeSqlKeys(finalSendParams, new WeakSet())
        return finalSendParams
    }

    
}
