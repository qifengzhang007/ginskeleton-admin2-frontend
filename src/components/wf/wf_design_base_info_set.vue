<template>
  <div id="wf-base-info">
    <el-form ref="wfBaseInfoRef" :inline-message="true" :model="wfBaseInfoSet" :rules="wfBaseInfoRules" label-position="left" label-width="110px">
      <el-row justify="space-between">
        <el-col :span="22">
          <el-form-item label="流程编号" prop="wfNo">
            <el-input clearable v-model="wfBaseInfoSet.wfNo"/>
          </el-form-item>
        </el-col>
      </el-row>
      <el-row justify="space-between">
        <el-col :span="22">
          <el-form-item label="流程名称" prop="wfName">
            <el-input clearable v-model="wfBaseInfoSet.wfName"/>
          </el-form-item>
        </el-col>
      </el-row>
      <el-row justify="space-between">
        <el-col :span="22">
          <el-form-item label="绑定表单" prop="pageName">
            <el-select v-model="wfBaseInfoSet.pageName" placeholder="Select" style="width: 304px" @change="fSelectFormPage">
              <el-option v-for="item in definedPages" :key="item.code" :label="item.name" :value="item.code"/>
            </el-select>
          </el-form-item>

        </el-col>
      </el-row>

      <el-row justify="space-between">
        <el-col :span="22">
          <el-form-item label="流程版本" prop="wfVersion">
            <el-input clearable v-model="wfBaseInfoSet.wfVersion"/>
          </el-form-item>
        </el-col>
      </el-row>
      <el-row justify="space-between">
        <el-col :span="22">
          <el-form-item label="备注">
            <el-input clearable type="textarea" :rows="5" v-model="wfBaseInfoSet.wfRemark"/>
          </el-form-item>
        </el-col>
      </el-row>
      <el-row justify="space-between">
        <el-col :span="22">
          <el-form-item label="创建时间" prop="wfCreatedTime">
            <el-input readonly type="text" v-model="wfBaseInfoSet.wfCreatedTime"/>
          </el-form-item>
        </el-col>
      </el-row>
      <el-row justify="space-between">
        <el-col :span="22">
          <el-form-item label="更新时间" prop="wfUpdatedTime">
            <el-input readonly type="text" v-model="wfBaseInfoSet.wfUpdatedTime"/>
          </el-form-item>
        </el-col>
      </el-row>
      <el-row justify="space-between">
        <el-col :span="22">
          <el-form-item>
            <el-button type="primary" @click="fSaveWf">保存</el-button>
          </el-form-item>
        </el-col>
      </el-row>
    </el-form>
  </div>
</template>
<script>
import {reactive, inject, toRefs, defineAsyncComponent} from 'vue'
import WfApproveDataState from './wf_busyness_data.js'

export default {
  name: "WfDesignBaseInfoSet",
  components: {
    // 注册组件
  },
  props: {
    // propWf: {
    //   type: Object,
    //   default: {}
    // }
  },
  emits: ['fWfDesignSaveCallback'],

  setup(props, context) {
    const wfBaseInfoSet = inject('wfBaseInfoSet')
    const stateData = reactive({
      // 定义的所有页面组件信息
      definedPages: WfApproveDataState.defineApproveFormPages,

      wfBaseInfoRules: {
        pageName: [
          {required: true, message: '请选择绑定页面', trigger: 'change'},
        ],
        wfNo: [
          {required: true, message: '请输入流程编码', trigger: 'change'},
        ],
        wfName: [
          {required: true, message: '请输入流程名称', trigger: 'change'},
        ],
        wfVersion: [
          {required: true, message: '请输入流程版本', trigger: 'change'},
        ],
      }
    })

    // 选择业务表单
    const fSelectFormPage = (pageCode) => {
      console.log('pageCode:' + pageCode)
      wfBaseInfoSet.pageCode=pageCode
      wfBaseInfoSet.pageLoad = ((WfApproveDataState.defineApproveFormPages.find(item => item.code === pageCode)))?.loadPage
      wfBaseInfoSet.pageLoad().then((module) => {
        const formFieldsConfig = module.default.setup?.()?.formFieldsConfigForWF?.value
        // console.log("表单字段配置：", formFieldsConfig)
        for (let key in formFieldsConfig) {
          console.log("属性:", key, "value:", formFieldsConfig[key])
        }

        // stateData.wfFormConfig=[]
        // for (let key in formFieldsConfig){
        //   stateData.wfFormConfig.push({
        //     label:formFieldsConfig[key].label,
        //     visible:formFieldsConfig[key].visible,
        //     readonly:formFieldsConfig[key].readonly,
        //   })
        //   console.log("属性:", key, "value:",formFieldsConfig[key])
        // }
        // 现在可以正常访问 cn_name 了
        // const cnNameConfig = formFieldsConfig?.cn_name
        // console.log("cn_name 配置：", cnNameConfig)
      })
    }


    const fUploadFileChange = (uploadFile, uploadFiles) => {
      // const file = uploadFile.raw;
      // const reader = new FileReader();
      //
      // reader.onload = (e) => {
      //   console.log("e:",e)
      //   const fileContent = e.target.result;
      //   // 验证文件是否为 Vue 组件
      //   if (file.name.endsWith('.vue') && fileContent.includes('<template>') && fileContent.includes('</template>')) {
      //     // 创建一个 Blob 对象
      //     const blob = new Blob([fileContent], { type: 'text/plain' });
      //     // 创建一个临时 URL
      //     const url = URL.createObjectURL(blob);
      //     // 动态导入组件
      //     stateData.dynamicComponent = defineAsyncComponent(() => import(url));
      //     console.log('动态组件已导入:', stateData.dynamicComponent);
      //     // 释放临时 URL
      //     URL.revokeObjectURL(url);
      //   } else {
      //     console.error('选择的文件不是有效的 Vue 组件文件');
      //   }
      // };
      //
      // reader.readAsText(file);

    }
    const fSaveWf = () => {
      // 先执行 import() 确保加载完成
      // const module = await import(wfBaseInfoSet.pageName)
      // console.log('module:', module)

      context.emit('fWfDesignSaveCallback')
    }

    // 根据表单组件路径获取组件内部有关工作流对象(变量)的值
    const fParseComponentRelaStateData = async (componentAbsPath) => {
      //
      try {
        // 方案1: 通过已知组件映射
        const formComponents = {
          componentAbsPath: () => import('@/components/system-setting/button/create_edit.vue')
        };

        if (formComponents[componentAbsPath]) {
          const module = await formComponents[componentAbsPath]();
          // 获取组件配置
          stateData.formComponentConfig = module.default.setup?.()?.formFieldsConfigForWF;
          console.log("wf-状态变量：", stateData.formComponentConfig)
        }
      } catch (error) {
        console.error('异步加载表单配置失败:', error);
      }
    }

    return {
      ...toRefs(stateData),
      wfBaseInfoSet,
      fSelectFormPage,
      fUploadFileChange,
      fSaveWf,
      // WF 状态变量函数
      fParseComponentRelaStateData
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