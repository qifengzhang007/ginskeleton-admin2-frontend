import path from 'path'
import {defineConfig} from 'vite'
import vue from '@vitejs/plugin-vue'
import AutoImport from 'unplugin-auto-import/vite'
import Components from 'unplugin-vue-components/vite'
import {ElementPlusResolver} from 'unplugin-vue-components/resolvers'
import Inspect from 'vite-plugin-inspect'

const baseUrl = {
    development: './',
    release: './'
}

const pathSrc = path.resolve(import.meta.dirname, 'src')

// 打包时自动清空 src/config/index.js 中 loginParams 的默认账号、密码，避免构建产物泄露。
// 只在 build 时生效（npm run dev 开发调试不受影响），且不会改动源文件。
function clearLoginParams() {
    return {
        name: 'clear-login-params',
        apply: 'build',
        transform(code, id) {
            const filePath = id.split('?')[0].replace(/\\/g, '/')
            if (!filePath.endsWith('/src/config/index.js') || !code.includes('loginParams')) {
                return null
            }
            const newCode = code.replace(/loginParams\s*:\s*\{[\s\S]*?\}/, (block) =>
                block.replace(/(\b(?:userName|pass)\s*:\s*)(['"`])[\s\S]*?\2/g, '$1$2$2')
            )
            return newCode === code ? null : {code: newCode, map: null}
        }
    }
}
export default ({mode}) => defineConfig({
    base: baseUrl[mode],
    server: {
        host: '0.0.0.0'
    },
    resolve: {
        alias: {
            '@': pathSrc,
            '_c': path.resolve(import.meta.dirname, 'src/components'),
        }
    },
    plugins: [
        clearLoginParams(),
        vue(),
        AutoImport({
            resolvers: [
                ElementPlusResolver(),
            ],
            dts: path.resolve(pathSrc, 'auto-imports.d.ts'),
        }),
        Components({
            directoryAsNamespace: true,
            resolvers: [
                ElementPlusResolver(),
            ],
            dts: path.resolve(pathSrc, 'components.d.ts'),
        }),
        Inspect(),
    ],
    build: {
        chunkSizeWarningLimit: 5000
    }
})
