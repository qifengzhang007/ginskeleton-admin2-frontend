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
          <el-input clearable v-model="propCreateEdit.curdFormData.type" />
        </el-form-item>
      </el-col>
    </el-row>

    <el-row justify="space-between">
      <el-col :span="11">
        <el-form-item label="开始时间" prop="start_datetime">
          <el-input clearable v-model="propCreateEdit.curdFormData.start_datetime" placeholder="yyyy-mm-dd HH:mm:ss" />
        </el-form-item>
      </el-col>
      <el-col :span="11">
        <el-form-item label="截止时间" prop="end_datetime">
          <el-input clearable v-model="propCreateEdit.curdFormData.end_datetime" placeholder="yyyy-mm-dd HH:mm:ss" />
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
import { reactive, toRefs } from "vue";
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
        title: [{ type: 'string', required: true, message: '请假标题为必填项', trigger: 'blur' }],
        type: [{ type: 'string', required: true, message: '请假类型为必填项', trigger: 'blur' }],
        start_datetime: [{ type: 'string', required: true, message: '开始时间为必填项', trigger: 'blur' }],
        end_datetime: [{ type: 'string', required: true, message: '截止时间为必填项', trigger: 'blur' }],
        reason: [{ type: 'string', required: true, message: '请假事由为必填项', trigger: 'blur' }],
      },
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
