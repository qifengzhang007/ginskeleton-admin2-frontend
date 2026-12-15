<template>
    <div ref="rootRef" :style="{ height: bodyHeight }">
        <div class="tableList-area">
            <div class="toolBanner">
                流程标题、发起部门、发起人:
                <el-input clearable v-model="tableList.searchKeyWords.title" placeholder="关键词" class="keyWordsInput" />
                流程编号:
                <el-input clearable v-model="tableList.searchKeyWords.wf_no" placeholder="关键词" class="keyWordsInput" />
                流程标签: &nbsp;&nbsp;
                <!-- <el-input clearable v-model="tableList.searchKeyWords.tags" placeholder="关键词" class="keyWordsInput" /> -->
                <el-checkbox-group v-model="tableList.searchKeyWords.wfTag">
                    <el-checkbox label="待办流程" key=1 value="1" border />
                    <el-checkbox label="发起审批" key=2 value="2" border />
                    <el-checkbox label="参与审批" key=3 value="3" border />
                    <el-checkbox label="抄送/知会" key=4 value="4" border />
                </el-checkbox-group>
                &nbsp;&nbsp;
                <el-button-group v-if="tableList.buttonGroupIsShow">
                    <el-button type="primary" @click="fSearch" icon="Search" v-if="tableList.buttonList.select">查询</el-button>
                    <el-button type="warning" @click="fInterventionConfirm" icon="Position" v-if="tableList.buttonList.intervention_confirm">流程干预</el-button>
                    <el-button type="danger" @click="fDelete" icon="Delete" v-if="tableList.buttonList.delete">删除审批信息</el-button>
                </el-button-group>
            </div>

            <el-table ref="tableRef" border :highlight-current-row="true" :style="tableList.style" :height="tableList.style.height" :data="tableList.data" @row-click="fTableRowClick">
                <el-table-column label="" width="55" align="center">
                    <template #default="scope">
                        <!-- 注意：列表接口返回的数据无 id 字段，单选比较键使用流程编号 -->
                        <el-radio :model-value="curRow.wf_approve_no" :value="scope.row.wf_approve_no" @click="fTableRowClick(scope.row)">&nbsp;</el-radio>
                    </template>
                </el-table-column>
                <!--    ↓↓↓↓   业务字段  ↓↓↓↓   -->
                <el-table-column prop="wf_title" label="业务标题" sortable show-overflow-tooltip width="320" align="center">
                    <template #default="scope">
                        {{ scope.row.wf_title }}
                        <br />
                        <span style="color: #b3b3b3ff;"> {{ scope.row.wf_sub_title }}</span>
                    </template>
                </el-table-column>

                <el-table-column prop="wf_approve_no" label="审批编号" sortable show-overflow-tooltip width="310" align="center">
                    <template #default="scope">
                        <el-link type="primary" @click="fClickTrace(scope.row)">追踪流程</el-link>
                        <el-icon color="#0179f9" class="wf-trace-icon">
                            <Position />
                        </el-icon>
                        <br />
                        <span style="color: #b3b3b3ff;"> {{ scope.row.wf_approve_no }}</span>
                    </template>
                </el-table-column>
                <!-- <el-table-column prop="page_code" label="流程编码" sortable show-overflow-tooltip /> -->
                <el-table-column prop="wf_name" label="流程模板名称" sortable show-overflow-tooltip />
                <el-table-column prop="wf_version" label="流程版本号" sortable show-overflow-tooltip />
                <el-table-column prop="wf_cur_node_title" label="当前节点标题" sortable show-overflow-tooltip />
                <el-table-column prop="status" label="流程整体状态" sortable show-overflow-tooltip>
                    <template #default="scope">
                        <template v-if="scope.row.wf_node_type === 'custom-stop'">
                            <el-link underline="never" type="warning"> 审批结束</el-link>
                        </template>
                        <template v-else-if="scope.row.status === 1">
                            <el-link underline="never" type="primary"> 审批中</el-link>
                        </template>
                        <template v-else-if="scope.row.status === 0">
                            <el-link underline="never" type="primary">已审批</el-link>
                        </template>
                        <template v-else-if="scope.row.status === 999">
                            <el-link underline="never" type="danger">审批已中止</el-link>
                        </template>
                        <template v-else>
                            <el-link underline="never" type="info">未知状态</el-link>
                        </template>
                    </template>
                </el-table-column>
                <el-table-column prop="wf_handler_flag" label="审批标签" sortable show-overflow-tooltip width="300">
                    <template #default="scope">
                        <!--  1= wait 待办  2 = boot 发起  3= join 参与   -->
                        <template v-for="tag in scope.row.wf_handler_flag.split(',')">
                            <el-tag type="warning" v-if="tag === '1'">待办流程</el-tag>&nbsp;
                            <el-tag type="primary" v-if="tag === '2'">发起审批</el-tag>
                            <el-tag type="success" v-if="tag === '3'">参与审批</el-tag>
                            <el-tag type="success" v-if="tag === '4'">抄送/知会</el-tag>
                        </template>
                    </template>
                </el-table-column>
                <el-table-column prop="updated_at" label="更新时间" sortable show-overflow-tooltip width="160" />
            </el-table>
        </div>
        <div class="paging-area">
            <Paging :propPage="tableList" @fPageCallback="fPageCallback" />
        </div>
        <!--工作流组件做为子组件，用于控制(操作)表单界面的数据状态-->
        <WfDriverBusinessMain :propFormPage="curdCreateEdit" @fCreateEditCallback="fCreateEditCallback" />
        <!--流程干预(节点跳转)弹窗组件-->
        <WfManageIntervention :propIntervention="interventionDialog" @fInterventionCallback="fInterventionCallback" />
        <!--删除流程审批信息弹窗组件-->
        <DeleteDataDialog :propDelete="curdDelete" @fDeleteCallback="fDeleteCallback" />
    </div>
</template>

<script>
import commonFunc from '@/libs/common_func'
import { useRouter } from 'vue-router'
import { reactive, toRefs, ref } from 'vue'
import useTableLayout from '@/libs/use_table_layout'
import { show_button, view_button_list } from '@/api/system-setting/auth'
import Paging from '@/components/common/paging.vue'
import DeleteDataDialog from '@/components/common/delete_data_dialog.vue'
import TableHeader1 from '@/components/common/table_header1.vue'
import TableHeader2 from '@/components/common/table_header2.vue'
import { list, getOne, setNoticeReaded, destroyWf } from '@/api/wf/manage'
// 导入工作流组件 - 开
import WfDriverBusinessMain from '@/components/wf/wf_driver_business_main.vue'
// 流程干预(节点跳转)弹窗组件
import WfManageIntervention from '@/components/wf/wf_manage_intervention.vue'

export default {
    name: "WfManageIndex",
    components: {
        TableHeader1,
        TableHeader2,
        Paging,
        DeleteDataDialog,
        WfDriverBusinessMain,
        WfManageIntervention
    },
    setup() {
        const router = useRouter()
        const stateData = reactive({
            bodyHeight: commonFunc.BodyHeight(),
            // 表格单选选中的流程行数据
            curRow: {},
            tableList: {
                // 查询相关的关键词
                searchKeyWords: {
                    title: '',
                    wf_no: '',
                    wfTag: ["1", "2", "3", "4"],
                    tags: '',
                    page: 1,
                    limit: 20
                },
                total: 0, // 数据总条数
                data: [],
                buttonGroupIsShow: false,
                // 本页面可展示的按钮列表全部先定义
                buttonList: {
                    insert: 'insert',
                    delete: 'delete',
                    update: 'update',
                    select: 'select',
                    intervention_confirm: 'intervention_confirm',
                },
                style: {
                    width: '100%',
                    height: commonFunc.TableHeight(),
                }
            },
            // 被审批的业务表单数据
            curdCreateEdit: {
                drawerTitle: '',
                isShowForWf: false,  // 表单审批时控制相关的工作流界面是否显示
                curdFormData: {}
            },
            // 流程干预(节点跳转)弹窗控制
            interventionDialog: {
                isShow: false,
                title: '流程干预(节点跳转)',
                wfApproveNo: '',
                isDleeteHistory: false,  // 是否删除历史步骤信息
            },
            // 删除流程审批信息时，传递给删除弹窗组件的属性变量
            curdDelete: {
                actionName: '',
                isShow: false,
                delCounts: 0,
                // ↓↓↓  请求接口后服务端返回的 code 和 msg
                serverResCode: 0,
                serverResMsg: '',
            },
        })

        // 页面布局自适应：工具栏小屏换行、表格高度按剩余区域自动重算
        const tableRef = ref(null)
        const { rootRef } = useTableLayout(stateData, { tableRef })

        //界面元素鉴权后显示
        const btnElementAuth = () => {
            view_button_list(router.currentRoute.value.meta.id).then(res => {
                show_button(res.data.data, stateData.tableList.buttonList)
                stateData.tableList.buttonGroupIsShow = true
                fSearch()
            }).catch(res => {
            })
        }
        btnElementAuth()

        // 查询相关======================
        const fSearch = () => {
            stateData.tableList.searchKeyWords.tags = stateData.tableList.searchKeyWords.wfTag.sort().join(',')
            list(stateData.tableList.searchKeyWords).then(res => {
                stateData.tableList.data = res.data.data.data
                stateData.tableList.total = res.data.data.count
                stateData.curRow = {}  // 数据集已变化，重置单选选中行
            }).catch(res => {
                stateData.tableList.data = []
                stateData.tableList.total = 0
                stateData.curRow = {}
            })
        }
        // 分页组件回调函数
        const fPageCallback = () => {
            fSearch()
        }

        // 格式化 status 字段
        const fFormatter = (row, column) => {
            return commonFunc.StatusMap[row.status]
        }
        // 表格单选一行流程数据(radio 点击、行点击均可触发)
        const fTableRowClick = (row) => {
            stateData.curRow = row
        }

        // 点击流程编号 - 追踪流程详情
        const fClickTrace = (row) => {
            let sendParams = {
                form_page_code: row.page_code,
                form_id_uuid: row.form_id_uuid,
            }
            getOne(sendParams).then(res => {
                if (res.data.code === 200) {
                    stateData.curdCreateEdit.curdFormData = res.data.data.data
                    stateData.curdCreateEdit.curdFormData.action = 'approve'
                    stateData.curdCreateEdit.drawerTitle = '业务审批'
                    stateData.curdCreateEdit.isShowForWf = true
                    // 知会消息设置为已读
                    setNoticeReaded(row.wf_approve_no).then(res => {
                        if (res.data.code === 200) {
                            // console.log("知会消息设置为已读成功")
                        }
                    })

                }

            }).catch(errResp => {
                console.log("查询单条数据接口异常：", errResp)
            })
        }
        const fCreateEditCallback = () => {
            fSearch()
        }

        // 流程干预（本质就是节点自有跳转）- 打开流程干预弹窗，具体的步骤选择、审批人设置在弹窗组件内完成
        const fInterventionConfirm = () => {
            if (!stateData.curRow.wf_approve_no) {
                commonFunc.Curd.FailTips('请先在表格中选中一条流程数据')
                return
            }
            stateData.interventionDialog.wfApproveNo = stateData.curRow.wf_approve_no
            stateData.interventionDialog.isShow = true
        }

        // 流程干预成功回调 - 刷新流程列表
        const fInterventionCallback = () => {
            fSearch()
        }

        // 删除流程审批信息 - 打开确认弹窗
        const fDelete = () => {
            if (!commonFunc.Curd.DestroyCheckForOneItem(!!stateData.curRow.wf_approve_no)) {
                return
            }
            stateData.curdDelete.actionName = '删除审批信息'
            stateData.curdDelete.delCounts = 1
            stateData.curdDelete.isShow = true
        }

        // 删除流程审批信息 - 确认后请求接口
        const fDeleteCallback = () => {
            let sendParams = {
                wf_approve_no: stateData.curRow.wf_approve_no,
                form_id_uuid: stateData.curRow.form_id_uuid,
                page_code: stateData.curRow.page_code,
            }
            destroyWf(sendParams).then(res => {
                stateData.curdDelete.serverResCode = res.data.code
                stateData.curdDelete.serverResMsg = res.data.msg
                if (res.data.code === 200) {
                    fSearch()
                }
            }).catch(errResp => {
                stateData.curdDelete.serverResCode = errResp.response.status
                stateData.curdDelete.serverResMsg = errResp.response.data.msg
            })
        }

        // 导出变量、函数
        return {
            ...toRefs(stateData),
            rootRef,
            tableRef,
            fSearch,
            fPageCallback,
            fFormatter,
            fTableRowClick,
            fClickTrace,
            fCreateEditCallback,
            fInterventionConfirm,
            fInterventionCallback,
            fDelete,
            fDeleteCallback
        }
    }
}
</script>

<style scoped>
.keyWordsInput {
    width: 220px;
    margin-left: 4px;
    margin-right: 10px;
}

label.el-checkbox {
    margin-right: 10px;
}

.wf-trace-icon:hover {
    color: red;
    cursor: pointer;
}
</style>
