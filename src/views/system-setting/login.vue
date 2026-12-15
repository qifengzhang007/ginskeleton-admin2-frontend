<template>
  <div class="login-container">
    <Title></Title>
    <Form></Form>
    <Carouse></Carouse>
    <CopyRight></CopyRight>
  </div>
</template>

<script setup>
import Title from '_c/system-setting/login-form/title.vue'
import Carouse from '_c/system-setting/login-form/carouse.vue'
import Form from '_c/system-setting/login-form/form.vue'
import CopyRight from '_c/system-setting/login-form/copy_right.vue'
</script>

<style scoped>
.login-container {
  position: relative;
  width: 100%;
  /* 容器至少占满一屏，标题、轮播图作为一个整体在垂直方向居中 */
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  justify-content: center;
}

#login-carouse {
  text-align: center;
}

/*表单登陆对话框*/
#login-form {
  position: absolute;
  right: 8%;
  /* 相对整屏垂直居中，不再依赖固定的 margin-top */
  top: 50%;
  transform: translateY(-50%);
  z-index: 5;
}
</style>
