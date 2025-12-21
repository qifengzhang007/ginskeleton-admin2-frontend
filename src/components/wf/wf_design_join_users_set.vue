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
        <el-table style="width: 100%" highlight-current-row size="small" max-height="250" :data="joinApproveUsers" >
          <el-table-column prop="type" label="类型" width="200"/>
          <el-table-column label="表达式">
            <template #default="scope">
              <el-button size="small" type="primary" @click="fSetApproveUsers(scope.row)"> 设置</el-button>
            </template>
          </el-table-column>
        </el-table>
      </template>
    </GroupPanel>

    <GroupPanel title="排除审批人员">
      <template #groupContent>
        <el-table style="width: 100%" highlight-current-row size="small" max-height="300" :data="wfNodeSet.excludeUsers">
          <el-table-column prop="user_name" label="账号" width="100"/>
          <el-table-column prop="real_name" label="姓名"/>
          <el-table-column label="">
            <template #header>
              操作&nbsp;&nbsp;&nbsp;&nbsp;
              <el-button size="small" type="primary" @click="fSelectUser"> &nbsp;+&nbsp;</el-button>
            </template>
            <template #default="scope">
              <span class="del-rela-user" @click="fDelRelaIUser(scope.$index)">X</span>
            </template>
          </el-table-column>
        </el-table>
      </template>
    </GroupPanel>
    <!--   引入用户公共组件  -->
    <SelectUser :propSelect="propSelectUser" @fSelectedCallback="fSelectedUserCallback"/>
    <!--  引入审批人设置组件  -->
    <WfDesignJoinUsersSetDetail :propSelect="propSelectApproveUsers"/>
    <!--  引入审批岗位设置组件  -->
    <WfDesignJoinPostSetDetail :propSelect="propSelectApprovePost"/>
    <!--  引入通过sql表达式查询审批人  -->
    <WfDesignJoinUserBySqlExpr :propSelect="propSelectApproveUserBySqlExpr"/>

  </div>
</template>
<script>
import {reactive, inject, toRefs,computed} from 'vue'
import GroupPanel from "_c/common/group_panel.vue";
import SelectUser from '@/components/common/select_user.vue'
import WfDesignJoinUsersSetDetail from '@/components/wf/wf_design_join_users_set_detail.vue'
import WfDesignJoinPostSetDetail from '@/components/wf/wf_design_join_post_set_detail.vue'
import WfDesignJoinUserBySqlExpr from '@/components/wf/wf_design_join_user_by_sql_expr.vue'

export default {
  name: "WfDesignJoinUsersSet",
  // 注册组件
  components: {
    GroupPanel,
    SelectUser,
    WfDesignJoinUsersSetDetail,
    WfDesignJoinPostSetDetail,
    WfDesignJoinUserBySqlExpr,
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
      // 选择用户组件的参数
      propSelectUser: {
        businessType: 1, // 1 = 固定人员，2 = 指定岗位(角色)，3 = api接口动态查询 4 =排除人员，区分不同的事件类型，设置相关人员
        isShow: false,
        title: "选择用户",
        mode: 'more'  // 数据选择模式： one=单选（选择后返回的结果只有一条），more(允许选择多条数据)，选择结果是一个数组
      },
      // 审批人设置组件的参数
      propSelectApproveUsers: {
        isShow: false,
        title: "设置参与人",
      },
      joinApproveUsers: [
        {type: "固定人员", no: 'setUser', setUserList: wfNodeSet.approveUsers.setUserList},
        {type: "指定岗位(角色)", no: 'setPost', setPostList: wfNodeSet.approveUsers.setPostList},
        {type: "sql 动态查询", no: 'findUserBySql', findUserByApiList: wfNodeSet.approveUsers.findUserByApiList},
      ],
      propSelectApprovePost:{
        isShow: false,
        title: "设置审批岗位",
      },
      // 审批人通过sql表达式查询组件的参数
      propSelectApproveUserBySqlExpr: {
        isShow: false,
        title: "通过sql表达式查询审批人",
      },
    })
    // 将 joinApproveUsers 改为计算属性，确保数据实时更新
    // const joinApproveUsers = computed(() => {
    //   return [
    //     {type: "固定人员", no: 'setUser', setUserList: wfNodeSet.approveUsers.setUserList},
    //     {type: "指定岗位(角色)", no: 'setPost', setPostList: wfNodeSet.approveUsers.setPostList},
    //     {type: "sql 动态查询", no: 'findUserBySql', findUserByApiList: wfNodeSet.approveUsers.findUserByApiList},
    //   ]
    // })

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

    // 1.选择用户
    const fSelectUser = () => {
      stateData.propSelectUser.businessType = 4
      stateData.propSelectUser.isShow = true
    }

    // 水平表格：如果是单选模式（one），返回一行对象类型的数据，如果是多选模式（more），返回一个对象数组
    const fSelectedUserCallback = (rows) => {
      if (rows) {
        // 设置排除人员
        if (stateData.propSelectUser.businessType === 4) {
          for (let item of rows) {
            if (!wfNodeSet.excludeUsers.find((value, key) => value.id === item.id)) {
              wfNodeSet.excludeUsers.push({id:item.id,user_name: item.user_name, real_name: item.real_name})
            }
          }
        }
      }
    }

    // 2.设置审批人
    const fSetApproveUsers = (row) => {
      console.log("设置审批人:", row)
      if (row.no === "setUser") {
        stateData.propSelectApproveUsers.isShow = true

      } else if (row.no === "setPost") {
        stateData.propSelectApprovePost.isShow = true
      } else if (row.no === "findUserBySql") {
        stateData.propSelectApproveUserBySqlExpr.isShow = true
      }
    }
    //
    // watch(()=>wfNodeSet.approveUsers,(newVal,oldVal)=>{
    //   if(newVal){
    //     console.log("【审批人数据变化】:", newVal)
    //   }
    //
    // },{deep:true,immediate:true})

    return {
      ...toRefs(stateData),
      wfNodeSet,
      fSelectFormFile,
      fSaveWf,
      fDelRelaIUser,
      fSelectUser,
      fSelectedUserCallback,
      fSetApproveUsers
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