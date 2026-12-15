<template>
  <div>
    <el-drawer v-model="propCreateEdit.isShow" :before-close="fClose" :close-on-click-modal="false" direction="rtl" :title="propCreateEdit.drawerTitle" :size="drawerSize" resizable>
      <template #default>
        <SeekbarForDrawer />
        <el-form ref="formRef" :inline-message="true" :model="propCreateEdit.curdFormData" :rules="rules" label-position="left" label-width="110px">
          <el-row justify="space-between">
            <el-col :span="11">
              <el-form-item label="上级节点">
                <el-input v-model="propCreateEdit.curdFormData.ftitle" readonly>
                  <template #append>
                    <el-button icon="Search" @click="fSelectSysMenu" />
                  </template>
                </el-input>
                <el-input type="hidden" clearable v-model="propCreateEdit.curdFormData.fid" />
              </el-form-item>
            </el-col>
            <el-col :span="11">
              <el-form-item label="菜单名称" prop="title">
                <el-input clearable v-model="propCreateEdit.curdFormData.title" />
              </el-form-item>
            </el-col>
          </el-row>

          <el-row justify="space-between">
            <el-col :span="11">
              <el-form-item label="路由名称" prop="name">
                <el-input clearable v-model="propCreateEdit.curdFormData.name" placeholder="菜单的英文单词，保证唯一性即可" />
              </el-form-item>
            </el-col>
            <el-col :span="11">
              <el-form-item label="图标">
                <el-input clearable v-model="propCreateEdit.curdFormData.icon" placeholder="elementPlus 官网直接复制图标单词即可" />
              </el-form-item>
            </el-col>
          </el-row>


          <el-row justify="space-between">
            <el-col :span="11">
              <el-form-item label="视图组件">
                <el-input clearable v-model="propCreateEdit.curdFormData.component" placeholder="前端视图组件路径，从views目录开始" />
              </el-form-item>
            </el-col>
            <el-col :span="11">
              <el-form-item label="是否为外部页面">
                <el-select v-model="propCreateEdit.curdFormData.is_out_page" :fit-input-width="true">
                  <el-option v-for="item in IsOutPageStatus" :key="item.value" :label="item.label" :value="item.value" />
                </el-select>
              </el-form-item>
            </el-col>
          </el-row>

          <el-row justify="space-between">
            <el-col :span="11">
              <el-form-item label="排序" prop="sort">
                <el-input-number controls-position="right" clearable v-model.number="propCreateEdit.curdFormData.sort" placeholder="设置菜单的展示顺序,系统会降序展示" />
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
            <el-col :span="24">
              <el-form-item label="备注">
                <el-input clearable type="textarea" v-model="propCreateEdit.curdFormData.remark" :rows="3" maxlength="128" show-word-limit />
              </el-form-item>
            </el-col>
          </el-row>

          菜单对应页面元素
          <ChildrenTable :propChildrenTable="childrenTable" />


        </el-form>
      </template>

      <template #footer>
        <div class="drawer-footer">
          <el-button type="primary" @click="fConfirm">{{ propCreateEdit.drawerTitle }}</el-button>
        </div>
      </template>

    </el-drawer>
    <!--   引入组织机构公共组件  -->
    <SelectSysMenu :propSelect="propSelectSysMenu" @fSelectedCallback="fSelectedSysMenuCallback" />
  </div>
</template>

<script>
import { reactive, toRefs, watch } from "vue";
import { debounce } from 'es-toolkit'; // 对象变化监听防抖
import commonFunc from '@/libs/common_func'
import SeekbarForDrawer from '@/components/common/seekbar_for_drawer.vue'
import ChildrenTable from '@/components/common/children_table.vue'
import SelectSysMenu from '@/components/common/select_sys_menu.vue'
import { createByJson, editByJson } from "@/api/system-setting/system_menu";

export default {
  name: "CreateEdit",
  components: {
    SeekbarForDrawer,
    SelectSysMenu,
    ChildrenTable,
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
      IsOutPageStatus: commonFunc.IsOutPageStatus,
      rules: {
        name: [{ type: 'string', required: true, message: '菜单对应的路由名称为必填项', trigger: 'blur' }],
        title: [{ type: 'string', required: true, message: '菜单名称为必填项', trigger: 'blur' }],
        is_out_page: [{ type: 'number', required: true, message: '是否为外部页面字段为必填项', trigger: 'blur' }],
        sort: [{ type: 'number', required: true, message: '排序字段为必填项', trigger: 'blur' }],
      },
      propSelectSysMenu: {
        isShow: false,
        title: "选择上级节点",
        mode: 'one'  // 对于树形列表次参数无效
      },

      // 子表相关的配置
      childrenTable: {
        action: propCreateEdit.value.curdFormData.action,
        allRows: [], // 结果存储数组
        deleted_ids: '', // 子表 被删除的id存储数组,返回文本格式：1,2,3
        //定义一行(条)记录所需要的字段
        rowField: {
          id: 0,
          fr_auth_system_menu_id: 0,
          fr_auth_button_cn_en_id: 0,
          button_name: '',
          button_alias_name: '', // 按钮别名-支持相同按钮id，不同名称
          request_url: '/',
          request_method: "*",
          remark: ''
        },
        // 定义表的一行需要展示的全部字段格式
        rowFieldFormat: [
          {
            name: '按钮名称',//表单名称
            type: "dialog",//类型{弹出框}
            field: 'button_name',//字段名
            componentPath: './select_button.vue',  // 只能使用相对路径，基准路径就是 ChildrenTable 子表的目录
            width: 4,//宽度,参考 elementPlus 的row、col布局，一个  row 由24个column构成
            //字段与弹出框组件字段的映射
            map: {
              fr_auth_button_cn_en_id: 'id',
              button_name: 'cn_name',
              // button_alias_name: 'cn_name',
              request_method: 'allow_method'
            },
            isShow: true,
            readonly: false,
            //行求和属性, 可以不设置 rowSum 行求和对象属性，组件不会报错、也不会求和
            // rowSum:{
            //   label:'小计:',  // 求和字段的标签名，一般只需要在第一个列设置标签即可，例如：小计. 备注： 标签的显示和求和没有关系，不求和，标签只要设置了值，也会显示
            //   calcSum:false,  // 是否进行求和计算， false 表示不求和 ，true 表示求和
            //   accuracy:2,   // 求和时数据的精确度，也就是保留的小数位精确度，这里的2 表示求和以后数据保留2位小数
            // }
          },
          {
            name: '按钮别名',
            type: "string",
            field: 'button_alias_name',
            width: 4,
            isShow: true,
            readonly: false,
          },
          {
            name: '接口地址',
            type: "string",
            field: 'request_url',
            width: 7,
            isShow: true,
            readonly: false,
          },
          {
            name: '接口允许请求方式',
            type: "selectOption",
            field: 'request_method',
            width: 3,
            options: [
              {
                label: "*",
                value: "*",
              },
              {
                label: "GET",
                value: "GET",
              },
              {
                label: "POST",
                value: "POST",
              },
            ],
            isShow: true,
            readonly: false,
          },
          {
            name: '备注',
            type: "string",
            field: 'remark',
            width: 4,
            isShow: true,
            readonly: false,
          },
          // {
          //   name: '上传文件',
          //   type: "upload",
          //   field: 'short_path',
          //   width: 5,
          // },
          {
            name: '删除',
            type: "action",
            field: 'action',
            width: 2,
          },
        ],
        // 新增界面可以设置默认填充的值
        defaultListForCreate: [
          {
            id: 0,
            fr_auth_system_menu_id: 0,
            fr_auth_button_cn_en_id: 1,
            button_name: '新增',
            button_alias_name: '',
            request_url: '/',
            request_method: "POST",
            remark: '',
          },
          {
            id: 0,
            fr_auth_system_menu_id: 0,
            fr_auth_button_cn_en_id: 2,
            button_name: '删除',
            button_alias_name: '',
            request_url: '/',
            request_method: "POST",
            remark: '',
          },
          {
            id: 0,
            fr_auth_system_menu_id: 0,
            fr_auth_button_cn_en_id: 3,
            button_name: '修改',
            button_alias_name: '',
            request_url: '/',
            request_method: "POST",
            remark: '',
          },
          {
            id: 0,
            fr_auth_system_menu_id: 0,
            fr_auth_button_cn_en_id: 4,
            button_name: '查询',
            button_alias_name: '',
            request_url: '/',
            request_method: "GET",
            remark: '',
          }
        ]
      }
    })

    // 防抖函数 ，一次性处理 200ms 内的多次变化
    const fDebounce = debounce((newCurdFormData) => {
      stateData.childrenTable.action = newCurdFormData.action
      if ((newCurdFormData.action === 'update' || newCurdFormData.action === 'insert_by_copy')) {
        stateData.childrenTable.allRows = newCurdFormData.button_list
      }
    }, 200)

    // 监听表单属性变量变化，修改界面如果子表有数据，需要填充子表
    watch(() => propCreateEdit.value.curdFormData, (newCurdFormData, oldCurdFormData) => {
      // 如果不使用防抖函数处理，由于watch函数监听的是一个对象，对象成员变化时，会多次触发事件
      // console.log("newCurdFormData:", newCurdFormData)
      // 使用防抖函数以后，会在200ms内将多次事件合并为一次处理即可
      fDebounce(newCurdFormData)

    }, { deep: true, immediate: true })


    // 抽屉界面相关的操作
    const fClose = (done) => {
      // 关闭按钮销毁变量
      commonFunc.objInit(propCreateEdit.value.curdFormData)

      stateData.childrenTable.allRows = []
      stateData.childrenTable.deleted_ids = ''
      done()
    }

    // 选择组织机构
    const fSelectSysMenu = () => {
      stateData.propSelectSysMenu.isShow = true
    }
    // 部门岗位公共对象选择结果回调
    // 树形表格：返回结果是一个对象
    const fSelectedSysMenuCallback = (row) => {
      if (row) {
        propCreateEdit.value.curdFormData.fid = row.id
        propCreateEdit.value.curdFormData.ftitle = row.title
      }
    }

    const fConfirm = () => {
      // 表单参数校验完成后提交
      stateData.formRef.validate((valid, fields) => {
        if (valid) {
          // 主表单参数校验完成后，继续追加子表参数
          propCreateEdit.value.curdFormData.button_array = stateData.childrenTable.allRows
          propCreateEdit.value.curdFormData.button_delete = stateData.childrenTable.deleted_ids
          switch (propCreateEdit.value.curdFormData.action) {
            case 'insert':
            case 'insert_by_copy':
              // 如果是基于已有数据复制-然后新增的，那么需要全部设置id为0
              for (let index in propCreateEdit.value.curdFormData.button_array) {
                propCreateEdit.value.curdFormData.button_array[index].id = 0
              }
              createByJson(propCreateEdit.value.curdFormData).then(res => {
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
              if (propCreateEdit.value.curdFormData.fid === propCreateEdit.value.curdFormData.uuid) {
                commonFunc.Curd.FailTips("上级节点不允许选择本条数据，会导致程序陷入死循环.")
                return
              }
              editByJson(propCreateEdit.value.curdFormData).then(res => {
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

    return {
      ...toRefs(stateData),
      propCreateEdit,
      fSelectSysMenu,
      fSelectedSysMenuCallback,
      fClose,
      fConfirm
    }
  }
}
</script>

<style scoped>
.drawer-footer {
  display: block;
  text-align: center;
}

.blank-area {
  display: inline-block;
  width: 40px;
}
</style>
