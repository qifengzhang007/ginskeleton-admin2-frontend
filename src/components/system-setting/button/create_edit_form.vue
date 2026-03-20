<template>
  <el-form ref="formRef" :inline-message="true" :model="propCreateEdit.curdFormData" :rules="rules"
    label-position="left" label-width="110px">
    <el-row justify="space-between">
      <el-col :span="11" v-show="formFieldsConfigForWF.cn_name.isShow">
        <el-form-item label="按钮名" prop="cn_name">
          <el-input clearable v-model="propCreateEdit.curdFormData.cn_name"
            :readonly="formFieldsConfigForWF.cn_name.readonly" />
        </el-form-item>
      </el-col>
      <el-col :span="11" v-show="formFieldsConfigForWF.en_name.isShow">
        <el-form-item label="英文编码" prop="en_name">
          <el-input clearable v-model="propCreateEdit.curdFormData.en_name"
            :readonly="formFieldsConfigForWF.en_name.readonly" />
        </el-form-item>
      </el-col>
    </el-row>

    <el-row justify="space-between">
      <el-col :span="11" v-show="formFieldsConfigForWF.color.isShow">
        <el-form-item label="按钮颜色" prop="color">
          <el-input v-model="propCreateEdit.curdFormData.color" placeholder="这里的颜色只用于后台菜单展示，不作用于前端" style="width: 90%"
            :readonly="formFieldsConfigForWF.color.readonly" />
          <el-color-picker v-model="propCreateEdit.curdFormData.color" />
        </el-form-item>
      </el-col>
      <el-col :span="11" v-show="formFieldsConfigForWF.allow_method.isShow">
        <el-form-item label="请求方式" prop="allow_method">
          <el-input clearable v-model="propCreateEdit.curdFormData.allow_method" placeholder="GET、POST等"
            :readonly="formFieldsConfigForWF.allow_method.readonly" />
        </el-form-item>
      </el-col>
    </el-row>

    <el-row justify="space-between">
      <el-col :span="11" v-show="formFieldsConfigForWF.status.isShow">
        <el-form-item label="状态">
          <el-select v-model="propCreateEdit.curdFormData.status" :fit-input-width="true"
            :disabled="formFieldsConfigForWF.status.readonly">
            <el-option v-for="item in selectStatus" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
        </el-form-item>
      </el-col>
    </el-row>

    <el-row justify="space-between">
      <el-col :span="24" v-show="formFieldsConfigForWF.remark.isShow">
        <el-form-item label="备注">
          <el-input clearable type="textarea" v-model="propCreateEdit.curdFormData.remark" :rows="3" maxlength="128"
            show-word-limit :readonly="formFieldsConfigForWF.remark.readonly" />
        </el-form-item>
      </el-col>
    </el-row>
  </el-form>
</template>

<script>
import { reactive, toRefs } from "vue";
import commonFunc from '@/libs/common_func'
import { create, edit } from '@/api/system-setting/button'

export default {
  name: "buttonCreateEdit",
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
      selectStatus: commonFunc.SelectStatus,
      rules: {
        cn_name: [{ type: 'string', required: true, message: '按钮名为必填项', trigger: 'blur' }],
        en_name: [{ type: 'string', required: true, message: '按钮英文编码为必填项', trigger: 'blur' }],
        color: [{ type: 'string', required: true, message: '按钮颜色为必填项', trigger: 'blur' }],
        allow_method: [{ type: 'string', required: true, message: '请求方式为必填项', trigger: 'blur' }],
      },
      // 表单字段配置，用于需要被工作流审批的表单
      formFieldsConfigForWF: {
        // 这里面的字段以对象形式定义， 主要用于控制界面元素的可视性、只读性
        // label 主要给工作流设计器展示字段使用
        cn_name: { label: '按钮名', isShow: true, readonly: false },
        en_name: { label: '英文编码', isShow: true, readonly: false },
        color: { label: '按钮颜色', isShow: true, readonly: false },
        status: { label: '状态', isShow: true, readonly: false },
        allow_method: { label: '请求方式', isShow: true, readonly: false },
        remark: { label: '备注', isShow: true, readonly: false },
        dev_field: {
          label: '子表字段控制', isShow: true, readonly: false, children: [
            {
              label: '接口地址',
              field: 'request_url',
              isShow: true,
              readonly: false
            },
            {
              label: '备注002',
              field: 'remark',
              isShow: true,
              readonly: false
            },
          ]
        },
        dev_field2: {
          label: '子表字段控制2', isShow: true, readonly: false, children: [
            {
              label: 'AA接口地址2',
              field: 'request_url',
              isShow: true,
              readonly: false,
              children: [
                {
                  label: '三层嵌套 - AA接口地址2-1',
                  field: 'request_url_003',
                  isShow: true,
                  readonly: false
                }
              ]
            },
            {
              label: 'AA备注0022',
              field: 'remark',
              isShow: true,
              readonly: false
            },
          ]
        },
      }
    })

    const fConfirm = (wfAction) => {
      console.log("底层表单组件的confirm函数被调用:", propCreateEdit.value.curdFormData)
      // 表单参数校验完成后提交
      stateData.formRef.validate((valid, fields) => {
        if (valid) {
          switch (propCreateEdit.value.curdFormData.action) {
            case 'insert':
              create(propCreateEdit.value.curdFormData).then(res => {
                if (res.data.code === 200) {
                  commonFunc.Curd.SuccessTips(res.data.msg)
                  // 刷新主界面数据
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
                  // 刷新主界面数据
                  context.emit('fCreateEditCallback')
                }
              }).catch(errResponse => {
                commonFunc.Curd.FailTips(errResponse.response.data.msg)
              })
              break;
            case 'approve':
              // 审批操作需要其他函数去处理
              edit(propCreateEdit.value.curdFormData).then(res => {
                if (res.data.code === 200) {
                  // 表单基本的 curd 操作成功以后，需要继续调用工作流审批相关函数
                  context.emit('fWfApproveHandler', wfAction)
                  // 刷新主界面数据
                  // context.emit('fCreateEditCallback')
                }
              }).catch(errResponse => {
                commonFunc.Curd.FailTips(errResponse.response.data.msg)
              })
              break;
          }
        } else {
          //  console.log("表单字段验证失败：", fields)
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
