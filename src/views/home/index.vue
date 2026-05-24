<template>
  <el-row>
    <el-col :span="12">
      <MyWfWaitingList />
    </el-col>
    <el-col :span="12">
      <ProjectDesc />
    </el-col>
  </el-row>
</template>

<script>
import { reactive, toRefs } from "vue";
import ProjectDesc from './project_desc.vue'
import MyWfWaitingList from '@/components/wf/wf_my_waiting_list.vue'
export default {
  name: "Index",
  components: {
    ProjectDesc,
    MyWfWaitingList,
  },
  props: {
  },
  emits: [],
  setup(props, context) {

    const stateData = reactive({

    })


    return {
      ...toRefs(stateData),
    }
  }
}
</script>
