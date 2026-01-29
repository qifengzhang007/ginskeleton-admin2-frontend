<template>
  <div id="wf-base-info">
    <el-form ref="wfBaseInfoRef" :inline-message="true" :model="propWfBaseInfoSet" :rules="wfBaseInfoRules"
      label-position="left" label-width="110px">
      <el-row justify="space-between">
        <el-col :span="22">
          <el-form-item label="流程编号" prop="wfNo">
            <el-input clearable v-model="propWfBaseInfoSet.wfNo" />
          </el-form-item>
        </el-col>
      </el-row>
      <el-row justify="space-between">
        <el-col :span="22">
          <el-form-item label="流程名称" prop="wfName">
            <el-input clearable v-model="propWfBaseInfoSet.wfName" />
          </el-form-item>
        </el-col>
      </el-row>
      <el-row justify="space-between">
        <el-col :span="22">
          <el-form-item label="绑定表单" prop="pageName">
            <el-select v-model="propWfBaseInfoSet.pageName" placeholder="请绑定表单页面" style="width: calc(100% - 2px)"
              @change="fSelectFormPage">
              <el-option v-for="item in definedPages" :key="item.code" :label="item.name" :value="item.code" />
            </el-select>
          </el-form-item>

        </el-col>
      </el-row>

      <el-row justify="space-between">
        <el-col :span="22">
          <el-form-item label="流程版本" prop="wfVersion">
            <el-input clearable v-model="propWfBaseInfoSet.wfVersion" />
          </el-form-item>
        </el-col>
      </el-row>
      <el-row justify="space-between">
        <el-col :span="22">
          <el-form-item label="备注">
            <el-input clearable type="textarea" :rows="5" v-model="propWfBaseInfoSet.wfRemark" />
          </el-form-item>
        </el-col>
      </el-row>
      <el-row justify="space-between">
        <el-col :span="22">
          <el-form-item label="是否发布" prop="status">
            <el-select v-model="propWfBaseInfoSet.status" style="width: calc(100% - 2px)">
              <el-option v-for="item in [{ label: '是', value: 1 }, { label: '否', value: 0 }]" :key="item.value"
                :label="item.label" :value="item.value" />
            </el-select>
          </el-form-item>

        </el-col>
      </el-row>
      <el-row justify="space-between">
        <el-col :span="22">
          <el-form-item label="创建人" prop="fkAddUserName">
            <el-input readonly type="text" v-model="propWfBaseInfoSet.fkAddUserName" />
          </el-form-item>
        </el-col>
      </el-row>
      <el-row justify="space-between">
        <el-col :span="22">
          <el-form-item label="创建时间" prop="wfCreatedTime">
            <el-input readonly type="text" v-model="propWfBaseInfoSet.wfCreatedTime" />
          </el-form-item>
        </el-col>
      </el-row>
      <el-row justify="space-between">
        <el-col :span="22">
          <el-form-item label="更新时间" prop="wfUpdatedTime">
            <el-input readonly type="text" v-model="propWfBaseInfoSet.wfUpdatedTime" />
          </el-form-item>
        </el-col>
      </el-row>
      <el-row justify="space-between">
        <el-col :span="22">
          <el-form-item>
            <el-button type="primary" @click="fSaveWf">
              {{ propWfBaseInfoSet.action === 'wf_update' ? '保存流程' : '新建流程' }}
            </el-button>
            <span style="display: inline-block;height:20px;width:50px" </span>
              <el-checkbox v-model="isUpdateExecutingWfTpl" v-if="propWfBaseInfoSet.action === 'wf_update'"
                label="同时更新在途流程" size="large" />
          </el-form-item>
        </el-col>
      </el-row>
    </el-form>
  </div>
</template>
<script>
import { reactive, toRefs, watch } from 'vue'
import WfApproveDataState from './wf_busyness_data.js'

export default {
  name: "WfDesignBaseInfoSet",
  components: {
    // 注册组件
  },
  props: {
    propWfBaseInfoSet: Object,
  },
  emits: ['fWfDesignSaveCallback', 'fFormPageChange'],

  setup(props, context) {
    const { propWfBaseInfoSet } = toRefs(props)
    const stateData = reactive({
      wfBaseInfoRef: {},
      // 定义的所有页面组件信息
      definedPages: WfApproveDataState.defineApproveFormPages,
      isUpdateExecutingWfTpl: false,// 是否更新执行中的流程模板
      wfBaseInfoRules: {
        pageName: [
          { required: true, message: '请选择绑定页面', trigger: 'change' },
        ],
        wfNo: [
          { required: true, message: '请输入流程编码', trigger: 'change' },
        ],
        wfName: [
          { required: true, message: '请输入流程名称', trigger: 'change' },
        ],
        wfVersion: [
          { required: true, message: '请输入流程版本', trigger: 'change' },
        ],
      }
    })

    const fSelectFormPage = (pageCode) => {
      propWfBaseInfoSet.value.pageCode = pageCode
      propWfBaseInfoSet.value.pageLoad = ((WfApproveDataState.defineApproveFormPages.find(item => item.code === pageCode)))?.loadPage
      context.emit('fFormPageChange', pageCode)
    }

    const fSaveWf = () => {
      //添加表单参数验证
      stateData.wfBaseInfoRef.validate((valid) => {
        if (valid) {
          context.emit('fWfDesignSaveCallback', stateData.isUpdateExecutingWfTpl)
        } else {
          console.log('校验失败')
        }
      })
    }

    return {
      ...toRefs(stateData),
      propWfBaseInfoSet,
      fSelectFormPage,
      fSaveWf,
    }
  }
}
</script>

<style scoped>
.upload-style {
  height: 30px;
  background: #409eff;
}
</style>