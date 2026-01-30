<template>
  <div>
    <el-dialog v-model="propSelect.isShow" :title="propSelect.title.length > 1 ? propSelect.title : '设置参与人'" width="50%"
      draggable top="10vh" @close="fClose">
      <template #header>
        <div>
          <el-icon>
            <Search color="#606060FF" />
          </el-icon>
          {{ propSelect.title.length > 1 ? propSelect.title : '设置参与人' }}
        </div>
      </template>
      <div style="margin-bottom: 10px">
        <el-button type="primary" size="small" icon="Plus" @click="fSelectedUser">选择审批人</el-button>
        <el-button type="warning" size="small" icon="UserFilled" @click="fSetCommitUser">指定为流程发起人</el-button>
      </div>
      <el-table ref="singleTableRef" size="small" style="width: 100%;height: 400px"
        :data="propWfNodeSet.approveUsers.setUserList">
        <el-table-column property="user_name" label="账号" />
        <el-table-column property="real_name" label="姓名" />
        <el-table-column label="">
          <template #header>
            删除
          </template>
          <template #default="scope">
            <span class="del-rela-user" @click="fDelRelaIUser(scope.$index)">X</span>
          </template>
        </el-table-column>
      </el-table>
      <div style="margin-top: 10px;align-items: center;display: flex;justify-content: flex-end;">
        <el-button type="primary" size="default" icon="Check" @click="fClose">确认</el-button>
      </div>
    </el-dialog>

    <!--   引入用户公共组件  -->
    <SelectUser :propSelect="propSelectUser" @fSelectedCallback="fSelectedUserCallback" />

  </div>
</template>

<script>
import { reactive, toRefs } from 'vue'
import SelectUser from '@/components/common/select_user.vue'

export default {
  name: "WfDesignJoinUsersSetDetail",
  // 注册组件
  components: {
    SelectUser
  },
  props: {
    propSelect: Object,   // 属性名必须固定为： propSelect
    propWfNodeSet: Object,
  },
  emits: [''],
  setup(props, context) {
    const { propSelect, propWfNodeSet } = toRefs(props)

    const stateData = reactive({
      propSelectUser: {
        isShow: false,
        title: "选择用户",
        mode: 'more'  // 数据选择模式： one=单选（选择后返回的结果只有一条），more(允许选择多条数据)，选择结果是一个数组
      },
    })

    // 流程参与审批人直接设置为发起人
    const fSetCommitUser = () => {
      if (!propWfNodeSet.value.approveUsers.setUserList.find((value, key) => value.id === 'wf-commit-userid')) {
        propWfNodeSet.value.approveUsers.setUserList.push({ id: 0, user_name: 'wf-commit-username', real_name: '流程发起人(执行时会自动替换)' })
      }
    }

    // 选择流程审批人
    const fSelectedUser = () => {
      stateData.propSelectUser.isShow = true
    }
    const fSelectedUserCallback = (rows) => {
      if (rows) {
        for (let item of rows) {
          if (!propWfNodeSet.value.approveUsers.setUserList.find((value, key) => value.id === item.id)) {
            propWfNodeSet.value.approveUsers.setUserList.push({ id: item.id, user_name: item.user_name, real_name: item.real_name })
          }
        }
      }
    }
    const fDelRelaIUser = (index) => {
      propWfNodeSet.value.approveUsers.setUserList.splice(index, 1)
    }

    const fClose = () => {
      propSelect.value.isShow = false
    }
    return {
      ...toRefs(stateData),
      propSelect,
      fClose,
      fSelectedUser,
      fSelectedUserCallback,
      fSetCommitUser,
      fDelRelaIUser,
      propWfNodeSet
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