<template>
  <div id="wf-join-users-set">
    <GroupPanel title="审批方式">
      <template #groupContent>
        <ul>
          <li>
            <el-checkbox label="单人单审" size="large"/>
          </li>
          <li>
            <el-checkbox label="多人单审" size="large"/>
          </li>
          <li>
            <el-checkbox label="多人并审" size="large"/>
          </li>
          <li>
            <el-checkbox label="多人串审" size="large"/>
          </li>
        </ul>
      </template>
    </GroupPanel>

    <GroupPanel title="审批人设置">
      <template #groupContent>
        <el-table :data="approveUsers" style="width: 100%" highlight-current-row size="small" max-height="250">
          <el-table-column prop="approve_user_type" label="类型" width="200"/>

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
        <el-table :data="excludeUsers" style="width: 100%" highlight-current-row size="small" max-height="300">
          <el-table-column prop="id" label="ID" width="100"/>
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
    const wfBaseInfoSet = inject('wfBaseInfoSet')
    const stateData = reactive({
      wfBaseInfoRules: {
        form_file_name: [
          {required: true, message: '由于js选择文件无法获取完整路径, 请手动输入表单文件名', trigger: 'change'},
        ],
        wf_no: [
          {required: true, message: '请输入流程编码', trigger: 'change'},
        ],
        wf_name: [
          {required: true, message: '请输入流程名称', trigger: 'change'},
        ],
        wf_version: [
          {required: true, message: '请输入流程版本', trigger: 'change'},
        ],
      },
      //审批人设置
      approveUsers: [
        {
          approve_user_type: "指定人员",
          approve_user_expr: "开发账号002"
        },
        {
          approve_user_type: "指定角色",
          approve_user_expr: "admin"
        },
        {
          approve_user_type: "动态接口/Api",
          approve_user_expr: "开发账号001"
        },
      ],
      // 排除的参与人
      excludeUsers: [
        {
          id: "1",
          name: "test001"
        },
        {
          id: "2",
          name: "demo001"
        }

      ]
    })

    // 选择业务表单
    const fSelectFormFile = () => {
      // console.log('选择业务表单')
      wfBaseInfoSet.form_file_name = ''
    }


    const fSaveWf = () => {
      // 先执行 import() 确保加载完成
      // const module = await import(wfBaseInfoSet.form_file_name)
      console.log('module:', module)

      context.emit('fWfDesignSaveCallback')
    }

    // 删除排除的参与人
    const fDelRelaIUser = (index) => {
      stateData.excludeUsers.splice(index, 1)
    }

    return {
      ...toRefs(stateData),
      wfBaseInfoSet,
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