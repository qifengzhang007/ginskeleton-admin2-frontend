<template>
  <div>
    <el-dialog v-model="propSelect.isShow" :title="propSelect.title.length > 1 ? propSelect.title : 'sql表达式'"
      width="50%" draggable top="10vh" @close="fClose">
      <template #header>
        <div>
          <el-icon>
            <Search color="#606060FF" />
          </el-icon>
          {{ propSelect.title.length > 1 ? propSelect.title : 'sql表达式' }}
        </div>
      </template>
      <div style="margin-bottom: 10px">
        <el-input type="textarea" :rows="10" v-model="propWfNodeSet.approveUsers.findUserBySqlExpr"
          style="width:calc(100%)" :placeholder="sqlExprExample" />
      </div>
      <div style="margin-top: 10px;align-items: center;display: flex;justify-content: flex-end;">
        <el-button type="primary" size="default" icon="Check" @click="fClose">确认</el-button>
      </div>
    </el-dialog>
  </div>
</template>

<script>
import { reactive, toRefs } from 'vue'

export default {
  name: "WfDesignJoinUserBySqlExpr",
  // 注册组件
  components: {},
  props: {
    propSelect: Object,   // 属性名必须固定为： propSelect
    propWfNodeSet: Object,
  },
  emits: [''],
  setup(props, context) {
    const { propSelect, propWfNodeSet } = toRefs(props)

    const stateData = reactive({
      sqlExprExample: `-- sql 表达式查询结果必须包含用户 id,user_name,real_name 3个字段
-- sql查询时涉及到的参数请使用 {{item.表单字段名}}
-- item 表示被审批的表单数据对象，从该对象程序可以获取到所有表单字段值
select id,user_name,real_name   from tb_users where id IN ( \${propFormPage.value.curdFormData.id})
      `,
    })
    const fClose = () => {
      propSelect.value.isShow = false
    }
    return {
      ...toRefs(stateData),
      propSelect,
      propWfNodeSet,
      fClose
    }
  }
}
</script>


<style scoped></style>