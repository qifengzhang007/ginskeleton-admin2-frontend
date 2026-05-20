<template>
  <div>
    <el-drawer v-model="propCreateEdit.isShow" :before-close="fClose" :close-on-click-modal="false" direction="rtl"
      :title="propCreateEdit.drawerTitle" :size="drawerSize" resizable>
      <template #default>
        <SeekbarForDrawer />
        <CreateEditForm ref="formRefForCurd" :propCreateEdit="propCreateEdit"
          @fCreateEditCallback="fCreateEditCallback" />
      </template>

      <template #footer>
        <div class="drawer-footer">
          <el-button type="primary" @click="fConfirm">{{ propCreateEdit.drawerTitle }}</el-button>
        </div>
      </template>

    </el-drawer>
  </div>
</template>

<script>
import { reactive, toRefs } from "vue";
import commonFunc from '@/libs/common_func'
import CreateEditForm from '@/components/system-setting/button/create_edit_drawer_form.vue'
import SeekbarForDrawer from '@/components/common/seekbar_for_drawer.vue'

export default {
  name: "CreateEditDrawer",  // 按钮操作的抽屉组件
  components: {
    SeekbarForDrawer,
    CreateEditForm
  },
  props: {
    propCreateEdit: Object,
  },
  emits: ['fCreateEditCallback'],
  setup(props, context) {
    const { propCreateEdit } = toRefs(props)

    const stateData = reactive({
      drawerSize: '55%',
      formRefForCurd: {},
    })

    // 抽屉界面相关的操作
    const fClose = (done) => {
      // 关闭按钮销毁变量
      commonFunc.objInit(propCreateEdit.value.curdFormData)
      done()
    }
    // 新增、修改按钮操作的回调函数 - 调用index.vue中的fCreateEditCallback函数(最终调用fSearch函数)
    const fCreateEditCallback = () => {
      context.emit('fCreateEditCallback')
    }

    const fConfirm = () => {
      stateData.formRefForCurd.fConfirm()
    }

    return {
      ...toRefs(stateData),
      propCreateEdit,
      fCreateEditCallback,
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
