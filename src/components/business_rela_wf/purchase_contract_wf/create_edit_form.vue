<template>
  <el-form ref="formRef" :inline-message="true" :model="propCreateEdit.curdFormData" :rules="rules" label-position="left" label-width="110px">
    <GroupPanel title="基本信息" :groupIsShow="true">
      <template #groupContent>
        <el-row justify="space-between">
          <el-col :span="11" v-show="formFieldsConfigForWF.title.isShow">
            <el-form-item label="合同标题" prop="title">
              <el-input clearable v-model="propCreateEdit.curdFormData.title" :readonly="formFieldsConfigForWF.title.readonly" />
            </el-form-item>
          </el-col>
          <el-col :span="11" v-show="formFieldsConfigForWF.type.isShow">
            <el-form-item label="合同类型" prop="type">
              <el-select v-model.number="propCreateEdit.curdFormData.type" clearable :disabled="formFieldsConfigForWF.type.readonly">
                <el-option v-for="item in selectContractType" :key="item.value" :label="item.label" :value="item.value" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>

        <el-row justify="space-between">
          <el-col :span="11" v-show="formFieldsConfigForWF.part_a_company.isShow">
            <el-form-item label="甲方公司" prop="part_a_company">
              <el-input clearable v-model="propCreateEdit.curdFormData.part_a_company" :readonly="formFieldsConfigForWF.part_a_company.readonly" />
            </el-form-item>
          </el-col>
          <el-col :span="11" v-show="formFieldsConfigForWF.fk_users_id_draft.isShow">
            <el-form-item label="起草人" prop="fk_users_id_draft">
              <el-input clearable v-model="propCreateEdit.curdFormData.fk_users_id_draft_name" readonly>
                <template #append>
                  <el-button icon="Search" @click="fSelectUser" />
                </template>
              </el-input>
              <!-- <el-input type="hidden" clearable v-model="propCreateEdit.curdFormData.fk_users_id_draft" /> -->
            </el-form-item>
          </el-col>
        </el-row>

        <el-row justify="space-between">
          <el-col :span="11" v-show="formFieldsConfigForWF.total_money.isShow">
            <el-form-item label="合同总金额(元)" prop="total_money">
              <el-input-number controls-position="right" readonly v-model="propCreateEdit.curdFormData.total_money" :precision="2" :min="0" />
              <span style="color: #b3b3b3ff; margin-left: 2px;margin-top: -6px;">由明细金额自动汇总</span>
            </el-form-item>
          </el-col>
          <el-col :span="11" v-show="formFieldsConfigForWF.file_path.isShow">
            <el-form-item label="合同附件" prop="file_path">
              <el-input type="text" readonly clearable v-model="propCreateEdit.curdFormData.file_path">
                <template #append>
                  <el-upload :show-file-list="false" :action="actionUrl" :headers="headers" :on-success="fUploadSuccess" :on-error="fUploadError">
                    <template #trigger>
                      <el-icon title="点击上传附件">
                        <Upload />
                      </el-icon>
                    </template>
                    <span style="display: inline-block;width: 10px"></span>
                    <el-link underline="never" download="" target="_blank" title="点击下载文件" :href="fGetFileFullPath(propCreateEdit.curdFormData.file_path)">
                      <el-icon>
                        <ArrowDown />
                      </el-icon>
                    </el-link>
                  </el-upload>
                </template>
              </el-input>
            </el-form-item>
          </el-col>
        </el-row>

        <el-row justify="space-between">
          <el-col :span="24" v-show="formFieldsConfigForWF.summary.isShow">
            <el-form-item label="合同摘要" prop="summary">
              <el-input clearable type="textarea" v-model="propCreateEdit.curdFormData.summary" :rows="3" maxlength="512" show-word-limit :readonly="formFieldsConfigForWF.summary.readonly" />
            </el-form-item>
          </el-col>
        </el-row>

        <el-row justify="space-between">
          <el-col :span="24" v-show="formFieldsConfigForWF.remark.isShow">
            <el-form-item label="备注">
              <el-input clearable type="textarea" v-model="propCreateEdit.curdFormData.remark" :rows="3" maxlength="128" show-word-limit :readonly="formFieldsConfigForWF.remark.readonly" />
            </el-form-item>
          </el-col>
        </el-row>

        合同标的/明细
        <ChildrenTablePlus :propChildrenTable="childrenTable" />
      </template>
    </GroupPanel>

  </el-form>

  <!--   引入用户公共组件(选择起草人)  -->
  <SelectUser :propSelect="propSelectUser" @fSelectedCallback="fSelectedUserCallback" />
</template>

<script>
import { reactive, toRefs, watch } from "vue";
import { debounce } from 'es-toolkit'; // 对象变化监听防抖
import commonFunc from '@/libs/common_func'
import { getToken } from '@/libs/util'
import { create, edit, childrenList } from '@/api/business_rela_wf/purchase_contract'
import { getOne } from '@/api/wf/manage'
import ChildrenTablePlus from '@/components/common/children_table_plus.vue'
import SelectUser from '@/components/common/select_user.vue'
import GroupPanel from '@/components/common/group_panel.vue'

// getFormFieldsConfigForWFDefault 函数返回的字段用于流程审批界面动态改变组件的可视性、只读性
// 表单字段默认配置(供工作流设计器读取)：模块级导出，设计器直接从 module 读取，无需调用 setup()
// 使用工厂函数每次返回全新对象，避免设计器与审批流程修改字段配置时互相污染
export const getFormFieldsConfigForWFDefault = () => ({
  // 这里面的字段以对象形式定义， 主要用于控制界面元素的可视性、只读性
  // label 主要给工作流设计器展示字段使用
  title: { label: '合同标题', isShow: true, readonly: false },
  type: { label: '合同类型', isShow: true, readonly: false },
  part_a_company: { label: '甲方公司', isShow: true, readonly: false },
  fk_users_id_draft: { label: '起草人', isShow: true, readonly: false },
  total_money: { label: '合同总金额(元)', isShow: true, readonly: false },
  summary: { label: '合同摘要', isShow: true, readonly: false },
  file_path: { label: '合同附件', isShow: true, readonly: false },
  remark: { label: '备注', isShow: true, readonly: false },
  // 子表1 - 合同标的(合同明细)
  childrenTable1: {
    label: '合同标的-字段控制', isShow: true, readonly: false, children: [
      {
        label: '名称',
        field: 'name',
        isShow: true,
        readonly: false
      },
      {
        label: '规格型号',
        field: 'spec',
        isShow: true,
        readonly: false
      },
      {
        label: '数量',
        field: 'num',
        isShow: true,
        readonly: false
      },
      {
        label: '单价(元)',
        field: 'price',
        isShow: true,
        readonly: false
      },
      {
        label: '总价(元)',
        field: 'total',
        isShow: true,
        readonly: false
      },
      {
        label: '备注',
        field: 'remark',
        isShow: true,
        readonly: false
      }
    ]
  }
})

export default {
  name: "PurchaseContractForm",
  components: {
    ChildrenTablePlus,
    SelectUser,
    GroupPanel
  },
  props: {
    propCreateEdit: Object,
  },
  emits: ['fCreateEditCallback', 'fWfApproveHandler'],
  setup(props, context) {
    const { propCreateEdit } = toRefs(props)

    const stateData = reactive({
      formRef: {},
      rules: {
        title: [{ type: 'string', required: true, message: '合同标题为必填项', trigger: 'change' }],
        type: [{ type: 'number', required: true, message: '合同类型为必填项', trigger: 'change' }],
        part_a_company: [{ type: 'string', required: true, message: '甲方公司为必填项', trigger: 'change' }],
        fk_users_id_draft: [{ type: 'number', min: 1, required: true, message: '起草人为必填项', trigger: 'change' }],
      },
      selectContractType: [
        { value: 1, label: '固定资产合同' },
        { value: 2, label: '无形资产合同(软件类)' },
        { value: 3, label: '框架协议合同' },
      ],
      propSelectUser: {
        isShow: false,
        title: "选择起草人",
        mode: 'one'  // 数据选择模式： one=单选（选择后返回的结果只有一条），more(允许选择多条数据)，选择结果是一个数组
      },
      // 表单内嵌文件上传
      actionUrl: commonFunc.getApiUrlPre() + '/upload/files',
      headers: {
        Authorization: 'Bearer ' + getToken()
      },
      // 以下字段用于工作流不同审批节点的动态控制，可以动态控制不同节点显示不同的字段
      formFieldsConfigForWF: getFormFieldsConfigForWFDefault(),  // 该变量会被流程引擎动态修改。
      // 子表(合同明细)相关的配置
      childrenTable: {
        action: 'update',
        allRows: [], // 结果存储数组
        deleted_ids: '', // 子表被删除的id存储数组,返回文本格式：1,2,3
        //定义一行(条)记录所需要的字段
        rowField: {
          id: 0,
          fk_purchase_contract_id: 0,
          name: '',
          spec: '',
          num: 1,
          price: 0,
          total: 0,
          remark: ''
        },
        // 定义表的一行需要展示的全部字段格式
        rowFieldFormat: [
          {
            name: '名称',
            type: "string",
            field: 'name',
            width: '320px',
            isShow: true,
            readonly: false,
          },
          {
            name: '规格/型号',
            type: "string",
            field: 'spec',
            width: '160px',
            isShow: true,
            readonly: false,
          },
          {
            name: '数量',
            type: "number",
            field: 'num',
            width: '170px',
            precision: 0,
            min: 0,
            isShow: true,
            readonly: false,
          },
          {
            name: '单价(元)',
            type: "number",
            field: 'price',
            width: '170px',
            precision: 2,
            min: 0,
            isShow: true,
            readonly: false,
          },
          {
            name: '金额(元)',
            type: "number",
            field: 'total',
            width: '170px',
            precision: 2,
            min: 0,
            isShow: true,
            readonly: false,
            //行求和属性, 可以不设置 rowSum 行求和对象属性，组件不会报错、也不会求和
            rowSum: {
              label: '合计:',
              calcSum: true,
              accuracy: 2,
            }
          },
          {
            name: '备注',
            type: "string",
            field: 'remark',
            width: '360px',
            isShow: true,
            readonly: false,
          },
          {
            name: '删除',
            type: "action",
            field: 'action',
            width: '100px',
          },
        ],
        // 新增界面可以设置默认填充的值
        defaultListForCreate: [
          {
            id: 0,
            fk_purchase_contract_id: 0,
            name: '',
            spec: '',
            num: 1,
            price: 0,
            total: 0,
            remark: ''
          }
        ],
        // 隐藏分摊按钮（业务上不需要分摊功能）
        setDistributionBtnShow: false
      }
    })

    // 根据外部传递的业务表单id - 加载主表数据、子表数据
    const fGetOneItem = () => {
      const curdFormData = propCreateEdit.value.curdFormData
      stateData.childrenTable.deleted_ids = ''
      if (curdFormData.action === 'insert') {
        stateData.childrenTable.action = 'insert'  // 避免子表组件使用默认模板覆盖，allRows 统一由本组件管理
        stateData.childrenTable.allRows = JSON.parse(JSON.stringify(stateData.childrenTable.defaultListForCreate))
      } else {
        let sendParams = {
          form_page_code: curdFormData.form_page_code,
          form_id_uuid: curdFormData.form_id_uuid,
        }
        getOne(sendParams).then(res => {
          if (res.data.data.count >= 1) {
            const oneItem = res.data.data.data
            // 主表赋值：去除children字段后合并(用assign方式保留approve_ideas等工作流字段不被覆盖)
            const children = oneItem.children || []
            delete oneItem['children']
            Object.assign(propCreateEdit.value.curdFormData, oneItem)
            // 子表赋值
            stateData.childrenTable.action = 'update'
            stateData.childrenTable.allRows = children
          }
        }).catch(() => {
          stateData.childrenTable.allRows = []
        })
      }
    }

    // 数量、单价变化时，自动计算行金额与合同总金额
    const fCalcChildrenTotal = () => {
      let sumTotal = 0
      for (let row of stateData.childrenTable.allRows) {
        const lineTotal = Math.round((Number(row.num) || 0) * (Number(row.price) || 0) * 100) / 100
        if (row.total !== lineTotal) row.total = lineTotal   // 值相同不写入，避免触发深度监听造成重复计算
        sumTotal += lineTotal
      }
      const newTotal = Math.round(sumTotal * 100) / 100
      if (propCreateEdit.value.curdFormData.total_money !== newTotal) {
        propCreateEdit.value.curdFormData.total_money = newTotal
      }
    }


    // 子表字段的控制通过函数 - 做最终的应用
    // 以 formFieldsConfigForWF.childrenTable1.children 为最新控制值，按 field 同步到子表的 rowFieldFormat
    const fChildrenTableFieldControl = () => {
      const childrenFieldControl = stateData.formFieldsConfigForWF.childrenTable1?.children || []
      stateData.childrenTable.rowFieldFormat.forEach(rowField => {
        const fieldControl = childrenFieldControl.find(item => item.field === rowField.field)
        if (fieldControl) {
          rowField.isShow = fieldControl.isShow
          rowField.readonly = fieldControl.readonly
        }
      })
    }

    const fDebounceForCalcChildrenTotal = debounce(allRows => {
      fCalcChildrenTotal()
      fChildrenTableFieldControl()
    }, 200)

    // 通过子表数据的变化，自动计算合同总金额
    watch(() => stateData.childrenTable.allRows, () => {
      fDebounceForCalcChildrenTotal(stateData.childrenTable.allRows)
    }, { deep: true })

    // 当工作流审批界面弹出/显示时，加载子表数据
    const fDebounceForGetOneItem = debounce(val => {
      fGetOneItem()
    }, 200)

    // 工作流审批界面弹出/显示时加载表单数据
    // 注意：
    //1、如果表单只有主表数据，无需加载子表数据,那么设置 immediate: false
    //2、如果表单有主表数据+子表数据,那么设置 immediate: true
    watch(() => propCreateEdit?.value?.isShowForWf, (newVal) => {
      if (newVal) {
        fDebounceForGetOneItem()
      }
    }, { immediate: true })

    // 选择起草人
    const fSelectUser = () => {
      stateData.propSelectUser.isShow = true
    }
    // 用户模块公共对象选择结果回调
    // 水平表格：如果是单选模式（one），返回一行对象类型的数据
    const fSelectedUserCallback = (row) => {
      if (row) {
        propCreateEdit.value.curdFormData.fk_users_id_draft = row.id
        propCreateEdit.value.curdFormData.fk_users_id_draft_name = row.real_name
      }
    }

    // 上传成功后的回调
    const fUploadSuccess = (res) => {
      if (res.code === 200) {
        propCreateEdit.value.curdFormData.file_path = res.data.path
      } else {
        commonFunc.Curd.FailTips("文件上传失败：" + res.msg)
      }
    }
    // 上传失败后的回调
    const fUploadError = (errRes) => {
      const err = JSON.parse(errRes.message)
      commonFunc.Curd.FailTips("文件上传失败：" + err.msg)
    }
    // 获取附件完整路径
    const fGetFileFullPath = (shortPath) => {
      return shortPath && shortPath.length > 10 ? commonFunc.getServerIp() + shortPath : ''
    }

    const fConfirm = (wfAction) => {
      stateData.formRef.validate((valid, fields) => {
        if (valid) {
          if (stateData.childrenTable.allRows.length === 0) {
            commonFunc.Curd.FailTips('合同明细(子表)至少需要填写一条数据')
            return
          }
          // 主表单参数校验完成后，继续追加子表参数
          propCreateEdit.value.curdFormData.children = stateData.childrenTable.allRows
          propCreateEdit.value.curdFormData.children_deleted_ids = stateData.childrenTable.deleted_ids
          // 无审批流时，curd操作业务表单
          switch (propCreateEdit.value.curdFormData.action) {
            case 'insert':
              create(propCreateEdit.value.curdFormData).then(res => {
                if (res.data.code === 200) {
                  commonFunc.Curd.SuccessTips(res.data.msg)
                  context.emit('fCreateEditCallback')
                }
              }).catch(errResponse => {
                commonFunc.Curd.FailTips(errResponse.response.data.msg)
              })
              break;
            case 'update':
              edit(propCreateEdit.value.curdFormData).then(res => {
                if (res.data.code === 200) {
                  commonFunc.Curd.SuccessTips(res.data.msg)
                  context.emit('fCreateEditCallback')
                }
              }).catch(errResponse => {
                commonFunc.Curd.FailTips(errResponse.response.data.msg)
              })
              break;
            case 'approve': // 工作流审批操作
              // 审批操作 - 首先对表单进行基本更新
              edit(propCreateEdit.value.curdFormData).then(res => {
                // 对于审批表单，需要判断两个关键参数值：code=200 +  id>0 ,才能确保表单curd + 审批流程逻辑严谨
                if (res.data.code === 200 && res.data.data.id > 0) {
                  propCreateEdit.value.curdFormData.id = res.data.data.id
                  propCreateEdit.value.curdFormData.form_id_uuid = String(res.data.data.id)
                  // 表单界面数据更新成功以后 - 继续调用工作流审批相关函数
                  context.emit('fWfApproveHandler', wfAction)
                }
              }).catch(errResponse => {
                commonFunc.Curd.FailTips(errResponse.response.data.msg)
              })
              break;
          }

        } else {
        }
      })
    }

    return {
      ...toRefs(stateData),
      propCreateEdit,
      fSelectUser,
      fSelectedUserCallback,
      fUploadSuccess,
      fUploadError,
      fGetFileFullPath,
      fConfirm,
    }
  }
}
</script>

<style scoped>
.drawer-footer {
  display: block;
  text-align: center;
}

.blank-area {
  display: inline-block;
  width: 40px;
}
</style>
