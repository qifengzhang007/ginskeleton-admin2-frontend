<template>
  <el-dialog v-model="propDelete.isShow" :title="propDelete.actionName" width="450px" draggable top="50vh" @close="fClose">
    <template #header>
      <div>
        <el-icon>
          <Delete color="#ef2f2f" />
        </el-icon>
        {{ propDelete.actionName }}
      </div>
    </template>
    <div class="dialog-content">
      <div class="dialog-line">
        <span style="font-size: 13px"> 本次将删除 <span class="high-light">{{ propDelete.delCounts }} </span> 条数据, 确认删除吗 ？</span>
      </div>
      <template v-if="propDelete.serverResCode !== 0 && propDelete.serverResCode !== 200">
        <div class="dialog-line error-title">
          <el-icon color="#ef2f2f">
            <WarningFilled />
          </el-icon>
          <span>删除操作出错：</span>
        </div>
        <div class="dialog-line error-msg high-light">{{ propDelete.serverResMsg }}</div>
      </template>
    </div>
    <template #footer>
      <span class="dialog-footer">
        <!--        <el-button @click="propDelete.isShow = false">取消</el-button>-->
        <el-button type="danger" @click="fDelete" :disabled="propDelete.serverResCode === 200"> {{ propDelete.actionName }} </el-button>
      </span>
    </template>
  </el-dialog>
</template>

<script>
import { toRefs, watch } from 'vue'
import commonFunc from '@/libs/common_func'

export default {
  name: 'DeleteDataDialog',
  components: {},
  props: {
    propDelete: Object,
  },
  emits: ['fDeleteCallback'],
  setup(props, context) {
    const { propDelete } = toRefs(props)

    const fDelete = () => {
      context.emit('fDeleteCallback')
    }

    watch(() => propDelete.value.serverResCode, (newVal, oldVal) => {
      if (newVal === 200) {
        propDelete.value.isShow = false
        commonFunc.Curd.SuccessTips("删除成功!")
      }
    },
    )
    // 对话框关闭时所有的变量恢复为默认值
    const fClose = () => {
      // elementPlus 的对话框消失的时候有个渐渐淡出的动画，滞后100毫秒销毁本界面相关的变量，用户就不会在界面未消失时看见界面数据的变化。
      setTimeout(() => {
        commonFunc.objInit(propDelete.value)
      }, 100)
    }

    return {
      propDelete,
      fDelete,
      fClose
    }
  }

}
</script>

<style scoped>
.high-light {
  color: #f14a4a;
}

.dialog-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 80px;
  text-align: center;
  gap: 8px;
}

.dialog-line {
  max-width: 100%;
  line-height: 1.6;
  word-break: break-word;
}

.error-title {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  font-size: 13px;
}

.error-msg {
  font-size: 13px;
}

.dialog-footer {
  display: block;
  text-align: center;
}
</style>
