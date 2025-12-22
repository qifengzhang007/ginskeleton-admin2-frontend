<template>
  <div>
    <el-dialog v-model="propSelect.isShow" :title="propSelect.title.length>1?propSelect.title:'设置审批岗位(角色)'" width="50%" draggable top="10vh"  @close="fClose">
      <template #header>
        <div>
          <el-icon>
            <Search color="#606060FF"/>
          </el-icon>
          {{ propSelect.title.length > 1 ? propSelect.title : '设置审批岗位(角色)' }}
        </div>
      </template>
      <div style="margin-bottom: 10px">
        <el-button type="primary" size="small" icon="Plus" @click="fSelectOrgPost">添加审批岗位</el-button>
      </div>
      <el-table ref="singleTableRef" size="small" style="width: 100%;height: 400px" :data="propWfNodeSet.approveUsers.setPostList">
        <el-table-column property="id" label="ID"/>
        <el-table-column property="title" label="岗位名称"/>
        <el-table-column label="">
          <template #header>
            删除
          </template>
          <template #default="scope">
            <span class="del-rela-user" @click="fDelRelaIPost(scope.$index)">X</span>
          </template>
        </el-table-column>
      </el-table>
      <div style="margin-top: 10px;align-items: center;display: flex;justify-content: flex-end;">
        <el-button type="primary" size="default" icon="Check" @click="fClose">确认</el-button>
      </div>
    </el-dialog>
    <!--   引入组织机构公共组件  -->
    <SelectOrgPost :propSelect="propSelectOrgPost" @fSelectedCallback="fSelectedOrgPostCallback"/>
  </div>
</template>

<script>
import {reactive, toRefs} from 'vue'
import SelectOrgPost from '@/components/common/select_org_post.vue'

export default {
  name: "WfDesignJoinPostSetDetail",
  // 注册组件
  components: {
    SelectOrgPost
  },
  props: {
    propSelect: Object,   // 属性名必须固定为： propSelect
    propWfNodeSet: Object,
  },
  emits: [''],
  setup(props, context) {
    const {propSelect,propWfNodeSet} = toRefs(props)

    const stateData = reactive({
      propSelectOrgPost: {
        isShow: false,
        title: "选择 部门 -> 岗位",
        mode: 'one'  // 对于树形列表次参数无效
      },
    })
    const fDelRelaIPost = (index) => {
      propWfNodeSet.value.approveUsers.setPostList.splice(index, 1)
    }

    // 2..选择岗位
    const fSelectOrgPost = () => {
      stateData.propSelectOrgPost.isShow = true
    }
    // 部门岗位公共对象选择结果回调
    // 树形表格：返回结果是一个对象
    const fSelectedOrgPostCallback = (row) => {
      if (row) {
        if (!propWfNodeSet.value.approveUsers.setPostList.find((value, key) => value.id === row.id)) {
          propWfNodeSet.value.approveUsers.setPostList.push({id:row.id,title: row.title})
        }
      }
    }

    const fClose = () => {
      propSelect.value.isShow = false
    }
    return {
      ...toRefs(stateData),
      propSelect,
      fClose,
      fDelRelaIPost,
      fSelectOrgPost,
      fSelectedOrgPostCallback,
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