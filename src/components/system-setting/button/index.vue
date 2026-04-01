<template>
  <div :style="{ height: bodyHeight }">
    <div class="tableList-area">
      <div class="toolBanner">
        按钮名称:
        <el-input clearable v-model="tableList.searchKeyWords.button_name" placeholder="关键词" class="keyWordsInput" />
        <el-button-group v-if="tableList.buttonGroupIsShow">
          <el-button type="primary" @click="fSearch" icon="Search" v-if="tableList.buttonList.select">查询</el-button>
          <el-button type="success" @click="fCreateEdit('insert')" icon="Plus"
            v-if="tableList.buttonList.insert">新增</el-button>
          <el-button type="primary" @click="fCreateEdit('update')" icon="Edit"
            v-if="tableList.buttonList.update">修改</el-button>
          <el-button type="danger" @click="fDelete('delete')" icon="Delete"
            v-if="tableList.buttonList.delete">删除</el-button>
          <el-button type="success" @click="fStartApprove" icon="Plus"
            v-if="tableList.buttonList.insert">启动审批</el-button>
        </el-button-group>
      </div>

      <el-table border :highlight-current-row="true" :style="tableList.style" :height="tableList.style.height"
        :data="tableList.data" ref="tableRef" @row-click="fTableRowClick">
        <TableHeader1 />
        <!--    ↓↓↓↓   业务字段  ↓↓↓↓   -->

        <el-table-column prop="cn_name" label="按钮名" sortable show-overflow-tooltip />
        <el-table-column prop="en_name" label="英文编码" sortable show-overflow-tooltip />
        <el-table-column prop="color" width="100" align="center" label="按钮颜色" sortable show-overflow-tooltip>
          <template #default="scope">
            <span
              :style="{ display: 'inline-block', backgroundColor: scope.row.color, width: '20px', height: '20px' }" />
          </template>
        </el-table-column>
        <el-table-column prop="allow_method" label="允许请求方式" sortable show-overflow-tooltip />

        <!--     ↑↑↑↑   业务字段  ↑↑↑↑   -->
        <el-table-column prop="status" label="状态" sortable show-overflow-tooltip :formatter="fFormatter" />
        <TableHeader2 />
      </el-table>
    </div>
    <div class="paging-area">
      <Paging :propPage="tableList" @fPageCallback="fPageCallback" />

    </div>

    <!--    新增、修改组件： 需要两个必传参数：1.属性变量、2.新增或者修改后的回调函数 -->
    <CreateEdit :propCreateEdit="curdCreateEdit" @fCreateEditCallback="fCreateEditCallback" />
    <!--    删除组件 : 需要两个必传参数：1.属性变量、2.删除后的回调函数  -->
    <DeleteDataDialog :propDelete="curdDelete" @fDeleteCallback="fDeleteCallback" />
    <!--工作流组件做为子组件，用于控制(操作)表单界面的数据状态-->
    <WfDriverBusinessMain :propFormPage="curdCreateEdit" @fCreateEditCallback="fCreateEditCallback" />
  </div>
</template>

<script>
import commonFunc from '@/libs/common_func'
import { useRouter } from 'vue-router'
import { reactive, toRefs } from 'vue'
import { show_button, view_button_list } from '@/api/system-setting/auth'
import DeleteDataDialog from '@/components/common/delete_data_dialog.vue'
import Paging from '@/components/common/paging.vue'
import TableHeader1 from '@/components/common/table_header1.vue'
import TableHeader2 from '@/components/common/table_header2.vue'
import { destroy, list } from '@/api/system-setting/button'
import CreateEdit from './create_edit.vue'
// 导入工作流组件 - 开
import WfDriverBusinessMain from '@/components/wf/wf_driver_business_main.vue'

export default {
  name: "ButtonIndex",
  components: {
    TableHeader1,
    TableHeader2,
    CreateEdit,
    DeleteDataDialog,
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
          button_name: '',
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
      // 新增、修改时，传递给子组件的属性变量，
      curdCreateEdit: {
        isShow: false,
        isShowForWf: false,  // 表单审批时控制相关的工作流界面是否显示
        drawerTitle: '',
        curdFormData: {
          // 工作流需要的字段（必须在表单添加）
          form_id_uuid: '',  // 业务表单的id（uuid）, 用于后台统一存储业务表单的唯一id
          wf_commit_user_id: 14,  // 流程发起人 - 表单中必须存储(可以是当前登录人或者表单中的创建人字段)
          wf_commit_user_info: 'xxx公司 / xxx 部门 / 张三',  // 请根据实际业务表单动态生成此格式即可，格式不是必须的，供参考
          // wf_commit_user_name: 'boshi002',  // 流程发起人-账号（省略即可，后台会根据id解析）
          // wf_commit_user_real_name: '博士002', //  流程发起人-姓名（省略即可，后台会根据id解析）
          approve_no: '',  //wf-buttonCreateEdit-2026-0000007
          form_page_code: 'buttonCreateEdit', // 需要和工作流载入的组件code保持一致，页面固定值
          approve_ideas: '',  //审核意见， 默认值为空字符串即可
          mention_user_ids: '',  // 抄送、知会人员，默认值为空字符串即可
          addition_user_ids: '',  // 加签(前置)人员，默认值为空字符串即可
          title: '',  // 审批标题，必填字段，业务表必须增加该字段，做为流程审批同意的标题
          // 表单基本字段
          action: '',
          id: 0,
          cn_name: '',
          en_name: '',
          color: '',
          allow_method: '',
          status: 1,
          remark: '',
        }
      },
      // 删除数据时，传递给子组件的属性变量，数据格式如下：
      curdDelete: {
        actionName: '',
        isShow: false,
        ids: '',
        delCounts: 0,
        // ↓↓↓  请求接口后服务端返回的 code 和 msg
        serverResCode: 0,
        serverResMsg: '',
      }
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

    // 新增、修改相关
    const fCreateEdit = (action) => {
      switch (action) {
        case 'insert':
          stateData.curdCreateEdit.curdFormData.status = 1
          delete stateData.curdCreateEdit.curdFormData['id']  // 去除新增无关的字段 id
          break;
        case 'update':
          const selectedArray = stateData.tableRef.getSelectionRows()
          if (commonFunc.Curd.EditCheck(selectedArray.length === 1)) {
            stateData.curdCreateEdit.curdFormData = Object.assign({}, selectedArray[0])
            delete stateData.curdCreateEdit.curdFormData['created_at']  // 去除更新无关的字段
            delete stateData.curdCreateEdit.curdFormData['updated_at']
          } else {
            return
          }
          break;
      }
      stateData.curdCreateEdit.curdFormData.action = action
      stateData.curdCreateEdit.drawerTitle = commonFunc.CurdActionName[action]
      stateData.curdCreateEdit.isShow = true
    }
    const fCreateEditCallback = () => {
      fSearch()
    }

    // 启动审批
    const fStartApprove = () => {
      const selectedArray = stateData.tableRef.getSelectionRows()
      if (commonFunc.Curd.EditCheck(selectedArray.length === 1)) {
        stateData.curdCreateEdit.curdFormData = Object.assign({}, stateData.curdCreateEdit.curdFormData, selectedArray[0])
        stateData.curdCreateEdit.curdFormData.form_id_uuid = String(stateData.curdCreateEdit.curdFormData.id)
        delete stateData.curdCreateEdit.curdFormData['created_at']  // 去除更新无关的字段
        delete stateData.curdCreateEdit.curdFormData['updated_at']
      } else {
        return
      }
      stateData.curdCreateEdit.curdFormData.action = "approve"
      stateData.curdCreateEdit.drawerTitle = "业务审批"
      stateData.curdCreateEdit.isShowForWf = true
    }

    // 删除之前收集请求参数、弹出对话框
    const fDelete = (action) => {
      const selectedArray = stateData.tableRef.getSelectionRows()
      const resObj = commonFunc.GetArrayColumnConcatVals(selectedArray, 'id')
      if (commonFunc.Curd.DestroyCheckForOneItem(resObj.id.length === 1)) {
        stateData.curdDelete.actionName = commonFunc.CurdActionName[action]
        stateData.curdDelete.isShow = true
        stateData.curdDelete.ids = resObj.id.toString()
        stateData.curdDelete.delCounts = resObj.id.length
      }
    }
    //请求接口删除数据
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

    // 格式化 status 字段
    const fFormatter = (row, column) => {
      return commonFunc.StatusMap[row.status]
    }
    const fTableRowClick = (row, column, event) => {
      stateData.tableRef.toggleRowSelection(row, undefined)
    }

    // 导出变量、函数
    return {
      ...toRefs(stateData),

      fSearch,
      fPageCallback,
      fCreateEdit,
      fCreateEditCallback,
      fDelete,
      fDeleteCallback,
      fFormatter,
      fTableRowClick,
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
