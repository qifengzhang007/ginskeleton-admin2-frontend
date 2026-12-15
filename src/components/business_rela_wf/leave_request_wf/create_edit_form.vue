<template>
  <el-form ref="formRef" :inline-message="true" :model="propCreateEdit.curdFormData" :rules="rules" label-position="left" label-width="110px">
    <el-row justify="space-between">
      <el-col :span="11" v-show="formFieldsConfigForWF.title.isShow">
        <el-form-item label="请假标题" prop="title">
          <el-input clearable v-model="propCreateEdit.curdFormData.title" :readonly="formFieldsConfigForWF.title.readonly" />
        </el-form-item>
      </el-col>
      <el-col :span="11" v-show="formFieldsConfigForWF.type.isShow">
        <el-form-item label="请假类型" prop="type">
          <el-select v-model.number="propCreateEdit.curdFormData.type" clearable :disabled="formFieldsConfigForWF.type.readonly">
            <el-option v-for="item in selectLeaveType" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
        </el-form-item>
      </el-col>
    </el-row>

    <el-row justify="space-between">
      <el-col :span="11" v-show="formFieldsConfigForWF.start_datetime.isShow">
        <el-form-item label="开始时间" prop="start_datetime">
          <el-date-picker type="datetime" clearable v-model="propCreateEdit.curdFormData.start_datetime" placeholder="yyyy-mm-dd HH:mm:ss" value-format="YYYY-MM-DD HH:mm:ss" @change="fChangeStartDatetime" :readonly="formFieldsConfigForWF.start_datetime.readonly" />
        </el-form-item>
      </el-col>
      <el-col :span="11" v-show="formFieldsConfigForWF.end_datetime.isShow">
        <el-form-item label="截止时间" prop="end_datetime">
          <el-date-picker type="datetime" clearable v-model="propCreateEdit.curdFormData.end_datetime" placeholder="yyyy-mm-dd HH:mm:ss" value-format="YYYY-MM-DD HH:mm:ss" @change="fChangeEndDatetime" :readonly="formFieldsConfigForWF.end_datetime.readonly" />
        </el-form-item>
      </el-col>
    </el-row>

    <el-row justify="space-between">
      <el-col :span="11" v-show="formFieldsConfigForWF.request_range.isShow">
        <el-form-item label="请假时长(小时)" prop="request_range">
          <el-input type="number" clearable v-model.number="propCreateEdit.curdFormData.request_range" disabled :readonly="formFieldsConfigForWF.request_range.readonly" />
        </el-form-item>
      </el-col>
    </el-row>

    <el-row justify="space-between">
      <el-col :span="24" v-show="formFieldsConfigForWF.reason.isShow">
        <el-form-item label="请假事由" prop="reason">
          <el-input clearable type="textarea" v-model="propCreateEdit.curdFormData.reason" :rows="3" maxlength="256" show-word-limit :readonly="formFieldsConfigForWF.reason.readonly" />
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

  </el-form>
</template>

<script>
import { nextTick, reactive, toRefs, watch } from "vue";
import commonFunc from '@/libs/common_func'
import { create, edit } from '@/api/business_rela_wf/leave_request'
import { getOne } from '@/api/wf/manage'

// getFormFieldsConfigForWFDefault 函数返回的字段用于流程审批界面动态改变组件的可视性、只读性
// 表单字段默认配置(供工作流设计器读取)：模块级导出，设计器直接从 module 读取，无需调用 setup()
// 使用工厂函数每次返回全新对象，避免设计器与审批流程修改字段配置时互相污染
export const getFormFieldsConfigForWFDefault = () => ({
  // 这里面的字段以对象形式定义， 主要用于控制界面元素的可视性、只读性
  // label 主要给工作流设计器展示字段使用
  title: { label: '标题', isShow: true, readonly: false },
  type: { label: '请假类型', isShow: true, readonly: false },
  start_datetime: { label: '开始时间', isShow: true, readonly: false },
  end_datetime: { label: '截止时间', isShow: true, readonly: false },
  request_range: { label: '请假时长(小时)', isShow: true, readonly: false },
  reason: { label: '请假事由', isShow: true, readonly: false },
  remark: { label: '备注', isShow: true, readonly: false },
  // 支持子表字段的嵌套控制，请查看文档中的定义示例
})

export default {
  name: "LeaveRequestForm",
  components: {

  },
  props: {
    propCreateEdit: Object,
  },
  emits: ['fCreateEditCallback', 'fWfApproveHandler'],
  setup(props, context) {
    const { propCreateEdit } = toRefs(props)

    const stateData = reactive({
      drawerSize: '55%',
      formRef: {},
      rules: {
        title: [{ type: 'string', required: true, message: '请假标题为必填项', trigger: 'change' }],
        type: [{ type: 'number', required: true, message: '请假类型为必填项', trigger: 'change' }],
        start_datetime: [{ type: 'string', required: true, message: '开始时间为必填项', trigger: 'change' }],
        end_datetime: [{ type: 'string', required: true, message: '截止时间为必填项', trigger: 'change' }],
        reason: [{ type: 'string', required: true, message: '请假事由为必填项', trigger: 'change' }],
      },
      selectLeaveType: [
        { value: 1, label: '事假' },
        { value: 2, label: '病假' },
        { value: 3, label: '调休' },
        { value: 4, label: '年假' },
        { value: 5, label: '产假' },
      ],
      // 以下字段用于工作流不同审批节点的动态控制，可以动态控制不同节点显示不同的字段
      formFieldsConfigForWF: getFormFieldsConfigForWFDefault(),
    })

    const fCalcRequestRange = () => {
      const { start_datetime, end_datetime } = propCreateEdit.value.curdFormData
      if (start_datetime && end_datetime) {
        const start = new Date(start_datetime)
        const end = new Date(end_datetime)
        if (end > start) {
          const diffMs = end - start
          const diffHours = diffMs / (1000 * 60 * 60)
          propCreateEdit.value.curdFormData.request_range = Math.round(diffHours * 100) / 100
        } else {
          propCreateEdit.value.curdFormData.request_range = 0
        }
      }
    }

    const fChangeStartDatetime = (startDate) => {
      const { end_datetime } = propCreateEdit.value.curdFormData
      if (startDate && end_datetime) {
        const end = new Date(end_datetime)
        if (end <= new Date(startDate)) {
          propCreateEdit.value.curdFormData.end_datetime = ''
        }
      }
      fCalcRequestRange()
    }

    const fChangeEndDatetime = (endDate) => {
      const { start_datetime } = propCreateEdit.value.curdFormData
      if (start_datetime && endDate) {
        const start = new Date(start_datetime)
        if (new Date(endDate) <= start) {
          propCreateEdit.value.curdFormData.end_datetime = ''
          propCreateEdit.value.curdFormData.request_range = 0
          return
        }
      }
      fCalcRequestRange()
    }

    // 普通表单界面弹出/显示
    watch(() => propCreateEdit?.value?.isShow, (newVal) => {
      if (newVal) {
        nextTick(() => {
          fCalcRequestRange()
        })
      }
    })

    // 根据外部传递的业务表单id - 统一由后台接口 getOne 加载单条数据(与采购合同流程处理方案保持一致)
    // 注意：请假流程属于单表模式，后台接口只返回主表数据，不会返回 children 相关字段、数据；
    // 只有主表+子表模式的业务表，后台接口才会返回 children 字段，赋值前需要做存在性判断
    const fGetOneItem = () => {
      const curdFormData = propCreateEdit.value.curdFormData
      if (curdFormData.action === 'insert') {
        return  // 新增界面数据由用户填写，无需加载
      }
      let sendParams = {
        form_page_code: curdFormData.form_page_code,
        form_id_uuid: curdFormData.form_id_uuid,
      }
      getOne(sendParams).then(res => {
        if (res.data.data.count >= 1) {
          // 单表模式没有children字段；兼容主表+子表模式返回的children字段，统一剔除，避免污染curdFormData
          if ('children' in res.data.data.data) {
            delete res.data.data.data['children']
          }
          // 主表赋值：用assign方式保留approve_ideas等工作流字段不被覆盖
          Object.assign(propCreateEdit.value.curdFormData, res.data.data.data)
        }
      }).catch(() => {
      })
    }

    // 工作流审批界面弹出/显示时加载表单数据
    // 注意：
    //1、如果表单只有主表数据，无需加载子表数据,那么设置 immediate: false
    //2、如果表单有主表数据+子表数据,那么设置 immediate: true
    watch(() => propCreateEdit?.value?.isShowForWf, (newVal) => {
      if (newVal) {
        fGetOneItem()
      }
    }, { immediate: false })


    const fConfirm = (wfAction) => {
      stateData.formRef.validate((valid, fields) => {
        if (valid) {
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
      fChangeStartDatetime,
      fChangeEndDatetime,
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
