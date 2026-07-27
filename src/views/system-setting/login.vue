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
}

.system_title {
  margin-top: 150px;
}

#login-carouse {
  text-align: center;
}

/*表单登陆对话框*/
#login-form {
  position: absolute;
  right: 8%;
  margin-top: 110px;
  z-index: 5;
}
</style>
