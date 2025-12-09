<template>
  <div id="wf-form-page-info">
    <!-- 渲染一个 table 操作工作流相关的表单变量-->
    <el-row justify="space-between">
      <!-- 底层表单组件设置数据状态 - 顶层值负责获取结果即可 -->
      <el-table ref="singleTableRef" size="small" style="width: 100%;height: 500px" :data="wfFormConfig">
        <el-table-column property="label" label="表单元素" width="120"/>
        <el-table-column property="visible" label="可视性" wibdth="120">
          <template #default="scope">
            <el-checkbox v-model="scope.row.visible" :label="scope.row.visible?'可视':'隐藏'"/>
          </template>
        </el-table-column>
        <el-table-column property="readonly" label="只读性">
          <template #default="scope">
            <el-checkbox v-model="scope.row.readonly" :label="scope.row.readonly?'只读':'可编辑'"/>
          </template>
        </el-table-column>
      </el-table>
    </el-row>

    <el-row justify="space-between">
      <el-col :span="22">
        <el-form-item>
          <el-button type="primary" @click="fDebug">调试</el-button>
          <el-button type="primary" @click="fDebug2">获取操作结果</el-button>
        </el-form-item>
      </el-col>
    </el-row>
  </div>
</template>
<script>
import {reactive, inject, toRefs, watch} from 'vue'

export default {
  name: "WfDesignFormPageSet",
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
    const wfNodeSet = inject('wfNodeSet')

    const stateData = reactive({
      wfFormConfigTmpObj: wfNodeSet.nodesSet.get(wfNodeSet.curSelectedNodeId),
      wfFormConfig: [],
    })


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

    // 根据表单组件路径获取组件内部有关工作流对象(变量)的值
    // const  fParseComponentRelaStateData=async  (componentAbsPath)=>{
    //   console.log('componentAbsPath:', componentAbsPath)
    //   try {
    //     // 方案1: 通过已知组件映射
    //     const formComponents = {
    //       '/src/components/system-setting/button/create_edit.vue': () => import('@/components/system-setting/button/create_edit.vue')
    //     };
    //     console.log('异步加载了？？:', formComponents[componentAbsPath])
    //
    //     if (formComponents[componentAbsPath]) {
    //       const module = await formComponents[componentAbsPath]();
    //       // 获取组件配置
    //       stateData.formComponentConfig = module.default.setup?.()?.formFieldsConfigForWF;
    //       console.log("wf-状态变量：",stateData.formComponentConfig)
    //       // for (const field of stateData.formComponentConfig) {
    //       //   console.log("字段:", field)
    //       // }
    //       for (let key in stateData.formComponentConfig) {
    //         console.log("属性:", key, "value:",stateData.formComponentConfig[key])
    //       }
    //     }
    //   } catch (error) {
    //     console.error('异步加载表单配置失败:', error);
    //   }
    // }

    const fDebug = () => {
      console.log("curSelectedNodeId:", wfNodeSet.curSelectedNodeId)
      console.log("curNodeViewSet:", wfNodeSet.curNodeViewSet)
      console.log(" wfNodeSet.nodesSet.get(wfNodeSet.curSelectedNodeId):", wfNodeSet.nodesSet.get(wfNodeSet.curSelectedNodeId))
      stateData.wfFormConfigTmpObj = wfNodeSet.nodesSet.get(wfNodeSet.curSelectedNodeId)

      for (let key in stateData.wfFormConfigTmpObj) {
        console.log("属性:", key, "value:", stateData.wfFormConfigTmpObj[key])
        stateData.wfFormConfig.push(stateData.wfFormConfigTmpObj[key])
      }


    }

    const fDebug2 = () => {
      console.log("wfFormConfig:", stateData.wfFormConfig)
    }

    watch(() => wfNodeSet, (newVal, oldVal) => {

      console.log("节点信息有变化-newVal", newVal)
      console.log("节点信息有变化-oldVal", oldVal)

      if (newVal !== oldVal) {

        stateData.wfFormConfigTmpObj = wfNodeSet.nodesSet.get(wfNodeSet.curSelectedNodeId)
        for (let key in stateData.wfFormConfigTmpObj) {
          stateData.wfFormConfig.push(stateData.wfFormConfigTmpObj[key])
        }
      }
    }, {deep: true, immediate: true})

    return {
      ...toRefs(stateData),
      fUploadFileChange,
      fDebug,
      fDebug2,
      // WF - 节点数据
      wfNodeSet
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