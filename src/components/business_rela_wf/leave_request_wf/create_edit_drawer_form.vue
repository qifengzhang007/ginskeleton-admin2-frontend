<template>
  <el-form ref="formRef" :inline-message="true" :model="propCreateEdit.curdFormData" :rules="rules"
    label-position="left" label-width="110px">
    <el-row justify="space-between">
      <el-col :span="11">
        <el-form-item label="请假标题" prop="title">
          <el-input clearable v-model="propCreateEdit.curdFormData.title" />
        </el-form-item>
      </el-col>
      <el-col :span="11">
        <el-form-item label="请假类型" prop="type">
          <el-select v-model.number="propCreateEdit.curdFormData.type" clearable>
            <el-option v-for="item in selectLeaveType" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
        </el-form-item>
      </el-col>
    </el-row>

    <el-row justify="space-between">
      <el-col :span="11">
        <el-form-item label="开始时间" prop="start_datetime">
          <el-date-picker type="datetime" clearable v-model="propCreateEdit.curdFormData.start_datetime" 
          placeholder="yyyy-mm-dd HH:mm:ss" value-format="YYYY-MM-DD HH:mm:ss" @change="fChangeStartDatetime"/>
        </el-form-item>
      </el-col>
      <el-col :span="11">
        <el-form-item label="截止时间" prop="end_datetime">
          <el-date-picker  type="datetime" clearable v-model="propCreateEdit.curdFormData.end_datetime" 
          placeholder="yyyy-mm-dd HH:mm:ss" value-format="YYYY-MM-DD HH:mm:ss" @change="fChangeEndDatetime"/>
        </el-form-item>
      </el-col>
    </el-row>

        <el-row justify="space-between">
      <el-col :span="11">
        <el-form-item label="请假时长(小时)" prop="request_range">
          <el-input type="number" clearable v-model.number="propCreateEdit.curdFormData.request_range"   readonly />
        </el-form-item>
      </el-col>
    </el-row>

    <el-row justify="space-between">
      <el-col :span="24">
        <el-form-item label="请假事由" prop="reason">
          <el-input clearable type="textarea" v-model="propCreateEdit.curdFormData.reason" :rows="3" maxlength="256"
            show-word-limit />
        </el-form-item>
      </el-col>
    </el-row>

    <el-row justify="space-between">
      <el-col :span="24">
        <el-form-item label="备注">
          <el-input clearable type="textarea" v-model="propCreateEdit.curdFormData.remark" :rows="3" maxlength="128"
            show-word-limit />
        </el-form-item>
      </el-col>
    </el-row>

  </el-form>
</template>

<script>
import { nextTick, reactive, toRefs, watch } from "vue";
import commonFunc from '@/libs/common_func'
import { create, edit } from '@/api/business_rela_wf/leave_request'

export default {
  name: "CreateEditForm",
  components: {

  },
  props: {
    propCreateEdit: Object,
  },
  emits: ['fCreateEditCallback'],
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

    watch(() => propCreateEdit.value.isShow, (newVal) => {
      if (newVal) {
        nextTick(() => {
          fCalcRequestRange()
        })
      }
    })

    const fConfirm = () => {
      stateData.formRef.validate((valid, fields) => {
        if (valid) {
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
      fConfirm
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
