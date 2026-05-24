<template>
    <div :style="{ height: bodyHeight }">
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
                    <el-button type="primary" @click="fSearch" icon="Search"
                        v-if="tableList.buttonList.select">查询</el-button>
                </el-button-group>
            </div>

            <el-table border :highlight-current-row="true" :style="tableList.style" :height="tableList.style.height"
                :data="tableList.data" ref="tableRef" @row-click="fTableRowClick">
                <TableHeader1 />
                <!--    ↓↓↓↓   业务字段  ↓↓↓↓   -->
                <el-table-column prop="wf_title" label="业务标题" sortable show-overflow-tooltip width="320" align="center">
                    <template #default="scope">
                        {{ scope.row.wf_title }}
                        <br />
                        <span style="color: #b3b3b3ff;"> {{ scope.row.wf_sub_title }}</span>
                    </template>
                </el-table-column>

                <el-table-column prop="wf_approve_no" label="审批编号" sortable show-overflow-tooltip width="310"
                    align="center">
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
                <el-table-column prop="wf_handler_flag" label="审批标签" sortable show-overflow-tooltip width="400">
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
            </el-table>
        </div>
        <div class="paging-area">
            <Paging :propPage="tableList" @fPageCallback="fPageCallback" />
        </div>
        <!--工作流组件做为子组件，用于控制(操作)表单界面的数据状态-->
        <WfDriverBusinessMain :propFormPage="curdCreateEditForBudget" @fCreateEditCallback="fCreateEditCallback" />
    </div>
</template>

<script>
import commonFunc from '@/libs/common_func'
import { useRouter } from 'vue-router'
import { reactive, toRefs } from 'vue'
import { show_button, view_button_list } from '@/api/system-setting/auth'
import Paging from '@/components/common/paging.vue'
import TableHeader1 from '@/components/common/table_header1.vue'
import TableHeader2 from '@/components/common/table_header2.vue'
import { list } from '@/api/wf/manage'
// import { getOne, childrenDetail } from '@/api/budget/budget_fill'
// 导入工作流组件 - 开
import WfDriverBusinessMain from '@/components/wf/wf_driver_business_main.vue'

export default {
    name: "WfManageIndex",
    components: {
        TableHeader1,
        TableHeader2,
        Paging,
        WfDriverBusinessMain
    },
    setup() {
        const router = useRouter()
        const stateData = reactive({
            bodyHeight: commonFunc.BodyHeight(),
            tableRef: {},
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
                },
                style: {
                    width: '100%',
                    height: commonFunc.TableHeight(),
                }
            },

            // 被审批的业务表单数据
            curdCreateEditForBudget: {
                isShow: false,
                btnIsHidden: false,  //子表中的 新增、复制一条 按钮是否隐藏，不隐藏就是取反
                childrenBtbIsHidden: true,  // 子表的按钮(新增、复制一条)是否隐藏
                action: '',
                drawerTitle: '',
                page: 'budget_fill',
                isShowForWf: false,  // 表单审批时控制相关的工作流界面是否显示
                curdFormData: {
                    // 工作流需要的字段（必须在表单添加）
                    form_id_uuid: '',  // 业务表单的id（uuid）, 使用文本存， 用于后台统一存储业务表单的唯一id
                    wf_commit_user_id: 0,  // 流程发起人 - 表单中必须存储(可以是当前登录人或者表单中的创建人字段)
                    wf_commit_user_info: '', // 流程发起人信息
                    approve_no: '',  //wf-buttonCreateEdit-000013
                    form_page_code: 'budgetCreateEditForm', // 需要和工作流载入的组件code保持一致，页面固定值
                    approve_ideas: '',  //审核意见， 默认值为空字符串即可
                    mention_user_ids: '',  // 抄送、知会人员，默认值为空字符串即可
                    addition_user_ids: '',  // 加签(前置)人员，默认值为空字符串即可
                    // ↓ 业务表单字段  ↓
                    action: '',
                    uuid: '',
                    is_budget_out_proj: '0', // 是否为预算外项目(通过预算管理界面新增：状态默认就是部门审核通过 + 复核通过)
                    rela_no: '',
                    title: '',  // 必须该有的字段 —— 业务标题， 流程审批同样需要该字段
                    fk_dhzq_org_uuid: 0,
                    fk_dhzq_org_name: '',
                    fk_user_uuid_fill: '',
                    fk_user_name_fill: '',
                    status: '1',
                    remark: '',
                    deleted_ids: '',
                    // 子表数据
                    children: [],   //  子表数据的集合，不同的子表根据条件筛选指定类型的数据
                    //复核时追加的参数
                    filter_dept: 0,
                    review_dhzq_org_uuid: 0,
                    review_user_uuid_fill: 0,
                    // review_ideas: '',
                }
            },
        })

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
            }).catch(res => {
                stateData.tableList.data = []
                stateData.tableList.total = 0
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
        const fTableRowClick = (row, column, event) => {
            stateData.tableRef.toggleRowSelection(row, undefined)
        }

        // 点击流程编号 - 追踪流程详情
        const fClickTrace = (row) => {
            console.log("行数据：", row)
            // 根据工作流模板编码 - 找到对应的业务单条数据 - 传递给追踪组件即可
            // if (row.page_code === 'budgetCreateEditForm') {
            //     // 预算填报审批
            //     getOne({ wf_approve_no: row.wf_approve_no }).then(res => {
            //         let tmpRow = res.data.data.data
            //         // console.log("单条数据：", tmpRow)  // 返回的单条数据
            //         stateData.curdCreateEditForBudget.curdFormData = Object.assign({}, tmpRow)
            //         stateData.curdCreateEditForBudget.curdFormData.is_budget_out_proj = '0'  // 非预算管理界面新增的项目
            //         stateData.curdCreateEditForBudget.curdFormData.form_id_uuid = tmpRow.uuid
            //         stateData.curdCreateEditForBudget.curdFormData.form_page_code = 'budgetCreateEditForm'
            //         //  业务审批数据时，加载子表界面数据
            //         childrenDetail(tmpRow.uuid, 0).then(res => {
            //             if (res.data.data) {
            //                 stateData.curdCreateEditForBudget.curdFormData.children = res.data.data
            //             } else {
            //                 stateData.curdCreateEditForBudget.curdFormData.children = []
            //             }
            //         })

            //         stateData.curdCreateEditForBudget.curdFormData.action = "approve"
            //         stateData.curdCreateEditForBudget.action = "approve"
            //         stateData.curdCreateEditForBudget.drawerTitle = "业务审批"
            //         stateData.curdCreateEditForBudget.isShowForWf = true
            //     }).catch(res => {
            //         stateData.curdCreateEditForBudget.curdFormData = {}
            //     })

            // } else if (row.page_code === 'budgetAdjustForm') {
            //     // 预算调整审批

            // }
        }
        const fCreateEditCallback = () => {
            fSearch()
        }

        // 导出变量、函数
        return {
            ...toRefs(stateData),
            fSearch,
            fPageCallback,
            fFormatter,
            fTableRowClick,
            fClickTrace,
            fCreateEditCallback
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
