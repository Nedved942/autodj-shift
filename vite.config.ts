import {defineConfig} from 'vite'
import {viteSingleFile} from 'vite-plugin-singlefile'

export default defineConfig(({mode}) => ({
  base: './',
  plugins: mode==='portable' ? [viteSingleFile()] : [],
  build: {outDir: mode==='portable' ? 'portable' : 'dist'},
  server:{host:'127.0.0.1',port:1420,strictPort:true}
}))
