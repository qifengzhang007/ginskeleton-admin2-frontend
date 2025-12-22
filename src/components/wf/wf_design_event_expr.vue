<template>
  <div>
    <el-dialog v-model="propSelect.isShow" :title="propSelect.title.length>1?propSelect.title:'事件表达式'" width="50%" draggable top="10vh" @close="fClose">
      <template #header>
        <div>
          <el-icon>
            <Search color="#606060FF"/>
          </el-icon>
          {{ propSelect.title.length > 1 ? propSelect.title : '事件表达式' }}
        </div>
      </template>
      <div style="margin-bottom: 10px">
        <el-input type="textarea" :rows="10" v-model="propWfNodeSet.tempShowEventExpr" style="width:calc(100%)" :placeholder="eventExprExample"/>
      </div>
      <div style="margin-top: 10px;align-items: center;display: flex;justify-content: flex-end;">
        <el-button type="primary" size="default" icon="Check" @click="fConfirm">确认</el-button>
      </div>
    </el-dialog>
  </div>
</template>

<script>
import {reactive,  toRefs} from 'vue'

export default {
  name: "WfDesignEventExpr",
  // 注册组件
  components: {},
  props: {
    propSelect: Object,   // 属性名必须固定为： propSelect
    propWfNodeSet:Object,
  },
  emits: ['fSetApproveEventSaveCallback'],
  setup(props, context) {
    const {propSelect,propWfNodeSet} = toRefs(props)

    const stateData = reactive({
      eventExprExample: `//EXAMPLE 为当前表单页面设置js事件表达式
console.log("js事件表达式");
propFormPage.value=updated_at = new Date().toLocaleString();
// 设置状态为已保存
propFormPage.value.status = 1;
//EXAMPLE`,
    })
    const fClose = () => {
      context.emit('fSetApproveEventSaveCallback', propWfNodeSet.value.tempShowEventExpr)
    }
    const fConfirm = () => {
      propSelect.value.isShow = false
    }
    return {
      ...toRefs(stateData),
      propSelect,
      fClose,
      fConfirm,
      propWfNodeSet
    }
  }
}
</script>


<style scoped>

</style>