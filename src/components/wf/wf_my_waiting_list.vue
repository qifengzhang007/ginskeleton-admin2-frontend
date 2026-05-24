<template>
    <div>
        <div class="main-title">
            <el-badge :value="waitListNNum" class="my-badge">
                <span style="float: left;font-size: 15px;">>> 待办流程</span>
            </el-badge>
            <span class="to-wf-center" @click="fClickToCenter">
                更多, 进入流程中心 >>
            </span>
        </div>
        <div>
            <ul>
                <li v-for="(item, index) in waitList" :key="index">
                    <el-badge is-dot :offset="[10, 0]">
                        <span class="wait-item-title" @click="fClickTrace(item)">
                            {{ item.wf_name }} ：{{ item.wf_title }}</span> </el-badge>
                    <br />
                    <span class="wait-item-sub-title">
                        {{ item.wf_sub_title }}
                        &NonBreakingSpace;
                        <template v-if="item.wf_handler_flag === '4'"> <el-tag type="info"
                                size="small">抄送/知会</el-tag></template>
                        <template v-else>
                            <el-tag type="primary" size="small">待处理</el-tag>
                        </template>
                    </span>
                </li>
            </ul>
        </div>
        <!--工作流组件做为子组件，用于控制(操作)表单界面的数据状态-->
        <WfDriverBusinessMain :propFormPage="curdCreateEditForBudget" @fCreateEditCallback="fCreateEditCallback" />
    </div>

</template>
<script>
import { reactive, toRefs, onMounted } from "vue";
import { myWaitList } from '@/api/wf/manage'
// import { getOne, childrenDetail } from '@/api/budget/budget_fill'
// 导入工作流组件 - 开
import WfDriverBusinessMain from '@/components/wf/wf_driver_business_main.vue'
import { useRouteStore } from "@/store/system-setting/route";

export default {
    name: "MyWfWaitingList",
    components: {
        WfDriverBusinessMain
    },
    props: {
    },
    emits: [],
    setup(props, context) {
        let routerStore = useRouteStore()

        const stateData = reactive({
            waitListNNum: 0,
            waitList: [],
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
        // 点击流程标题跳转流程详情页
        const fClickTrace = (item) => {
            console.log("行数据：", item)
            // if (item.page_code === 'budgetCreateEditForm') {
            //     // 预算填报审批
            //     getOne({ wf_approve_no: item.wf_approve_no }).then(res => {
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

            // } else if (item.page_code === 'budgetAdjustForm') {
            //     // 预算调整审批

            // }
        }
        // 查询待办数据
        const fSearch = () => {
            myWaitList({ page: 1, limit: 50 }).then(res => {
                stateData.waitList = []
                stateData.waitListNNum = res.data.data.data.length
                let counts = 0
                res.data.data.data.forEach(item => {
                    if (item.wf_title !== '') {

                        counts++
                        if (counts <= 12) {
                            stateData.waitList.push(item)
                            // 首页只展示12条数据
                        } else {
                            return
                        }
                    }
                })

                // stateData.waitList = res.data.data.data
            }).catch(errResp => {
                console.log(errResp)
                stateData.waitList = []
                stateData.waitListNNum = 0
            })
        }
        const fCreateEditCallback = () => {
            console.log("首页数据刷新 - 回调")
            fSearch()
        }

        // 进入流程中心菜单
        const fClickToCenter = () => {
            routerStore.getRoute.push('/workflow/wf_center_manage')
        }

        onMounted(() => {
            fSearch()
        })
        return {
            ...toRefs(stateData),
            fClickTrace,
            fSearch,
            fCreateEditCallback,
            fClickToCenter,
        }
    }
}
</script>

<style scoped>
.main-title {
    font-size: 16px;
    color: #414040;
    margin: 22px 10px 4px 10px;
    display: block;
    height: 36px;
    border-bottom: 1px solid #e4e7ed;
}

ul {
    list-style: none;
    margin-left: 10px;
}

li {
    margin-bottom: 10px;
    border-bottom: 1px solid #ecedee;
}

.wait-item-title {
    font-size: 15px;
    color: #088af5;
    cursor: pointer;
    vertical-align: middle;
}

span.wait-item-title:hover {
    color: #27b0ff;
}

.wait-item-sub-title {
    font-size: 12px;
    color: #909399;
    vertical-align: bottom;
}

.to-wf-center {
    float: right;
    color: #088af5;
    text-decoration: underline;
    cursor: pointer;
    font-size: 15px;
}

span.to-wf-center:hover {
    color: #69c3f7;
}

/* 自定义 badge 位置调整 - 覆盖 el-badge 默认的绝对定位偏移 */
:deep(.el-badge__content.is-fixed) {
    top: -2px !important;
    right: 2px !important;
}
</style>
