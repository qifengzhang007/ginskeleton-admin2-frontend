<template>
  <div>
    <el-drawer v-model="propCreateEdit.isShow" :before-close="fClose" :close-on-click-modal="false" direction="rtl"
      :title="propCreateEdit.drawerTitle" :size="drawerSize" resizable>
      <template #default>
        <SeekbarForDrawer />
        <el-form ref="formRef" :inline-message="true" :model="propCreateEdit.curdFormData" :rules="rules"
          label-position="left" label-width="110px">
          <el-row justify="space-between">
            <el-col :span="11">
              <el-form-item label="岗位名称" prop="org_post_id">
                <el-input clearable v-model="propCreateEdit.curdFormData.post_name" readonly>
                  <template #append>
                    <el-button icon="Search" @click="fSelectOrgPost" />
                  </template>
                </el-input>
                <el-input type="hidden" clearable v-model="propCreateEdit.curdFormData.org_post_id" />
              </el-form-item>
            </el-col>
            <el-col :span="11">
              <el-form-item label="用户名" prop="user_id">
                <el-input clearable v-model="propCreateEdit.curdFormData.user_name" readonly>
                  <template #append>
                    <el-button icon="Search" @click="fSelectUser" />
                  </template>
                </el-input>
                <el-input type="hidden" clearable v-model="propCreateEdit.curdFormData.user_id" />
              </el-form-item>
            </el-col>
          </el-row>

          <el-row justify="space-between">
            <el-col :span="11">
              <el-form-item label="状态">
                <el-select v-model="propCreateEdit.curdFormData.status" :fit-input-width="true">
                  <el-option v-for="item in selectStatus" :key="item.value" :label="item.label" :value="item.value" />
                </el-select>
              </el-form-item>
            </el-col>
            <el-col :span="11">
              <el-form-item label="设置系统管理员">
                <el-select v-model="propCreateEdit.curdFormData.is_system_manage" :fit-input-width="true">
                  <el-option v-for="item in YesOrNoList" :key="item.value" :label="item.label" :value="item.value" />
                </el-select>
              </el-form-item>
            </el-col>
          </el-row>

          <el-row justify="space-between">
            <el-col :span="24">
              <el-form-item label="备注">
                <el-input clearable type="textarea" v-model="propCreateEdit.curdFormData.remark" :rows="3"
                  maxlength="128" show-word-limit />
              </el-form-item>
            </el-col>
          </el-row>
          <span style="color: red">岗位/角色 扩展数据管理权限,这里配置当前[岗位名称]管理的其他节点，程序代码(sql)中可自行根据配置关系进行数据权限管理.</span>
          <br />
          <span style="color: red">注意：相同岗位只需要配置一次，其他岗位的成员自动拥有相同的管理节点,删除也是同理。</span>
          <ChildrenTable :propChildrenTable="childrenTable" />
        </el-form>
      </template>

      <template #footer>
        <div class="drawer-footer">
          <el-button type="primary" @click="fConfirm">{{ propCreateEdit.drawerTitle }}</el-button>
        </div>
      </template>

    </el-drawer>

    <!--   引入用户公共组件  -->
    <SelectUser :propSelect="propSelectUser" @fSelectedCallback="fSelectedUserCallback" />
    <!--   引入组织机构公共组件  -->
    <SelectOrgPost :propSelect="propSelectOrgPost" @fSelectedCallback="fSelectedOrgPostCallback" />
  </div>
</template>

<script>
import { reactive, toRefs, watch } from "vue";
import commonFunc from '@/libs/common_func'
import SeekbarForDrawer from '@/components/common/seekbar_for_drawer.vue'
import { create, edit } from '@/api/system-setting/org_post_members'
import SelectUser from '@/components/common/select_user.vue'
import SelectOrgPost from '@/components/common/select_org_post.vue'
import ChildrenTable from '@/components/common/children_table.vue'
import { debounce } from 'es-toolkit'// 导入防抖函数

export default {
  name: "CreateEdit",
  components: {
    SeekbarForDrawer,
    SelectUser,
    SelectOrgPost,
    ChildrenTable
  },
  props: {
    propCreateEdit: Object,
  },
  emits: ['fCreateEditCallback'],
  setup(props, context) {
    const { propCreateEdit } = toRefs(props)
    const formCreateEdit = Object.assign({}, propCreateEdit.value)

    const stateData = reactive({
      drawerSize: '55%',
      formRef: {},
      selectStatus: commonFunc.SelectStatus,
      rules: {
        org_post_id: [{ type: 'number', min: 1, required: true, message: '岗位为必填项', trigger: 'blur' }],
        user_id: [{ type: 'number', min: 1, required: true, message: '用户名名称为必填项', trigger: 'blur' }],
      },
      propSelectUser: {
        isShow: false,
        title: "选择用户",
        mode: 'one'  // 数据选择模式： one=单选（选择后返回的结果只有一条），more(允许选择多条数据)，选择结果是一个数组
      },
      propSelectOrgPost: {
        isShow: false,
        title: "选择 部门 -> 岗位",
        mode: 'one'  // 对于树形列表此参数无效
      },
      YesOrNoList: commonFunc.YesOrNoList,
      // 子表相关的配置
      childrenTable: {
        action: propCreateEdit.value.curdFormData.action,
        allRows: [], // 结果存储数组
        deleted_ids: '', // 子表 被删除的id存储数组,返回文本格式：1,2,3
        //定义一行(条)记录所需要的字段
        rowField: {
          id: 0,
          fk_auth_organization_post_id: 0,
          fk_auth_organization_post_name: '',
          has_auth_organization_post_id: 0,
          has_auth_organization_post_name: '',
          status: 1,
          remark: ''
        },
        // 定义表的一行需要展示的全部字段格式
        rowFieldFormat: [
          {
            name: '数据节点',//表单名称
            type: "dialog",//类型{弹出框}
            field: 'has_auth_organization_post_name',//字段名
            componentPath: './select_org_post.vue',  // 只能使用相对路径，基准路径就是 ChildrenTable 子表的目录
            width: 6,//宽度,参考 elementPlus 的row、col布局，一个  row 由24个column构成
            //字段与弹出框组件字段的映射
            map: {
              has_auth_organization_post_id: 'id',
              has_auth_organization_post_name: 'title'
            },
            isShow: true,
            readonly: false
          },
          {
            name: '状态',
            type: "selectOption",
            field: 'status',
            width: 3,
            options: [
              {
                label: "启用",
                value: 1,
              },
              {
                label: "禁用",
                value: 0,
              },
            ],
            isShow: true,
            readonly: false
          },
          {
            name: '备注',
            type: "string",
            field: 'remark',
            width: 14,
            isShow: true,
            readonly: false
          },
          {
            name: '删除',
            type: "action",
            field: 'action',
            width: 2,
          },
        ],
        // 新增界面可以设置默认填充的值
        defaultListForCreate: []
      }
    })

    // 抽屉界面相关的操作
    const fClose = (done) => {
      // 关闭按钮销毁变量
      commonFunc.objInit(propCreateEdit.value.curdFormData)
      stateData.childrenTable.deleted_ids = ''
      stateData.childrenTable.allRows = []
      propCreateEdit.value.curdFormData.del_extra_org_ids = ''
      propCreateEdit.value.curdFormData.children = []
      done()
    }

    // 确认事件
    const fConfirm = () => {
      // 表单参数校验完成后提交
      stateData.formRef.validate((valid, fields) => {
        if (valid) {
          propCreateEdit.value.curdFormData.children = stateData.childrenTable.allRows
          propCreateEdit.value.curdFormData.del_extra_org_ids = stateData.childrenTable.deleted_ids

          for (let index in propCreateEdit.value.curdFormData.children) {
            propCreateEdit.value.curdFormData.children[index].fk_auth_organization_post_id = parseInt(propCreateEdit.value.curdFormData.org_post_id)
            propCreateEdit.value.curdFormData.children[index].fk_auth_organization_post_name = propCreateEdit.value.curdFormData.org_post_name
          }

          switch (propCreateEdit.value.curdFormData.action) {
            case 'insert':
              create(propCreateEdit.value.curdFormData).then(res => {
                if (res.data.code === 200) {
                  commonFunc.Curd.SuccessTips(res.data.msg)
                  // 刷新主界面数据
                  context.emit('fCreateEditCallback')
                }
              }).catch(errResponse => {
                commonFunc.Curd.FailTips(errResponse.response.data.msg)
              })
              break;
            case 'update':
              edit(propCreateEdit.value.curdFormData).then(res => {
                if (res.data.code === 200) {
                  commonFunc.Curd.SuccessTips(res.data.msg)
                  // 刷新主界面数据
                  context.emit('fCreateEditCallback')
                }
              }).catch(errResponse => {
                commonFunc.Curd.FailTips(errResponse.response.data.msg)
              })
              break;
          }
        } else {
          //  console.log("表单字段验证失败：", fields)
        }
      })
    }

    // 公共组件
    // 1.选择用户
    const fSelectUser = () => {
      stateData.propSelectUser.isShow = true
    }
    // 用户模块公共对象选择结果回调
    // 水平表格：如果是单选模式（one），返回一行对象类型的数据，如果是多选模式（more），返回一个对象数组
    const fSelectedUserCallback = (row) => {
      if (row) {
        propCreateEdit.value.curdFormData.user_id = row.id
        propCreateEdit.value.curdFormData.user_name = row.user_name
        propCreateEdit.value.curdFormData.real_name = row.real_name
      }
    }
    // 2..选择岗位
    const fSelectOrgPost = () => {
      stateData.propSelectOrgPost.isShow = true
    }
    // 部门岗位公共对象选择结果回调
    // 树形表格：返回结果是一个对象
    const fSelectedOrgPostCallback = (row) => {
      if (row) {
        propCreateEdit.value.curdFormData.org_post_id = row.id
        propCreateEdit.value.curdFormData.post_name = row.title
      }
    }
    const fDebounce = debounce((newCurdFormData) => {
      if (newCurdFormData && newCurdFormData.action === 'update' && newCurdFormData.children) {
        // console.log("newCurdFormData:", newCurdFormData.children)
        if (newCurdFormData.children) {
          stateData.childrenTable.allRows = newCurdFormData.children
        }

      }
    }, 300)
    // 监听表单属性变量变化，修改界面如果子表有数据，需要填充子表
    watch(() => propCreateEdit.value.curdFormData, (newCurdFormData, oldCurdFormData) => {
      fDebounce(newCurdFormData)
    }, { deep: true, immediate: true })

    return {
      ...toRefs(stateData),
      propCreateEdit,
      formCreateEdit,
      fClose,
      fConfirm,
      fSelectOrgPost,
      fSelectUser,
      fSelectedUserCallback,
      fSelectedOrgPostCallback
    }
  }
}
</script>

<style scoped>
.drawer-footer {
  display: block;
  text-align: center;
}
</style>
