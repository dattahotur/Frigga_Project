import {defineConfig} from 'vite'
import tailwindcss from '@tailwindcss/vite'
export default defineConfig({plugins:[tailwindcss()],server:{fs:{allow:['../..',process.cwd()]},proxy:{'/api':process.env.GATEWAY_URL||'http://127.0.0.1:4000'}}})
