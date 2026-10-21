/**
 * 工作流驱动业务图处理类
 * 负责处理工作流相关的所有业务逻辑
 */
import WfNodeLineStatus from './wf_node_line_status.js'
import { WfHandlerAction, WfSave, WfRecall, WfAddApproveUser } from '@/api/wf/approve_action'
import commonFunc from '@/libs/common_func'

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

    getCurNodeInfo(nodeId = '') {
        let tmpNodeItem = {}
        for (let item of this.wfRef.getGraphData().nodes) {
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
        return tmpNodeItem
    }

    getCurLineInfo(lineId = '') {
        let tmpLineItem = {}
        for (let item of this.wfRef.getGraphData().edges) {
            if (item.id === lineId) {
                tmpLineItem = item
                break
            }
        }
        return tmpLineItem
    }

    getNextNodeInfoByLineId(lineId = '') {
        let tmpNodeItem = {}
        for (let item of this.wfRef.getGraphData().edges) {
            if (item.id === lineId) {
                tmpNodeItem = this.getCurNodeInfo(item.targetNodeId)
                break
            }
        }
        return tmpNodeItem
    }

    // 获取节点相关的审批人信息
    getNodeApproverInfo(nodeId = '') {
        let tmpNodeItem = this.stateData.wfNodeSet.nodeJoinUsersSet.get(nodeId)
        console.log("nodeId:", nodeId, "节点相关的审批人信息：", tmpNodeItem)
        return tmpNodeItem
    }

    getPreNodeInfoByLineId(lineId = '') {
        let tmpNodeItem = {}
        for (let item of this.wfRef.getGraphData().edges) {
            if (item.id === lineId) {
                tmpNodeItem = this.getCurNodeInfo(item.sourceNodeId)
                break
            }
        }
        return tmpNodeItem
    }

    // 获取当前审批实例实际走过(status=passed)的前置连线id列表(F21)
    // 判定依据：后端接口返回的 approve_action_params(renderWfGraph 时存入 stateData.approveActionParams)，
    // 它记录的是本次流程实例每个元素的真实动作轨迹；
    // linesPre 中带 polyline 前缀，approve_action_params.ele_id 为原始id，匹配前需先去前缀
    getPassedPreLineIds(preLineIds = []) {
        const actionParams = this.stateData.approveActionParams || []
        return (preLineIds || []).filter(lineId => {
            const originId = this.getEleOriginId(lineId)
            return actionParams.some(item =>
                item.node_type === 'polyline' && item.ele_id === originId && item.status === 'passed'
            )
        })
    }

    // 替换sql表达式中的 ${} 变量，获取最终的sql表达式
    // sql表达式： select  id,user_name,real_name  from  tb_users   where   id  not in (  ${propFormPage.value.curdFormData.id}   ) 
    // ${propFormPage.value.curdFormData.id}  表示js变量 ，需要从当前类 this.propFormPage 中解析出实际值
    // 最终返回解析后的实际sql语句
    replaceSqlExprVar(sqlExpr = '') {
        // console.log("替换前的sql:", sqlExpr)
        if (sqlExpr === '') return ''

        let finalSqlExpr = sqlExpr
        // 使用正则表达式匹配 $ { } 格式的变量，支持 $ { 字段名 } 形式（$和{之间、{}内部可能有空格）
        finalSqlExpr = finalSqlExpr.replace(/\$\s*\{\s*([^}]+)\s*\}/g, (match, varPath) => {
            const varPathTrimmed = varPath.trim()
            let currentValue

            if (varPathTrimmed === 'propFormPage.value') {
                currentValue = this.propFormPage.value
            } else if (varPathTrimmed.startsWith('propFormPage.value.')) {
                const subPath = varPathTrimmed.substring('propFormPage.value.'.length)
                currentValue = this.propFormPage.value
                if (currentValue && subPath) {
                    const subParts = subPath.split('.')
                    for (let part of subParts) {
                        if (currentValue && typeof currentValue === 'object' && part in currentValue) {
                            currentValue = currentValue[part]
                        } else {
                            currentValue = undefined
                            break
                        }
                    }
                }
            } else if (varPathTrimmed === 'curLoginUserInfo') {
                currentValue = this.curLoginUserInfo
            } else if (varPathTrimmed.startsWith('curLoginUserInfo.')) {
                const fieldName = varPathTrimmed.substring('curLoginUserInfo.'.length)
                currentValue = this.curLoginUserInfo?.[fieldName]
            } else {
                // 如果不是 propFormPage.value 开头的变量，尝试从 window 对象中获取
                currentValue = window[varPathTrimmed]
            }

            // 处理不同类型的变量值
            // 注释掉针对 string 类型自动追加 '' ，这样就可以处理如下格式：
            //  UPDATE   tb_demo001   set  status=4 , remark ='初审节点连接线上的sql ====> ${propFormPage.value.curdFormData.id} '   where   id >= ${propFormPage.value.curdFormData.id}  
            // if (typeof currentValue === 'string') {
            //     // 字符串类型需要添加单引号
            //     return `'${currentValue}'`
            // } 
            if (typeof currentValue === 'object' && currentValue !== null) {
                // 对象类型转换为 JSON 字符串
                return `'${JSON.stringify(currentValue)}'`
            } else if (typeof currentValue === 'undefined' || currentValue === null) {
                // 未定义或 null 值转换为 NULL
                return 'NULL'
            } else {
                // 其他类型（数字、布尔等）直接转换为字符串
                return String(currentValue)
            }
        })
        // console.log("实际替换后的sql语句：", finalSqlExpr)
        return finalSqlExpr
    }

    // 执行js表达式
    execJsExpr(action, actionEvent) {
        if (actionEvent.length === 0) return true

        let finalResult = false
        for (let item of actionEvent) {
            if (item.type === action) {
                if (item.jsCode) {
                    try {
                        let processedCode = item.jsCode.replace(/\{\{([^}]+)\}\}/g, (match, varPath) => {
                            const varPathTrimmed = varPath.trim()
                            let currentValue

                            if (varPathTrimmed === 'propFormPage.value') {
                                currentValue = this.propFormPage.value
                            } else if (varPathTrimmed.startsWith('propFormPage.value.')) {
                                const subPath = varPathTrimmed.substring('propFormPage.value.'.length)
                                currentValue = this.propFormPage.value
                                if (currentValue && subPath) {
                                    const subParts = subPath.split('.')
                                    for (let part of subParts) {
                                        if (currentValue && typeof currentValue === 'object' && part in currentValue) {
                                            currentValue = currentValue[part]
                                        } else {
                                            currentValue = undefined
                                            break
                                        }
                                    }
                                }
                            } else {
                                currentValue = window[varPathTrimmed]
                            }

                            if (typeof currentValue === 'string') {
                                return `'${currentValue}'`
                            } else if (typeof currentValue === 'object' && currentValue !== null) {
                                return JSON.stringify(currentValue)
                            } else if (typeof currentValue === 'undefined') {
                                return 'undefined'
                            } else {
                                return String(currentValue)
                            }
                        })

                        console.log("处理后的JS代码:", processedCode)

                        const func = new Function('propFormPage', processedCode)
                        const result = func(this.propFormPage)
                        // 只要js代码执行没有抛出异常，就视为执行成功返回true；
                        // 如果代码显式return了值，则按该值的布尔结果判断（如 return false 可拦截）
                        finalResult = result === undefined ? true : Boolean(result)
                        console.log("JS表达式执行结果:", finalResult)

                    } catch (error) {
                        console.error("执行JS表达式时出错:", error)
                        finalResult = false
                    }
                }
            }
        }
        return finalResult
    }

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

    wfNodeSelectedCallback(selectedNodes) {
        if (this.stateData.selectNodeDialog.resolve) {
            this.stateData.selectNodeDialog.resolve(selectedNodes)
        }
    }

    // 工作流动作入口（包装器）
    // 维护整条递归调用链的深度计数：分支、合并等多步场景会在内部递归调用本方法，
    // 只有在最外层动作全部执行结束后，才清空节点/连线状态数组，
    // 保证每次提交给后端的 node_line_change_params 都是完整的最新状态（F8/F3）
    async wfAction(action = '', nodeId = '', allowBackNodes = [], wf_approve_no = '', wf_approve_ideas = '', approveSubjectNode = null, inheritedSqlExprItems = []) {
        this.wfActionDepth = (this.wfActionDepth || 0) + 1
        try {
            return await this.wfActionInner(action, nodeId, allowBackNodes, wf_approve_no, wf_approve_ideas, approveSubjectNode, inheritedSqlExprItems)
        } finally {
            this.wfActionDepth -= 1
            if (this.wfActionDepth <= 0) {
                this.wfActionDepth = 0
                this.stateData.wfNodeSet.nodeLineChangeParams = []
            }
        }
    }

    async wfActionInner(action = '', nodeId = '', allowBackNodes = [], wf_approve_no = '', wf_approve_ideas = '', approveSubjectNode = null, inheritedSqlExprItems = []) {
        console.log("当前节点记录的参数：", nodeId ? nodeId : this.stateData.wfNodeSet.curSelectedNodeId)
        let curNodeItem = this.getCurNodeInfo(nodeId ? nodeId : this.stateData.wfNodeSet.curSelectedNodeId)
        console.log("当前节点信息：", curNodeItem)
        // 提交主体：分支/合并等自动节点自身不产生审批动作，其提交记录需沿用触发本次动作的真实审批节点(F2/F6)
        let subjectNode = approveSubjectNode || curNodeItem
        if (curNodeItem.type === 'custom-stop') {
            commonFunc.Curd.FailTips("当前流程已经结束，不允许进行任何操作")
            return
        }

        let curNodeBindEleIds = []
        let eleItem = { 'type': '', 'id': '', actionEvent: [], actionEventForSql: [] }

        eleItem.type = curNodeItem.type
        eleItem.id = curNodeItem.type + curNodeItem.id
        let tmpItem = Object.assign({}, eleItem)
        curNodeBindEleIds.push(tmpItem)
        let filterSqlExprItems = []  // 后台执行时，需要过滤的SQL表达式项
        let eventRes = false
        switch (action) {
            case 'wfBack':
                console.log("流程退回操作 - back")
                if (curNodeItem.type === 'custom-start') {
                    commonFunc.Curd.FailTips("当前流程已经到达开始节点，不允许继续退回")
                    return
                }
                if (curNodeItem.type === 'custom-merge') {
                    // 合并节点：只添加与allowBackNodes中节点相关的连线
                    let originLineIds = curNodeItem.properties.linesPre || []
                    // allowBackNodes 为空时求交集必然为空，会导致退回操作静默失效；
                    // 这里显式拦截并提示，避免用户误以为操作已生效(F9)
                    if (!allowBackNodes || allowBackNodes.length === 0) {
                        commonFunc.Curd.FailTips("请选择要退回的分支节点")
                        return
                    }
                    console.log("合并节点所有前置连线：", originLineIds)
                    let findIntersectLine = originLineIds.filter((line) => {
                        return allowBackNodes.some((node) => {
                            let tmpAllowBackNode = this.getCurNodeInfo(node.id)
                            return tmpAllowBackNode.properties.linesNext.includes(line)
                        })
                    })
                    console.log("合并节点与用户选择允许退回节点的交集：", findIntersectLine)
                    for (let line of findIntersectLine) {
                        curNodeBindEleIds.push({ 'type': 'preLine', 'id': line })
                    }
                    console.log("求交集的结果：", curNodeBindEleIds)

                } else {
                    // 非合并节点：只收集当前审批实例实际走过的前置连线(F21)
                    // 判定依据：approve_action_params 中 node_type=polyline、ele_id 匹配且 status=passed。
                    // 不能直接使用全部 linesPre：存在多条前置连线时(如 开始->复审 的直连分支线)，
                    // 图上共享的 status 无法区分当前实例实际走过的路径，退回会走错连线退到错误节点
                    let passedPreLineIds = this.getPassedPreLineIds(curNodeItem.properties.linesPre || [])
                    if (passedPreLineIds.length === 0) {
                        commonFunc.Curd.FailTips("未找到当前流程实际走过的前置连线，无法执行退回")
                        return
                    }
                    console.log("当前节点全部前置连线：", curNodeItem.properties.linesPre, "实际走过的前置连线：", passedPreLineIds)
                    for (let preLine of passedPreLineIds) {
                        eleItem.type = 'preLine'
                        eleItem.id = preLine
                        tmpItem = Object.assign({}, eleItem)
                        curNodeBindEleIds.push(tmpItem)
                    }
                }
                // 递归链路上的sql继承(F19)：外层帧(真实审批节点)已收集的sql表达式随递归传入，
                // 与本帧收集的合并后统一随最终提交发送给后端；
                // 否则外层收集的sql会随被丢弃的finalSendParams一起丢失(表现为提交参数中sql_expr为空数组)。
                // 快照隔离：拷贝继承项，避免递归帧的sqlCodeReplaced赋值污染外层帧数据
                filterSqlExprItems = (inheritedSqlExprItems || []).map(sqlItem => ({ ...sqlItem }))
                curNodeBindEleIds = this.getCurNodeBindEvents(action, curNodeBindEleIds)
                console.log("当前节点绑定的信息(元素+事件)：", curNodeBindEleIds)
                // 元素排序是按事件执行序号降序的，连线可能排在节点前面(F19)；
                // 必须在进入处理循环之前把所有元素绑定的sql事件一次性收集完毕，
                // 否则连线先触发递归提交时，排在后面的节点sql尚未收集，会随快照一起丢失
                for (let item of curNodeBindEleIds) {
                    filterSqlExprItems.push(...item.actionEventForSql)
                }
                // 合并节点多选退回：需要同时退回到多个分支节点。
                // 原实现每处理一条分支连线就提交一次后端，会把同一次操作拆成多次提交、状态相互覆盖；
                // 这里改为先累积所有分支的最新状态，循环结束后统一提交一次(F10)
                let mergeBackCommitParams = null
                // 合并节点多选退回：退回目标可能同时存在多个，需要把每个目标节点的审批信息
                // 累积到 next_node_approve_params_list 中，最终随本次提交一次性提交给后端(F11)
                let mergeBackNextNodeParamsList = []
                for (let item of curNodeBindEleIds) {
                    eventRes = this.execJsExpr(action, item.actionEvent)
                    console.log("开始执行元素绑定事件：", item, "执行结果：", eventRes)

                    if (item.type === 'preLine' && eventRes) {
                        this.changeNodeStatus(curNodeItem.type, curNodeItem.id, 'back')
                        this.changeNodeStatus('polyline', this.getEleOriginId(item.id), 'back')
                        let tmpPreNode = this.getPreNodeInfoByLineId(this.getEleOriginId(item.id))
                        console.log("前一个节点信息：", tmpPreNode)
                        let tmpPreApproverInfo = this.getNodeApproverInfo(tmpPreNode.type + tmpPreNode.id)

                        this.stateData.wfNodeSet.nodeType = tmpPreNode.type
                        this.stateData.wfNodeSet.curSelectedNodeId = tmpPreNode.id
                        // 开始构建后端需要记录的参数
                        //1.记录审批操作明细 this.stateData.wfNodeSet.wfApproveStepCurrentId
                        let approveAction = {
                            form_id_uuid: this.propFormPage.value.curdFormData.form_id_uuid,
                            wf_commit_user_id: this.propFormPage.value.curdFormData.wf_commit_user_id,
                            wf_commit_user_info: this.propFormPage.value.curdFormData.wf_commit_user_info,
                            wf_no: this.stateData.wfBaseInfoSet.wfNo,
                            wf_name: this.stateData.wfBaseInfoSet.wfName,
                            wf_version: this.stateData.wfBaseInfoSet.wfVersion,
                            wf_approve_no: this.propFormPage.value.curdFormData.approve_no,
                            wf_approve_title: this.propFormPage.value.curdFormData.title,
                            approve_method: this.stateData.wfBaseInfoSet.approveMethod,
                            wf_node_id: subjectNode.id,
                            wf_approve_step_current_id: this.stateData.wfNodeSet.wfApproveStepCurrentId,
                            wf_node_type: subjectNode.type,
                            wf_node_title: subjectNode.text?.value || '',
                            is_view: 1,
                            wf_action: action,
                            approve_ideas: this.propFormPage.value.curdFormData.approve_ideas,
                            page_code: this.propFormPage.value.curdFormData.form_page_code,
                            mention_user_ids: this.propFormPage.value.curdFormData.mention_user_ids,
                        }
                        // console.log("【退回】记录步骤需要的参数：", approveAction)
                        // 2.过滤出后台需要执行的sql语句表达式（白名单快照，剔除历史遗留大写键，避免提交对象与nodeEventSet共享引用）(F4/F20)
                        let sqlExprSnapshot = this.buildSqlExprSnapshot(filterSqlExprItems)

                        // console.log("【退回】当前节点即将跳转到的前一个节点：", tmpPreNode)
                        // console.log("后台需要执行的sql表达式：", filterSqlExprItems)
                        // 下一个节点的审批人信息(当前节点提交成功后，现在的下一个节点就是最新的当前节点信息)
                        // 3.提交下一个审批节点的sql表达式 - 判断下一个节点的审批人是否存在
                        // console.log("下一个节点的审批人信息：", tmpPreApproverInfo)
                        let filterNextNodeParams = {
                            wf_approve_no: this.propFormPage.value.curdFormData.approve_no,
                            wf_node_type: tmpPreNode.type,
                            wf_node_id: tmpPreNode.id,
                            wf_node_title: tmpPreNode.text.value || '',
                            fk_wf_design_info_id: 0,
                            approve_method: tmpPreApproverInfo.approveMethod || 1,
                            approve_set_user_list: tmpPreApproverInfo.approveUsers.setUserList,
                            approve_set_post_list: tmpPreApproverInfo.approveUsers.setPostList,
                            approve_find_user_by_sql_expr: tmpPreApproverInfo.approveUsers.findUserBySqlExpr,
                            approve_find_user_by_sql_expr_replaced: this.replaceSqlExprVar(tmpPreApproverInfo.approveUsers.findUserBySqlExpr),
                            exclude_users: tmpPreApproverInfo.excludeUsers,
                            // mention_user_ids: this.propFormPage.value.curdFormData.mention_user_ids,
                        }
                        // console.log("下一个节点(未来的当前节点审批信息：", filterNextNodeParams)
                        let finalSendParams = {
                            approve_action: approveAction,
                            sql_expr: sqlExprSnapshot,
                            next_node_approve_params: filterNextNodeParams,
                            next_node_approve_params_list: [],  // 合并节点多选退回时，在循环结束后统一填充全部退回目标节点(F11)
                            current_wf_graph_data: this.fWfGetCurrentGraphData(),
                            node_line_change_params: []
                        }

                        if (tmpPreNode.type === 'custom-diverge') {
                            // 分支节点为自动节点，递归退回时沿用真实审批节点作为提交主体(F2)
                            // 递归时带上当前帧已收集的sql表达式快照，避免随被丢弃的finalSendParams丢失(F19)
                            await this.wfAction(action, tmpPreNode.id, [], '', '', subjectNode, [...sqlExprSnapshot])
                        } else if (tmpPreNode.type === 'custom-merge') {
                            let pre2StepNodes = this.getPreNodeInfoByLineId(this.getEleOriginId(item.id))
                            let preNodes = []
                            for (let nodeItem of pre2StepNodes.properties.nodesPre) {
                                let nodeInfo = this.getCurNodeInfo(nodeItem.nodeId)
                                preNodes.push({
                                    id: nodeInfo.id,
                                    title: nodeInfo.text.value || '',
                                    type: nodeInfo.type
                                })
                            }
                            let selectedNodes = await this.showSelectNodeDialog(preNodes)
                            console.log("【合并节点】用户选择的前面节点信息：", selectedNodes)
                            // 合并节点为自动节点，递归退回时沿用真实审批节点作为提交主体(F2)
                            // 递归时带上当前帧已收集的sql表达式快照，避免随被丢弃的finalSendParams丢失(F19)
                            await this.wfAction(action, tmpPreNode.id, selectedNodes, '', '', subjectNode, [...sqlExprSnapshot])
                        } else {
                            this.changeNodeStatus(tmpPreNode.type, tmpPreNode.id, 'passing')
                            if (curNodeItem.type === 'custom-merge') {
                                // 合并节点多选退回：暂存本次分支参数，待所有选中分支处理完再统一提交(F10)
                                mergeBackCommitParams = finalSendParams
                                // 累积本次退回的目标节点审批信息(用户选中的每一个分支节点各一条)(F11)
                                mergeBackNextNodeParamsList.push(filterNextNodeParams)
                            } else {
                                // 快照隔离：提交当前已累积的状态，后续分支的变更不会影响本次已提交内容(F4)
                                finalSendParams.node_line_change_params = [...this.stateData.wfNodeSet.nodeLineChangeParams]
                                await this.commitWf(finalSendParams)
                                break
                            }
                        }
                    } else {
                        console.log("当前节点前面的连线表达式返回了false，不允许继续执行：", eventRes)
                    }
                }
                if (mergeBackCommitParams) {
                    // 汇总所有已退回分支的最新状态与sql表达式，一次性提交给后端(F10)
                    mergeBackCommitParams.sql_expr = this.buildSqlExprSnapshot(filterSqlExprItems)
                    // 合并节点多选退回：把用户选中的所有退回目标节点审批信息通过列表提交，
                    // 由后端在同一流程内为每个目标各创建一条进行中的当前步骤(F11)
                    mergeBackCommitParams.next_node_approve_params_list = mergeBackNextNodeParamsList
                    mergeBackCommitParams.next_node_approve_params = mergeBackNextNodeParamsList[mergeBackNextNodeParamsList.length - 1] || mergeBackCommitParams.next_node_approve_params
                    mergeBackCommitParams.node_line_change_params = [...this.stateData.wfNodeSet.nodeLineChangeParams]
                    mergeBackCommitParams.current_wf_graph_data = this.fWfGetCurrentGraphData()
                    await this.commitWf(mergeBackCommitParams)
                }
                break

            case 'wfSave':
                // console.log("当前登录用户基本信息：", this.curLoginUserInfo)
                // 保存功能：
                // 1.表单数据  + 当前审批意见
                // WfSave
                let saveParams = {
                    // wf_approve_no: this.propFormPage.value.curdFormData.approve_no,
                    // wf_node_id: curNodeItem.id,
                    wf_approve_ideas: this.propFormPage.value.curdFormData.approve_ideas,
                    // page_code: this.propFormPage.value.curdFormData.form_page_code,
                    form_id_uuid: this.propFormPage.value.curdFormData.form_id_uuid,
                    wf_commit_user_id: this.propFormPage.value.curdFormData.wf_commit_user_id,
                    wf_commit_user_info: this.propFormPage.value.curdFormData.wf_commit_user_info,
                    wf_no: this.stateData.wfBaseInfoSet.wfNo,
                    wf_name: this.stateData.wfBaseInfoSet.wfName,
                    wf_version: this.stateData.wfBaseInfoSet.wfVersion,
                    wf_approve_no: this.propFormPage.value.curdFormData.approve_no,
                    wf_approve_title: this.propFormPage.value.curdFormData.title,
                    approve_method: this.stateData.wfBaseInfoSet.approveMethod,
                    wf_node_id: curNodeItem.id,
                    wf_approve_step_current_id: this.stateData.wfNodeSet.wfApproveStepCurrentId,
                    wf_node_type: curNodeItem.type,
                    wf_node_title: curNodeItem.text.value || '',
                    is_view: 1,
                    wf_action: action,
                    approve_ideas: this.propFormPage.value.curdFormData.approve_ideas,
                    addition_user_ids: this.propFormPage.value.curdFormData.addition_user_ids,
                    page_code: this.propFormPage.value.curdFormData.form_page_code,
                    mention_user_ids: this.propFormPage.value.curdFormData.mention_user_ids,
                    sql_code: this.getCurNodeBindSql(action, curNodeBindEleIds),
                }
                // return
                WfSave(saveParams).then(res => {
                    // console.log("保存工作流返回结果：", res.data)
                    if (res.data.code === 200) {
                        commonFunc.Curd.SuccessTips('保存工作流成功')
                    }
                }).catch(errResp => {
                    commonFunc.Curd.FailTips("后台保存工作流失败：" + errResp.response.data.msg)
                })
                break
            case 'wfBeforeNext':
                // 流程加签(前置)
                let addApproveUserParams = {
                    wf_approve_step_current_id: this.stateData.wfNodeSet.wfApproveStepCurrentId,
                    wf_approve_no: this.propFormPage.value.curdFormData.approve_no,
                    addition_user_ids: this.propFormPage.value.curdFormData.addition_user_ids,
                    wf_approve_ideas: this.propFormPage.value.curdFormData.approve_ideas,
                    sql_code: this.getCurNodeBindSql(action, curNodeBindEleIds),
                }
                WfAddApproveUser(addApproveUserParams).then(res => {
                    if (res.data.code === 200) {
                        commonFunc.Curd.SuccessTips('流程加签(前置) 成功，已经自动调整流程审批顺序')
                    }
                }).catch(errResp => {
                    commonFunc.Curd.FailTips("流程加签(前置) 失败：" + errResp.response.data.msg)
                })

                break

            case 'wfNext':
            case 'wfNextAfter':
                // 记录是否存在连线事件、以及是否至少有一条连线表达式通过，
                // 供循环结束后统一告警使用(避免只看最后一条连线导致误判)(F12)
                let hasNextLine = false
                let anyLinePassed = false
                for (let nextLine of curNodeItem.properties.linesNext) {
                    hasNextLine = true
                    eleItem.type = 'nextLine'
                    eleItem.id = nextLine
                    tmpItem = Object.assign({}, eleItem)
                    curNodeBindEleIds.push(tmpItem)
                }
                curNodeBindEleIds = this.getCurNodeBindEvents(action, curNodeBindEleIds)
                console.log("当前节点绑定的元素信息：", curNodeBindEleIds)
                // 递归链路上的sql继承(F19)：同 wfBack 分支，外层帧已收集的sql随递归传入并快照隔离
                filterSqlExprItems = (inheritedSqlExprItems || []).map(sqlItem => ({ ...sqlItem }))
                // 元素排序是按事件执行序号降序的，连线可能排在节点前面(F19)；
                // 必须在进入处理循环之前把所有元素绑定的sql事件一次性收集完毕，
                // 否则连线先触发递归提交时，排在后面的节点sql尚未收集，会随快照一起丢失
                for (let item of curNodeBindEleIds) {
                    filterSqlExprItems.push(...item.actionEventForSql)
                }

                // 【分支节点 custom-diverge】无条件全量分叉：
                // 累积所有通过校验的出线目标，循环结束后只提交一次(next_node_approve_params_list)，
                // 由后端在同一流程内为每个目标各创建一条进行中的当前步骤。
                // 避免每条出线各自提交一次导致后端生成多个流程编号、流程被拆散(F18)
                if (curNodeItem.type === 'custom-diverge') {
                    let divergeNextNodeParamsList = []
                    for (let item of curNodeBindEleIds) {
                        eventRes = this.execJsExpr(action, item.actionEvent)
                        if (item.type === 'nextLine' && eventRes) {
                            anyLinePassed = true
                            let tmpNextNode = this.getNextNodeInfoByLineId(this.getEleOriginId(item.id))
                            // 分支节点的出线指向分支/合并节点时，无法与批量提交合并，退回逐个递归处理
                            if (tmpNextNode.type === 'custom-diverge' || tmpNextNode.type === 'custom-merge') {
                                this.changeNodeStatus(curNodeItem.type, curNodeItem.id, 'passed')
                                this.changeNodeStatus('polyline', this.getEleOriginId(item.id), 'passed')
                                this.stateData.wfNodeSet.nodeType = tmpNextNode.type
                                this.stateData.wfNodeSet.curSelectedNodeId = tmpNextNode.id
                                // 递归时带上当前帧已收集的sql表达式快照，避免随被丢弃的finalSendParams丢失(F19)
                                await this.wfAction(action, tmpNextNode.id, [], '', '', subjectNode, [...filterSqlExprItems])
                                continue
                            }
                            let tmpNextApproverInfo = this.getNodeApproverInfo(tmpNextNode.type + tmpNextNode.id)
                            let tmpNextNodeStatusCode = (tmpNextNode.type === 'custom-stop') ? 'passed' : 'passing'
                            this.changeNodeStatus(curNodeItem.type, curNodeItem.id, 'passed')
                            this.changeNodeStatus('polyline', this.getEleOriginId(item.id), 'passed')
                            this.changeNodeStatus(tmpNextNode.type, tmpNextNode.id, tmpNextNodeStatusCode)
                            this.stateData.wfNodeSet.nodeType = tmpNextNode.type
                            this.stateData.wfNodeSet.curSelectedNodeId = tmpNextNode.id
                            // 累积分叉目标(结构与单目标 next_node_approve_params 保持一致)
                            divergeNextNodeParamsList.push({
                                wf_approve_no: this.propFormPage.value.curdFormData.approve_no,
                                wf_node_type: tmpNextNode.type,
                                wf_node_id: tmpNextNode.id,
                                wf_node_title: tmpNextNode.text.value || '',
                                fk_wf_design_info_id: 0,
                                approve_method: tmpNextApproverInfo.approveMethod || 1,
                                approve_set_user_list: tmpNextApproverInfo.approveUsers.setUserList,
                                approve_set_post_list: tmpNextApproverInfo.approveUsers.setPostList,
                                approve_find_user_by_sql_expr: tmpNextApproverInfo.approveUsers.findUserBySqlExpr,
                                approve_find_user_by_sql_expr_replaced: this.replaceSqlExprVar(tmpNextApproverInfo.approveUsers.findUserBySqlExpr),
                                exclude_users: tmpNextApproverInfo.excludeUsers,
                            })
                        }
                    }
                    if (hasNextLine && !anyLinePassed) {
                        alert("流程节点连线javascript事件表达式至少有一个需要返回 true,流程才能继续提交")
                        break
                    }
                    if (divergeNextNodeParamsList.length > 0) {
                        // 提交主体为真实审批节点(分支节点为自动节点，不产生审批动作)
                        let approveAction = {
                            form_id_uuid: this.propFormPage.value.curdFormData.form_id_uuid,
                            wf_commit_user_id: this.propFormPage.value.curdFormData.wf_commit_user_id,
                            wf_commit_user_info: this.propFormPage.value.curdFormData.wf_commit_user_info,
                            wf_no: this.stateData.wfBaseInfoSet.wfNo,
                            wf_name: this.stateData.wfBaseInfoSet.wfName,
                            wf_version: this.stateData.wfBaseInfoSet.wfVersion,
                            wf_approve_no: this.propFormPage.value.curdFormData.approve_no,
                            wf_approve_title: this.propFormPage.value.curdFormData.title,
                            approve_method: this.stateData.wfBaseInfoSet.approveMethod,
                            wf_node_id: subjectNode.id,
                            wf_approve_step_current_id: this.stateData.wfNodeSet.wfApproveStepCurrentId,
                            wf_node_type: subjectNode.type,
                            wf_node_title: subjectNode.text?.value || '',
                            is_view: 1,
                            wf_action: action,
                            approve_ideas: this.propFormPage.value.curdFormData.approve_ideas,
                            addition_user_ids: this.propFormPage.value.curdFormData.addition_user_ids,
                            page_code: this.propFormPage.value.curdFormData.form_page_code,
                            mention_user_ids: this.propFormPage.value.curdFormData.mention_user_ids,
                        }
                        let finalSendParams = {
                            approve_action: approveAction,
                            // 白名单快照：剔除历史遗留大写键，sqlCodeReplaced 由快照方法统一替换(F20)
                            sql_expr: this.buildSqlExprSnapshot(filterSqlExprItems),
                            next_node_approve_params: divergeNextNodeParamsList[0],   // 兼容旧后端
                            next_node_approve_params_list: divergeNextNodeParamsList, // 分支多目标
                            current_wf_graph_data: this.fWfGetCurrentGraphData(),
                            node_line_change_params: [...this.stateData.wfNodeSet.nodeLineChangeParams]
                        }
                        await this.commitWf(finalSendParams)
                    }
                    break
                }

                // 【普通节点】取第一条通过校验的出线提交后中断；条件分支由连接线上的js表达式决定
                for (let item of curNodeBindEleIds) {
                    eventRes = this.execJsExpr(action, item.actionEvent)
                    console.log("线上的sql事件-需要js表达式执行成功才能被添加- js执行结果", eventRes)
                    if (item.type === 'nextLine' && eventRes) {
                        anyLinePassed = true
                        // 【当前节点即将跳转到的下一个节点时，需要判断下一个节点的审批人是否存在】
                        let tmpNextNode = this.getNextNodeInfoByLineId(this.getEleOriginId(item.id))
                        let tmpNextApproverInfo = this.getNodeApproverInfo(tmpNextNode.type + tmpNextNode.id)
                        // console.log("【节点 -> 线】执行相关事件:", item, "执行结果：", eventRes)
                        // 开始构建后端需要记录的参数
                        //1.记录审批操作明细
                        let approveAction = {
                            form_id_uuid: this.propFormPage.value.curdFormData.form_id_uuid,
                            wf_commit_user_id: this.propFormPage.value.curdFormData.wf_commit_user_id,
                            wf_commit_user_info: this.propFormPage.value.curdFormData.wf_commit_user_info,
                            wf_no: this.stateData.wfBaseInfoSet.wfNo,
                            wf_name: this.stateData.wfBaseInfoSet.wfName,
                            wf_version: this.stateData.wfBaseInfoSet.wfVersion,
                            wf_approve_no: this.propFormPage.value.curdFormData.approve_no,
                            wf_approve_title: this.propFormPage.value.curdFormData.title,
                            approve_method: this.stateData.wfBaseInfoSet.approveMethod,
                            wf_node_id: subjectNode.id,
                            wf_approve_step_current_id: this.stateData.wfNodeSet.wfApproveStepCurrentId,
                            wf_node_type: subjectNode.type,
                            wf_node_title: subjectNode.text?.value || '',
                            is_view: 1,
                            wf_action: action,
                            approve_ideas: this.propFormPage.value.curdFormData.approve_ideas,
                            addition_user_ids: this.propFormPage.value.curdFormData.addition_user_ids,
                            page_code: this.propFormPage.value.curdFormData.form_page_code,
                            mention_user_ids: this.propFormPage.value.curdFormData.mention_user_ids,
                        }
                        // console.log("记录步骤需要的参数：", approveAction)
                        // 2.过滤出后台需要执行的sql语句表达式（白名单快照在下方 finalSendParams 中统一构建）

                        // console.log("当前节点即将跳转到的下一个节点：", tmpNextNode)
                        // console.log("后台需要执行的sql表达式：", filterSqlExprItems)
                        // 下一个节点的审批人信息(当前节点提交成功后，现在的下一个节点就是最新的当前节点信息)
                        // 3.提交下一个审批节点的sql表达式 - 判断下一个节点的审批人是否存在
                        // console.log("下一个节点的审批人信息：", tmpNextApproverInfo)
                        let filterNextNodeParams = {
                            wf_approve_no: this.propFormPage.value.curdFormData.approve_no,
                            wf_node_type: tmpNextNode.type,
                            wf_node_id: tmpNextNode.id,
                            wf_node_title: tmpNextNode.text.value || '',
                            fk_wf_design_info_id: 0,
                            approve_method: tmpNextApproverInfo.approveMethod || 1,
                            approve_set_user_list: tmpNextApproverInfo.approveUsers.setUserList,
                            approve_set_post_list: tmpNextApproverInfo.approveUsers.setPostList,
                            approve_find_user_by_sql_expr: tmpNextApproverInfo.approveUsers.findUserBySqlExpr,
                            approve_find_user_by_sql_expr_replaced: this.replaceSqlExprVar(tmpNextApproverInfo.approveUsers.findUserBySqlExpr),
                            exclude_users: tmpNextApproverInfo.excludeUsers,
                            // mention_user_ids: this.propFormPage.value.curdFormData.mention_user_ids,
                        }
                        // console.log("下一个节点(未来的当前节点审批信息：", filterNextNodeParams)
                        let finalSendParams = {
                            approve_action: approveAction,
                            // 白名单快照：剔除历史遗留大写键，sqlCodeReplaced 由快照方法统一替换(F20)
                            sql_expr: this.buildSqlExprSnapshot(filterSqlExprItems),
                            next_node_approve_params: filterNextNodeParams,
                            current_wf_graph_data: this.fWfGetCurrentGraphData(),
                            node_line_change_params: []
                        }

                        let tmpNextNodeStatusCode = (tmpNextNode.type === 'custom-stop') ? 'passed' : 'passing'
                        this.stateData.wfNodeSet.nodeType = tmpNextNode.type
                        this.stateData.wfNodeSet.curSelectedNodeId = tmpNextNode.id

                        this.changeNodeStatus(curNodeItem.type, curNodeItem.id, 'passed')
                        this.changeNodeStatus('polyline', this.getEleOriginId(item.id), 'passed')

                        if (tmpNextNode.type === 'custom-diverge') {
                            // 分支节点为自动节点，不产生审批动作；递归推进时沿用真实审批节点作为提交主体(F2)
                            // 递归时带上当前帧已收集的sql表达式快照，避免随被丢弃的finalSendParams丢失(F19)
                            await this.wfAction(action, tmpNextNode.id, [], '', '', subjectNode, [...filterSqlExprItems])
                        } else if (tmpNextNode.type === 'custom-merge') {
                            const preLines = tmpNextNode.properties.linesPre || []
                            let allMergeNodePreLinesPassed = true
                            for (let lineId of preLines) {
                                const lineModel = this.wfRef.getEdgeModelById(this.getEleOriginId(lineId))
                                // 找不到连线说明图数据异常，不能视为已通过；必须所有入线均为 passed 才允许推进(F5/F7)
                                if (!lineModel || lineModel.properties?.status !== 'passed') {
                                    allMergeNodePreLinesPassed = false
                                    break
                                }
                            }
                            if (allMergeNodePreLinesPassed) {
                                // 汇合完成：提交主体仍为最后完成的分支节点，而不是自动的合并节点(F6)
                                // 递归时带上当前帧已收集的sql表达式快照，避免随被丢弃的finalSendParams丢失(F19)
                                await this.wfAction(action, tmpNextNode.id, [], '', '', subjectNode, [...filterSqlExprItems])
                            } else {
                                // 仍有分支未完成，仅提交当前分支的完成状态，不推进合并节点(F7)
                                this.changeNodeStatus(tmpNextNode.type, tmpNextNode.id, 'passing')
                                finalSendParams.node_line_change_params = [...this.stateData.wfNodeSet.nodeLineChangeParams]
                                await this.commitWf(finalSendParams)
                            }
                        } else {
                            this.changeNodeStatus(tmpNextNode.type, tmpNextNode.id, tmpNextNodeStatusCode)
                            finalSendParams.node_line_change_params = [...this.stateData.wfNodeSet.nodeLineChangeParams]
                            await this.commitWf(finalSendParams)
                            if (!(curNodeItem.type === 'custom-diverge')) {
                                break
                            }
                        }
                    }
                    console.log("eventRes:", eventRes)
                }
                if (hasNextLine && !anyLinePassed) {
                    alert("流程节点连线javascript事件表达式至少有一个需要返回 true,流程才能继续提交")
                }
                break
            case 'passing':
                this.changeNodeStatus(curNodeItem.type, curNodeItem.id, 'passing')
                break
            case 'fBackToStart':
                if (curNodeItem.type === 'custom-start') {
                    commonFunc.Curd.FailTips("开始节点继续退回")
                    return
                }
                let backtostartParams = {
                    back_to: 0,   //1= 撤回一步；0=退回到发起节点
                    wf_approve_step_current_id: this.stateData.wfNodeSet.wfApproveStepCurrentId,
                    wf_approve_no: this.propFormPage.value.curdFormData.approve_no,
                    node_type: curNodeItem.type,
                    approve_ideas: this.propFormPage.value.curdFormData.approve_ideas,
                    mention_user_ids: this.propFormPage.value.curdFormData.mention_user_ids
                }
                WfRecall(backtostartParams).then(res => {
                    if (res.data.code === 200) {
                        commonFunc.Curd.SuccessTips('退回到发起节点成功')
                        this.stateData.wfNodeSet.nodeLineChangeParams = []
                        this.propFormPage.value.curdFormData.mention_user_ids = ''
                    }
                }).catch(errResp => {
                    commonFunc.Curd.FailTips("退回到发起节点失败：" + errResp.response.data.msg)
                    this.stateData.wfNodeSet.nodeLineChangeParams = []
                    this.propFormPage.value.curdFormData.mention_user_ids = ''
                })

                break
            case 'wfRecall':
                // 撤回流程
                let recallParams = {
                    back_to: 1,   //1= 撤回一步；0=退回到发起节点
                    wf_approve_step_current_id: this.stateData.wfNodeSet.wfApproveStepCurrentId,
                    wf_approve_no: this.propFormPage.value.curdFormData.approve_no,
                    node_type: curNodeItem.type
                }
                WfRecall(recallParams).then(res => {
                    if (res.data.code === 200) {
                        commonFunc.Curd.SuccessTips('工作流撤回成功')
                        this.stateData.wfNodeSet.nodeLineChangeParams = []
                    }
                }).catch(errResp => {
                    commonFunc.Curd.FailTips("撤回操作失败：" + errResp.response.data.msg)
                    this.stateData.wfNodeSet.nodeLineChangeParams = []
                })
                break;
            default:
                console.log("wf 未知操作 action：", action)
        }

        console.log("提交前端界面数据到后端、后台保存")

    }
    // 获取当前节点绑定过的sql语句
    getCurNodeBindSql(action, curNodeBindEleIds) {
        curNodeBindEleIds = this.getCurNodeBindEvents(action, curNodeBindEleIds)
        let filterSqlExprItems = []
        let eventRes = false
        for (let item of curNodeBindEleIds) {
            eventRes = this.execJsExpr(action, item.actionEvent)
            // js表达式执行成功，才收集当前节点相关的sql事件，否则会导致拼接结果出现undefined
            if (eventRes) {
                for (let sqlItem of item.actionEventForSql) {
                    sqlItem.sqlCodeReplaced = this.replaceSqlExprVar(sqlItem.sqlCode)
                    filterSqlExprItems.push(sqlItem)
                }
            }
        }
        return filterSqlExprItems.map(item => item.sqlCodeReplaced).join(';')
    }
    // 构建提交给后端的 sql_expr 白名单快照(F20)：
    // 数据库中的事件配置残留了早期设计器版本写入的大写 EleId 等脏键(命名从小写改为大写前的旧数据)，
    // 直接透传存储的事件项对象会导致提交参数出现 eleId/EleId 重复键；
    // 这里只保留小写规范键，同时完成 sqlCodeReplaced 变量替换，并生成快照避免提交对象与 nodeEventSet 共享引用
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
    // 提交工作流
    // 注意：此处不再清空 nodeLineChangeParams。
    // 分支场景下会在一次动作中递归提交多次，若每次都清空，后续分支提交时就会丢失前序分支的状态；
    // 因此 nodeLineChangeParams 改为整条调用链累积，统一由最外层 wfAction 包装器在全部结束后清空(F8/F3)
    commitWf(finalSendParams) {
        // console.log("【流程同意提交给后台commitWf参数 - finalSendParams】：", finalSendParams)
        return WfHandlerAction(finalSendParams).then(res => {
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

    getCurNodeBindEvents(paramsWfAction = '', curNodeBindEleIds = []) {
        for (let index in curNodeBindEleIds) {
            curNodeBindEleIds[index].actionEvent = this.stateData.wfNodeSet.nodeEventSet.get(curNodeBindEleIds[index].id)?.filter(
                (item, key) => {
                    // 严格匹配：事件配置的 eleId 必须与所属元素 id 完全一致，
                    // 否则视为其他元素残留(拷贝)来的无效配置(例如节点事件残留在连线上)，直接丢弃；
                    // 空 eleId 的历史脏数据同样丢弃，避免被误绑定到当前元素(F1)
                    if (item.eleId !== curNodeBindEleIds[index].id) {
                        return false
                    }
                    if (item.isActive && item.type === paramsWfAction && item.jsCode !== '') {
                        return true
                    }
                }
            ) || []
            curNodeBindEleIds[index].actionEventForSql = this.stateData.wfNodeSet.nodeEventSet.get(curNodeBindEleIds[index].id)?.filter(
                (item, key) => {
                    // 严格匹配：事件配置的 eleId 必须与所属元素 id 完全一致，
                    // 否则视为其他元素残留(拷贝)来的无效配置(例如节点事件残留在连线上)，直接丢弃；
                    // 空 eleId 的历史脏数据同样丢弃，避免被误绑定到当前元素(F1)
                    if (item.eleId !== curNodeBindEleIds[index].id) {
                        return false
                    }
                    // 提交+ 后置加签
                    if (paramsWfAction === 'wfNextAfter') {
                        //1、下一步之后操作类型，需要添加的事件类型：wfNext、wfNextAfter、wfLeave
                        if (item.isActive && (['wfNext', 'wfNextAfter', 'wfLeave'].includes(item.type)) && item.sqlCode !== '') {
                            return true
                        }
                    } else if (paramsWfAction === 'wfBeforeNext') {
                        // 前置加签 - 不涉及提交逻辑
                        //1、下一步之后操作类型，需要添加的事件类型：wfNext、wfNextAfter、wfLeave
                        if (item.isActive && (['wfBeforeNext'].includes(item.type)) && item.sqlCode !== '') {
                            return true
                        }

                    } else if (paramsWfAction === 'wfNext') {
                        //1、下一步操作类型，需要添加的事件类型：wfNext、wfLeave（不包含wfNextAfter）
                        if (item.isActive && (['wfNext', 'wfLeave'].includes(item.type)) && item.sqlCode !== '') {
                            return true
                        }

                    } else if (paramsWfAction === 'wfBack') {
                        //1、上一步操作类型，需要添加的事件类型：wfBack、wfLeave
                        if (item.isActive && (['wfBack'].includes(item.type)) && item.sqlCode !== '') {
                            return true
                        }
                    } else {
                        if (item.isActive && item.type === paramsWfAction && item.sqlCode !== '') {
                            return true
                        }
                    }
                }
            ) || []
        }

        curNodeBindEleIds.sort((a, b) => {
            if (a.type === 'preLine' && b.type === 'preLine') {
                const aLineInfo = this.getCurLineInfo(this.getEleOriginId(a.id))
                const bLineInfo = this.getCurLineInfo(this.getEleOriginId(b.id))
                const aStatus = aLineInfo.properties?.status
                const bStatus = bLineInfo.properties?.status

                if (aStatus === 'passed' && bStatus !== 'passed') {
                    return -1
                }
                if (bStatus === 'passed' && aStatus !== 'passed') {
                    return 1
                }
            }
            const aSort = this.stateData.wfNodeSet.nodeEventExecSort.get(a.id)
            const bSort = this.stateData.wfNodeSet.nodeEventExecSort.get(b.id)
            // 未配置排序时按 0 处理，避免 undefined 相减得到 NaN 导致排序结果不稳定(F11)
            return (bSort ?? 0) - (aSort ?? 0)
        })
        return curNodeBindEleIds
    }

    // 将带有自定义前缀的连接线转为原始连接线id(去除前缀)
    getEleOriginId(eleId = '') {
        // 只移除开头的前缀，避免误伤 id 中间恰好包含 polyline 字样的情况(F13)
        let originId = eleId.replace(/^polyline/, '')
        return originId
    }

    changeNodeStatus(nodeType, eleId, statusCode) {
        // console.log("nodeType:", nodeType, "eleId:", eleId, "statusCode:", statusCode)
        // 创建唯一键：nodeType + eleId
        const uniqueKey = nodeType + eleId;
        // 查找是否已存在相同键的记录
        const existingIndex = this.stateData.wfNodeSet.nodeLineChangeParams.findIndex(
            item => item.nodeType + item.eleId === uniqueKey
        );

        if (existingIndex !== -1) {
            // 如果存在，则覆盖该记录
            this.stateData.wfNodeSet.nodeLineChangeParams[existingIndex] = {
                nodeType: nodeType,
                eleId: eleId,
                status: statusCode
            };
            // console.log("覆盖已存在的记录，索引：", existingIndex);
        } else {
            // 如果不存在，则添加新记录
            this.stateData.wfNodeSet.nodeLineChangeParams.push({
                nodeType: nodeType,
                eleId: eleId,
                status: statusCode
            });
            // console.log("添加新记录");
        }

        if ((nodeType ?? this.stateData.wfNodeSet.nodeType) === 'polyline') {
            const edgeModel = this.wfRef.getEdgeModelById(eleId ?? this.stateData.wfNodeSet.curSelectedNodeId)
            // 图数据中可能不存在该连线(脏数据/已删除)，需防御避免报错中断渲染(F14)
            if (!edgeModel) return
            edgeModel.setProperties({
                status: statusCode,
            })
        } else {
            const nodeModel = this.wfRef.getNodeModelById(eleId ?? this.stateData.wfNodeSet.curSelectedNodeId)
            // 图数据中可能不存在该节点(脏数据/已删除)，需防御避免报错中断渲染(F14)
            if (!nodeModel) return
            nodeModel.setProperties({
                status: statusCode,
                radius: 2,
                style: {
                    stroke: WfNodeLineStatus.List.get(statusCode ?? 'default'),
                }
            })
        }
    }
    // 文本json字符串清理
    jsonStringClean(jsonString) {
        if (jsonString === '') return ''
        // 4. 移除 \t 制表符
        jsonString = jsonString.replace(/\\t/g, ' ');
        // 5. 移除多余的空格（保留必要的空格）
        jsonString = jsonString.replace(/\\s+/g, ' ');
        return jsonString
    }

    renderWfGraph(wfRenderNeedData) {
        let wfGraphData = this.jsonStringClean(wfRenderNeedData.wfGraphData)
        if (wfGraphData) {
            let parseWfGraphData = JSON.parse(wfGraphData)
            this.wfRef.render(parseWfGraphData)
            let wfBaseInfoSet = wfRenderNeedData.wfBaseInfoSet
            if (wfBaseInfoSet) {
                this.stateData.wfBaseInfoSet.wfNo = wfBaseInfoSet.wf_no
                this.stateData.wfBaseInfoSet.approveMethod = wfBaseInfoSet.approve_method
                this.stateData.wfBaseInfoSet.approveMethodName = wfBaseInfoSet.approve_method_name
                this.stateData.wfBaseInfoSet.wfApproveIdeas = wfBaseInfoSet.approve_ideas
                this.stateData.wfBaseInfoSet.wfName = wfBaseInfoSet.wf_name
                this.stateData.wfBaseInfoSet.wfVersion = wfBaseInfoSet.wf_version
                this.stateData.wfBaseInfoSet.pageCode = wfBaseInfoSet.page_code
                // 设置当前审批节点信息
                this.stateData.wfNodeSet.nodeType = wfBaseInfoSet.wf_node_type
                this.stateData.wfNodeSet.curSelectedNodeId = wfBaseInfoSet.wf_cur_node_id
                this.stateData.wfNodeSet.wfApproveStepCurrentId = wfBaseInfoSet.wf_approve_step_current_id
                this.wfNodeSetJsonStr = wfRenderNeedData.wfNodeSetData
                let wfNodeSetData = this.jsonStringClean(wfRenderNeedData.wfNodeSetData)
                const parsedData = JSON.parse(wfNodeSetData);
                if (parsedData) {
                    // 恢复Map数据
                    this.stateData.wfNodeSet.nodeViewSet = new Map(parsedData.wfNodeSet.nodeViewSet);
                    this.stateData.wfNodeSet.nodeJoinUsersSet = new Map(parsedData.wfNodeSet.nodeJoinUsersSet);
                    this.stateData.wfNodeSet.nodeEventExecSort = new Map(parsedData.wfNodeSet.nodeEventExecSort);
                    this.stateData.wfNodeSet.nodeEventSet = new Map(parsedData.wfNodeSet.nodeEventSet);
                }
            }
            // 流程图渲染结束 、数据初始化后，判断当前节点是否选中，没有选中则默认选中第一个开始节点
            if (!this.stateData.wfNodeSet.curSelectedNodeId) {
                let startNode = parseWfGraphData.nodes.find(item => {
                    if (item.type === 'custom-start') {
                        return true
                    }
                })
                this.stateData.wfNodeSet.nodeType = startNode?.type
                this.stateData.wfNodeSet.curSelectedNodeId = startNode?.id
                if (this.stateData.wfNodeSet.curSelectedNodeId && this.stateData.wfNodeSet.nodeType) {
                    this.changeNodeStatus(startNode?.type, startNode?.id, 'passing')
                }
            }
            // 最后执行审批节点、连线状态变更参数 approveNodeLineChangeStatusParams
            // 回显数据可能为空或存在缺字段的脏数据，需做防御，避免渲染中断(F14)
            // 同时保存当前审批实例的真实轨迹快照(approve_action_params)，退回(wfBack)需要依据它
            // 判断实际走过的连线：图数据 wf_graph 是模板级共享数据，历史实例走过的分支线
            // properties.status 也会是 passed，无法用于区分当前实例的实际路径(F21)
            const approveNodeLineChangeStatusParams = wfRenderNeedData.approveNodeLineChangeStatusParams || []
            this.stateData.approveActionParams = approveNodeLineChangeStatusParams
            approveNodeLineChangeStatusParams.forEach(item => {
                if (!item || !item.node_type || !item.ele_id) {
                    return
                }
                this.changeNodeStatus(item.node_type, item.ele_id, item.status)
            })

        } else {
            this.wfRef.render(this.stateData.renderData)
        }
    }

    getGraphNodes() {
        if (!this.wfRef || typeof this.wfRef.getGraphData !== 'function') {
            console.warn('LogicFlow 实例尚未初始化，请先调用 renderWfGraph')
            return []
        }
        return this.wfRef.getGraphData().nodes
    }

    /**
     * 解析LogicFlow图形数据，填充节点的前后连接线和节点信息
     * @param {Object} graphData - LogicFlow图形数据，包含nodes和edges
     * @returns {Object} 处理后的图形数据
     */
    parseLogicFlowData(graphData) {
        const { nodes = [], edges = [] } = graphData;

        // 创建节点和边的映射，方便快速查找
        const nodeMap = new Map();
        const edgeMap = new Map();

        // 首先获取最新的模型数据，包含通过setProperties设置的自定义属性
        nodes.forEach(node => {
            // 获取节点模型的最新属性
            const nodeModel = this.wfRef.getNodeModelById(node.id);
            if (nodeModel) {
                // 合并原始数据和模型中的最新属性
                node.properties = {
                    ...node.properties,
                    ...nodeModel.getProperties()
                };
            }
            nodeMap.set(node.id, node);
        });

        edges.forEach(edge => {
            // 获取边模型的最新属性
            const edgeModel = this.wfRef.getEdgeModelById(edge.id);
            if (edgeModel) {
                // 合并原始数据和模型中的最新属性
                edge.properties = {
                    ...edge.properties,
                    ...edgeModel.getProperties()
                };
            }
            edgeMap.set(edge.id, edge);
        });

        // 初始化每个节点的连接信息
        nodes.forEach(node => {
            if (!node.properties) {
                node.properties = {};
            }
            // 保留现有的连接信息，如果不存在则初始化
            if (!node.properties.linesPre) node.properties.linesPre = [];
            if (!node.properties.linesNext) node.properties.linesNext = [];
            if (!node.properties.nodesPre) node.properties.nodesPre = [];
            if (!node.properties.nodesNext) node.properties.nodesNext = [];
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

            // 填充源节点的后续信息（避免重复添加）
            if (!sourceNode.properties.linesNext.includes(type + edgeId)) {
                sourceNode.properties.linesNext.push(type + edgeId);
            }

            const targetNodeInfo = {
                nodeId: targetNodeId,
                nodeType: targetNode.type,
                nodeName: targetNode.text ? (targetNode.text.value || '') : '',
            };

            if (!sourceNode.properties.nodesNext.some(n => n.nodeId === targetNodeId)) {
                sourceNode.properties.nodesNext.push(targetNodeInfo);
            }

            // 填充目标节点的前置信息（避免重复添加）
            if (!targetNode.properties.linesPre.includes(type + edgeId)) {
                targetNode.properties.linesPre.push(type + edgeId);
            }

            const sourceNodeInfo = {
                nodeId: sourceNodeId,
                nodeType: sourceNode.type
            };

            if (!targetNode.properties.nodesPre.some(n => n.nodeId === sourceNodeId)) {
                targetNode.properties.nodesPre.push(sourceNodeInfo);
            }
        });

        return { nodes, edges };
    }

    // 获取流程图最新的数据 - 用于保存工作流
    fWfGetCurrentGraphData() {
        let sendWfDesignData = {}
        if (this.wfRef && this.wfRef.getGraphData()) {
            let tmpFLogicFlowData = this.parseLogicFlowData(this.wfRef.getGraphData())
            // 保存工作流-图形设计信息
            sendWfDesignData = {
                wf_graph: JSON.stringify(tmpFLogicFlowData),
                wf_node_set: this.wfNodeSetJsonStr
            }
        }
        return sendWfDesignData
    }

}