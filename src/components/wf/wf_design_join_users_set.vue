<template>
  <div id="wf-join-users-set">
    <GroupPanel title="审批方式">
      <template #groupContent>
        <el-radio-group v-model="wfNodeSet.approveMethod">
          <el-radio :value=1>单人单审</el-radio>
          <el-radio :value=2>多人单审</el-radio>
          <el-radio :value=3>多人并审</el-radio>
          <el-radio :value=4>多人串审</el-radio>
        </el-radio-group>
      </template>
    </GroupPanel>

    <GroupPanel title="审批人设置">
      <template #groupContent>
        <el-table :data="wfNodeSet.approveUsers" style="width: 100%" highlight-current-row size="small" max-height="250">
          <el-table-column prop="userType" label="类型" width="200"/>
          <el-table-column label="表达式">
            <template #default="scope">
              <el-button size="small" type="primary"> 设置</el-button>
            </template>
          </el-table-column>
        </el-table>
      </template>
    </GroupPanel>

    <GroupPanel title="排除审批人员">
      <template #groupContent>
        <el-table  style="width: 100%" highlight-current-row size="small" max-height="300" :data="wfNodeSet.excludeUsers">
          <el-table-column prop="uuid" label="ID" width="100"/>
          <el-table-column prop="name" label="姓名"/>
          <el-table-column label="">
            <template #header>
              操作&nbsp;&nbsp;&nbsp;&nbsp;
              <el-button size="small" type="primary"> &nbsp;+&nbsp;</el-button>
            </template>
            <template #default="scope">
              <span class="del-rela-user" @click="fDelRelaIUser(scope.$index)">X</span>
            </template>
          </el-table-column>
        </el-table>
      </template>
    </GroupPanel>

  </div>
</template>
<script>
import {reactive, inject, toRefs} from 'vue'
import GroupPanel from "_c/common/group_panel.vue";

export default {
  name: "WfDesignJoinUsersSet",
  components: {
    GroupPanel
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

    })

    // 选择业务表单
    const fSelectFormFile = () => {
      // console.log('选择业务表单')
      wfNodeSet.form_file_name = ''
    }

    const fSaveWf = () => {
      context.emit('fWfDesignSaveCallback')
    }

    // 删除排除的参与人
    const fDelRelaIUser = (index) => {
      wfNodeSet.excludeUsers.splice(index, 1)
    }

    return {
      ...toRefs(stateData),
      wfNodeSet,
      fSelectFormFile,
      fSaveWf,
      fDelRelaIUser
    }
  }
}
</script>

<style scoped>
.del-rela-user {
  display: flex;
  justify-content: center;
  align-items: center;
  width: 30px;
  height: 25px;
  border: #d8dee1 1px solid;
  color: red;
  cursor: pointer;
}
</style>