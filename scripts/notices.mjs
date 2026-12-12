import {readFileSync,writeFileSync} from 'node:fs'
const deps=['react/LICENSE','react-dom/LICENSE','scheduler/LICENSE','lucide-react/LICENSE',
  '@tauri-apps/api/LICENSE-MIT','@tauri-apps/plugin-dialog/LICENSE.spdx',
  ...['space-grotesk','inter','jetbrains-mono'].map(name=>'@fontsource-variable/'+name+'/LICENSE')]
const notices=deps.map(file=>file+'\n'+readFileSync('node_modules/'+file,'utf8')).join('\n\n')
const path=process.argv[2]+'/index.html'
writeFileSync(path,readFileSync(path,'utf8')+'\n<!--\n'+notices.replaceAll('--','- -')+'\n-->\n')
