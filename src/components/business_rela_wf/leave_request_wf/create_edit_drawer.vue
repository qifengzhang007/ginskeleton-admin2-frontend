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
import CreateEditForm from './create_edit_drawer_form.vue'
import SeekbarForDrawer from '@/components/common/seekbar_for_drawer.vue'

export default {
  name: "CreateEditDrawer",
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

    const fClose = (done) => {
      commonFunc.objInit(propCreateEdit.value.curdFormData)
      done()
    }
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
