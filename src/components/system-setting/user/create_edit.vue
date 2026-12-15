<template>
  <div>
    <el-drawer v-model="propCreateEdit.isShow" :before-close="fClose" :close-on-click-modal="false" direction="rtl" :title="propCreateEdit.drawerTitle" :size="drawerSize" resizable>
      <template #default>
        <SeekbarForDrawer />
        <el-form ref="formRef" :inline-message="true" :model="propCreateEdit.curdFormData" :rules="rules" label-position="left" label-width="110px">
          <el-row justify="space-between">
            <el-col :span="11">
              <el-form-item label="用户名" prop="user_name">
                <el-input clearable v-model="propCreateEdit.curdFormData.user_name" />
              </el-form-item>
            </el-col>
            <el-col :span="11">
              <el-form-item label="姓名" prop="real_name">
                <el-input clearable v-model="propCreateEdit.curdFormData.real_name" />
              </el-form-item>
            </el-col>
          </el-row>

          <el-row justify="space-between">
            <el-col :span="11">
              <el-form-item label="密码" prop="pass">
                <el-input clearable type="password" v-model="propCreateEdit.curdFormData.pass" placeholder="" show-password />
              </el-form-item>
            </el-col>
            <el-col :span="11">
              <el-form-item label="联系方式">
                <el-input clearable v-model="propCreateEdit.curdFormData.phone" />
              </el-form-item>
            </el-col>
          </el-row>

          <el-row justify="space-between">
            <el-col :span="11">
              <el-form-item label="隶属部门">
                <el-input clearable v-model="propCreateEdit.curdFormData.organization_post_name" readonly>
                  <template #append>
                    <el-button icon="Search" @click="fSelectOrgPost" />
                  </template>
                </el-input>
              </el-form-item>
            </el-col>

            <el-col :span="11">
              <el-form-item label="状态">
                <el-select v-model="propCreateEdit.curdFormData.status" :fit-input-width="true">
                  <el-option v-for="item in selectStatus" :key="item.value" :label="item.label" :value="item.value" />
                </el-select>
              </el-form-item>
            </el-col>
          </el-row>
          <el-row justify="space-between">
            <el-col :span="11">
              <el-form-item label="流程审批优先级">
                <el-input-number v-model="propCreateEdit.curdFormData.wf_priority" :min="1" :max="99" controls-position="right" />
              </el-form-item>
            </el-col>
            <el-col :span="11">
              <el-form-item label="流程代理人">
                <el-input clearable v-model="propCreateEdit.curdFormData.wf_proxy_user_name" @change="fChangeCall">
                  <template #append>
                    <el-button icon="Search" @click="fSelectUser" />
                  </template>
                </el-input>
                <el-input type="hidden" clearable v-model="propCreateEdit.curdFormData.wf_proxy_user_id" />
              </el-form-item>
            </el-col>
          </el-row>

          <el-row justify="space-between">
            <el-col :span="11">
              <el-form-item label="上传头像">
                <UploadFile @fUploadCallback="fUploadCallback" extension=".png,.jpg,.jpeg" />
              </el-form-item>
            </el-col>
            <el-col :span="11">
              <el-form-item label="">
                <Image :propImgShortPath="propCreateEdit.curdFormData.avatar" width="100px" height="100px" />
              </el-form-item>
            </el-col>
          </el-row>

          <el-row justify="space-between">
            <el-col :span="24">
              <el-form-item label="备注">
                <el-input clearable type="textarea" v-model="propCreateEdit.curdFormData.remark" :rows="3" maxlength="128" show-word-limit />
              </el-form-item>
            </el-col>
          </el-row>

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
import { reactive, toRefs } from "vue";
import commonFunc from '@/libs/common_func'
import SeekbarForDrawer from '@/components/common/seekbar_for_drawer.vue'
import { create, edit } from '@/api/system-setting/user'
import UploadFile from '@/components/common/upload_file.vue'
import Image from '@/components/common/image.vue'
import SelectUser from '@/components/common/select_user.vue'
import SelectOrgPost from '@/components/common/select_org_post.vue'

export default {
  name: "CreateEdit",
  components: {
    SeekbarForDrawer,
    UploadFile,
    Image,
    SelectUser,
    SelectOrgPost
  },
  props: {
    propCreateEdit: Object,
  },
  emits: ['fCreateEditCallback'],
  setup(props, context) {
    const { propCreateEdit } = toRefs(props)

    const stateData = reactive({
      drawerSize: '55%',
      formRef: {},
      selectStatus: commonFunc.SelectStatus,
      rules: {
        user_name: [{ type: 'string', required: true, message: '账户不能为空', trigger: 'blur' }],
        pass: [{ type: 'string', required: true, message: '密码不能为空', trigger: 'blur' }],
        real_name: [{ type: 'string', required: true, message: '姓名不能为空', trigger: 'blur' }],
      },
      // 表单字段配置，用于需要被工作流审批的表单
      formFieldsConfigForWF: {
        // 这里面的字段以对象形式定义， 主要用于控制界面元素的可视性、只读性
        // label 主要给工作流设计器展示字段使用
        user_name: { label: '账号', isShow: true, readonly: false },
        real_name: { label: '真是姓名', isShow: true, readonly: false },
        status: { label: '状态', isShow: true, readonly: false },
        remark: { label: '备注', isShow: true, readonly: false }
      },
      propSelectOrgPost: {
        isShow: false,
        title: "选择 部门",
        mode: 'one'  // 对于树形列表此参数无效
      },
      propSelectUser: {
        isShow: false,
        title: "选择 流程代理人",
        mode: 'one'  // 数据选择模式： one=单选（选择后返回的结果只有一条），more(允许选择多条数据)，选择结果是一个数组
      },
    })

    // 文件上传组件相关的属性传递
    //@shortSavePath 文件上传以后返回的短路径，例如：/public/storage/uploaded/2022_05/0ed83dee0302f84e345674ece32d3cb5.png
    //@fullSavePath 文件上传以后返回的全路径，例如：http://127.0.0.1:20201/public/storage/uploaded/2022_05/0ed83dee0302f84e345674ece32d3cb5.png
    const fUploadCallback = (shortSavePath, fullSavePath) => {
      propCreateEdit.value.curdFormData.avatar = shortSavePath
    }

    // 抽屉界面相关的操作
    const fClose = (done) => {
      // 关闭按钮销毁变量
      commonFunc.objInit(propCreateEdit.value.curdFormData)
      done()
    }

    const fConfirm = () => {
      // 表单参数校验完成后提交
      stateData.formRef.validate((valid, fields) => {
        if (valid) {
          switch (propCreateEdit.value.curdFormData.action) {
            case 'insert':
              create(propCreateEdit.value.curdFormData).then(res => {
                if (res.data.code === 200) {
                  commonFunc.Curd.SuccessTips(res.data.msg)
                  // 刷新主界面数据
                  context.emit('fCreateEditCallback')
                }
              }).catch(errResponse => {
                commonFunc.Curd.FailTips(errResponse.response.data.msg+', \n'+errResponse.response.data.data.tips)
              })
              break;
            case 'update':
              edit(propCreateEdit.value.curdFormData).then(res => {
                if (res.data.code === 200) {
                  commonFunc.Curd.SuccessTips(res.data.msg)
                  // 刷新主界面数据
                  context.emit('fCreateEditCallback')
                  // 更新成功后关闭抽屉
                  propCreateEdit.value.isShow = false
                }
              }).catch(errResponse => {
                commonFunc.Curd.FailTips(errResponse.response.data.msg+', \n'+errResponse.response.data.data.tips)
              })
              break;
          }
        } else {
          //  console.log("表单字段验证失败：", fields)
        }
      })
    }
    // 2..选择部门
    const fSelectOrgPost = () => {
      stateData.propSelectOrgPost.isShow = true
    }
    // 部门岗位公共对象选择结果回调
    // 树形表格：返回结果是一个对象
    const fSelectedOrgPostCallback = (row) => {
      if (row) {
        propCreateEdit.value.curdFormData.fr_auth_organization_post_id = row.id
        propCreateEdit.value.curdFormData.organization_post_name = row.title
      }
    }

    // 3.选择流程代理用户
    const fSelectUser = () => {
      stateData.propSelectUser.isShow = true
    }
    // 流程代理用户选择结果回调
    // 水平表格：单选模式（one）返回一行对象类型的数据
    const fSelectedUserCallback = (row) => {
      if (row) {
        propCreateEdit.value.curdFormData.wf_proxy_user_id = row.id
        propCreateEdit.value.curdFormData.wf_proxy_user_name = row.real_name
      }
    }
    // 代理人输入框内容变化时，若被清空则同步重置代理用户id
    const fChangeCall = (val) => {
      if (!val) {
        propCreateEdit.value.curdFormData.wf_proxy_user_id = 0
      }
    }

    return {
      ...toRefs(stateData),
      propCreateEdit,
      fUploadCallback,
      fClose,
      fConfirm,
      fSelectOrgPost,
      fSelectedOrgPostCallback,
      fSelectUser,
      fSelectedUserCallback,
      fChangeCall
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
