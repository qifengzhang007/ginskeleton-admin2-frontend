<template>
  <div ref="rootRef" :style="{ height: bodyHeight }">
    <div class="tableList-area">
      <div class="toolBanner">
        合同标题:
        <el-input clearable v-model="tableList.searchKeyWords.title" placeholder="关键词" class="keyWordsInput" />
        <el-button-group v-if="tableList.buttonGroupIsShow">
          <el-button type="primary" @click="fSearch" icon="Search" v-if="tableList.buttonList.select">查询</el-button>
          <el-button type="success" @click="fStartApprove" icon="Position" v-if="tableList.buttonList.insert">创建流程</el-button>
          <el-button type="danger" @click="fDelete('delete')" icon="Delete" v-if="tableList.buttonList.delete">批量删除</el-button>
          <!-- <el-button type="success" @click="fCreateEdit('insert')" icon="Plus" v-if="tableList.buttonList.insert">新增</el-button> -->
          <!-- <el-button type="primary" @click="fCreateEdit('update')" icon="Edit" v-if="tableList.buttonList.update">修改</el-button> -->
          <!-- <el-button type="success" @click="fStartApprove" icon="Plus" v-if="tableList.buttonList.insert">启动审批</el-button> -->
        </el-button-group>
      </div>

      <el-table border :highlight-current-row="true" :style="tableList.style" :height="tableList.style.height" :data="tableList.data" ref="tableRef" @row-click="fTableRowClick">
        <TableHeader1 />
        <el-table-column prop="approve_no" label="流程审批信息" sortable show-overflow-tooltip width="280" align="center">
          <template #default="scope">
            <template v-if="scope.row.wf_is_started === 0">
              <el-link type="danger" @click="fStartApprove(scope.row)" underline="never">启动审批 / 修改</el-link>
              <br />
              <span style="color: #e6a23c;"> 请点击 -> 启动审批</span>
            </template>
            <template v-else>
              <el-link type="primary" @click="fStartApprove(scope.row)" underline="never">流程追踪/审批</el-link>
              <br />
              <span style="color: #b3b3b3ff;"> {{ scope.row.approve_no }}</span>
            </template>
          </template>
        </el-table-column>
        <!--    ↓↓↓↓   业务字段  ↓↓↓↓   -->
        <el-table-column prop="title" label="合同标题" sortable show-overflow-tooltip width="250" />
        <el-table-column prop="type_name" label="合同类型" sortable show-overflow-tooltip width="150" />
        <el-table-column prop="part_a_company" label="甲方公司" sortable show-overflow-tooltip width="180" />
        <el-table-column prop="total_money" label="合同总金额(元)" sortable show-overflow-tooltip width="150" align="right" />
        <el-table-column prop="summary" label="合同摘要" sortable show-overflow-tooltip width="200" />
        <el-table-column prop="file_path" label="合同附件" sortable show-overflow-tooltip width="120" align="center">
          <template #default="scope">
            <el-link v-if="scope.row.file_path" type="primary" :href="commonFunc.getServerIp() + scope.row.file_path" target="_blank" download underline="never">下载</el-link>
          </template>
        </el-table-column>
        <el-table-column prop="detail_counts" label="合同标的" sortable show-overflow-tooltip width="120" align="center">
          <template #default="scope">
            <el-link type="primary" @click="fChildrenDetail(scope.row)">查看明细数据</el-link>
          </template>
        </el-table-column>
        <el-table-column prop="fk_users_id_draft_name" label="起草人" sortable show-overflow-tooltip width="120" />
        <el-table-column prop="remark" label="备注" sortable show-overflow-tooltip width="200" />
        <!--     ↑↑↑↑   业务字段  ↑↑↑↑   -->
        <el-table-column prop="approve_no" label="审批编号" sortable show-overflow-tooltip width="250" />
        <el-table-column prop="approve_cur_node" label="当前节点" sortable show-overflow-tooltip width="150" />
        <el-table-column prop="status_name" label="最新审批状态" sortable show-overflow-tooltip width="150" />
        <TableHeader2 />
      </el-table>
    </div>
    <div class="paging-area">
      <Paging :propPage="tableList" @fPageCallback="fPageCallback" />
    </div>

    <!--    新增、修改组件： 需要两个必传参数：1.属性变量、2.新增或者修改后的回调函数 -->
    <CreateEditDrawer :propCreateEdit="curdCreateEdit" @fCreateEditCallback="fCreateEditCallback" />
    <!--    删除组件 : 需要两个必传参数：1.属性变量、2.删除后的回调函数  -->
    <DeleteDataDialog :propDelete="curdDelete" @fDeleteCallback="fDeleteCallback" />
    <!--工作流组件做为子组件，用于控制(操作)表单界面的数据状态-->
    <WfDriverBusinessMain :propFormPage="curdCreateEdit" @fCreateEditCallback="fCreateEditCallback" />
    <!--    合同标的明细展示弹窗组件 -->
    <ChildrenDetail :propData="childrenDetail" />
  </div>
</template>

<script>
import commonFunc from '@/libs/common_func'
import { useRouter } from 'vue-router'
import { reactive, toRefs } from 'vue'
import useTableLayout from '@/libs/use_table_layout'
import { show_button, view_button_list } from '@/api/system-setting/auth'
import DeleteDataDialog from '@/components/common/delete_data_dialog.vue'
import Paging from '@/components/common/paging.vue'
import TableHeader1 from '@/components/common/table_header1.vue'
import TableHeader2 from '@/components/common/table_header2.vue'
import { destroy, list } from '@/api/business_rela_wf/purchase_contract'
import CreateEditDrawer from './create_edit_drawer.vue'
import ChildrenDetail from './children_detail.vue'
import { useUserStore } from "@/store/system-setting/user";
// 导入工作流组件 - 开
import WfDriverBusinessMain from '@/components/wf/wf_driver_business_main.vue'

export default {
  name: "PurchaseContractWfIndex",
  components: {
    TableHeader1,
    TableHeader2,
    CreateEditDrawer,
    DeleteDataDialog,
    ChildrenDetail,
    Paging,
    WfDriverBusinessMain
  },
  setup() {
    const router = useRouter()
    const userStore = useUserStore()
    const stateData = reactive({
      commonFunc: commonFunc,
      bodyHeight: commonFunc.BodyHeight(),
      tableRef: {},
      tableList: {
        searchKeyWords: {
          type: -1,
          title: '',
          page: 1,
          limit: 20
        },
        total: 0,
        data: [],
        buttonGroupIsShow: false,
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
      curdCreateEdit: {
        isShowForWf: false, // 用于被工作流加载时显示form表单组件
        isShow: false,
        drawerTitle: '',
        curdFormData: {
          // 业务表单基本字段(主表)
          action: '',
          id: 0,
          title: '',
          type: 1,
          part_a_company: '',
          total_money: 0,
          summary: '',
          file_path: '',
          remark: '',
          fk_users_id_draft: 0,
          fk_users_id_draft_name: '',
          // ↓业务表单相关的流程审批字段，工作流需要的字段，
          // 必须在后台业务数据库表添加在字段有：
          // form_id_uuid、wf_commit_user_id、wf_commit_user_info、approve_no、form_page_code
          form_id_uuid: '',  // 业务表单的id（uuid）, 文本类型， 用于后台统一存储业务表单的唯一id
          wf_commit_user_id: userStore.getUserInfo.id,  // 流程发起人userid - 表单中必须存储(可以是当前登录人或者表单中的创建人字段)
          wf_commit_user_info: userStore.getUserInfo.fk_auth_organization_post_name + '/' + userStore.getUserInfo.real_name, // 流程发起人部门岗位信息
          approve_no: '',  //wf-buttonCreateEdit-000013
          form_page_code: 'PurchaseContractForm', //该值保持与 create_edit_form.vue 中的 name 名称一致

          approve_ideas: '',  //审核意见， 默认值为空字符串即可
          mention_user_ids: '',  // 抄送、知会人员，默认值为空字符串即可
          addition_user_ids: '',  // 加签(前置)人员，默认值为空字符串即可
          wf_sub_title: ''  // 流程审批副标题，必须字段
        }
      },
      curdDelete: {
        actionName: '',
        isShow: false,
        ids: '',
        delCounts: 0,
        serverResCode: 0,
        serverResMsg: '',
      },
      // 合同标的明细弹窗参数
      childrenDetail: {
        isShow: false,
        drawerTitle: '合同标的明细',
        id: 0, // 主表id，用于查询子表(合同标的)数据
      }
    })

    // 页面布局自适应：工具栏小屏换行、表格高度按剩余区域自动重算
    const { rootRef } = useTableLayout(stateData)

    const btnElementAuth = () => {
      view_button_list(router.currentRoute.value.meta.id).then(res => {
        show_button(res.data.data, stateData.tableList.buttonList)
        stateData.tableList.buttonGroupIsShow = true
        fSearch()
      }).catch(res => {
      })
    }
    btnElementAuth()

    const fSearch = () => {
      list(stateData.tableList.searchKeyWords).then(res => {
        stateData.tableList.data = res.data.data.data
        stateData.tableList.total = res.data.data.count
      }).catch(res => {
        stateData.tableList.data = []
        stateData.tableList.total = 0
      })
    }
    const fPageCallback = () => {
      fSearch()
    }

    const fCreateEdit = (action) => {
      switch (action) {
        case 'insert':
          // 关闭页面会导致默认值重置，所以需要默认值的字段手动追加一下
          stateData.curdCreateEdit.curdFormData.type = 1
          stateData.curdCreateEdit.curdFormData.total_money = 0
          stateData.curdCreateEdit.curdFormData.fk_users_id_draft = userStore.getUserInfo.id
          stateData.curdCreateEdit.curdFormData.fk_users_id_draft_name = userStore.getUserInfo.real_name
          stateData.curdCreateEdit.curdFormData.form_page_code = 'PurchaseContractForm'
          stateData.curdCreateEdit.curdFormData.wf_commit_user_id = userStore.getUserInfo.id
          stateData.curdCreateEdit.curdFormData.wf_commit_user_info = userStore.getUserInfo.fk_auth_organization_post_name + '/ ' + userStore.getUserInfo.real_name

          delete stateData.curdCreateEdit.curdFormData['id']
          break;
        // case 'update':
      }
      stateData.curdCreateEdit.curdFormData.action = action
      stateData.curdCreateEdit.drawerTitle = commonFunc.CurdActionName[action]
      stateData.curdCreateEdit.isShow = true
    }
    const fCreateEditCallback = () => {
      fSearch()
    }

    const fDelete = (action) => {
      const selectedArray = stateData.tableRef.getSelectionRows()
      const resObj = commonFunc.GetArrayColumnConcatVals(selectedArray, 'id')
      if (commonFunc.Curd.DestroyCheckForOneItem(resObj.id.length >= 1)) {
        stateData.curdDelete.actionName = commonFunc.CurdActionName[action]
        stateData.curdDelete.isShow = true
        stateData.curdDelete.ids = resObj.id.toString()
        stateData.curdDelete.delCounts = resObj.id.length
      }
    }
    const fDeleteCallback = () => {
      destroy(stateData.curdDelete.ids).then(res => {
        stateData.curdDelete.serverResCode = res.data.code
        stateData.curdDelete.serverResMsg = res.data.msg
        fSearch()

      }).catch(errResponse => {
        stateData.curdDelete.serverResCode = errResponse.response.status
        stateData.curdDelete.serverResMsg = errResponse.response.data.msg
      })
    }

    const fTableRowClick = (row, column, event) => {
      stateData.tableRef.toggleRowSelection(row, undefined)
    }

    // 查看合同标的明细 - 弹出明细展示弹窗组件
    const fChildrenDetail = (row) => {
      stateData.childrenDetail.id = row.id
      stateData.childrenDetail.drawerTitle = '合同标的明细 - ' + row.title
      stateData.childrenDetail.isShow = true
    }

    // 启动审批 -  传递参数，弹出相关的审批页面即可
    const fStartApprove = (row = {}) => {
      if (Object.keys(row).length >= 1) {
        // 1、创建流程 + 保存后，启动流程时走当前逻辑
        stateData.curdCreateEdit.curdFormData = Object.assign({}, stateData.curdCreateEdit.curdFormData, row)
        stateData.curdCreateEdit.curdFormData.form_id_uuid = String(stateData.curdCreateEdit.curdFormData.id)
      } else {
        //2、针对直接从空白表单创建 + 提交，一次性创建的流程，走当前逻辑
        stateData.curdCreateEdit.curdFormData.id = 0
        stateData.curdCreateEdit.curdFormData.form_id_uuid = ''
        stateData.curdCreateEdit.curdFormData.type = 1
      }
      // 去除更新无关的字段，根据实际需求删除
      delete stateData.curdCreateEdit.curdFormData['created_at']
      delete stateData.curdCreateEdit.curdFormData['updated_at']
      delete stateData.curdCreateEdit.curdFormData['detail_counts']
      delete stateData.curdCreateEdit.curdFormData['type_name']


      stateData.curdCreateEdit.curdFormData.form_page_code = 'PurchaseContractForm'
      stateData.curdCreateEdit.curdFormData.wf_commit_user_id = userStore.getUserInfo.id
      stateData.curdCreateEdit.curdFormData.wf_commit_user_info = userStore.getUserInfo.fk_auth_organization_post_name + '/ ' + userStore.getUserInfo.real_name
      stateData.curdCreateEdit.curdFormData.action = "approve"
      stateData.curdCreateEdit.drawerTitle = "采购合同流程审批"
      stateData.curdCreateEdit.isShowForWf = true
    }

    return {
      ...toRefs(stateData),
      rootRef,

      fSearch,
      fPageCallback,
      fCreateEdit,
      fCreateEditCallback,
      fDelete,
      fDeleteCallback,
      fTableRowClick,
      fChildrenDetail,
      fStartApprove
    }
  }
}
</script>

<style scoped>
.keyWordsInput {
  width: 150px;
  margin-left: 4px;
  margin-right: 10px;
}
</style>
